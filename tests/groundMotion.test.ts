import { describe, expect, it } from 'vitest';
import { GroundMotion, swordClip } from '../src/core/GroundMotion';
import { findAtlas } from '../src/assets/manifest';

describe('ground movement transitions', () => {
  it('brakes once and goes idle after the last frame', () => {
    const m = new GroundMotion();
    expect(m.update(1, false, true)).toBeUndefined();
    expect(m.update(0, false, true)).toBe('run_stop');
    expect(m.update(0, false, true)).toBe('run_stop');
    expect(m.update(0, false, false)).toBeUndefined();
    expect(m.update(-1, false, true)).toBeUndefined();
  });

  it.each([-1, 1])('turns from direction %i with or without a neutral tick', (dir) => {
    for (const neutral of [false, true]) {
      const m = new GroundMotion();
      m.update(dir, false, true);
      if (neutral) m.update(0, false, true);
      expect(m.update(-dir, false, true)).toBe('turn_around');
      expect(m.update(-dir, false, false)).toBeUndefined();
      expect(m.update(-dir, false, true)).toBeUndefined();
    }
  });

  it('prioritizes the ledge, balances once and lets input interrupt it', () => {
    const m = new GroundMotion();
    m.update(1, false, true);
    m.update(0, false, true);
    expect(m.update(0, true, true)).toBe('edge_balance');
    expect(m.update(0, true, false)).toBeUndefined();
    expect(m.update(0, true, true)).toBeUndefined();
    m.update(0, false, true);
    expect(m.update(0, true, true)).toBe('edge_balance');
    expect(m.update(-1, false, true)).toBeUndefined();
    m.reset();
    expect(m.update(0, false, true)).toBeUndefined();
  });

  it('retains the preview timing', () => {
    const clips = findAtlas('motion').anims;
    const edge = clips.find((c) => c.name === 'edge_balance')!;
    expect(edge.frameDurations).toHaveLength(edge.frames);
    expect(edge.frameDurations!.reduce((a, b) => a + b, 0)).toBe(1095);
    for (const [name, ms] of [['run_stop', 240], ['turn_around', 168]] as const) {
      const clip = clips.find((c) => c.name === name)!;
      expect(clip.frames * 1000 / clip.frameRate).toBeCloseTo(ms);
    }
  });
});

it('selects each sword pose and slash at the beginning of that combo step', () => {
  for (const step of [0, 1, 2]) {
    for (const air of [false, true]) {
      const name = swordClip(step, air);
      const prefix = air ? 'air_' : '';
      expect(name).toBe(air && step === 0 ? 'air_attack' : prefix + 'attack_' + (step + 1));
      const bank = findAtlas(air && step > 0 ? 'motion' : 'player');
      expect(bank.anims.find((a) => a.name === name)?.frames).toBe(step === 2 ? 10 : 8);
      const fx = findAtlas('sword').anims;
      expect(fx.find((a) => a.name === prefix + 'slash_' + (step + 1))?.frames).toBe(step === 2 ? 12 : 10);
      expect(fx.find((a) => a.name === 'spark_' + (step + 1))?.frames).toBe(8);
    }
  }
});
