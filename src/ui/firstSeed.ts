import type Phaser from 'phaser';
import { magicGlow } from '../assets/windEarthFx';
import { PALETTE } from '../assets/palette';
import { Action, keyLabel, loadBindings } from '../core/Bindings';
import { ElementType } from '../core/Element';
import { SaveStore } from '../core/SaveStore';
import type { PuzzleObject } from '../puzzles/PuzzleObjects';
import type { GameScene } from '../scenes/GameScene';
import type { ElementSystem } from '../systems/ElementSystem';
import { textStyle } from './text';

// Reuse the map panorama and existing water FX for the opening room.
export function showFirstSeed(
  scene: GameScene,
  terrain: Phaser.Tilemaps.TilemapLayer,
  elements: ElementSystem,
  objects: PuzzleObject[],
  grown: () => boolean,
): void {
  const seed = objects.find(o => o.kind === 'seed')!.sprite;
  const vines = objects.filter(o => o.kind === 'vine');
  // Make the painted leaves match the 24 px one-way platforms.
  seed.scaleX *= 1.5;
  scene.add.image(0, -146, 'stage_select_world_2').setOrigin(0).setDisplaySize(672, 720)
    .setDepth(-5).setTint(0x6389db);
  terrain.forEachTile(tile => {
    if (tile.index === 1) tile.tint = 0xaaffff;
    else if (tile.index === 0) tile.tint = tile.y > 13 ? 0x4563a8 : 0x5981be;
  });

  const drop = scene.add.sprite(seed.x, seed.y - 26, 'fx', 'water_bubble_000')
    .setDisplaySize(10, 10).setDepth(2);
  magicGlow(scene, drop.x, drop.y, 15, 0x7fd6f5, drop);
  scene.tweens.add({ targets: drop, y: seed.y - 12, duration: 950, ease: 'Quad.in', repeat: -1 });
  const tip = scene.add.text(0, 0, '', textStyle(10)).setDepth(6).setOrigin(0.5);
  let bindings = loadBindings(new SaveStore());
  const key = (action: Action) => '[' + keyLabel(bindings[action][0] ?? '?') + ']';
  const refresh = () => { bindings = loadBindings(new SaveStore()); };
  const hint = (x: number, y: number, label: string, color: string) =>
    tip.setPosition(x, y).setColor(color).setText(label);
  const update = () => {
    const player = scene.player;
    const water = elements.selected === ElementType.Water;
    if (grown() && drop.active) drop.destroy();
    tip.setVisible(true);
    if (!elements.selector.isUnlocked(ElementType.Water)) {
      hint(152, 228, 'Wata', PALETTE.ice);
    } else if (!grown()) {
      const action = water ? Action.Cast : Action.Element2;
      hint(seed.x, seed.y - 82, key(action) + ' Wata', PALETTE.ice);
    } else if (player.x < 320 && player.y >= 272) {
      hint(seed.x - 45, seed.y - 96, key(Action.Jump), PALETTE.gold);
    } else if (player.x >= 320 && vines.some(v => !v.removed)) {
      hint(424, 108, key(water ? Action.Element1 : Action.Cast) + ' Burnil', PALETTE.gold);
    } else {
      tip.setVisible(false);
    }
  };
  scene.events.on('resume', refresh);
  scene.events.on('postupdate', update);
  scene.events.once('shutdown', () => {
    scene.events.off('postupdate', update);
    scene.events.off('resume', refresh);
  });
}
