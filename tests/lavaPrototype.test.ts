import { expect, it } from 'vitest';
import { findLevel, isAdventure, nextAdventureLevel, WORLDS } from '../src/levels';
import { IceTimer, LAVA } from '../src/levels/lavaPrototype';
import { parseLevel } from '../src/core/LevelParser';

it('keeps the lava trial outside Adventure', () => {
  expect(findLevel(LAVA.key)).toBe(LAVA);
  expect(isAdventure(LAVA.key)).toBe(false);
  expect(nextAdventureLevel('w2_2')).toBe('w2_3');
  expect(WORLDS[1].stages[2].level).toBe('w2_3');
  expect(parseLevel(LAVA.rows).player.col).toBe(17);
});

it('warns during the last second and expires only once', () => {
  const ice = new IceTimer();
  ice.reset(true);
  expect(ice.tick(2499)).toBe(false);
  expect(ice.warning).toBe(false);
  ice.tick(1);
  expect(ice.warning).toBe(true);
  expect(ice.tick(1050)).toBe(true);
  expect(ice.tick(10)).toBe(false);
});

it('refreshes on another hit and clears on thaw', () => {
  const ice = new IceTimer();
  ice.reset(true);
  ice.tick(3000);
  ice.reset(true);
  expect(ice.remaining).toBe(3500);
  ice.reset(false);
  expect(ice.tick(3500)).toBe(false);
});
