import { expect, it } from 'vitest';
import { ElementType } from '../src/core/Element';
import { parseLevel, Tile } from '../src/core/LevelParser';
import { FROZEN_PASSAGE, passageArt } from '../src/levels/frozenPassage';
import { findLevel, nextAdventureLevel } from '../src/levels';

it('opens Frozen Passage with Wata even when replaying from a legacy save', () => {
  expect(findLevel('w2_2')).toBe(FROZEN_PASSAGE);
  expect(FROZEN_PASSAGE.startSpirits).toContain(ElementType.Water);
  expect(nextAdventureLevel('w2_2')).toBe('w2_3');
});

it('preserves the nine-tile crossing, checkpoints and terrain collision mask', () => {
  const room = parseLevel(FROZEN_PASSAGE.rows);
  const art = passageArt(room);
  expect(room.objects.filter(o => o.kind === 'water').map(o => o.col)).toEqual([26,27,28,29,30,31,32,33,34]);
  expect(room.checkpoints.map(p => p.col)).toEqual([22, 38]);
  expect(room.goal.col).toBeGreaterThan(38);
  expect(art.terrain.map(row => row.map(gid => art.collidingIds.includes(gid - art.firstgid))))
    .toEqual(room.tiles.map(row => row.map(t => t === Tile.Solid)));
});
