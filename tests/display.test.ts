import { describe, expect, it } from 'vitest';
import { computeLayout, loadDisplayMode, saveDisplayMode, type DisplayMode } from '../src/core/Display';
import { SaveStatus } from '../src/core/SaveStatus';
import { SaveStore, type KeyValueStorage } from '../src/core/SaveStore';

const memory = (): KeyValueStorage & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
};

const L = (vw: number, vh: number, dpr: number, mode: DisplayMode, lowres = false) =>
  computeLayout({ viewportWidth: vw, viewportHeight: vh, devicePixelRatio: dpr, mode, lowres });

describe('computeLayout: fill', () => {
  // ฉากในด่านขยาย 1.5 เท่า scale ต้องเป็นเลขคู่ 1 pixel ในด่านจึงเป็น pixel canvas เต็มจำนวน
  // แล้วให้ browser ย่อ canvas ลงพอดีจอแบบ smooth (pixel หนาเท่ากันทุกจุด แทนที่จะหนา 4 กับ 5 สลับกัน)
  it('renders 1080p at the next even scale 4 and lets the browser scale it down smoothly', () =>
    expect(L(1920, 1080, 1, 'fill')).toEqual({ renderScale: 4, canvasWidth: 2560, canvasHeight: 1440, cssWidth: null, cssHeight: null, smooth: true }));
  it('keeps an exact even fit: 1440p at 4, 720p at 2', () => {
    expect(L(2560, 1440, 1, 'fill').renderScale).toBe(4);
    expect(L(1280, 720, 1, 'fill').renderScale).toBe(2);
  });
  it('rounds a laptop 1366×768 up to 4', () => expect(L(1366, 768, 1, 'fill').renderScale).toBe(4));
  it('keeps scale 2 for windows smaller than 1280×720', () => expect(L(1200, 900, 1, 'fill').renderScale).toBe(2));
  it('uses 6 on 4K and caps 8K at 6', () => {
    expect(L(3840, 2160, 1, 'fill').renderScale).toBe(6);
    expect(L(7680, 4320, 1, 'fill').renderScale).toBe(6);
  });
  it('counts device pixels: dpr 1.5 on a 1280×720 window gives 4', () => expect(L(1280, 720, 1.5, 'fill').renderScale).toBe(4));
  it('never returns an odd scale', () => {
    for (let w = 640; w <= 4000; w += 37) expect(L(w, w, 1, 'fill').renderScale % 2).toBe(0);
  });
  it('never returns 0 for a tiny window', () => expect(L(100, 50, 1, 'fill').renderScale).toBe(2));
});

describe('computeLayout: pixel-perfect', () => {
  it('drops to the even scale 2 on 1080p with 1:1 CSS size', () =>
    expect(L(1920, 1080, 1, 'pixel-perfect')).toEqual({ renderScale: 2, canvasWidth: 1280, canvasHeight: 720, cssWidth: 1280, cssHeight: 720, smooth: false }));
  it('uses 4 on 1440p', () => expect(L(2560, 1440, 1, 'pixel-perfect').renderScale).toBe(4));
  it('caps at 6 on 8K', () => expect(L(7680, 4320, 1, 'pixel-perfect').renderScale).toBe(6));
  it('sizes CSS as canvas / dpr at dpr 1.25', () =>
    expect(L(1536, 864, 1.25, 'pixel-perfect')).toMatchObject({ renderScale: 2, cssWidth: 1024, cssHeight: 576 }));
  it('falls back to fill at 2 when the window is under 1280×720 device px', () =>
    expect(L(1000, 600, 1, 'pixel-perfect')).toMatchObject({ renderScale: 2, cssWidth: null, cssHeight: null, smooth: true }));
});

describe('computeLayout: lowres', () => {
  it('always renders 640×360', () =>
    expect(L(3840, 2160, 1, 'pixel-perfect', true)).toEqual({ renderScale: 1, canvasWidth: 640, canvasHeight: 360, cssWidth: null, cssHeight: null, smooth: false }));
});

describe('display mode persistence', () => {
  it('defaults to fill when nothing is saved', () => expect(loadDisplayMode(new SaveStore(() => memory(), new SaveStatus()))).toBe('fill'));
  it('defaults to fill for an unknown value', () => {
    const m = memory();
    m.setItem('elemental-spirit:display', '"huge"');
    expect(loadDisplayMode(new SaveStore(() => m, new SaveStatus()))).toBe('fill');
  });
  it('defaults to fill when storage is unavailable', () => expect(loadDisplayMode(new SaveStore(() => null, new SaveStatus()))).toBe('fill'));
  it('loads back a saved pixel-perfect mode', () => {
    const store = new SaveStore(() => memory(), new SaveStatus());
    expect(saveDisplayMode(store, 'pixel-perfect')).toBe(true);
    expect(loadDisplayMode(store)).toBe('pixel-perfect');
  });
});
