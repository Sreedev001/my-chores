// Date rules. Dates are "YYYY-MM-DD" strings, calculated in UTC to avoid timezone shifts.
(function (root) {
  const toDate = s => new Date(s + 'T00:00:00Z');
  const toText = d => d.toISOString().slice(0, 10);

  function nextDue(from, every, unit) {
    const d = toDate(from);
    if (unit === 'month') {
      const day = d.getUTCDate();
      d.setUTCDate(1);
      d.setUTCMonth(d.getUTCMonth() + every);
      const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
      d.setUTCDate(Math.min(day, last)); // 31 Jan + 1 month = end of Feb
    } else {
      d.setUTCDate(d.getUTCDate() + every * (unit === 'week' ? 7 : 1));
    }
    return toText(d);
  }

  const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / 86400000);

  // The first date followed by the next ones. Each is counted from the first, so month ends don't drift.
  const schedule = (first, every, unit, count) =>
    Array.from({ length: count }, (_, i) => nextDue(first, every * i, unit));

  // Is `date` one of the scheduled dates starting at `first`?
  function occursOn(first, every, unit, date) {
    const gap = daysBetween(first, date);
    if (gap < 0) return false;
    if (unit !== 'month') return gap % (every * (unit === 'week' ? 7 : 1)) === 0;
    const a = toDate(first), b = toDate(date);
    const months = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth();
    return months % every === 0 && nextDue(first, months, unit) === date;
  }

  const addDays = (date, n) => nextDue(date, n, 'day');

  // CSV text. Cells that a spreadsheet could read as a formula get a leading apostrophe.
  function toCsv(rows) {
    const cell = v => {
      let s = String(v ?? '');
      if (/^[=+@\t\r]|^-(?!\d+$)/.test(s)) s = "'" + s;
      return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    return rows.map(r => r.map(cell).join(',')).join('\n');
  }

  const api = { nextDue, daysBetween, schedule, occursOn, addDays, toCsv };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Chores = api;
})(this);
