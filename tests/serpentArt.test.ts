import { expect, it } from 'vitest';
import atlas from '../public/assets/sprites/bosses/boss_magma_serpent.json';
import animations from '../public/assets/animations.json';
import { SerpentTrial } from '../src/core/SerpentTrial';

it('provides every trial pose and effect at world density 3', () => {
  const poses = { emerge: 6, swim: 6, spit: 6, hurt: 2, death: 10, open: 6,
    lava_ball: 4, pool: 4, eruption: 4, frozen_lava_platform: 1 };
  const sizes: Record<string, number[]> = {
    lava_ball: [16, 16], pool: [144, 96], frozen_lava_platform: [48, 16],
    eruption: [SerpentTrial.columnWidth, SerpentTrial.columnHeight],
  };
  for (const [name, count] of Object.entries(poses)) {
    expect(animations).toHaveProperty('boss_magma_serpent_' + name, expect.objectContaining({
      atlas: 'boss_magma_serpent', prefix: name + '_', frames: count,
    }));
    const [width, height] = sizes[name] ?? [192, 128];
    for (let i = 0; i < count; i++) {
      expect(atlas.frames).toHaveProperty(name + '_' + String(i).padStart(3, '0') + '.frame',
        expect.objectContaining({ w: width * 3, h: height * 3 }));
    }
  }
});
