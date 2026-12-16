// The browser side of a live document (see live-core.js): enables the control panel, recomputes
// the model in a Web Worker when the reader changes a value, and fills the page with the result.
// The chosen set of defaults and the values that differ from it go in the address bar, so a link
// keeps them.
import * as core from "./live-core.js";

const me = document.querySelector("script[data-live-module]");
const modUrl = new URL(me.dataset.liveModule, location.href).href;
const lang = me.dataset.lang || "en";
const page = await import(modUrl);
const t = core.makeT(page, lang);
const root = document.querySelector(".prose") || document.body;
const form = root.querySelector("[data-lv-form]");
const status = form && form.querySelector("[data-lv-status]");
const byId = Object.fromEntries(page.INPUTS.map((d) => [d.id, d]));

const version = new URL(import.meta.url).searchParams.get("v") || "";
const worker = new Worker(new URL(`live-worker.js?v=${version}&module=${encodeURIComponent(modUrl)}`, import.meta.url), { type: "module" });
let { set, x } = core.fromQuery(page, location.search);
let seq = 0, timer = null, urlTimer = null, broken = false;

worker.onmessage = (e) => {
  if (e.data.seq !== seq) return; // a newer request is on its way
  document.documentElement.classList.remove("lv-busy");
  if (e.data.error) { console.error(e.data.error); setStatus(t.w.failed); return; }
  try { core.fillDom(root, page, e.data.r, x, t, set); }
  catch (err) { console.error(err); setStatus(t.w.failed); return; }
  readyStatus();
};

function atDefaults() {
  const def = core.setDefaults(page, set);
  return page.INPUTS.every((d) => x[d.id] === def[d.id]);
}
function readyStatus() { setStatus(atDefaults() ? core.readyText(page, set, t) : t.w.changed); }

// A worker that can't start (its script failed to load) reports here, often before the reader
// changes anything, and never answers; every later request then fails at once.
worker.onerror = (e) => {
  e.preventDefault();
  broken = true;
  clearTimeout(timer);
  document.documentElement.classList.remove("lv-busy");
  console.error(e.message || "live: the worker failed to start");
  setStatus(t.w.failed);
};

function setStatus(s) { if (status) status.textContent = s; }

function request(delay) {
  clearTimeout(timer);
  if (broken) { setStatus(t.w.failed); return; }
  document.documentElement.classList.add("lv-busy");
  setStatus(t.w.busy);
  timer = setTimeout(() => worker.postMessage({ seq: ++seq, x }), delay);
}

// Shows x in the panel. `typing` is a number box the reader is typing into: rewriting it would
// fight their keys (a 4 on the way to 4,800 would turn into the minimum), so it stays as typed.
function showForm(typing = null) {
  for (const b of root.querySelectorAll("[data-lv-set]")) {
    b.setAttribute("aria-checked", b.dataset.lvSet === set);
    b.tabIndex = b.dataset.lvSet === set ? 0 : -1; // one stop for Tab; arrows move within (below)
  }
  if (!form) return;
  const def = core.setDefaults(page, set);
  for (const d of page.INPUTS) {
    const el = form.elements[d.id];
    if (!el) continue;
    const shown = core.showInput(d, x[d.id], t);
    if (d.unit === "bool") el.checked = x[d.id];
    else if (el !== typing) el.value = el.type === "number" ? +(+x[d.id]).toPrecision(6) : x[d.id];
    if (el.type === "range") {
      el.setAttribute("aria-valuetext", shown);
      el.style.setProperty("--def", +((def[d.id] - d.min) / (d.max - d.min)).toFixed(4)); // the set's default
    }
    form.querySelector(`[data-lv-out="${d.id}"]`).textContent = shown;
    const changed = x[d.id] !== def[d.id];
    form.querySelector(`[data-lv-row="${d.id}"]`).classList.toggle("lv-changed", changed);
    const back = form.querySelector(`[data-lv-reset-row="${d.id}"]`);
    if (back) {
      back.hidden = !changed;
      back.title = `${t.w.resetRow}: ${core.showInput(d, def[d.id], t)}`;
      back.setAttribute("aria-label", back.title);
    }
  }
}

// The address bar follows x a moment later: Safari refuses more than 100 history changes in 30
// seconds, which dragging a slider would pass.
function update(typing) {
  showForm(typing);
  clearTimeout(urlTimer);
  urlTimer = setTimeout(() => {
    const q = core.toQuery(page, x, set);
    try { history.replaceState(history.state, "", location.pathname + (q ? `?${q}` : "") + location.hash); }
    catch (err) { console.error(err); }
  }, 250);
}

if (form) {
  for (const el of form.querySelectorAll("input, select, button")) el.disabled = false;
  form.addEventListener("input", (e) => {
    const el = e.target, d = byId[el.name];
    if (!d) return;
    if (d.unit !== "bool" && (el.value === "" || !Number.isFinite(+el.value))) return; // still typing
    x = { ...x, [d.id]: d.unit === "bool" ? el.checked : core.clamp(d, +el.value) };
    update(el.type === "number" ? el : null);
    request(el.type === "range" ? 120 : 300);
  });
  // Leaving a number box shows the value in use: clamped to its limits, or the old one if empty.
  form.addEventListener("change", (e) => { if (e.target.type === "number") showForm(); });
  form.addEventListener("click", (e) => {
    const back = e.target.closest("[data-lv-reset-row]");
    if (!back) return;
    const id = back.dataset.lvResetRow;
    x = { ...x, [id]: core.setDefaults(page, set)[id] };
    update();
    request(0);
    form.elements[id].focus(); // the button hides itself, so keep the keyboard in the row
  });
  form.querySelector("[data-lv-reset]").addEventListener("click", () => {
    x = core.setDefaults(page, set);
    update();
    request(0);
  });
  readyStatus();
}

// Switching sets moves every input the reader hasn't changed to the new set's default; the
// reader's own values stay.
function chooseSet(id) {
  if (id === set) return;
  const from = core.setDefaults(page, set), to = core.setDefaults(page, id);
  for (const d of page.INPUTS) if (x[d.id] === from[d.id]) x = { ...x, [d.id]: to[d.id] };
  set = id;
  update();
  request(0);
}
root.addEventListener("click", (e) => {
  const b = e.target.closest("[data-lv-set]");
  if (b) chooseSet(b.dataset.lvSet);
});
// The switch is a radio group: arrow keys, Home and End choose the next, previous, first or last.
root.addEventListener("keydown", (e) => {
  const b = e.target.closest("[data-lv-set]");
  if (!b) return;
  const all = [...b.parentNode.querySelectorAll("[data-lv-set]")], i = all.indexOf(b);
  const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[e.key];
  if (to == null) return;
  e.preventDefault();
  const n = all[(to + all.length) % all.length];
  chooseSet(n.dataset.lvSet);
  n.focus();
});
for (const el of root.querySelectorAll(".lv-sets")) el.hidden = false;

showForm();
if (core.toQuery(page, x, set)) request(0); // the link carries values: show them
// Otherwise run the model once in the background, so its caches are warm for the first change;
// the answer to a request no one waits for is ignored.
else if (form) worker.postMessage({ seq: -1, x });
