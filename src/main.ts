import Phaser from 'phaser';
import { PlayerBalance } from './config/balance';
import { PALETTE } from './assets/palette';
import { BootScene } from './scenes/BootScene';
import { PreloadScene } from './scenes/PreloadScene';
import { TitleScene } from './scenes/TitleScene';
import { WorldMapScene } from './scenes/WorldMapScene';
import { GameScene } from './scenes/GameScene';
import { UIScene } from './scenes/UIScene';
import { GameOverScene, StageClearScene } from './scenes/EndScenes';
import { SettingsScene } from './scenes/SettingsScene';
import { GalleryScene } from './scenes/GalleryScene';
import { music } from './systems/Music';
import { attachDisplay, initDisplay } from './systems/Display';

// ขนาด canvas เป็น scale จำนวนเต็มของ 640×360 ตามจอ (src/core/Display.ts) ?lowres = 640×360
const layout = initDisplay();

const game = new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'game',
  width: layout.canvasWidth,
  height: layout.canvasHeight,
  backgroundColor: PALETTE.outline,
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: PlayerBalance.gravity },
      debug: new URLSearchParams(window.location.search).has('debug'),
    },
  },
  // SettingsScene อยู่หลัง UIScene เพื่อให้เปิดซ้อนบนหน้า Pause ได้
  scene: [BootScene, PreloadScene, TitleScene, WorldMapScene, GalleryScene, GameScene, UIScene, SettingsScene, GameOverScene, StageClearScene],
});
attachDisplay(game);

// เปิดให้ทดสอบผ่าน console / automated test ได้
(window as unknown as { __game: Phaser.Game; __music: typeof music }).__game = game;
(window as unknown as { __music: typeof music }).__music = music;
