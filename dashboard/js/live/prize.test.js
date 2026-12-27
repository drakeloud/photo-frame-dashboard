import test from 'node:test';
import assert from 'node:assert/strict';
import { POKEMON, addCatch, cleanCaught, dropCatch, pickPrize, prizeId } from './prize.js';

const day = new Date(2030, 5, 14), key = '2030-06-14';
test('each child gets their own Pokémon, and a new one each day', () => {
  for (let d = 0; d < 365; d++) {
    const ids = [0, 1, 2, 3, 4].map((i) => prizeId(new Date(2027, 0, 1 + d), i));
    assert.equal(new Set(ids).size, 5);
    assert.ok(ids.every((x) => x >= 1 && x <= POKEMON));
  }
});
test('a Pokémon this child already has is skipped', () => {
  const first = prizeId(day, 2), had = [{ id: first, date: '2026-01-01', name: '' }];
  assert.equal(pickPrize(day, key, 2, []), first);
  assert.notEqual(pickPrize(day, key, 2, had), first);
  const all = Array.from({ length: POKEMON }, (_, i) => ({ id: i + 1, date: '2020-01-01' }));
  assert.equal(pickPrize(day, key, 2, all.filter((c) => c.id !== 7)), 7);
  assert.equal(pickPrize(day, key, 2, all), first);
});
test('nothing repeats across years of daily catches', () => {
  let c = [];
  for (let d = 0; d < POKEMON; d++) { const t = new Date(2027, 0, 1 + d), k = 'd' + d; c = addCatch(c, { id: pickPrize(t, k, 3, c), date: k }); }
  assert.equal(new Set(c.map((x) => x.id)).size, POKEMON);
});
test('one catch a day, which stays the same once caught and can be taken back', () => {
  const c = addCatch([], { id: 10, date: key });
  assert.equal(addCatch(c, { id: 5, date: key }).length, 1);
  assert.equal(pickPrize(day, key, 0, c), 10);
  assert.deepEqual(dropCatch(c, key), []);
});
test('damaged saves are cleaned', () => {
  assert.deepEqual(cleanCaught('x'), {});
  assert.deepEqual(cleanCaught({ cy: [{ id: 25, date: key }, { id: 0, date: key }, null, { id: 3 }], ann: 4 }), { cy: [{ id: 25, date: key, name: '' }] });
});
