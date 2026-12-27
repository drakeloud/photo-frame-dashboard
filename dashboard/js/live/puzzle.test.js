import test from 'node:test';
import assert from 'node:assert/strict';
import { puzzle } from './puzzle.js';

const solve = (t) => (t[0] === '√' ? Math.sqrt(+t.slice(1)) : t.endsWith('²') ? (+t.slice(0, -1)) ** 2 : t.split(' + ').reduce((n, x) => n + +x, 0));
test('three problems, each giving one digit', () => {
  const seen = new Set();
  for (let i = 0; i < 5000; i++) {
    const p = puzzle();
    assert.match(p.answer, /^[1-9]{3}$/);
    assert.equal(p.parts.map((x) => solve(x.text)).join(''), p.answer);
    seen.add(p.answer);
  }
  assert.ok(seen.size > 100);
});
