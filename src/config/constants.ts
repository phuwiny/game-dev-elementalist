/** ค่าคงที่ที่ไม่ใช่ตัวเลขปรับสมดุล (ขนาดจอ, tile, key ของ scene) */

/** ขนาดจอแบบ logical ที่ใช้จัดตำแหน่งเมนูและ HUD */
export const GAME_WIDTH = 640;
export const GAME_HEIGHT = 360;
/**
 * 1 pixel ในด่าน = 1.5 pixel แบบ logical: tile 16 px แสดงเท่ากับ 24 px บนจอ 640×360
 * ฉาก ศัตรู และวัตถุจึงใหญ่ขึ้น 1.5 เท่าเทียบกับ Aclaire ที่ขนาดบนจอคงเดิม
 */
export const WORLD_SCALE = 1.5;
/** scale สูงสุดของ canvas เทียบกับ logical 640×360 (3840×2160) กันจอ 5K/8K วาด canvas ใหญ่เกินจำเป็น */
export const MAX_RENDER_SCALE = 6;
export const TILE_SIZE = 16;
/** พื้นผิวของ tile one-way อยู่ต่ำกว่าขอบบนของ tile กี่ pixel (ตามภาพสะพานไม้ใน tileset) */
export const ONE_WAY_DECK_OFFSET = 5;

export const SceneKey = {
  Boot: 'BootScene',
  Preload: 'PreloadScene',
  Title: 'TitleScene',
  WorldMap: 'WorldMapScene',
  Game: 'GameScene',
  UI: 'UIScene',
  Settings: 'SettingsScene',
  Gallery: 'GalleryScene',
  GameOver: 'GameOverScene',
  StageClear: 'StageClearScene',
} as const;
