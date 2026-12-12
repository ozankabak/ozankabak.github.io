// The browser side of a live document (see live-core.js): enables the control panel, recomputes
// the model in a Web Worker when the reader changes a value, and fills the page with the result.
// Values that differ from the defaults go in the address bar, so a link keeps them.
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
let x = core.fromQuery(page, location.search);
let seq = 0, timer = null, urlTimer = null, broken = false;

worker.onmessage = (e) => {
  if (e.data.seq !== seq) return; // a newer request is on its way
  document.documentElement.classList.remove("lv-busy");
  if (e.data.error) { console.error(e.data.error); setStatus(t.w.failed); return; }
  try { core.fillDom(root, page, e.data.r, x, t); }
  catch (err) { console.error(err); setStatus(t.w.failed); return; }
  setStatus(core.toQuery(page, x) ? t.w.changed : t.w.ready);
};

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
  if (!form) return;
  const def = page.defaults();
  for (const d of page.INPUTS) {
    const el = form.elements[d.id];
    if (!el) continue;
    const shown = core.showInput(d, x[d.id], t);
    if (d.unit === "bool") el.checked = x[d.id];
    else if (el !== typing) el.value = el.type === "number" ? +(+x[d.id]).toPrecision(6) : x[d.id];
    if (el.type === "range") el.setAttribute("aria-valuetext", shown);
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
    const q = core.toQuery(page, x);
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
    x = { ...x, [id]: page.defaults()[id] };
    update();
    request(0);
    form.elements[id].focus(); // the button hides itself, so keep the keyboard in the row
  });
  form.querySelector("[data-lv-reset]").addEventListener("click", () => {
    x = page.defaults();
    update();
    request(0);
  });
  setStatus(t.w.ready);
}

showForm();
if (core.toQuery(page, x)) request(0); // the link carries values: show them
