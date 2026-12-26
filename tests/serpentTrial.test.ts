import { expect, it } from 'vitest';
import { SerpentTrial } from '../src/core/SerpentTrial';
import { findLevel, isAdventure, nextAdventureLevel } from '../src/levels';
import { SERPENT } from '../src/levels/lavaPrototype';

it('isolates the boss shortcut from Adventure', () => {
  expect(findLevel(SERPENT.key)).toBe(SERPENT);
  expect(isAdventure(SERPENT.key)).toBe(false);
  expect(nextAdventureLevel('w2_2')).toBe('w2_3');
});

it('requires water from ice in three separate openings', () => {
  const f = new SerpentTrial();
  f.tick(5000, false);
  expect(f.phase).toBe('idle');
  f.tick(1, true);
  for (let hp = 3; hp > 0; hp--) {
    expect(f.phase).toBe('warn');
    expect(f.strike(true)).toBe(false);
    f.tick(1200, true);
    expect(f.phase).toBe('spit');
    expect(f.strike(true)).toBe(false);
    f.tick(1050, true);
    if (hp < 3) {
      expect(f.shot).toBe(2);
      expect(f.strike(true)).toBe(false);
      f.tick(1050, true, 387);
    }
    if (hp === 1) {
      expect(f.phase).toBe('mark');
      f.tick(1399, true, 340);
      expect(f.targetX).toBe(387);
      expect(f.phase).toBe('mark');
      f.tick(1, true, 350);
      expect(f.phase).toBe('erupt');
      expect(f.strike(true)).toBe(false);
      f.tick(550, true);
    }
    expect(f.phase).toBe('open');
    expect(f.strike(false)).toBe(false);
    expect(f.strike(true)).toBe(true);
    expect(f.strike(true)).toBe(false);
    expect(f.hp).toBe(hp - 1);
    f.tick(1200, true);
  }
  f.reset();
  expect(f.phase).toBe('won');
});

it('closes a missed window and resets an unfinished encounter', () => {
  const f = new SerpentTrial();
  f.tick(1, true);
  f.tick(1200, true);
  f.tick(1050, true);
  f.tick(5200, true);
  expect(f.phase).toBe('warn');
  f.tick(1200, true);
  f.tick(1050, true);
  f.strike(true);
  f.reset();
  expect(f.hp).toBe(3);
  expect(f.phase).toBe('idle');
});

it('restarts the volley after a missed opening and clears pending eruptions on death', () => {
  const f = new SerpentTrial();
  f.hp = 1;
  f.tick(1, true);
  for (let cycle = 0; cycle < 2; cycle++) {
    f.tick(1200, true);
    expect(f.shot).toBe(1);
    f.tick(1050, true);
    f.tick(1050, true, 390);
    expect(f.phase).toBe('mark');
    if (!cycle) {
      f.tick(1400, true);
      f.tick(550, true);
      f.tick(5200, true);
    }
  }
  f.reset();
  f.tick(5000, false);
  expect([f.phase, f.hp, f.shot, f.targetX]).toEqual(['idle', 3, 0, 0]);
});
