import test from 'node:test';
import assert from 'node:assert/strict';
import { tenDays } from './tenday.js';

const time = Array.from({ length: 12 }, (_, i) => i * 86400);
const daily = { time, temperature_2m_max: time.map((_, i) => 40.4 + i), temperature_2m_min: time.map((_, i) => 30 + i), weather_code: time.map(() => 3) };
test('starts today, stops at ten days, and shares one scale', () => {
  const d = tenDays(daily, 86400e3);
  assert.equal(d.length, 10);
  assert.equal(d[0].at, 86400e3);
  assert.equal(d[0].hi, 41);
  assert.equal(d[0].from, 0);
  assert.equal(d[9].to, 100);
  assert.ok(d.every((x) => x.to > x.from));
});
test('older saved forecasts and missing days do not break it', () => {
  assert.deepEqual(tenDays(null, 0), []);
  assert.equal(tenDays({ time: [0, 86400], temperature_2m_max: [50, null], temperature_2m_min: [40, null] }, 0).length, 1);
  assert.equal(tenDays({ time: [0], temperature_2m_max: [40], temperature_2m_min: [40] }, 0)[0].from, 0);
});
