import Phaser from 'phaser';
import { SerpentTrial } from '../../core/SerpentTrial';
import { ElementType } from '../../core/Element';
import { WaterSurface, type PuzzleObject } from '../../puzzles/PuzzleObjects';
import type { GameScene } from '../../scenes/GameScene';
import type { Projectile } from '../Projectile';
import { textStyle } from '../../ui/text';

const ATLAS = 'boss_magma_serpent';
const frame = (pose: string, index: number) => pose + '_' + String(index).padStart(3, '0');
export class MagmaTrial {
  readonly fight = new SerpentTrial();
  private readonly serpent: Phaser.GameObjects.Image;
  private readonly charge: Phaser.GameObjects.Image;
  private readonly ball: Phaser.GameObjects.Image;
  private readonly column: Phaser.GameObjects.Image;
  private readonly current: Phaser.GameObjects.Image;
  private readonly art: Phaser.GameObjects.Graphics;
  private readonly label: Phaser.GameObjects.Text;
  private readonly gate: Phaser.GameObjects.Zone;
  private readonly shoreShots = new WeakSet<Projectile>();
  private readonly shots = new WeakSet<Projectile>();
  private readonly jaw = new Phaser.Geom.Rectangle(503, 151, 37, 39);
  private readonly pool: WaterSurface[];
  private spentShot = 0;
  private eruptionHit = false;

  constructor(private readonly scene: GameScene, objects: PuzzleObject[]) {
    this.pool = objects.filter((o): o is WaterSurface => o instanceof WaterSurface);
    const sprite = (x: number, y: number, pose: string, depth: number) =>
      scene.add.image(x, y, ATLAS, frame(pose, 0)).setScale(1 / 3).setDepth(depth);
    this.serpent = sprite(460, 108, 'swim', 3).setOrigin(0);
    this.current = sprite(416, 208, 'pool', 2).setOrigin(0);
    this.charge = sprite(502, 161, 'lava_ball', 4).setVisible(false);
    this.ball = sprite(502, 181, 'lava_ball', 4).setVisible(false);
    this.column = sprite(0, 192, 'eruption', 4).setOrigin(0.5, 1).setVisible(false);
    this.art = scene.add.graphics().setDepth(3);
    this.label = scene.add.text(453, 225, '', textStyle(10)).setOrigin(0.5).setDepth(7).setStroke('#0f0b1a', 3);
    this.gate = scene.add.zone(558, 96, 4, 192);
    scene.physics.add.existing(this.gate, true);
    scene.physics.add.collider(scene.player, this.gate);
  }

  markShot(p: Projectile): void {
    const { x, y } = this.scene.player;
    if (p.element === ElementType.Water && x <= this.pool[0].bounds.left) this.shoreShots.add(p);
    if (p.element === ElementType.Water && Math.abs(y - 192) < 2 &&
        this.pool.some(tile => tile.frozen && tile.bounds.contains(x, 193))) this.shots.add(p);
  }

  // Anchor the five-tile platform to the return bank, even from the very edge.
  freezeFromBank(p: Projectile): boolean {
    if (!this.shoreShots.has(p)) return false;
    this.pool[2].onElementHit(ElementType.Water);
    return true;
  }

  hit(p: Projectile, bounds: Phaser.Geom.Rectangle): boolean {
    if (!Phaser.Geom.Intersects.RectangleToRectangle(this.jaw, bounds)) return false;
    if (!this.fight.strike(this.shots.has(p))) return false;
    (this.gate.body as Phaser.Physics.Arcade.StaticBody).enable = this.fight.hp > 0;
    return true;
  }

  private drawBoss(): void {
    const { phase, elapsed } = this.fight;
    const loop = Math.floor(elapsed / 145) % 6;
    let pose = 'swim';
    let index = loop;
    switch (phase) {
      case 'warn':
        pose = 'spit';
        index = Math.min(2, Math.floor(elapsed / 400));
        break;
      case 'spit':
        pose = 'spit';
        index = elapsed < 450 ? 3 + Math.floor(elapsed / 150) : this.fight.shot < this.fight.volleySize ? 2 : 0;
        break;
      case 'open':
        pose = 'open';
        break;
      case 'won':
        pose = 'death';
        index = Math.min(9, Math.floor(elapsed / 100));
        break;
      case 'dive':
        if (elapsed < 200) {
          pose = 'hurt';
          index = Math.floor(elapsed / 100);
        } else {
          pose = 'emerge';
          const step = Math.floor((elapsed - 200) * 12 / 1000);
          index = step < 6 ? 5 - step : Math.min(5, step - 6);
        }
        break;
    }
    this.serpent.setVisible(phase !== 'won' || elapsed < 1000).setFrame(frame(pose, index));
  }

  update(delta: number): void {
    const f = this.fight;
    const g = this.art.clear();
    this.charge.setVisible(false);
    this.ball.setVisible(false);
    this.column.setVisible(false);
    this.current.setFrame(frame('pool', Math.floor(this.scene.time.now / 125) % 4));
    if (this.scene.player.isDead) {
      this.serpent.setVisible(false);
      this.label.setVisible(false);
      return;
    }
    f.tick(delta, this.scene.player.x >= 370, this.scene.player.x);
    this.drawBoss();
    this.label.setVisible(true);
    if (!f.hp) {
      this.label.setText('Path clear! Jump across');
      return;
    }
    const open = f.phase === 'open';
    const warning = f.phase === 'warn';
    const charging = warning || (f.phase === 'spit' && f.shot < f.volleySize);
    if (charging) {
      const charge = f.elapsed / (warning ? 1200 : 1050);
      const y = 161 + charge * 19;
      g.fillStyle(0xff9a3c, 0.7).fillRect(310, 181, 192, 1);
      g.fillStyle(0xe8572a).fillTriangle(502, 155, 513, 155, 501, y + 3);
      this.charge.setPosition(502, y).setScale((0.4 + charge * 0.75) / 3)
        .setFrame(frame('lava_ball', Math.floor(f.elapsed / 83) % 4)).setVisible(true);
    }
    if (warning) {
      this.spentShot = 0;
      this.eruptionHit = false;
    }
    if (f.phase === 'spit' && this.spentShot !== f.shot) {
      const x = 502 - f.elapsed * 0.215;
      this.ball.setPosition(x, 181).setFrame(frame('lava_ball', Math.floor(f.elapsed / 83) % 4)).setVisible(true);
      if (this.scene.hurtPlayerIn(new Phaser.Geom.Rectangle(x - 8, 173, 16, 16), 1, 540)) {
        this.spentShot = f.shot;
      }
    }
    if (f.phase === 'mark' || f.phase === 'erupt') {
      const width = SerpentTrial.columnWidth;
      const height = SerpentTrial.columnHeight;
      const left = f.targetX - width / 2;
      const top = 192 - height;
      if (f.phase === 'mark') {
        const progress = f.elapsed / SerpentTrial.markMs;
        g.fillStyle(0xb8321f, 0.34).fillRect(left, top, width, height);
        g.lineStyle(2, 0xff9a3c).strokeRect(left, top, width, height);
        g.fillStyle(0xffd36b).fillRect(left, 188, width, 4);
        g.fillRect(left, 188 - progress * height, width, 2);
        for (let i = 0; i < 9; i++) {
          const y = 187 - ((i * 13 + f.elapsed / 18) % (height - 8));
          g.fillRect(left + 2 + (i * 17) % (width - 5), y, 1, 3);
        }
        this.label.setText('Move out of the column!');
      } else {
        const area = new Phaser.Geom.Rectangle(left, top, width, height);
        this.column.setX(f.targetX).setFrame(frame('eruption', Math.floor(f.elapsed / 83) % 4)).setVisible(true);
        if (!this.eruptionHit) this.eruptionHit = this.scene.hurtPlayerIn(area, 1, f.targetX);
        this.label.setText('Eruption!');
      }
      return;
    }
    const incoming = f.hp === 3 ? 'Low fireball' : f.hp === 2 ? 'Two fireballs' : 'Two shots + eruption';
    const dodge = f.volleySize === 1 ? 'Jump!' : f.shot === 1 ? 'Jump!  1 / 2' : 'Jump!  2 / 2';
    this.label.setText(open ? 'From ice: shoot Wata' : f.phase === 'dive' ? 'Hit! Return to shore' :
      f.phase === 'idle' ? 'Move past the shrine' : warning ? incoming : dodge);
  }
}
