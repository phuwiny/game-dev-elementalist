import { TIDAL_TILES } from '../assets/manifest';
import { ElementType } from '../core/Element';
import { Tile, type LevelArt, type ParsedLevel } from '../core/LevelParser';
import type { LevelDef } from './index';

export const FROZEN_PASSAGE = {
  key: 'w2_2',
  name: '2-2 Frozen Passage',
  startSpirits: [ElementType.Fire, ElementType.Water],
  rows: [
    '#..............................................#',
    '#..............................................#',
    '#..............................................#',
    '#..............................................#',
    '#..............................................#',
    '#..............................................#',
    '#..............................................#',
    '#..............................................#',
    '#..............................................#',
    '#..............................................#',
    '#.......cc......cc.......c....cc...c.....cc....#',
    '#...P.................K...............K.....G..#',
    '##########################~~~~~~~~~#############',
    '##########################.........#############',
    '##########################.........#############',
    '##########################.........#############',
    '##########################.........#############',
    '##########################.........#############',
    '##########################.........#############',
    '##########################.........#############',
    '##########################.........#############',
    '##########################.........#############',
  ],
} as const satisfies LevelDef;

// Local tile IDs in the TSX are zero-based. TerrainArt expects GIDs starting at 1.
export function passageArt(room: ParsedLevel): LevelArt {
  const terrain = room.tiles.map((row, y) => row.map((tile, x) => {
    if (tile !== Tile.Solid) return 0;
    if (room.tiles[y - 1]?.[x] === Tile.Empty) {
      if (row[x - 1] === Tile.Empty) return 13;
      if (row[x + 1] === Tile.Empty) return 14;
      return 1 + x % 4;
    }
    return 65 + ((y + 3) % 8) * 8 + x % 8;
  }));
  const decor = room.tiles.map(row => row.map(() => 0));
  for (const { col, row, kind } of room.objects) {
    if (kind !== 'water') continue;
    const edge = room.tiles[row][col - 1] === Tile.Solid ? 26 : room.tiles[row][col + 1] === Tile.Solid ? 27 : null;
    for (let y = row + 1; y < room.height; y++) {
      const n = (col * 7 + y * 3) % 13;
      decor[y][col] = 1 + (edge ?? (n < 3 ? 28 + (y + col) % 4 : 25));
    }
  }
  for (const x of [2, 3, 11, 12, 13, 19, 36, 40, 45, 46]) {
    decor[11][x] = 41 + (x * 7) % 16;
  }
  // IDs 0–15 are ledges and 64–127 form an 8 by 8 cliff face.
  const collidingIds = [...Array.from({ length: 16 }, (_, i) => i), ...Array.from({ length: 64 }, (_, i) => 64 + i)];
  return {
    tileset: TIDAL_TILES, firstgid: 1, margin: 1, spacing: 2, imageWidth: 288,
    terrain, decor: [decor], collidingIds,
  };
}
