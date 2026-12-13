// Offline visual coverage for all tiles, game layouts and chapter transitions.
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const browser = await chromium.launch({ channel: process.env.BROWSER || 'msedge', headless: true });
try {
  const page = await browser.newPage({ offline: true, viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.waitForFunction(() => document.body.classList.contains('stone'));
  const inspect = async (selector) => {
    const problems = await page.locator(selector).evaluateAll((els) =>
      els.flatMap((el) => {
        const b = el.getBoundingClientRect();
        return b.left < -0.1 ||
          b.right > innerWidth + 0.1 ||
          b.top < -0.1 ||
          b.bottom > innerHeight + 0.1 ||
          el.scrollWidth > el.clientWidth + 2 ||
          el.scrollHeight > el.clientHeight + 2
          ? [
              [
                el.id || el.className || el.tagName,
                b.width,
                b.height,
                el.scrollWidth,
                el.scrollHeight,
                innerWidth,
                innerHeight,
              ],
            ]
          : [];
      }),
    );
    assert.deepEqual(problems, []);
  };
  const sizes = [
    [390, 844],
    [320, 568],
    [844, 390],
    [1024, 768],
    [1366, 768],
    [1440, 900],
    [1920, 1080],
    [768, 1024],
    [375, 667],
    [620, 450],
    [845, 601],
  ];
  for (const size of sizes) {
    await page.setViewportSize({ width: size[0], height: size[1] });
    await inspect('article, #menu, #menu button');
  }
  await page.getByText('新的旅程', { exact: true }).click();
  await page.getByRole('button', { name: '经典', exact: true }).click();
  await page.getByText('进入干船坞', { exact: true }).click();
  for (const size of sizes) {
    await page.setViewportSize({ width: size[0], height: size[1] });
    await inspect('main,#board,.indicator,#left,#right,#right nav,#right button,.keyring,.rank');
  }
  const report = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 32;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const missing = [];
    for (const [k, [x, y]] of Object.entries(mosaic)) {
      const layers = [fieldSheet];
      for (const layer of layers) {
        ctx.clearRect(0, 0, 32, 32);
        ctx.drawImage(layer, x, y, 40, 40, 0, 0, 32, 32);
        if (!ctx.getImageData(0, 0, 32, 32).data.some((v, i) => i % 4 === 3 && v > 0)) missing.push(k);
      }
    }
    canvas.width = canvas.height = 832;
    for (let f = 0; f < db.maps.length; f++) {
      for (const t of [0, 450]) paint(canvas, G, G.start(1, f), t);
    }
    return { missing, tiles: Object.keys(mosaic).length, floors: db.maps.length };
  });
  assert.deepEqual(report.missing, []);
  const trace = JSON.parse(fs.readFileSync('replays/1-2.json')).trace;
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.evaluate((commands) => {
    const state = G.start(1);
    for (const cmd of commands) {
      G.act(state, cmd);
      if (state.f === 39) break;
    }
    if (state.f !== 39) throw Error('F40 not found');
    resume(state);
  }, trace);
  for (const size of sizes) {
    await page.setViewportSize({ width: size[0], height: size[1] });
    await inspect('main,#board,.indicator,#left,#right,#right nav,#right button,.keyring,.rank');
  }
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.mouse.move(1, 1);
  await page.waitForTimeout(200);
  await page.screenshot({ path: 'assets/chapter4.png' });
  assert.deepEqual(errors, []);
  console.log('Layout checks:', sizes.length, 'Sprites:', report.tiles, 'Floors:', report.floors);
} finally {
  await browser.close();
}
