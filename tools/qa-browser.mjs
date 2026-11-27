// Headless Chrome end-to-end checks. Run: npm run qa:browser
import puppeteer from 'puppeteer-core';
import { serve } from './serve.mjs';
import { ITEM_BY_ID } from '../src/items.js';

const PORT = Number(process.env.QA_PORT) || 8747;
const URL0 = `http://localhost:${PORT}/`;
const shots = new URL('../docs/screenshots/', import.meta.url).pathname;
const results = [];
const check = (name, ok, info = '') => { results.push({ name, ok: !!ok, info }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? '  (' + info + ')' : ''}`); };

const srv = await serve(PORT);
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await page.setViewport({ width: 1280, height: 860 });
await page.goto(URL0, { waitUntil: 'networkidle0' });
await page.waitForFunction(() => window.__rightbin?.ready);
check('app boots', true);

// Sort it
const typeQ = async (q) => { await page.click('#q', { clickCount: 3 }); await page.keyboard.press('Backspace'); await page.type('#q', q); };
await typeQ('juice box');
let first = await page.$eval('#results .result', (e) => [e.dataset.item, e.dataset.bin]);
check('search "juice box" → cartons go in MGP', first[0] === 'juice-box' && first[1] === 'mgp', first.join(' '));
check('trap warning shown for juice box', await page.$eval('#results .result', (e) => /Easy to get wrong/.test(e.textContent)));
await typeQ('vape battery');
first = await page.$eval('#results .result', (e) => e.dataset.bin);
check('search "vape battery" → special drop-off', first === 'special');
await typeQ('styrofom');
first = await page.$eval('#results .result', (e) => e.dataset.item);
check('typo "styrofom" → foam', first === 'foam');
await typeQ('pizza box');
const pz = await page.$$eval('#results .result', (els) => els.map((e) => e.dataset.item));
check('pizza box shows lightly-soiled and greasy variants', pz.includes('pizza-light') && pz.includes('pizza-greasy'), pz.join(','));
await page.screenshot({ path: shots + '01-sort.png' });
await typeQ('zzqxv');
check('no-match shows guidance', await page.$eval('#results', (e) => /rule of thumb/.test(e.textContent)));
const srcOk = await page.evaluate(() => [...document.querySelectorAll('#traps button')].length);
check('most-missed chips render', srcOk >= 10, String(srcOk));
await page.click('#traps button');
check('chip click fills search', await page.$eval('#results .result', () => true).catch(() => false));
const links = await page.$$eval('#results a', (as) => as.map((a) => a.href));
check('result links to an official DSNY page', links.every((h) => h.startsWith('https://www.nyc.gov/site/dsny/')), links[0]);

// District
await page.click('#tab-district');
check('district tab shows panel', await page.$eval('#panel-district', (e) => !e.hidden));
check('default district is QN04 Elmhurst/Corona', await page.$eval('#district-card .card', (e) => e.dataset.district === 'QN04' && /Elmhurst/.test(e.textContent)));
const rows = await page.$$eval('#rank-table tbody tr', (r) => r.length);
check('ranking table has 59 districts', rows === 59, String(rows));
check('selected district highlighted', (await page.$$eval('#rank-table tr.me', (r) => r.length)) === 1);
check('sparkline rendered', !!(await page.$('#district-card svg polyline')));
await page.screenshot({ path: shots + '02-district.png', fullPage: false });
await page.select('#cd', 'BK06');
check('changing district updates card', await page.$eval('#district-card .card', (e) => e.dataset.district === 'BK06'));
await page.reload({ waitUntil: 'networkidle0' });
await page.click('#tab-district');
check('district choice persists across reload', await page.$eval('#cd', (e) => e.value === 'BK06'));

// Audit
await page.evaluate(() => localStorage.removeItem('rb.audits'));
await page.click('#tab-audit');
await page.click('#audit-reset');
await page.type('#building', '<img src=x onerror=alert(1)> 41-20 Judge St');
const tap = async (id, n) => { for (let i = 0; i < n; i++) await page.click(`.cell[data-id="${id}"]`); };
await tap('food-scraps', 6); await tap('alu-can', 2); await tap('chip-bag', 10); await tap('li-ion', 1); await tap('foam', 1);
let rate = await page.$eval('#audit-score .score', (e) => Number(e.dataset.rate));
const counted = await page.$eval('.cell[data-id="food-scraps"] .n', (e) => e.textContent);
check('cell shows its live count', counted === '6', counted);
check('trash audit misplaced rate = 45%', Math.abs(rate - 0.45) < 1e-6, String(rate));
check('hazard warning shown', await page.$eval('#audit-score', (e) => /must never go curbside/.test(e.textContent)));
await page.click('.cell[data-id="chip-bag"]', { button: 'right' });
rate = await page.$eval('#audit-score .score', (e) => Number(e.dataset.rate));
check('right-click removes one (9/19)', Math.abs(rate - 9 / 19) < 1e-3, rate.toFixed(3));
await page.click('#audit-save');
await page.click('#audit-reset');
await tap('chip-bag', 9); await tap('food-scraps', 1);
rate = await page.$eval('#audit-score .score', (e) => Number(e.dataset.rate));
check('second audit = 1 of 10 misplaced', Math.abs(rate - 0.1) < 1e-3, String(rate) + ' ' + await page.evaluate(() => localStorage.getItem('rb.counts')));
await page.click('#audit-save');
const cmp = await page.$eval('[data-cmp]', (e) => Number(e.dataset.cmp)).catch(() => null);
check('before/after comparison shows improvement', cmp !== null && cmp < 0, String(cmp));
check('building name rendered as text (no HTML injection)', await page.evaluate(() => !document.querySelector('#sign img') && document.querySelector('#sign h2').textContent.includes('<img')));
await page.type('#audit-filter', 'battery');
const filtered = await page.$$eval('.cell', (c) => c.map((x) => x.dataset.id));
check('audit filter narrows grid', filtered.length > 0 && filtered.length < 10 && filtered.includes('li-ion'), filtered.join(','));
await page.click('#audit-filter', { clickCount: 3 }); await page.keyboard.press('Backspace');
await page.screenshot({ path: shots + '03-audit.png' });
await page.click('#building', { clickCount: 3 }); await page.keyboard.press('Backspace'); await page.type('#building', '41-20 Judge St');
await page.emulateMediaType('print');
const signVisible = await page.$eval('#sign', (e) => getComputedStyle(e).display !== 'none' && e.querySelectorAll('.s-item').length === 3);
const gridHidden = await page.$eval('#audit-grid', (e) => getComputedStyle(e).display === 'none');
check('print view shows only the 3-item sign', signVisible && gridHidden);
await page.screenshot({ path: shots + '04-sign-print.png' });
await page.emulateMediaType('screen');
const csv = await page.evaluate(async () => {
  let captured = null;
  const orig = URL.createObjectURL;
  URL.createObjectURL = (b) => { captured = b; return orig.call(URL, b); };
  document.querySelector('#audit-csv').click();
  URL.createObjectURL = orig;
  return captured ? await captured.text() : null;
});
check('CSV export has header + 2 audits', csv && csv.trim().split('\n').length === 3, csv?.split('\n')[1]);

// Quiz (deterministic seed)
await page.goto(URL0 + '?seed=7#quiz', { waitUntil: 'networkidle0' });
check('hash routes to Sort Sprint', await page.$eval('#panel-quiz', (e) => !e.hidden));
for (let i = 0; i < 10; i++) {
  const qid = await page.$eval('.quiz-q', (e) => e.dataset.qid);
  const bin = i < 8 ? ITEM_BY_ID[qid].bin : (ITEM_BY_ID[qid].bin === 'trash' ? 'mgp' : 'trash');
  await page.click(`.quiz-opts button[data-bin="${bin}"]`);
  if (i === 0) await page.screenshot({ path: shots + '05-quiz.png' });
  await page.click('#quiz-next');
}
const done = await page.$eval('[data-quiz-done]', (e) => Number(e.dataset.quizDone));
check('quiz scores 8/10 with 2 deliberate misses', done === 8, String(done));
check('misses are explained', (await page.$$eval('[data-quiz-done] li', (l) => l.length)) === 2);

// Keyboard tabs + mobile
await page.focus('#tab-sort'); await page.keyboard.press('ArrowRight');
check('arrow keys move between tabs', await page.$eval('#tab-district', (e) => e.getAttribute('aria-selected') === 'true'));
await page.setViewport({ width: 390, height: 844, isMobile: true });
await page.goto(URL0 + '?q=milk%20carton', { waitUntil: 'networkidle0' });
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
check('mobile: no horizontal overflow', overflow <= 1, String(overflow));
check('?q= deep link works', await page.$eval('#results .result', (e) => e.dataset.item === 'milk-carton'));
await page.screenshot({ path: shots + '06-mobile.png' });

check('zero console errors', errors.length === 0, errors.join(' | '));
await browser.close();
srv.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} browser checks passed`);
process.exit(failed.length ? 1 : 0);
