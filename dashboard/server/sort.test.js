import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSorter } from './sort.js';

const family = {
  people: [
    { id: 'ann', name: 'Ann', aliases: ['Mom'] },
    { id: 'bob', name: 'Bob', aliases: ['Robert', 'Dad'] },
    { id: 'cy', name: 'Cy', aliases: ['Cyrus'] },
    { id: 'di', name: 'Di', aliases: ['Diana'] },
  ],
  groups: [{ aliases: ['Kids'], members: ['cy', 'di'] }],
  mealTags: { cook: 'dinner', breakfast: 'breakfast', lunch: 'lunch', dinner: 'dinner' },
};
const sort = makeSorter(family);
const who = (t, allDay = false) => sort({ title: t, allDay }).people;
const ALL = ['ann', 'bob', 'cy', 'di'];

test('names, nicknames and capitals', () => {
  assert.deepEqual(who('Cy dentist'), ['cy']);
  assert.deepEqual(who('cyrus DENTIST'), ['cy']);
  assert.deepEqual(who('Pick up from Mom'), ['ann']);
  assert.deepEqual(who("Dad's birthday"), ['bob']);
  assert.deepEqual(who('Dad’s birthday'), ['bob']);
});
test('several people, in household order, no duplicates', () => {
  assert.deepEqual(who('Di + Ann lunch'), ['ann', 'di']);
  assert.deepEqual(who('Ann/Mom spa'), ['ann']);
  assert.deepEqual(who('Kids paint'), ['cy', 'di']);
  assert.deepEqual(who('Dad and kids zoo'), ['bob', 'cy', 'di']);
});
test('only whole words count', () => {
  assert.deepEqual(who('Annual checkup'), ALL);
  assert.deepEqual(who('Dinner at Cypress'), ALL);
  assert.deepEqual(who('Momentum class'), ALL);
});
test('keywords send unnamed events to a person, but a name in the title wins', () => {
  const s = makeSorter({ ...family, people: family.people.map((p) => (p.id === 'di' ? { ...p, keywords: ['Ballet class'] } : p)) });
  assert.deepEqual(s({ title: 'ballet class' }).people, ['di']);
  assert.deepEqual(s({ title: 'Cy ballet class' }).people, ['cy']);
  assert.deepEqual(s({ title: 'class' }).people, ALL);
});
test('no name means everyone', () => {
  assert.deepEqual(who('Trash night'), ALL);
  assert.equal(sort({ title: 'Trash night' }).everyone, true);
  assert.equal(sort({ title: 'Cy dentist' }).everyone, false);
});
test('meal tags need the colon at the start', () => {
  assert.deepEqual(sort({ title: 'Cook: Chicken tacos', allDay: true }), { kind: 'meal', meal: 'dinner', title: 'Chicken tacos' });
  assert.deepEqual(sort({ title: ' breakfast : Pancakes', allDay: true }), { kind: 'meal', meal: 'breakfast', title: 'Pancakes' });
  assert.equal(sort({ title: 'LUNCH: Soup' }).meal, 'lunch');
  assert.equal(sort({ title: "Dinner: Mom's chili" }).kind, 'meal');
  assert.equal(sort({ title: 'Dinner at 6' }).kind, 'event');
  assert.equal(sort({ title: 'Cook with Cy' }).kind, 'event');
  assert.equal(sort({ title: 'Reminder: cook: rice' }).kind, 'event');
  assert.equal(sort({ title: 'Dinner:' }).kind, 'event');
});
test('"<kid> lunch" all day is school lunch, never a meal', () => {
  assert.deepEqual(sort({ title: 'cy lunch', allDay: true }), { kind: 'event', people: ['cy'], everyone: false, title: 'School lunch' });
  assert.equal(sort({ title: 'Cyrus school lunch', allDay: true }).title, 'School lunch');
  assert.deepEqual(sort({ title: 'Cy Lunch: Soup & Crackers', allDay: true }), { kind: 'event', people: ['cy'], everyone: false, title: 'School lunch: Soup & Crackers' });
  assert.equal(sort({ title: 'Cy lunch', allDay: false }).title, 'Cy lunch');
  assert.equal(sort({ title: 'Ann lunch', allDay: true }).title, 'Ann lunch');
  assert.equal(sort({ title: 'Cy lunch with Ann', allDay: true }).title, 'Cy lunch with Ann');
});
