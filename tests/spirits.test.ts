import { companionCue } from '../src/core/companionCue';
import { describe, expect, it } from 'vitest';
import { ATLASES, SPIRIT_KEYS, findAtlas, spiritAtlasKey, textureScale } from '../src/assets/manifest';

describe('spirit atlases', () => {
  it('puts Valvaliz and Eathy in the density-2 atlas, Burnil and Wata in the 32px atlas', () => {
    expect(spiritAtlasKey('burnil')).toBe('spirits');
    expect(spiritAtlasKey('wata')).toBe('spirits');
    expect(spiritAtlasKey('valvaliz')).toBe('spirits_hd');
    expect(spiritAtlasKey('eathy')).toBe('spirits_hd');
  });

  it('shows every spirit at the same 32×32 in-game size', () => {
    for (const k of SPIRIT_KEYS) {
      const atlas = findAtlas(spiritAtlasKey(k));
      const scale = textureScale(atlas.key);
      expect(atlas.frameWidth * scale).toBe(32);
      expect(atlas.frameHeight * scale).toBe(32);
    }
    expect(findAtlas('spirits_hd')).toMatchObject({ frameWidth: 64, frameHeight: 64, density: 2 });
  });

  it('declares the idle, cast, four reactions and icon of each spirit exactly once', () => {
    const spiritAtlases = ATLASES.filter((a) => a.key === 'spirits' || a.key === 'spirits_hd');
    for (const k of SPIRIT_KEYS) {
      const owner = spiritAtlases.filter((a) => a.anims.some((d) => d.name.startsWith(`${k}_`)));
      expect(owner.map((a) => a.key)).toEqual([spiritAtlasKey(k)]);
      const anims = owner[0].anims.filter((d) => d.name.startsWith(`${k}_`));
      expect(anims).toEqual([
        { name: `${k}_idle`, frames: 6, frameRate: 8, repeat: -1 },
        { name: `${k}_cast`, frames: 8, frameRate: 24, repeat: 0 },
        ...['curious', 'cheer', 'surprise', 'worry'].map((action) => ({
          name: `${k}_${action}`, frames: 6, frameRate: 12, repeat: 0,
        })),
      ]);
      expect(owner[0].stills).toContainEqual({ name: `${k}_icon` });
    }
  });
});

describe('fire and water effects', () => {
  it('keeps flight loops separate from impact and status animations', () => {
    const clips = findAtlas('fx').anims;
    for (const name of ['fireball', 'fire_tail', 'water_bubble', 'burn_status']) {
      expect(clips).toContainEqual(expect.objectContaining({ name, frames: 8, repeat: -1 }));
    }
    for (const name of ['fire_burst', 'water_bounce', 'water_splash', 'freeze_shatter']) {
      expect(clips).toContainEqual(expect.objectContaining({ name, frames: 10, repeat: 0 }));
    }
    expect(clips).toContainEqual(expect.objectContaining({ name: 'freeze_overlay', frames: 6, repeat: 0 }));
  });
});

describe('wind and earth animation timing', () => {
  it('loops shield runes and walking only while guarding', () => {
    const player = findAtlas('player').anims;
    expect(player).toContainEqual({ name: 'guard_raise', frames: 4, frameRate: 20, repeat: 0 });
    expect(player).toContainEqual({ name: 'guard_walk', frames: 8, frameRate: 1000 / 70, repeat: -1 });
    const effects = findAtlas('fx').anims;
    for (const [name, frames, repeat] of [
      ['wind_wave', 12, 0], ['earth_crack', 10, 0], ['earth_block_appear', 10, 0],
      ['stone_shield_appear', 8, 0], ['stone_shield_idle', 8, -1], ['stone_shield_break', 10, 0],
    ]) {
      expect(effects).toContainEqual(expect.objectContaining({ name, frames, repeat }));
    }
  });
});

describe('companion cues', () => {
  it('uses the four idle windows and returns to rest when interrupted', () => {
    for (const start of [40, 80, 120]) {
      const reaction = start === 120 ? 'cheer' : 'curious';
      expect(companionCue(start - 1, false, false).action).toBe('idle');
      expect(companionCue(start, false, false).action).toBe(reaction);
      expect(companionCue(start + 9, false, false).action).toBe(reaction);
      expect(companionCue(start + 10, false, false).action).toBe('idle');
    }
    expect(companionCue(245, false, false).nod).toBeGreaterThan(0.95);
    expect(companionCue(-1, false, false)).toEqual({ action: 'idle', nod: 0 });
  });

  it('allows cast and surprise to finish before low HP takes precedence over idle', () => {
    expect(companionCue(120, true, true).action).toBeNull();
    expect(companionCue(120, true, false).action).toBe('worry');
    expect(companionCue(245, true, false).nod).toBe(0);
  });

  it('registers every player cast for 250 ms and the full one-shot victory', () => {
    const clips = findAtlas('player').anims;
    for (const name of ['cast', 'cast_water', 'cast_wind', 'cast_earth']) {
      expect(clips).toContainEqual({ name, frames: 12, frameRate: 48, repeat: 0 });
    }
    expect(clips).toContainEqual({ name: 'victory', frames: 16, frameRate: 12, repeat: 0 });
  });
});
