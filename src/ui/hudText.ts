import Phaser from 'phaser';
import { HUD_FONT, setTextureDensity, textureDensity } from '../assets/manifest';
import { detectDensity } from '../core/Density';
import { PALETTE, hex } from '../assets/palette';
import { textStyle } from './text';

export type HudText = Phaser.GameObjects.BitmapText | Phaser.GameObjects.Text;

/** ความสูงของช่องตัวอักษรใน font_hud ที่ density 1 (ไฟล์ density 2 = 16) */
const CELL = 8;

/** density ของ font_hud จาก size ในไฟล์ BMFont (8 หรือ 16) เรียกหลังโหลด font (PreloadScene) */
export function measureHudFont(cache: Phaser.Cache.CacheManager): void {
  const font = cache.bitmapFont.get(HUD_FONT.key) as { data: { size: number } } | undefined;
  if (!font) return;
  const density = detectDensity(CELL, 1, font.data.size);
  if (density === null) console.warn(`[assets] ${HUD_FONT.key}: size ${font.data.size} is not a whole density of ${CELL}`);
  setTextureDensity(HUD_FONT.key, density ?? 1);
}

/** font_hud มีแต่ตัวพิมพ์ใหญ่: แปลงข้อความให้ตรงกับตัวอักษรที่มี */
export function hudString(text: string): string {
  return text.toUpperCase();
}

/**
 * ข้อความตัวเลขและคำสั้นๆ ของ HUD ด้วย bitmap font ของ Codex
 * - scale คือจำนวนเท่าของ pixel font (HUD ใช้ 2 = ช่องสูง 16 logical px, ในด่านใช้ 1 = 8 px ในด่าน)
 * - สีใช้ tint ทับตัวอักษรสีครีม พร้อมเงาสี outline 1 px ให้อ่านออกบนฉากหลัง
 * - ถ้า font โหลดไม่ได้ใช้ข้อความ font ระบบขนาดใกล้กันแทน
 */
export function addHudText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  color: string = PALETTE.highlight,
  scale = 2,
): HudText {
  if (scene.cache.bitmapFont.exists(HUD_FONT.key)) {
    // ขนาดและเงาเป็น pixel ของไฟล์ font แล้วย่อตาม density ให้ขนาดบนจอเท่าเดิม
    const d = textureDensity(HUD_FONT.key);
    return scene.add
      .bitmapText(x, y, HUD_FONT.key, hudString(text), CELL * d)
      .setScale(scale / d)
      .setTint(hex(color))
      .setDropShadow(d, d, hex(PALETTE.outline), 1);
  }
  return scene.add.text(x, y, text, { ...textStyle(Math.round(CELL * scale * 0.75), color) });
}

/** เปลี่ยนข้อความโดยแปลงตัวอักษรให้ตรงกับ font */
export function setHudText(t: HudText, text: string): HudText {
  return t instanceof Phaser.GameObjects.BitmapText ? t.setText(hudString(text)) : t.setText(text);
}
