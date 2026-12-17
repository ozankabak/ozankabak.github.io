// The model behind the post: from engineers to tokens per second, servers, power, a power plant
// of the deployment's own and money. Pure functions of the inputs (inputs.js) and the hourly
// solar data (solar.js); the same code renders the page at build time and in the browser.

import { FIXED } from "./inputs.js";
import * as solar from "./solar.js";

// ---------------------------------------------------------------------------------------------
// Throughput: tokens/s per GPU, uncached prompt tokens plus output.
// ---------------------------------------------------------------------------------------------
// Per GPU: memory (bytes), bandwidth (bytes/s), dense 8-bit compute (FLOP/s).
export const GPU = {
  MI300X: { hbm: 192e9, bw: 5.3e12, flops: 2.615e15 },
  B300: { hbm: 268e9, bw: 8.0e12, flops: 4.5e15 },
};
// Weight bytes split into always-read and routed experts; active parameters; experts E, k;
// KV-cache bytes per token.
export const LLM = {
  R1: { dense: 18e9, routed: 653e9, active: 37e9, E: 256, k: 8, kv: 70e3 },
  Kimi: { dense: 114e9, routed: 1446e9, active: 104e9, E: 896, k: 16, kv: 17e3 },
  Qwen4: { dense: 2.0e9, routed: 33.0e9, active: 3e9, E: 256, k: 8, kv: 21e3 },
};
// InferenceX: R1 on MI300X (run page, SGLang FP8); R1 on B300 (comparison page, best FP8
// configurations: 7,185 at 23, 6,695 at 33, 6,132 at 44 tokens/s per user; 30 interpolated, 50
// extrapolated); gpt-oss-120b on MI300X (run page, vLLM); gpt-oss-120b on one B200 (benchmark API,
// TensorRT-LLM FP4, one GPU per copy: 65,459 at 29.04, 50,934 at 44.86, 40,928 at 72.5; interpolated);
// Kimi K3.1 Pro on one 8-GPU B300 server (AgentX, vLLM with a draft model, run of 4 December
// 2026, uncached prompt tokens plus output: 1,328.5 at 35.47, 1,089.0 at 55.93; extrapolated to 30);
// DeepSeek V4.1 Flash on one 8-GPU B300 server (AgentX, vLLM with its 4- and 8-bit weights and
// MTP, run of 10 November 2026, counted the same way: 26,834 at 83.47, 29,968 at 57.41; extended to
// 50, and held there below it, since the gains flatten as the server fills).
const lerp = (x0, y0, x1, y1, x) => y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
export const MEASURED = {
  30: { R1_MI300X: 629, R1_B300: 6695 + ((7185 - 6695) * 3) / 10, gptoss_MI300X: 10570,
    gptoss_B200: lerp(29.04, 65459, 44.86, 50934, 30), Kimi_B300: lerp(35.47, 1328.5, 55.93, 1089.0, 30),
    dsflash_B300: lerp(83.47, 26834, 57.41, 29968, 50) },
  50: { R1_MI300X: 303, R1_B300: 6132 - ((6695 - 6132) * 6) / 11, gptoss_MI300X: 8067,
    gptoss_B200: lerp(44.86, 50934, 72.5, 40928, 50), Kimi_B300: lerp(35.47, 1328.5, 55.93, 1089.0, 50),
    dsflash_B300: lerp(83.47, 26834, 57.41, 29968, 50) },
};

function gpusPerReplica(m, g) {
  const w = LLM[m].dense + LLM[m].routed;
  let n = 1;
  while (n * GPU[g].hbm < 1.15 * w) n *= 2;
  return w > 200e9 ? Math.max(n, 8) : n;
}

function stepTime(m, g, B, n, isl = 8192, osl = 1024) {
  const p = LLM[m], h = GPU[g];
  const touched = 1 - Math.pow(1 - p.k / p.E, B);
  const bytes = p.dense + touched * p.routed + B * (isl + osl / 2) * p.kv;
  const flops = B * (1 + isl / osl) * 2 * p.active;
  return bytes / (n * h.bw) + flops / (n * h.flops);
}

// Roofline: total tokens/s per GPU when each decode step may take 1/s seconds at efficiency eff.
function roofline(m, g, eff, s, isl = 8192, osl = 1024) {
  const n = gpusPerReplica(m, g);
  let lo = 0, hi = 1e5;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (stepTime(m, g, mid, n, isl, osl) <= eff / s) lo = mid; else hi = mid;
  }
  const cap = (n * GPU[g].hbm - LLM[m].dense - LLM[m].routed) / ((isl + osl) * LLM[m].kv);
  return ((isl + osl) / osl) * s * Math.min(lo, cap) / n;
}

function calibrate(g, s) {
  let lo = 1e-5, hi = 1;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (roofline("R1", g, mid, s) < MEASURED[s][`R1_${g}`]) lo = mid; else hi = mid;
  }
  return lo;
}

// Kimi on the B300: measured directly (AgentX). Kimi on the MI300X, and the B300 check in the
// post's first appendix: R1 measured on the GPU times the roofline ratio Kimi/R1 (taken at 30
// tokens/s per user). Qwen4: gpt-oss-120b, the closest model measured at this setting, on each GPU's
// nearest measurement: the MI300X itself, and for the B300 the B200 (same memory bandwidth, less
// compute and memory), unchanged.
export function kimiRoofline(g, speed) {
  const e30 = calibrate(g, 30);
  return MEASURED[speed][`R1_${g}`] * roofline("Kimi", g, e30, 30) / roofline("R1", g, e30, 30);
}

export function throughput(speed) {
  const m = MEASURED[speed];
  return {
    Kimi_MI300X: kimiRoofline("MI300X", speed),
    Kimi_B300: m.Kimi_B300,
    Qwen4_MI300X: m.gptoss_MI300X,
    Qwen4_B300: m.gptoss_B200,
    DeepSeek_B300: m.dsflash_B300,
  };
}

// The mid-size model: DeepSeek V4.1 Flash, or Qwen4 if the reader picks it. `tokens` is the output
// tokens it spends per task of Artificial Analysis's index against Kimi K3.1 Pro's (72,239), which
// the post assumes holds for all of its tokens. The MI300X (the Exabox appendix) always uses Qwen4:
// the only MI300X measurement of DeepSeek V4.1 Flash runs too few requests at once.
export const MID = {
  qwen: { tp: "Qwen4", tokens: 205075 / 72239 },
  deepseek: { tp: "DeepSeek", tokens: 207899 / 72239 },
};
export const midKey = (x, gpu = "B300") => (x.qwen || gpu !== "B300" ? "qwen" : "deepseek");
export function mid(x, tp, gpu = "B300") {
  const m = MID[midKey(x, gpu)];
  return { tp: tp[`${m.tp}_${gpu}`] * (gpu === "B300" ? x.mid_factor : 1), tokens: m.tokens * x.mid_tokens };
}

// ---------------------------------------------------------------------------------------------
// Demand and sizing
// ---------------------------------------------------------------------------------------------
const WEEK = (x) => x.work_hours * 3600;

// Weekly tokens of one engineer, interpolated between the median and P90 users.
export function perEngineer(x) {
  const t = x.usage;
  return {
    prompt: x.median_prompt + t * (x.p90_prompt - x.median_prompt),
    output: x.median_output + t * (x.p90_output - x.median_output),
  };
}

// Peak tokens/s (uncached input plus output) at the top model's token counts.
export function demand(x, engineers) {
  const e = perEngineer(x), k = x.peak_factor, T = WEEK(x);
  const agents = (engineers * (x.uncached * e.prompt + e.output)) / T * k;
  const chat = (engineers * x.other_ratio * x.chat_prompts * FIXED.workdays * x.chat_tokens) / T * k;
  return { agents, chat, peak: agents + chat };
}

// Peak tokens/s one 8-GPU server covers at the blend.
export function serverCapacity(x, tp, gpu = "B300", n = 8) {
  const kimi = tp[`Kimi_${gpu}`] * (gpu === "B300" ? x.kimi_factor : 1);
  const m = mid(x, tp, gpu);
  return 1 / (x.blend / (kimi * n) + ((1 - x.blend) * m.tokens) / (m.tp * n));
}

// Servers needed, and their load in working and other hours (shares of capacity). A share s of
// the work moves out of the busy hours: into the other hours first, then into spare capacity in
// working hours. Capacity covers the interactive busiest hour and the week's total work.
export function sizing(x, load) {
  const k = x.peak_factor, s = x.shift, wh = x.work_hours, h = FIXED.week_hours;
  const week = (load / k) * wh;
  const need = Math.max((1 - s) * load, week / h);
  const n = Math.max(x.min_servers, Math.ceil(need - 1e-9));
  const off = Math.min((s * week) / (h - wh), n);
  const work = (week - off * (h - wh)) / wh;
  return { n, uWork: work / n, uOff: off / n, util: week / h / n, need };
}

// Draw per kW of full power: idle share for the servers on, the rest in proportion to the load.
export function draw(x, n, util) {
  const i = x.idle_share;
  let on = 1;
  if (x.powerdown) on = Math.min(1, Math.max(FIXED.floor_on / n, util / x.on_util));
  return i * on + (1 - i) * util;
}

// ---------------------------------------------------------------------------------------------
// One deployment
// ---------------------------------------------------------------------------------------------
function deployment(x, tp, engineers, plantFor) {
  const d = demand(x, engineers), cap = serverCapacity(x, tp);
  const load = d.peak / cap;
  const z = sizing(x, load);
  const n = z.n;
  const itKw = n * x.server_kw, kw = itKw * x.cooling;
  const pWork = draw(x, n, z.uWork), pOff = draw(x, n, z.uOff);
  const wh = x.work_hours, h = FIXED.week_hours;
  const avgShare = (wh * pWork + (h - wh) * pOff) / h;
  const avgKw = avgShare * kw, kwhYear = avgKw * 8760;

  const capex = {
    compute: n * x.server_price,
    integration: n * x.integration,
    container: itKw * x.container_per_kw,
  };
  // Each purchase is paid off like a loan over its life, at the interest rate; the servers keep
  // a residual value at the end of the write-off. Energy flows that follow the grid price
  // (power bought, surplus sold) are averaged over the plant's life at the price trend.
  const i = x.interest, wo = x.writeoff_years;
  const crf = (n) => (i === 0 ? 1 / n : i / (1 - (1 + i) ** -n));
  const lev = levelize(i, x.power_trend, FIXED.pv_life);
  const hardwareYear = (capex.compute * (1 - x.residual * (1 + i) ** -wo) + capex.integration + capex.container) * crf(wo);
  const staff = x.ops_staff * x.ops_cost;
  const support = n * x.support;

  const grid = {
    capex: { ...capex },
    opex: { staff, support, power: kwhYear * x.tariff },
  };
  grid.annual = { hardware: hardwareYear, support, staff, power: grid.opex.power * lev };

  // Own plant: panels, batteries and a generator sized to carry the load without the grid; the
  // grid stays connected, buys the surplus and supplies the unmet hours while it works.
  const pl = plantFor(pWork, pOff);
  const kwp = pl.kwp * kw, kwh = pl.kwh * kw, genKw = pl.unmet > 0 ? kw : 0;
  const pvYearKwh = pl.gen * kwhYear;                       // solar produced, kWh/year
  let soldKwh = pl.spill * kwhYear;
  const unpaid = Math.max(0, pvYearKwh - 2 * kwhYear);     // above twice the yearly use: unpaid
  const paidKwh = Math.max(0, soldKwh - unpaid);
  const plant = {
    kwp, kwh, genKw, unmet: pl.unmet, cover: 1 - pl.unmet,
    soldMwh: soldKwh / 1e3, paidMwh: paidKwh / 1e3, sales: paidKwh * x.sell,
    ha: FIXED.land_ha_per_mwp.map((a) => (kwp / 1000) * a),
    // Yearly cost of the chosen plant if it ran without the grid: panels and batteries, and in total
    // with the generator and diesel. The frontier gives the same for each share, cheapest plant first.
    store: pl.store * kw, total: pl.total * kw,
    frontier: pl.frontier.map((p) => ({ cover: p.cover, cost: p.cost * kw, generator: p.generator * kw, fuel: p.fuel * kw })),
    monthly: pl.monthly.map((m) => ({ pv: m.pv * kw, use: m.use * kw, spill: m.spill * kw, unmet: m.unmet * kw })),
  };
  const own = {
    capex: { ...capex, pv: kwp * x.pv_capex, battery: kwh * x.bat_capex, generator: genKw * x.gen_capex },
  };
  const maint = kwp * FIXED.pv_om + genKw * FIXED.gen_fixed_om;
  const gridBought = pl.unmet * kwhYear * x.tariff;
  own.opex = { staff, support, power: maint + gridBought - plant.sales };
  own.opexParts = { maint, gridBought, sales: plant.sales };
  own.plantWriteoff = own.capex.pv * crf(FIXED.pv_life) + own.capex.battery * crf(FIXED.bat_life)
    + own.capex.generator * crf(FIXED.gen_life);
  own.annual = {
    hardware: hardwareYear, support, staff,
    power: maint + (gridBought - plant.sales) * lev + own.plantWriteoff,
  };

  for (const o of [grid, own]) {
    o.capexTotal = sum(o.capex);
    o.opexTotal = sum(o.opex);
    o.annualTotal = sum(o.annual);
    o.writeoff = o.annualTotal - o.opexTotal;
    o.perEngMonth = o.annualTotal / engineers / 12;
  }
  return {
    engineers, others: engineers * x.other_ratio, demand: d, load, ...z, itKw, kw,
    pWork, pOff, avgKw, avgShare, mwhYear: kwhYear / 1e3, grid, own, plant,
    premium: own.capexTotal - grid.capexTotal,
    cashSaving: grid.opexTotal - own.opexTotal,
  };
}

// Factor that turns a first-year cost growing by `g` a year into its level yearly equivalent
// over `n` years at interest `i`.
function levelize(i, g, n) {
  let pv = 0, an = 0;
  for (let t = 1; t <= n; t++) { pv += ((1 + g) / (1 + i)) ** (t - 1) / (1 + i); an += 1 / (1 + i) ** t; }
  return pv / an;
}

const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);

// Per-engineer cost on grid power only, without the solar optimizer (for curves and the
// sensitivity table).
function gridOnly(x, tp, engineers) {
  return deployment(x, tp, engineers, () => ({ kwp: 0, kwh: 0, unmet: 0, spill: 0, gen: 0, store: 0, total: 0, frontier: [], monthly: [] }));
}

// ---------------------------------------------------------------------------------------------
// Everything the post shows
// ---------------------------------------------------------------------------------------------
export function compute(x, pv) {
  const tp = throughput(x.speed);
  const cal = solar.calendar(x.work_hours, FIXED.utc_offset, FIXED.workday_start);
  const c = { ...FIXED, pv_capex: x.pv_capex, bat_capex: x.bat_capex, gen_capex: x.gen_capex, diesel: x.diesel, interest: x.interest };
  const cache = new Map();
  const plantFor = (pw, po) => {
    const key = `${pw.toFixed(5)}|${po.toFixed(5)}`;
    if (!cache.has(key)) cache.set(key, solar.optimize(pv, cal, pw, po, c));
    return cache.get(key);
  };

  const aselsan = deployment(x, tp, x.aselsan_engineers, plantFor);
  const group = deployment(x, tp, x.group_engineers, plantFor);
  const cap = serverCapacity(x, tp);
  const a = x.work_hours / FIXED.week_hours / x.peak_factor; // week's average / peak

  // Curves
  const utilVsShift = [];
  for (let s = 0; s <= 0.951; s += 0.01) {
    const y = { ...x, shift: s };
    const row = { s, limit: Math.min(1, a / (1 - s)) };
    for (const [name, dep] of [["aselsan", aselsan], ["group", group]]) row[name] = sizing(y, dep.load).util;
    utilVsShift.push(row);
  }
  const costVsScale = [];
  for (const e of [1000, 2000, 3000, 5000, 7500, 10000, 15000, 20000, 30000, 40000, 50000, 75000, 100000, 150000, 200000]) {
    const g = gridOnly(x, tp, e);
    costVsScale.push({ engineers: e, perEngMonth: g.grid.perEngMonth, n: g.n, util: g.util });
  }

  // API prices, per engineer per month, for the same tokens (cached prompt tokens free, or not).
  const e = perEngineer(x), weeks = 52 / 12, P = FIXED.api_price, M = P[midKey(x)], midTokens = mid(x, tp).tokens;
  const api = [0, 1].map((cachedBilled) => {
    const prompt = e.prompt * (x.uncached + (1 - x.uncached) * cachedBilled);
    return weeks * (x.blend * (prompt * P.kimi[0] + e.output * P.kimi[1]) / 1e6
      + (1 - x.blend) * midTokens * (prompt * M[0] + e.output * M[1]) / 1e6);
  });

  return {
    x, tp, cap, a,
    perServer: { gpus: 8, kimi: tp.Kimi_B300 * x.kimi_factor * 8, mid: mid(x, tp).tp * 8 },
    tokensPerMillion: cap / ((x.server_price + x.integration) / 1e6),
    aselsan, group,
    api,
    apiRatio: api.map((p) => p / aselsan.own.perEngMonth),
    claudeRatio: FIXED.claude_code.map((p) => p / aselsan.own.perEngMonth),
    rdShare: aselsan.own.capexTotal / FIXED.rd_spend,
    utilVsShift, costVsScale,
    sensitivity: sensitivity(x),
  };
}

// One input changed at a time from the reader's current values, grid power, both scales.
export const SENSITIVITY = [
  ["reference", {}],
  ["shift_half", { shift: 0.5 }],
  ["shift_none", { shift: 0 }],
  ["blend_0", { blend: 0 }],
  ["blend_half", { blend: 0.5 }],
  ["blend_all", { blend: 1 }],
  ["speed_50", { speed: 50 }],
  ["kimi_half", { kimi_factor: 0.5 }],
  ["mid_half", { mid_factor: 0.5 }],
  // The other mid-size model.
  (x) => [x.qwen ? "mid_deepseek" : "mid_qwen", { qwen: !x.qwen }],
  ["peak_3", { peak_factor: 3 }],
  ["typical", { usage: 0 }],
  ["no_powerdown", { powerdown: false, idle_share: 0.4 }],
  ["writeoff_4", { writeoff_years: 4 }],
  ["writeoff_6", { writeoff_years: 6 }],
  ["no_residual", { residual: 0 }],
  ["no_interest", { interest: 0 }],
  ["ops_2", { ops_staff: 2 }],
  ["prices_low", { server_price: 500000, integration: 50000, container_per_kw: 3300 }],
  ["prices_high", { server_price: 650000, integration: 100000, container_per_kw: 6500 }],
];

// Kimi served across several servers pooled, with prompt processing and generation on separate
// GPUs: InferenceX AgentX measured about 2,020 tokens/s per B300 in this post's unit on 5 servers
// at 71 tokens/s per user, against about 1,160 on one server alone at 50 (Kimi K3.1 Pro, vLLM,
// 4 December 2026). Only at the group's scale, which needs at least as many servers.
export const POOLED = { factor: 1.7, servers: 5 };
export function pooled(x) {
  const y = { ...x, kimi_factor: x.kimi_factor * POOLED.factor };
  const g = gridOnly(y, throughput(y.speed), y.group_engineers);
  return { n: g.n, perEngMonth: g.grid.perEngMonth };
}

export function sensitivity(x) {
  return SENSITIVITY.map((row) => {
    const [id, over] = typeof row === "function" ? row(x) : row;
    const y = { ...x, ...over };
    const tp = throughput(y.speed);
    const a = gridOnly(y, tp, y.aselsan_engineers), g = gridOnly(y, tp, y.group_engineers);
    return { id, changes: Object.keys(over).length > 0,
      aselsan: { n: a.n, util: a.util, perEngMonth: a.grid.perEngMonth },
      group: { n: g.n, util: g.util, perEngMonth: g.grid.perEngMonth } };
  });
}
