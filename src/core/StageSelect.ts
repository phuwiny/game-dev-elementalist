/**
 * Stage Select (GDD หัวข้อ 8, art/reports/phase_e.md): 5 โลก รวม 14 ด่าน (3/3/3/3/2)
 * ด่านที่ยังไม่มีข้อมูลในเกม (ไม่มี level key) เปิดดูบนแผนที่ได้ แต่เข้าเล่นไม่ได้
 * logic ในไฟล์นี้ไม่ใช้ Phaser: WorldMapScene เรียกใช้และ tests/stageSelect.test.ts ทดสอบ
 */

export interface StageDef {
  /** เลขด่านแบบที่แสดงบนแผนที่ เช่น '1-2' */
  code: string;
  /** ชื่อด่าน (ด่านที่ยังไม่ออกแบบไม่มีชื่อ) */
  name?: string;
  /** key ของด่านใน ADVENTURE_LEVELS ถ้าด่านนี้มีข้อมูลในเกมแล้ว */
  level?: string;
  /** ชื่อบอสถ้าเป็นด่านบอส */
  boss?: string;
}

export interface WorldDef {
  /** เลขโลก 1–5 */
  index: number;
  name: string;
  /** Override the normal quota for worlds without collectible shards yet. */
  shardsPerStage?: number;
  stages: readonly StageDef[];
}

export type StageState = 'locked' | 'open' | 'cleared';

/** ส่วนของ Progress ที่ Stage Select ใช้ (ทดสอบได้โดยไม่ต้องสร้างเซฟ) */
export interface StageProgress {
  isUnlocked(level: string): boolean;
  isCleared(level: string): boolean;
  collectedShards(level: string): number[];
}

/** ตำแหน่งบนจอ logical 640×360 ตามภาพอ้างอิง art/mockups/2026-12-08_stage_select_production.png */
export const STAGE_LAYOUT = {
  /** เส้นทางและจุดกึ่งกลางของวงแหวน */
  pathY: 178,
  /** ปลายหมุดอยู่เหนือจุดกึ่งกลางวงแหวนเท่านี้ (origin 0.5, 1) */
  pinOffsetY: 12,
  labelY: 202,
  shardY: 222,
  shardSpacing: 11,
  infoY: 266,
} as const;

const NODE_X: Record<number, readonly number[]> = {
  1: [320],
  2: [198, 442],
  3: [110, 320, 530],
};

/** x ของจุดด่านลำดับ i ในโลกที่มี n ด่าน */
export function stageNodeX(i: number, n: number): number {
  const row = NODE_X[n];
  if (!row || i < 0 || i >= n) throw new Error(`No node layout for stage ${i} of ${n}`);
  return row[i];
}

/** สถานะวงแหวน: ด่านที่ไม่มีข้อมูลล็อกเสมอ */
export function stageState(stage: StageDef, progress: StageProgress): StageState {
  if (!stage.level) return 'locked';
  if (progress.isCleared(stage.level)) return 'cleared';
  return progress.isUnlocked(stage.level) ? 'open' : 'locked';
}

/** เข้าเล่นได้เฉพาะด่านที่มีข้อมูลและปลดล็อกแล้ว */
export function isPlayable(stage: StageDef, progress: StageProgress): boolean {
  return stage.level !== undefined && progress.isUnlocked(stage.level);
}

/** slot ของ Spirit Shard 3 ช่องตามเซฟ (true = เก็บแล้ว) */
export function shardSlots(stage: StageDef, progress: StageProgress, perStage: number): boolean[] {
  const got = new Set(stage.level ? progress.collectedShards(stage.level) : []);
  return Array.from({ length: perStage }, (_, i) => got.has(i));
}

/** Spirit Shard ที่เก็บแล้วในโลกนี้ / ทั้งหมดของโลก (3 ต่อด่าน รวมด่านที่ยังไม่มีข้อมูล) */
export function worldShards(world: WorldDef, progress: StageProgress, perStage: number): { have: number; total: number } {
  if (world.shardsPerStage === 0) return { have: 0, total: 0 };
  let have = 0;
  for (const s of world.stages) if (s.level) have += progress.collectedShards(s.level).length;
  return { have, total: world.stages.length * (world.shardsPerStage ?? perStage) };
}

/** ตำแหน่งของด่านใน Stage Select (โลก, ลำดับในโลก) */
export interface StageCursor {
  world: number;
  stage: number;
}

/** รายการด่านทั้งหมดเรียงต่อกันข้ามโลก (ใช้เลื่อนซ้ายขวาครบทุกจุด) */
export function flatStages(worlds: readonly WorldDef[]): StageCursor[] {
  return worlds.flatMap((w, wi) => w.stages.map((_, si) => ({ world: wi, stage: si })));
}

/** เลื่อนซ้าย/ขวาทีละด่าน ข้ามไปโลกถัดไปเมื่อสุดขอบ ไม่วนจากด่านสุดท้ายกลับด่านแรก */
export function stepStage(worlds: readonly WorldDef[], at: StageCursor, delta: number): StageCursor {
  const all = flatStages(worlds);
  const i = all.findIndex((c) => c.world === at.world && c.stage === at.stage);
  const next = Math.min(all.length - 1, Math.max(0, (i < 0 ? 0 : i) + delta));
  return all[next];
}

/** สลับโลก (ขึ้น/ลง หรือกดเลข) ด่านที่เลือกในโลกใหม่คือด่านลำดับเดิม หรือด่านสุดท้ายถ้าโลกใหม่มีด่านน้อยกว่า */
export function switchWorld(worlds: readonly WorldDef[], at: StageCursor, world: number): StageCursor {
  const w = Math.min(worlds.length - 1, Math.max(0, world));
  return { world: w, stage: Math.min(at.stage, worlds[w].stages.length - 1) };
}

/** หาด่านจาก level key (ใช้โฟกัสด่านเดิมตอนกลับจากการเล่น) */
export function findStage(worlds: readonly WorldDef[], level: string | undefined): StageCursor | null {
  if (!level) return null;
  for (let w = 0; w < worlds.length; w += 1) {
    const s = worlds[w].stages.findIndex((st) => st.level === level);
    if (s >= 0) return { world: w, stage: s };
  }
  return null;
}

/** ด่านเริ่มต้นเมื่อเปิด Stage Select โดยไม่มีด่านที่ส่งมา: ด่านสุดท้ายที่เปิดเล่นได้ */
export function defaultStage(worlds: readonly WorldDef[], progress: StageProgress): StageCursor {
  let last: StageCursor = { world: 0, stage: 0 };
  for (const c of flatStages(worlds)) if (isPlayable(worlds[c.world].stages[c.stage], progress)) last = c;
  return last;
}
