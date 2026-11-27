import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, ITEM_BY_ID } from '../src/items.js';
import { BINS, SOURCES } from '../src/bins.js';

test('every item has a valid bin, a source and a note', () => {
  assert.ok(ITEMS.length >= 90, `expected 90+ items, got ${ITEMS.length}`);
  for (const it of ITEMS) {
    assert.ok(BINS[it.bin], `${it.id} bad bin ${it.bin}`);
    assert.ok(SOURCES[it.src]?.startsWith('https://www.nyc.gov/site/dsny/'), `${it.id} bad source ${it.src}`);
    assert.ok(it.note.length > 3, `${it.id} has no note`);
    if (it.trap) {
      assert.ok(BINS[it.trap], `${it.id} bad trap`);
      assert.notEqual(it.trap, it.bin, `${it.id} trap equals the right bin`);
    }
  }
});

test('ids are unique and aliases are not duplicated across items', () => {
  assert.equal(new Set(ITEMS.map((i) => i.id)).size, ITEMS.length);
  const seen = new Map();
  for (const it of ITEMS) for (const a of [it.name.toLowerCase(), ...it.aliases]) {
    assert.ok(!seen.has(a) || seen.get(a) === it.id, `alias "${a}" used by ${seen.get(a)} and ${it.id}`);
    seen.set(a, it.id);
  }
});

// Spot checks straight from the DSNY pages (Nov 27, 2026).
const DSNY = {
  'milk-carton': 'mgp', // cartons go with MGP, NOT paper
  'juice-box': 'mgp',
  'paper-cup': 'paper', // "paper cups (empty and dry)" listed under cardboard
  'pizza-light': 'paper', // "lightly-soiled pizza boxes"
  'pizza-greasy': 'compost', // "Greasy uncoated paper plates and pizza boxes"
  napkins: 'compost',
  'meat-bones': 'compost',
  'plastic-bag': 'trash', // soft plastics cannot be recycled
  foam: 'trash',
  'ice-cream-tub': 'trash',
  'drinking-glass': 'trash',
  'light-bulb': 'trash',
  'li-ion': 'special',
  phone: 'special',
  alkaline: 'trash',
  ink: 'trash',
  'pet-waste': 'trash',
  'coffee-pod-metal': 'mgp',
  aerosol: 'mgp',
  'xmas-tree': 'compost',
};
for (const [id, bin] of Object.entries(DSNY)) {
  test(`DSNY rule: ${id} → ${bin}`, () => assert.equal(ITEM_BY_ID[id].bin, bin));
}

test('all five bins are used', () => {
  for (const b of Object.keys(BINS)) assert.ok(ITEMS.some((i) => i.bin === b), b);
});
