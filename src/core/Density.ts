/**
 * density ของภาพ = pixel ของไฟล์ต่อ 1 pixel ในเกม (ไม่พึ่ง Phaser)
 * - ภาพในด่านนับต่อ world px (1 world px = WORLD_SCALE logical px)
 * - ภาพ UI/HUD นับต่อ logical px
 * เป้าหมาย: 1 pixel ของไฟล์ = 0.5 logical px เท่ากันทุกภาพ (เท่า Aclaire) ART_HANDOFF.md หัวข้อ 3.0
 */

/** pixel ไฟล์ต่อ world px ของภาพในด่าน (0.5 logical px ต่อ pixel ไฟล์ ที่ WORLD_SCALE 1.5) */
export const WORLD_ART_DENSITY = 3;
/** pixel ไฟล์ต่อ logical px ของภาพ UI/HUD */
export const UI_ART_DENSITY = 2;
/** density สูงสุดที่ยอมรับจากไฟล์จริง */
export const MAX_DENSITY = 3;

/**
 * density ของไฟล์จริงจากขนาด frame: ขนาดจริง × density ที่ประกาศ ÷ ขนาดที่ประกาศ
 * ต้องได้จำนวนเต็ม 1..MAX_DENSITY ไม่งั้นคืน null (ไฟล์ขนาดผิดสเปก)
 * ใช้ให้ Codex วางไฟล์ความละเอียดใหม่แทนไฟล์เดิมได้ทีละชิ้นโดยไม่ต้องแก้ manifest
 */
export function detectDensity(declaredSize: number, declaredDensity: number, actualSize: number): number | null {
  if (declaredSize <= 0 || declaredDensity <= 0 || actualSize <= 0) return null;
  const density = (actualSize * declaredDensity) / declaredSize;
  if (!Number.isInteger(density) || density < 1 || density > MAX_DENSITY) return null;
  return density;
}

/** แปลงขนาดที่ประกาศไว้ที่ density หนึ่งไปเป็นขนาดที่อีก density */
export function scaleDensity(declaredSize: number, declaredDensity: number, density: number): number {
  return (declaredSize * density) / declaredDensity;
}

/** ขนาดสูงสุดของภาพ atlas หนึ่งหน้า (ART_HANDOFF.md หัวข้อ 3.0) ใหญ่กว่านี้ต้องแบ่งหน้าแบบ multipack */
export const MAX_ATLAS_PAGE = 4096;

/**
 * JSON ของ atlas แบบหลายหน้า (TexturePacker multipack: `{ textures: [{ image, frames }, ...] }`)
 * atlas ที่ density 3 ใหญ่เกินหน้าเดียวได้ (บอส 576×576 ต่อ frame) จึงต้องรองรับทั้งสองแบบใน path JSON เดิม
 */
export function isMultiAtlas(json: unknown): boolean {
  return typeof json === 'object' && json !== null && Array.isArray((json as { textures?: unknown }).textures);
}
