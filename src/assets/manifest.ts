/**
 * สัญญาระหว่างโค้ดกับ asset (ART_HANDOFF.md หัวข้อ 3–7)
 *
 * - path, key ของ atlas และชื่อ frame ทั้งหมดประกาศที่ไฟล์นี้ที่เดียว
 * - ถ้าไฟล์จริงยังไม่มี PreloadScene จะสร้าง placeholder ตามขนาดและชื่อ frame ที่นี่
 * - ถ้ามี public/assets/animations.json ค่าในไฟล์นั้น (frames, frameRate, repeat) จะทับค่าที่นี่
 *
 * Phase 1 ประกาศเฉพาะ atlas ที่เกมใช้แล้ว เพิ่มรายการเมื่อระบบใหม่ต้องใช้
 */

import { SPIRIT_TIMING } from '../core/spiritMotion';
import { UI_ART_DENSITY, WORLD_ART_DENSITY } from '../core/Density';

export interface AnimDef {
  /** ชื่อ animation ภายใน atlas เช่น 'run', 'moss_slime_move' */
  name: string;
  frames: number;
  frameRate: number;
  /** -1 = loop, 0 = เล่นครั้งเดียว */
  repeat: number;
  frameDurations?: readonly number[];
  /** ขนาด frame ถ้าต่างจากค่าเริ่มต้นของ atlas */
  width?: number;
  height?: number;
}

export interface AtlasDef {
  key: string;
  png: string;
  json: string;
  /** ขนาด frame เป็น pixel ของไฟล์ภาพที่ density ที่ประกาศ (physical) */
  frameWidth: number;
  frameHeight: number;
  /**
   * density เป้าหมาย: pixel ของไฟล์ต่อ 1 pixel ในเกม (ค่าเริ่มต้น 1) ภาพในด่านนับต่อ world px, ภาพ UI นับต่อ logical px
   * ไฟล์จริงอาจยังเป็น density อื่น PreloadScene วัดจากขนาด frame จริงแล้วบันทึกด้วย setTextureDensity (src/core/Density.ts)
   */
  density?: number;
  anims: AnimDef[];
  /** frame เดี่ยวที่ไม่ใช่ animation ชื่อ frame ตามที่เขียน (ไม่มีเลขต่อท้าย) */
  stills?: { name: string; width?: number; height?: number }[];
}

export const ANIMATIONS_JSON = 'assets/animations.json';

/**
 * tileset ของด่าน Tiled: key ตรงกับ name ใน .tsx / แผนที่ (LevelArt.tileset)
 * margin และ spacing อ่านจากแผนที่ ไม่ต้องประกาศที่นี่
 */
export interface TilesetDef {
  key: string;
  png: string;
}

export const TIDAL_TILES = 'tiles_w2_tidal_caverns';

export const TILESETS: readonly TilesetDef[] = [
  { key: TIDAL_TILES, png: 'assets/tilesets/tiles_w2_tidal_caverns.png' },
  { key: 'tiles_w1_ember_woods', png: 'assets/tilesets/tiles_w1_ember_woods.png' },
];

/** ชั้น background สูง 360 กว้าง 640 (mid/near กว้าง 1280 ได้) วนซ้ำแนวนอน (ART_HANDOFF.md หัวข้อ 3.5, 8.3) */
export interface BackgroundDef {
  key: string;
  png: string;
}

export interface WorldBackground {
  /** ชั้นไกลสุดไปใกล้สุด พร้อมสัดส่วนที่เลื่อนตามกล้อง (0 = นิ่ง, 1 = เท่ากล้อง) */
  layers: readonly (BackgroundDef & { parallax: number })[];
  /** ชั้นไกลสุดที่ใช้แทนในสนามบอส */
  bossFar: BackgroundDef;
}

const bg = (key: string): BackgroundDef => ({ key, png: `assets/backgrounds/w1/${key}.png` });

export const WORLD1_BACKGROUND: WorldBackground = {
  layers: [
    { ...bg('bg_w1_far'), parallax: 0.1 },
    { ...bg('bg_w1_mid'), parallax: 0.3 },
    { ...bg('bg_w1_near'), parallax: 0.6 },
  ],
  bossFar: bg('bg_w1_boss_far'),
};

export const WORLD2_BACKGROUND: WorldBackground = {
  layers: ['far', 'mid', 'near'].map((layer, i) => ({
    key: 'bg_w2_' + layer,
    png: 'assets/backgrounds/w2/bg_w2_' + layer + '.png',
    parallax: [0.1, 0.3, 0.6][i],
  })),
  bossFar: { key: 'bg_w2_far', png: 'assets/backgrounds/w2/bg_w2_far.png' },
};

export const BACKGROUNDS = [...WORLD1_BACKGROUND.layers, WORLD1_BACKGROUND.bossFar, ...WORLD2_BACKGROUND.layers];

/** background ของด่านที่ใช้ tileset นี้ */
export function backgroundForTileset(tileset: string): WorldBackground | null {
  if (tileset === TIDAL_TILES) return WORLD2_BACKGROUND;
  return tileset === 'tiles_w1_ember_woods' ? WORLD1_BACKGROUND : null;
}

/**
 * concept art gallery (ART_HANDOFF.md หัวข้อ 8.1): ภาพละด่าน ปลดล็อกเมื่อเก็บ Spirit Shard ครบ 3 ชิ้นของด่านนั้น
 * ไฟล์ PNG 1280×720 (ไม่บังคับ palette) ถ้ายังไม่มีไฟล์ PreloadScene สร้างภาพแทนชั่วคราว
 */
export interface GalleryImageDef {
  key: string;
  png: string;
  /** ด่านที่ปลดล็อกภาพนี้ */
  level: string;
}

export const GALLERY_IMAGE_SIZE = { width: 1280, height: 720 } as const;

const galleryImage = (level: string): GalleryImageDef => ({
  key: `gallery_${level}`,
  png: `assets/gallery/gallery_${level}.png`,
  level,
});

export const GALLERY_IMAGES: readonly GalleryImageDef[] = [galleryImage('w1_1'), galleryImage('w1_2'), galleryImage('w1_3')];

/**
 * ภาพหน้า Title (Phase E, art/reports/phase_e.md) วาด density 2: ฉาก 1280×720 แสดง 640×360 logical
 * โลโก้ 432×258 แสดง 216×129 ถ้าโหลดไม่ได้ TitleScene ใช้สีพื้นและชื่อเกมแบบข้อความแทน
 */
export const TITLE_IMAGES = {
  background: { key: 'title_background', png: 'assets/title/title_background.png', width: 640, height: 360 },
  logo: { key: 'title_logo', png: 'assets/title/title_logo.png', width: 216, height: 129 },
} as const;

/**
 * ภาพฉาก Stage Select ต่อโลก (Phase E, art/reports/phase_e.md, ART_HANDOFF.md หัวข้อ 7.5) 640×360 ทึบ แสดงเต็มจอ
 * เรียงโลก 1–5 ถ้าโหลดไม่ได้ WorldMapScene ใช้สีพื้นแทน
 */
export const STAGE_SELECT_IMAGES: readonly { key: string; png: string }[] = [1, 2, 3, 4, 5].map((n) => ({
  key: `stage_select_world_${n}`,
  png: `assets/stage_select/world_${n}.png`,
}));

/**
 * bitmap font ของ HUD (BMFont XML, ART_HANDOFF.md หัวข้อ 7) มีเฉพาะ A–Z, 0–9 และ `× : / - + !`
 * ถ้าโหลดไม่ได้ src/ui/hudText.ts ใช้ font ของระบบแทน
 */
export const HUD_FONT = { key: 'font_hud', png: 'assets/ui/font_hud.png', xml: 'assets/ui/font_hud.xml' } as const;

/** texture ที่เก็บ placeholder ของ frame ที่ไฟล์จริงยังไม่มี (atlas ส่งมาไม่ครบทุกท่า) */
export const fillTextureKey = (atlasKey: string): string => `${atlasKey}__fill`;

/** density ที่วัดได้จากไฟล์จริงตอนโหลด (key ของ atlas, tileset, background, font) */
const measuredDensity = new Map<string, number>();

/** บันทึก density ของไฟล์จริง (PreloadScene / TerrainArt) */
export function setTextureDensity(key: string, density: number): void {
  measuredDensity.set(key, density);
}

/** pixel ของไฟล์ต่อ 1 pixel ในเกม: ค่าที่วัดจากไฟล์จริง ถ้ายังไม่ได้วัดใช้ density ที่ประกาศ ("<atlas>__fill" ใช้ค่าของ atlas) */
export function textureDensity(key: string): number {
  const base = key.endsWith('__fill') ? key.slice(0, -'__fill'.length) : key;
  return measuredDensity.get(base) ?? ATLASES.find((a) => a.key === base)?.density ?? 1;
}

/** scale ที่ต้องตั้งให้ภาพนี้ เพื่อให้ขนาดในเกมเป็น pixel ในเกม (world px หรือ logical px ตามชนิดภาพ) */
export function textureScale(key: string): number {
  return 1 / textureDensity(key);
}

/** ประกาศ atlas ด้วยขนาดในเกม แล้วคูณเป็นขนาดไฟล์ที่ density เป้าหมาย */
function densify(atlas: AtlasDef, density: number): AtlasDef {
  const mul = (v: number | undefined) => (v === undefined ? undefined : v * density);
  return {
    ...atlas,
    frameWidth: atlas.frameWidth * density,
    frameHeight: atlas.frameHeight * density,
    density,
    anims: atlas.anims.map((a) => ({ ...a, width: mul(a.width), height: mul(a.height) })),
    stills: atlas.stills?.map((st) => ({ ...st, width: mul(st.width), height: mul(st.height) })),
  };
}

/** ชื่อภูตที่ใช้เป็น prefix ของ frame ใน atlas spirits (ลำดับ ไฟ น้ำ ลม ดิน) */
export const SPIRIT_KEYS = ['burnil', 'wata', 'valvaliz', 'eathy'] as const;
export type SpiritKey = (typeof SPIRIT_KEYS)[number];

/** Both atlases use 96×96 frames. Keep existing keys for pickups and reactions. */
export const HD_SPIRIT_KEYS: readonly SpiritKey[] = ['valvaliz', 'eathy'];

/** atlas ที่มี frame ของภูตตนนี้ (ใช้คู่กับ textureScale เพื่อให้ขนาดในเกมเท่ากันทุกตน) */
export function spiritAtlasKey(spirit: SpiritKey): 'spirits' | 'spirits_hd' {
  return HD_SPIRIT_KEYS.includes(spirit) ? 'spirits_hd' : 'spirits';
}

/** ชื่อธาตุที่ใช้ในชื่อ frame (ตรงกับค่าของ ElementType) */
export const ELEMENT_KEYS = ['fire', 'water', 'wind', 'earth'] as const;

/** animation และ icon ของภูตตามสเปกเดียวกันทุกตน (ART_HANDOFF.md หัวข้อ 5.2) */
function spiritFrames(keys: readonly SpiritKey[]): Pick<AtlasDef, 'anims' | 'stills'> {
  return {
    anims: keys.flatMap((k) => {
      const fire = k === 'burnil';
      const timing = SPIRIT_TIMING[ELEMENT_KEYS[SPIRIT_KEYS.indexOf(k)]];
      const reply = fire ? 12 : 16;
      return [
        { name: k + '_idle', frames: fire ? 8 : 12, frameRate: { burnil: 8, wata: 10, valvaliz: 12, eathy: 11 }[k], repeat: -1 },
        { name: k + '_fly', frames: 8, frameRate: fire ? 1000 / 75 : 8000 / 465, repeat: -1 },
        { name: k + '_brake', frames: fire ? 10 : 12, frameRate: fire ? 1000 / 24 : 12000 / timing.brake,
          frameDurations: fire ? [24, 26, 30, 30, 35, 35, 50, 52, 55, 83] : undefined, repeat: 0 },
        { name: k + '_turn', frames: fire ? 5 : 7, frameRate: 20, repeat: 0 },
        { name: k + '_reply', frames: reply, frameRate: 1000 * reply / (timing.end - timing.reply), repeat: 0 },
        { name: k + '_blink', frames: 1, frameRate: 10, repeat: 0 },
        { name: k + '_cast', frames: 8, frameRate: 24, repeat: 0 },
        ...['curious', 'cheer', 'surprise', 'worry'].map((action) => ({
          name: k + '_' + action, frames: 6, frameRate: 12, repeat: 0,
        })),
      ];
    }),
    stills: keys.map((k) => ({ name: `${k}_icon` })),
  };
}

const sprite = (dir: string, key: string) => ({
  key,
  png: `assets/sprites/${dir}/${key}.png`,
  json: `assets/sprites/${dir}/${key}.json`,
});

export const ATLASES: AtlasDef[] = [
  {
    ...sprite('player', 'player'),
    // Aclaire V4: 48×64 logical = 32×42.67 world px (run 64×64, attack 96×64 logical)
    // ไฟล์ 96×128 = 2 pixel ต่อ logical px = 3 pixel ต่อ world px (WORLD_ART_DENSITY)
    frameWidth: 96,
    frameHeight: 128,
    density: WORLD_ART_DENSITY,
    anims: [
      { name: 'idle', frames: 6, frameRate: 8, repeat: -1 },
      { name: 'run', frames: 4, frameRate: 8, repeat: -1, width: 128 },
      { name: 'jump_up', frames: 2, frameRate: 10, repeat: 0 },
      { name: 'jump_peak', frames: 2, frameRate: 10, repeat: 0 },
      { name: 'fall', frames: 2, frameRate: 10, repeat: -1 },
      { name: 'land', frames: 8, frameRate: 6 / 0.09, repeat: 0 },
      { name: 'double_jump', frames: 16, frameRate: 16 / 0.26, repeat: 0 },
      ...['cast', 'cast_water', 'cast_wind', 'cast_earth'].map((name) => ({
        name, frames: 12, frameRate: 48, repeat: 0,
      })),
      { name: 'guard_raise', frames: 4, frameRate: 20, repeat: 0 },
      { name: 'guard_walk', frames: 8, frameRate: 1000 / 70, repeat: -1 },
      { name: 'victory', frames: 16, frameRate: 12, repeat: 0 },
      { name: 'dash', frames: 8, frameRate: 8 / 0.17, repeat: 0, width: 128 },
      { name: 'glide', frames: 8, frameRate: 8 / 1.2, repeat: -1 },
      { name: 'ground_slam', frames: 8, frameRate: 4 / 0.18, repeat: 0 },
      { name: 'air_attack', frames: 8, frameRate: 32, repeat: 0, width: 192 },
      { name: 'attack_1', frames: 8, frameRate: 32, repeat: 0, width: 192 },
      { name: 'attack_2', frames: 8, frameRate: 32, repeat: 0, width: 192 },
      { name: 'attack_3', frames: 10, frameRate: 32, repeat: 0, width: 192 },
      { name: 'hurt', frames: 2, frameRate: 10, repeat: 0 },
      { name: 'dead', frames: 6, frameRate: 10, repeat: 0 },
    ],
  },
  {
    ...sprite('player', 'motion'),
    frameWidth: 128,
    frameHeight: 128,
    density: WORLD_ART_DENSITY,
    anims: [
      { name: 'run_stop', frames: 8, frameRate: 8 / 0.24, repeat: 0 },
      { name: 'turn_around', frames: 8, frameRate: 8 / 0.168, repeat: 0 },
      { name: 'edge_balance', frames: 8, frameRate: 8 / 1.095, repeat: 0,
        frameDurations: [120, 93, 77, 110, 140, 190, 205, 160] },
      { name: 'air_attack_2', frames: 8, frameRate: 32, repeat: 0, width: 192 },
      { name: 'air_attack_3', frames: 10, frameRate: 32, repeat: 0, width: 192 },
    ],
  },
  {
    ...sprite('fx', 'sword'),
    frameWidth: 146,
    frameHeight: 168,
    density: WORLD_ART_DENSITY,
    anims: [
      { name: 'skid', frames: 10, frameRate: 10 / 0.3, repeat: 0, width: 144, height: 48 },
      ...[1, 2, 3].flatMap((step) => [
        ...['slash_', 'air_slash_'].map((prefix) => ({
          name: prefix + step, frames: step === 3 ? 12 : 10,
          frameRate: step === 3 ? 12 / 0.335 : 10 / 0.185, repeat: 0,
        })),
        { name: 'spark_' + step, frames: 8, frameRate: 8 / 0.1952, repeat: 0, width: 130, height: 130 },
      ]),
    ],
  },
  densify(
    {
      ...sprite('spirits', 'spirits'),
      frameWidth: 32,
      frameHeight: 32,
      ...spiritFrames(SPIRIT_KEYS.filter((k) => spiritAtlasKey(k) === 'spirits')),
    },
    WORLD_ART_DENSITY,
  ),
  {
    key: 'spirits_hd',
    png: 'assets/sprites/spirits/hd/spirits.png',
    json: 'assets/sprites/spirits/hd/spirits.json',
    frameWidth: 96,
    frameHeight: 96,
    density: WORLD_ART_DENSITY,
    ...spiritFrames(HD_SPIRIT_KEYS),
  },
  densify(
    {
      ...sprite('objects', 'objects'),
      frameWidth: 16,
      frameHeight: 16,
      anims: [
        { name: 'burnable_vine_idle', frames: 1, frameRate: 1, repeat: 0 },
        { name: 'burnable_vine_burn', frames: 6, frameRate: 12, repeat: 0 },
        { name: 'wooden_crate_idle', frames: 1, frameRate: 1, repeat: 0 },
        { name: 'wooden_crate_burn', frames: 6, frameRate: 12, repeat: 0 },
        { name: 'torch_unlit', frames: 1, frameRate: 1, repeat: 0, height: 32 },
        { name: 'torch_lit', frames: 4, frameRate: 10, repeat: -1, height: 32 },
        { name: 'ice_block_idle', frames: 1, frameRate: 1, repeat: 0 },
        { name: 'ice_block_melt', frames: 5, frameRate: 12, repeat: 0 },
        { name: 'water_surface_water', frames: 4, frameRate: 6, repeat: -1 },
        { name: 'water_surface_frozen', frames: 1, frameRate: 1, repeat: 0 },
        { name: 'magic_seed_seed', frames: 1, frameRate: 1, repeat: 0, height: 64 },
        { name: 'magic_seed_grow', frames: 8, frameRate: 12, repeat: 0, height: 64 },
        { name: 'magic_seed_grown', frames: 1, frameRate: 1, repeat: 0, height: 64 },
        { name: 'windmill_idle', frames: 1, frameRate: 1, repeat: 0, width: 48, height: 48 },
        { name: 'windmill_spin', frames: 8, frameRate: 14, repeat: -1, width: 48, height: 48 },
        { name: 'cracked_wall_idle', frames: 1, frameRate: 1, repeat: 0, width: 32, height: 32 },
        { name: 'cracked_wall_break', frames: 6, frameRate: 14, repeat: 0, width: 32, height: 32 },
        { name: 'pressure_plate_up', frames: 1, frameRate: 1, repeat: 0, width: 32, height: 8 },
        { name: 'pressure_plate_down', frames: 1, frameRate: 1, repeat: 0, width: 32, height: 8 },
        { name: 'gate_door_closed', frames: 1, frameRate: 1, repeat: 0, width: 32, height: 48 },
        { name: 'gate_door_open', frames: 6, frameRate: 12, repeat: 0, width: 32, height: 48 },
      ],
    },
    WORLD_ART_DENSITY,
  ),
  densify(
    {
      ...sprite('enemies', 'enemies_w1'),
      frameWidth: 32,
      frameHeight: 32,
      anims: [
        { name: 'moss_slime_idle', frames: 4, frameRate: 6, repeat: -1 },
        { name: 'moss_slime_move', frames: 6, frameRate: 8, repeat: -1 },
        { name: 'moss_slime_hurt', frames: 2, frameRate: 10, repeat: 0 },
        { name: 'moss_slime_death', frames: 5, frameRate: 12, repeat: 0 },
        { name: 'leaf_wisp_fly', frames: 6, frameRate: 10, repeat: -1 },
        { name: 'leaf_wisp_dive', frames: 3, frameRate: 12, repeat: -1 },
        { name: 'leaf_wisp_hurt', frames: 2, frameRate: 10, repeat: 0 },
        { name: 'leaf_wisp_death', frames: 5, frameRate: 12, repeat: 0 },
        { name: 'thorn_beetle_walk', frames: 6, frameRate: 8, repeat: -1 },
        { name: 'thorn_beetle_flipped', frames: 4, frameRate: 8, repeat: -1 },
        { name: 'thorn_beetle_hurt', frames: 2, frameRate: 10, repeat: 0 },
        { name: 'thorn_beetle_death', frames: 5, frameRate: 12, repeat: 0 },
      ],
    },
    WORLD_ART_DENSITY,
  ),
  densify(
    {
      ...sprite('bosses', 'boss_bramble_king'),
      frameWidth: 192,
      frameHeight: 192,
      anims: [
        { name: 'idle', frames: 6, frameRate: 6, repeat: -1 },
        { name: 'vine_attack', frames: 8, frameRate: 12, repeat: 0 },
        { name: 'roar', frames: 6, frameRate: 8, repeat: 0 },
        { name: 'weak_exposed', frames: 4, frameRate: 8, repeat: -1 },
        { name: 'hurt', frames: 2, frameRate: 10, repeat: 0 },
        { name: 'death', frames: 10, frameRate: 10, repeat: 0 },
        { name: 'vine_whip', frames: 6, frameRate: 12, repeat: -1, width: 64, height: 16 },
        { name: 'vine_shield_idle', frames: 1, frameRate: 1, repeat: 0, width: 32, height: 32 },
        { name: 'vine_shield_burn', frames: 6, frameRate: 12, repeat: 0, width: 32, height: 32 },
        { name: 'thorn_seed', frames: 2, frameRate: 8, repeat: -1, width: 16, height: 16 },
      ],
    },
    WORLD_ART_DENSITY,
  ),
  densify(
    {
      ...sprite('items', 'items'),
      frameWidth: 16,
      frameHeight: 16,
      anims: [
        { name: 'coin_spin', frames: 6, frameRate: 10, repeat: -1, width: 12, height: 12 },
        { name: 'heart_fruit_bob', frames: 4, frameRate: 6, repeat: -1 },
        { name: 'spirit_shard_shine', frames: 6, frameRate: 10, repeat: -1 },
        { name: 'spirit_orb_pulse', frames: 4, frameRate: 8, repeat: -1 },
        { name: 'oneup_feather_float', frames: 4, frameRate: 8, repeat: -1 },
        { name: 'checkpoint_shrine_unlit', frames: 1, frameRate: 1, repeat: 0, width: 32, height: 48 },
        { name: 'checkpoint_shrine_lighting', frames: 6, frameRate: 12, repeat: 0, width: 32, height: 48 },
        { name: 'checkpoint_shrine_lit', frames: 4, frameRate: 8, repeat: -1, width: 32, height: 48 },
        { name: 'goal_flag_wave', frames: 6, frameRate: 8, repeat: -1, width: 32, height: 64 },
      ],
    },
    WORLD_ART_DENSITY,
  ),
  densify(
    {
      ...sprite('fx', 'fx'),
      frameWidth: 32,
      frameHeight: 32,
      anims: [
        { name: 'slash_1', frames: 3, frameRate: 20, repeat: 0 },
        { name: 'slash_2', frames: 3, frameRate: 20, repeat: 0 },
        { name: 'slash_3', frames: 3, frameRate: 20, repeat: 0 },
        { name: 'hit_spark', frames: 4, frameRate: 20, repeat: 0, width: 16, height: 16 },
        { name: 'poof', frames: 6, frameRate: 16, repeat: 0 },
        { name: 'fireball', frames: 8, frameRate: 24, repeat: -1, width: 16, height: 16 },
        { name: 'fire_tail', frames: 8, frameRate: 24, repeat: -1, height: 16 },
        { name: 'fire_burst', frames: 10, frameRate: 10 / 0.375, repeat: 0, width: 112 / 3, height: 112 / 3 },
        { name: 'burn_status', frames: 8, frameRate: 16, repeat: -1, width: 64 / 3, height: 64 / 3 },
        { name: 'water_bubble', frames: 8, frameRate: 20, repeat: -1, width: 16, height: 16 },
        { name: 'water_bounce', frames: 10, frameRate: 10 / 0.26, repeat: 0, width: 24, height: 24 },
        { name: 'water_splash', frames: 10, frameRate: 32, repeat: 0, width: 112 / 3, height: 112 / 3 },
        { name: 'freeze_overlay', frames: 6, frameRate: 31, repeat: 0 },
        { name: 'freeze_shatter', frames: 10, frameRate: 10 / 0.36, repeat: 0, width: 112 / 3, height: 112 / 3 },
        { name: 'double_jump_wind', frames: 8, frameRate: 8 / 0.36, repeat: 0, width: 48, height: 80 / 3 },
        { name: 'wind_wave', frames: 12, frameRate: 32, repeat: 0, width: 72, height: 44 },
        { name: 'dash_trail', frames: 12, frameRate: 12 / 0.27, repeat: 0, width: 224 / 3, height: 128 / 3 },
        { name: 'glide_wind', frames: 24, frameRate: 20, repeat: -1, width: 176 / 3, height: 56 },
        { name: 'glide_leaves', frames: 24, frameRate: 20, repeat: -1, width: 176 / 3, height: 56 },
        { name: 'landing_dust', frames: 6, frameRate: 25, repeat: 0, width: 56, height: 40 / 3 },
        { name: 'ground_slam_wave', frames: 6, frameRate: 1 / 0.055, repeat: 0, width: 96, height: 88 / 3 },
        { name: 'stone_shield_appear', frames: 8, frameRate: 32, repeat: 0, width: 80 / 3, height: 124 / 3 },
        { name: 'stone_shield_idle', frames: 8, frameRate: 1000 / 85, repeat: -1, width: 80 / 3, height: 124 / 3 },
        { name: 'stone_shield_break', frames: 10, frameRate: 1000 / 35, repeat: 0, width: 148 / 3, height: 50 },
        { name: 'earth_crack', frames: 10, frameRate: 1000 / 38, repeat: 0, width: 224 / 3, height: 80 / 3 },
        { name: 'earth_block_appear', frames: 10, frameRate: 1000 / 32, repeat: 0 },
        { name: 'earth_block_idle', frames: 1, frameRate: 1, repeat: 0 },
        { name: 'earth_block_crumble', frames: 4, frameRate: 14, repeat: 0 },
        { name: 'checkpoint_spark', frames: 5, frameRate: 12, repeat: 0, width: 16, height: 16 },
        ...ELEMENT_KEYS.map((el) => ({
          name: `element_switch_aura_${el}`,
          frames: 5,
          frameRate: 16,
          repeat: 0,
          height: 48,
        })),
      ],
    },
    WORLD_ART_DENSITY,
  ),
  densify(
    {
      key: 'ui',
      png: 'assets/ui/ui.png',
      json: 'assets/ui/ui.json',
      frameWidth: 16,
      frameHeight: 16,
      anims: [],
      stills: [
        { name: 'heart_full' },
        { name: 'heart_empty' },
        { name: 'energy_bar_frame', width: 96, height: 12 },
        { name: 'energy_bar_fill_normal', width: 92, height: 8 },
        { name: 'energy_bar_fill_flash', width: 92, height: 8 },
        { name: 'element_icon_fire_normal', width: 24, height: 24 },
        { name: 'element_icon_fire_locked', width: 24, height: 24 },
        { name: 'element_icon_water_normal', width: 24, height: 24 },
        { name: 'element_icon_water_locked', width: 24, height: 24 },
        { name: 'element_icon_wind_normal', width: 24, height: 24 },
        { name: 'element_icon_wind_locked', width: 24, height: 24 },
        { name: 'element_icon_earth_normal', width: 24, height: 24 },
        { name: 'element_icon_earth_locked', width: 24, height: 24 },
        { name: 'element_slot_select', width: 28, height: 28 },
        { name: 'lives_icon' },
        { name: 'coin_icon', width: 12, height: 12 },
        { name: 'boss_bar_frame', width: 240, height: 12 },
        { name: 'boss_bar_fill', width: 236, height: 8 },
        { name: 'world_map_node_locked' },
        { name: 'world_map_node_open' },
        { name: 'world_map_node_cleared' },
        // กล่องเมนูแบบ 9-slice ขอบ 16 px (ART_HANDOFF.md หัวข้อ 7)
        { name: 'panel_9slice', width: 48, height: 48 },
        { name: 'button_normal', width: 96, height: 24 },
        { name: 'button_hover', width: 96, height: 24 },
        { name: 'button_pressed', width: 96, height: 24 },
        { name: 'cursor_arrow', width: 8, height: 8 },
        // Stage Select (Phase E): หมุดเลือกด่าน, วงแหวนโฟกัส, Spirit Shard ต่อ slot
        { name: 'stage_aclaire_pin', width: 33, height: 42 },
        { name: 'stage_focus_ring', width: 40, height: 28 },
        { name: 'stage_shard_empty', width: 8, height: 10 },
        { name: 'stage_shard_collected', width: 8, height: 10 },
        // HUD แบบรูปเอแคลร์ (Phase E): เปลวตามธาตุ, กรอบหน้า, เกจ HP / Spirit Energy
        ...ELEMENT_KEYS.map((el) => ({ name: `hud_flame_${el}`, width: 164, height: 74 })),
        { name: 'hud_portrait_frame', width: 164, height: 74 },
        { name: 'hud_fill_hp', width: 76, height: 8 },
        { name: 'hud_fill_spirit', width: 76, height: 8 },
        { name: 'hud_fill_denied', width: 76, height: 8 },
      ],
    },
    UI_ART_DENSITY,
  ),
];

/** ชื่อ frame ตาม ART_HANDOFF.md หัวข้อ 3.6: <anim>_<NNN> */
export function frameName(anim: string, index: number): string {
  return `${anim}_${String(index).padStart(3, '0')}`;
}

/** Animation key ที่ใช้ในเกม: <atlas>_<anim> */
export function animKey(atlas: string, anim: string): string {
  return `${atlas}_${anim}`;
}

export function findAtlas(key: string): AtlasDef {
  const atlas = ATLASES.find((a) => a.key === key);
  if (!atlas) throw new Error(`Unknown atlas "${key}"`);
  return atlas;
}
