import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreAudit, grade, compareAudits, toCSV } from '../src/audit.js';
import { makeRound, scoreRound } from '../src/quiz.js';
import { ITEM_BY_ID } from '../src/items.js';

test('trash audit counts recyclables, compost and hazards as misplaced', () => {
  const r = scoreAudit('trash', { 'food-scraps': 6, 'alu-can': 2, 'chip-bag': 10, 'li-ion': 1, foam: 1 });
  assert.equal(r.total, 20);
  assert.equal(r.wrong, 9);
  assert.equal(r.hazardous, 1);
  assert.equal(r.rate, 0.45);
  assert.equal(r.top[0].id, 'li-ion', 'hazards are listed first');
  assert.equal(r.top[1].id, 'food-scraps');
  assert.deepEqual(r.byDest, { compost: 6, mgp: 2, special: 1 });
});

test('recycling-bin audit flags plastic bags and foam', () => {
  const r = scoreAudit('mgp', { 'plastic-bag': 3, 'plastic-bottle': 7 });
  assert.equal(r.rate, 0.3);
  assert.equal(r.top[0].belongs, 'trash');
});

test('bad input is rejected or ignored safely', () => {
  assert.throws(() => scoreAudit('nope', {}), /unknown bin/);
  assert.throws(() => scoreAudit('trash', { fake: 1 }), /unknown item/);
  const r = scoreAudit('trash', { 'alu-can': -4, foam: '2', 'chip-bag': 'abc', 'food-scraps': 1.9 });
  assert.equal(r.total, 3);
  assert.equal(scoreAudit('trash', {}).rate, 0);
});

test('grades and comparison', () => {
  assert.deepEqual([0, 0.1, 0.2, 0.4, 0.9].map(grade), ['A', 'B', 'C', 'D', 'F']);
  const c = compareAudits({ rate: 0.4 }, { rate: 0.1 });
  assert.ok(c.improved);
  assert.ok(Math.abs(c.relative - 0.75) < 1e-9);
  assert.equal(compareAudits(null, { rate: 0 }), null);
});

test('CSV export escapes building names', () => {
  const result = scoreAudit('trash', { 'alu-can': 1 });
  const csv = toCSV([{ date: '2026-11-27', building: '41-20 "Judge", St', result }]);
  assert.match(csv, /^date,building,bin/);
  assert.match(csv, /"41-20 ""Judge"", St"/);
  assert.equal(csv.trim().split('\n').length, 2);
});

test('quiz rounds are deterministic, unique, trap-heavy and scorable', () => {
  const a = makeRound(42);
  assert.deepEqual(a, makeRound(42));
  assert.notDeepEqual(a, makeRound(43));
  assert.equal(a.length, 10);
  assert.equal(new Set(a).size, 10);
  assert.ok(a.filter((id) => ITEM_BY_ID[id].trap).length >= 7);
  const perfect = scoreRound(a, a.map((id) => ITEM_BY_ID[id].bin));
  assert.equal(perfect.right, 10);
  const none = scoreRound(a, a.map(() => 'zzz'));
  assert.equal(none.right, 0);
  assert.equal(none.misses.length, 10);
});
