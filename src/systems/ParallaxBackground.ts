import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, WORLD_SCALE } from '../config/constants';
import type { WorldBackground } from '../assets/manifest';
import { onRenderScaleChanged } from './Display';
import { detectDensity } from '../core/Density';

/** depth ต่ำกว่าทุกอย่างในด่าน (decor = -1) */
const BASE_DEPTH = -10;

/**
 * background หลายชั้นของโลก วางเต็มจอ ไม่ขยับตามกล้องโดยตรง (scrollFactor 0)
 * ภาพสูง 360 × density (1 หรือ 2) ย่อ 1/(WORLD_SCALE × density) เพื่อชดเชย zoom ของกล้องด่าน จึงแสดงเต็มจอ 640×360 logical พอดี
 * density อ่านจากความสูงของไฟล์แต่ละชั้น (ไฟล์เดิม 640×360 = 1, ไฟล์ใหม่ 1280×720 = 2)
 * แต่ละชั้นเลื่อนแนวนอนตามกล้องด้วยสัดส่วน parallax และวนซ้ำ
 */
export class ParallaxBackground {
  private readonly layers: { sprite: Phaser.GameObjects.TileSprite; parallax: number; density: number }[] = [];

  constructor(
    scene: Phaser.Scene,
    private readonly def: WorldBackground,
    private readonly camera: Phaser.Cameras.Scene2D.Camera,
  ) {
    def.layers.forEach((layer, i) => {
      if (!scene.textures.exists(layer.key)) return;
      const sprite = scene.add
        .tileSprite(camera.width / 2, camera.height / 2, GAME_WIDTH, GAME_HEIGHT, layer.key)
        .setScrollFactor(0)
        .setDepth(BASE_DEPTH + i);
      const entry = { sprite, parallax: layer.parallax, density: 1 };
      this.fit(entry);
      this.layers.push(entry);
    });
    // canvas resize เปลี่ยนขนาดกล้อง ย้ายกลางจอใหม่ทันที (ตอนหยุดเกม update() ไม่ทำงานแต่ฉากหลังยังวาดใต้ Pause)
    onRenderScaleChanged(scene, () => this.recenter());
  }

  private recenter(): void {
    for (const { sprite } of this.layers) sprite.setPosition(this.camera.width / 2, this.camera.height / 2);
  }

  /** ขนาดกรอบเป็น pixel ของไฟล์ และ scale ตาม density ของ texture ที่ใช้อยู่ (ชั้น far ของสนามบอสอาจคนละ density) */
  private fit(entry: { sprite: Phaser.GameObjects.TileSprite; density: number }): void {
    const height = entry.sprite.texture.getSourceImage().height;
    const density = detectDensity(GAME_HEIGHT, 1, height);
    if (density === null) console.warn(`[assets] ${entry.sprite.texture.key}: height ${height} is not a whole density of ${GAME_HEIGHT}`);
    entry.density = density ?? 1;
    entry.sprite.setSize(GAME_WIDTH * entry.density, GAME_HEIGHT * entry.density).setScale(1 / (WORLD_SCALE * entry.density));
  }

  get isEmpty(): boolean {
    return this.layers.length === 0;
  }

  /** สลับชั้นไกลสุดเป็นภาพของสนามบอส (on) หรือกลับเป็นภาพปกติ (off) */
  setBossArena(on: boolean): void {
    const far = this.layers[0];
    if (!far) return;
    const key = on ? this.def.bossFar.key : this.def.layers[0].key;
    if (!far.sprite.scene.textures.exists(key)) return;
    far.sprite.setTexture(key);
    this.fit(far);
  }

  update(): void {
    for (const { sprite, parallax, density } of this.layers) {
      // เลื่อนทีละ 1 logical px เต็มหน่วย (= density pixel ของไฟล์) ไม่ให้ภาพสั่น
      sprite.tilePositionX = Math.round(this.camera.scrollX * WORLD_SCALE * parallax) * density;
    }
  }
}
