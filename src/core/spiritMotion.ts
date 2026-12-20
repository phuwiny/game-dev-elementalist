import { ElementType } from './Element';

// Timing from the approved 96px sheets, in ms relative to run_stop and idle frame 40.
export const SPIRIT_TIMING = {
  [ElementType.Fire]:  { brake: 420, launch: -520, arrive: 200, leave: 810, reply: 80, end: 920, height: 55, reach: 150, lift: 6 },
  [ElementType.Water]: { brake: 560, launch: -500, arrive: 125, leave: 850, reply: 70, end: 910, height: 55, reach: 151, lift: 7 },
  [ElementType.Wind]:  { brake: 580, launch: -520, arrive: 190, leave: 895, reply: 105, end: 975, height: 68, reach: 149, lift: 12 },
  [ElementType.Earth]: { brake: 640, launch: -510, arrive: 165, leave: 845, reply: 80, end: 900, height: 50, reach: 153, lift: 6 },
};

const ease = (t: number) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, t)))) / 2;
const lift = { fire: 10, water: 4, wind: 12, earth: 2 };

export function flightLift(element: ElementType, run: number): number {
  return lift[element] * ease(run / 190);
}

// x is the distance behind the player. Blend out the actual follow lag before overshooting.
export function brakePose(element: ElementType, b: number) {
  switch (element) {
    case ElementType.Fire: {
      const r = ease((b - 229) / 156);
      return { mix: ease(b / 166), x: 48 + 24 * r + 5 * Math.sin(Math.PI * r),
        y: 19 * (1 - r) + 6 * Math.sin(Math.PI * r) };
    }
    case ElementType.Water: {
      const r = ease((b - 166) / 355);
      return { mix: ease(b / 155), x: 60 + 12 * r + 4 * Math.sin(Math.PI * r),
        y: 6 * (1 - r) + 11 * ease((b - 118) / 132) * (1 - ease((b - 257) / 181)) };
    }
    case ElementType.Wind: {
      const r = ease((b - 205) / 315);
      return { mix: ease(b / 144), x: 63 + 9 * r + 7 * Math.sin(Math.PI * r),
        y: 5 * (1 - r) + 9 * ease((b - 119) / 84) * (1 - ease((b - 204) / 103))
          + 15 * ease((b - 300) / 95) * (1 - ease((b - 395) / 185)) };
    }
    case ElementType.Earth:
      return { mix: ease(b / 228), x: 72, y: 0 };
  }
}

// Sample in artwork pixels. The renderer mirrors x once and converts to world units.
export function lookPose(element: ElementType, q: number) {
  const t = SPIRIT_TIMING[element];
  const p = q < t.leave ? ease((q - t.launch) / (t.arrive - t.launch))
    : 1 - ease((q - t.leave) / (1250 - t.leave));
  const fire = element === ElementType.Fire;
  const reply = q >= t.reply && q < t.end;
  let x = t.reach * p;
  let y = t.height * Math.sin(Math.PI * p) + t.lift * p;
  if (element === ElementType.Water) {
    const lean = ease((q - 105) / 300) * (1 - ease((q - 600) / 248));
    x -= lean * 10 * p;
    y -= lean * 4;
  } else if (element === ElementType.Wind) {
    y -= 7 * ease((q - 160) / 132) * (1 - ease((q - 292) / 157));
  } else if (fire) {
    y += 7 * ease((q - 325) / 180) * (1 - ease((q - 720) / 180));
  }
  const frame = reply ? Math.floor((fire ? 12 : 16) * (q - t.reply) / (t.end - t.reply))
    : Math.round((fire ? 4 : 6) * (1 - Math.abs(p * 2 - 1)));
  return { x, y, reverse: p > 0.5, frame, reply, returning: q >= t.leave };
}

/** One instance per companion. Only scene time advances cooldowns, including across element changes. */
export class SpiritMotion {
  private brakeWait = 0;
  private lookWait = 0;
  private lastIdle = -1;
  private looking = false;
  run = 0;
  brake = -1;

  cancel(): void {
    this.run = 0;
    this.brake = -1;
    this.lastIdle = -1;
    this.looking = false;
  }

  update(delta: number, element: ElementType, clip: string, idleMs: number, blocked: boolean, space: boolean) {
    this.brakeWait = Math.max(0, this.brakeWait - delta);
    this.lookWait = Math.max(0, this.lookWait - delta);
    if (blocked) {
      this.cancel();
      return null;
    }
    const timing = SPIRIT_TIMING[element];
    if (clip === 'motion_run_stop' && this.run >= 300 && !this.brakeWait) {
      this.brake = 0;
      this.brakeWait = 2500;
    } else if (this.brake >= 0) {
      this.brake += delta;
      if (this.brake >= timing.brake || (clip !== 'motion_run_stop' && idleMs < 0)) this.brake = -1;
    }
    this.run = clip === 'player_run' ? this.run + delta : 0;
    const launch = 5000 + timing.launch;
    if (idleMs < launch || idleMs >= 6250) this.looking = false;
    else if (this.lastIdle >= 0 && this.lastIdle < launch && !this.lookWait && space) {
      this.looking = true;
      this.lookWait = 8000;
    }
    this.lastIdle = idleMs;
    return this.looking ? lookPose(element, idleMs - 5000) : null;
  }
}
