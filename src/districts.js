// Pure functions over DSNY Monthly Tonnage (NYC Open Data ebb7-mvp5).
export const STREAMS = ['refuse', 'paper', 'mgp', 'organics'];

export function diversion(m) {
  const rec = m.paper + m.mgp + m.organics;
  const total = rec + m.refuse;
  return total > 0 ? rec / total : 0;
}

export function sumMonths(months) {
  const s = { refuse: 0, paper: 0, mgp: 0, organics: 0 };
  for (const m of months) for (const k of STREAMS) s[k] += m[k] || 0;
  return s;
}

// The last n months on record for a district (months are sorted ascending "YYYY-MM").
export function lastN(district, n) {
  return district.months.slice(-n);
}

export function trailing(district, n = 12) {
  const s = sumMonths(lastN(district, n));
  return { ...s, rate: diversion(s), total: s.refuse + s.paper + s.mgp + s.organics };
}

export function rankDistricts(districts, n = 12) {
  const rows = districts.map((d) => ({ id: d.id, name: d.name, borough: d.borough, ...trailing(d, n) }));
  rows.sort((a, b) => b.rate - a.rate);
  rows.forEach((r, i) => (r.rank = i + 1));
  return rows;
}

export function citywide(districts, n = 12) {
  const s = sumMonths(districts.flatMap((d) => lastN(d, n)));
  return { ...s, rate: diversion(s) };
}

// Same-calendar-window comparison, e.g. the latest 12 months vs. the 12 before them.
export function yoy(district, n = 12) {
  const all = district.months;
  if (all.length < 2 * n) return null;
  const cur = sumMonths(all.slice(-n));
  const prev = sumMonths(all.slice(-2 * n, -n));
  return {
    rateNow: diversion(cur),
    ratePrev: diversion(prev),
    organicsNow: cur.organics,
    organicsPrev: prev.organics,
    organicsGrowth: prev.organics > 0 ? cur.organics / prev.organics - 1 : null,
  };
}

// Tons that would move out of trash if this district matched a target diversion rate.
export function gapTons(t, targetRate) {
  const total = t.refuse + t.paper + t.mgp + t.organics;
  const need = targetRate * total - (t.paper + t.mgp + t.organics);
  return Math.max(0, need);
}
