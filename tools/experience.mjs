// Professional experience in months, from job periods like "Feb 2020 – May 2021" or "Feb 2026 – Present".
// Overlapping jobs count once. A running job is returned as its start month (`current`), so main.js can add
// the months up to today and the build stays the same from day to day.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function month(text) {
  const [m, y] = text.trim().split(" ");
  if (!MONTHS.includes(m) || !/^\d{4}$/.test(y || "")) throw new Error(`Can't read the date "${text}" in data.js; write it like "Feb 2020"`);
  return Number(y) * 12 + MONTHS.indexOf(m);
}

export function experienceMonths(periods) {
  const spans = periods.map((p) => p.split(" – ")).map(([a, b]) => [month(a), b === "Present" ? null : month(b)]).sort((x, y) => x[0] - y[0]);
  let closed = 0, last = -1, current = null;
  for (const [a, b] of spans) {
    if (b === null) { current = Math.max(a, last + 1); continue; }
    const from = Math.max(a, last + 1);
    if (b >= from) closed += b - from + 1;
    last = Math.max(last, b);
  }
  return { closed, current };
}
