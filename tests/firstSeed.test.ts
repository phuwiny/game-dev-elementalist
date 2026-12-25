import { describe, expect, it } from 'vitest';
import { ElementType } from '../src/core/Element';
import { parseLevel, Tile } from '../src/core/LevelParser';
import { findLevel, isAdventure, nextAdventureLevel } from '../src/levels';
import { FIRST_SEED } from '../src/levels/firstSeed';

describe('The First Seed in Adventure', () => {
  it('continues after Bramble King and leads into Frozen Passage', () => {
    expect(findLevel(FIRST_SEED.key)).toBe(FIRST_SEED);
    expect(isAdventure(FIRST_SEED.key)).toBe(true);
    expect(nextAdventureLevel('w1_3')).toBe('w2_1');
    expect(nextAdventureLevel('w2_1')).toBe('w2_2');
    expect(FIRST_SEED.startSpirits).toEqual([ElementType.Fire]);
  });

  it('puts Wata before the seed and a vine between the climb and exit', () => {
    const room = parseLevel(FIRST_SEED.rows);
    const pickups = room.objects.filter(o => o.kind === 'spirit');
    expect(pickups).toHaveLength(1);
    expect(pickups[0].slot).toBe(1);
    const seed = room.objects.find(o => o.kind === 'seed')!;
    expect(room.player.col).toBeLessThan(pickups[0].col);
    expect(pickups[0].col).toBeLessThan(seed.col);
    const ledge = room.tiles[room.goal.row + 1].indexOf(Tile.Solid, seed.col);
    expect(ledge).toBeGreaterThan(seed.col);
    expect(room.objects.some(o => o.kind === 'vine' && o.col > ledge && o.col < room.goal.col)).toBe(true);
    expect(room.enemies).toHaveLength(0);
    expect(room.tiles.flat()).not.toContain(Tile.Spike);
  });
});
