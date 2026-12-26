// Prototype clock advances in gameplay time only, including the recovery window.
export class SerpentTrial {
  readonly max = 3;
  hp = this.max;
  phase: 'idle' | 'warn' | 'spit' | 'mark' | 'erupt' | 'open' | 'dive' | 'won' = 'idle';
  elapsed = 0;
  shot = 0;
  targetX = 0;
  static readonly columnWidth = 40;
  static readonly columnHeight = 92;
  static readonly markMs = 1400;

  get volleySize(): number {
    return this.hp === 3 ? 1 : 2;
  }

  private enter(phase: SerpentTrial['phase']): void {
    if (phase === 'warn' || phase === 'idle') {
      this.shot = 0;
      this.targetX = 0;
    }
    if (phase === 'spit') this.shot++;
    this.phase = phase;
    this.elapsed = 0;
  }

  tick(delta: number, inArena: boolean, playerX = 0): void {
    this.elapsed += delta;
    switch (this.phase) {
      case 'idle': if (inArena) this.enter('warn'); break;
      case 'warn': if (this.elapsed >= 1200) this.enter('spit'); break;
      case 'spit':
        if (this.elapsed < 1050) break;
        if (this.shot < this.volleySize) this.enter('spit');
        else if (this.hp === 1) {
          // Lock the landing spot once. Sidestepping must always work.
          this.targetX = Math.round(playerX);
          this.enter('mark');
        } else this.enter('open');
        break;
      case 'mark': if (this.elapsed >= SerpentTrial.markMs) this.enter('erupt'); break;
      case 'erupt': if (this.elapsed >= 550) this.enter('open'); break;
      case 'open': if (this.elapsed >= 5200) this.enter('warn'); break;
      case 'dive': if (this.elapsed >= 1200) this.enter('warn'); break;
    }
  }

  strike(waterFromIce: boolean): boolean {
    if (!waterFromIce || this.phase !== 'open') return false;
    this.hp--;
    this.enter(this.hp ? 'dive' : 'won');
    return true;
  }

  reset(): void {
    if (this.phase === 'won') return;
    this.hp = this.max;
    this.enter('idle');
  }
}
