import Phaser from 'phaser';
import { ElementType } from '../core/Element';
import { ElementBalance, PlayerBalance } from '../config/balance';
import { animKey } from '../assets/manifest';

/**
 * กระสุนธาตุของผู้เล่น: fireball (ไฟ) วิ่งตรง และฟองน้ำ (น้ำ) ลอยเป็นวิถีโค้ง
 */
export class Projectile extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  private readonly expiresAt: number;
  private spent = false;
  private readonly halo: Phaser.GameObjects.Graphics;
  private readonly tail?: Phaser.GameObjects.Sprite;
  private nextDrop = 0;

  constructor(
    scene: Phaser.Scene,
    group: Phaser.Physics.Arcade.Group,
    x: number,
    y: number,
    dir: 1 | -1,
    readonly element: ElementType.Fire | ElementType.Water,
  ) {
    const fire = element === ElementType.Fire;
    super(scene, x, y, 'fx', fire ? 'fireball_000' : 'water_bubble_000');
    scene.add.existing(this);
    // These frames use 3 art pixels per world pixel in a mixed-density FX atlas.
    this.setDisplaySize(16, 16); // ก่อน group.add ที่สร้าง body
    group.add(this);
    this.setDepth(8);
    this.setFlipX(dir < 0);
    this.play(animKey('fx', fire ? 'fireball' : 'water_bubble'));

    // ขนาด body เป็น pixel ของ texture: 10×10 px ในด่าน
    this.body.setSize(10 / this.scaleX, 10 / this.scaleY);
    this.halo = this.glow(x, y, 13);
    this.flash(x, y, 14, 250);
    const sparks = scene.add.graphics().setPosition(x, y).setDepth(9);
    for (let i = 0; i < 11; i++) {
      const angle = i * 2.4;
      sparks.fillStyle(i % 2 ? (fire ? 0xff9a3c : 0x7fd6f5) : 0xf2efe6);
      sparks.fillRect(Math.cos(angle) * 13, Math.sin(angle) * 13, 0.8, 0.8);
    }
    sparks.setScale(0.25);
    scene.tweens.add({ targets: sparks, scale: 1, duration: 250, onComplete: () => sparks.destroy() });
    scene.events.on(Phaser.Scenes.Events.POST_UPDATE, this.followShot, this);
    this.once(Phaser.GameObjects.Events.DESTROY, () => {
      scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.followShot, this);
      this.tail?.destroy();
      this.halo.destroy();
    });
    if (fire) {
      this.tail = scene.add.sprite(x, y, 'fx', 'fire_tail_000')
        .setFlipX(dir < 0).setDisplaySize(32, 16).setDepth(7).setAlpha(0)
        .play(animKey('fx', 'fire_tail'));
      scene.tweens.add({ targets: this.tail, alpha: 1, duration: 100 });
      const c = ElementBalance.fire;
      this.body.setAllowGravity(false);
      this.body.setVelocity(dir * c.speed, 0);
      this.expiresAt = scene.time.now + c.lifetimeMs;
    } else {
      const c = ElementBalance.water;
      this.body.setAllowGravity(true);
      // gravity ของ body บวกเพิ่มจาก world gravity จึงลบออกให้เหลือค่าสุทธิตาม balance
      this.body.setGravityY(c.gravity - PlayerBalance.gravity);
      this.body.setVelocity(dir * c.speedX, c.speedY);
      this.body.setBounce(0, c.bounce);
      this.expiresAt = scene.time.now + c.lifetimeMs;
    }
  }

  private glow(x: number, y: number, radius: number): Phaser.GameObjects.Graphics {
    const light = this.scene.add.graphics().setPosition(x, y).setDepth(7);
    light.fillStyle(this.element === ElementType.Fire ? 0xff9a3c : 0x7fd6f5, 0.08);
    for (let r = radius; r > 0; r -= radius / 9) light.fillCircle(0, 0, r);
    return light;
  }

  private flash(x: number, y: number, radius: number, duration: number): void {
    const light = this.glow(x, y, radius);
    this.scene.tweens.add({
      targets: light, scale: 0, alpha: 0, duration, onComplete: () => light.destroy(),
    });
  }

  private followShot(): void {
    this.halo.setPosition(this.x, this.y);
    if (this.tail) {
      this.tail.setPosition(this.x + (this.flipX ? 17 : -17), this.y);
    } else if (this.scene.time.now >= this.nextDrop) {
      this.nextDrop = this.scene.time.now + 42;
      const drop = this.scene.add.image(this.x, this.y, 'fx', this.frame.name)
        .setDisplaySize(4.6, 4.6).setDepth(7).setAlpha(0.8);
      this.scene.tweens.add({
        targets: drop, y: this.y - 2, alpha: 0, scale: 0.02, duration: 190, onComplete: () => drop.destroy(),
      });
    }
  }

  private impact(name: string, size: number, y: number, duration: number): void {
    const fx = this.scene.add.sprite(this.x, y, 'fx', name + '_000').setDisplaySize(size, size).setDepth(9);
    fx.play(animKey('fx', name));
    this.scene.tweens.add({ targets: fx, alpha: 0, delay: duration * 0.75, duration: duration * 0.25 });
    fx.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => fx.destroy());
  }

  private bounces = 0;

  /** ชน terrain: fireball แตก, ฟองน้ำเด้งไปตามพื้นจนครบจำนวนหรือชนกำแพง */
  onTerrainHit(): void {
    if (this.spent) return;
    if (this.element === ElementType.Fire) {
      this.burst();
      return;
    }
    const b = this.body;
    if (b.blocked.left || b.blocked.right || b.blocked.up) {
      this.burst();
      return;
    }
    this.bounces += 1;
    if (this.bounces >= ElementBalance.water.maxBounces) this.burst();
    else this.impact('water_bounce', 24, b.bottom - 26 / 3, 260);
  }

  get damage(): number {
    return this.element === ElementType.Fire ? ElementBalance.fire.damage : 0;
  }

  get isSpent(): boolean {
    return this.spent;
  }

  override preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    if (!this.spent && time >= this.expiresAt) this.burst();
  }

  /** ชนแล้วแตก: แสดง effect และลบตัวเอง */
  burst(): void {
    if (this.spent) return;
    this.spent = true;
    this.body.enable = false;
    const name = this.element === ElementType.Fire ? 'fire_burst' : 'water_splash';
    this.flash(this.x, this.y, 24, 320);
    this.impact(name, 112 / 3, this.y, this.element === ElementType.Fire ? 375 : 312.5);
    this.destroy();
  }
}
