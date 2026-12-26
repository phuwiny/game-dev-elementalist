import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { gidToTileId, isFlippedH, parseTiledMap, type TiledMap } from '../src/core/TiledLevel';

type TiledObjects = NonNullable<TiledMap['layers'][number]['objects']>;
import { lintLevel, SINGLE_JUMP_RULES } from '../src/core/LevelLint';
import { parseLevel, LevelParseError, Tile } from '../src/core/LevelParser';
import { ADVENTURE_LEVELS, levelRules } from '../src/levels';

const load = (file: string) => JSON.parse(readFileSync(new URL(`../public/${file}`, import.meta.url), 'utf8')) as TiledMap;

describe('World 1 Tiled maps', () => {
  const world1 = ADVENTURE_LEVELS.filter(def => def.key.startsWith('w1_'));
  for (const def of world1) {
    it(`${def.key} parses and passes the lint rules of its world`, () => {
      const level = parseTiledMap(load(def.map!));
      expect(lintLevel(level, levelRules(def.key).lint)).toEqual([]);
      expect(level.checkpoints.length).toBeGreaterThanOrEqual(1);
    });
  }

  it('each World 1 level hides three Spirit Shards (slots 0-2) in empty, unique cells', () => {
    for (const def of world1) {
      const level = parseTiledMap(load(def.map!));
      expect(level.shards.map((x) => x.slot).sort(), def.key).toEqual([0, 1, 2]);
      const cells = new Set(level.shards.map((x) => `${x.col},${x.row}`));
      expect(cells.size, def.key).toBe(3);
      for (const x of level.shards) {
        expect(level.tiles[x.row][x.col], `${def.key} shard ${x.slot} in a solid tile`).toBe(Tile.Empty);
        // never over a pit: ground, a block or a one-way ledge lies within 6 tiles straight below
        const below = Array.from({ length: 6 }, (_, i) => level.tiles[x.row + 1 + i]?.[x.col]);
        expect(below.some((t) => t === Tile.Solid || t === Tile.OneWay), `${def.key} shard ${x.slot} has nothing under it`).toBe(true);
      }
    }
  });

  it('each World 1 level has two Spirit Orbs and the world has one 1UP Feather, hidden high in 1-2', () => {
    let feathers = 0;
    for (const def of world1) {
      const level = parseTiledMap(load(def.map!));
      expect(level.orbs.length, def.key).toBe(2);
      feathers += level.feathers.length;
      for (const p of [...level.orbs, ...level.feathers]) {
        expect(level.tiles[p.row][p.col], `${def.key} item at ${p.col},${p.row}`).toBe(Tile.Empty);
        const below = Array.from({ length: 3 }, (_, i) => level.tiles[p.row + 1 + i]?.[p.col]);
        expect(below.some((t) => t === Tile.Solid || t === Tile.OneWay), `${def.key} item at ${p.col},${p.row} floats`).toBe(true);
      }
    }
    expect(feathers).toBe(1);
    const w12 = parseTiledMap(load('assets/maps/w1_2.json'));
    // above the rows the camera shows from the ground (15 rows, bottom clamped to the map: rows 8-22)
    expect(w12.feathers[0].row).toBeLessThanOrEqual(7);
  });

  it('1-1 gives Burnil and 1-3 ends with the boss arena', () => {
    const w11 = parseTiledMap(load('assets/maps/w1_1.json'));
    expect(w11.objects.filter((o) => o.kind === 'spirit').map((o) => o.slot)).toEqual([0]);
    const w13 = parseTiledMap(load('assets/maps/w1_3.json'));
    expect(w13.boss).not.toBeNull();
    expect(w13.objects.some((o) => o.kind === 'arenaGate')).toBe(true);
  });
});

describe('parseTiledMap', () => {
  const tiny = (objects: TiledObjects): TiledMap => ({
    width: 4,
    height: 3,
    tilewidth: 16,
    tileheight: 16,
    tilesets: [
      {
        firstgid: 1,
        tiles: [
          { id: 0, properties: [{ name: 'collides', value: true }] },
          { id: 2, properties: [{ name: 'hazard', value: true }] },
        ],
      },
    ],
    layers: [
      { name: 'terrain', type: 'tilelayer', data: [0, 0, 0, 0, 0, 0, 3, 0, 1, 1, 1, 1] },
      { name: 'objects', type: 'objectgroup', objects },
    ],
  });

  it('reads tiles and bottom-left anchored objects (class or legacy type)', () => {
    const level = parseTiledMap(
      tiny([
        { id: 1, class: 'player', x: 0, y: 16, width: 16, height: 16 },
        { id: 2, type: 'goal', x: 48, y: 16, width: 16, height: 16 },
        { id: 3, class: 'torch', x: 16, y: 0, width: 16, height: 32 },
        { id: 4, class: 'leaf_wisp', x: 32, y: 0, width: 16, height: 16 },
        { id: 5, class: 'orb', x: 16, y: 0, width: 16, height: 16 },
        { id: 6, class: 'feather', x: 48, y: 0, width: 16, height: 16 },
      ]),
    );
    expect(level.orbs).toEqual([{ col: 1, row: 0 }]);
    expect(level.feathers).toEqual([{ col: 3, row: 0 }]);
    expect(level.tiles[1][2]).toBe(2);
    expect(level.tiles[2][0]).toBe(1);
    expect(level.player).toEqual({ col: 0, row: 1 });
    expect(level.goal).toEqual({ col: 3, row: 1 });
    expect(level.objects).toEqual([{ kind: 'torch', col: 1, row: 1 }]);
    expect(level.enemies).toEqual([{ kind: 'leaf_wisp', col: 2, row: 0 }]);
  });

  it('reads Spirit Shards with their slot and rejects bad or repeated slots', () => {
    const base = [
      { id: 1, class: 'player', x: 0, y: 16, width: 16, height: 16 },
      { id: 2, type: 'goal', x: 48, y: 16, width: 16, height: 16 },
    ];
    const shard = (id: number, x: number, slot: unknown) => ({
      id,
      class: 'shard',
      x,
      y: 0,
      width: 16,
      height: 16,
      properties: slot === undefined ? undefined : [{ name: 'slot', type: 'int', value: slot }],
    });
    const level = parseTiledMap(tiny([...base, shard(3, 16, 2), shard(4, 32, 0)]));
    expect(level.shards).toEqual([
      { col: 1, row: 0, slot: 2 },
      { col: 2, row: 0, slot: 0 },
    ]);
    expect(parseTiledMap(tiny(base)).shards).toEqual([]);
    expect(() => parseTiledMap(tiny([...base, shard(3, 16, 3)]))).toThrow(/slot/);
    expect(() => parseTiledMap(tiny([...base, shard(3, 16, undefined)]))).toThrow(/slot/);
    expect(() => parseTiledMap(tiny([...base, shard(3, 16, 1), shard(4, 32, 1)]))).toThrow(/twice/);
  });

  it('rejects unknown classes and maps without player or goal', () => {
    expect(() => parseTiledMap(tiny([{ id: 1, class: 'dragon', x: 0, y: 0, width: 16, height: 16 }]))).toThrow(/Unknown/);
    expect(() => parseTiledMap(tiny([{ id: 1, class: 'goal', x: 0, y: 0, width: 16, height: 16 }]))).toThrow(LevelParseError);
  });
});

describe('Ember Woods tileset', () => {
  const ts = {
    firstgid: 1,
    name: 'tiles_w1_ember_woods',
    margin: 1,
    spacing: 2,
    tiles: [
      { id: 0, properties: [{ name: 'collides', type: 'bool', value: true }] },
      { id: 16, properties: [{ name: 'oneWay', type: 'bool', value: true }] },
      { id: 19, properties: [{ name: 'hazard', type: 'bool', value: true }] },
    ],
  };
  const FLIP_H = 0x80000000;
  const base = (terrain: number[], decor?: number[], over?: number[]): TiledMap => ({
    width: 4,
    height: 1,
    tilewidth: 16,
    tileheight: 16,
    tilesets: [ts],
    layers: [
      { name: 'decor', type: 'tilelayer', data: decor ?? [0, 0, 0, 0] },
      { name: 'decor_over', type: 'tilelayer', data: over ?? [0, 0, 0, 0] },
      { name: 'terrain', type: 'tilelayer', data: terrain },
      {
        name: 'objects',
        type: 'objectgroup',
        objects: [
          { id: 1, class: 'player', x: 0, y: 0, width: 16, height: 16 },
          { id: 2, class: 'goal', x: 48, y: 0, width: 16, height: 16 },
        ],
      },
    ],
  });

  it('maps tile ids to solid, one-way, hazard and decoration-only cells', () => {
    // gid = firstgid + id; id 40 (decoration) has no properties
    const level = parseTiledMap(base([1, 17, 20, 41]));
    expect(level.tiles[0]).toEqual([Tile.Solid, Tile.OneWay, Tile.Spike, Tile.Empty]);
  });

  it('keeps flip flags out of the tile kind and exposes them for rendering', () => {
    const flipped = FLIP_H + 1;
    const level = parseTiledMap(base([flipped, 0, 0, 0]));
    expect(level.tiles[0][0]).toBe(Tile.Solid);
    expect(isFlippedH(level.art!.terrain[0][0])).toBe(true);
    expect(gidToTileId(level.art!.terrain[0][0], 1)).toBe(0);
    expect(gidToTileId(0, 1)).toBe(-1);
  });

  it('exposes tileset layout, solid ids and every decor layer in file order', () => {
    const level = parseTiledMap(base([1, 0, 0, 0], [0, 35, 0, 0], [0, 0, 43, 0]));
    expect(level.art).toMatchObject({ tileset: 'tiles_w1_ember_woods', firstgid: 1, margin: 1, spacing: 2, collidingIds: [0] });
    expect(level.art!.decor.map((g) => g[0])).toEqual([[0, 35, 0, 0], [0, 0, 43, 0]]);
  });

  it('has no art data for maps without a named tileset', () => {
    const map = base([1, 0, 0, 0]);
    map.tilesets = [{ firstgid: 1, tiles: ts.tiles }];
    expect(parseTiledMap(map).art).toBeUndefined();
  });
});

describe('lintLevel', () => {
  it('flags wide pits, long spike strips, tall steps and objects needing other elements', () => {
    const level = parseLevel([
      'P...............G',
      '...........###...',
      '.......^^^^###...',
      '##.....##########',
    ]);
    level.objects.push({ kind: 'windmill', col: 1, row: 2 });
    const issues = lintLevel(level, { ...SINGLE_JUMP_RULES, maxStepUpTiles: 1 });
    expect(issues.some((i) => i.startsWith('pit of 5'))).toBe(true);
    expect(issues.some((i) => i.startsWith('spike strip of 4'))).toBe(true);
    expect(issues.some((i) => i.startsWith('step up of 2'))).toBe(true);
    expect(issues.some((i) => i.includes('windmill'))).toBe(true);
  });

  it('flags a platform hanging low over a pit (head bonk drops the player in)', () => {
    const rows = [
      '#.................#',
      '#.................#',
      '#.................#',
      '#.................#',
      '#.......##........#',
      '#.................#',
      '#.................#',
      '#P..............G.#',
      '#######....########',
    ];
    const issues = lintLevel(parseLevel(rows), SINGLE_JUMP_RULES);
    expect(issues.some((i) => i.startsWith('pit at cols 7-10') && i.includes('ceiling'))).toBe(true);
    const open = rows.map((r) => r.replace('##.', '...'));
    expect(lintLevel(parseLevel(open), SINGLE_JUMP_RULES).filter((i) => i.includes('ceiling'))).toEqual([]);
  });

  it('needs flat run-up ground before a hazard (a full jump lands about 7 tiles away)', () => {
    const tight = ['#..................#', '#P.......^^^.....G.#', '#####..#############'];
    expect(lintLevel(parseLevel(tight), SINGLE_JUMP_RULES).some((i) => i.startsWith('hazard at col 9'))).toBe(true);
    const roomy = ['#......................#', '#P...........^^^.....G.#', '#####..#################'];
    expect(lintLevel(parseLevel(roomy), SINGLE_JUMP_RULES).filter((i) => i.includes('flat tiles'))).toEqual([]);
  });
});

describe('tileset density reference', () => {
  it('keeps the density 1 tileset width from the map for measuring new tileset files', () => {
    const art = parseTiledMap(load('assets/maps/w1_1.json')).art!;
    expect(art.imageWidth).toBe(288);
    expect(art.margin).toBe(1);
    expect(art.spacing).toBe(2);
  });
});
