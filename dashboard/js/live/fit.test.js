import test from 'node:test';
import assert from 'node:assert/strict';
import { fit } from './fit.js';
test('long names take more room, and "+N more" gets its own', () => {
  assert.equal(fit(['Yoga', 'Yoga'], 122), 2);
  assert.equal(fit(['Yoga', 'A much longer name'], 122), 1);
  assert.equal(fit(['Yoga', 'Yoga', 'Yoga'], 170), 2);
  assert.equal(fit(['Yoga'], 20), 0);
  assert.equal(fit([], 0), 0);
});
