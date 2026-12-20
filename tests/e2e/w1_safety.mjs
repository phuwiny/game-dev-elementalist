// Run with a local preview and Playwright installed: node tests/e2e/w1_safety.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL, args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const state = () => page.evaluate(() => {
    const g = window.__game.scene.getScene('GameScene');
    return {
      x: g.player.x, hp: g.vitals.hp, lives: g.vitals.lives, checkpoint: g.respawnPoint.x,
      closed: g.arenaGate?.isClosed, active: g.boss?.isActive, bossHp: g.boss?.hp,
      intruders: g.enemies.getChildren().filter(e => e.isAlive && e.body.right > g.arenaGate?.bounds.left).length,
    };
  });
  async function die() {
    await page.evaluate(() => window.__game.scene.getScene('GameScene').killPlayer());
    await page.waitForFunction(() => !window.__game.scene.getScene('GameScene').player.isDead);
  }
  async function enterArena() {
    await page.keyboard.down('d');
    await page.waitForFunction(() => window.__game.scene.getScene('GameScene').boss.isActive);
    await page.keyboard.up('d');
    const fight = await state();
    assert.ok(fight.closed && fight.active);
    assert.equal(fight.intruders, 0);
    assert.equal(fight.bossHp, 12);
  }

  for (const [level, cols] of [['w1_1', [3, 64, 108]], ['w1_2', [3, 72, 124]], ['w1_3', [3, 64, 166]]]) {
    for (const col of cols) {
      await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4173/');
      await page.waitForFunction(() => window.__game?.scene.isActive('TitleScene'));
      await page.evaluate(level => {
        window.__game.scene.getScene('TitleScene').scene.start('GameScene', { level });
      }, level);
      await page.waitForFunction(() => window.__game.scene.isActive('GameScene'));
      const x = col * 16 + 8;
      if (col !== 3) {
        await page.evaluate(x => window.__game.scene.getScene('GameScene').player.respawn(x, 320), x);
        await page.waitForFunction(x => window.__game.scene.getScene('GameScene').respawnPoint.x === x, x);
      }
      const before = await state();
      assert.equal(before.checkpoint, x);
      await die();
      await page.waitForTimeout(10000);
      const after = await state();
      assert.equal(after.hp, 5, level + ' col ' + col);
      assert.equal(after.lives, before.lives - 1);
      assert.equal(after.x, x);
      console.log(level, col, 'safe');

      if (level === 'w1_3' && col === 166) {
        // Before the fix both ground enemies could cross the open door by 20 s.
        for (let i = 0; i < 40; i++) {
          await page.waitForTimeout(500);
          const idle = await state();
          assert.equal(idle.intruders, 0);
          assert.equal(idle.closed, false);
          assert.equal(idle.hp, 5);
        }
        await enterArena();
        await die();
        const reset = await state();
        assert.equal(reset.x, x);
        assert.ok(!reset.closed && !reset.active);
        await enterArena();
        console.log('arena clear before entry and after respawn');
      }
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
