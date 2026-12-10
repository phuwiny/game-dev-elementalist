import { describe, expect, it } from 'vitest';
import { detectDensity, scaleDensity } from '../src/core/Density';

describe('detectDensity', () => {
  it('reads density 1 from an old file against a density 3 declaration', () => expect(detectDensity(96, 3, 32)).toBe(1));
  it('reads density 3 when the file matches the declaration', () => expect(detectDensity(48, 3, 48)).toBe(3));
  it('reads density 2 from spirits_hd (64 declared at 2)', () => expect(detectDensity(64, 2, 64)).toBe(2));
  it('reads density 3 from a new 96 px spirits_hd file', () => expect(detectDensity(64, 2, 96)).toBe(3));
  it('returns null for a size that is not a whole density', () => expect(detectDensity(48, 3, 20)).toBeNull());
  it('returns null above the maximum density', () => expect(detectDensity(16, 1, 64)).toBeNull());
  it('returns null for zero or negative sizes', () => {
    expect(detectDensity(0, 3, 16)).toBeNull();
    expect(detectDensity(48, 3, 0)).toBeNull();
  });
});

describe('scaleDensity', () => {
  it('converts a declared size to another density', () => expect(scaleDensity(96, 3, 1)).toBe(32));
  it('keeps the size at the declared density', () => expect(scaleDensity(64, 2, 2)).toBe(64));
});

import { ATLASES, setTextureDensity, textureDensity, textureScale } from '../src/assets/manifest';

const atlas = (key: string) => ATLASES.find((a) => a.key === key)!;

describe('manifest declares target density', () => {
  it('world atlases are declared at density 3 with 3× sizes', () => {
    expect(atlas('enemies_w1')).toMatchObject({ frameWidth: 96, frameHeight: 96, density: 3 });
    expect(atlas('boss_bramble_king')).toMatchObject({ frameWidth: 576, frameHeight: 576, density: 3 });
    expect(atlas('items').anims.find((a) => a.name === 'coin_spin')).toMatchObject({ width: 36, height: 36 });
    expect(atlas('spirits')).toMatchObject({ frameWidth: 96, frameHeight: 96, density: 3 });
  });
  it('Aclaire keeps her file size and is counted per world px', () => expect(atlas('player')).toMatchObject({ frameWidth: 96, frameHeight: 128, density: 3 }));
  it('spirits_hd keeps its current 64 px density 2 files', () => expect(atlas('spirits_hd')).toMatchObject({ frameWidth: 64, density: 2 }));
  it('ui is declared at density 2 per logical px', () => {
    expect(atlas('ui')).toMatchObject({ frameWidth: 32, frameHeight: 32, density: 2 });
  });
});

describe('textureScale follows the detected file density', () => {
  it('uses the declared density until a file is measured', () => expect(textureScale('objects')).toBeCloseTo(1 / 3));
  it('uses the measured density of an old file', () => {
    setTextureDensity('objects', 1);
    expect(textureDensity('objects')).toBe(1);
    expect(textureScale('objects')).toBe(1);
  });
  it('fill textures share the density of their atlas', () => {
    setTextureDensity('fx', 1);
    expect(textureScale('fx__fill')).toBe(1);
  });
  it('unknown keys are density 1', () => expect(textureScale('nope')).toBe(1));
});

import { isMultiAtlas } from '../src/core/Density';

describe('isMultiAtlas', () => {
  it('detects a TexturePacker multipack json (textures array)', () =>
    expect(isMultiAtlas({ textures: [{ image: 'boss-0.png', frames: [] }, { image: 'boss-1.png', frames: [] }] })).toBe(true));
  it('treats a single-page hash or array atlas as normal', () => {
    expect(isMultiAtlas({ frames: { idle_000: {} }, meta: {} })).toBe(false);
    expect(isMultiAtlas({ frames: [], meta: {} })).toBe(false);
  });
  it('is false for anything that is not an object', () => {
    expect(isMultiAtlas(null)).toBe(false);
    expect(isMultiAtlas('x')).toBe(false);
  });
});
