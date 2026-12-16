// The live example in the Hello World post: monthly savings that earn a yearly return, against
// inflation. assets/js/live-core.js describes what a live post's module exports.

export const INPUTS = [
  { id: "deposit", cls: 1, value: 500, min: 50, max: 5000, step: 50, unit: "USD",
    label: { en: "Saved each month", tr: "Her ay biriken" } },
  { id: "years", cls: 1, value: 20, min: 1, max: 40, step: 1, unit: "int",
    label: { en: "Years of saving", tr: "Birikim yılı" } },
  { id: "rate", cls: 2, value: 0.05, range: [0.02, 0.08], min: 0, max: 0.12, step: 0.005, unit: "share",
    label: { en: "Yearly return", tr: "Yıllık getiri" } },
  { id: "inflation", cls: 3, value: 0.03, min: 0, max: 0.1, step: 0.005, unit: "share",
    label: { en: "Yearly inflation", tr: "Yıllık enflasyon" } },
];

// Sets of defaults the reader can switch between; the first is the plain defaults.
export const SETS = [
  { id: "default", label: { en: "Default", tr: "Varsayılan" }, values: {} },
  { id: "cautious", label: { en: "Cautious", tr: "Temkinli" }, values: { rate: 0.02 } },
  { id: "hopeful", label: { en: "Hopeful", tr: "İyimser" }, values: { rate: 0.08 } },
];

export function defaults() {
  return Object.fromEntries(INPUTS.map((d) => [d.id, d.value]));
}

export function compute(x) {
  const m = Math.pow(1 + x.rate, 1 / 12) - 1;
  let balance = 0;
  const rows = [];
  for (let month = 1; month <= x.years * 12; month++) {
    balance = balance * (1 + m) + x.deposit;
    if (month % 12 === 0) rows.push({ year: month / 12, paid: x.deposit * month, balance });
  }
  const paid = x.deposit * 12 * x.years;
  return { x, paid, balance, real: balance / Math.pow(1 + x.inflation, x.years), rows };
}

export const conds = {
  beats_inflation: (r) => r.x.rate > r.x.inflation,
};

const L = {
  en: { year: "Year", paid: "Paid in", balance: "Balance" },
  tr: { year: "Yıl", paid: "Yatırılan", balance: "Bakiye" },
};
export const labels = (lang) => L[lang] || L.en;

export const blocks = {
  // Every fifth year, and the last.
  table(r, t) {
    const rows = r.rows.filter((row, i) => row.year % 5 === 0 || i === r.rows.length - 1);
    return t.table([t.l.year, t.l.paid, t.l.balance],
      rows.map((row) => ({ cells: [t.num(row.year), t.usd(row.paid, "auto"), t.usd(row.balance, "auto")] })));
  },
};
