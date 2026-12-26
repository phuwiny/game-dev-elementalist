import { LAVA, MAGMA_SERPENT, SERPENT } from './lavaPrototype';
import { FROZEN_PASSAGE } from './frozenPassage';
import { ElementType } from '../core/Element';
import type { WorldDef } from '../core/StageSelect';
import { type LintRules, SINGLE_JUMP_RULES, WATER_WORLD_RULES } from '../core/LevelLint';
import type { MusicName } from '../assets/scores';
import { GRAYBOX_LEVEL } from './graybox';
import { FIRST_SEED } from './firstSeed';
import { LAB_LEVEL } from './lab';

export interface LevelDef {
  key: string;
  name: string;
  /** ด่าน ASCII (ด่านทดสอบ) */
  rows?: readonly string[];
  /** path ของ Tiled JSON ใต้ public/ (ด่านจริง) */
  map?: string;
  /** ภูตที่มีตั้งแต่เริ่มด่าน (ตามลำดับโลกใน GDD) */
  startSpirits?: readonly ElementType[];
  /** ชนิดบอสถ้าด่านมีบอส */
  boss?: 'bramble_king';
}

/** ด่านโหมดผจญภัยตามลำดับ (ปลดล็อกทีละด่าน) */
export const ADVENTURE_LEVELS: readonly LevelDef[] = [
  { key: 'w1_1', name: '1-1 Ember Trail', map: 'assets/maps/w1_1.json' },
  { key: 'w1_2', name: '1-2 Burning Canopy', map: 'assets/maps/w1_2.json', startSpirits: [ElementType.Fire] },
  {
    key: 'w1_3',
    name: '1-3 Bramble Hollow',
    map: 'assets/maps/w1_3.json',
    startSpirits: [ElementType.Fire],
    boss: 'bramble_king',
  },
  FIRST_SEED,
  FROZEN_PASSAGE,
  MAGMA_SERPENT,
];

/**
 * โลกทั้ง 5 ใน Stage Select (GDD หัวข้อ 3 ตารางโลก) รวม 14 ด่าน
 * ด่านที่มี `level` เข้าเล่นได้เมื่อปลดล็อก ด่านอื่นยังไม่มีข้อมูลในเกม แสดงบนแผนที่แบบล็อก
 */
export const WORLDS: readonly WorldDef[] = [
  {
    index: 1,
    name: 'Ember Woods',
    stages: [
      { code: '1-1', name: 'Ember Trail', level: 'w1_1' },
      { code: '1-2', name: 'Burning Canopy', level: 'w1_2' },
      { code: '1-3', name: 'Bramble Hollow', level: 'w1_3', boss: 'Bramble King' },
    ],
  },
  {
    index: 2,
    name: 'Tidal Caverns',
    shardsPerStage: 0,
    stages: [
      { code: '2-1', name: 'The First Seed', level: FIRST_SEED.key },
      { code: '2-2', name: 'Frozen Passage', level: FROZEN_PASSAGE.key },
      { code: '2-3', boss: SERPENT.name, level: MAGMA_SERPENT.key },
    ],
  },
  { index: 3, name: 'Sky Cliffs', stages: [{ code: '3-1' }, { code: '3-2' }, { code: '3-3', boss: 'Tempest Roc' }] },
  { index: 4, name: 'Stone Citadel', stages: [{ code: '4-1' }, { code: '4-2' }, { code: '4-3', boss: 'Moat Hydra' }] },
  { index: 5, name: 'Spirit Sanctum', stages: [{ code: '5-1' }, { code: '5-2', boss: 'Hollow Warden' }] },
];

/** ค่าต่อโลกที่ gameplay ใช้ (แยกจาก `WORLDS` ที่เป็นข้อมูลหน้า Stage Select) */
export interface WorldRules {
  /** เพลงของด่านในโลกนี้ */
  music: MusicName;
  /** กฎ LevelLint ของด่านในโลกนี้ (ตามธาตุที่ผู้เล่นมีและการเคลื่อนที่ที่ทำได้) */
  lint: LintRules;
}

/**
 * key = `WorldDef.index` โลกที่มีด่านเล่นได้ต้องมีค่าในตารางนี้ (tests/worlds.test.ts)
 * เพิ่มโลกถัดไปพร้อมด่านแรกของโลกนั้น เพราะกฎ lint ขึ้นกับธาตุที่ผู้เล่นมีในโลกนั้น
 */
export const WORLD_RULES: Readonly<Partial<Record<number, WorldRules>>> = {
  1: { music: 'world1', lint: SINGLE_JUMP_RULES },
  // ยังไม่มีแทร็กของโลก 2 ใช้เพลงโลก 1 ไปก่อน
  2: { music: 'world1', lint: WATER_WORLD_RULES },
};

/** ด่านทดสอบระหว่างพัฒนา */
export const DEV_LEVELS: readonly LevelDef[] = [
  { key: 'lab', name: 'Elements Lab (Phase 2)', rows: LAB_LEVEL },
  { key: 'graybox', name: 'Graybox (Phase 1)', rows: GRAYBOX_LEVEL },
];

export const LEVELS: readonly LevelDef[] = [...ADVENTURE_LEVELS, ...DEV_LEVELS, LAVA, SERPENT];

/** key ของ Tiled JSON ใน cache.json (PreloadScene โหลดไว้) */
export const mapCacheKey = (levelKey: string): string => `map:${levelKey}`;

export const ADVENTURE_ORDER: readonly string[] = ADVENTURE_LEVELS.map((l) => l.key);

export function findLevel(key: string | undefined): LevelDef {
  return LEVELS.find((l) => l.key === key) ?? ADVENTURE_LEVELS[0];
}

export function isAdventure(key: string): boolean {
  return ADVENTURE_ORDER.includes(key);
}

/** ด่านถัดไปในโหมดผจญภัย หรือ null ถ้าเป็นด่านสุดท้าย */
export function nextAdventureLevel(key: string): string | null {
  const i = ADVENTURE_ORDER.indexOf(key);
  return i >= 0 && i < ADVENTURE_ORDER.length - 1 ? ADVENTURE_ORDER[i + 1] : null;
}

/** โลกของด่านนี้ หรือ undefined ถ้าเป็นด่านทดสอบ */
export function worldOfLevel(key: string): WorldDef | undefined {
  return WORLDS.find((w) => w.stages.some((st) => st.level === key));
}

/** ค่าต่อโลกของด่านนี้ (ด่านทดสอบใช้ของโลก 1) */
export function levelRules(key: string): WorldRules {
  return WORLD_RULES[worldOfLevel(key)?.index ?? 1] ?? WORLD_RULES[1]!;
}

/** เพลงของด่าน */
export function levelMusic(key: string): MusicName {
  return levelRules(key).music;
}
