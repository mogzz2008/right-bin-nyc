import { ITEMS } from './items.js';

export function normalize(s) {
  return String(s ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Light stemming so "cans", "boxes" and "batteries" match "can", "box" and "battery".
export function stem(w) {
  if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.length > 4 && /(ses|xes|zes|ches|shes)$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
}

const tokens = (s) => normalize(s).split(' ').filter(Boolean).map(stem);

export function editDistance(a, b, max = 2) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

function phraseScore(qTokens, phrase) {
  const p = tokens(phrase);
  const qJoined = qTokens.join(' ');
  const pJoined = p.join(' ');
  if (pJoined === qJoined) return 100;
  if (pJoined.startsWith(qJoined)) return 85;
  // every query token matched by some phrase token (exact, prefix, or typo-tolerant)
  let total = 0;
  for (const q of qTokens) {
    let best = 0;
    for (const t of p) {
      if (t === q) best = Math.max(best, 1);
      else if (q.length >= 3 && t.startsWith(q)) best = Math.max(best, 0.85);
      else if (q.length >= 4 && t[0] === q[0] && editDistance(q, t, q.length >= 9 ? 2 : 1) <= (q.length >= 9 ? 2 : 1)) best = Math.max(best, 0.7);
    }
    if (best === 0) return 0;
    total += best;
  }
  const coverage = qTokens.length / Math.max(p.length, 1);
  return Math.round(60 * (total / qTokens.length) + 15 * Math.min(coverage, 1));
}

export function search(query, items = ITEMS, limit = 6) {
  const q = tokens(query);
  if (!q.length) return [];
  const scored = [];
  for (const it of items) {
    let s = phraseScore(q, it.name);
    for (const a of it.aliases) s = Math.max(s, phraseScore(q, a) - 2);
    if (s > 0) scored.push({ item: it, score: s });
  }
  scored.sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name));
  return scored.slice(0, limit);
}
