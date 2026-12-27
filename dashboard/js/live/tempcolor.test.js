import test from 'node:test';
import assert from 'node:assert/strict';
import { tempColor } from './tempcolor.js';

const rgb = (t) => tempColor(t).match(/\d+/g).map(Number);
test('cold is blue, hot is red, and white text stays readable', () => {
  const [r, , b] = rgb(20), [r2, , b2] = rgb(95);
  assert.ok(b > r && r2 > b2);
  for (let t = -20; t <= 110; t++) {
    const [x, y, z] = rgb(t).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    assert.ok(1.05 / (0.2126 * x + 0.7152 * y + 0.0722 * z + 0.05) >= 4.5, 'contrast at ' + t);
  }
});
