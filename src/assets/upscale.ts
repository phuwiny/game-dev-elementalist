import type Phaser from 'phaser';

/**
 * ขยาย texture ที่โหลดแล้วแบบ nearest factor เท่า พร้อม frame, trim และ pivot (ใช้กับ `?upscale`)
 * จำลองไฟล์ความละเอียดใหม่จาก Codex: ภาพเหมือนเดิมแต่ pixel มากขึ้น ถ้าโค้ดรองรับ density ถูก
 * ภาพในเกมต้องเหมือนตอนไม่ใช้ `?upscale` ทุก pixel
 */
export function upscaleTexture(textures: Phaser.Textures.TextureManager, key: string, factor: number): void {
  if (factor === 1 || !textures.exists(key)) return;
  const texture = textures.get(key);
  const source = texture.getSourceImage() as HTMLImageElement | HTMLCanvasElement;
  const frames = texture
    .getFrameNames()
    .map((name) => texture.get(name))
    .map((f) => ({
      name: f.name,
      cut: [f.cutX, f.cutY, f.cutWidth, f.cutHeight] as const,
      trim: f.trimmed ? ([f.realWidth, f.realHeight, f.x, f.y] as const) : null,
      pivot: f.customPivot ? ([f.pivotX, f.pivotY] as const) : null,
    }));
  textures.remove(key);

  const canvas = textures.createCanvas(key, source.width * factor, source.height * factor);
  if (!canvas) throw new Error(`Cannot upscale texture "${key}"`);
  canvas.context.imageSmoothingEnabled = false;
  canvas.context.drawImage(source, 0, 0, source.width * factor, source.height * factor);
  for (const f of frames) {
    const [x, y, w, h] = f.cut.map((v) => v * factor);
    const frame = canvas.add(f.name, 0, x, y, w, h);
    if (!frame) continue;
    if (f.trim) frame.setTrim(f.trim[0] * factor, f.trim[1] * factor, f.trim[2] * factor, f.trim[3] * factor, w, h);
    if (f.pivot) {
      frame.customPivot = true;
      frame.pivotX = f.pivot[0];
      frame.pivotY = f.pivot[1];
    }
  }
  canvas.refresh();
}
