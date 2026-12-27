import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanCountdowns, daysUntil, monthDays, nextDate, upcoming } from './countdown.js';

const today = new Date(2026, 11, 27, 23, 30);
test('counts whole days, whatever the time of day and across the clock change', () => {
  assert.equal(daysUntil({ date: '2026-12-27' }, today), 0);
  assert.equal(daysUntil({ date: '2026-12-28' }, today), 1);
  assert.equal(daysUntil({ date: '2027-03-20' }, today), 83);
});
test('yearly ones roll over, one-time ones drop off', () => {
  assert.equal(daysUntil({ date: '2000-01-05', yearly: true }, today), 9);
  assert.equal(daysUntil({ date: '2000-12-26', yearly: true }, today), 364);
  assert.equal(daysUntil({ date: '2028-12-28', yearly: true }, today), 732);
  assert.deepEqual(upcoming([{ id: 'a', date: '2026-12-26' }, { id: 'b', date: '2027-01-09' }, { id: 'c', date: '2000-12-31', yearly: true }], today).map((c) => c.id), ['c', 'b']);
});
test('month page', () => {
  const f = monthDays(2027, 1); // February 2027 starts on a Monday
  assert.equal(f[0], null); assert.equal(f[1], 1); assert.equal(f[28], 28); assert.equal(f[29], null);
});
test('damaged saves are cleaned', () => {
  assert.deepEqual(cleanCountdowns('x'), []);
  assert.equal(cleanCountdowns([null, { id: 'a', title: 'x', emoji: 'x', date: '2027-01-01' }, { id: 'b', title: 'x', emoji: 'x', date: 'soon' }]).length, 1);
});
test('Easter and Thanksgiving move to the right day each year', () => {
  const on = (rule, y, m = 0, d = 1) => { const x = nextDate({ date: '2027-01-01', yearly: true, rule }, new Date(y, m, d)); return [x.getFullYear(), x.getMonth() + 1, x.getDate()].join('-'); };
  assert.deepEqual([2024, 2025, 2026, 2027, 2028, 2029, 2038].map((y) => on('easter', y)), ['2024-3-31', '2025-4-20', '2026-4-5', '2027-3-28', '2028-4-16', '2029-4-1', '2038-4-25']);
  assert.deepEqual([2024, 2025, 2026, 2027, 2028, 2029].map((y) => on('thanksgiving', y)), ['2024-11-28', '2025-11-27', '2026-11-26', '2027-11-25', '2028-11-23', '2029-11-22']);
  assert.equal(on('easter', 2027, 2, 28), '2027-3-28');
  assert.equal(on('easter', 2027, 2, 29), '2028-4-16');
  assert.equal(nextDate({ date: '2027-05-01', yearly: true, rule: 'toString' }, today).getMonth(), 4);
});
