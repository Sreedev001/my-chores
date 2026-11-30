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

  const api = { nextDue, daysBetween, schedule };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Chores = api;
})(this);
