import test from 'node:test';
import assert from 'node:assert/strict';
import { search, normalize, stem, editDistance } from '../src/search.js';

const top = (q) => search(q)[0]?.item.id;

test('normalize and stem', () => {
  assert.equal(normalize('  Pizza-Box!! '), 'pizza box');
  assert.equal(stem('batteries'), 'battery');
  assert.equal(stem('boxes'), 'box');
  assert.equal(stem('cans'), 'can');
  assert.equal(stem('glass'), 'glass');
});

test('editDistance', () => {
  assert.equal(editDistance('carton', 'carton'), 0);
  assert.equal(editDistance('battery', 'batery'), 1);
  assert.ok(editDistance('abc', 'xyzxyz') > 2);
});

const CASES = {
  'juice box': 'juice-box',
  'milk carton': 'milk-carton',
  'pizza box': 'pizza-light',
  'greasy pizza box': 'pizza-greasy',
  'vape battery': 'li-ion',
  'styrofoam': 'foam',
  'amazon box': 'cardboard',
  'coffee cup': 'paper-cup',
  'chicken bones': 'meat-bones',
  'iphone': 'phone',
  'aa battery': 'alkaline',
  'plastic bag': 'plastic-bag',
  'christmas tree': 'xmas-tree',
  'christmas lights': 'tanglers',
  'soda cans': 'alu-can',
  'mirror': 'drinking-glass',
  'e-bike battery': 'ebike-battery',
};
for (const [q, id] of Object.entries(CASES)) test(`search "${q}" → ${id}`, () => assert.equal(top(q), id));

test('typos still find the item', () => {
  assert.equal(top('cartn'), 'milk-carton');
  assert.equal(top('styrofom'), 'foam');
  assert.equal(top('lithum battery'), 'li-ion');
});

test('empty and nonsense queries', () => {
  assert.deepEqual(search(''), []);
  assert.deepEqual(search('   '), []);
  assert.deepEqual(search('zzqxv'), []);
});

test('pizza box query surfaces both soiled variants', () => {
  const ids = search('pizza box').map((x) => x.item.id);
  assert.ok(ids.includes('pizza-light') && ids.includes('pizza-greasy'));
});
