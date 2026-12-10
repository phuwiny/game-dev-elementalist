import Phaser from 'phaser';
import { TILE_SIZE } from '../config/constants';
import type { LevelArt } from '../core/LevelParser';
import { gidToTileId, isFlippedH } from '../core/TiledLevel';
import { detectDensity } from '../core/Density';
import { setTextureDensity } from '../assets/manifest';

/** depth ของชั้นตกแต่งชั้นแรก (หลัง terrain และหลังตัวละครทุกตัว) ชั้นถัดไปสูงขึ้นทีละ 0.1 แต่ยังต่ำกว่า terrain */
const DECOR_DEPTH = -1.5;

/**
 * density ของไฟล์ tileset จริง (pixel ไฟล์ต่อ world px) เทียบความกว้างไฟล์กับ imagewidth ที่ density 1 ในแผนที่
 * ไฟล์ขนาดผิดสเปกหรือแผนที่ไม่มี imagewidth ใช้ 1
 */
function tilesetDensity(scene: Phaser.Scene, art: LevelArt): number {
  const width = (scene.textures.get(art.tileset).getSourceImage() as { width: number }).width;
  const density = art.imageWidth > 0 ? detectDensity(art.imageWidth, 1, width) : 1;
  if (density === null) console.warn(`[assets] ${art.tileset}: width ${width} is not a whole density of ${art.imageWidth}`);
  setTextureDensity(art.tileset, density ?? 1);
  return density ?? 1;
}

/**
 * tilemap วาด tile ตามขนาดใน tileset จึงสร้าง map ที่ tile 16 × density แล้วย่อ layer กลับ
 * ตาราง 16 px ของด่าน (แผนที่ Tiled, ชน, getTileAtWorldXY) จึงเหมือนเดิมทุก density
 */
function createLayer(scene: Phaser.Scene, art: LevelArt, grid: readonly (readonly number[])[], density: number): Phaser.Tilemaps.TilemapLayer {
  const data = grid.map((row) => row.map((gid) => gidToTileId(gid, art.firstgid)));
  const size = TILE_SIZE * density;
  const map = scene.make.tilemap({ data, tileWidth: size, tileHeight: size });
  const tileset = map.addTilesetImage(art.tileset, art.tileset, size, size, art.margin * density, art.spacing * density);
  if (!tileset) throw new Error(`Cannot create tileset "${art.tileset}"`);
  const layer = map.createLayer(0, tileset, 0, 0) as Phaser.Tilemaps.TilemapLayer | null;
  if (!layer) throw new Error(`Cannot create tile layer for "${art.tileset}"`);
  layer.setScale(1 / density);
  grid.forEach((row, r) =>
    row.forEach((gid, c) => {
      if (isFlippedH(gid)) {
        const tile = layer.getTileAt(c, r);
        if (tile) tile.flipX = true;
      }
    }),
  );
  return layer;
}

/**
 * วาด terrain และ decor ของด่าน Tiled ด้วย tileset จริง (ตาม gid ในไฟล์แผนที่)
 * terrain ชนเฉพาะ tile ที่มี property `collides` ส่วน one-way และ hazard แยกไปสร้าง hitbox เอง
 */
export function buildArtTerrain(scene: Phaser.Scene, art: LevelArt): Phaser.Tilemaps.TilemapLayer {
  const density = tilesetDensity(scene, art);
  art.decor.forEach((grid, i) => {
    if (grid.some((row) => row.some((gid) => gid !== 0))) createLayer(scene, art, grid, density).setDepth(DECOR_DEPTH + i * 0.1);
  });
  const terrain = createLayer(scene, art, art.terrain, density);
  terrain.setCollision(art.collidingIds);
  return terrain;
}
