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
  it('fills a 1080p screen at scale 3', () =>
    expect(L(1920, 1080, 1, 'fill')).toEqual({ renderScale: 3, canvasWidth: 1920, canvasHeight: 1080, cssWidth: null, cssHeight: null }));
  it('keeps scale 2 for windows smaller than 1280×720', () => expect(L(1200, 900, 1, 'fill').renderScale).toBe(2));
  it('uses 6 on 4K and caps 8K at 6', () => {
    expect(L(3840, 2160, 1, 'fill').renderScale).toBe(6);
    expect(L(7680, 4320, 1, 'fill').renderScale).toBe(6);
  });
  it('counts device pixels: dpr 1.5 on a 1280×720 window gives 3', () => expect(L(1280, 720, 1.5, 'fill').renderScale).toBe(3));
  it('never returns 0 for a tiny window', () => expect(L(100, 50, 1, 'fill').renderScale).toBe(2));
});

describe('computeLayout: pixel-perfect', () => {
  it('drops to the even scale 2 on 1080p with 1:1 CSS size', () =>
    expect(L(1920, 1080, 1, 'pixel-perfect')).toEqual({ renderScale: 2, canvasWidth: 1280, canvasHeight: 720, cssWidth: 1280, cssHeight: 720 }));
  it('uses 4 on 1440p', () => expect(L(2560, 1440, 1, 'pixel-perfect').renderScale).toBe(4));
  it('caps at 6 on 8K', () => expect(L(7680, 4320, 1, 'pixel-perfect').renderScale).toBe(6));
  it('sizes CSS as canvas / dpr at dpr 1.25', () =>
    expect(L(1536, 864, 1.25, 'pixel-perfect')).toMatchObject({ renderScale: 2, cssWidth: 1024, cssHeight: 576 }));
  it('falls back to fill at 2 when the window is under 1280×720 device px', () =>
    expect(L(1000, 600, 1, 'pixel-perfect')).toMatchObject({ renderScale: 2, cssWidth: null, cssHeight: null }));
});

describe('computeLayout: lowres', () => {
  it('always renders 640×360', () =>
    expect(L(3840, 2160, 1, 'pixel-perfect', true)).toEqual({ renderScale: 1, canvasWidth: 640, canvasHeight: 360, cssWidth: null, cssHeight: null }));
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
