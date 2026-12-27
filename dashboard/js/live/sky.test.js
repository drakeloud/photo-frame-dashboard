import test from 'node:test';
import assert from 'node:assert/strict';
import { SCENES, sceneFor, sky } from './sky.js';

test('the picture matches the weather', () => {
  const s = (cond, label, night = false) => sceneFor({ cond, label, night });
  assert.equal(s('sun', 'Sunny'), 'sunny');
  assert.equal(s('moon', 'Clear', true), 'clear');
  assert.equal(s('partly', 'Partly cloudy', true), 'partlynight');
  assert.equal(s('cloud', 'Overcast'), 'cloudy');
  assert.equal(s('cloud', 'Fog'), 'fog');
  assert.equal(s('rain', 'Drizzle'), 'rain');
  assert.equal(s('rain', 'Storms'), 'storm');
  assert.equal(s('snow', 'Snow', true), 'snow');
});
test('every scene draws, the same way each time', () => {
  for (const k of Object.keys(SCENES)) {
    assert.match(sky(k), /^<svg[\s\S]*<\/svg>$/);
    assert.doesNotMatch(sky(k), /NaN|undefined/);
    assert.equal(sky(k), sky(k));
  }
});
