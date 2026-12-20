// Frame ranges mirror tools/art/build_idle_cycle.py (8 fps, ten frames per pose).
export function companionCue(frame: number, worried: boolean, busy: boolean) {
  if (busy) return { action: null, nod: 0 } as const;
  if (worried) return { action: 'worry', nod: 0 } as const;
  // SpiritMotion owns Look (40–49), including the approach before frame 40.
  if (frame >= 80 && frame < 90) {
    return { action: 'curious', nod: 0 } as const;
  }
  if (frame >= 120 && frame < 130) return { action: 'cheer', nod: 0 } as const;
  const nod = frame >= 240 && frame < 250 ? Math.sin(Math.PI * (frame - 240) / 9) : 0;
  return { action: 'idle', nod } as const;
}
