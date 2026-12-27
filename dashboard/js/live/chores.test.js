import test from 'node:test';
import assert from 'node:assert/strict';
import { EVERY, SCHOOL, clean, clearCopied, copyDay, daysText, dueOn, isDone, regular, removeChore, saveChore, setDone, tidyDays, week } from './chores.js';

const wed = new Date(2026, 11, 30), sun = new Date(2026, 11, 27);
const bed = { id: 'a', title: 'Make bed', emoji: 'x', who: ['cy', 'ann'], days: EVERY, since: '2026-12-29' };
const bag = { id: 'b', title: 'Pack bag', emoji: 'x', who: ['cy'], days: SCHOOL, since: '2026-12-01' };
const s = clean({ list: [bed, bag] }, wed);

test('chores show on their days, for their people, from the day they were added', () => {
  assert.deepEqual(dueOn(s, wed, 'cy').map((c) => c.id), ['a', 'b']);
  assert.deepEqual(dueOn(s, wed, 'ann').map((c) => c.id), ['a']);
  assert.deepEqual(dueOn(s, sun, 'cy'), []);
});
test('checking off is per person and per day', () => {
  const d = setDone(s, wed, 'a', 'cy', true);
  assert.equal(isDone(d, wed, 'a', 'cy'), true);
  assert.equal(isDone(d, wed, 'a', 'ann'), false);
  assert.equal(isDone(d, new Date(2026, 11, 31), 'a', 'cy'), false);
  assert.equal(isDone(setDone(d, wed, 'a', 'cy', false), wed, 'a', 'cy'), false);
});
test('week squares, Monday first', () => {
  const d = setDone(s, new Date(2026, 11, 29), 'a', 'ann', true);
  assert.deepEqual(week(d, wed, 'ann'), ['none', 'done', 'some', 'ahead', 'ahead', 'ahead', 'ahead']);
  assert.equal(week(d, sun, 'cy').length, 7);
  assert.equal(week(d, sun, 'cy').includes('ahead'), false);
});
test('editing keeps the order, removing removes', () => {
  assert.deepEqual(saveChore(s, { ...bed, title: 'Bed' }).list.map((c) => c.title), ['Bed', 'Pack bag']);
  assert.deepEqual(removeChore(s, 'a').list.map((c) => c.id), ['b']);
});
test('switched-off people are remembered', () => {
  assert.deepEqual(clean({ hidden: ['ann', 3] }).hidden, ['ann']);
});
test('day names and damaged saves', () => {
  assert.equal(daysText(SCHOOL), 'School days');
  assert.equal(daysText([0, 3, 1]), 'Mon, Wed, Sun');
  assert.deepEqual(clean('junk'), { list: [], done: {}, extra: {}, hidden: [] });
  assert.deepEqual(clean({ list: [null, { id: 1 }, bag], done: { x: 5 } }), { list: [bag], done: {}, extra: {}, hidden: [] });
});
test('one-time chores show on their date only, and old ones are dropped', () => {
  const once = { id: 'o', title: 'Water plants', emoji: 'x', who: ['cy'], days: [], date: '2026-12-27', since: '2026-12-27' };
  const d = saveChore(s, once);
  assert.deepEqual(dueOn(d, sun, 'cy').map((c) => c.id), ['o']);
  assert.deepEqual(dueOn(d, wed, 'cy').map((c) => c.id), ['a', 'b']);
  assert.equal(clean(d, new Date(2027, 0, 5)).list.length, 3);
  assert.equal(clean(d, new Date(2027, 0, 20)).list.length, 2);
});
test('copying a weekday onto a date adds its chores there, once, and can be undone', () => {
  const wk = { id: 'w', title: 'Read', emoji: 'x', who: ['cy', 'di'], days: [0, 6], since: '2026-12-27' };
  const mon = new Date(2026, 11, 28), d = copyDay(copyDay(saveChore(s, wk), 6, mon), 6, mon);
  assert.deepEqual(dueOn(d, mon, 'di').map((c) => c.id), ['w']);
  assert.deepEqual(dueOn(d, mon, 'cy').map((c) => c.id), ['a', 'b', 'w']);
  assert.deepEqual(dueOn(d, new Date(2027, 0, 4), 'di'), []);
  assert.deepEqual(dueOn(clearCopied(d, mon), mon, 'di'), []);
  assert.deepEqual(dueOn(clean(d, mon), mon, 'di').map((c) => c.id), ['w']);
});
test('one chore can have different days for each child', () => {
  const c = tidyDays({ id: 'd', title: 'Feed fish', emoji: 'x', who: ['cy', 'di'], days: [0, 6], daysBy: { di: EVERY, ann: [1] }, since: '2026-12-01' });
  assert.deepEqual(c.daysBy, { cy: [0, 6], di: EVERY });
  const d = clean({ list: [c] }, wed);
  assert.equal(dueOn(d, wed, 'di').length, 1);
  assert.equal(dueOn(d, wed, 'cy').length, 0);
  assert.equal(dueOn(d, sun, 'cy').length, 1);
  assert.deepEqual(regular(d, 3), ['d:di']);
  assert.deepEqual(regular(d, 6), ['d:cy', 'd:di']);
});
test('separate days that match, or a single child, become ordinary days', () => {
  const c = { id: 'd', title: 'x', emoji: 'x', who: ['cy', 'di'], days: [1], daysBy: { cy: [6, 0], di: [0, 6] }, since: '2026-12-01' };
  assert.equal('daysBy' in tidyDays(c), false);
  assert.deepEqual(tidyDays(c).days, [6, 0]);
  assert.deepEqual(tidyDays({ ...c, who: ['di'] }).days, [0, 6]);
  assert.deepEqual(clean({ list: [{ ...c, daysBy: { cy: 3 } }] }, wed).list[0].daysBy, undefined);
});
