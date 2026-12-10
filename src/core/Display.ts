/**
 * กติกาเลือกความละเอียดของ canvas (ไม่พึ่ง Phaser และ DOM)
 * canvas เป็น scale จำนวนเต็มของพิกัด logical 640×360 นับจาก pixel จริงของจอ (CSS px × devicePixelRatio)
 * - fill: scale ใหญ่สุดที่พอดีหน้าต่าง (ต่ำสุด 2) แล้วยืดให้เต็มหน้าต่าง
 * - pixel-perfect: scale เลขคู่เท่านั้น ไม่ยืด (1 pixel canvas = 1 pixel จอ) tile ที่ WORLD_SCALE 1.5 จึงคมทุก pixel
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
}

export function computeLayout(input: DisplayInput): DisplayLayout {
  const dpr = input.devicePixelRatio > 0 ? input.devicePixelRatio : 1;
  const layout = (scale: number, exact: boolean): DisplayLayout => ({
    renderScale: scale,
    canvasWidth: GAME_WIDTH * scale,
    canvasHeight: GAME_HEIGHT * scale,
    cssWidth: exact ? (GAME_WIDTH * scale) / dpr : null,
    cssHeight: exact ? (GAME_HEIGHT * scale) / dpr : null,
  });
  if (input.lowres) return layout(1, false);

  const fit = Math.min(
    MAX_RENDER_SCALE,
    Math.floor(Math.min((input.viewportWidth * dpr) / GAME_WIDTH, (input.viewportHeight * dpr) / GAME_HEIGHT)),
  );
  if (input.mode === 'pixel-perfect') {
    const even = fit - (fit % 2);
    if (even >= MIN_RENDER_SCALE) return layout(even, true);
  }
  return layout(Math.max(MIN_RENDER_SCALE, fit), false);
}

export function loadDisplayMode(store: SaveStore): DisplayMode {
  const saved = store.load<unknown>(DISPLAY_SAVE_KEY, DEFAULT_DISPLAY_MODE);
  return DISPLAY_MODES.find((m) => m === saved) ?? DEFAULT_DISPLAY_MODE;
}

export function saveDisplayMode(store: SaveStore, mode: DisplayMode): boolean {
  return store.save(DISPLAY_SAVE_KEY, mode);
}
