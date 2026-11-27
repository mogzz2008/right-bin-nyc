import { ITEM_BY_ID } from './items.js';
import { BINS } from './bins.js';

// An audit = someone opens one bin (e.g. the building's trash) and taps each item they see.
export function scoreAudit(binAudited, counts) {
  if (!BINS[binAudited]) throw new Error(`unknown bin: ${binAudited}`);
  let total = 0;
  let wrong = 0;
  let hazardous = 0;
  const byDest = {};
  const mistakes = [];
  for (const [id, raw] of Object.entries(counts)) {
    const n = Math.max(0, Math.floor(Number(raw) || 0));
    if (!n) continue;
    const it = ITEM_BY_ID[id];
    if (!it) throw new Error(`unknown item: ${id}`);
    total += n;
    if (it.bin !== binAudited) {
      wrong += n;
      byDest[it.bin] = (byDest[it.bin] || 0) + n;
      if (it.bin === 'special') hazardous += n;
      mistakes.push({ id, name: it.name, n, belongs: it.bin });
    }
  }
  // hazards first, then by count
  mistakes.sort((a, b) => (b.belongs === 'special') - (a.belongs === 'special') || b.n - a.n || a.name.localeCompare(b.name));
  return {
    bin: binAudited,
    total,
    wrong,
    hazardous,
    rate: total ? wrong / total : 0,
    byDest,
    mistakes,
    top: mistakes.slice(0, 3),
  };
}

export function grade(rate) {
  if (rate <= 0.05) return 'A';
  if (rate <= 0.15) return 'B';
  if (rate <= 0.3) return 'C';
  if (rate <= 0.5) return 'D';
  return 'F';
}

// Before/after comparison: the measurable outcome for a building.
export function compareAudits(before, after) {
  if (!before || !after) return null;
  return {
    delta: after.rate - before.rate,
    improved: after.rate < before.rate,
    relative: before.rate > 0 ? (before.rate - after.rate) / before.rate : 0,
  };
}

export function toCSV(audits) {
  const head = 'date,building,bin,items_seen,misplaced,misplaced_rate,hazardous,top_mistake';
  const esc = (v) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = audits.map((a) =>
    [a.date, a.building, a.result.bin, a.result.total, a.result.wrong, a.result.rate.toFixed(3), a.result.hazardous, a.result.top[0]?.name ?? '']
      .map(esc)
      .join(','),
  );
  return [head, ...rows].join('\n') + '\n';
}
