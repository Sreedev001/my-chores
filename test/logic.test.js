const test = require('node:test');
const assert = require('node:assert');
const { nextDue, daysBetween, schedule, occursOn, addDays, toCsv } = require('../www/logic.js');

test('days and weeks', () => {
  assert.strictEqual(nextDue('2026-11-30', 1, 'day'), '2026-12-01');
  assert.strictEqual(nextDue('2026-12-28', 2, 'week'), '2027-01-11');
});
test('months stop at month end', () => {
  assert.strictEqual(nextDue('2027-01-31', 1, 'month'), '2027-02-28');
  assert.strictEqual(nextDue('2028-01-31', 1, 'month'), '2028-02-29');
});
test('days between', () => assert.strictEqual(daysBetween('2026-11-28', '2026-11-30'), 2));
test('schedule keeps the month-end day', () => {
  assert.deepStrictEqual(schedule('2027-01-31', 1, 'month', 3), ['2027-01-31', '2027-02-28', '2027-03-31']);
});
test('occurs on a selected date', () => {
  assert.ok(occursOn('2026-12-04', 2, 'week', '2026-12-18'));
  assert.ok(!occursOn('2026-12-04', 2, 'week', '2026-12-11'));
  assert.ok(!occursOn('2026-12-04', 1, 'day', '2026-12-03'));
  assert.ok(occursOn('2027-01-31', 1, 'month', '2027-02-28'));
  assert.ok(occursOn('2027-01-31', 1, 'month', '2027-03-31'));
  assert.ok(!occursOn('2027-01-31', 2, 'month', '2027-02-28'));
});
test('previous and next day', () => {
  assert.strictEqual(addDays('2026-12-01', -1), '2026-11-30');
  assert.strictEqual(addDays('2026-12-31', 1), '2027-01-01');
});
test('CSV quoting and formula protection', () => {
  assert.strictEqual(toCsv([['a,b', 'say "hi"', '=1+1', -3, '']]), '"a,b","say ""hi""",\'=1+1,-3,');
});
