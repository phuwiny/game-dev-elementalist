import { describe, expect, it } from 'vitest';
import { Progress } from '../src/core/Progress';
import {
  defaultStage,
  findStage,
  flatStages,
  isPlayable,
  shardSlots,
  stageNodeX,
  stageState,
  stepStage,
  switchWorld,
  worldShards,
} from '../src/core/StageSelect';
import { ADVENTURE_LEVELS, ADVENTURE_ORDER, WORLDS } from '../src/levels';

const fresh = () => new Progress(ADVENTURE_ORDER);

describe('WORLDS catalogue', () => {
  it('has 5 worlds with 14 stages (3/3/3/3/2)', () => {
    expect(WORLDS.map((w) => w.stages.length)).toEqual([3, 3, 3, 3, 2]);
    expect(flatStages(WORLDS)).toHaveLength(14);
    expect(WORLDS.map((w) => w.name)).toEqual(['Ember Woods', 'Tidal Caverns', 'Sky Cliffs', 'Stone Citadel', 'Spirit Sanctum']);
  });

  it('links every adventure level exactly once, in order', () => {
    const linked = WORLDS.flatMap((w) => w.stages.map((s) => s.level)).filter((l): l is string => l !== undefined);
    expect(linked).toEqual(ADVENTURE_LEVELS.map((l) => l.key));
  });

  it('stage codes follow world-stage numbering', () => {
    WORLDS.forEach((w) => w.stages.forEach((s, i) => expect(s.code).toBe(`${w.index}-${i + 1}`)));
  });
});

describe('node layout', () => {
  it('uses x = 110/320/530 for three stages and 198/442 for two', () => {
    expect([0, 1, 2].map((i) => stageNodeX(i, 3))).toEqual([110, 320, 530]);
    expect([0, 1].map((i) => stageNodeX(i, 2))).toEqual([198, 442]);
    expect(() => stageNodeX(3, 3)).toThrow();
  });
});

describe('stage state', () => {
  it('fresh save: only 1-1 is open and playable, stages without data stay locked', () => {
    const p = fresh();
    const states = WORLDS.flatMap((w) => w.stages.map((s) => stageState(s, p)));
    expect(states).toEqual(['open', ...Array(13).fill('locked')]);
    expect(WORLDS.flatMap((w) => w.stages.filter((s) => isPlayable(s, p)).map((s) => s.code))).toEqual(['1-1']);
  });

  it('clearing a stage marks it cleared and opens the next one', () => {
    const p = fresh();
    p.markCleared('w1_1');
    expect(WORLDS[0].stages.map((s) => stageState(s, p))).toEqual(['cleared', 'open', 'locked']);
    expect(isPlayable(WORLDS[0].stages[0], p)).toBe(true);
  });

  it('opens only 2-1 after clearing Bramble Hollow', () => {
    const p = fresh();
    const tidal = WORLDS[1];
    p.markCleared('w1_1');
    p.markCleared('w1_2');
    expect(isPlayable(tidal.stages[0], p)).toBe(false);
    p.markCleared('w1_3');
    expect(tidal.stages.map(s => stageState(s, p))).toEqual(['open', 'locked', 'locked']);
    expect(defaultStage(WORLDS, p)).toEqual({ world: 1, stage: 0 });
    p.markCleared('w2_1');
    expect(tidal.stages.map(s => stageState(s, p))).toEqual(['cleared', 'open', 'locked']);
    expect(defaultStage(WORLDS, p)).toEqual({ world: 1, stage: 1 });
    expect(worldShards(tidal, p, 3)).toEqual({ have: 0, total: 0 });
  });
});

describe('shards', () => {
  it('shows the real collected slots, not just a count', () => {
    const p = fresh();
    p.addShards('w1_1', [0, 2]);
    expect(shardSlots(WORLDS[0].stages[0], p, 3)).toEqual([true, false, true]);
    expect(shardSlots(WORLDS[1].stages[0], p, 3)).toEqual([false, false, false]);
  });

  it('totals per world are /9 or /6', () => {
    const p = fresh();
    p.addShards('w1_1', [0, 1, 2]);
    p.addShards('w1_3', [1]);
    expect(worldShards(WORLDS[0], p, 3)).toEqual({ have: 4, total: 9 });
    expect(worldShards(WORLDS[4], p, 3)).toEqual({ have: 0, total: 6 });
  });
});

describe('navigation', () => {
  it('LEFT/RIGHT walks all 14 stages across worlds and stops at both ends', () => {
    let at = { world: 0, stage: 0 };
    const seen = [WORLDS[at.world].stages[at.stage].code];
    for (let i = 0; i < 15; i += 1) {
      at = stepStage(WORLDS, at, 1);
      seen.push(WORLDS[at.world].stages[at.stage].code);
    }
    expect([...new Set(seen)]).toHaveLength(14);
    expect(seen[seen.length - 1]).toBe('5-2');
    expect(stepStage(WORLDS, { world: 0, stage: 0 }, -1)).toEqual({ world: 0, stage: 0 });
    expect(stepStage(WORLDS, { world: 1, stage: 0 }, -1)).toEqual({ world: 0, stage: 2 });
  });

  it('switching worlds keeps the stage index, clamped to the new world', () => {
    expect(switchWorld(WORLDS, { world: 0, stage: 2 }, 4)).toEqual({ world: 4, stage: 1 });
    expect(switchWorld(WORLDS, { world: 4, stage: 1 }, 3)).toEqual({ world: 3, stage: 1 });
    expect(switchWorld(WORLDS, { world: 0, stage: 0 }, 9)).toEqual({ world: 4, stage: 0 });
  });

  it('focus returns to the stage that was played', () => {
    expect(findStage(WORLDS, 'w1_3')).toEqual({ world: 0, stage: 2 });
    expect(findStage(WORLDS, 'lab')).toBeNull();
    expect(findStage(WORLDS, undefined)).toBeNull();
  });

  it('default selection is the latest playable stage', () => {
    const p = fresh();
    expect(defaultStage(WORLDS, p)).toEqual({ world: 0, stage: 0 });
    p.markCleared('w1_1');
    expect(defaultStage(WORLDS, p)).toEqual({ world: 0, stage: 1 });
    ADVENTURE_ORDER.slice(0, -1).forEach((k) => p.markCleared(k));
    expect(defaultStage(WORLDS, p)).toEqual({ world: 1, stage: 2 });
    p.markCleared('w2_3');
    expect(defaultStage(WORLDS, p)).toEqual({ world: 1, stage: 2 });
  });
});
