import type { SerpentTrial } from '../core/SerpentTrial';
import { ElementBalance } from '../config/balance';
import { TIDAL_TILES } from '../assets/manifest';
import { PALETTE } from '../assets/palette';
import { TILE_SIZE } from '../config/constants';
import { Action, keyLabel, loadBindings } from '../core/Bindings';
import { ElementType } from '../core/Element';
import { SaveStore } from '../core/SaveStore';
import { WaterSurface, type PuzzleObject } from '../puzzles/PuzzleObjects';
import type { GameScene } from '../scenes/GameScene';
import type { ElementSystem } from '../systems/ElementSystem';
import { textStyle } from './text';

export function showFrozenPassage(scene: GameScene, elements: ElementSystem, objects: PuzzleObject[], fight?: SerpentTrial): void {
  const pool = objects.filter((o): o is WaterSurface => o instanceof WaterSurface);
  const texture = scene.textures.get(TIDAL_TILES);
  // Adding the first surface frame changes Phaser's default texture frame.
  // Keep the full tileset as the default for the next room and retries.
  const terrainFrame = texture.firstFrame;
  const lava = !!pool[0].melt;
  if (lava) {
    for (let id = 21; id <= 24; id++) {
      if (!texture.has(String(id))) texture.add(String(id), 0, 3 + (id % 16) * 54, 57, 48, 48);
    }
  }
  // Tiles 56–63 are four wave frames and four static ice facets.
  for (let id = 56; id < 64; id++) {
    if (!texture.has(String(id))) texture.add(String(id), 0, 3 + (id % 16) * 54, 165, 48, 48);
  }
  texture.firstFrame = terrainFrame;
  const surface = pool.map(tile => {
    tile.sprite.setVisible(false);
    return scene.add.image(tile.sprite.x, tile.sprite.y, TIDAL_TILES, '56')
      .setOrigin(0.5, 1).setDisplaySize(TILE_SIZE, TILE_SIZE).setDepth(tile.sprite.depth);
  });
  const left = pool[0].col * TILE_SIZE;
  const right = left + pool.length * TILE_SIZE;
  const bankY = pool[0].row * TILE_SIZE;
  const hint = scene.add.text(fight ? left + 10 : (left + right) / 2, bankY - 78, '', textStyle(10))
    .setOrigin(0.5).setDepth(6).setStroke('#0f0b1a', 3);
  let bindings = loadBindings(new SaveStore());
  const refresh = () => { bindings = loadBindings(new SaveStore()); };
  const key = (action: Action) => '[' + keyLabel(bindings[action][0] ?? '?') + ']';
  const update = () => {
    const wave = Math.floor(scene.time.now / 155) % 4;
    pool.forEach((tile, i) => {
      const image = surface[i].setFrame(String(tile.frozen ? 60 + i % 4 : (lava ? 21 : 56) + wave));
      if (tile.melt?.warning) image.setTint(0xffad64);
      else if (lava) image.clearTint();
    });
    const { x, y } = scene.player;
    hint.setVisible(x >= left - 88 && x < right && y >= bankY - 2);
    if (!hint.visible) return;
    const next = pool.find(tile => tile.frozen && (tile.col + 1) * TILE_SIZE > x);
    // During attacks keep the remaining ice time, without asking for a cast.
    if (fight?.hp && fight.phase !== 'open') {
      if (!next?.melt) hint.setVisible(false);
      else hint.setColor(next.melt.warning ? PALETTE.fire3 : PALETTE.ice)
        .setText('Ice ' + (next.melt.remaining / 1000).toFixed(1) + 's');
      return;
    }
    if (next?.melt) {
      const timer = (next.melt.remaining / 1000).toFixed(1) + 's';
      const action = fight?.hp ? key(Action.Cast) + ' Wata' : 'Hold ' + key(Action.Jump);
      hint.setColor(next.melt.warning ? PALETTE.fire3 : PALETTE.ice)
        .setText((next.melt.warning ? 'Melting! ' : action + '  ') + timer);
    } else if (lava && !elements.energy.canSpend(ElementBalance.water.cost)) {
      hint.setColor(PALETTE.gold).setText('Recharging...');
    } else if (!pool.some(tile => tile.frozen)) {
      hint.setColor(PALETTE.ice).setText(elements.selected === ElementType.Water
        ? key(Action.Cast) + ' Freeze' : key(Action.Element2) + ' Wata');
    } else {
      hint.setColor(PALETTE.gold).setText('Hold ' + key(Action.Jump) + ' to jump');
    }
  };
  scene.events.on('resume', refresh);
  scene.events.on('postupdate', update);
  scene.events.once('shutdown', () => {
    scene.events.off('postupdate', update);
    scene.events.off('resume', refresh);
  });
}
