import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, pickWear, wearDay } from './wear.js';
const day = (low, high, more = {}) => [{ feels: low, ...more }, { feels: high }];
const id = (...a) => LEVELS[pickWear(day(...a)).level].id;

test('coldest school hour decides the coat', () => {
  assert.equal(id(31, 44), 'heavy');
  assert.equal(id(-5, 10), 'heavy');
  assert.equal(id(32, 40), 'jacket');
  assert.equal(id(49, 55), 'jacket');
  assert.equal(id(50, 60), 'hoodie');
  assert.equal(id(62, 70), 'tee');
  assert.equal(id(70, 74), 'tee');
});
test('shorts need a warm afternoon and a mild morning', () => {
  assert.equal(id(65, 80), 'shorts');
  assert.equal(id(55, 75), 'shorts');
  assert.deepEqual(pickWear(day(56, 80)).extras, ['sweatshirt early']);
  assert.equal(id(54, 80), 'hoodie');
});
test('extras', () => {
  assert.deepEqual(pickWear(day(20, 30)).extras, ['hat + gloves']);
  assert.deepEqual(pickWear(day(20, 30, { snow: true, wet: true })).extras, ['hat + gloves', 'snow boots']);
  assert.deepEqual(pickWear(day(45, 50, { wet: true })).extras, ['raincoat']);
  assert.deepEqual(pickWear(day(48, 70)).extras, ['T-shirt under']);
});
test('rain and snow gear', () => {
  assert.equal(pickWear(day(45, 50)).gear, null);
  assert.equal(pickWear(day(45, 50, { wet: true })).gear, 'rain');
  assert.equal(pickWear(day(20, 30, { wet: true, snow: true })).gear, 'snow');
  assert.deepEqual(pickWear(day(20, 30, { wet: true })).extras, ['hat + gloves', 'umbrella']);
});
test('no data, and the 3 PM switch', () => {
  assert.equal(pickWear([]), null);
  assert.equal(wearDay(new Date(2027, 0, 4, 14, 59)), 0);
  assert.equal(wearDay(new Date(2027, 0, 4, 15, 0)), 1);
});
