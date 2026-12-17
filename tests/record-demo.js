// Records the browser version against the simulated K2 (demo/mock-k2.js): screenshots + a webm.
//   python -m http.server 8765            (repo root)
//   npm i --no-save playwright && node tests/record-demo.js out
// Uses the installed Chrome (channel 'chrome'). docs/media/ was made from its output with ffmpeg.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const W = 412, H = 892;
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, colorScheme: 'dark',
    recordVideo: { dir: out, size: { width: W, height: H } } });
  await ctx.addInitScript({ path: path.join(__dirname, '..', 'demo', 'mock-k2.js') });
  await ctx.addInitScript(() => { try { if (!localStorage.getItem('rec')) { localStorage.clear(); localStorage.setItem('rec', '1'); } } catch (e) {} });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  const wait = ms => page.waitForTimeout(ms);
  const shot = n => page.screenshot({ path: path.join(out, n + '.png') });
  await page.goto('http://localhost:8765/k2.html'); await wait(1500);
  await shot('web-disconnected');
  await page.click('#namePill'); await wait(3500);
  await shot('web-connected');
  // drag the temperature arc to 94 °C (same geometry as tests/page_test.js)
  const at = await page.evaluate(() => { const r = document.getElementById('arcsvg').getBoundingClientRect(), sc = Math.min(r.width / 300, r.height / 500),
    ox = r.right - 300 * sc, oy = r.top + (r.height - 500 * sc) / 2;
    return [88, 91, 94].map(c => { const a = (124 + (c - 38) / (96 - 38) * 112) * Math.PI / 180; return [ox + (330 + 285 * Math.cos(a)) * sc, oy + (250 + 285 * Math.sin(a)) * sc]; }); });
  await page.mouse.move(...at[0]); await page.mouse.down();
  for (const p of at) { await page.mouse.move(...p, { steps: 12 }); await wait(150); }
  await page.mouse.up(); await wait(1800);
  await shot('web-temp-saved');
  await page.click('#pbtn'); await wait(1200); await shot('web-presets');
  await page.keyboard.press('Escape'); await page.click('#pbtn').catch(() => {}); await wait(400);
  if (await page.isVisible('#pmenu')) await page.click('#pbtn');
  await page.click('[data-mode="both"]'); await wait(6000);
  await shot('web-heating'); await wait(13000);
  await shot('web-brewing'); await wait(5000);
  await page.click('#stop'); await wait(2500);
  await shot('web-stopped');
  await page.click('#gear'); await wait(1200); await shot('web-settings'); await wait(800);
  await page.click('#sclose'); await wait(1000);
  const v = page.video(); await ctx.close(); await browser.close();
  fs.renameSync(await v.path(), path.join(out, 'web-demo.webm'));
})();
