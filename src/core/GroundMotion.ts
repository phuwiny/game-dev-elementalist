// Temporary ground poses never change velocity, facing, or control priority.
export type GroundClip = 'run_stop' | 'turn_around' | 'edge_balance';

export class GroundMotion {
  private lastDir = 0;
  private brakingDir = 0;
  private balanced = false;
  private clip?: GroundClip;

  reset(): void {
    this.lastDir = 0;
    this.brakingDir = 0;
    this.balanced = false;
    this.clip = undefined;
  }

  update(dir: number, atEdge: boolean, playing: boolean): GroundClip | undefined {
    const previous = this.lastDir;
    this.lastDir = dir;
    if (!playing) this.clip = undefined;
    if (dir !== 0) {
      this.balanced = false;
      // Opposite keys can overlap or leave a neutral frame during a reversal.
      if (previous === -dir || (this.clip === 'run_stop' && this.brakingDir === -dir)) this.clip = 'turn_around';
      else if (this.clip !== 'turn_around') this.clip = undefined;
    } else if (atEdge) {
      if (!this.balanced) this.clip = 'edge_balance';
      this.balanced = true;
    } else {
      this.balanced = false;
      if (previous !== 0) {
        this.brakingDir = previous;
        this.clip = 'run_stop';
      } else if (this.clip !== 'run_stop') this.clip = undefined;
    }
    return this.clip;
  }
}

export function swordClip(step: number, airborne: boolean): string {
  if (!airborne) return 'attack_' + (step + 1);
  return step === 0 ? 'air_attack' : 'air_attack_' + (step + 1);
}
