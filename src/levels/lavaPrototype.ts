import { FROZEN_PASSAGE } from './frozenPassage';

// Same jump as 2-2 so the melting floor is the only new challenge.
export const LAVA = {
  ...FROZEN_PASSAGE,
  key: 'lava_lab',
  name: '2-3 Lava Trial',
  rows: FROZEN_PASSAGE.rows.map(line => line.replace('P.............', '.............P')),
};

export const SERPENT = { ...LAVA, key: 'serpent_lab', name: 'Magma Serpent' };

export const MAGMA_SERPENT = { ...SERPENT, key: 'w2_3', name: '2-3 Magma Serpent' };

export const isSerpentArena = (key: string) => key === MAGMA_SERPENT.key || key === SERPENT.key;
export const hasLava = (key: string) => key === LAVA.key || isSerpentArena(key);

export class IceTimer {
  static readonly duration = 3500;
  remaining = 0;

  get warning(): boolean {
    return this.remaining > 0 && this.remaining <= 1000;
  }

  reset(frozen: boolean): void {
    this.remaining = frozen ? IceTimer.duration : 0;
  }

  tick(delta: number): boolean {
    if (!this.remaining) return false;
    this.remaining = Math.max(0, this.remaining - delta);
    return this.remaining === 0;
  }
}
