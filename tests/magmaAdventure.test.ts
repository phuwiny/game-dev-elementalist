import { expect, it } from 'vitest';
import { ElementType } from '../src/core/Element';
import { Progress } from '../src/core/Progress';
import { SaveStore } from '../src/core/SaveStore';
import { isPlayable, stageState } from '../src/core/StageSelect';
import { ADVENTURE_ORDER, findLevel, nextAdventureLevel, WORLDS } from '../src/levels';
import { hasLava, isSerpentArena, MAGMA_SERPENT, SERPENT, LAVA } from '../src/levels/lavaPrototype';

const stage = WORLDS[1].stages[2];

it('opens the final Tidal Caverns stage only after Frozen Passage', () => {
  const progress = new Progress(ADVENTURE_ORDER);
  expect(stage.level).toBe('w2_3');
  expect(findLevel('w2_3')).toBe(MAGMA_SERPENT);
  expect(stageState(stage, progress)).toBe('locked');
  for (const id of ['w1_1', 'w1_2', 'w1_3', 'w2_1']) progress.markCleared(id);
  expect(isPlayable(stage, progress)).toBe(false);
  progress.markCleared('w2_2');
  expect(progress.nextLevel()).toBe(stage.level);
  expect(isPlayable(stage, progress)).toBe(true);
  expect(nextAdventureLevel('w2_3')).toBeNull();
  expect(WORLDS[2].stages[0].level).toBeUndefined();
});

it('keeps the old save intact and persists a single clear across replays', () => {
  const old = { cleared: ['w1_1', 'w1_2', 'w1_3', 'w2_1', 'w2_2'],
    spirits: [ElementType.Fire, ElementType.Water], shards: { w1_1: [0, 2] }, feathers: { w1_2: [0] } };
  let raw = JSON.stringify(old);
  const store = new SaveStore(() => ({ getItem: () => raw, setItem: (_, value) => { raw = value; } }));
  const progress = new Progress(ADVENTURE_ORDER, store);
  expect(stageState(stage, progress)).toBe('open');
  expect(raw).toBe(JSON.stringify(old));
  progress.markCleared('w2_3');
  const replay = new Progress(ADVENTURE_ORDER, store);
  expect(stageState(stage, replay)).toBe('cleared');
  expect(isPlayable(stage, replay)).toBe(true);
  replay.markCleared('w2_3');
  expect(replay.toJSON()).toEqual({ ...old, cleared: [...old.cleared, 'w2_3'] });
});

it('shares the boss room with the shortcut without adding either lab to Adventure', () => {
  expect(ADVENTURE_ORDER.filter(isSerpentArena)).toEqual(['w2_3']);
  expect(ADVENTURE_ORDER.filter(hasLava)).toEqual(['w2_3']);
  expect(isSerpentArena(SERPENT.key)).toBe(true);
  expect(isSerpentArena(LAVA.key)).toBe(false);
  expect(MAGMA_SERPENT.startSpirits).toContain(ElementType.Water);
});
