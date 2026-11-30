const test = require('node:test');
const assert = require('node:assert');
const { nextDue, daysBetween } = require('../www/logic.js');

test('days and weeks', () => {
  assert.strictEqual(nextDue('2026-11-30', 1, 'day'), '2026-12-01');
  assert.strictEqual(nextDue('2026-12-28', 2, 'week'), '2027-01-11');
});
test('months stop at month end', () => {
  assert.strictEqual(nextDue('2027-01-31', 1, 'month'), '2027-02-28');
  assert.strictEqual(nextDue('2028-01-31', 1, 'month'), '2028-02-29');
});
test('days between', () => assert.strictEqual(daysBetween('2026-11-28', '2026-11-30'), 2));
