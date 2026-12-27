import test from 'node:test';
import assert from 'node:assert/strict';
import { buy, cleanRewards, give, refund, removeReward, saveReward, starsOf } from './rewards.js';

const base = saveReward(cleanRewards(null), { id: 'm', title: 'Movie night', emoji: 'x', cost: 10, who: ['cy'] });
test('every finished day is a star', () => assert.equal(starsOf(base, 'cy', 3), 3));
test('spending takes stars once and only when there are enough', () => {
  const a = buy(base, 'cy', 12, 'm', '2026-12-27', 'g1');
  assert.equal(starsOf(a, 'cy', 12), 2);
  assert.equal(starsOf(a, 'di', 12), 12);
  assert.equal(a.got.length, 1);
  assert.equal(buy(a, 'cy', 12, 'm', '2026-12-27', 'g2'), a);
  assert.equal(starsOf(refund(a, 'g1'), 'cy', 12), 12);
  assert.equal(refund(refund(a, 'g1'), 'g1').got.length, 0);
});
test('a grown-up can add and take away stars, and undo it', () => {
  const s = give(base, { cy: 5, di: -1 });
  assert.equal(starsOf(s, 'cy', 2), 7);
  assert.equal(starsOf(s, 'di', 2), 1);
  assert.equal(starsOf(give(s, { cy: -5, di: 1 }), 'cy', 2), 2);
  assert.equal(starsOf(cleanRewards(JSON.parse(JSON.stringify(s))), 'cy', 2), 7);
});
test('un-checking after spending cannot make free stars', () => {
  const s = buy(base, 'cy', 10, 'm', 'd', 'g');
  assert.equal(starsOf(s, 'cy', 9), -1);
  assert.equal(starsOf(s, 'cy', 10), 0);
});
test('rewards stay cheapest first, and past ones survive removal', () => {
  const s = saveReward(base, { id: 'i', title: 'Ice cream', emoji: 'x', cost: 5, who: ['cy'] });
  assert.deepEqual(s.rewards.map((r) => r.id), ['i', 'm']);
  assert.equal(removeReward(buy(s, 'cy', 12, 'i', 'd', 'g'), 'i').got[0].title, 'Ice cream');
});
test('bad saved data and old per-chore stars are dropped', () => {
  assert.deepEqual(cleanRewards({ stars: { a: 11 }, spent: { a: 'x' }, rewards: [{}], got: 3 }), { spent: {}, given: {}, rewards: [], got: [] });
});
