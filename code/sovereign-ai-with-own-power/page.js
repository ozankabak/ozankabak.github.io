// What the live post needs from this folder (see assets/js/live-core.js): inputs, data, the
// model, words, tables, figures and conditions for the text.

import { INPUTS, FIXED, defaults } from "./inputs.js";
import * as model from "./model.js";
import { decode } from "./solar.js";
import * as charts from "./charts.js";

export { INPUTS, defaults };

// Sets of defaults the summary's switch offers (live-core.js): every purchase price at the top of
// its plausible range, half the work moved out of busy hours, and both.
const top = (ids) => Object.fromEntries(ids.map((id) => [id, INPUTS.find((d) => d.id === id).range[1]]));
const DEAR = top(["server_price", "integration", "container_per_kw", "pv_capex", "bat_capex", "gen_capex"]);
export const SETS = [
  { id: "base", label: { en: "Base case", tr: "Temel senaryo" }, values: {} },
  { id: "dear", label: { en: "Higher prices", tr: "Yüksek fiyatlar" }, values: DEAR },
  { id: "less", label: { en: "Less work moved", tr: "Daha az kaydırılan iş" }, values: { shift: 0.5 } },
  { id: "both", label: { en: "Both", tr: "İkisi birden" }, values: { ...DEAR, shift: 0.5 } },
];

// Tiny Corp's pre-order page: 256 MI300X, 500 kW all in, $5M. AMD's Kimi K3 recipe on the MI300X:
// about 18 output tokens/s per GPU; my estimate for the same request shape is about 43.
const EXABOX = { price: 5e6, allowance: 1e6, kw: 500, kimiMeasured: 18 };
// Peak memory bandwidth per GPU, TB/s: AMD's MI300X data sheet and NVIDIA's Blackwell Ultra article.
const BANDWIDTH = { mi300x: 5.3, b300: 8 };

// A purpose-built room per kW of IT load (the text's [^room]), and Temelli's land without
// buildings: 38 ha less under 3 ha built (Aselsan's 2024 annual report).
const ROOM_PER_KW = [10000, 16000];
const TEMELLI_UNBUILT_HA = 35;

const DATA = new URL("./data/pvgis-ankara-2014-2023.u16", import.meta.url);

export async function load() {
  let bytes;
  if (DATA.protocol === "file:") {
    const fs = await import("node:fs");
    bytes = fs.readFileSync(DATA);
  } else {
    const res = await fetch(DATA);
    if (!res.ok) throw new Error(`live: ${DATA.pathname}: HTTP ${res.status}`);
    bytes = new Uint8Array(await res.arrayBuffer());
  }
  return decode(bytes);
}

export function compute(x, pv) {
  const r = model.compute(x, pv);
  for (const k of ["aselsan", "group"]) {
    const d = r[k];
    d.annualDiff = d.own.annualTotal - d.grid.annualTotal;       // > 0: own plant costs more
    d.annualDiffShare = d.annualDiff / d.grid.annualTotal;
    d.powerShare = d.grid.annual.power / d.grid.annualTotal;
    d.staffShare = d.grid.annual.staff / d.grid.annualTotal;
    d.hardwareShare = (d.grid.annual.hardware + d.grid.annual.support) / d.grid.annualTotal;
    d.limit = Math.min(1, r.a / (1 - x.shift));
    // Share of the servers' energy drawn outside working hours.
    const off = (FIXED.week_hours - x.work_hours) * d.pOff;
    d.offShare = off / (off + x.work_hours * d.pWork);
  }
  // The share of the year's use the plant carries without the grid, as [low, high] across the
  // scales. It depends on prices and the hourly shape of the load, not its size, so the two are
  // usually close; whole servers can still make the shapes differ (cover_close).
  r.cover = [Math.min(r.aselsan.plant.cover, r.group.plant.cover), Math.max(r.aselsan.plant.cover, r.group.plant.cover)];
  r.workShare = x.work_hours / FIXED.week_hours;
  r.idleNoShift = 1 - r.a;
  r.batEur = x.bat_capex / FIXED.usd_per_eur;    // the battery price in euros, as the vendor quotes it
  r.dieselKwh = x.diesel * FIXED.gen_l_per_kwh + FIXED.gen_var_om;
  r.dieselRatio = r.dieselKwh / x.tariff;          // diesel against grid power
  r.selfRatio = x.tariff / x.sell;                 // self-consumed solar against exported
  r.roomRatio = ROOM_PER_KW.map((v) => v / x.container_per_kw); // a purpose-built room against the container
  r.chatShare = r.aselsan.demand.chat / r.aselsan.demand.peak;
  const eng = model.perEngineer(x);
  r.promptPerOutput = (x.uncached * eng.prompt) / eng.output; // prompt tokens the server processes per output token
  r.temelliShare = r.aselsan.plant.ha[1] / TEMELLI_UNBUILT_HA;
  // The mid-size model in use: its throughput per B300 and its tokens against Kimi's.
  r.mid = model.mid(x, r.tp);
  r.midTokensBase = model.MID[model.midKey(x)].tokens;
  r.qwenTokens = model.MID.qwen.tokens * x.mid_tokens;
  r.dsTokens = model.MID.deepseek.tokens * x.mid_tokens;
  r.sens = Object.fromEntries(r.sensitivity.map((row) => [row.id, row]));
  // The row the text compares with the current share of moved work: half when more moves now,
  // none when a quarter to half moves, half again when less moves.
  r.sens.cmp = r.sens[x.shift > 0.5 || x.shift < 0.25 ? "shift_half" : "shift_none"];
  r.pooled = model.pooled(x);                   // the group with Kimi served across pooled servers
  r.fullShift = 1 - r.a;                         // the share of work to move for full utilization
  // The Exabox appendix keeps Qwen4 as the mid-size model (see model.MID), so its B300 side of the
  // comparison does too.
  const xq = { ...x, qwen: true };
  const capQ = model.serverCapacity(xq, r.tp);
  // Up front price of one B300 server with its share of the container, like the Exabox's price,
  // which includes its container and chiller.
  const b300Unit = x.server_price + x.integration + x.server_kw * x.container_per_kw;
  const tokensPerMillionQ = capQ / (b300Unit / 1e6);
  // Could one Exabox (256 MI300X) carry the group? Its capacity at the blend with my throughput
  // estimate, and with Kimi at the rate AMD measured on the MI300X (EXABOX.kimiMeasured output
  // tokens/s per GPU at about 9 tokens/s per user), as a ratio to my estimate at 30. The model
  // counts input and output tokens; AMD's figure is output only, 1 in 9 at 8,000 in, 1,000 out.
  const perEngPeak = r.group.demand.peak / r.group.engineers;
  const share = Math.max(1 - x.shift, r.a);
  const exCap = (kimiScale) => 1 / (x.blend / (r.tp.Kimi_MI300X * kimiScale * 256) + ((1 - x.blend) * r.qwenTokens) / (r.tp.Qwen4_MI300X * 256));
  const kimiMine30 = model.throughput(30).Kimi_MI300X / 9; // output tokens/s per GPU
  const amd = EXABOX.kimiMeasured / kimiMine30;
  r.exabox = {
    gpus: 256, price: EXABOX.price, kw: EXABOX.kw,
    cap: exCap(1), kimiMine30,
    engineers: exCap(1) / (share * perEngPeak), engineersAmd: exCap(amd) / (share * perEngPeak),
    perMillion: exCap(1) / ((EXABOX.price + EXABOX.allowance) / 1e6), perMillionAmd: exCap(amd) / ((EXABOX.price + EXABOX.allowance) / 1e6),
    serversSame: exCap(1) / capQ, b300PerMillion: tokensPerMillionQ,
  };
  r.exabox.fitsGroup = r.exabox.engineers >= r.group.engineers;
  // Kimi throughput per MI300X at which one Exabox matches B300 servers' tokens per dollar
  // (null if Qwen4's share alone already costs more than that).
  const target = tokensPerMillionQ * (EXABOX.price + EXABOX.allowance) / 1e6;
  const rest = 256 / target - ((1 - x.blend) * r.qwenTokens) / r.tp.Qwen4_MI300X;
  r.exabox.kimiBreakEven = rest <= 0 ? null : x.blend / rest;
  r.exabox.kimiMine = r.tp.Kimi_MI300X;
  r.exabox.kimiAmd = r.tp.Kimi_MI300X * amd;
  r.exabox.breakEvenVsAmd = r.exabox.kimiBreakEven / r.exabox.kimiAmd;
  // Share of one Exabox that Aselsan alone would use, on my estimate.
  r.exabox.aselsanShare = x.aselsan_engineers / r.exabox.engineers;
  r.exabox.aselsanGpus = r.exabox.aselsanShare * 256;
  r.exabox.groupBoxes = r.group.engineers / r.exabox.engineers;
  // Full power per token/s of capacity, with cooling: the Exabox's 500 kW "all in" against B300
  // servers in a container. A plant of its own scales with it.
  r.exabox.wPerTok = (EXABOX.kw * 1000) / exCap(1);
  r.exabox.wPerTokAmd = (EXABOX.kw * 1000) / exCap(amd);
  r.b300WPerTok = (x.server_kw * x.cooling * 1000) / capQ;
  r.exabox.powerRatio = r.exabox.wPerTok / r.b300WPerTok;
  r.exabox.powerRatioAmd = r.exabox.wPerTokAmd / r.b300WPerTok;
  r.exabox.fitsGroupAmd = r.exabox.engineersAmd >= r.group.engineers;
  // Kimi per GPU against a B300: what the MI300X would serve at a B300's efficiency (memory
  // bandwidth), the break-even, my estimate and AMD's recipe, each also as a share of a B300.
  const kimiB300 = r.tp.Kimi_B300 * x.kimi_factor;
  r.exabox.gpuPrice = (EXABOX.price + EXABOX.allowance) / 256;
  r.exabox.b300GpuPrice = b300Unit / 8;
  r.exabox.gpuPriceRatio = r.exabox.gpuPrice / r.exabox.b300GpuPrice;
  r.exabox.kimiB300 = kimiB300;
  r.exabox.kimiCeiling = kimiB300 * BANDWIDTH.mi300x / BANDWIDTH.b300;
  r.exabox.ceilingShare = BANDWIDTH.mi300x / BANDWIDTH.b300;
  r.exabox.breakEvenShare = r.exabox.kimiBreakEven == null ? null : r.exabox.kimiBreakEven / kimiB300;
  r.exabox.mineShare = r.tp.Kimi_MI300X / kimiB300;
  r.exabox.amdShare = r.exabox.kimiAmd / kimiB300;
  return r;
}

const plantVerdict = (c) => (close(c) ? 0 : Math.sign(c.annualDiff));
const close = (d) => Math.abs(d.annualDiffShare) < 0.03;
// A share as the text shows it, a whole percentage; Object.is keeps "-0%" apart from "0%".
const whole = (v) => Math.round(v * 100);
// Whether a share reads the same at both scales.
const same = (r, f) => Object.is(whole(f(r.aselsan)), whole(f(r.group)));
// A server is a small step when each scale's peak takes at least this many servers' worth.
const small = (r) => r.aselsan.load >= 4 && r.group.load >= 4;
const atMin = (d, r) => d.need < r.x.min_servers;
// Months from April through August.
const surplus = (d) => d.plant.monthly.slice(3, 8).every((m) => m.pv > m.use);
// Whether the compared share of moved work changes the number of servers at either scale.
const shiftSetsSize = (r) => ["aselsan", "group"].some((k) => r.sens.cmp[k].n !== r.sens.reference[k].n);
// The Exabox's fit: Aselsan alone uses at least a tenth of it and at most all of it.
const exaboxShare = (r) => r.exabox.aselsanShare;
export const conds = {
  // The battery price within the vendor's band (rounded to euros, as the text says it).
  bat_in_band: (r) => Math.round(r.batEur) >= FIXED.maxxen_eur[0] && Math.round(r.batEur) <= FIXED.maxxen_eur[1],
  deepseek: (r) => !r.x.qwen,
  qwen: (r) => r.x.qwen,
  aselsan_plant_close: (r) => close(r.aselsan),
  aselsan_plant_cheaper: (r) => !close(r.aselsan) && r.aselsan.annualDiff < 0,
  aselsan_plant_dearer: (r) => !close(r.aselsan) && r.aselsan.annualDiff > 0,
  group_plant_close: (r) => close(r.group),
  plant_close_both: (r) => close(r.aselsan) && close(r.group),
  plant_dearer_both: (r) => !(close(r.aselsan) && close(r.group)) && r.aselsan.annualDiff > 0 && r.group.annualDiff > 0,
  plant_mixed: (r) => !(close(r.aselsan) && close(r.group)) && !(r.aselsan.annualDiff > 0 && r.group.annualDiff > 0),
  group_plant_cheaper: (r) => !close(r.group) && r.group.annualDiff < 0,
  // the plant repays its premium alike (about, more or only part) at both scales
  plant_same: (r) => plantVerdict(r.aselsan) === plantVerdict(r.group),
  group_plant_dearer: (r) => !close(r.group) && r.group.annualDiff > 0,
  aselsan_at_min: (r) => r.aselsan.need < r.x.min_servers,
  group_at_min: (r) => r.group.need < r.x.min_servers,
  aselsan_cash_saving: (r) => r.aselsan.cashSaving > 0,
  // The group runs enough servers to pool them as measured, and pooling saves at least one.
  pooled_group: (r) => r.sens.reference.group.n >= model.POOLED.servers && r.pooled.n < r.sens.reference.group.n,
  exabox_fits: (r) => r.exabox.fitsGroup,
  exabox_fits_amd: (r) => r.exabox.fitsGroupAmd,
  exabox_break_even: (r) => r.exabox.kimiBreakEven != null && r.x.blend > 0,
  // Qwen4's share alone already costs more per token on the Exabox than on B300 servers.
  exabox_qwen_dearer: (r) => r.exabox.kimiBreakEven == null,
  // No work goes to Kimi, and on Qwen4 alone the Exabox already costs less per token.
  exabox_no_kimi: (r) => r.exabox.kimiBreakEven != null && r.x.blend === 0,
  // the MI300X at a B300's efficiency would clear the break-even
  exabox_ceiling_clears: (r) => r.exabox.kimiBreakEven != null && r.exabox.kimiCeiling > r.exabox.kimiBreakEven,
  usage_heavy: (r) => r.x.usage === 1,
  usage_typical: (r) => r.x.usage === 0,
  usage_between: (r) => r.x.usage > 0 && r.x.usage < 1,
  diff_same: (r) => same(r, (d) => d.annualDiffShare),
  util_same: (r) => same(r, (d) => d.util),
  power_same: (r) => same(r, (d) => d.powerShare),
  off_same: (r) => same(r, (d) => d.offShare),
  // The plant's share of the year's use differs by at most 3 points between the scales.
  cover_close: (r) => whole(r.cover[1]) - whole(r.cover[0]) <= 3,
  power_small: (r) => r.aselsan.powerShare < 0.15 && r.group.powerShare < 0.15,
  powerdown: (r) => r.x.powerdown,
  blend_all: (r) => r.x.blend === 1,
  shift_sets_size: shiftSetsSize,
  api_range: (r) => Math.round(r.api[0] * 100) !== Math.round(r.api[1] * 100),
  api_dearer: (r) => r.apiRatio[0] >= 1,
  api_cheaper: (r) => r.apiRatio[1] < 1,
  api_mixed: (r) => r.apiRatio[0] < 1 && r.apiRatio[1] >= 1,
  cmp_half_only: (r) => r.x.shift > 0.5,
  cmp_none: (r) => r.x.shift >= 0.25 && r.x.shift <= 0.5,
  cmp_half: (r) => r.x.shift < 0.25,
  chat_small: (r) => r.chatShare < 0.1,
  // Compare the demand's prompt-to-output ratio with a benchmark's fixed one:
  // within ±1 reads "about as many". InferenceX's runs use 8, AgentX's Kimi run about 5.
  fn8_fewer: (r) => r.promptPerOutput > 9,
  fn8_same: (r) => r.promptPerOutput >= 7 && r.promptPerOutput <= 9,
  fn8_more: (r) => r.promptPerOutput < 7,
  ax_fewer: (r) => r.promptPerOutput > 6,
  ax_same: (r) => r.promptPerOutput >= 4 && r.promptPerOutput <= 6,
  ax_more: (r) => r.promptPerOutput < 4,
  servers_small: small,
  coarse_min_both: (r) => !small(r) && atMin(r.aselsan, r) && atMin(r.group, r),
  coarse_min_aselsan: (r) => !small(r) && atMin(r.aselsan, r) && !atMin(r.group, r),
  coarse_min_group: (r) => !small(r) && !atMin(r.aselsan, r) && atMin(r.group, r),
  coarse_no_min: (r) => !small(r) && !atMin(r.aselsan, r) && !atMin(r.group, r),
  diesel_dearer: (r) => r.dieselRatio >= 1.1,
  generator_rare: (r) => r.aselsan.plant.cover >= 0.7 && r.group.plant.cover >= 0.7,
  surplus_both: (r) => surplus(r.aselsan) && surplus(r.group),
  self_dearer: (r) => r.selfRatio >= 1,
  // Plants of 900 kW or more must accept remote curtailment; panels in kWp stand in for kW.
  curtail_none: (r) => r.aselsan.plant.kwp < 900 && r.group.plant.kwp < 900,
  curtail_group: (r) => r.aselsan.plant.kwp < 900 && r.group.plant.kwp >= 900,
  curtail_aselsan: (r) => r.aselsan.plant.kwp >= 900 && r.group.plant.kwp < 900,
  curtail_both: (r) => r.aselsan.plant.kwp >= 900 && r.group.plant.kwp >= 900,
  temelli_corner: (r) => r.temelliShare <= 0.1,
  temelli_part: (r) => r.temelliShare > 0.1 && r.temelliShare <= 1,
  temelli_over: (r) => r.temelliShare > 1,
  exabox_aselsan_fits: (r) => exaboxShare(r) >= 0.1 && exaboxShare(r) <= 1,
  exabox_aselsan_over: (r) => exaboxShare(r) > 1,
  exabox_oversized: (r) => exaboxShare(r) < 0.1,
  exabox_group_fits: (r) => exaboxShare(r) >= 0.1 && r.exabox.fitsGroup,
  exabox_group_over_only: (r) => exaboxShare(r) <= 1 && !r.exabox.fitsGroup,
  exabox_group_over_both: (r) => exaboxShare(r) > 1 && !r.exabox.fitsGroup,
};

// ---------------------------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------------------------
const L = {
  en: {
    cls: {
      1: { name: "Choices", desc: "No source can set these; the institution decides them." },
      2: { name: "Estimates", desc: "No good measurement exists, so each value is my judgment, with a plausible range." },
      3: { name: "Well-known values", desc: "Measured or published values. You can change them, but they are solid." },
    },
    aselsan: "Aselsan", group: "Group", both: "Both scales",
    gridOnly: "Grid only", ownPlant: "Own plant",
    // tables
    engineers: "Engineers", others: "Other staff (chat only)", peak: "Busiest-hour demand, tokens/s",
    servers: "B300 servers", util: "Utilization over the week", kwFull: "Full draw with cooling, kW",
    kwAvg: "Average draw, kW", mwh: "Yearly use, MWh",
    kwp: "Solar panels, kWp", kwh: "Batteries, kWh", genKw: "Generator, kW", cover: "Share of the year's use from the own plant",
    soldMwh: "Surplus sold to the grid, MWh/year", ha: "Land for the panels, hectares",
    capex: "Up-front cost (thousand $)", capCompute: "Servers", capIntegration: "Racks, network, integration",
    capContainer: "Container with cooling and power", capPv: "Solar panels", capBat: "Batteries", capGen: "Generator",
    capTotal: "Total up front", upFrontM: "Up front (million $)", cashM: "Cash cost per year (million $)",
    opex: "Yearly cash cost (thousand $)", opStaff: "Operations staff", opSupport: "Server support and upkeep", opPower: "Power (bills, or upkeep and bought power less sales)",
    opTotal: "Total per year",
    annual: "Yearly cost over the whole life (thousand $)", anHardware: "Servers, racks and container, paid off with interest", anPlant: "The plant, paid off with interest",
    anPower: "Power, averaged over the plant's life",
    anTotal: "Total per year", perEng: "Per engineer per month ($)",
    model: "Model", gpu: "GPU", perGpu: "tokens/s per GPU", perBlend: "At the blend",
    b300Measured: "B300, measured", mi300xCeiling: "MI300X at a B300's efficiency", breakEven: "Break-even with B300 servers",
    mi300xMine: "MI300X, my estimate", mi300xAmd: "MI300X, AMD's recipe (9 tokens/s per user)", shareB300: "Share of a B300",
    kimi: "Kimi K3.1 Pro", qwen: "Qwen4-35B-A3B", deepseek: "DeepSeek V4.1 Flash",
    change: "Change from your values", sensN: "Servers", sensUtil: "Used", sensPer: "$/eng./mo",
    sens: {
      reference: "Your values", shift_half: "Move 50% of the work", shift_none: "Move none of the work",
      blend_0: "Everything on the mid-size model", blend_half: "Half the work on Kimi", blend_all: "Everything on Kimi",
      speed_50: "50 tokens/s per user", kimi_half: "Kimi at half its measured throughput", mid_half: "Mid-size model at half its throughput",
      mid_deepseek: "DeepSeek V4.1 Flash instead of Qwen4", mid_qwen: "Qwen4 instead of DeepSeek V4.1 Flash",
      peak_3: "Busiest hour 3× the average", typical: "Typical users instead of heavy",
      no_powerdown: "No switching off, idle at 40%", writeoff_4: "Write off in 4 years", writeoff_6: "Write off in 6 years", no_residual: "Servers worth nothing at the end", no_interest: "No interest", ops_2: "Two operations engineers",
      prices_low: "Servers, racks and container at low prices", prices_high: "Servers, racks and container at high prices",
    },
    // figures
    xShift: "Work moved out of busy hours", yUtil: "Utilization", limit: "upper limit",
    utilTitle: "Utilization against the share of work moved out of busy hours",
    utilDesc: (r) => `Utilization rises with the share of work moved, up to the limit of the week's average over its busiest hour. With your values, Aselsan reaches ${pc(r.aselsan.util)} and the group ${pc(r.group.util)}.`,
    xCover: "Share of the year's use carried by panels and batteries", yPlantCost: "Yearly cost per MWh used",
    lStore: "Panels and batteries", lGen: "Generator and diesel", lTotal: "Total",
    chosen: (p) => `Chosen: ${p}`, fullOff: (v) => `Every hour, no generator: ${v}`,
    plantTitle: (k) => `Yearly plant cost by the share panels and batteries carry, ${k === "aselsan" ? "Aselsan" : "group"}`,
    plantDesc: (r, k) => `Per MWh used, the cost of panels and batteries rises with the share they carry and the cost of the generator and its diesel falls. Their total is lowest at ${pc(r[k].plant.cover)}, the plant the analysis model chooses.`,
    yKwhDay: "kWh per day", used: "Solar used", sold: "Solar sold", use: "Use",
    monthTitle: (r, k) => `Solar output and use by month, ${k === "aselsan" ? "Aselsan" : "group"}`,
    monthDesc: (r, k) => `Average daily solar output, split into the part the servers use and the part sold, against the servers' use, for each month of 2014–2023.`,
    xEngineers: "Engineers served (log scale)", yPerEng: "$ per engineer per month",
    scaleTitle: "Cost per engineer against the number of engineers, on grid power",
    scaleDesc: (r) => `The cost per engineer falls as the deployment grows, steeply up to a few thousand engineers and slowly after. Aselsan: ${r.aselsan.grid.perEngMonth.toFixed(2)} dollars; group: ${r.group.grid.perEngMonth.toFixed(2)} dollars.`,
  },
  tr: {
    cls: {
      1: { name: "Seçimler", desc: "Bunları hiçbir kaynak belirleyemez, kararı kurum verir." },
      2: { name: "Tahminler", desc: "İyi bir ölçüm yok, bu yüzden her değer benim yargım ve yanında makul bir aralık var." },
      3: { name: "Bilinen değerler", desc: "Ölçülmüş ya da yayımlanmış değerler. Değiştirebilirsiniz ama sağlamlar." },
    },
    units: { years: "yıl", "tok/s": "token/s", "prompts/day": "istem/gün", "hours/week": "saat/hafta" },
    aselsan: "Aselsan", group: "Grup", both: "İki ölçek",
    gridOnly: "Yalnızca şebeke", ownPlant: "Kendi santrali",
    // tables
    engineers: "Mühendisler", others: "Diğer çalışanlar (yalnızca sohbet)", peak: "En yoğun saatteki talep, token/s",
    servers: "B300 sunucular", util: "Kapasite kullanım oranı", kwFull: "Soğutmayla tam çekiş, kW",
    kwAvg: "Ortalama çekiş, kW", mwh: "Yıllık tüketim, MWh",
    kwp: "Güneş panelleri, kWp", kwh: "Bataryalar, kWh", genKw: "Jeneratör, kW", cover: "Yıllık tüketimde kendi santralinin payı",
    soldMwh: "Şebekeye satılan fazla, MWh/yıl", ha: "Paneller için arazi, hektar",
    capex: "İlk yatırım (bin dolar)", capCompute: "Sunucular", capIntegration: "Kabinler, ağ, entegrasyon",
    capContainer: "Soğutma ve güç donanımlı konteyner", capPv: "Güneş panelleri", capBat: "Bataryalar", capGen: "Jeneratör",
    capTotal: "Toplam ilk yatırım", upFrontM: "İlk yatırım (milyon dolar)", cashM: "Yıllık nakit maliyet (milyon dolar)",
    opex: "Yıllık nakit maliyet (bin dolar)", opStaff: "Operasyon personeli", opSupport: "Sunucu desteği ve bakımı", opPower: "Enerji (faturalar ya da bakım ve satın alınan elektrik, satışlar düşülerek)",
    opTotal: "Yıllık toplam",
    annual: "Bütün ömür boyunca yıllık maliyet (bin dolar)", anHardware: "Faiziyle ödenen sunucular, kabinler ve konteyner", anPlant: "Faiziyle ödenen santral",
    anPower: "Enerji, santralin ömrü boyunca ortalama",
    anTotal: "Yıllık toplam", perEng: "Mühendis başına aylık (dolar)",
    model: "Model", gpu: "GPU", perGpu: "GPU başına token/s", perBlend: "Karışımla",
    b300Measured: "B300, ölçülen", mi300xCeiling: "B300'ün verimliliğinde MI300X", breakEven: "B300 sunucularla başa baş",
    mi300xMine: "MI300X, tahminim", mi300xAmd: "MI300X, AMD'nin tarifi (kullanıcı başına 9 token/s)", shareB300: "B300'ün payı",
    kimi: "Kimi K3.1 Pro", qwen: "Qwen4-35B-A3B", deepseek: "DeepSeek V4.1 Flash",
    change: "Değerlerinize göre değişiklik", sensN: "Sunucu", sensUtil: "Kullanım oranı", sensPer: "Dolar/müh./ay",
    sens: {
      reference: "Değerleriniz", shift_half: "İşin %50'si kaydırılıyor", shift_none: "Hiç iş kaydırılmıyor",
      blend_0: "Bütün iş orta boy modelde", blend_half: "İşin yarısı Kimi'de", blend_all: "Bütün iş Kimi'de",
      speed_50: "Kullanıcı başına saniyede 50 token", kimi_half: "Kimi'nin işlem hacmi ölçülenin yarısında", mid_half: "Orta boy modelin işlem hacmi yarıda",
      mid_deepseek: "Qwen4 yerine DeepSeek V4.1 Flash", mid_qwen: "DeepSeek V4.1 Flash yerine Qwen4",
      peak_3: "En yoğun saat ortalamanın 3 katı", typical: "Yoğun yerine tipik kullanıcılar",
      no_powerdown: "Kapatma yok, boşta %40", writeoff_4: "4 yılda amortisman", writeoff_6: "6 yılda amortisman", no_residual: "Sunucular sonunda değersiz", no_interest: "Faiz yok", ops_2: "İki operasyon mühendisi",
      prices_low: "Sunucular, kabinler ve konteyner düşük fiyatlarla", prices_high: "Sunucular, kabinler ve konteyner yüksek fiyatlarla",
    },
    // figures
    xShift: "Yoğun saatlerin dışına kaydırılan iş", yUtil: "Kullanım oranı", limit: "üst sınır",
    utilTitle: "Kaydırılan iş payına göre kapasite kullanım oranı",
    utilDesc: (r) => `Kullanım oranı, kaydırılan işin payıyla birlikte, haftanın ortalamasının en yoğun saate oranı olan sınıra kadar artar. Değerlerinizle Aselsan ${pcTr(r.aselsan.util)}, grup ${pcTr(r.group.util)} kullanım oranına ulaşıyor.`,
    xCover: "Yıllık tüketimde panellerin ve bataryaların payı", yPlantCost: "Kullanılan MWh başına yıllık maliyet",
    lStore: "Panel ve batarya", lGen: "Jeneratör ve motorin", lTotal: "Toplam",
    chosen: (p) => `Seçilen: ${p}`, fullOff: (v) => `Her saat, jeneratörsüz: ${v}`,
    plantTitle: (k) => `Panellerin ve bataryaların payına göre santralin yıllık maliyeti, ${k === "aselsan" ? "Aselsan" : "grup"}`,
    plantDesc: (r, k) => `Kullanılan MWh başına panel ve batarya maliyeti karşıladıkları payla artıyor, jeneratör ve motorin maliyeti azalıyor. Toplamın en düşük olduğu pay ${pcTr(r[k].plant.cover)}. Analiz modelinin seçtiği santral bu.`,
    yKwhDay: "Günlük kWh", used: "Kullanılan güneş", sold: "Satılan güneş", use: "Tüketim",
    monthTitle: (r, k) => `Aylara göre güneş üretimi ve tüketim, ${k === "aselsan" ? "Aselsan" : "grup"}`,
    monthDesc: (r, k) => `2014–2023'ün her ayı için günlük ortalama güneş üretimi, sunucuların kullandığı ve satılan kısım olarak ikiye ayrılmış hâlde, sunucuların tüketimiyle birlikte.`,
    xEngineers: "Hizmet verilen mühendis (logaritmik ölçek)", yPerEng: "Mühendis başına aylık dolar",
    scaleTitle: "Şebeke elektriğiyle mühendis başına maliyet, mühendis sayısına göre",
    scaleDesc: (r) => `Kurulum büyüdükçe mühendis başına maliyet, birkaç bin mühendise kadar hızla, sonra yavaşça düşer. Aselsan: ${r.aselsan.grid.perEngMonth.toFixed(2).replace(".", ",")} dolar, grup: ${r.group.grid.perEngMonth.toFixed(2).replace(".", ",")} dolar.`,
  },
};
const pc = (v) => `${Math.round(v * 100)}%`;
const pcTr = (v) => `%${Math.round(v * 100)}`;

export function labels(lang) {
  return L[lang] || L.en;
}

export const blocks = {
  summary(r, t) {
    const l = t.l, A = r.aselsan, G = r.group;
    const four = (f) => [f(A, A.grid, false), f(A, A.own, true), f(G, G.grid, false), f(G, G.own, true)];
    const m = (v) => t.num(v / 1e6, 2);
    return t.table(["", l.gridOnly, l.ownPlant, l.gridOnly, l.ownPlant], [
      { cells: [l.engineers, ...four((d) => t.num(d.engineers))] },
      { cells: [l.servers, ...four((d) => t.num(d.n))] },
      { cells: [l.kwp, ...four((d, o, own) => (own ? t.num(d.plant.kwp) : "–"))] },
      { cells: [l.kwh, ...four((d, o, own) => (own ? t.num(d.plant.kwh) : "–"))] },
      { cells: [l.util, ...four((d) => t.pct(d.util))] },
      { cells: [l.upFrontM, ...four((d, o) => m(o.capexTotal))] },
      { cells: [l.cashM, ...four((d, o) => m(o.opexTotal))] },
      { cells: [l.perEng, ...four((d, o) => t.num(o.perEngMonth, 2))], total: true },
    ], { groups: [[l.aselsan, 2], [l.group, 2]], width: "30rem" });
  },

  sizing(r, t) {
    const l = t.l, A = r.aselsan, G = r.group;
    const row = (name, f, fmt = "num") => ({ cells: [name, t.fmt(fmt)(f(A)), t.fmt(fmt)(f(G))] });
    return t.table(["", l.aselsan, l.group], [
      row(l.engineers, (d) => d.engineers),
      row(l.others, (d) => d.others),
      row(l.peak, (d) => d.demand.peak, "round 2"),
      row(l.servers, (d) => d.n),
      row(l.util, (d) => d.util, "pct"),
      row(l.kwFull, (d) => d.kw),
      row(l.kwAvg, (d) => d.avgKw),
      row(l.mwh, (d) => d.mwhYear),
    ]);
  },

  plant(r, t) {
    const l = t.l, A = r.aselsan.plant, G = r.group.plant;
    const row = (name, f, fmt = "num") => ({ cells: [name, t.fmt(fmt)(f(A)), t.fmt(fmt)(f(G))] });
    return t.table(["", l.aselsan, l.group], [
      row(l.kwp, (p) => p.kwp),
      row(l.kwh, (p) => p.kwh),
      row(l.genKw, (p) => p.genKw),
      row(l.cover, (p) => p.cover, "pct"),
      row(l.soldMwh, (p) => p.soldMwh),
      { cells: [l.ha, `${t.num(A.ha[0], 1)}–${t.num(A.ha[1], 1)}`, `${t.num(G.ha[0], 1)}–${t.num(G.ha[1], 1)}`] },
    ]);
  },

  costs(r, t) {
    const l = t.l, cols = [r.aselsan.grid, r.aselsan.own, r.group.grid, r.group.own];
    const row = (name, f, opts = {}) => ({ cells: [name, ...cols.map((o) => { const v = f(o); return v == null ? "–" : t.fmt(opts.fmt || "kusd")(v); })], total: opts.total });
    return t.table(["", l.gridOnly, l.ownPlant, l.gridOnly, l.ownPlant], [
      { section: l.capex },
      row(l.capCompute, (o) => o.capex.compute),
      row(l.capIntegration, (o) => o.capex.integration),
      row(l.capContainer, (o) => o.capex.container),
      row(l.capPv, (o) => o.capex.pv ?? null),
      row(l.capBat, (o) => o.capex.battery ?? null),
      row(l.capGen, (o) => o.capex.generator ?? null),
      row(l.capTotal, (o) => o.capexTotal, { total: true }),
      { section: l.opex },
      row(l.opStaff, (o) => o.opex.staff),
      row(l.opSupport, (o) => o.opex.support),
      row(l.opPower, (o) => o.opex.power),
      row(l.opTotal, (o) => o.opexTotal, { total: true }),
      { section: l.annual },
      row(l.anHardware, (o) => o.annual.hardware),
      row(l.anPlant, (o) => (o.plantWriteoff ?? null)),
      row(l.anPower, (o) => o.annual.power - (o.plantWriteoff ?? 0)),
      row(l.opSupport, (o) => o.annual.support),
      row(l.opStaff, (o) => o.annual.staff),
      row(l.anTotal, (o) => o.annualTotal, { total: true }),
      row(l.perEng, (o) => o.perEngMonth, { fmt: "num 2", total: true }),
    ], { groups: [[l.aselsan, 2], [l.group, 2]], width: "30rem" });
  },

  throughput(r, t) {
    const l = t.l;
    return t.table([l.model, `B300, ${l.perGpu}`], [
      { cells: [l.kimi, t.round(r.tp.Kimi_B300 * r.x.kimi_factor, 2)] },
      { cells: [r.x.qwen ? l.qwen : l.deepseek, t.round(r.mid.tp, 2)] },
      { cells: [l.perBlend, t.round(r.cap / 8, 2)], total: true },
    ]);
  },

  // The MI300X estimate, for Appendix 2.
  throughput_mi300x(r, t) {
    const l = t.l;
    return t.table([l.model, `MI300X, ${l.perGpu}`], [
      { cells: [l.kimi, t.round(r.tp.Kimi_MI300X, 2)] },
      { cells: [l.qwen, t.round(r.tp.Qwen4_MI300X, 2)] },
      { cells: [l.perBlend, t.round(r.exabox.cap / 256, 2)], total: true },
    ]);
  },

  // Kimi per GPU on the MI300X against the B300, for Appendix 2.
  kimi_ladder(r, t) {
    const l = t.l, e = r.exabox;
    const row = (label, v, share, total) => ({ cells: [label, t.round(v, 2), t.pct(share)], total });
    return t.table(["", l.perGpu, l.shareB300], [
      row(l.b300Measured, e.kimiB300, 1),
      row(l.mi300xCeiling, e.kimiCeiling, e.ceilingShare),
      ...(!e.kimiBreakEven ? [] : [row(l.breakEven, e.kimiBreakEven, e.breakEvenShare, true)]),
      row(l.mi300xMine, r.tp.Kimi_MI300X, e.mineShare),
      row(l.mi300xAmd, e.kimiAmd, e.amdShare),
    ]);
  },

  sensitivity(r, t) {
    const l = t.l;
    return t.table([l.change, l.sensN, l.sensUtil, l.sensPer, l.sensN, l.sensUtil, l.sensPer],
      r.sensitivity.map((s) => ({
        cells: [l.sens[s.id], t.num(s.aselsan.n), t.pct(s.aselsan.util), t.num(s.aselsan.perEngMonth, 2),
          t.num(s.group.n), t.pct(s.group.util), t.num(s.group.perEngMonth, 2)],
        total: !s.changes,
      })), { groups: [[l.aselsan, 3], [l.group, 3]], width: "36rem" });
  },

  fig_util: (r, t) => charts.utilization(r, t),
  fig_plant_aselsan: (r, t) => charts.plantCost(r, t, "aselsan"),
  fig_plant_group: (r, t) => charts.plantCost(r, t, "group"),
  fig_monthly_aselsan: (r, t) => charts.monthly(r, t, "aselsan"),
  fig_monthly_group: (r, t) => charts.monthly(r, t, "group"),
  fig_scale: (r, t) => charts.scale(r, t),
};

export { FIXED };
