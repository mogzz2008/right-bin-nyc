// Records the demo video: real headless-Chrome screen capture of each scene, timed to the narration.
// Requires ffmpeg + google-chrome. Output: video/right-bin-nyc-demo.mp4
import puppeteer from 'puppeteer-core';
import { execFileSync } from 'node:child_process';
import { serve } from './serve.mjs';

const dir = new URL('../video/', import.meta.url).pathname;
const dur = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', dir + f]).toString());
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PORT = 8749;
const srv = await serve(PORT);
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 720 });
const base = `http://localhost:${PORT}/`;
await page.goto(base, { waitUntil: 'networkidle0' });
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('rb.cd', '"QN04"'); });
const typeSlow = async (sel, text) => { await page.click(sel, { clickCount: 3 }); await page.keyboard.press('Backspace'); await page.type(sel, text, { delay: 70 }); };
const scroll = (y) => page.evaluate((v) => window.scrollTo({ top: v, behavior: 'smooth' }), y);
const tapN = async (id, n) => { for (let i = 0; i < n; i++) { await page.click(`.cell[data-id="${id}"]`); await sleep(160); } };

const scenes = {
  async s1() { await page.click('#tab-district'); await scroll(0); await sleep(6000); await scroll(330); await sleep(7000); await scroll(760); },
  async s2() { await page.click('#tab-sort'); await scroll(0); await sleep(400); await typeSlow('#q', 'juice box'); await sleep(4200); await typeSlow('#q', 'pizza box'); await sleep(4800); await typeSlow('#q', 'vape battery'); await sleep(3500); await typeSlow('#q', 'styrofom'); },
  async s3() { await page.click('#tab-district'); await scroll(0); await sleep(5000); await page.select('#cd', 'QN11'); await sleep(3000); await page.select('#cd', 'QN04'); await sleep(2500); await scroll(700); },
  async s4() { await page.click('#tab-audit'); await scroll(0); await page.click('#audit-reset'); await typeSlow('#building', '41-20 Judge St'); await scroll(150); await tapN('chip-bag', 10); await tapN('foam', 1); await tapN('alu-can', 2); await tapN('food-scraps', 6); await tapN('li-ion', 1); await scroll(420); await sleep(2500); await page.click('#audit-save'); },
  async s5() { await page.click('#audit-reset'); await scroll(150); await tapN('chip-bag', 9); await tapN('food-scraps', 1); await scroll(420); await page.click('#audit-save'); await sleep(1200); await scroll(700); await sleep(4500); await page.emulateMediaType('print'); await page.evaluate(() => window.scrollTo(0, 0)); await sleep(4500); await page.emulateMediaType('screen'); },
  async s6() {
    await page.goto(base + '?seed=11#quiz', { waitUntil: 'networkidle0' });
    for (let i = 0; i < 3; i++) {
      await sleep(1300);
      const bin = await page.$eval('.quiz-q', (e) => e.dataset.qid);
      const correct = await page.evaluate(async (qid) => (await import('/src/items.js')).ITEM_BY_ID[qid].bin, bin);
      await page.click(`.quiz-opts button[data-bin="${correct}"]`); await sleep(1700); await page.click('#quiz-next');
    }
    await page.click('#tab-sort'); await typeSlow('#q', 'christmas tree');
  },
};

const parts = [];
for (const id of Object.keys(scenes)) {
  const audio = `${id}.mp3`;
  const len = dur(audio) + 1.2;
  const rec = await page.screencast({ path: `${dir}${id}.webm` });
  const t0 = Date.now();
  await scenes[id]();
  const left = len * 1000 - (Date.now() - t0);
  if (left > 0) await sleep(left);
  await rec.stop();
  // trim/pad video to narration length, add audio
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', `${dir}${id}.webm`, '-i', `${dir}${audio}`, '-filter_complex', `[0:v]fps=30,scale=1280:720,tpad=stop_mode=clone:stop_duration=5,trim=duration=${len.toFixed(2)}[v];[1:a]apad,atrim=duration=${len.toFixed(2)}[a]`, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-ar', '44100', `${dir}${id}.mp4`]);
  parts.push(`${id}.mp4`);
  console.log(id, len.toFixed(1), 's');
}
await browser.close();
srv.close();

// Final assembly is done by tools/assemble-video.sh (uniform normalize + concat filter).
execFileSync('bash', [new URL('./assemble-video.sh', import.meta.url).pathname], { stdio: 'inherit' });
process.exit(0);
// Legacy assembly below is kept for reference only (unreachable).
// Title and end cards
const card = (name, lines, secs) => {
  const draw = lines.map((l) => `drawtext=text='${l.t.replace(/'/g, "\u2019").replace(/:/g, '\\:')}':fontcolor=${l.c || 'white'}:fontsize=${l.s}:x=(w-text_w)/2:y=${l.y}`).join(',');
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', `color=c=0x0e1726:s=1280x720:d=${secs}:r=30`, '-f', 'lavfi', '-i', `anullsrc=r=44100:cl=stereo`, '-t', String(secs), '-vf', draw, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-ar', '44100', `${dir}${name}.mp4`]);
};
card('title', [{ t: 'Right Bin NYC', s: 72, y: 250 }, { t: 'Sort it right. Measure it. Fix your building.', s: 34, y: 350, c: '0xb8c4d6' }, { t: 'Arbiter Hacks V1 - Theme Track: Rethinking Waste', s: 26, y: 430, c: '0xffb703' }], 4);
card('end', [{ t: 'Right Bin NYC', s: 64, y: 230 }, { t: 'Rules: NYC DSNY  |  Data: DSNY Monthly Tonnage (NYC Open Data)', s: 26, y: 330, c: '0xb8c4d6' }, { t: '56 unit tests  |  34 browser checks  |  MIT licensed', s: 26, y: 380, c: '0xb8c4d6' }, { t: 'Measure it: misplaced-item rate per building, before vs. after', s: 26, y: 450, c: '0xffb703' }], 5);
const list = ['title.mp4', ...parts, 'end.mp4'].map((p) => `file '${dir}${p}'`).join('\n');
execFileSync('bash', ['-c', `printf "%s\n" "${list.replace(/"/g, '\\"')}" > ${dir}list.txt`]);
execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', `${dir}list.txt`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart', `${dir}right-bin-nyc-demo.mp4`]);
console.log('total', dur('right-bin-nyc-demo.mp4').toFixed(1), 's');
