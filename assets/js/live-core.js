// Live documents: the parts shared by the build (Node, _plugins/live_doc.mjs) and the browser
// (live-doc.js). A post with `live: <name>` in its front matter has a module at
// code/<name>/page.js that exports:
//
//   INPUTS, defaults()     the inputs, each { id, cls, value, min, max, step, options, range,
//                          unit, label{lang}, note{lang}, fn } (fn: the post's footnote name).
//                          A slider's default, and every set's value for it, must sit on its
//                          steps from min (the build checks); step "any" lets it move freely.
//                          cls is the input's class in the panel: 1 choices, 2 estimates,
//                          3 well-known values (CLASSES below)
//   SETS                   optional: sets of default values the reader can switch between,
//                          each { id, label{lang}, values } (values: inputs that differ from
//                          INPUTS); the first is the plain defaults, with no values
//   load()                 data the model needs (once)
//   compute(x, data)       the results for inputs x: plain data, so a Web Worker can send it
//   labels(lang)           optional: words the blocks use (t.l), and `cls` to rename classes
//                          and `units` to translate the panel's units, such as "years"
//   blocks                 { name: (r, t) => HTML } for {% liveblock name %}; t has the
//                          formats below, the page's labels (t.l) and t.table for tables
//   conds                  { name: (r) => boolean } for {% liveif name %}; two more come
//                          with every page: `defaults`, while every input is at its set's
//                          default, and `set.<id>`, while that set is chosen
//
// The post's text marks live places with Liquid tags (_plugins/live_doc.rb):
//   <span data-live="path" data-fmt="fmt"></span>   a value of r, such as aselsan.n, in a format
//                                                    (formatter below), such as "pct 1"; a pair
//                                                    [low, high] reads as a range (range below)
//   <div data-liveblock="name"></div>                a table, a figure, the panel, or the sets
//   <span|div data-liveif="name|!name">…</span|div>  text shown only when a condition holds

const LOCALES = { en: "en-US", tr: "tr-TR" };
const MONTHS = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  tr: ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"],
};
const WORDS = {
  en: { million: "million", billion: "billion", about: "about", source: "source", range: "plausible range",
    reset: "Reset to defaults", resetRow: "Reset to the default", nojs: "Changing a value needs JavaScript; the page shows the defaults.",
    ready: "Using default values. Change any value; the text, tables and figures follow.", busy: "Recalculating…", failed: "The recalculation failed; reloading the page usually fixes it.",
    changed: "Values differ from the defaults; the link in the address bar keeps them.", yes: "yes", no: "no",
    sets: "Default values", readySet: (s) => `Using the defaults of “${s}”. Change any value; the text, tables and figures follow.` },
  tr: { million: "milyon", billion: "milyar", about: "yaklaşık", source: "kaynak", range: "makul aralık",
    reset: "Varsayılanlara dön", resetRow: "Varsayılana dön", nojs: "Değer değiştirmek için JavaScript gerekiyor. Sayfa varsayılanları gösteriyor.",
    ready: "Varsayılan değerler kullanılıyor. Herhangi bir değeri değiştirin; metin, tablolar ve şekiller ona göre değişir.", busy: "Yeniden hesaplanıyor…", failed: "Yeniden hesaplama başarısız oldu. Sayfayı yenilemek genellikle sorunu çözer.",
    changed: "Değerler varsayılanlardan farklı. Adres çubuğundaki bağlantı onları saklıyor.", yes: "evet", no: "hayır",
    sets: "Varsayılan değerler", readySet: (s) => `“${s}” varsayılanları kullanılıyor. Herhangi bir değeri değiştirin; metin, tablolar ve şekiller ona göre değişir.` },
};

// The panel's three classes of input: what decides a value, and how firm it is.
const CLASSES = {
  en: {
    1: { name: "Choices", desc: "No source can set these; they are the decision the document explores." },
    2: { name: "Estimates", desc: "No good measurement exists, so each value is my judgment, with a plausible range." },
    3: { name: "Well-known values", desc: "Measured or published values. You can change them, but they are solid." },
  },
  tr: {
    1: { name: "Seçimler", desc: "Bunları hiçbir kaynak belirleyemez. Yazının incelediği karar bunlar." },
    2: { name: "Tahminler", desc: "İyi bir ölçüm yok, bu yüzden her değer benim yargım ve yanında makul bir aralık var." },
    3: { name: "Bilinen değerler", desc: "Ölçülmüş ya da yayımlanmış değerler. Değiştirebilirsiniz ama sağlamlar." },
  },
};

// A format is a kind and, for some kinds, a number of decimals, written the same way in the
// Liquid tag and in t.fmt: "num" (the default), "num 1", "pct", "pct auto", "usd 2", "times 1",
// "round 2". Decimals default to 0; "auto" picks them as the text would say the value.
//   num    a number: 28,000 or, with 1, 2.4
//   pct    a share as a percentage: 51%; auto: 7.7% but 51% (a decimal only below 9.5%)
//   usd    dollars: $5 or, with 2, $5.97; auto: $2.37 million, $361,000, $5.97
//   times  a ratio: 3× or 3 kat; with 1, 1.7×
//   round  a number rounded to the given significant figures (required): 1,400 or 28,000
//   kusd   thousands of dollars, for tables: 1,777
//   bool   yes or no
// Each kind lists what may follow it: d decimals, a auto, s significant figures.
const KINDS = { num: "d", pct: "da", usd: "da", times: "d", round: "s", kusd: "", bool: "" };

export function parseFmt(spec) {
  const [kind = "num", arg, extra] = String(spec || "").split(" ").filter(Boolean);
  const allow = KINDS[kind], bad = () => new Error(`live: bad format "${spec}"`);
  if (allow == null || extra != null) throw bad();
  if (arg == null) {
    if (allow === "s") throw bad();
    return [kind, 0];
  }
  const ok = arg === "auto" ? allow.includes("a")
    : /^[0-9]$/.test(arg) && (allow.includes("d") || (allow === "s" && arg !== "0"));
  if (!ok) throw bad();
  return [kind, arg === "auto" ? "auto" : +arg];
}

export function formatter(lang) {
  const loc = LOCALES[lang] || LOCALES.en, w = WORDS[lang] || WORDS.en;
  const nfs = {};
  const nf = (d) => (nfs[d] ??= new Intl.NumberFormat(loc, { minimumFractionDigits: d, maximumFractionDigits: d }));
  // A number with d decimals. In running text (whole), one that shows as a whole number drops
  // them: 2 times, not 2.0 times. Tables keep them, so their columns line up, and so do cents.
  const n = (v, d, whole) => nf(whole && d && Math.round(v * 10 ** d) % 10 ** d === 0 ? 0 : d).format(v);
  const int = (v) => nf(0).format(Math.round(v));
  const sig = (v, whole) => n(v, Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 10 ? 1 : 2, whole);
  const dollars = (s) => (lang === "tr" ? `${s} dolar` : `$${s}`);
  const kinds = {
    num: (v, d, whole) => (d ? n(v, d, whole) : int(v)),
    pct: (v, d, whole) => {
      const s = n(v * 100, d === "auto" ? (Math.abs(v) < 0.095 ? 1 : 0) : d, whole);
      return lang === "tr" ? `%${s}` : `${s}%`;
    },
    usd: (v, d, whole) => {
      // Cents always show, so amounts side by side read alike: $5.89 against $6.00.
      if (d !== "auto") return dollars(d ? n(v, d, false) : int(v));
      const a = Math.abs(v);
      if (a >= 1e9) return dollars(`${sig(v / 1e9, whole)} ${w.billion}`);
      if (a >= 1e6) return dollars(`${sig(v / 1e6, whole)} ${w.million}`);
      if (a >= 1e3) return dollars(nf(0).format(roundSig(v, 3)));
      if (a >= 100) return dollars(nf(0).format(v));
      return dollars(n(v, 2, false));
    },
    times: (v, d, whole) => (lang === "tr" ? `${n(v, d, whole)} kat` : `${n(v, d, whole)}×`),
    round: (v, d) => nf(0).format(roundSig(v, d)),
    kusd: (v) => nf(0).format(v / 1e3),
    bool: (v) => (v ? w.yes : w.no),
  };
  const t = {
    lang, w, months: MONTHS[lang] || MONTHS.en,
    // A format as a function of the value, as tables and figures use it: t.fmt("pct 1")(v).
    fmt: (spec) => {
      const [kind, d] = parseFmt(spec);
      return (v) => kinds[kind](v, d, false);
    },
    // The same in running text, where whole numbers drop their decimals.
    text: (spec, v) => {
      const [kind, d] = parseFmt(spec);
      return kinds[kind](v, d, true);
    },
  };
  // Shorthands: t.num(v), t.num(v, 2), t.pct(v, "auto"), t.round(v, 2).
  for (const kind of Object.keys(KINDS)) t[kind] = (v, d) => t.fmt(d == null ? kind : `${kind} ${d}`)(v);
  return t;
}

function roundSig(v, d) {
  if (v === 0) return 0;
  const p = Math.pow(10, d - Math.ceil(Math.log10(Math.abs(v))));
  return Math.round(v * p) / p;
}

export function get(obj, path) {
  let v = obj;
  for (const k of path.split(".")) {
    if (v == null || !(k in Object(v))) throw new Error(`live: no value at "${path}"`);
    v = v[k];
  }
  return v;
}

// A value in running text. In a range, the ends drop their decimals only if both do: 2–3, but
// 2.0–2.4.
export function value(r, path, fmt, t) {
  const v = get(r, path);
  let f;
  try { f = t.fmt(fmt); } catch (e) { throw new Error(`${e.message} for "${path}"`); }
  if (!(Array.isArray(v) && v.length === 2)) return t.text(fmt, v);
  const [a, b] = v.map((u) => t.text(fmt, u)), [a0, b0] = v.map(f);
  return (a !== a0) === (b !== b0) ? range(a, b, t) : range(a0, b0, t);
}

// A value that is a pair [low, high] reads as a range, with the unit written once: $0.95–7.84,
// 0,95–7,84 dolar, 18–25%. Ends that look the same once formatted read as one value: about 0.1.
function range(a, b, t) {
  if (a === b) return `${t.w.about} ${a}`;
  let pre = 0, post = 0;
  while (pre < a.length && a[pre] === b[pre] && !/[0-9]/.test(a[pre])) pre++;
  while (post < a.length - pre && a.at(-1 - post) === b.at(-1 - post) && !/[0-9]/.test(a.at(-1 - post))) post++;
  return `${a.slice(0, a.length - post)}–${b.slice(pre)}`;
}

export function cond(page, r, expr) {
  const neg = expr.startsWith("!"), name = neg ? expr.slice(1) : expr;
  let f = page.conds && page.conds[name];
  if (!f && name === "defaults") f = (r) => r.$lv.atDefaults;
  if (!f && name.startsWith("set.")) {
    const id = name.slice(4);
    if (!sets(page).some((s) => s.id === id)) throw new Error(`live: unknown set "${id}"`);
    f = (r) => r.$lv.set === id;
  }
  if (!f) throw new Error(`live: unknown condition "${name}"`);
  return Boolean(f(r)) !== neg;
}

// The build's check of the inputs and sets (checkInputs): every value within its input's limits,
// and a slider's values on its steps, since a browser moves a slider's thumb to the nearest step
// and the reader could then never drag back to the default.
export function checkInputs(page) {
  const bad = [], byId = Object.fromEntries(page.INPUTS.map((d) => [d.id, d]));
  const all = sets(page);
  if (all[0].values && Object.keys(all[0].values).length) bad.push(`the first set "${all[0].id}" must have no values`);
  if (new Set(all.map((s) => s.id)).size !== all.length) bad.push("two sets share an id");
  const check = (d, v, where) => {
    if (d.unit === "bool") { if (typeof v !== "boolean") bad.push(`${where}: ${d.id} must be true or false`); return; }
    if (d.options) { if (!d.options.includes(v)) bad.push(`${where}: ${d.id} = ${v} is not an option`); return; }
    if (typeof v !== "number" || !Number.isFinite(v)) { bad.push(`${where}: ${d.id} must be a number`); return; }
    if (d.min == null) return;
    if (v < d.min || v > d.max) bad.push(`${where}: ${d.id} = ${v} is outside ${d.min}–${d.max}`);
    if (isSlider(d) && d.step !== "any") {
      const k = (v - d.min) / d.step;
      if (Math.abs(k - Math.round(k)) > 1e-6) bad.push(`${where}: ${d.id} = ${v} is between the slider's steps of ${d.step} from ${d.min}`);
    }
  };
  for (const d of page.INPUTS) check(d, d.value, "default");
  for (const s of all) for (const [id, v] of Object.entries(s.values || {})) {
    if (!byId[id]) bad.push(`set "${s.id}": no input "${id}"`);
    else check(byId[id], v, `set "${s.id}"`);
  }
  if (bad.length) throw new Error(`live: ${bad.join("; ")}`);
}

const isSlider = (d) => d.unit !== "bool" && !d.options && d.min != null && d.cls < 3;

// ---------------------------------------------------------------------------------------------
// Sets of default values
// ---------------------------------------------------------------------------------------------
// A page without SETS has one, the plain defaults. A set's defaults replace only the inputs the
// reader hasn't changed (live-doc.js), so switching keeps the reader's own values.
export function sets(page) {
  return page.SETS && page.SETS.length ? page.SETS : [{ id: "", label: {}, values: {} }];
}

export function setDefaults(page, id) {
  const s = sets(page).find((u) => u.id === id) || sets(page)[0];
  return { ...page.defaults(), ...s.values };
}

const setLabel = (s, lang) => s.label[lang] || s.label.en || s.id;

// The switch between sets: hidden until live-doc.js turns it on, since without JavaScript the
// page shows only the first set.
export function setSwitch(page, set, t) {
  const all = sets(page);
  if (all.length < 2) return "";
  const id = set || all[0].id;
  return `<div class="lv-sets" role="radiogroup" aria-label="${esc(t.w.sets)}" hidden><span class="lv-sets-label">${esc(t.w.sets)}</span>`
    + all.map((s) => `<button type="button" role="radio" data-lv-set="${esc(s.id)}" aria-checked="${s.id === id}">${esc(setLabel(s, t.lang))}</button>`).join("")
    + `</div>`;
}

// The status line's text for values at a set's defaults.
export function readyText(page, set, t) {
  const all = sets(page), s = all.find((u) => u.id === set);
  return !s || s === all[0] ? t.w.ready : t.w.readySet(setLabel(s, t.lang));
}

// What the conditions `defaults` and `set.<id>` read.
function lvState(page, x, set) {
  const id = set || sets(page)[0].id, def = setDefaults(page, id);
  return { set: id, atDefaults: page.INPUTS.every((d) => x[d.id] === def[d.id]) };
}

// ---------------------------------------------------------------------------------------------
// The control panel
// ---------------------------------------------------------------------------------------------
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function showInput(d, v, t) {
  switch (d.unit) {
    case "share": return t.pct(v);
    case "USD": case "USD/year": return t.usd(v, "auto");
    case "bool": return t.bool(v);
    case "x": return t.times(v, 1);
    case "int": return t.num(v);
  }
  if (d.unit.startsWith("USD/")) { // a price per unit: 8.6¢/kWh, $650/kWp
    const per = d.unit.slice(4);
    if (v < 1) return `${t.num(v * 100, 2)}${t.lang === "tr" ? " sent" : "¢"}/${per}`;
    return `${v < 10 ? t.usd(v, 2) : t.usd(v)}/${per}`;
  }
  return `${Number.isInteger(v) ? t.num(v) : t.num(v, 2)} ${(t.l.units && t.l.units[d.unit]) || d.unit}`;
}

// A table of numbers: rows of { cells: [label, ...values], total } or { section: name }.
// `groups` adds a header row over the value columns, as [[name, columns], ...]; `width`
// keeps the table from squeezing on a narrow screen, where it scrolls instead.
export function table(head, rows, { groups, width } = {}) {
  const top = groups ? `<tr class="lv-groups"><th></th>${groups.map(([name, span]) => `<th class="num" colspan="${span}">${esc(name)}</th>`).join("")}</tr>` : "";
  return `<div class="scroll"><table class="lv-table"${width ? ` style="min-width: ${width}"` : ""}><thead>${top}<tr>${head.map((h, i) => `<th${i ? ' class="num"' : ""}>${esc(h)}</th>`).join("")}</tr></thead><tbody>`
    + rows.map((r) => (r.section
      ? `<tr class="lv-section"><th colspan="${head.length}">${esc(r.section)}</th></tr>`
      : `<tr${r.total ? ' class="lv-total"' : ""}>${r.cells.map((c, i) => (i ? `<td class="num">${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`)).join("")}</tr>`)).join("")
    + `</tbody></table></div>`;
}

export function panel(page, x, t, set) {
  const lang = t.lang, C = { ...(CLASSES[lang] || CLASSES.en), ...(t.l.cls || {}) };
  const def = setDefaults(page, set);
  let h = `<form class="lv-panel" data-lv-form>${setSwitch(page, set, t)}`;
  for (const cls of [1, 2, 3]) {
    if (!page.INPUTS.some((i) => i.cls === cls)) continue;
    h += `<fieldset class="lv-class lv-class-${cls}"><legend>${esc(`${cls}. ${C[cls].name}`)}</legend><p class="lv-class-desc">${esc(C[cls].desc)}</p>`;
    for (const d of page.INPUTS.filter((i) => i.cls === cls)) {
      const id = `lv-${d.id}`, v = x[d.id];
      let input;
      if (d.unit === "bool") {
        input = `<input id="${id}" name="${d.id}" type="checkbox"${v ? " checked" : ""} disabled>`;
      } else if (d.options) {
        input = `<select id="${id}" name="${d.id}" disabled>${d.options.map((o) => `<option value="${o}"${o === v ? " selected" : ""}>${esc(showInput(d, o, t))}</option>`).join("")}</select>`;
      } else if (isSlider(d)) {
        const at = (u) => +((u - d.min) / (d.max - d.min)).toFixed(4);
        const band = d.range ? `--lo:${at(d.range[0])};--hi:${at(d.range[1])};` : "";
        input = `<input id="${id}" name="${d.id}" type="range" min="${d.min}" max="${d.max}" step="${d.step}" value="${v}" style="${band}--def:${at(def[d.id])}" disabled>`;
      } else {
        input = `<input id="${id}" name="${d.id}" type="number"${d.min != null ? ` min="${d.min}" max="${d.max}"` : ""} step="any" value="${+v.toPrecision(6)}" disabled>`;
      }
      const note = [];
      if (d.note) note.push(esc(d.note[lang] || d.note.en));
      if (d.range) note.push(`${esc(t.w.range)}: ${esc(showInput(d, d.range[0], t))}–${esc(showInput(d, d.range[1], t))}`);
      if (d.fn) note.push(`<a href="#fn:${esc(d.fn)}">${esc(t.w.source)}</a>`);
      h += `<div class="lv-row" data-lv-row="${d.id}"><label for="${id}">${esc(d.label[lang] || d.label.en)}</label>${input}<output for="${id}" data-lv-out="${d.id}">${esc(showInput(d, v, t))}</output><button type="button" class="lv-reset-row" data-lv-reset-row="${d.id}" hidden disabled>↺</button>`
        + (note.length ? `<p class="lv-note">${note.join(" · ")}</p>` : "") + `</div>`;
    }
    h += `</fieldset>`;
  }
  h += `<p class="lv-actions"><button type="button" data-lv-reset disabled>${esc(t.w.reset)}</button> <span class="lv-status" data-lv-status role="status">${esc(t.w.nojs)}</span></p></form>`;
  return h;
}

// ---------------------------------------------------------------------------------------------
// Filling the page
// ---------------------------------------------------------------------------------------------
export function block(page, r, x, name, t, set) {
  if (name === "panel") return panel(page, x, t, set);
  if (name === "sets") return setSwitch(page, set, t);
  const f = page.blocks[name];
  if (!f) throw new Error(`live: unknown block "${name}"`);
  return f(r, t);
}

export function makeT(page, lang) {
  const t = formatter(lang);
  t.l = page.labels ? page.labels(lang) : {};
  t.table = table;
  return t;
}

// At build time, on the HTML as a string: the tags always produce these exact shapes.
export function fillHtml(html, page, r, x, t, set) {
  r = { ...r, $lv: lvState(page, x, set) };
  return html
    .replace(/<span data-live="([^"]+)" data-fmt="([^"]*)">[^<]*<\/span>/g,
      (_, p, f) => `<span data-live="${p}" data-fmt="${f}">${esc(value(r, p, f, t))}</span>`)
    .replace(/<div data-liveblock="([^"]+)"><\/div>/g,
      (_, n) => `<div data-liveblock="${n}">${block(page, r, x, n, t, set)}</div>`)
    .replace(/<(span|div) data-liveif="([^"]+)"( hidden)?/g,
      (_, tag, c) => `<${tag} data-liveif="${c}"${cond(page, r, c) ? "" : " hidden"}`);
}

// In the browser, on the live document.
export function fillDom(root, page, r, x, t, set) {
  r = { ...r, $lv: lvState(page, x, set) };
  for (const el of root.querySelectorAll("[data-live]")) el.textContent = value(r, el.dataset.live, el.dataset.fmt, t);
  for (const el of root.querySelectorAll("[data-liveblock]")) {
    const n = el.dataset.liveblock;
    if (n !== "panel" && n !== "sets") el.innerHTML = block(page, r, x, n, t, set); // live-doc.js keeps those
  }
  for (const el of root.querySelectorAll("[data-liveif]")) el.hidden = !cond(page, r, el.dataset.liveif);
}

// The reader's values in the address bar: the set, unless it is the first, and only the values
// that differ from its defaults.
export function toQuery(page, x, set) {
  const p = new URLSearchParams(), def = setDefaults(page, set);
  if (set && set !== sets(page)[0].id) p.set("set", set);
  for (const d of page.INPUTS) if (x[d.id] !== def[d.id]) p.set(d.id, d.unit === "bool" ? (x[d.id] ? "1" : "0") : String(+(+x[d.id]).toPrecision(6)));
  return p.toString();
}

export function fromQuery(page, search) {
  const p = new URLSearchParams(search);
  const set = sets(page).some((s) => s.id === p.get("set")) ? p.get("set") : sets(page)[0].id;
  const x = setDefaults(page, set);
  for (const d of page.INPUTS) {
    if (!p.has(d.id)) continue;
    const s = p.get(d.id);
    if (d.unit === "bool") x[d.id] = s === "1";
    else if (Number.isFinite(+s)) x[d.id] = clamp(d, +s);
  }
  return { set, x };
}

export function clamp(d, v) {
  if (d.options) return d.options.includes(v) ? v : d.value;
  if (d.min != null) v = Math.min(d.max, Math.max(d.min, v));
  return v;
}
