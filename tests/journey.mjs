import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: process.env.BROWSER || 'msedge', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 800 }, offline: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(pathToFileURL('dist/index.html').href);
  const rec = JSON.parse(fs.readFileSync('replays/2-3.json'));
  await page.getByText('新的旅程', { exact: true }).click();
  await page.getByRole('button', { name: '挑战', exact: true }).click();
  await page.getByText('进入干船坞', { exact: true }).click();
  for (let n = 0; n < rec.trace.length; n += 200) {
    await page.evaluate(
      (cmds) => {
        const trigger = (i, opt) => {
          const fn = 'doIt(' + i + (opt == null ? '' : ',' + (opt === 'pass' ? "'pass'" : opt)) + ')';
          const b = [...modal.querySelectorAll('button')].find((el) => el.getAttribute('onclick') === fn);
          if (!b) throw Error('Missing ' + fn + ' at ' + s.f + ' ' + modal.innerText);
          b.click();
        };
        for (const [i, opt] of cmds) {
          if (i === -1) stanceMenu();
          else if (i === -2) travel();
          else interact(i);
          if (modal.open) trigger(i, opt);
          if (modal.open && !s.ending) closeBox();
        }
      },
      rec.trace.slice(n, n + 200),
    );
  }
  const state = await page.evaluate(() => ({ ...s, secs: 0 }));
  assert.deepEqual(state, rec.s);
  assert.deepEqual(errors, []);
  await page.screenshot({ path: 'assets/ending.png' });
  console.log('UI actions and final state verified', rec.trace.length);
} finally {
  await browser.close();
}
