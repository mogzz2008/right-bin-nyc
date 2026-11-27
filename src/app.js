import { BINS, SOURCES } from './bins.js';
import { ITEMS, ITEM_BY_ID } from './items.js';
import { search } from './search.js';
import { rankDistricts, citywide, trailing, yoy, gapTons, diversion } from './districts.js';
import { scoreAudit, grade, compareAudits, toCSV } from './audit.js';
import { makeRound, scoreRound } from './quiz.js';
import { DISTRICTS, META } from '../data/districts.js';

const $ = (s) => document.querySelector(s);
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'style') el.setAttribute('style', v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'text') el.textContent = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  return el;
}
const pct = (x, d = 1) => `${(x * 100).toFixed(d)}%`;
const fmt = (x) => Math.round(x).toLocaleString('en-US');
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};

/* ---------- tabs ---------- */
const tabs = [...document.querySelectorAll('[role=tab]')];
function showTab(id) {
  for (const t of tabs) {
    const on = t.id === id;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
  }
  history.replaceState(null, '', `#${id.replace('tab-', '')}`);
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => showTab(t.id));
  t.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    n.focus();
    showTab(n.id);
  });
});

/* ---------- sort it ---------- */
function resultCard(it) {
  const b = BINS[it.bin];
  return h('article', { class: 'result', style: `--c:${b.color}`, 'data-item': it.id, 'data-bin': it.bin },
    h('div', {},
      h('h3', { text: it.name }),
      h('span', { class: 'badge', text: b.name }),
      h('p', { text: it.note }),
      it.trap ? h('span', { class: 'trap', text: `Easy to get wrong: this does NOT go in ${BINS[it.trap].name}.` }) : null,
      h('p', { class: 'how' }, b.how, ' ', h('a', { href: SOURCES[it.src], target: '_blank', rel: 'noopener', text: 'DSNY source' })),
    ));
}
function renderResults(q) {
  const box = $('#results');
  box.replaceChildren();
  if (!q.trim()) return;
  const hits = search(q);
  if (!hits.length) {
    box.append(h('div', { class: 'empty' }, `No rule found for "${q}". When unsure, DSNY's rule of thumb: rigid metal, glass bottles and jars, rigid plastic and cartons go in blue; clean paper and cardboard in green; food and food-soiled paper in brown; anything with a battery or plug must be dropped off.`));
    return;
  }
  const top = hits[0].score;
  const shown = hits.filter((x) => x.score >= top - 25).slice(0, 4).map((x) => x.item);
  // Items whose bin depends on condition (e.g. pizza boxes) always show their sibling rule.
  const g = shown[0].group;
  if (g) for (const it of ITEMS) if (it.group === g && !shown.includes(it)) shown.splice(1, 0, it);
  shown.forEach((it) => box.append(resultCard(it)));
}
const q = $('#q');
q.addEventListener('input', () => renderResults(q.value));
for (const it of ITEMS.filter((i) => i.trap).slice(0, 14)) {
  $('#traps').append(h('button', { onclick: () => { q.value = it.name; renderResults(it.name); q.focus(); }, text: it.name }));
}

/* ---------- my district ---------- */
const ranked = rankDistricts(DISTRICTS);
const city = citywide(DISTRICTS);
const best = ranked[0];
const sel = $('#cd');
for (const boro of ['Manhattan', 'Bronx', 'Brooklyn', 'Queens', 'Staten Island']) {
  const og = h('optgroup', { label: boro });
  DISTRICTS.filter((d) => d.borough === boro).forEach((d) => og.append(h('option', { value: d.id, text: `${boro} CD ${d.cd}: ${d.name}` })));
  sel.append(og);
}
sel.value = store.get('rb.cd', 'QN04');

function spark(d) {
  const ms = d.months.slice(-24);
  const W = 600, H = 120, P = 18;
  const rates = ms.map(diversion);
  const max = Math.max(0.4, ...rates);
  const x = (i) => P + (i * (W - 2 * P)) / (ms.length - 1);
  const y = (r) => H - P - (r / max) * (H - 2 * P);
  const pts = rates.map((r, i) => `${x(i).toFixed(1)},${y(r).toFixed(1)}`).join(' ');
  const cy = y(city.rate).toFixed(1);
  const svg = `<svg class="spark" viewBox="0 0 ${W} ${H}" role="img" aria-label="Monthly diversion rate, last 24 months">
    <line x1="${P}" x2="${W - P}" y1="${cy}" y2="${cy}" stroke="#999" stroke-dasharray="4 4"/>
    <text x="${W - P}" y="${Number(cy) - 4}" font-size="11" text-anchor="end" fill="#666">citywide ${pct(city.rate)}</text>
    <polyline fill="none" stroke="#1d8a4a" stroke-width="3" points="${pts}"/>
    <text x="${P}" y="${H - 2}" font-size="11" fill="#666">${ms[0].month}</text>
    <text x="${W - P}" y="${H - 2}" font-size="11" text-anchor="end" fill="#666">${ms.at(-1).month}</text></svg>`;
  const wrap = h('div');
  wrap.innerHTML = svg; // static numbers only, no user input
  return wrap;
}
function renderDistrict() {
  const d = DISTRICTS.find((x) => x.id === sel.value) || DISTRICTS[0];
  store.set('rb.cd', d.id);
  const t = trailing(d);
  const r = ranked.find((x) => x.id === d.id);
  const y = yoy(d);
  const gap = gapTons(t, best.rate);
  const seg = (k, c) => h('i', { style: `width:${((t[k] / t.total) * 100).toFixed(2)}%;background:${c}`, title: `${k} ${fmt(t[k])} tons` });
  $('#district-card').replaceChildren(h('div', { class: 'card', 'data-district': d.id },
    h('h2', { text: `${d.borough} CD ${d.cd}: ${d.name}` }),
    h('div', { class: 'kpis' },
      h('div', { class: 'kpi' }, h('b', { text: pct(t.rate) }), h('span', { text: 'of DSNY-collected waste kept out of trash (last 12 mo)' })),
      h('div', { class: 'kpi' }, h('b', { text: `#${r.rank} / 59` }), h('span', { text: `citywide average ${pct(city.rate)}` })),
      h('div', { class: 'kpi' }, h('b', { text: y?.organicsGrowth != null ? `${y.organicsGrowth >= 0 ? '+' : ''}${pct(y.organicsGrowth, 0)}` : 'n/a' }), h('span', { text: 'compost tonnage vs. the 12 months before' })),
      h('div', { class: 'kpi' }, h('b', { text: `${fmt(gap)} t` }), h('span', { text: `per year would leave the trash if this district matched #1 (${best.name}, ${pct(best.rate)})` })),
    ),
    h('div', { class: 'bar', 'aria-hidden': 'true' }, seg('refuse', 'var(--trash)'), seg('mgp', 'var(--mgp)'), seg('paper', 'var(--paper)'), seg('organics', 'var(--compost)')),
    h('div', { class: 'legend' },
      h('span', {}, h('i', { style: 'background:var(--trash)' }), `Trash ${fmt(t.refuse)} t`),
      h('span', {}, h('i', { style: 'background:var(--mgp)' }), `Metal/glass/plastic ${fmt(t.mgp)} t`),
      h('span', {}, h('i', { style: 'background:var(--paper)' }), `Paper ${fmt(t.paper)} t`),
      h('span', {}, h('i', { style: 'background:var(--compost)' }), `Compost ${fmt(t.organics)} t`)),
    spark(d),
    h('p', { class: 'hint', text: `Source: ${META.source}, ${META.first} to ${META.last}. "Diversion" = paper + metal/glass/plastic + organics as a share of all DSNY-collected tons.` }),
  ));
  const table = h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: '#' }), h('th', { text: 'District' }), h('th', { class: 'num', text: 'Diversion' }), h('th', { class: 'num', text: 'Trash tons' }), h('th', { class: 'num', text: 'Compost tons' }))));
  const tb = h('tbody');
  for (const x of ranked) {
    tb.append(h('tr', { class: x.id === d.id ? 'me' : null }, h('td', { text: x.rank }), h('td', { text: `${x.borough} ${x.id.slice(2)}: ${x.name}` }), h('td', { class: 'num', text: pct(x.rate) }), h('td', { class: 'num', text: fmt(x.refuse) }), h('td', { class: 'num', text: fmt(x.organics) })));
  }
  table.append(tb);
  $('#rank-table').replaceChildren(table);
  $('#rank-hint').textContent = `Trailing 12 months ending ${META.last}. Your district is highlighted.`;
}
sel.addEventListener('change', renderDistrict);

/* ---------- bin audit ---------- */
let counts = store.get('rb.counts', {});
const auditBin = $('#audit-bin');
const building = $('#building');
building.value = store.get('rb.building', '');
function auditItems() {
  const f = $('#audit-filter').value.trim();
  if (!f) return ITEMS;
  const ids = new Set(search(f, ITEMS, 30).map((x) => x.item.id));
  return ITEMS.filter((i) => ids.has(i.id));
}
const cellLabel = (it, n) => `${it.name}, counted ${n}. Click to add one, shift-click or right-click to remove one.`;
function renderGrid() {
  const grid = $('#audit-grid');
  grid.replaceChildren();
  for (const it of auditItems()) {
    const n = counts[it.id] || 0;
    grid.append(h('button', {
      class: `cell${n ? ' on' : ''}`, style: `--c:${BINS[it.bin].color}`, 'data-id': it.id,
      'aria-label': cellLabel(it, n),
      onclick: (e) => bump(it.id, e.shiftKey ? -1 : 1),
      oncontextmenu: (e) => { e.preventDefault(); bump(it.id, -1); },
    }, h('span', { text: it.name }), h('span', { class: 'n', text: n || '' })));
  }
}
// Update only the tapped cell so the grid keeps its scroll position while counting.
function bump(id, d) {
  counts[id] = Math.max(0, (counts[id] || 0) + d);
  if (!counts[id]) delete counts[id];
  store.set('rb.counts', counts);
  const n = counts[id] || 0;
  const btn = document.querySelector(`.cell[data-id="${id}"]`);
  if (btn) {
    btn.classList.toggle('on', n > 0);
    btn.querySelector('.n').textContent = n || '';
    btn.setAttribute('aria-label', cellLabel(ITEM_BY_ID[id], n));
  }
  renderScore();
}
const GRADE_COLOR = { A: '#1d8a4a', B: '#5a9e2f', C: '#d4a017', D: '#e07b24', F: '#c0392b' };
function renderScore() {
  const r = scoreAudit(auditBin.value, counts);
  const box = $('#audit-score');
  if (!r.total) { box.replaceChildren(h('p', { class: 'hint', text: 'Tap each item you see in the bin. Shift-click or right-click removes one.' })); renderSign(r); return r; }
  const g = grade(r.rate);
  box.replaceChildren(h('div', { class: 'card score', 'data-rate': r.rate.toFixed(3) },
    h('div', { class: 'grade', style: `background:${GRADE_COLOR[g]}`, text: g }),
    h('div', {},
      h('b', { text: `${pct(r.rate, 0)} in the wrong bin` }), ` (${r.wrong} of ${r.total} items).`,
      r.hazardous ? h('p', { class: 'trap', text: `⚠ ${r.hazardous} item(s) must never go curbside (batteries / e-waste / hazardous). Fire risk.` }) : null,
      h('p', {}, 'Top fixes: ', r.top.map((m) => `${m.name} → ${BINS[m.belongs].short}`).join(' · ') || 'none, nice work'),
    )));
  renderSign(r);
  return r;
}
function renderSign(r) {
  const sign = $('#sign');
  const name = building.value.trim();
  // Lead with this building's own mistakes, then fill to 3 with the city's most-missed items.
  const items = r.top.map((m) => ({ name: m.name, belongs: m.belongs }));
  for (const i of ITEMS.filter((x) => x.trap && x.bin !== r.bin)) {
    if (items.length >= 3) break;
    if (!items.some((m) => m.name === i.name)) items.push({ name: i.name, belongs: i.bin });
  }
  sign.replaceChildren(
    h('h2', { text: name ? `${name}: our top 3 bin mistakes` : 'Our top 3 bin mistakes' }),
    h('small', { text: `From a bin check on ${new Date().toLocaleDateString('en-US')}. NYC rules: DSNY. Composting is mandatory citywide.` }),
    ...items.map((m) => h('div', { class: 's-item', style: `--c:${BINS[m.belongs].color}` }, h('span', { text: m.name }), h('b', { text: `→ ${BINS[m.belongs].name}` }))),
    h('small', { text: 'Look anything up: Right Bin NYC' }),
  );
}
function renderHistory() {
  const hist = store.get('rb.audits', []);
  const box = $('#audit-history');
  box.replaceChildren();
  if (!hist.length) return;
  const rows = hist.slice(-8).reverse().map((a) => h('tr', {}, h('td', { text: a.date }), h('td', { text: a.building || '-' }), h('td', { text: BINS[a.result.bin].short }), h('td', { class: 'num', text: a.result.total }), h('td', { class: 'num', text: pct(a.result.rate, 0) })));
  const cmp = hist.length >= 2 ? compareAudits(hist[0].result, hist.at(-1).result) : null;
  box.append(h('div', { class: 'card' },
    h('h3', { text: 'Saved audits (this browser)' }),
    cmp ? h('p', { 'data-cmp': cmp.delta.toFixed(3) }, cmp.improved ? `Down ${pct(-cmp.delta, 0)} points since your first audit (${pct(cmp.relative, 0)} fewer mistakes).` : `Up ${pct(cmp.delta, 0)} points since your first audit: time for a new sign.`) : null,
    h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Date' }), h('th', { text: 'Building' }), h('th', { text: 'Bin' }), h('th', { class: 'num', text: 'Items' }), h('th', { class: 'num', text: 'Wrong' }))), h('tbody', {}, rows)),
  ));
}
auditBin.addEventListener('change', renderScore);
building.addEventListener('input', () => { store.set('rb.building', building.value); renderSign(scoreAudit(auditBin.value, counts)); });
$('#audit-filter').addEventListener('input', renderGrid);
$('#audit-reset').addEventListener('click', () => { counts = {}; store.set('rb.counts', counts); renderGrid(); renderScore(); });
$('#audit-save').addEventListener('click', () => {
  const r = scoreAudit(auditBin.value, counts);
  if (!r.total) { $('#audit-score').prepend(h('p', { class: 'fb no', text: 'Count at least one item first.' })); return; }
  const hist = store.get('rb.audits', []);
  hist.push({ date: new Date().toISOString().slice(0, 10), building: building.value.trim(), result: r });
  store.set('rb.audits', hist);
  renderHistory();
});
$('#audit-print').addEventListener('click', () => window.print());
$('#audit-csv').addEventListener('click', () => {
  const blob = new Blob([toCSV(store.get('rb.audits', []))], { type: 'text/csv' });
  const a = h('a', { href: URL.createObjectURL(blob), download: 'right-bin-audits.csv' });
  document.body.append(a); a.click(); a.remove();
});

/* ---------- sort sprint ---------- */
let round, answers;
function startQuiz(seed) {
  round = makeRound(seed);
  answers = [];
  renderQuiz();
}
function renderQuiz() {
  const box = $('#quiz');
  const i = answers.length;
  if (i >= round.length) {
    const s = scoreRound(round, answers);
    const best = Math.max(store.get('rb.best', 0), s.right);
    store.set('rb.best', best);
    box.replaceChildren(h('div', { class: 'card', 'data-quiz-done': s.right },
      h('h2', { text: `${s.right} / ${s.total}` }),
      h('p', { text: `Personal best: ${best}/10.` }),
      s.misses.length ? h('ul', {}, s.misses.map((m) => h('li', { text: `${ITEM_BY_ID[m.id].name}: ${BINS[m.correct].name}. ${ITEM_BY_ID[m.id].note}` }))) : h('p', { text: 'Perfect sort. You are the building super now.' }),
      h('button', { class: 'primary', onclick: () => startQuiz(), text: 'Play again' })));
    return;
  }
  const it = ITEM_BY_ID[round[i]];
  box.replaceChildren(
    h('p', { class: 'hint', text: `Item ${i + 1} of ${round.length}` }),
    h('div', { class: 'quiz-q', 'data-qid': it.id, text: it.name }),
    h('div', { class: 'quiz-opts' }, Object.values(BINS).map((b) => h('button', {
      style: `--c:${b.color}`, 'data-bin': b.id,
      onclick: () => {
        answers.push(b.id);
        const ok = b.id === it.bin;
        box.querySelectorAll('.quiz-opts button').forEach((x) => (x.disabled = true));
        box.append(h('div', { class: `fb ${ok ? 'ok' : 'no'}`, role: 'status' }, ok ? 'Right. ' : `Not quite: ${BINS[it.bin].name}. `, it.note),
          h('button', { class: 'primary', id: 'quiz-next', onclick: renderQuiz, text: i + 1 < round.length ? 'Next' : 'See score' }));
        $('#quiz-next').focus();
      },
      text: b.name,
    }))),
  );
}

/* ---------- boot ---------- */
renderDistrict();
renderGrid();
renderScore();
renderHistory();
startQuiz(Number(new URLSearchParams(location.search).get('seed')) || undefined);
const initial = location.hash.slice(1);
if (['sort', 'district', 'audit', 'quiz'].includes(initial)) showTab(`tab-${initial}`);
const pre = new URLSearchParams(location.search).get('q');
if (pre) { q.value = pre; renderResults(pre); }
window.__rightbin = { ready: true };
