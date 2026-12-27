import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, atEnd, clean, evening, step } from './prefs.js';
import { pickWear } from './wear.js';

test('bad or crossed-over saved values fall back to the defaults', () => {
  assert.deepEqual(clean(null), DEFAULTS);
  assert.deepEqual(clean({ heavy: 'x', extra: 1 }), DEFAULTS);
  assert.deepEqual(clean({ heavy: 60 }), DEFAULTS);
  assert.equal(clean({ heavy: 28 }).heavy, 28);
});
test('steps stop before crossing a neighbour', () => {
  let p = DEFAULTS;
  for (let i = 0; i < 99; i++) p = step(p, 'heavy', 1);
  assert.equal(p.heavy, 49);
  for (let i = 0; i < 99; i++) p = step(p, 'end', -1);
  assert.equal(p.end, 8);
  assert.deepEqual(clean(p), p);
  assert.equal(step(DEFAULTS, 'rain', 10).rain, 60);
});
test('changed cutoffs change the pick', () => {
  const day = [{ feels: 28 }, { feels: 38 }];
  assert.equal(pickWear(day).level, 4);
  assert.equal(pickWear(day, step(DEFAULTS, 'heavy', -5)).level, 3);
});
test('screensaver minutes move through the list and stop at never', () => {
  let p = step(DEFAULTS, 'saver', 1);
  assert.equal(p.saver, 3);
  for (let i = 0; i < 20; i++) p = step(p, 'saver', 1);
  assert.equal(p.saver, 0);
  assert.deepEqual(atEnd('saver', p), [false, true]);
  assert.equal(step(p, 'saver', -1).saver, 60);
  assert.equal(clean(p).saver, 0);
  assert.deepEqual(clean({ saver: 4 }), DEFAULTS);
  for (let i = 0; i < 20; i++) p = step(p, 'saverNight', 1);
  assert.equal(p.saverNight, 60);
});
test('evening runs past midnight until morning', () => {
  assert.deepEqual([20, 21, 23, 0, 5, 6].map((h) => evening(h, DEFAULTS)), [false, true, true, true, true, false]);
});
