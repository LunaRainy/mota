import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: process.env.BROWSER || 'msedge', headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 800 },
    offline: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(3500);
  let errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  const click = async (name) => page.getByRole('button', { name, exact: true }).first().click();
  const shot = async (name) => page.screenshot({ path: 'assets/' + name + '.png' });
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.waitForTimeout(320);
  await page.waitForFunction(() => document.body.classList.contains('stone'));
  assert.ok(
    await page.locator('article').evaluate(async (a) => {
      const bg = getComputedStyle(a).backgroundImage;
      if (!bg.startsWith('url("data:image/')) return false;
      const image = new Image();
      image.src = bg.slice(5, -2);
      await image.decode();
      return image.naturalWidth >= 900;
    }),
  );
  await shot('title');
  await click('新的旅程');
  await click('经典');
  await click('进入干船坞');
  await page.mouse.move(0, 0);
  await page.waitForTimeout(320);
  await shot('game');
  await page.setViewportSize({ width: 845, height: 601 });
  await shot('courtyard');
  assert.equal(await page.evaluate(() => stone && board.width === 520), true);
  assert.equal(await page.locator('#right nav button').count(), 6);
  await click('读档');
  await click('×');
  const spriteBefore = await page.locator('#left img').first().getAttribute('src');
  await click('设置');
  assert.equal(await page.evaluate(() => skinText('寄居蟹 −40 HP  +5 金')), '红史莱姆 −40 HP  +5 金');
  await click('夜港');
  assert.equal(await page.evaluate(() => skinText('寄居蟹')), '寄居蟹');
  assert.notEqual(await page.locator('img.hero').getAttribute('src'), spriteBefore);
  await click('完成');
  await page.reload();
  await click('继续旅程');
  assert.equal(await page.evaluate(() => classic), false);
  await click('设置');
  await click('经典地牢');
  assert.notEqual(await page.locator('img.hero').getAttribute('src'), spriteBefore);
  await click('晴空石塔');
  await click('完成');
  assert.equal(await page.locator('#left img').first().getAttribute('src'), spriteBefore);
  const key = (k) => page.keyboard.press(k);
  await key('d');
  await key('q');
  await key('d');
  await key('l');
  assert.equal(await page.evaluate(() => s.pos), 21);
  await click('图鉴');
  assert.match(await page.locator('#modal').innerText(), /红史莱姆/);
  await shot('book');
  await click('×');
  await click('存档');
  await click('保存');
  await click('×');
  for (const name of ['背包', '日志', '说明', '传送', '楼层详情', '切换姿态']) {
    if (['日志', '说明'].includes(name)) await click('设置');
    await click(name);
    if (name === '传送') assert.equal(await page.locator('.destination [aria-label="红晶"]').count(), 1);
    await click('×');
  }
  await key('a');
  await key('a');
  await click('强攻 −39');
  await click('确认');
  assert.equal(await page.evaluate(() => s.hp), 961);
  await click('设置');
  await click('撤销');
  assert.equal(await page.evaluate(() => s.hp), 1000);
  await key('z');
  assert.equal(await page.evaluate(() => s.stance), 0);
  const board = await page.locator('#board').boundingBox();
  async function tap(x, y) {
    await page.mouse.click(
      board.x + (board.width * (x + 0.5)) / 13,
      board.y + (board.height * (y + 0.5)) / 13,
    );
  }
  await tap(10, 9);
  await page.waitForFunction(() => s.y === 1);
  await page.waitForFunction(() => s.pos === 114);
  assert.equal(await page.evaluate(() => s.pos), 114);
  await page.waitForSelector('dialog[open]');
  assert.equal(await page.evaluate(() => s.y), 1);
  await click('确认');
  assert.equal(await page.evaluate(() => s.y), 0);
  await key('z');
  assert.equal(await page.evaluate(() => s.y), 1);
  await key('l');
  await page.waitForTimeout(300);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForSelector('#right [aria-label="撤销"]');
  await page.mouse.move(0, 0);
  await page.waitForFunction(() => !document.getElementById('toast').textContent);
  await shot('phone');
  await page.reload();
  await click('继续旅程');
  assert.equal(await page.evaluate(() => s.pos), 21);
  await page.touchscreen.tap(
    ...(await page.locator('#board').evaluate((el) => {
      const b = el.getBoundingClientRect();
      return [b.left + (b.width * 11.5) / 13, b.top + (b.height * 8.5) / 13];
    })),
  );
  await page.waitForFunction(() => s.y === 1);
  await click('存档');
  const waiting = page.waitForEvent('download');
  await click('导出当前');
  const saveFile = await (await waiting).path();
  await click('×');
  await click('撤销');
  await click('存档');
  await page.locator('#upload').setInputFiles(saveFile);
  await page.waitForFunction(() => s.pos === 115 && s.y === 1 && !modal.open);
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto(pathToFileURL('dist/editor.html').href);
  await click('合法性检查');
  assert.match(await page.locator('#results').innerText(), /通过/);
  await click('红晶');
  await page.locator('#map').click({ position: { x: 120, y: 120 } });
  await click('撤销');
  await click('重做');
  await click('撤销');
  await click('复制区域');
  for (let x of [120, 180]) await page.locator('#map').click({ position: { x, y: 120 } });
  await page.locator('#map').click({ position: { x: 300, y: 180 } });
  await click('撤销');
  await page.locator('#category').selectOption('foes');
  await page
    .locator('#raw')
    .fill((await page.locator('#raw').inputValue()).replace('水滴灵', '试验水滴灵'));
  await click('应用修改');
  await click('撤销');
  await click('单层测试');
  await click('退出测试');
  await click('自动通关');
  await click('至末尾');
  assert.match(await page.locator('#results').innerText(), /终态一致/);
  await click('退出测试');
  await click('七策略对比');
  await shot('editor');
  assert.deepEqual(errors, []);
  console.log('Offline browser OK');
} finally {
  await browser.close();
}
