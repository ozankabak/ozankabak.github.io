// The post's figures as SVG strings, drawn from the model's results. Colors come from the site's
// CSS variables, so the figures follow the light and dark themes.

// Each figure comes in two layouts: a wide one, and a narrow one for phones (class fig-narrow),
// where the wide one would have to scroll; the site's CSS shows one by the screen's width.
// W × H is the drawing's size. The plot runs from L to the figure's own right end, just enough
// room for the labels that figure puts to its right, so every drawing spans the column evenly,
// and from T down to B. yLab is the baseline of the y axis's title.
const WIDE = { W: 720, H: 340, L: 70, T: 30, B: 280, yLab: 20,
  right: { util: 625, plant: 690, month: 580, scale: 680 } };
const NARROW = { W: 380, H: 380, L: 46, T: 40, B: 332, yLab: 14, narrow: true,
  right: { util: 300, plant: 362, month: 362, scale: 352 } };

// Both layouts of one figure, for one figure place on the page.
const both = (draw) => draw(WIDE) + draw(NARROW);

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const f1 = (v) => (Math.round(v * 10) / 10).toString();

function frame(g, id, title, desc, body) {
  return `<svg class="figure-svg lv-fig${g.narrow ? " fig-narrow" : ""}" viewBox="0 0 ${g.W} ${g.H}" role="img" aria-labelledby="${id}-t ${id}-d" xmlns="http://www.w3.org/2000/svg">
<title id="${id}-t">${esc(title)}</title><desc id="${id}-d">${esc(desc)}</desc>
<style>
.lv-fig { font-family: var(--font); }
.lv-fig text { fill: var(--text); font-size: 13px; }
.lv-fig .lv-muted { fill: var(--muted); font-size: 12px; }
.lv-grid { stroke: var(--border); stroke-width: 1; }
.lv-a { fill: none; stroke: var(--accent); stroke-width: 2; }
.lv-b { fill: none; stroke: var(--text); stroke-width: 2; }
.lv-thin { fill: none; stroke: var(--text); stroke-width: 1.5; }
.lv-total { fill: none; stroke: var(--accent); stroke-width: 3; }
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

function axes(g, R, xs, ys, xTicks, yTicks, xLabel, yLabel) {
  const { L, B } = g;
  let s = "";
  for (const t of yTicks) {
    const y = ys(t.v);
    s += `<line class="lv-grid" x1="${L}" y1="${f1(y)}" x2="${R}" y2="${f1(y)}"/><text class="lv-muted" x="${L - 8}" y="${f1(y + 4)}" text-anchor="end">${esc(t.label)}</text>`;
  }
  for (const t of xTicks) {
    const x = xs(t.v);
    s += `<text class="lv-muted" x="${f1(x)}" y="${B + 18}" text-anchor="middle">${esc(t.label)}</text>`;
  }
  if (xLabel) s += `<text class="lv-muted" x="${(L + R) / 2}" y="${B + 40}" text-anchor="middle">${esc(xLabel)}</text>`;
  s += `<text class="lv-muted" x="4" y="${g.yLab}">${esc(yLabel)}</text>`;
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
  return both((gm) => utilizationIn(gm, r, t));
}

function utilizationIn(gm, r, t) {
  gm = fitL(gm, [0, 0.25, 0.5, 0.75, 1].map((v) => t.pct(v)));
  const { L, T, B } = gm, R = gm.right.util, id = gm.narrow ? "lv-util-n" : "lv-util";
  const xs = (v) => L + (v / 0.95) * (R - L), ys = (v) => B - v * (B - T);
  const rows = r.utilVsShift, s = r.x.shift;
  const lim = path(rows.map((p) => [xs(p.s), ys(p.limit)]));
  const a = steps(rows.map((p) => [xs(p.s), ys(p.aselsan)]));
  const g = steps(rows.map((p) => [xs(p.s), ys(p.group)]));
  const last = rows[rows.length - 1];
  const body = axes(gm, R, xs, ys,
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
  return frame(gm, id, t.l.utilTitle, t.l.utilDesc(r), body);
}

// 2. The plant's yearly cost per MWh used, if it had to run without the grid, against the share of
// the year's use its panels and batteries carry: their cost rises with the share, the generator's
// and its diesel's falls, and the chosen plant sits where the total is lowest. `top` is shared by
// both scales' figures, so switching between them compares like with like.
// The share axis starts at 50%, or lower if either chosen plant carries less.
const plantLo = (r) => Math.min(0.5, Math.floor(Math.min(r.aselsan.plant.cover, r.group.plant.cover) * 10) / 10);

export function plantTop(r) {
  const lo = plantLo(r);
  const totals = ["aselsan", "group"].flatMap((k) => {
    const d = r[k];
    return d.plant.frontier.filter((p) => p.cover >= lo && p.cover < 1).map((p) => (p.cost + p.generator + p.fuel) / d.mwhYear);
  });
  const ymax = Math.max(...totals, 1), step = niceStep(ymax / 4);
  return step * Math.ceil(ymax / step);
}

export function plantCost(r, t, key = "aselsan") {
  return both((gm) => plantCostIn(gm, r, t, key));
}

function plantCostIn(gm, r, t, key) {
  const d = r[key], mwh = d.mwhYear, top = plantTop(r);
  gm = fitL(gm, [0, 1, 2, 3, 4].map((i) => t.usd((i * top) / 4)));
  const { L, T, B } = gm, R = gm.right.plant;
  const lo = plantLo(r);
  const rows = d.plant.frontier.filter((p) => p.cover >= lo)
    .map((p) => ({ c: p.cover, store: p.cost / mwh, gen: (p.generator + p.fuel) / mwh, total: (p.cost + p.generator + p.fuel) / mwh }));
  const xs = (v) => L + ((v - lo) / (1 - lo)) * (R - L), ys = (v) => B - (v / top) * (B - T);
  const id = `lv-plant-${key}${gm.narrow ? "-n" : ""}`;
  let body = axes(gm, R, xs, ys,
    Array.from({ length: Math.round((1 - lo) * 10) + 1 }, (_, i) => lo + i / 10).map((v) => ({ v, label: t.pct(v) })),
    [0, 1, 2, 3, 4].map((i) => ({ v: (i * top) / 4, label: t.usd((i * top) / 4) })),
    t.l.xCover, t.l.yPlantCost);
  const line = (cls, f) => `<path class="${cls}" clip-path="url(#${id}-clip)" d="${path(rows.map((p) => [xs(p.c), ys(f(p))]))}"/>`;
  body += `<clipPath id="${id}-clip"><rect x="${L}" y="${T - 4}" width="${R - L + 4}" height="${B - T + 4}"/></clipPath>`;
  body += line("lv-thin", (p) => p.store) + line("lv-total", (p) => p.total);
  // The generator's own cost stays until the last hour is covered, then drops away at 100%: a
  // step, drawn as one, not a slope from 99%.
  const gen = rows.map((p) => [xs(p.c), ys(p.gen)]), n = rows.length;
  if (n > 1 && rows[n - 1].c === 1 && rows[n - 2].gen > 0) {
    const g = d.plant.frontier.find((p) => p.cover === rows[n - 2].c).generator / mwh;
    gen.splice(n - 1, 0, [xs(1), ys(g)]);
  }
  body += `<path class="lv-lim" clip-path="url(#${id}-clip)" d="${path(gen)}"/>`;
  // The chosen plant, with a guide down to its share.
  const cx = xs(d.plant.cover), cy = ys(d.plant.total / mwh);
  body += `<line class="lv-now" x1="${f1(cx)}" y1="${f1(cy)}" x2="${f1(cx)}" y2="${B}"/>`;
  body += `<circle class="lv-dot-a" cx="${f1(cx)}" cy="${f1(cy)}" r="6"><title>${esc(t.l[key])}: ${t.pct(d.plant.cover)}, ${t.usd(d.plant.total / mwh)}</title></circle>`;
  // Near the left edge the label starts at the dot, clear of the line names there; near the right
  // edge it ends at the dot.
  const nearLeft = cx < L + 150, nearRight = cx > R - 50;
  const [lx, anchor] = nearLeft ? [cx + 10, "start"] : nearRight ? [cx - 10, "end"] : [cx, "middle"];
  body += `<text x="${f1(lx)}" y="${f1(cy - 14)}" text-anchor="${anchor}" fill="var(--accent)">${esc(t.l.chosen(t.pct(d.plant.cover)))}</text>`;
  // Line names at the left end, kept apart; on a phone, where they would run into the lines, in a
  // legend under the chart.
  const first = rows[0];
  if (gm.narrow) {
    const lg = legend(gm, [["total", t.l.lTotal], ["lim", t.l.lGen], ["thin", t.l.lStore]], L, B + 58);
    body += lg.svg;
    gm = { ...gm, H: Math.max(gm.H, lg.bottom + 6) };
  } else if (first) {
    const labels = [["store", t.l.lStore], ["gen", t.l.lGen], ["total", t.l.lTotal]]
      // Panels and batteries rise to the right, so their name sits under the line, the others above.
      .map(([k, name]) => ({ name, y: Math.max(ys(Math.min(first[k], top)) + (k === "store" ? 18 : -6), T + 8), bold: k === "total" }))
      .sort((a, b) => a.y - b.y);
    for (let i = 1; i < labels.length; i++) labels[i].y = Math.max(labels[i].y, labels[i - 1].y + 16);
    for (const l of labels) body += `<text x="${L + 6}" y="${f1(l.y)}"${l.bold ? ' font-weight="600"' : ""}>${esc(l.name)}</text>`;
  }
  // Carrying every hour needs no generator but far more storage; it usually lies off the chart.
  const full = rows.find((p) => p.c === 1);
  if (full && full.total > top) body += `<text class="lv-muted" x="${R}" y="${T - 10}" text-anchor="end">${esc(t.l.fullOff(t.usd(full.total)))}</text>`;
  return frame(gm, id, t.l.plantTitle(key), t.l.plantDesc(r, key), body);
}

// 3. Average monthly solar output, use and surplus for one deployment's plant.
export function monthly(r, t, key = "aselsan") {
  return both((gm) => monthlyIn(gm, r, t, key));
}

function monthlyIn(gm, r, t, key) {
  const m = r[key].plant.monthly;
  const days = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const rows = m.map((x, i) => ({ used: (x.pv - x.spill) / days[i], sold: x.spill / days[i], use: x.use / days[i] }));
  const ymax = Math.max(...rows.map((x) => Math.max(x.used + x.sold, x.use)));
  const step = niceStep(ymax / 4), top = step * Math.ceil(ymax / step);
  gm = fitL(gm, [0, 1, 2, 3, 4].map((i) => t.num(i * top / 4)));
  const { L, T, B } = gm;
  const R = gm.right.month, bw = (R - L) / 12, xs = (i) => L + bw * (i + 0.5), ys = (v) => B - (v / top) * (B - T);
  // On a phone, every other month is named, so the names don't touch.
  const monthTicks = t.months.map((label, i) => ({ v: i, label })).filter((m) => !gm.narrow || m.v % 2 === 0);
  let body = axes(gm, R, xs, ys, monthTicks,
    [0, 1, 2, 3, 4].map((i) => ({ v: i * top / 4, label: t.num(i * top / 4) })),
    "", t.l.yKwhDay);
  rows.forEach((x, i) => {
    const x0 = xs(i) - bw * 0.32, w = bw * 0.64;
    body += `<rect class="lv-bar" x="${f1(x0)}" y="${f1(ys(x.used))}" width="${f1(w)}" height="${f1(B - ys(x.used))}"><title>${esc(t.months[i])}: ${esc(t.l.used)} ${t.num(x.used)} kWh</title></rect>`;
    body += `<rect class="lv-bar-soft" x="${f1(x0)}" y="${f1(ys(x.used + x.sold))}" width="${f1(w)}" height="${f1(ys(x.used) - ys(x.used + x.sold))}"><title>${esc(t.months[i])}: ${esc(t.l.sold)} ${t.num(x.sold)} kWh</title></rect>`;
  });
  body += `<path class="lv-b" d="${path(rows.map((x, i) => [xs(i), ys(x.use)]))}"/>`;
  // The legend: to the right of the plot, or on a phone under it.
  const keys = [["bar", t.l.used], ["bar-soft", t.l.sold], ["b", t.l.use]];
  if (gm.narrow) {
    const lg = legend(gm, keys, L, B + 30);
    body += lg.svg;
    gm = { ...gm, H: Math.max(gm.H, lg.bottom + 6) };
  } else {
    keys.forEach(([kind, name], i) => { body += legend(gm, [[kind, name]], R + 8, T + 2 + 22 * i).svg; });
  }
  return frame(gm, `lv-month-${key}${gm.narrow ? "-n" : ""}`, t.l.monthTitle(r, key), t.l.monthDesc(r, key), body);
}

// 4. Cost per engineer per month against the number of engineers, on grid power.
export function scale(r, t) {
  return both((gm) => scaleIn(gm, r, t));
}

function scaleIn(gm, r, t) {
  const pts = r.costVsScale, lx = (v) => Math.log10(v);
  const x0 = lx(pts[0].engineers), x1 = lx(pts[pts.length - 1].engineers);
  const ymax = Math.max(...pts.map((p) => p.perEngMonth));
  const step = niceStep(ymax / 4), top = step * Math.ceil(ymax / step);
  gm = fitL(gm, [0, 1, 2, 3, 4].map((i) => t.usd(i * top / 4)));
  const { L, T, B } = gm, R = gm.right.scale;
  const xs = (v) => L + ((lx(v) - x0) / (x1 - x0)) * (R - L), ys = (v) => B - (v / top) * (B - T);
  // On a phone, only the powers of ten, so the labels don't touch.
  const ticks = gm.narrow ? [1000, 10000, 100000] : [1000, 3000, 10000, 30000, 100000, 200000];
  let body = axes(gm, R, xs, ys,
    ticks.map((v) => ({ v, label: t.num(v) })),
    [0, 1, 2, 3, 4].map((i) => ({ v: i * top / 4, label: t.usd(i * top / 4) })),
    t.l.xEngineers, t.l.yPerEng);
  body += `<path class="lv-a" d="${path(pts.map((p) => [xs(p.engineers), ys(p.perEngMonth)]))}"/>`;
  for (const [k, cls] of [["aselsan", "lv-dot-a"], ["group", "lv-dot-b"]]) {
    const d = r[k];
    body += `<circle class="${cls}" cx="${f1(xs(d.engineers))}" cy="${f1(ys(d.grid.perEngMonth))}" r="5"><title>${esc(t.l[k])}: ${t.usd(d.grid.perEngMonth, 2)}</title></circle>`;
    body += `<text x="${f1(xs(d.engineers) + 8)}" y="${f1(ys(d.grid.perEngMonth) - 8)}">${esc(t.l[k])}</text>`;
  }
  return frame(gm, gm.narrow ? "lv-scale-n" : "lv-scale", t.l.scaleTitle, t.l.scaleDesc(r), body);
}

// A label's width in the drawing, roughly: about 7 units a character at 13px.
const textWidth = (s) => String(s).length * 7;

// The layout with its left edge moved right, if need be, to fit the y axis's labels (12px).
const fitL = (gm, labels) => ({ ...gm, L: Math.max(gm.L, Math.ceil(14 + Math.max(...labels.map((l) => String(l).length)) * 6.5)) });

// A legend in rows from (x, y), wrapping at the drawing's right edge. Each item is [kind, name],
// the kind being the class of the line or box it shows. Returns the SVG and the y below it.
function legend(gm, items, x, y) {
  let s = "", kx = x, ky = y;
  for (const [kind, name] of items) {
    const w = 18 + textWidth(name);
    if (kx > x && kx + w > gm.W - 4) { kx = x; ky += 22; }
    s += kind.startsWith("bar")
      ? `<rect class="lv-${kind}" x="${kx}" y="${ky}" width="12" height="12"/>`
      : `<line class="lv-${kind}" x1="${kx}" y1="${ky + 6}" x2="${kx + 12}" y2="${ky + 6}"/>`;
    s += `<text x="${kx + 18}" y="${ky + 11}">${esc(name)}</text>`;
    kx += w + 16;
  }
  return { svg: s, bottom: ky + 16 };
}

function niceStep(v) {
  const p = Math.pow(10, Math.floor(Math.log10(v))), m = v / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
}
