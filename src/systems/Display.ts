import Phaser from 'phaser';
import { WORLD_SCALE } from '../config/constants';
import { computeLayout, loadDisplayMode, saveDisplayMode, type DisplayLayout, type DisplayMode } from '../core/Display';
import { SaveStore } from '../core/SaveStore';

/**
 * ความละเอียดของ canvas ตอนรัน (กติกาอยู่ใน src/core/Display.ts)
 * คำนวณใหม่เมื่อหน้าต่างเปลี่ยนขนาดหรือผู้เล่นเปลี่ยนโหมด ถ้า scale เปลี่ยนจะ resize canvas
 * แล้วส่ง DISPLAY_CHANGED ให้กล้องของแต่ละ scene ตั้ง zoom ใหม่ (ผ่าน onRenderScaleChanged)
 */

/** game.events.emit(DISPLAY_CHANGED, renderScale) */
export const DISPLAY_CHANGED = 'display-changed';

const RESIZE_DEBOUNCE_MS = 150;
const DPR_POLL_MS = 500;

let mode: DisplayMode = 'fill';
let current: DisplayLayout | null = null;

const lowres = (): boolean => new URLSearchParams(window.location.search).has('lowres');

function measure(): DisplayLayout {
  return computeLayout({
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
    devicePixelRatio: window.devicePixelRatio || 1,
    mode,
    lowres: lowres(),
  });
}

/** ระยะขอบที่วางกล่องกลางหน้าต่าง ปัดเป็น pixel จริงของจอเต็มหน่วย (ห้ามใช้ translate -50% ที่ได้ครึ่ง pixel แล้วภาพเบลอ) */
function centerOffset(free: number): number {
  const dpr = window.devicePixelRatio || 1;
  return Math.max(0, Math.floor((free * dpr) / 2)) / dpr;
}

/** ตั้งขนาดกล่อง #game: px พอดี canvas กลางหน้าต่าง (pixel-perfect) หรือเต็มหน้าต่าง */
function applyContainer(layout: DisplayLayout): void {
  const el = document.getElementById('game');
  if (!el) return;
  if (layout.cssWidth === null || layout.cssHeight === null) {
    el.style.width = '100%';
    el.style.height = '100%';
    el.style.marginLeft = '0';
    el.style.marginTop = '0';
    return;
  }
  el.style.width = `${layout.cssWidth}px`;
  el.style.height = `${layout.cssHeight}px`;
  el.style.marginLeft = `${centerOffset(window.innerWidth - layout.cssWidth)}px`;
  el.style.marginTop = `${centerOffset(window.innerHeight - layout.cssHeight)}px`;
}

/** เรียกก่อน new Phaser.Game: อ่านโหมดที่บันทึกไว้ คำนวณขนาด canvas และตั้งกล่อง #game */
export function initDisplay(): DisplayLayout {
  mode = loadDisplayMode(new SaveStore());
  current = measure();
  applyContainer(current);
  return current;
}

/**
 * fill: canvas ใหญ่กว่าจอแล้วให้ browser ย่อ ต้องย่อแบบ smooth ถ้าใช้ nearest pixel จะหนาไม่เท่ากันอีก
 * ตั้งเป็น inline style ทับค่าที่ Phaser ตั้งให้เองเมื่อ pixelArt (CSS ใน index.html แพ้ inline style)
 */
function applySmoothing(canvas: HTMLCanvasElement, layout: DisplayLayout): void {
  if (layout.smooth) Phaser.Display.Canvas.CanvasInterpolation.setBicubic(canvas);
  else Phaser.Display.Canvas.CanvasInterpolation.setCrisp(canvas);
}

function relayout(game: Phaser.Game): void {
  const next = measure();
  applyContainer(next);
  if (game.canvas) applySmoothing(game.canvas, next);
  const changed = next.renderScale !== current?.renderScale;
  current = next;
  if (changed) {
    // setGameSize ส่ง RESIZE ให้ CameraManager ปรับขนาดกล้องที่เต็ม canvas ก่อน แล้วค่อยตั้ง zoom
    game.scale.setGameSize(next.canvasWidth, next.canvasHeight);
    game.events.emit(DISPLAY_CHANGED, next.renderScale);
  }
  game.scale.refresh();
}

/**
 * ฟังการเปลี่ยนขนาดหน้าต่าง (รวม F11) และการเปลี่ยน devicePixelRatio
 * ลากหน้าต่างข้ามจอ Retina/จอธรรมดาบน macOS ขนาด CSS เท่าเดิม จึงไม่มี resize
 * ใช้การเช็ก dpr เป็นช่วงแทน matchMedia เพราะทดสอบ event ของ matchMedia ใน headless browser ไม่ได้
 */
export function attachDisplay(game: Phaser.Game): void {
  // Phaser ตั้ง crisp ให้ canvas ตอน boot จึงตั้งทับหลังจากนั้น
  const smoothing = (): void => {
    if (current && game.canvas) applySmoothing(game.canvas, current);
  };
  smoothing();
  game.events.once(Phaser.Core.Events.READY, smoothing);
  let timer: number | undefined;
  const schedule = (): void => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => relayout(game), RESIZE_DEBOUNCE_MS);
  };
  window.addEventListener('resize', schedule);
  let dpr = window.devicePixelRatio;
  window.setInterval(() => {
    if (window.devicePixelRatio === dpr) return;
    dpr = window.devicePixelRatio;
    schedule();
  }, DPR_POLL_MS);
}

/** scale ของ canvas เทียบกับพิกัด logical 640×360 */
export function renderScale(): number {
  return current?.renderScale ?? 2;
}

/** zoom ของกล้องในด่าน (1 pixel ในด่าน = WORLD_SCALE pixel logical) */
export function worldZoom(): number {
  return WORLD_SCALE * renderScale();
}

export function displayMode(): DisplayMode {
  return mode;
}

export function setDisplayMode(game: Phaser.Game, next: DisplayMode): void {
  mode = next;
  saveDisplayMode(new SaveStore(), next);
  relayout(game);
}

/** เรียก cb ทุกครั้งที่ scale เปลี่ยน ถอด listener เองเมื่อ scene ปิด */
export function onRenderScaleChanged(scene: Phaser.Scene, cb: (scale: number) => void): void {
  const events = scene.game.events;
  events.on(DISPLAY_CHANGED, cb);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => events.off(DISPLAY_CHANGED, cb));
}
