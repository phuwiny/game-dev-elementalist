import Phaser from 'phaser';
import { useUiCamera } from '../ui/screen';
import { GAME_HEIGHT, GAME_WIDTH, SceneKey, TILE_SIZE } from '../config/constants';
import { ANIMATIONS_JSON, ATLASES, GALLERY_IMAGES, HUD_FONT, STAGE_SELECT_IMAGES, TILESETS, TITLE_IMAGES, BACKGROUNDS, fillTextureKey, setTextureDensity } from '../assets/manifest';
import { createGalleryPlaceholder, createGrayboxTiles, createPlaceholderAtlas, measureAtlasDensity, missingFrames } from '../assets/placeholders';
import { registerAnimations } from '../assets/animations';
import { upscaleBitmapFont, upscaleTexture } from '../assets/upscale';
import { measureHudFont } from '../ui/hudText';
import { UI_ART_DENSITY, WORLD_ART_DENSITY } from '../core/Density';
import { PALETTE, hex } from '../assets/palette';
import { REGISTRY_AVAILABLE_JSON, REGISTRY_MULTI_ATLAS } from './BootScene';
import { LEVELS, mapCacheKey } from '../levels';

export const GRAYBOX_TILES = 'graybox_tiles';
/** `?upscale`: จำลองไฟล์ความละเอียดใหม่ (src/assets/upscale.ts) */
export const UPSCALE = new URLSearchParams(window.location.search).has('upscale');
const ANIMATIONS_KEY = 'animations';

/**
 * โหลด asset ตาม manifest.ts
 * atlas ไหนโหลดไม่ได้ (ยังไม่มีไฟล์จาก Codex) จะสร้าง placeholder แทน
 */
export class PreloadScene extends Phaser.Scene {
  private readonly failed = new Set<string>();

  constructor() {
    super(SceneKey.Preload);
  }

  preload(): void {
    useUiCamera(this);
    const bar = this.add.rectangle(GAME_WIDTH / 2 - 100, GAME_HEIGHT / 2, 0, 6, hex(PALETTE.magic)).setOrigin(0, 0.5);
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 204, 10).setStrokeStyle(1, hex(PALETTE.neutral3));
    this.load.on(Phaser.Loader.Events.PROGRESS, (v: number) => bar.setSize(200 * v, 6));

    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
      // atlas เป็น MultiFile: ชื่อ key ของไฟล์ย่อยเท่ากับ key ของ atlas
      this.failed.add(file.key);
    });

    const available = (this.registry.get(REGISTRY_AVAILABLE_JSON) as Set<string> | undefined) ?? new Set<string>();
    const multi = (this.registry.get(REGISTRY_MULTI_ATLAS) as Set<string> | undefined) ?? new Set<string>();
    for (const atlas of ATLASES) {
      if (!available.has(atlas.json)) this.failed.add(atlas.key);
      // atlas หลายหน้า: ภาพแต่ละหน้าอยู่โฟลเดอร์เดียวกับ JSON ตามชื่อใน textures[].image
      else if (multi.has(atlas.json)) this.load.multiatlas(atlas.key, atlas.json, atlas.json.slice(0, atlas.json.lastIndexOf('/') + 1));
      else this.load.atlas(atlas.key, atlas.png, atlas.json);
    }
    // tileset และ background เป็นภาพเดี่ยว ถ้าโหลดไม่ได้ GameScene ใช้ graybox / สีพื้นแทน
    for (const t of TILESETS) this.load.image(t.key, t.png);
    for (const b of BACKGROUNDS) this.load.image(b.key, b.png);
    this.load.bitmapFont(HUD_FONT.key, HUD_FONT.png, HUD_FONT.xml);
    for (const t of Object.values(TITLE_IMAGES)) this.load.image(t.key, t.png);
    for (const w of STAGE_SELECT_IMAGES) this.load.image(w.key, w.png);
    for (const g of GALLERY_IMAGES) if (available.has(g.png)) this.load.image(g.key, g.png);
    if (available.has(ANIMATIONS_JSON)) this.load.json(ANIMATIONS_KEY, ANIMATIONS_JSON);
    else this.failed.add(ANIMATIONS_KEY);
    // ด่าน Tiled เป็นของฝั่งโค้ด ต้องมีเสมอ ถ้าโหลดไม่ได้ให้ error ชัด ๆ
    for (const level of LEVELS) {
      if (level.map) this.load.json(mapCacheKey(level.key), level.map);
    }
  }

  create(): void {
    const placeholders: string[] = [];
    const partial: string[] = [];
    for (const atlas of ATLASES) {
      if (this.failed.has(atlas.key) || !this.textures.exists(atlas.key)) {
        createPlaceholderAtlas(this.textures, atlas);
        placeholders.push(atlas.key);
        continue;
      }
      // ?upscale: ขยายไฟล์จริงเป็น density เป้าหมาย เพื่อตรวจว่าโค้ดรองรับไฟล์ความละเอียดใหม่ (ภาพต้องเหมือนเดิม)
      // boss ข้ามไว้: ขยาย 3 เท่าเป็น texture เดียว 3072×4662 ใหญ่เกินหน่วยความจำของ browser ทดสอบ (ไฟล์จริงต้องแบ่งหน้า ART_HANDOFF.md หัวข้อ 3.3)
      if (UPSCALE && atlas.key !== 'boss_bramble_king' && this.textures.get(atlas.key).source.length === 1) {
        const now = measureAtlasDensity(this.textures, atlas);
        if (now !== null && atlas.density !== undefined && atlas.density % now === 0) upscaleTexture(this.textures, atlas.key, atlas.density / now);
      }
      // density ของไฟล์จริง (Codex อาจยังส่งไฟล์ความละเอียดเดิม) ทุก sprite ใช้ค่านี้ผ่าน textureScale
      const measured = measureAtlasDensity(this.textures, atlas);
      if (measured === null) console.warn(`[assets] ${atlas.key}: frame size does not match any density, check ART_HANDOFF.md`);
      const density = measured ?? atlas.density ?? 1;
      setTextureDensity(atlas.key, density);
      // atlas จริงส่งมาบางท่า: เติม placeholder เฉพาะ frame ที่ยังไม่มี ลง texture แยก ที่ density เดียวกับไฟล์จริง
      const missing = missingFrames(this.textures, atlas);
      if (missing.size > 0) {
        createPlaceholderAtlas(this.textures, atlas, { key: fillTextureKey(atlas.key), only: missing, density });
        partial.push(`${atlas.key} (${missing.size} frames)`);
      }
    }
    if (placeholders.length > 0) {
      console.info(`[assets] using placeholders for: ${placeholders.join(', ')}`);
    }
    if (partial.length > 0) {
      console.info(`[assets] filling missing frames with placeholders: ${partial.join(', ')}`);
    }
    if (UPSCALE) {
      for (const t of TILESETS) {
        if (this.textures.exists(t.key) && this.textures.get(t.key).getSourceImage().width === 288) {
          upscaleTexture(this.textures, t.key, WORLD_ART_DENSITY);
        }
      }
      for (const b of BACKGROUNDS) {
        if (this.textures.exists(b.key) && this.textures.get(b.key).getSourceImage().height === 360) {
          upscaleTexture(this.textures, b.key, UI_ART_DENSITY);
        }
      }
      upscaleBitmapFont(this.textures, this.cache, HUD_FONT.key, UI_ART_DENSITY);
    }
    measureHudFont(this.cache);
    createGrayboxTiles(this.textures, GRAYBOX_TILES, TILE_SIZE);
    const galleryPlaceholders = GALLERY_IMAGES.filter((g) => !this.textures.exists(g.key));
    for (const g of galleryPlaceholders) {
      createGalleryPlaceholder(this.textures, g.key, LEVELS.find((l) => l.key === g.level)?.name ?? g.level);
    }
    if (galleryPlaceholders.length > 0) {
      console.info(`[assets] gallery placeholders: ${galleryPlaceholders.map((g) => g.key).join(', ')}`);
    }

    const overrides = this.failed.has(ANIMATIONS_KEY) ? null : this.cache.json.get(ANIMATIONS_KEY);
    registerAnimations(this, overrides);

    this.scene.start(SceneKey.Title);
  }
}
