/**
 * กติกาเลือกความละเอียดของ canvas (ไม่พึ่ง Phaser และ DOM)
 * canvas เป็น scale เลขคู่ของพิกัด logical 640×360 นับจาก pixel จริงของจอ (CSS px × devicePixelRatio)
 * ฉากในด่านขยาย WORLD_SCALE 1.5 เท่า scale เลขคู่ทำให้ 1 pixel ในด่านเป็น pixel canvas เต็มจำนวน (สูงสุด 6)
 * - fill: scale เลขคู่ที่เล็กสุดซึ่งไม่ต่ำกว่าขนาดหน้าต่าง (ต่ำสุด 2) แล้วให้ browser ย่อ/ยืด canvas ให้เต็มหน้าต่างแบบ smooth
 *   เช่น 1080p วาด 2560×1440 แล้วย่อเหลือ 1920×1080 pixel ในด่านหนาเท่ากันทุกจุด (scale 3 จะได้ 4.5 = หนา 4 กับ 5 สลับกัน)
 * - pixel-perfect: scale เลขคู่ที่พอดีหน้าต่าง ไม่ยืด (1 pixel canvas = 1 pixel จอ) คมทุก pixel แต่มีขอบรอบภาพ
 */
import { GAME_HEIGHT, GAME_WIDTH, MAX_RENDER_SCALE } from '../config/constants';
import type { SaveStore } from './SaveStore';

export type DisplayMode = 'fill' | 'pixel-perfect';

/** ลำดับที่หน้า Settings วนเลือก */
export const DISPLAY_MODES: readonly DisplayMode[] = ['fill', 'pixel-perfect'];
export const DEFAULT_DISPLAY_MODE: DisplayMode = 'fill';
export const DISPLAY_SAVE_KEY = 'display';
export const DISPLAY_MODE_LABELS: Record<DisplayMode, string> = { fill: 'Fill', 'pixel-perfect': 'Pixel-perfect' };

/** scale ต่ำสุดเมื่อไม่ได้ใช้ ?lowres (ภาพ density 2 ยังแสดงครบทุก pixel) */
const MIN_RENDER_SCALE = 2;

export interface DisplayInput {
  viewportWidth: number;
  viewportHeight: number;
  devicePixelRatio: number;
  mode: DisplayMode;
  lowres: boolean;
}

export interface DisplayLayout {
  renderScale: number;
  canvasWidth: number;
  canvasHeight: number;
  /** ขนาด CSS ของกล่องเกม (px) null = เต็มหน้าต่างแล้วให้ Phaser.Scale.FIT ยืด */
  cssWidth: number | null;
  cssHeight: number | null;
  /** ให้ browser ขยาย/ย่อ canvas แบบ smooth (CSS image-rendering: auto) แทน nearest */
  smooth: boolean;
}

/** เผื่อทศนิยมของ devicePixelRatio (เช่น 1.25 × 1536 / 640) ไม่ให้ปัดขึ้นเป็นเลขคู่ถัดไปโดยไม่จำเป็น */
const SCALE_EPSILON = 1e-6;

export function computeLayout(input: DisplayInput): DisplayLayout {
  const dpr = input.devicePixelRatio > 0 ? input.devicePixelRatio : 1;
  const layout = (scale: number, exact: boolean, smooth: boolean): DisplayLayout => ({
    renderScale: scale,
    canvasWidth: GAME_WIDTH * scale,
    canvasHeight: GAME_HEIGHT * scale,
    cssWidth: exact ? (GAME_WIDTH * scale) / dpr : null,
    cssHeight: exact ? (GAME_HEIGHT * scale) / dpr : null,
    smooth,
  });
  if (input.lowres) return layout(1, false, false);

  // scale ของจอเทียบ 640×360 (ไม่ปัด)
  const screen = Math.min((input.viewportWidth * dpr) / GAME_WIDTH, (input.viewportHeight * dpr) / GAME_HEIGHT);
  if (input.mode === 'pixel-perfect') {
    const even = Math.min(MAX_RENDER_SCALE, 2 * Math.floor(screen / 2 + SCALE_EPSILON));
    if (even >= MIN_RENDER_SCALE) return layout(even, true, false);
  }
  const even = 2 * Math.ceil(screen / 2 - SCALE_EPSILON);
  return layout(Math.min(MAX_RENDER_SCALE, Math.max(MIN_RENDER_SCALE, even)), false, true);
}

export function loadDisplayMode(store: SaveStore): DisplayMode {
  const saved = store.load<unknown>(DISPLAY_SAVE_KEY, DEFAULT_DISPLAY_MODE);
  return DISPLAY_MODES.find((m) => m === saved) ?? DEFAULT_DISPLAY_MODE;
}

export function saveDisplayMode(store: SaveStore, mode: DisplayMode): boolean {
  return store.save(DISPLAY_SAVE_KEY, mode);
}
