// Run after npm run build with Playwright available. Uses an isolated browser context.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL, args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('http://127.0.0.1:5252/**', route => {
    const path = new URL(route.request().url()).pathname;
    const file = 'dist' + (path === '/' ? '/index.html' : path);
    return existsSync(file) ? route.fulfill({ path: file }) : route.fulfill({ status: 404 });
  });
  await page.goto('http://127.0.0.1:5252/');
  await page.waitForFunction(() => window.__game?.scene.isActive('TitleScene'));
  for (const level of ['w2_2', 'w2_3', 'w2_3', 'w2_2']) {
    await page.evaluate(level => {
      const game = window.__game;
      const scene = game.scene.isActive('GameScene') ? 'GameScene' : 'TitleScene';
      game.scene.keys[scene].scene.start('GameScene', { level });
    }, level);
    await page.waitForFunction(level => {
      const game = window.__game;
      return game.scene.isActive('GameScene') && game.scene.keys.GameScene.def.key === level;
    }, level);
    await page.waitForTimeout(450);
    const result = await page.evaluate(() => {
      const { layer } = window.__game.scene.keys.GameScene;
      const tileset = layer.tileset[0];
      return { columns: tileset.columns, banks: [24, 36].map(x =>
        !!tileset.getTileTextureCoordinates(layer.getTileAt(x, 12).index)) };
    });
    console.log(level, result);
    assert.deepEqual(result, { columns: 16, banks: [true, true] });
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
