import Phaser from 'phaser';
import { ElementType } from '../core/Element';
import { SPIRIT_KEYS, type SpiritKey } from '../assets/manifest';
import { addSpiritSprite, playSpirit, type SpiritAction } from '../assets/spirits';
import { WORLD_ART_DENSITY as D } from '../core/Density';
import { brakePose, flightLift, SpiritMotion } from '../core/spiritMotion';
import { companionCue } from '../core/companionCue';
import { ELEMENT_ORDER } from '../core/ElementSelector';
import { PlayerLayout, type Player } from './Player';

/** ชื่อภูตตามธาตุ (ใช้เป็น prefix ของ frame ใน atlas spirits / spirits_hd) */
export function spiritKey(element: ElementType): SpiritKey {
  return SPIRIT_KEYS[ELEMENT_ORDER.indexOf(element)];
}

export const SPIRIT_NAMES: Record<ElementType, string> = {
  [ElementType.Fire]: 'Burnil',
  [ElementType.Water]: 'Wata',
  [ElementType.Wind]: 'Valvaliz',
  [ElementType.Earth]: 'Eathy',
};

/**
 * ภูตธาตุที่เลือกอยู่ลอยตามหลัง Aclaire (GDD หัวข้อ 3)
 * เปลี่ยนตัวตามธาตุที่เลือก เพื่อให้ผู้เล่นรู้ธาตุปัจจุบันโดยไม่ต้องมอง HUD
 */
export class SpiritCompanion {
  private readonly sprite: Phaser.GameObjects.Sprite;
  private element: ElementType | null = null;
  private elapsed = 0;
  private action: SpiritAction = 'idle';

  private motion = new SpiritMotion();
  private readonly trail: Phaser.GameObjects.Graphics;
  private followX = 0;
  private followY = 0;
  private dx = 0;
  private dy = 0;
  private switched = false;
  private recovery?: { x: number; y: number; time: number };

  constructor(scene: Phaser.Scene, private readonly player: Player) {
    // Keep the companion above background decoration, behind platform edges and combat.
    this.sprite = addSpiritSprite(scene, player.x, player.y, 'burnil').setDepth(-0.5).setVisible(false);
    this.trail = scene.add.graphics().setDepth(-0.6);
    this.snap();
  }

  setElement(element: ElementType | null): void {
    const first = this.element === null;
    this.element = element;
    this.switched = !first;
    this.interrupt();
    this.sprite.setVisible(element !== null);
    if (first) this.snap();
    else this.play('idle');
  }

  private play(action: SpiritAction): void {
    if (this.element === null) return;
    this.action = action;
    playSpirit(this.sprite, spiritKey(this.element), action);
  }

  private interrupt(): void {
    this.returnHome();
    this.motion.cancel();
    this.sprite.setAngle(0);
    this.trail.clear();
  }

  private returnHome(): void {
    if (Math.abs(this.dx) > 1) this.recovery = { x: this.dx, y: this.dy, time: 0 };
  }

  playCast(): void {
    if (this.action === 'surprise' && this.sprite.anims.isPlaying) return;
    this.interrupt();
    this.play('cast');
  }

  reactToHit(): void {
    this.interrupt();
    this.play('surprise');
  }

  celebrate(): void {
    this.snap();
    this.play('cheer');
  }

  snap(): void {
    this.motion = new SpiritMotion();
    this.trail.clear();
    this.dx = this.dy = this.elapsed = 0;
    this.recovery = undefined;
    this.switched = false;
    this.followX = this.player.x - this.player.facing * 24;
    this.followY = this.player.y - PlayerLayout.overheadY;
    this.sprite.setPosition(this.followX, this.followY).setFlipX(this.player.facing < 0).setAngle(0).setAlpha(1);
    this.play('idle');
  }

  update(delta: number, lowHp: boolean): void {
    const el = this.element;
    if (el === null) return;
    this.elapsed += delta;
    const p = this.player, dir = p.facing;
    const clip = p.anims.currentAnim?.key ?? '';
    const idle = clip === 'player_idle' ? (p.anims.currentFrame?.index ?? 0) - 1 : -1;
    const idleMs = idle < 0 ? -1 : idle * 125 + p.anims.accumulator;
    const busy = (this.action === 'cast' || this.action === 'surprise') && this.sprite.anims.isPlaying;
    const cue = companionCue(idle, lowHp || p.isDead, busy && !p.isDead);
    const view = p.scene.cameras.main.worldView;
    // Allow for the 16px half-frame and keep the arc clear of the corner HUDs.
    const nearHud = p.x < view.left + 156 || p.x > view.right - 124;
    const space = p.x > view.left + 44 && p.x < view.right - 44 && p.y > view.top + (nearHud ? 146 : 94);
    const look = this.motion.update(delta, el, clip, idleMs, lowHp || p.isDead || busy, space);
    const { run, brake } = this.motion;
    // Hold the follow anchor as well as the sprite on the switch frame.
    // Otherwise the next frame applies two steps of Eathy's height difference.
    const k = this.switched ? 0 : 1 - Math.pow(0.001, delta / 1000);
    const earth = el === ElementType.Earth;
    const bob = Math.sin(this.elapsed / 280) * (earth ? 0.42 : 2);
    this.followX += (p.x - dir * 24 - this.followX) * k;
    this.followY += (p.y - PlayerLayout.overheadY - (earth ? 7 / D : 0) + bob + cue.nod * 5 - this.followY) * k;

    let action: SpiritAction | null = cue.action;
    if (!look && (this.action === 'turn' || this.action === 'reply')) this.returnHome();
    if (look) {
      action = look.reply ? 'reply' : 'turn';
      this.dx = dir * look.x / D;
      this.dy = -look.y / D;
    } else if (brake >= 0) {
      this.recovery = undefined;
      action = 'brake';
      const pose = brakePose(el, brake);
      this.dx = (p.x - dir * pose.x / D - this.followX) * pose.mix;
      this.dy = -(pose.y * pose.mix + flightLift(el, 200) * (1 - pose.mix)) / D;
    } else {
      if (this.recovery) {
        // An interrupted reply still needs a path back over the hair, without replaying any gesture.
        const r = this.recovery;
        const t = Math.min(1, r.time / 360);
        const remaining = (1 + Math.cos(Math.PI * t)) / 2;
        this.dx = r.x * remaining;
        this.dy = r.y * remaining - Math.sin(Math.PI * remaining) * Math.min(18, Math.abs(r.x) * 0.36);
        if (!this.switched) r.time += delta;
        if (t === 1) this.recovery = undefined;
      } else {
        const release = this.switched ? 1 : Math.exp(-delta / 95);
        this.dx *= release;
        this.dy *= release;
      }
      if (run > 0) {
        action = 'fly';
        this.dy = Math.min(this.dy, -flightLift(el, run) / D);
      } else if (!earth && action === 'idle' && idleMs >= 0 && !cue.nod &&
          Math.floor(idleMs / 100) % 24 === (el === ElementType.Fire ? 12 : 13)) {
        action = 'blink';
      }
    }

    if (action && action !== this.action) this.play(action);
    if (look) {
      // A turn runs forwards then backwards. Lock both clips to Aclaire's animation clock.
      const anims = this.sprite.anims;
      const frame = anims.currentAnim?.frames[look.frame];
      if (frame) {
        anims.pause();
        if (frame !== anims.currentFrame) anims.setCurrentFrame(frame);
      }
    }
    const x = this.followX + this.dx;
    // Arc interruptions and quick reversals can take the sprite across the player's hair.
    const clearance = Math.max(0, 1 - Math.abs(x - p.x) / 23);
    const y = Math.min(this.followY + this.dy, p.y - clearance * 60);
    if (!this.switched) this.sprite.setPosition(x, y);
    this.switched = false;
    this.sprite.setAngle(dir * cue.nod * 14)
      .setFlipX((dir < 0) !== !!look?.reverse).setAlpha(p.isDead ? 0.4 : 1);

    this.trail.clear();
    if ((run > 80 && run < 465) || (brake >= 0 && brake < (el === ElementType.Fire ? 350 : 235))
        || (look && idleMs >= 4580 && idleMs < 6110)) {
      this.drawTrail(el, look?.returning ? -dir : dir);
    }
  }

  // One scene-owned drawing, no delayed particles surviving a switch, death or shutdown.
  private drawTrail(element: ElementType, dir: number): void {
    const fire = element === ElementType.Fire;
    const period = fire ? 360 : 402;
    const count = fire ? 4 : 3;
    this.trail.setPosition(this.sprite.x, this.sprite.y).setScale(1 / D);
    for (let i = 0; i < count; i++) {
      const z = (this.elapsed / period + i / count) % 1;
      const x = -dir * Math.round((fire ? 32 : 36) + z * 25);
      const y = Math.round(-3 + (i - 1) * 13 + z * (element === ElementType.Earth ? 20 : -20));
      if (fire) {
        const size = z < 0.3 ? 3 : z < 0.68 ? 2 : 1;
        this.trail.fillStyle(z < 0.48 ? 0xffd36b : 0xff9a3c).fillRect(x, y - 15, size, size);
      } else if (element === ElementType.Water) {
        this.trail.fillStyle(0xd4f4ff).fillRect(x - 1, y, 3, 1).fillRect(x, y - 1, 1, 3);
      } else if (element === ElementType.Wind) {
        this.trail.fillStyle(0xa8f0cf).fillRect(x, y, 4, 1).fillRect(x - dir * 3, y + 1, 3, 1);
      } else {
        this.trail.fillStyle(0xd9a94a).fillRect(x, y, 2, 2);
      }
    }
  }
}
