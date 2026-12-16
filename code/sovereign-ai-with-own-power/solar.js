// Hourly solar, battery and generator simulation on PVGIS data for Ankara.
//
// data/pvgis-ankara-2014-2023.u16 holds PVGIS 5.3's hourly output of 1 kWp (W, rounded,
// little-endian uint16) for 39.93 N, 32.85 E, crystalline silicon, free-standing, 34 deg tilt,
// facing south, 14% system losses, SARAH3 radiation, 1 Jan 2014 00:10 UTC to 31 Dec 2023,
// 87,648 hours. Source request:
// https://re.jrc.ec.europa.eu/api/v5_3/seriescalc?lat=39.93&lon=32.85&peakpower=1&loss=14&angle=34&aspect=0&pvcalculation=1&startyear=2014&endyear=2023&outputformat=json

export const HOURS = 87648;
const START = Date.UTC(2014, 0, 1, 0, 10);

// kW per kWp for each hour, from the raw bytes.
export function decode(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const P = new Float32Array(HOURS);
  for (let i = 0; i < HOURS; i++) P[i] = dv.getUint16(2 * i, true) / 1000;
  return P;
}

// For each hour: 1 in working hours (weekdays, `start` to start + daily hours, local time), else 0;
// and the calendar month (0-11), local time.
export function calendar(workHours, utcOffset, start) {
  const key = `${workHours}|${utcOffset}|${start}`;
  if (CALENDARS.has(key)) return CALENDARS.get(key);
  const work = new Uint8Array(HOURS), month = new Uint8Array(HOURS);
  const daily = workHours / 5;
  for (let i = 0; i < HOURS; i++) {
    const d = new Date(START + (i + utcOffset) * 3600e3);
    const wd = d.getUTCDay(), h = d.getUTCHours();
    work[i] = wd >= 1 && wd <= 5 && h >= start && h < start + daily ? 1 : 0;
    month[i] = d.getUTCMonth();
  }
  return remember(CALENDARS, key, { key, work, month });
}

// Results kept across calls: the model reruns with mostly the same calendar and load shapes as
// the reader changes values, and the panel's other inputs don't touch them. A few of each suffice.
const CALENDARS = new Map(), GRIDS = new WeakMap(); // GRIDS: per solar series, by load shape
function remember(cache, key, value) {
  if (cache.size >= 8) cache.delete(cache.keys().next().value);
  cache.set(key, value);
  return value;
}

// One run: array of S kWp, battery of B kWh, load pWork / pOff kW in working / other hours.
// Returns shares of the load's energy: unmet (left to grid or generator) and spill (surplus,
// as a share of the load), plus solar energy produced.
export function run(P, cal, pWork, pOff, S, B, rte, monthly) {
  const eta = Math.sqrt(rte), work = cal.work;
  let soc = B, unmet = 0, spill = 0, tot = 0, gen = 0;
  const m = monthly ? Array.from({ length: 12 }, () => ({ pv: 0, use: 0, spill: 0, unmet: 0 })) : null;
  for (let i = 0; i < HOURS; i++) {
    const l = work[i] ? pWork : pOff, g = P[i] * S, net = g - l;
    tot += l; gen += g;
    let sp = 0, un = 0;
    if (net >= 0) {
      const c = Math.min(net, (B - soc) / eta);
      soc += c * eta; sp = net - c;
    } else {
      const d = Math.min(-net, soc * eta);
      soc -= d / eta; un = -net - d;
    }
    spill += sp; unmet += un;
    if (m) { const x = m[cal.month[i]]; x.pv += g; x.use += l; x.spill += sp; x.unmet += un; }
  }
  return { unmet: unmet / tot, spill: spill / tot, gen: gen / tot, avg: tot / HOURS, monthly: m };
}

// The search grid: S = k × avg kWp for k = 1-60, B = 4j × avg kWh for j = 0-30.
const NK = 60, NJ = 31;

// Every plant on the grid at once, hour by hour: the same arithmetic as run(), one hour for all
// plants rather than one plant for all hours, which keeps the plants' state in fast memory. A
// dark hour skips the panels' sums. Returns unmet and spill per plant (j-major) and the solar
// produced per k, as shares of the load, as run() would.
function simulate(P, cal, pWork, pOff, avg, rte) {
  if (!GRIDS.has(P)) GRIDS.set(P, new Map());
  const grids = GRIDS.get(P), key = `${cal.key}|${pWork}|${pOff}|${rte}`;
  if (grids.has(key)) return grids.get(key);
  const eta = Math.sqrt(rte), work = cal.work, N = NK * NJ;
  const S = new Float64Array(N), B = new Float64Array(N), soc = new Float64Array(N);
  const unmet = new Float64Array(N), spill = new Float64Array(N), gen = new Float64Array(NK);
  for (let j = 0, n = 0; j < NJ; j++) for (let k = 1; k <= NK; k++, n++) { S[n] = k * avg; B[n] = 4 * j * avg; soc[n] = B[n]; }
  let tot = 0;
  for (let i = 0; i < HOURS; i++) {
    const l = work[i] ? pWork : pOff, p = P[i];
    tot += l;
    if (p === 0) { // net = -l for every plant
      for (let n = 0; n < N; n++) {
        const s = soc[n], d = Math.min(l, s * eta);
        soc[n] = s - d / eta; unmet[n] += l - d;
      }
      continue;
    }
    for (let k = 0; k < NK; k++) gen[k] += p * S[k];
    for (let n = 0; n < N; n++) {
      const net = p * S[n] - l, s = soc[n];
      if (net >= 0) {
        const c = Math.min(net, (B[n] - s) / eta);
        soc[n] = s + c * eta; spill[n] += net - c;
      } else {
        const d = Math.min(-net, s * eta);
        soc[n] = s - d / eta; unmet[n] += -net - d;
      }
    }
  }
  for (let n = 0; n < N; n++) { unmet[n] /= tot; spill[n] /= tot; }
  for (let k = 0; k < NK; k++) gen[k] /= tot;
  return remember(grids, key, { unmet, spill, gen });
}

// The plant that minimizes the yearly cost of panels, batteries, a generator (only if some hours
// stay unmet) and diesel, if it had to run without the grid. Searched on a grid relative to the
// average load: 1-60 kWp and 0-120 kWh per kW of average load. Everything is per kW of full draw.
// Also returns, for each share of the load they cover, the cheapest panels-plus-batteries cost
// with the generator and diesel the rest would take, so the chosen plant sits at the total's low point.
export function optimize(P, cal, pWork, pOff, c) {
  let tot = 0;
  for (let i = 0; i < HOURS; i++) tot += cal.work[i] ? pWork : pOff;
  const avg = tot / HOURS, kwhYear = avg * 8760;
  const fuel = c.diesel * c.gen_l_per_kwh + c.gen_var_om;
  // Yearly cost of each purchase, paid off like a loan over its life (as in model.js).
  const crf = (n) => (c.interest === 0 ? 1 / n : c.interest / (1 - (1 + c.interest) ** -n));
  const pvYear = c.pv_capex * crf(c.pv_life) + c.pv_om, batYear = c.bat_capex * crf(c.bat_life);
  const genYear = c.gen_capex * crf(c.gen_life) + c.gen_fixed_om; // per kW of generator = full draw (1)
  let best = null;
  const frontier = new Array(101).fill(Infinity);
  const sim = simulate(P, cal, pWork, pOff, avg, c.rte);
  for (let j = 0, n = 0; j < NJ; j++) {
    for (let k = 1; k <= NK; k++, n++) {
      const S = k * avg, B = 4 * j * avg;
      const r = { unmet: sim.unmet[n], spill: sim.spill[n], gen: sim.gen[k - 1] };
      const store = S * pvYear + B * batYear;
      const cost = store + (r.unmet > 1e-6 ? genYear : 0) + r.unmet * kwhYear * fuel;
      if (!best || cost < best.cost) best = { S, B, unmet: r.unmet, spill: r.spill, gen: r.gen, cost };
      const cov = Math.floor((1 - r.unmet) * 100 + 1e-9);
      for (let q = 0; q <= cov; q++) if (store < frontier[q]) frontier[q] = store;
    }
  }
  const monthly = run(P, cal, pWork, pOff, best.S, best.B, c.rte, true).monthly;
  const years = HOURS / 8760;
  for (const x of monthly) for (const key in x) x[key] /= years;
  return {
    kwp: best.S, kwh: best.B, unmet: best.unmet, spill: best.spill, gen: best.gen, avg,
    store: best.S * pvYear + best.B * batYear, total: best.cost,
    frontier: frontier
      .map((v, q) => ({ cover: q / 100, cost: v, generator: q < 100 ? genYear : 0, fuel: (1 - q / 100) * kwhYear * fuel }))
      .filter((p) => isFinite(p.cost)),
    monthly,
  };
}
