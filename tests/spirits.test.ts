import { readFileSync } from 'node:fs';
import { ElementType as El } from '../src/core/Element';
import { brakePose, lookPose, SPIRIT_TIMING, SpiritMotion } from '../src/core/spiritMotion';
import { companionCue } from '../src/core/companionCue';
import { describe, expect, it } from 'vitest';
import { ATLASES, SPIRIT_KEYS, findAtlas, spiritAtlasKey, textureScale } from '../src/assets/manifest';

describe('spirit atlases', () => {
  it('keeps the original texture keys for each pair', () => {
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
    expect(findAtlas('spirits_hd')).toMatchObject({ frameWidth: 96, frameHeight: 96, density: 3 });
  });

  it('matches the shipped animation metadata and declares each clip once', () => {
    const json = JSON.parse(readFileSync('public/assets/animations.json', 'utf8'));
    const spiritAtlases = ATLASES.filter((a) => a.key === 'spirits' || a.key === 'spirits_hd');
    for (const k of SPIRIT_KEYS) {
      const owner = spiritAtlases.filter((a) => a.anims.some((d) => d.name.startsWith(`${k}_`)));
      expect(owner.map((a) => a.key)).toEqual([spiritAtlasKey(k)]);
      const anims = owner[0].anims.filter((d) => d.name.startsWith(`${k}_`));
      expect(anims).toHaveLength(11);
      for (const { name, frames, frameRate, repeat } of anims) {
        const atlas = owner[0].key;
        expect(json[atlas + '_' + name]).toEqual({ atlas, prefix: name + '_', frames, frameRate, repeat });
      }
      const fire = k === 'burnil';
      expect(anims.slice(0, 6).map(a => [a.name.slice(k.length + 1), a.frames])).toEqual([
        ['idle', fire ? 8 : 12], ['fly', 8], ['brake', fire ? 10 : 12],
        ['turn', fire ? 5 : 7], ['reply', fire ? 12 : 16], ['blink', 1],
      ]);
      expect(anims.slice(6)).toEqual([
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
  it('reserves Look for the arc and preserves Tilt, Stretch and Yawn', () => {
    expect(companionCue(43, false, false).action).toBe('idle');
    for (const start of [80, 120]) {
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

describe('Living Spirits', () => {
  for (const el of Object.values(El)) {
    const t = SPIRIT_TIMING[el];
    it(el + ' faces Aclaire, samples the reply in bounds and returns home', () => {
      expect(lookPose(el, t.launch)).toMatchObject({ x: 0, y: 0, reverse: false });
      expect(lookPose(el, 450)).toMatchObject({ reverse: true, reply: true });
      expect(lookPose(el, t.end - 1).frame).toBe(el === El.Fire ? 11 : 15);
      expect(lookPose(el, 1250)).toMatchObject({ x: 0, y: 0, reverse: false });
      const rest = brakePose(el, t.brake);
      expect(rest.x).toBeCloseTo(72);
      expect(rest.y).toBeCloseTo(0);
      expect(rest.mix).toBe(1);
    });
    it(el + ' finishes braking in early idle, once per sustained run', () => {
      const m = new SpiritMotion();
      m.update(300, el, 'player_run', -1, false, true);
      m.update(16, el, 'motion_run_stop', -1, false, true);
      expect(m.brake).toBe(0);
      m.update(t.brake - 1, el, 'player_idle', 100, false, true);
      expect(m.brake).toBe(t.brake - 1);
      m.update(1, el, 'player_idle', 101, false, true);
      expect(m.brake).toBe(-1);
      m.cancel();
      m.update(310, El.Wind, 'player_run', -1, false, true);
      m.update(10, El.Wind, 'motion_run_stop', -1, false, true);
      expect(m.brake).toBe(-1);
    });
  }

  it('does not brake on a tap, reversal, ledge or interrupted run', () => {
    const m = new SpiritMotion();
    for (const [run, clip, block] of [[299, 'motion_run_stop', false], [350, 'motion_turn_around', false],
      [500, 'motion_edge_balance', false], [310, 'motion_run_stop', true]] as const) {
      m.update(run, El.Fire, 'player_run', -1, false, true);
      m.update(16, El.Fire, clip, -1, block, true);
      expect(m.brake).toBe(-1);
    }
  });

  it('cancels without replaying a partial Look, observes shared cooldown, and needs screen space', () => {
    const m = new SpiritMotion();
    const tick = (ms: number, delta = 16, block = false, space = true) =>
      m.update(delta, El.Water, 'player_idle', ms, block, space);
    tick(4484);
    expect(tick(4500)).not.toBeNull();
    expect(tick(5100, 600, true)).toBeNull();
    expect(tick(5300, 200)).toBeNull();
    tick(0);
    expect(tick(4500, 4500)).toBeNull();
    tick(0, 3000);
    expect(tick(4500, 4500, false, false)).toBeNull();
    expect(tick(4550)).toBeNull();
    tick(0);
    expect(tick(4500, 4500)).not.toBeNull();
    expect(tick(6250, 1750)).toBeNull();
  });
});
