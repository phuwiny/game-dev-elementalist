import Phaser from 'phaser';
import { magicGlow } from '../assets/windEarthFx';
import { AttackBalance, ElementBalance, PlayerBalance as B } from '../config/balance';
import { Action } from '../core/Bindings';
import { ElementType } from '../core/Element';
import { GroundMotion, swordClip } from '../core/GroundMotion';
import { Combo } from '../core/Combo';
import { JumpAssist } from '../core/JumpAssist';
import { animKey, textureDensity } from '../assets/manifest';
import type { InputManager } from '../systems/InputManager';

export type PlayerState =
  | 'idle'
  | 'run'
  | 'jump'
  | 'fall'
  | 'land'
  | 'attack'
  | 'cast'
  | 'guard'
  | 'dash'
  | 'glide'
  | 'slam'
  | 'hurt'
  | 'victory'
  | 'dead';

export const PlayerEvent = {
  AttackStep: 'player-attack-step',
  DeathAnimationDone: 'player-death-done',
  SlamImpact: 'player-slam-impact',
  Jump: 'player-jump',
  DoubleJump: 'player-double-jump',
  Dash: 'player-dash',
  Land: 'player-land',
  Skid: 'player-skid',
} as const;

const ATLAS = 'player';

/**
 * ตำแหน่งบนตัว Aclaire วัดจากฝ่าเท้าขึ้นไป (px ในด่าน) ใช้วาง FX และจุดยิง
 * ตัวที่วาดสูงประมาณ 41 px ในด่าน (62 px แบบ logical, ART_HANDOFF.md หัวข้อ 5.1)
 */
export const PlayerLayout = {
  /** กลางลำตัว: FX ที่ซ้อนตัวละคร เช่น slash, aura */
  chestY: 22,
  /** มือที่ปล่อยพลัง: ต่ำพอให้กระสุนโดนศัตรูตัวเตี้ย */
  muzzleY: 18,
  /** เหนือหัว: ข้อความลอย, ภูตที่ตามอยู่ */
  overheadY: 48,
} as const;
const anim = (name: string) => animKey(ATLAS, name);
const W = ElementBalance.wind;
const E = ElementBalance.earth;

/**
 * Aclaire: state machine การเคลื่อนที่ การฟันดาบ และการเคลื่อนที่จากพลังธาตุ (GDD หัวข้อ 2–3)
 * การคำนวณ HP/ชีวิตอยู่ใน Vitals ส่วนการใช้ Energy อยู่ใน ElementSystem
 */
export class Player extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  mode: PlayerState = 'idle';
  /** เปิดเมื่อได้ภูตลม (Valvaliz) แล้ว: double jump ใช้ได้ตลอดไม่ต้องเลือกธาตุลม */
  doubleJumpUnlocked = false;

  /** pixel ของ texture ต่อ 1 pixel ในด่าน */
  private readonly density: number;
  private readonly jump = new JumpAssist(B.coyoteTimeMs, B.jumpBufferMs);
  private readonly groundMotion = new GroundMotion();
  private readonly combo = new Combo(AttackBalance);
  private invulnerableUntil = 0;
  private stunUntil = 0;
  private landUntil = 0;
  private slamLanding = false;
  private castUntil = 0;
  private castKey = 'cast';
  private doubleJumpAnimUntil = 0;
  private wasGrounded = true;
  private airJumpsLeft = 0;
  private dashUntil = 0;
  private dashUsed = false;
  private gliding = false;
  private slamming = false;
  private shielding = false;
  private guardRaisedAt = 0;
  private lowerGuardUntil = 0;
  private shieldSprite: Phaser.GameObjects.Sprite | null = null;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    private readonly controls: InputManager,
    private readonly atLedge: (x: number, y: number, facing: number) => boolean,
  ) {
    super(scene, x, y, ATLAS, 'idle_000');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setOrigin(0.5, 1);
    // pixel ของ texture ต่อ 1 pixel ในด่าน (ไฟล์ V4 96×128 = 3 → 32×42.7 px ในด่าน) วัดจากไฟล์จริงตอนโหลด
    this.density = textureDensity(ATLAS);
    this.setScale(1 / this.density);
    this.setDepth(6);
    // ขนาด body ระบุเป็น pixel ของ texture แล้ว Phaser คูณ scale ให้เป็นขนาดในเกม
    this.body.setSize(B.bodyWidth * this.density, B.bodyHeight * this.density);
    this.body.setMaxVelocityY(B.maxFallSpeed);
    this.body.setCollideWorldBounds(true);
    this.syncBodyToFrame();
    this.play(anim('idle'));

    this.on(Phaser.Animations.Events.ANIMATION_COMPLETE, (a: Phaser.Animations.Animation) => {
      if (a.key === anim('dead')) this.emit(PlayerEvent.DeathAnimationDone);
    });
  }

  get isDead(): boolean {
    return this.mode === 'dead';
  }

  get isInvulnerable(): boolean {
    return this.scene.time.now < this.invulnerableUntil;
  }

  get facing(): 1 | -1 {
    return this.flipX ? -1 : 1;
  }

  get isGrounded(): boolean {
    return this.body.blocked.down || this.body.touching.down;
  }

  get isDashing(): boolean {
    return this.scene.time.now < this.dashUntil;
  }

  get isGliding(): boolean {
    return this.gliding;
  }

  get isSlamming(): boolean {
    return this.slamming;
  }

  get isShielding(): boolean {
    return this.shielding;
  }

  /** ใช้พลังธาตุได้หรือไม่ (ไม่ได้ตาย ไม่ได้กำลังโดนตี ไม่ได้ทุบพื้นหรือ dash อยู่) */
  get canAct(): boolean {
    if (this.isDead || this.slamming || this.isDashing) return false;
    return !(this.mode === 'hurt' && this.scene.time.now < this.stunUntil);
  }

  /** จุดที่พลังธาตุพุ่งออก (หน้ามือ) */
  get muzzle(): { x: number; y: number } {
    return { x: this.x + this.facing * 12, y: this.y - PlayerLayout.muzzleY };
  }

  override update(_time: number, delta: number): void {
    const now = this.scene.time.now;
    const grounded = this.isGrounded;

    if (this.mode === 'dead') {
      this.body.setAccelerationX(0);
      this.body.setVelocityX(this.body.velocity.x * 0.9);
      this.syncBodyToFrame();
      return;
    }

    this.updateBlink(now);

    if (this.mode === 'hurt' && now < this.stunUntil) {
      this.syncBodyToFrame();
      return;
    }

    if (grounded) {
      this.airJumpsLeft = this.doubleJumpUnlocked ? W.airJumps : 0;
      this.dashUsed = false;
      this.gliding = false;
    }

    // ---- ทุบพื้น: พุ่งลงตรง ไม่รับ input จนกว่าจะแตะพื้น ----
    if (this.slamming) {
      if (grounded) this.finishSlam(now);
      else {
        this.body.setVelocity(0, E.slamSpeed);
        this.playAnim('ground_slam');
      }
      this.syncBodyToFrame();
      return;
    }

    // ---- dash: พุ่งแนวนอน ไม่มีแรงโน้มถ่วง ----
    if (this.dashUntil > 0) {
      if (now < this.dashUntil) {
        this.body.setVelocity(this.facing * W.dashSpeed, 0);
        this.playAnim('dash');
        this.syncBodyToFrame();
        return;
      }
      this.endDash();
    }

    this.jump.update(delta, grounded);
    const startedStep = this.combo.update(delta);
    if (startedStep >= 0) this.startAttackStep(startedStep);

    // ---- input ----
    if (this.controls.justPressed(Action.Jump)) {
      if (!this.jump.canGroundJump && this.airJumpsLeft > 0) this.doDoubleJump(now);
      else this.jump.press();
    }
    if (this.controls.justPressed(Action.Attack) && this.combo.press()) this.startAttackStep(this.combo.step);

    const dir = this.controls.horizontal();
    this.applyHorizontal(dir, grounded, delta);

    if (this.jump.consume()) {
      this.body.setVelocityY(-B.jumpVelocity);
      this.emit(PlayerEvent.Jump);
    }
    // variable jump height: ปล่อยปุ่มระหว่างขาขึ้นจะตัดความสูง
    if (!this.controls.isDown(Action.Jump) && this.body.velocity.y < 0) {
      this.body.setVelocityY(this.body.velocity.y * (1 - (1 - B.jumpCutMultiplier) * Math.min(1, delta / 16.67)));
    }

    if (this.gliding && this.body.velocity.y > W.glideFallSpeed) this.body.setVelocityY(W.glideFallSpeed);

    if (dir !== 0 && !this.combo.isAttacking) this.setFlipX(dir < 0);

    if (grounded && !this.wasGrounded && this.body.velocity.y >= 0) {
      this.slamLanding = false;
      this.landUntil = now + 90;
      this.emit(PlayerEvent.Land, this.x, this.y);
    }
    this.wasGrounded = grounded;

    this.updateState(grounded, dir, now);
    if (this.mode !== 'idle' && this.mode !== 'run') this.groundMotion.reset();
    this.syncBodyToFrame();
    this.positionShield();
  }

  // ---------------------------------------------------------------------------
  // Element mobility (เรียกจาก ElementPower)
  // ---------------------------------------------------------------------------

  /** ท่าปล่อยพลัง */
  playCast(element: ElementType): void {
    this.castKey = element === ElementType.Fire ? 'cast' : `cast_${element}`;
    this.castUntil = this.scene.time.now + 250;
    if (!this.combo.isAttacking) {
      this.mode = 'cast';
      this.play(anim(this.castKey));
      this.syncBodyToFrame();
    }
  }

  /** dash ได้ครั้งเดียวต่อการลอยกลางอากาศหนึ่งครั้ง */
  canDash(): boolean {
    return !this.isGrounded && !this.dashUsed && this.canAct;
  }

  startDash(): void {
    this.dashUsed = true;
    this.gliding = false;
    this.combo.cancel();
    this.playAnim('dash');
    this.syncBodyToFrame();
    this.dashUntil = this.scene.time.now + W.dashMs;
    this.body.setAllowGravity(false);
    this.body.setVelocity(this.facing * W.dashSpeed, 0);
    this.emit(PlayerEvent.Dash);
  }

  setGliding(on: boolean): void {
    this.gliding = on && !this.isGrounded && !this.slamming && !this.isDashing;
    // Element input runs after movement. Replace the transient fall pose on dash exit.
    if (this.gliding && this.mode === 'fall') {
      this.mode = 'glide';
      this.playAnim('glide');
    }
  }

  /** โล่หินของ Eathy: เดินช้าลงขณะยกโล่ */
  setShielding(on: boolean): void {
    if (this.shielding === on) return;
    this.shielding = on;
    if (on) {
      this.guardRaisedAt = this.scene.time.now;
      this.lowerGuardUntil = 0;
      const shield = this.scene.add.sprite(this.x, this.y, 'fx', 'stone_shield_appear_000')
        .setScale(1 / 3).setDepth(7);
      this.shieldSprite = shield;
      this.positionShield();
      shield.play(animKey('fx', 'stone_shield_appear'));
      shield.chain(animKey('fx', 'stone_shield_idle'));
      shield.once(Phaser.Animations.Events.ANIMATION_COMPLETE_KEY + animKey('fx', 'stone_shield_appear'),
        () => magicGlow(this.scene, shield.x, shield.y, 9, 0xffd36b, shield));
      if (this.isGrounded && !this.combo.isAttacking) {
        this.mode = 'guard';
        this.play(anim('guard_raise'));
        this.syncBodyToFrame();
      }
    } else if (this.shieldSprite) {
      const shield = this.shieldSprite;
      this.shieldSprite = null;
      shield.chain();
      shield.play(animKey('fx', 'stone_shield_break'));
      shield.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => shield.destroy());
      if (this.mode === 'guard' && this.isGrounded) {
        this.lowerGuardUntil = this.scene.time.now + 200;
        this.playReverse(anim('guard_raise'));
      }
    }
  }

  private positionShield(): void {
    this.shieldSprite?.setFlipX(this.flipX).setPosition(this.x + this.facing * 56 / 3, this.y - 20);
  }

  canSlam(): boolean {
    return !this.isGrounded && this.canAct;
  }

  startSlam(): void {
    this.slamming = true;
    // Hold the extended fist until physics reports contact, even on a long drop.
    this.play({ key: anim('ground_slam'), frameRate: 4 / 0.12 });
    this.anims.stopOnFrame(this.anims.currentAnim!.frames[3]);
    this.mode = 'slam';
    this.gliding = false;
    this.combo.cancel();
    this.body.setMaxVelocityY(E.slamSpeed);
    this.body.setVelocity(0, E.slamSpeed);
  }

  // ---------------------------------------------------------------------------
  // Sword
  // ---------------------------------------------------------------------------

  /** พื้นที่ที่ดาบฟันโดนใน frame นี้ หรือ null ถ้าไม่ได้อยู่ในช่วงที่ hitbox ทำงาน */
  attackHitbox(): Phaser.Geom.Rectangle | null {
    if (!this.combo.isActive) return null;
    const reach = AttackBalance.reach;
    const h = AttackBalance.hitboxHeight;
    const x = this.facing === 1 ? this.x : this.x - reach;
    return new Phaser.Geom.Rectangle(x, this.y - B.bodyHeight + 4, reach, h);
  }

  attackDamage(): number {
    return AttackBalance.damage[Math.max(0, this.combo.step)] ?? 1;
  }

  /** คืนค่า true ถ้าเป้านี้ยังไม่โดนในจังหวะนี้ */
  registerHit(targetId: number): boolean {
    return this.combo.registerHit(targetId);
  }

  // ---------------------------------------------------------------------------
  // Damage / respawn
  // ---------------------------------------------------------------------------

  /** โดนตี: กระเด็นถอยหลัง เข้าสู่ i-frame */
  takeHit(fromX: number): void {
    if (this.isDead || this.isInvulnerable) return;
    const now = this.scene.time.now;
    this.cancelMobility();
    this.mode = 'hurt';
    this.stunUntil = now + B.hurtStunMs;
    this.invulnerableUntil = now + B.invulnerableMs;
    const away = this.x < fromX ? -1 : 1;
    this.body.setAccelerationX(0);
    this.body.setVelocity(away * B.hurtKnockbackX, -B.hurtKnockbackY);
    this.play(anim('hurt'), true);
  }

  playVictory(onComplete: () => void): void {
    this.cancelMobility();
    this.mode = 'victory';
    this.setAlpha(1);
    this.body.setVelocity(0, 0);
    this.body.setAcceleration(0, 0);
    const key = anim('victory');
    this.once(Phaser.Animations.Events.ANIMATION_COMPLETE_KEY + key, onComplete);
    this.play(key);
    this.syncBodyToFrame();
  }

  die(): void {
    if (this.isDead) return;
    this.cancelMobility();
    this.mode = 'dead';
    this.setAlpha(1);
    this.body.setAccelerationX(0);
    this.body.setVelocityY(-200);
    this.play(anim('dead'), true);
  }

  respawn(x: number, y: number): void {
    this.cancelMobility();
    this.setPosition(x, y);
    this.body.reset(x, y);
    this.body.setVelocity(0, 0);
    this.mode = 'idle';
    this.invulnerableUntil = this.scene.time.now + B.invulnerableMs;
    this.setAlpha(1);
    this.play(anim('idle'), true);
  }

  // ---------------------------------------------------------------------------
  // Internals
  // ---------------------------------------------------------------------------

  private doDoubleJump(now: number): void {
    this.airJumpsLeft -= 1;
    this.jump.clearPress();
    this.gliding = false;
    this.body.setVelocityY(-W.doubleJumpVelocity);
    this.doubleJumpAnimUntil = now + 260;
    this.emit(PlayerEvent.DoubleJump);
  }

  private endDash(): void {
    this.dashUntil = 0;
    this.body.setAllowGravity(true);
    this.body.setVelocityX(this.facing * B.runSpeed);
  }

  private finishSlam(now: number): void {
    this.slamming = false;
    this.body.setMaxVelocityY(B.maxFallSpeed);
    this.body.setVelocity(0, 0);
    this.wasGrounded = true;
    this.slamLanding = true;
    this.landUntil = now + 180;
    this.mode = 'land';
    this.play({ key: anim('ground_slam'), startFrame: 4 });
    this.emit(PlayerEvent.SlamImpact, this.x, this.y);
  }

  private cancelMobility(): void {
    this.groundMotion.reset();
    this.combo.cancel();
    this.gliding = false;
    this.setShielding(false);
    this.lowerGuardUntil = 0;
    if (this.slamming) {
      this.slamming = false;
      this.body.setMaxVelocityY(B.maxFallSpeed);
    }
    if (this.dashUntil > 0) {
      this.dashUntil = 0;
      this.body.setAllowGravity(true);
    }
  }

  private applyHorizontal(dir: number, grounded: boolean, delta: number): void {
    const attackingOnGround = this.combo.isAttacking && grounded;
    const speed = this.shielding ? B.runSpeed * E.shieldMoveFactor : B.runSpeed;
    const target = attackingOnGround ? 0 : dir * speed;
    const vx = this.body.velocity.x;
    const accelerating = dir !== 0 && Math.sign(target) === Math.sign(vx || target);
    const rate = grounded
      ? accelerating
        ? B.groundAccel
        : B.groundDecel
      : accelerating
        ? B.airAccel
        : B.airDecel;
    const step = (rate * delta) / 1000;
    let next = vx;
    if (vx < target) next = Math.min(target, vx + step);
    else if (vx > target) next = Math.max(target, vx - step);
    this.body.setVelocityX(next);
  }

  private startAttackStep(step: number): void {
    this.mode = 'attack';
    this.groundMotion.reset();
    const airborne = !this.isGrounded;
    const clip = swordClip(step, airborne);
    this.play(airborne && step > 0 ? animKey('motion', clip) : anim(clip), true);
    this.emit(PlayerEvent.AttackStep, step, airborne);
  }

  private updateState(grounded: boolean, dir: number, now: number): void {
    if (this.combo.isAttacking) {
      this.mode = 'attack';
      return;
    }
    let next: PlayerState;
    let key: string;
    if (now < this.castUntil) {
      next = 'cast';
      key = this.castKey;
    } else if (!grounded) {
      if (this.gliding) {
        next = 'glide';
        key = 'glide';
      } else if (now < this.doubleJumpAnimUntil) {
        next = 'jump';
        key = 'double_jump';
      } else if (this.body.velocity.y < -40) {
        next = 'jump';
        key = this.body.velocity.y < -120 ? 'jump_up' : 'jump_peak';
      } else {
        next = 'fall';
        key = 'fall';
      }
    } else if (this.shielding) {
      next = 'guard';
      const walking = now - this.guardRaisedAt >= 200 && Math.abs(this.body.velocity.x) > 5;
      key = walking ? 'guard_walk' : 'guard_raise';
      // Resume the braced pose after walking without replaying the lift.
      if (!walking && now - this.guardRaisedAt >= 200 && this.anims.currentAnim?.key !== anim(key)) {
        this.play({ key: anim(key), startFrame: 3 });
      }
    } else if (now < this.lowerGuardUntil && this.mode === 'guard' && dir === 0) {
      return;
    } else if (now < this.landUntil) {
      next = 'land';
      key = this.slamLanding ? 'ground_slam' : 'land';
    } else {
      next = dir !== 0 || Math.abs(this.body.velocity.x) > 20 ? 'run' : 'idle';
      key = next;
      const edge = dir === 0 && this.atLedge(this.x, this.y, this.facing);
      const pose = this.groundMotion.update(dir, edge, this.anims.isPlaying);
      if (pose) {
        this.mode = next;
        const animation = animKey('motion', pose);
        if (this.anims.currentAnim?.key !== animation) {
          this.play(animation);
          if (pose !== 'edge_balance') this.emit(PlayerEvent.Skid, pose === 'turn_around' ? -this.facing : this.facing);
        }
        return;
      }
    }
    this.mode = next;
    this.playAnim(key);
  }

  private playAnim(name: string): void {
    if (name === 'dash') this.mode = 'dash';
    if (this.anims.currentAnim?.key === anim(name)) return;
    if (name === 'land') this.play({ key: anim(name), startFrame: 2 });
    else this.play(anim(name));
  }

  private updateBlink(now: number): void {
    if (this.isInvulnerable) this.setAlpha(Math.floor(now / 70) % 2 === 0 ? 0.35 : 1);
    else if (this.alpha !== 1) this.setAlpha(1);
  }

  /** ปรับ body ให้อยู่กึ่งกลางล่างเสมอ แม้ frame ท่าวิ่งและท่าฟันดาบจะกว้างกว่า (offset เป็น pixel ของ texture) */
  private syncBodyToFrame(): void {
    const fw = this.frame.realWidth;
    const fh = this.frame.realHeight;
    this.body.setOffset((fw - B.bodyWidth * this.density) / 2, fh - B.bodyHeight * this.density);
  }
}
