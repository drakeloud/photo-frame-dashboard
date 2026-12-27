import test from 'node:test';
import assert from 'node:assert/strict';
import { parseNotes, recipe } from './notes.js';

const flat = (s) => parseNotes(s).map((l) => l.kind[0] + ':' + l.text);
test('a recipe splits into ingredients and steps', () => {
  const r = recipe(parseNotes('By Someone\n\nIngredients:\n- 2 cups rocks\n- 5 pinches glitter\n\nInstructions:\n<p><em>A test.</em></p><hr><h1>Rock soup</h1><ul><li><p>Warm to 100</p></li><li><p>Stir &amp; wait<br></p></li></ul><p><a href="https://x.test/a">The recipe</a></p>\n\nhttps://x.test/a'));
  assert.deepEqual(r.intro.map((l) => l.text), ['By Someone']);
  assert.deepEqual(r.ingredients, [{ kind: 'item', text: '2 cups rocks' }, { kind: 'item', text: '5 pinches glitter' }]);
  assert.deepEqual(r.steps.map((l) => l.kind[0] + ':' + l.text), ['t:A test.', 'h:Rock soup', 'i:Warm to 100', 'i:Stir & wait', 't:The recipe']);
});
test('plain notes stay as lines, without links', () => {
  assert.deepEqual(flat('3 cups water\n1 stone\n\nStir it. See https://a.test/x?pwd=1 later'), ['t:3 cups water', 't:1 stone', 't:Stir it. See later']);
  assert.equal(recipe(parseNotes('3 cups water')), null);
  assert.deepEqual(flat(''), []);
  assert.deepEqual(flat(undefined), []);
});
test('tags go, but a less-than sign stays', () => {
  assert.deepEqual(flat('a <b>bold</b> x<script>bad()</script> 1 < 2 &lt;i&gt; &#189;'), ['t:a bold x 1 < 2 <i> ½']);
});
