// The post's figures as SVG strings, drawn from the model's results. Colors come from the site's
// CSS variables, so the figures follow the light and dark themes.

import { FIXED } from "./inputs.js";

const W = 720, H = 340, L = 70, R = 560, T = 30, B = 280;

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const f1 = (v) => (Math.round(v * 10) / 10).toString();

function frame(id, title, desc, body) {
  return `<svg class="figure-svg lv-fig" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="${id}-t ${id}-d" xmlns="http://www.w3.org/2000/svg">
<title id="${id}-t">${esc(title)}</title><desc id="${id}-d">${esc(desc)}</desc>
<style>
.lv-fig { font-family: var(--font); }
.lv-fig text { fill: var(--text); font-size: 13px; }
.lv-fig .lv-muted { fill: var(--muted); font-size: 12px; }
.lv-grid { stroke: var(--border); stroke-width: 1; }
.lv-a { fill: none; stroke: var(--accent); stroke-width: 2; }
.lv-b { fill: none; stroke: var(--text); stroke-width: 2; }
.lv-lim { fill: none; stroke: var(--muted); stroke-width: 1.5; stroke-dasharray: 5 4; }
.lv-dot-a { fill: var(--accent); stroke: var(--bg); stroke-width: 2; }
.lv-dot-b { fill: var(--text); stroke: var(--bg); stroke-width: 2; }
.lv-bar { fill: var(--accent); }
.lv-bar-soft { fill: var(--accent); opacity: .35; }
.lv-now { stroke: var(--muted); stroke-width: 1; stroke-dasharray: 2 3; }
</style>
${body}
</svg>`;
}

function axes(xs, ys, xTicks, yTicks, xLabel, yLabel) {
  let s = "";
  for (const t of yTicks) {
    const y = ys(t.v);
    s += `<line class="lv-grid" x1="${L}" y1="${f1(y)}" x2="${R}" y2="${f1(y)}"/><text class="lv-muted" x="${L - 8}" y="${f1(y + 4)}" text-anchor="end">${esc(t.label)}</text>`;
  }
  for (const t of xTicks) {
    const x = xs(t.v);
    s += `<text class="lv-muted" x="${f1(x)}" y="${B + 18}" text-anchor="middle">${esc(t.label)}</text>`;
  }
  s += `<text class="lv-muted" x="${(L + R) / 2}" y="${B + 40}" text-anchor="middle">${esc(xLabel)}</text>`;
  s += `<text class="lv-muted" x="4" y="${T - 10}">${esc(yLabel)}</text>`;
  return s;
}

const path = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${f1(p[0])} ${f1(p[1])}`).join(" ");
// Step line: holds each value until the next x.
const steps = (pts) => {
  const out = [];
  pts.forEach((p, i) => { if (i) out.push([p[0], pts[i - 1][1]]); out.push(p); });
  return path(out);
};

// 1. Utilization against the share of work moved out of busy hours.
export function utilization(r, t) {
  const xs = (v) => L + (v / 0.95) * (R - L), ys = (v) => B - v * (B - T);
  const rows = r.utilVsShift, s = r.x.shift;
  const lim = path(rows.map((p) => [xs(p.s), ys(p.limit)]));
  const a = steps(rows.map((p) => [xs(p.s), ys(p.aselsan)]));
  const g = steps(rows.map((p) => [xs(p.s), ys(p.group)]));
  const last = rows[rows.length - 1];
  const body = axes(xs, ys,
    [0, 0.2, 0.4, 0.6, 0.8].map((v) => ({ v, label: t.pct(v) })),
    [0, 0.25, 0.5, 0.75, 1].map((v) => ({ v, label: t.pct(v) })),
    t.l.xShift, t.l.yUtil)
    + `<line class="lv-now" x1="${f1(xs(s))}" y1="${T}" x2="${f1(xs(s))}" y2="${B}"/>`
    + `<path class="lv-lim" d="${lim}"/><path class="lv-b" d="${g}"/><path class="lv-a" d="${a}"/>`
    + `<circle class="lv-dot-a" cx="${f1(xs(s))}" cy="${f1(ys(r.aselsan.util))}" r="5"><title>${esc(t.l.aselsan)}: ${t.pct(r.aselsan.util)}</title></circle>`
    + `<circle class="lv-dot-b" cx="${f1(xs(s))}" cy="${f1(ys(r.group.util))}" r="5"><title>${esc(t.l.group)}: ${t.pct(r.group.util)}</title></circle>`
    + `<text x="${R + 8}" y="${f1(ys(last.aselsan) + 4)}" fill="var(--accent)">${esc(t.l.aselsan)}</text>`
    + `<text x="${R + 8}" y="${f1(ys(last.group) + (Math.abs(last.group - last.aselsan) < 0.06 ? 18 : 4))}">${esc(t.l.group)}</text>`
    + `<text class="lv-muted" x="${R + 8}" y="${f1(ys(Math.min(1, last.limit)) - 8)}">${esc(t.l.limit)}</text>`;
  return frame("lv-util", t.l.utilTitle, t.l.utilDesc(r), body);
}

// 2. Cheapest panels and batteries for each share of the load they carry without the grid,
// per MWh of the load's yearly use, so both scales share an axis.
export function frontier(r, t) {
  const series = ["aselsan", "group"].map((k) => {
    const d = r[k], mwh = d.mwhYear;
    return d.plant.frontier.filter((p) => p.cover >= 0.5).map((p) => [p.cover, p.cost / mwh]);
  });
  const ymax = Math.max(...series.flat().map((p) => p[1]).filter((v) => v < 1e9), 1);
  const top = Math.ceil(ymax / 50) * 50;
  const xs = (v) => L + ((v - 0.5) / 0.5) * (R - L), ys = (v) => B - (v / top) * (B - T);
  const tick = top / 4;
  let body = axes(xs, ys,
    [0.5, 0.6, 0.7, 0.8, 0.9, 1].map((v) => ({ v, label: t.pct(v) })),
    [0, 1, 2, 3, 4].map((i) => ({ v: i * tick, label: t.usd(i * tick) })),
    t.l.xCover, t.l.yPlantCost);
  const cls = ["lv-a", "lv-b"], dot = ["lv-dot-a", "lv-dot-b"], names = [t.l.aselsan, t.l.group];
  series.forEach((pts, i) => { body += `<path class="${cls[i]}" d="${path(pts.map((p) => [xs(p[0]), ys(p[1])]))}"/>`; });
  ["aselsan", "group"].forEach((k, i) => {
    const d = r[k], cost = (d.own.capex.pv / FIXED.pv_life + d.plant.kwp * FIXED.pv_om + d.own.capex.battery / FIXED.bat_life) / d.mwhYear;
    body += `<circle class="${dot[i]}" cx="${f1(xs(d.plant.cover))}" cy="${f1(ys(cost))}" r="5"><title>${esc(names[i])}: ${t.pct(d.plant.cover)}</title></circle>`;
    const end = series[i][series[i].length - 1];
    if (!end) return;
    const other = series[1 - i][series[1 - i].length - 1];
    const same = other && Math.abs(end[1] - other[1]) < 0.05 * top;
    if (same && i === 1) return; // one label for curves that end together
    body += `<text x="${f1(Math.min(xs(end[0]) + 8, R + 8))}" y="${f1(Math.max(ys(end[1]), T + 10) + (i ? 16 : 0))}" ${i || same ? "" : 'fill="var(--accent)"'}>${esc(same ? t.l.both : names[i])}</text>`;
  });
  return frame("lv-front", t.l.frontTitle, t.l.frontDesc(r), body);
}

// 3. Average monthly solar output, use and surplus for one deployment's plant.
export function monthly(r, t, key = "aselsan") {
  const m = r[key].plant.monthly;
  const days = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const rows = m.map((x, i) => ({ used: (x.pv - x.spill) / days[i], sold: x.spill / days[i], use: x.use / days[i] }));
  const ymax = Math.max(...rows.map((x) => Math.max(x.used + x.sold, x.use)));
  const step = niceStep(ymax / 4), top = step * Math.ceil(ymax / step);
  const bw = (R - L) / 12, xs = (i) => L + bw * (i + 0.5), ys = (v) => B - (v / top) * (B - T);
  let body = axes(xs, ys, t.months.map((label, i) => ({ v: i, label })),
    [0, 1, 2, 3, 4].map((i) => ({ v: i * top / 4, label: t.num(i * top / 4) })),
    "", t.l.yKwhDay);
  rows.forEach((x, i) => {
    const x0 = xs(i) - bw * 0.32, w = bw * 0.64;
    body += `<rect class="lv-bar" x="${f1(x0)}" y="${f1(ys(x.used))}" width="${f1(w)}" height="${f1(B - ys(x.used))}"><title>${esc(t.months[i])}: ${esc(t.l.used)} ${t.num(x.used)} kWh</title></rect>`;
    body += `<rect class="lv-bar-soft" x="${f1(x0)}" y="${f1(ys(x.used + x.sold))}" width="${f1(w)}" height="${f1(ys(x.used) - ys(x.used + x.sold))}"><title>${esc(t.months[i])}: ${esc(t.l.sold)} ${t.num(x.sold)} kWh</title></rect>`;
  });
  body += `<path class="lv-b" d="${path(rows.map((x, i) => [xs(i), ys(x.use)]))}"/>`;
  body += `<rect class="lv-bar" x="${R + 8}" y="${T + 2}" width="12" height="12"/><text x="${R + 26}" y="${T + 13}">${esc(t.l.used)}</text>`;
  body += `<rect class="lv-bar-soft" x="${R + 8}" y="${T + 24}" width="12" height="12"/><text x="${R + 26}" y="${T + 35}">${esc(t.l.sold)}</text>`;
  body += `<line class="lv-b" x1="${R + 8}" y1="${T + 52}" x2="${R + 20}" y2="${T + 52}"/><text x="${R + 26}" y="${T + 56}">${esc(t.l.use)}</text>`;
  return frame("lv-month", t.l.monthTitle(r, key), t.l.monthDesc(r, key), body);
}

// 4. Cost per engineer per month against the number of engineers, on grid power.
export function scale(r, t) {
  const pts = r.costVsScale, lx = (v) => Math.log10(v);
  const x0 = lx(pts[0].engineers), x1 = lx(pts[pts.length - 1].engineers);
  const ymax = Math.max(...pts.map((p) => p.perEngMonth));
  const step = niceStep(ymax / 4), top = step * Math.ceil(ymax / step);
  const xs = (v) => L + ((lx(v) - x0) / (x1 - x0)) * (R - L), ys = (v) => B - (v / top) * (B - T);
  let body = axes(xs, ys,
    [1000, 3000, 10000, 30000, 100000, 200000].map((v) => ({ v, label: t.num(v) })),
    [0, 1, 2, 3, 4].map((i) => ({ v: i * top / 4, label: t.usd(i * top / 4) })),
    t.l.xEngineers, t.l.yPerEng);
  body += `<path class="lv-a" d="${path(pts.map((p) => [xs(p.engineers), ys(p.perEngMonth)]))}"/>`;
  for (const [k, cls] of [["aselsan", "lv-dot-a"], ["group", "lv-dot-b"]]) {
    const d = r[k];
    body += `<circle class="${cls}" cx="${f1(xs(d.engineers))}" cy="${f1(ys(d.grid.perEngMonth))}" r="5"><title>${esc(t.l[k])}: ${t.usd(d.grid.perEngMonth, 2)}</title></circle>`;
    body += `<text x="${f1(xs(d.engineers) + 8)}" y="${f1(ys(d.grid.perEngMonth) - 8)}">${esc(t.l[k])}</text>`;
  }
  return frame("lv-scale", t.l.scaleTitle, t.l.scaleDesc(r), body);
}

function niceStep(v) {
  const p = Math.pow(10, Math.floor(Math.log10(v))), m = v / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
}
