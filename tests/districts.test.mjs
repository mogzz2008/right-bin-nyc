import test from 'node:test';
import assert from 'node:assert/strict';
import { diversion, sumMonths, trailing, rankDistricts, citywide, yoy, gapTons } from '../src/districts.js';
import { buildDistricts } from '../tools/build-data.mjs';
import { DISTRICTS, META } from '../data/districts.js';
import { readFileSync } from 'node:fs';

const fake = (id, rows) => ({ id, name: id, borough: 'Queens', months: rows.map((r, i) => ({ month: `2025-${String(i + 1).padStart(2, '0')}`, ...r })) });

test('diversion math', () => {
  assert.equal(diversion({ refuse: 80, paper: 10, mgp: 5, organics: 5 }), 0.2);
  assert.equal(diversion({ refuse: 0, paper: 0, mgp: 0, organics: 0 }), 0);
});

test('sumMonths, trailing, gapTons', () => {
  const d = fake('A', Array(12).fill({ refuse: 90, paper: 5, mgp: 3, organics: 2 }));
  const s = sumMonths(d.months);
  assert.deepEqual(s, { refuse: 1080, paper: 60, mgp: 36, organics: 24 });
  const t = trailing(d, 12);
  assert.ok(Math.abs(t.rate - 0.1) < 1e-9);
  assert.ok(Math.abs(gapTons(t, 0.3) - 240) < 1e-9);
  assert.equal(gapTons(t, 0.05), 0);
});

test('rank and yoy', () => {
  const a = fake('A', Array(24).fill({ refuse: 90, paper: 5, mgp: 3, organics: 2 }));
  const b = fake('B', [...Array(12).fill({ refuse: 80, paper: 10, mgp: 5, organics: 5 }), ...Array(12).fill({ refuse: 70, paper: 15, mgp: 5, organics: 10 })]);
  const r = rankDistricts([a, b]);
  assert.equal(r[0].id, 'B');
  assert.equal(r[0].rank, 1);
  const y = yoy(b);
  assert.ok(Math.abs(y.organicsGrowth - 1) < 1e-9);
  assert.equal(yoy(fake('C', Array(5).fill({ refuse: 1, paper: 0, mgp: 0, organics: 0 }))), null);
  assert.ok(citywide([a, b]).rate > 0.1);
});

test('real data: 59 districts, contiguous months, sane values', () => {
  assert.equal(DISTRICTS.length, 59);
  assert.equal(META.districts, 59);
  for (const d of DISTRICTS) {
    assert.equal(d.months.length, DISTRICTS[0].months.length, d.id);
    for (const m of d.months) for (const k of ['refuse', 'paper', 'mgp', 'organics']) assert.ok(m[k] >= 0 && Number.isFinite(m[k]), `${d.id} ${m.month} ${k}`);
    const r = trailing(d).rate;
    assert.ok(r > 0.02 && r < 0.6, `${d.id} rate ${r}`);
  }
  const months = DISTRICTS[0].months.map((m) => m.month);
  for (let i = 1; i < months.length; i++) {
    const [y0, m0] = months[i - 1].split('-').map(Number);
    const [y1, m1] = months[i].split('-').map(Number);
    assert.equal((y1 * 12 + m1) - (y0 * 12 + m0), 1, `gap at ${months[i]}`);
  }
  assert.ok(DISTRICTS.find((d) => d.id === 'QN04').name.includes('Elmhurst'));
});

test('build script reproduces the shipped data from the raw export', () => {
  const raw = JSON.parse(readFileSync(new URL('../data/raw-dsny-tonnage.json', import.meta.url)));
  const rebuilt = buildDistricts(raw);
  assert.equal(rebuilt.length, DISTRICTS.length);
  const q = rebuilt.find((d) => d.id === 'QN04');
  const shipped = DISTRICTS.find((d) => d.id === 'QN04');
  assert.ok(Math.abs(trailing(q).rate - trailing(shipped).rate) < 1e-3);
});
