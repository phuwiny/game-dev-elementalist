import { describe, expect, it } from 'vitest';
import { SINGLE_JUMP_RULES, WATER_WORLD_RULES } from '../src/core/LevelLint';
import { ADVENTURE_LEVELS, levelMusic, levelRules, WORLD_RULES, WORLDS, worldOfLevel } from '../src/levels';

describe('per-world rules', () => {
  it('every world with a playable stage has rules', () => {
    for (const w of WORLDS) {
      if (w.stages.some((st) => st.level)) expect(WORLD_RULES[w.index], w.name).toBeDefined();
    }
  });

  it('every adventure level belongs to exactly one world', () => {
    for (const l of ADVENTURE_LEVELS) {
      expect(WORLDS.filter((w) => w.stages.some((st) => st.level === l.key))).toHaveLength(1);
    }
  });

  it('finds the world of a level', () => {
    expect(worldOfLevel('w1_1')?.index).toBe(1);
    expect(worldOfLevel('w1_3')?.index).toBe(1);
    expect(worldOfLevel('lab')).toBeUndefined();
  });

  it('World 1 uses single-jump lint and the world1 track', () => {
    expect(levelRules('w1_2').lint).toBe(SINGLE_JUMP_RULES);
    expect(levelMusic('w1_2')).toBe('world1');
  });

  it('World 2 stages use World 2 rules', () => {
    expect(worldOfLevel('w2_1')?.index).toBe(2);
    expect(levelRules('w2_1').lint).toBe(WATER_WORLD_RULES);
  });

  it('dev levels fall back to World 1 rules', () => {
    expect(levelRules('lab')).toBe(WORLD_RULES[1]);
    expect(levelMusic('graybox')).toBe('world1');
  });

  it('World 2 adds water and seed objects on top of World 1', () => {
    expect(WATER_WORLD_RULES.allowedObjects).toEqual([...SINGLE_JUMP_RULES.allowedObjects, 'water', 'seed']);
    expect(WATER_WORLD_RULES.maxPitTiles).toBe(SINGLE_JUMP_RULES.maxPitTiles);
  });
});
