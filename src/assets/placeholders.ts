/**
 * สร้าง texture แทนชั่วคราวเมื่อยังไม่มีไฟล์ asset จริงจาก Codex
 *
 * ชื่อ frame และขนาดตรงกับ manifest.ts ทุกตัว ดังนั้นเมื่อวางไฟล์จริงลงไป
 * เกมจะใช้ไฟล์จริงทันทีโดยไม่ต้องแก้โค้ด ภาพที่วาดที่นี่ตั้งใจให้ดูหยาบ
 * เพื่อไม่ให้ถูกเข้าใจผิดว่าเป็น art จริง แต่ยังสื่อดีไซน์ของ Aclaire ได้พอทดสอบ
 */
import type Phaser from 'phaser';
import { type AtlasDef, frameName } from './manifest';
import { detectDensity, scaleDensity } from '../core/Density';
import { PALETTE as C } from './palette';

interface FrameInfo {
  name: string;
  anim: string;
  index: number;
  count: number;
  w: number;
  h: number;
}

type Painter = (p: PixelPen, f: FrameInfo) => void;

/** วาด pixel ด้วยพิกัดจำนวนเต็มเท่านั้น (ไม่มี anti-aliasing) */
export class PixelPen {
  constructor(private readonly ctx: CanvasRenderingContext2D) {}

  rect(x: number, y: number, w: number, h: number, color: string): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  px(x: number, y: number, color: string): void {
    this.rect(x, y, 1, 1, color);
  }

  /** เส้นตรงแบบ Bresenham ความหนา t */
  line(x0: number, y0: number, x1: number, y1: number, t: number, color: string): void {
    let x = Math.round(x0);
    let y = Math.round(y0);
    const xe = Math.round(x1);
    const ye = Math.round(y1);
    const dx = Math.abs(xe - x);
    const dy = -Math.abs(ye - y);
    const sx = x < xe ? 1 : -1;
    const sy = y < ye ? 1 : -1;
    let err = dx + dy;
    const off = Math.floor(t / 2);
    for (;;) {
      this.rect(x - off, y - off, t, t, color);
      if (x === xe && y === ye) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }

  disc(cx: number, cy: number, r: number, color: string): void {
    for (let y = -r; y <= r; y += 1) {
      const half = Math.floor(Math.sqrt(r * r - y * y));
      this.rect(cx - half, cy + y, half * 2 + 1, 1, color);
    }
  }
}

/**
 * ตัวขยายของ placeholder ต่อ atlas: ภาพ Aclaire แบบหยาบวาดไว้สูง ~40 px
 * ขยาย 1.5 เท่าให้สูงใกล้ V4 (~62 px ในเกม)
 */
const PAINT_SCALE: Record<string, number> = { player: 1.5 };

/**
 * สร้าง placeholder ให้ atlas หนึ่งชุด
 * - ไม่ระบุ options: แทน atlas ทั้งชุด (ไฟล์จริงยังไม่มีหรือโหลดไม่ได้)
 * - ระบุ only: สร้างเฉพาะ frame เหล่านั้นลง texture แยก (key) ใช้เติมท่าที่ไฟล์จริงยังไม่มี
 */
export function createPlaceholderAtlas(
  textures: Phaser.Textures.TextureManager,
  atlas: AtlasDef,
  options: { key?: string; only?: ReadonlySet<string>; density?: number } = {},
): void {
  const key = options.key ?? atlas.key;
  if (textures.exists(key)) textures.remove(key);

  const only = options.only;
  // ขนาด frame ตาม density ที่ขอ (ค่าเริ่มต้น = density ที่ประกาศ) ให้ frame ที่เติมเข้ากับไฟล์จริงที่ยัง density เดิม
  const declared = atlas.density ?? 1;
  const density = options.density ?? declared;
  const frames = listFrames(atlas)
    .filter((f) => !only || only.has(f.name))
    .map((f) => ({ ...f, w: scaleDensity(f.w, declared, density), h: scaleDensity(f.h, declared, density) }));
  if (frames.length === 0) return;
  const layout = packFrames(frames, 4096, 1);
  const canvas = textures.createCanvas(key, layout.width, layout.height);
  if (!canvas) throw new Error(`Cannot create placeholder texture "${key}"`);

  const ctx = canvas.context;
  ctx.imageSmoothingEnabled = false;
  const pen = new PixelPen(ctx);
  const painter = PAINTERS[atlas.key] ?? paintUnknown;

  // วาด placeholder ที่ขนาดเล็ก แล้วขยายแบบ pixel ให้เต็ม frame จริง (density × ขนาดตัวละคร)
  const unit = density * (PAINT_SCALE[atlas.key] ?? 1);

  for (const f of frames) {
    const pos = layout.positions.get(f.name);
    if (!pos) continue;
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.beginPath();
    ctx.rect(0, 0, f.w, f.h);
    ctx.clip();
    const vw = Math.floor(f.w / unit);
    const vh = Math.floor(f.h / unit);
    // จัดกึ่งกลางล่าง ให้ฝ่าเท้าอยู่แถวล่างสุดของ frame
    ctx.translate(Math.floor((f.w - vw * unit) / 2), f.h - vh * unit);
    ctx.scale(unit, unit);
    painter(pen, { ...f, w: vw, h: vh });
    ctx.restore();
    canvas.add(f.name, 0, pos.x, pos.y, f.w, f.h);
  }
  canvas.refresh();
}

/**
 * ภาพ gallery แทนชั่วคราวจนกว่า Codex จะ export concept art (ART_HANDOFF.md หัวข้อ 8.1)
 * วาดที่ครึ่งหนึ่งของขนาดจริง (640×360) ฉากหลังเป็นแถบสีป่าไฟตามโลก 1 พร้อมป้ายบอกว่าเป็นภาพแทน
 */
export function createGalleryPlaceholder(textures: Phaser.Textures.TextureManager, key: string, caption: string): void {
  if (textures.exists(key)) textures.remove(key);
  const w = 640;
  const h = 360;
  const canvas = textures.createCanvas(key, w, h);
  if (!canvas) throw new Error(`Cannot create placeholder texture "${key}"`);
  const ctx = canvas.context;
  const bands = [C.neutral1, C.fire1, C.fire2, C.foliage1, C.neutral1];
  bands.forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, Math.round((i * h) / bands.length), w, Math.ceil(h / bands.length));
  });
  ctx.strokeStyle = C.gold;
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.fillStyle = C.highlight;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 28px monospace';
  ctx.fillText('CONCEPT ART', w / 2, h / 2 - 24);
  ctx.font = '18px monospace';
  ctx.fillText(caption, w / 2, h / 2 + 12);
  ctx.fillStyle = C.neutral4;
  ctx.font = '14px monospace';
  ctx.fillText('placeholder - waiting for the final image', w / 2, h / 2 + 44);
  canvas.refresh();
}

/** Texture สำหรับด่าน graybox: 0 = พื้นทึบ, 1 = พื้นผิวบน, 2 = หนาม */
export function createGrayboxTiles(textures: Phaser.Textures.TextureManager, key: string, tile: number): void {
  if (textures.exists(key)) return;
  const canvas = textures.createCanvas(key, tile * 3, tile);
  if (!canvas) throw new Error(`Cannot create texture "${key}"`);
  const pen = new PixelPen(canvas.context);

  // 0: พื้นทึบ
  pen.rect(0, 0, tile, tile, C.neutral2);
  pen.rect(0, 0, tile, 1, C.neutral3);
  pen.rect(0, 0, 1, tile, C.neutral3);
  pen.rect(4, 5, 2, 2, C.neutral1);
  pen.rect(10, 11, 2, 2, C.neutral1);

  // 1: พื้นผิวบน (หญ้า)
  const o = tile;
  pen.rect(o, 0, tile, tile, C.neutral2);
  pen.rect(o, 0, tile, 4, C.foliage2);
  pen.rect(o, 0, tile, 1, C.foliage3);
  for (let x = 1; x < tile; x += 3) pen.px(o + x, 4, C.foliage1);

  // 2: หนาม
  const s = tile * 2;
  for (let i = 0; i < 4; i += 1) {
    const bx = s + i * 4;
    for (let y = 0; y < 8; y += 1) {
      const half = Math.floor(y / 4);
      pen.rect(bx + 2 - half - 1, 8 + y, half * 2 + 2, 1, y < 2 ? C.highlight : C.neutral4);
    }
  }
  pen.rect(s, tile - 2, tile, 2, C.neutral1);

  canvas.refresh();
}

/** ชื่อ frame ตาม manifest ที่ texture ที่โหลดมายังไม่มี */
export function missingFrames(textures: Phaser.Textures.TextureManager, atlas: AtlasDef): Set<string> {
  const texture = textures.get(atlas.key);
  return new Set(listFrames(atlas).map((f) => f.name).filter((n) => !texture.has(n)));
}

/**
 * density ของ atlas จริงที่โหลดมา วัดจาก frame แรกที่มีอยู่ในไฟล์เทียบกับขนาดที่ประกาศ
 * คืน null ถ้าไม่มี frame ที่ประกาศไว้เลย หรือขนาดไม่เป็น density จำนวนเต็ม (ไฟล์ผิดสเปก)
 */
export function measureAtlasDensity(textures: Phaser.Textures.TextureManager, atlas: AtlasDef): number | null {
  const texture = textures.get(atlas.key);
  const declared = atlas.density ?? 1;
  for (const f of listFrames(atlas)) {
    if (!texture.has(f.name)) continue;
    const frame = texture.get(f.name);
    const dw = detectDensity(f.w, declared, frame.realWidth);
    const dh = detectDensity(f.h, declared, frame.realHeight);
    return dw !== null && dw === dh ? dw : null;
  }
  return null;
}

function listFrames(atlas: AtlasDef): FrameInfo[] {
  const out: FrameInfo[] = [];
  for (const a of atlas.anims) {
    for (let i = 0; i < a.frames; i += 1) {
      out.push({
        name: frameName(a.name, i),
        anim: a.name,
        index: i,
        count: a.frames,
        w: a.width ?? atlas.frameWidth,
        h: a.height ?? atlas.frameHeight,
      });
    }
  }
  for (const s of atlas.stills ?? []) {
    out.push({
      name: s.name,
      anim: s.name,
      index: 0,
      count: 1,
      w: s.width ?? atlas.frameWidth,
      h: s.height ?? atlas.frameHeight,
    });
  }
  return out;
}

function packFrames(frames: FrameInfo[], maxWidth: number, pad: number) {
  const positions = new Map<string, { x: number; y: number }>();
  let x = pad;
  let y = pad;
  let rowH = 0;
  let width = 0;
  for (const f of frames) {
    if (x + f.w + pad > maxWidth) {
      x = pad;
      y += rowH + pad;
      rowH = 0;
    }
    positions.set(f.name, { x, y });
    x += f.w + pad;
    rowH = Math.max(rowH, f.h);
    width = Math.max(width, x);
  }
  return { positions, width: Math.max(width, 1), height: y + rowH + pad };
}

// ---------------------------------------------------------------------------
// Painters
// ---------------------------------------------------------------------------

const PAINTERS: Record<string, Painter> = {
  player: paintAclaire,
  boss_bramble_king: paintBrambleKing,
  spirits: paintSpirits,
  spirits_hd: paintSpirits,
  objects: paintObjects,
  enemies_w1: paintEnemiesW1,
  items: paintItems,
  fx: paintFx,
  ui: paintUi,
};

function paintUnknown(p: PixelPen, f: FrameInfo): void {
  p.rect(0, 0, f.w, f.h, C.magic);
  p.rect(1, 1, f.w - 2, f.h - 2, C.neutral1);
}

/**
 * Aclaire v2 (art/reference/aclaire_character_sheet_v2.png) แบบหยาบ:
 * ผมส้มหางม้าสูง เสื้อแขนกุดชมพู เกราะอกเงิน กางเกงขาสั้น tan
 * ถุงเท้าเทาเข้มเหนือเข่า บูทดำขอบขาว ดาบใหญ่ฝักดำตั้งเกือบตรงบนหลัง
 */
function paintAclaire(p: PixelPen, f: FrameInfo): void {
  const cx = Math.floor(f.w / 2);
  const t = f.count > 1 ? f.index / (f.count - 1) : 0;

  if (f.anim === 'dead') {
    paintAclaireLying(p, f, cx, t);
    return;
  }

  let bob = 0;
  let legA = 0;
  let legB = 0;
  let tuck = 0;
  let blink = false;
  switch (f.anim) {
    case 'idle':
      bob = f.index === 2 || f.index === 3 ? 1 : 0;
      blink = f.index === 4;
      break;
    case 'run': {
      const phase = (f.index / f.count) * Math.PI * 2;
      legA = Math.round(Math.sin(phase) * 3);
      legB = -legA;
      bob = Math.abs(Math.round(Math.cos(phase))) === 1 ? 0 : 1;
      break;
    }
    case 'jump_up':
    case 'jump_peak':
      tuck = 3;
      legA = 2;
      legB = -1;
      break;
    case 'fall':
      tuck = 1;
      legA = -1;
      legB = 2;
      break;
    case 'land':
      bob = f.index === 0 ? 2 : 1;
      break;
    case 'hurt':
      legA = -2;
      legB = 1;
      break;
    case 'double_jump':
      tuck = 5;
      legA = 2;
      legB = 2;
      break;
    case 'dash':
      legA = -3;
      legB = 3;
      bob = 2;
      break;
    case 'glide':
      tuck = 1;
      legA = -1;
      legB = 1;
      break;
    case 'ground_slam':
      tuck = f.index < 3 ? 4 : 0;
      bob = f.index >= 3 ? 3 : 0;
      break;
    default:
      break;
  }

  const foot = f.h - 1 - tuck;
  const top = foot - 39 + bob;
  const attacking = f.anim.startsWith('attack');

  // ดาบบนหลัง: ปุ่มด้าม ด้าม กันมือ และฝักอยู่บนแกนตรงเส้นเดียว เกือบตั้งตรงหลังแผ่นหลัง
  // ตอนฟันดาบ ด้ามหายไปจากหลัง เหลือฝักเปล่า
  // แกนดาบ: ปุ่มด้ามเหนือไหล่หลังศีรษะ → ปลายฝักใกล้น่อง
  p.line(cx - 8, top + 12, cx - 3, top + 34, 4, C.neutral3);
  p.line(cx - 8, top + 12, cx - 3, top + 34, 2, C.outline);
  if (!attacking) {
    p.rect(cx - 10, top + 11, 5, 1, C.gold); // กันมือ
    p.line(cx - 9, top + 7, cx - 8, top + 10, 2, C.gold); // ด้าม
    p.px(cx - 9, top + 8, C.foliage2);
    p.rect(cx - 10, top + 5, 2, 2, C.fire2); // ปุ่มด้ามสีแดง
  }

  // ขา: ต้นขาสีผิว → ถุงเท้าเทาเข้มเหนือเข่า → บูทดำขอบขาว พื้นขาว
  const legY = top + 27;
  for (const [dx, swing] of [
    [-3, legA],
    [2, legB],
  ] as const) {
    const lx = cx + dx + swing;
    p.rect(lx, legY, 3, 2, C.skin3);
    p.rect(lx, legY + 2, 3, foot - legY - 8, C.neutral2);
    p.rect(lx, legY + 2, 3, 1, C.neutral3);
    p.rect(lx - 1, foot - 6, 5, 6, C.outline);
    p.rect(lx - 1, foot - 6, 5, 1, C.highlight);
    p.rect(lx - 1, foot, 5, 1, C.highlight);
  }

  // กางเกงขาสั้น tan + เข็มขัดน้ำตาล
  p.rect(cx - 5, top + 21, 11, 6, C.earth);
  p.rect(cx - 5, top + 26, 11, 1, C.earth2);
  p.rect(cx - 5, top + 20, 11, 1, C.wood1);
  // เสื้อแขนกุดชมพู + คอตั้ง
  p.rect(cx - 5, top + 13, 11, 7, C.pink2);
  p.rect(cx - 5, top + 13, 2, 7, C.pink1);
  p.rect(cx - 1, top + 12, 4, 2, C.pink2);
  // เกราะอกเล็กสีเงิน
  p.rect(cx, top + 15, 5, 3, C.neutral4);
  p.rect(cx, top + 15, 5, 1, C.highlight);
  p.rect(cx, top + 17, 5, 1, C.neutral3);
  // สายสะพายดำพาดทแยงทับเกราะ
  p.line(cx - 4, top + 13, cx + 4, top + 19, 1, C.outline);
  // แขน
  if (f.anim === 'cast') {
    // ยื่นมือไปข้างหน้าปล่อยพลัง
    p.rect(cx - 7, top + 15, 2, 7, C.skin2);
    p.rect(cx + 5, top + 15, 7, 2, C.skin2);
    p.rect(cx + 12, top + 14, 2, 4, C.magic);
  } else if (f.anim === 'glide') {
    p.rect(cx - 13, top + 14, 8, 2, C.skin2);
    p.rect(cx + 6, top + 14, 8, 2, C.skin2);
  } else if (f.anim === 'dash') {
    p.rect(cx - 9, top + 16, 4, 2, C.skin2);
    p.rect(cx + 6, top + 16, 5, 2, C.skin2);
  } else if (!attacking) {
    p.rect(cx - 7, top + 15, 2, 7, C.skin2);
    p.rect(cx + 6, top + 15, 2, 7, C.skin2);
    p.px(cx + 6, top + 20, C.gold);
  }

  // หัว
  const hy = top + 6;
  p.disc(cx, hy, 6, C.skin3);
  // ผมส้มฟู + หน้าม้า
  p.rect(cx - 7, hy - 7, 14, 5, C.fire3);
  p.rect(cx - 7, hy - 3, 4, 7, C.fire3);
  p.rect(cx + 1, hy - 3, 5, 2, C.fire3);
  p.px(cx + 4, hy - 1, C.fire3);
  p.rect(cx - 6, hy - 7, 11, 1, C.gold);
  p.rect(cx - 7, hy + 1, 2, 3, C.fire);
  // หางม้าสูง + ยางรัดผมชมพู
  const tailSwing = f.anim === 'run' ? f.index % 2 : 0;
  p.rect(cx - 6, hy - 9, 3, 2, C.pink2);
  p.rect(cx - 11, hy - 10 + tailSwing, 6, 4, C.fire3);
  p.rect(cx - 13, hy - 7 + tailSwing, 4, 5, C.fire);
  p.px(cx - 10, hy - 10 + tailSwing, C.gold);
  // ตาสีฟ้า (หันขวา)
  if (blink) {
    p.rect(cx + 2, hy, 3, 1, C.outline);
  } else {
    p.rect(cx + 2, hy - 1, 2, 3, C.water);
    p.px(cx + 2, hy - 1, C.highlight);
  }

  if (attacking) paintSwordSwing(p, f, cx, top, t);

  if (f.anim === 'hurt') {
    // แสงแดงทับเพื่อบอกว่าโดนตี
    p.rect(cx - 6, top + 8, 2, 2, C.fire2);
    p.rect(cx + 6, top + 4, 2, 2, C.fire2);
  }
}

function paintSwordSwing(p: PixelPen, f: FrameInfo, cx: number, top: number, t: number): void {
  // มุมดาบตามจังหวะ: 1 ฟันแนวนอน, 2 ฟันเฉียงขึ้น, 3 ฟันหนักลงพื้น
  const ranges: Record<string, [number, number]> = {
    attack_1: [-1.9, 0.15],
    attack_2: [0.7, -1.2],
    attack_3: [-2.2, 1.05],
  };
  const [a0, a1] = ranges[f.anim] ?? [0, 0];
  const angle = a0 + (a1 - a0) * Math.min(1, t * 1.4);
  const hx = cx + 6;
  const hy = top + 18;
  const len = 24;
  const tx = hx + Math.cos(angle) * len;
  const ty = hy + Math.sin(angle) * len;
  // แขนจับดาบ
  p.rect(cx + 3, top + 16, 4, 2, C.skin2);
  // ใบดาบกว้าง
  p.line(hx, hy, tx, ty, 3, C.neutral4);
  p.line(hx, hy, tx, ty, 1, C.highlight);
  // ด้ามเหลือง-เขียว + ปุ่มแดง
  const bx = hx - Math.cos(angle) * 4;
  const by = hy - Math.sin(angle) * 4;
  p.line(hx, hy, bx, by, 2, C.gold);
  p.px((hx + bx) / 2, (hy + by) / 2, C.foliage2);
  p.rect(bx - 1, by - 1, 2, 2, C.fire2);
}

function paintAclaireLying(p: PixelPen, f: FrameInfo, cx: number, t: number): void {
  const y = f.h - 6;
  const fall = Math.round((1 - Math.min(1, t * 2)) * 8);
  p.rect(cx - 16, y - fall, 4, 4, C.outline);
  p.rect(cx - 12, y - fall, 4, 4, C.neutral2);
  p.rect(cx - 8, y - fall, 6, 4, C.earth);
  p.rect(cx - 2, y - fall, 8, 4, C.pink2);
  p.rect(cx + 1, y - fall, 3, 2, C.neutral4);
  p.disc(cx + 10, y + 2 - fall, 4, C.skin3);
  p.rect(cx + 8, y - 3 - fall, 8, 3, C.fire3);
  p.line(cx - 6, y - 2 - fall, cx + 8, y - 4 - fall, 2, C.outline);
}

function paintEnemiesW1(p: PixelPen, f: FrameInfo): void {
  if (f.anim.startsWith('leaf_wisp')) {
    paintLeafWisp(p, f);
    return;
  }
  if (f.anim.startsWith('thorn_beetle')) {
    paintThornBeetle(p, f);
    return;
  }
  if (!f.anim.startsWith('moss_slime')) {
    paintUnknown(p, f);
    return;
  }
  const t = f.count > 1 ? f.index / (f.count - 1) : 0;
  let squish = 0;
  let scale = 1;
  if (f.anim === 'moss_slime_move') squish = Math.round(Math.sin((f.index / f.count) * Math.PI * 2) * 2);
  if (f.anim === 'moss_slime_idle') squish = f.index % 2;
  if (f.anim === 'moss_slime_death') scale = 1 - t * 0.8;

  const w = Math.max(2, Math.round(22 * scale) + squish);
  const h = Math.max(2, Math.round(14 * scale) - squish);
  const x = Math.floor((f.w - w) / 2);
  const y = f.h - h;
  const body = f.anim === 'moss_slime_hurt' ? C.highlight : C.foliage3;
  p.rect(x, y + 2, w, h - 2, C.foliage1);
  p.rect(x + 1, y, w - 2, h - 2, body);
  p.rect(x + 2, y + 1, Math.max(1, w - 8), 2, C.foliage2);
  if (scale > 0.5) {
    p.rect(x + w - 8, y + 4, 2, 3, C.outline);
    p.rect(x + w - 4, y + 4, 2, 3, C.outline);
  }
}

function paintItems(p: PixelPen, f: FrameInfo): void {
  const cx = Math.floor(f.w / 2);
  if (f.anim === 'coin_spin') {
    const widths = [10, 8, 6, 4, 6, 8];
    const w = widths[f.index % widths.length];
    p.rect(cx - w / 2, 1, w, 10, C.earth4);
    p.rect(cx - w / 2, 1, Math.max(1, w / 2), 10, C.gold);
    p.rect(cx - w / 2, 0, w, 1, C.wood2);
    return;
  }
  if (f.anim === 'spirit_orb_pulse') {
    const r = 4 + (f.index % 2);
    p.disc(8, 8, r + 1, C.outline);
    p.disc(8, 8, r, C.magic);
    p.rect(6, 5, 2, 2, C.highlight);
    return;
  }
  if (f.anim === 'oneup_feather_float') {
    const bob = f.index === 1 || f.index === 2 ? 1 : 0;
    p.line(4, 13 - bob, 11, 2 - bob, 3, C.highlight);
    p.line(5, 13 - bob, 11, 3 - bob, 1, C.wind);
    return;
  }
  if (f.anim === 'spirit_shard_shine') {
    // ผลึกรูปข้าวหลามตัด กะพริบสว่างไล่ไปตาม frame
    const bob = f.index % 2;
    for (let i = 0; i < 6; i += 1) {
      const half = 1 + i * 1;
      p.rect(cx - half, 2 + i + bob, half * 2, 1, i < 3 ? C.pink2 : C.magic);
    }
    for (let i = 0; i < 6; i += 1) {
      const half = 6 - i;
      p.rect(cx - half, 8 + i + bob, half * 2, 1, i < 3 ? C.magic : C.pink1);
    }
    p.rect(cx - 2, 4 + bob, 2, 3, C.pink3);
    p.px(f.index % 3 === 0 ? cx + 3 : cx - 4, 5 + bob, C.highlight);
    return;
  }
  if (f.anim === 'heart_fruit_bob') {
    const y = f.index % 2;
    p.disc(5, 6 + y, 3, C.fire2);
    p.disc(10, 6 + y, 3, C.fire2);
    for (let i = 0; i < 5; i += 1) p.rect(3 + i, 8 + i + y, 10 - i * 2, 1, C.fire2);
    p.px(5, 5 + y, C.highlight);
    p.rect(7, 1 + y, 2, 3, C.foliage2);
    return;
  }
  if (f.anim.startsWith('checkpoint_shrine')) {
    p.rect(8, 16, 16, 32, C.neutral3);
    p.rect(8, 16, 3, 32, C.neutral4);
    p.rect(6, 44, 20, 4, C.neutral2);
    p.rect(6, 14, 20, 3, C.neutral2);
    const lit = f.anim === 'checkpoint_shrine_lit';
    const lighting = f.anim === 'checkpoint_shrine_lighting';
    const flame = lit ? 8 + (f.index % 2) * 2 : lighting ? Math.round((f.index / (f.count - 1)) * 9) : 0;
    p.rect(13, 26, 6, 10, lit || lighting ? C.magic : C.neutral1);
    if (flame > 0) {
      p.rect(12, 13 - flame, 8, flame, C.fire3);
      p.rect(14, 13 - flame + 2, 4, Math.max(1, flame - 2), C.gold);
    }
    return;
  }
  if (f.anim === 'goal_flag_wave') {
    p.rect(6, 4, 2, 60, C.neutral4);
    p.disc(7, 4, 2, C.gold);
    for (let x = 0; x < 20; x += 1) {
      const wave = Math.round(Math.sin(x / 3 + f.index) * 1.5);
      p.rect(8 + x, 7 + wave, 1, 12, x % 6 < 3 ? C.magic : C.pink2);
    }
    return;
  }
  paintUnknown(p, f);
}

function paintFx(p: PixelPen, f: FrameInfo): void {
  const t = f.count > 1 ? f.index / (f.count - 1) : 0;
  if (f.anim.startsWith('slash_')) {
    const r = 10 + Math.round(t * 4);
    const cx = 6;
    const cy = 16;
    const start = f.anim === 'slash_2' ? 0.6 : -1.2;
    const end = f.anim === 'slash_2' ? -1.2 : f.anim === 'slash_3' ? 1.4 : 1.0;
    const steps = 18;
    for (let i = 0; i <= steps * (0.4 + t * 0.6); i += 1) {
      const a = start + ((end - start) * i) / steps;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      p.rect(x, y, 2, 2, i % 3 === 0 ? C.gold : C.highlight);
    }
    return;
  }
  if (f.anim === 'checkpoint_spark') {
    const r = 1 + Math.round(t * 6);
    p.rect(8 - r, 7, r * 2 + 1, 1, C.gold);
    p.rect(7, 8 - r, 1, r * 2 + 1, C.gold);
    p.rect(7, 7, 2, 2, C.highlight);
    return;
  }
  if (f.anim === 'hit_spark') {
    const r = 2 + f.index * 2;
    p.rect(8 - r, 7, r * 2, 2, C.highlight);
    p.rect(7, 8 - r, 2, r * 2, C.highlight);
    p.rect(7, 7, 2, 2, C.gold);
    return;
  }
  if (f.anim === 'fireball') {
    p.disc(8, 8, 5, C.fire2);
    p.disc(8 + (f.index % 2), 8, 3, C.fire3);
    p.rect(7, 7, 2, 2, C.gold);
    p.rect(1, 7 + (f.index % 2), 3, 2, C.fire);
    return;
  }
  if (f.anim === 'fire_burst' || f.anim === 'water_splash') {
    const fire = f.anim === 'fire_burst';
    const r = 3 + Math.round(t * 11);
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      p.rect(16 + Math.cos(a) * r - 1, 16 + Math.sin(a) * r - 1, 3, 3, fire ? (i % 2 ? C.fire3 : C.gold) : i % 2 ? C.water : C.water3);
    }
    return;
  }
  if (f.anim === 'burn_status') {
    const h = 6 + (f.index % 2) * 3;
    p.rect(5, 16 - h, 6, h, C.fire);
    p.rect(7, 16 - h + 2, 2, h - 2, C.gold);
    return;
  }
  if (f.anim === 'water_bubble') {
    const r = 5 + (f.index % 2);
    p.disc(8, 8, r, C.water);
    p.disc(8, 8, r - 2, C.water3);
    p.rect(5, 5, 2, 2, C.highlight);
    return;
  }
  if (f.anim === 'freeze_overlay' || f.anim === 'freeze_shatter') {
    if (f.anim === 'freeze_overlay') {
      p.rect(3, 10, 26, 22, C.ice);
      p.rect(5, 12, 22, 18, C.water3);
      p.rect(7, 13, 4, 2, C.highlight);
      return;
    }
    const spread = Math.round(t * 10);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      p.rect(16 + Math.cos(a) * spread - 2, 20 + Math.sin(a) * spread - 2, 4, 4, C.ice);
    }
    return;
  }
  if (f.anim === 'wind_wave') {
    const x = Math.round(t * 16);
    for (let i = 0; i < 3; i += 1) {
      p.rect(x + i * 4, 8 + i * 6, 14 - i * 2, 2, i === 1 ? C.wind3 : C.wind);
    }
    return;
  }
  if (f.anim === 'dash_trail') {
    const a = 3 - f.index;
    for (let i = 0; i < a; i += 1) p.rect(4 + i * 6, 14 + i * 8, 20, 2, C.wind3);
    return;
  }
  if (f.anim === 'ground_slam_wave') {
    const w = 10 + Math.round(t * 50);
    p.rect(32 - w / 2, 26, w, 4, C.earth);
    p.rect(32 - w / 2, 24, 4, 4, C.earth4);
    p.rect(32 + w / 2 - 4, 24, 4, 4, C.earth4);
    return;
  }
  if (f.anim.startsWith('stone_shield')) {
    const t2 = f.count > 1 ? f.index / (f.count - 1) : 0;
    const n = f.anim === 'stone_shield_appear' ? f.index + 1 : f.anim === 'stone_shield_break' ? Math.round(4 * (1 - t2)) : 4;
    for (let i = 0; i < n; i += 1) {
      p.disc(8, 4 + i * 8, 4, C.earth1);
      p.disc(7, 3 + i * 8, 2, C.earth);
    }
    return;
  }
  if (f.anim.startsWith('earth_block')) {
    let h = 32;
    if (f.anim === 'earth_block_appear') h = Math.round(((f.index + 1) / f.count) * 32);
    if (f.anim === 'earth_block_crumble') h = Math.round((1 - f.index / f.count) * 32);
    const y = 32 - h;
    p.rect(0, y, 32, h, C.earth2);
    p.rect(1, y + 1, 30, Math.max(0, h - 2), C.earth);
    if (h > 6) {
      p.rect(2, y + 2, 28, 2, C.earth4);
      p.rect(8, y + 10, 6, 2, C.earth1);
      p.rect(18, y + 20, 8, 2, C.earth1);
    }
    return;
  }
  const aura = /^element_switch_aura_(\w+)$/.exec(f.anim);
  if (aura) {
    const color = ELEMENT_COLORS[aura[1]] ?? C.magic;
    const r = 6 + f.index * 3;
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2 + f.index * 0.3;
      p.rect(16 + Math.cos(a) * Math.min(r, 14) - 1, 26 + Math.sin(a) * r - 1, 2, 2, color);
    }
    return;
  }
  if (f.anim === 'poof') {
    const r = 3 + Math.round(t * 10);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      p.rect(16 + Math.cos(a) * r - 1, 16 + Math.sin(a) * r - 1, 3, 3, t > 0.6 ? C.neutral3 : C.neutral4);
    }
    return;
  }
  paintUnknown(p, f);
}

const ELEMENT_COLORS: Record<string, string> = {
  fire: C.fire,
  water: C.water,
  wind: C.wind,
  earth: C.earth,
};

function paintUi(p: PixelPen, f: FrameInfo): void {
  switch (f.name) {
    case 'heart_full':
    case 'heart_empty': {
      const fill = f.name === 'heart_full' ? C.fire2 : C.neutral1;
      p.disc(5, 6, 4, C.outline);
      p.disc(10, 6, 4, C.outline);
      for (let i = 0; i < 6; i += 1) p.rect(1 + i, 8 + i, 14 - i * 2, 1, C.outline);
      p.disc(5, 6, 3, fill);
      p.disc(10, 6, 3, fill);
      for (let i = 0; i < 5; i += 1) p.rect(2 + i, 8 + i, 12 - i * 2, 1, fill);
      if (f.name === 'heart_full') p.rect(4, 4, 2, 2, C.highlight);
      return;
    }
    case 'energy_bar_frame':
      p.rect(0, 0, f.w, f.h, C.outline);
      p.rect(1, 1, f.w - 2, f.h - 2, C.neutral1);
      return;
    case 'energy_bar_fill_normal':
      p.rect(0, 0, f.w, f.h, C.magic);
      p.rect(0, 0, f.w, 2, C.pink3);
      return;
    case 'energy_bar_fill_flash':
      p.rect(0, 0, f.w, f.h, C.highlight);
      return;
    case 'element_slot_select':
      p.rect(0, 0, f.w, f.h, C.gold);
      p.rect(2, 2, f.w - 4, f.h - 4, C.outline);
      return;
    case 'lives_icon':
      p.disc(8, 9, 6, C.skin3);
      p.rect(2, 2, 13, 5, C.fire3);
      p.rect(0, 1, 4, 3, C.fire);
      p.rect(10, 8, 2, 2, C.water2);
      return;
    case 'coin_icon':
      p.rect(1, 1, 10, 10, C.earth4);
      p.rect(1, 1, 5, 10, C.gold);
      return;
    case 'boss_bar_frame':
      p.rect(0, 0, f.w, f.h, C.outline);
      p.rect(1, 1, f.w - 2, f.h - 2, C.neutral1);
      return;
    case 'boss_bar_fill':
      p.rect(0, 0, f.w, f.h, C.fire2);
      p.rect(0, 0, f.w, 2, C.fire);
      return;
    case 'world_map_node_locked':
    case 'world_map_node_open':
    case 'world_map_node_cleared': {
      const fill = f.name.endsWith('locked') ? C.neutral2 : f.name.endsWith('open') ? C.fire : C.gold;
      p.disc(8, 8, 7, C.outline);
      p.disc(8, 8, 5, fill);
      if (f.name.endsWith('cleared')) p.rect(5, 7, 6, 2, C.outline);
      return;
    }
    case 'panel_9slice':
      p.rect(0, 0, f.w, f.h, C.outline);
      p.rect(1, 1, f.w - 2, f.h - 2, C.gold);
      p.rect(2, 2, f.w - 4, f.h - 4, C.outline);
      p.rect(4, 4, f.w - 8, f.h - 8, C.magic);
      p.rect(5, 5, f.w - 10, f.h - 10, C.outline);
      return;
    case 'button_normal':
    case 'button_hover':
    case 'button_pressed':
      p.rect(0, 0, f.w, f.h, C.outline);
      p.rect(1, 1, f.w - 2, f.h - 2, C.gold);
      p.rect(2, 2, f.w - 4, f.h - 4, f.name === 'button_hover' ? C.magic : f.name === 'button_pressed' ? C.neutral2 : C.outline);
      return;
    case 'cursor_arrow':
      for (let i = 0; i < 4; i += 1) p.rect(1 + i, i, 1, 8 - i * 2, C.gold);
      return;
    case 'stage_aclaire_pin':
      // หมุดวงกลมทอง ปลายแหลมลงล่าง (ปลายอยู่ที่ขอบล่างของ frame)
      p.disc(16, 15, 15, C.outline);
      p.disc(16, 15, 13, C.gold);
      p.disc(16, 15, 10, C.neutral1);
      for (let i = 0; i < 11; i += 1) p.rect(16 - Math.max(0, 5 - Math.floor(i / 2)), 30 + i, Math.max(1, 11 - i), 1, C.gold);
      return;
    case 'stage_focus_ring':
      p.rect(0, 4, f.w, f.h - 8, C.outline);
      p.rect(2, 6, f.w - 4, f.h - 12, C.gold);
      p.rect(4, 8, f.w - 8, f.h - 16, C.outline);
      return;
    case 'stage_shard_empty':
    case 'stage_shard_collected': {
      const fill = f.name.endsWith('collected') ? C.pink2 : C.neutral1;
      for (let i = 0; i < 5; i += 1) p.rect(4 - i, i, i * 2, 1, C.outline);
      for (let i = 0; i < 5; i += 1) p.rect(i, 5 + i, 8 - i * 2, 1, C.outline);
      p.rect(3, 2, 2, 6, fill);
      p.rect(2, 4, 4, 2, fill);
      return;
    }
    case 'hud_portrait_frame':
      // กรอบหน้าวงกลมซ้าย + รางเกจว่างสองแถว (ตำแหน่งตาม art/reports/phase_e.md)
      p.disc(36, 37, 34, C.outline);
      p.disc(36, 37, 31, C.gold);
      p.disc(36, 37, 28, C.skin3);
      p.rect(77, 19, 80, 12, C.outline);
      p.rect(79, 21, 76, 8, C.neutral1);
      p.rect(77, 36, 80, 12, C.outline);
      p.rect(79, 38, 76, 8, C.neutral1);
      return;
    case 'hud_fill_hp':
      p.rect(0, 0, f.w, f.h, C.fire2);
      p.rect(0, 0, f.w, 2, C.fire);
      return;
    case 'hud_fill_spirit':
      p.rect(0, 0, f.w, f.h, C.water2);
      p.rect(0, 0, f.w, 2, C.water3);
      return;
    case 'hud_fill_denied':
      p.rect(0, 0, f.w, f.h, C.highlight);
      return;
    default:
      break;
  }
  const flame = /^hud_flame_(\w+)$/.exec(f.name);
  if (flame) {
    const color = ELEMENT_COLORS[flame[1]] ?? C.magic;
    p.disc(36, 37, 36, color);
    p.rect(40, 0, 120, 6, color);
    return;
  }
  const icon = /^element_icon_(\w+)_(normal|locked)$/.exec(f.name);
  if (icon) {
    const color = icon[2] === 'locked' ? C.neutral2 : ELEMENT_COLORS[icon[1]] ?? C.magic;
    p.disc(12, 12, 11, C.outline);
    p.disc(12, 12, 9, color);
    p.rect(8, 7, 3, 3, icon[2] === 'locked' ? C.neutral3 : C.highlight);
    return;
  }
  paintUnknown(p, f);
}

// ---------------------------------------------------------------------------
// Spirits (art/reference/spirit_*.jpg) แบบหยาบ
// ---------------------------------------------------------------------------

function paintSpirits(p: PixelPen, f: FrameInfo): void {
  const key = f.anim.split('_')[0];
  const casting = f.anim.endsWith('_cast');
  const bob = f.anim.endsWith('_idle') ? Math.round(Math.sin((f.index / f.count) * Math.PI * 2)) : 0;
  const cy = 16 + bob;
  switch (key) {
    case 'burnil': {
      // ก้อนไฟหนาม ตาคม ยิ้มมีเขี้ยว
      const flick = f.index % 2;
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2 + flick * 0.4;
        p.line(16, cy, 16 + Math.cos(a) * 12, cy + Math.sin(a) * 12, 3, C.fire);
      }
      p.disc(16, cy, 8, C.fire3);
      p.disc(16, cy, 6, C.gold);
      p.rect(12, cy - 3, 3, 3, C.outline);
      p.rect(18, cy - 3, 3, 3, C.outline);
      p.rect(13, cy + 3, 7, 1, C.outline);
      p.px(14, cy + 4, C.highlight);
      p.px(18, cy + 4, C.highlight);
      if (casting) p.disc(27, cy, 3, C.fire2);
      return;
    }
    case 'wata': {
      // ก้อนน้ำทรงสไลม์ ตาโต แก้มแดง
      const squash = f.anim.endsWith('_idle') ? f.index % 2 : 0;
      p.disc(16, cy + 3, 10, C.water);
      p.rect(6, cy + 3, 21, 8 - squash, C.water);
      p.disc(16, cy + 2, 8, C.water3);
      p.disc(16, cy - 8, 2, C.water3);
      p.rect(11, cy, 3, 4, C.water1);
      p.rect(19, cy, 3, 4, C.water1);
      p.px(11, cy, C.highlight);
      p.px(19, cy, C.highlight);
      p.rect(9, cy + 5, 2, 1, C.pink2);
      p.rect(22, cy + 5, 2, 1, C.pink2);
      if (casting) p.disc(28, cy - 4, 3, C.water3);
      return;
    }
    case 'valvaliz': {
      // สาวจิ๋วผมเขียว ปีกขาว ชุดฟ้าอ่อน
      const flap = f.index % 2 ? 2 : 0;
      p.rect(3, cy - 6 + flap, 8, 4, C.highlight);
      p.rect(21, cy - 6 + flap, 8, 4, C.highlight);
      p.rect(11, cy, 10, 9, C.water3);
      p.disc(16, cy - 5, 5, C.skin3);
      p.rect(10, cy - 11, 12, 4, C.wind);
      p.rect(10, cy - 7, 3, 10, C.wind);
      p.rect(19, cy - 7, 3, 10, C.wind);
      p.rect(14, cy - 5, 1, 2, C.wind2);
      p.rect(17, cy - 5, 1, 2, C.wind2);
      p.rect(13, cy + 9, 2, 4, C.outline);
      p.rect(17, cy + 9, 2, 4, C.outline);
      if (casting) {
        for (let i = 0; i < 3; i += 1) p.rect(23, cy - 2 + i * 3, 6 - i, 1, C.wind3);
      }
      return;
    }
    case 'eathy': {
      // ก้อนกลม ผมน้ำตาล คาดผ้าขาว ลูกหินรอบตัว
      p.disc(16, cy + 1, 9, C.skin2);
      p.rect(7, cy - 8, 18, 6, C.wood1);
      p.rect(7, cy - 3, 18, 2, C.highlight);
      p.rect(11, cy + 1, 3, 2, C.outline);
      p.rect(18, cy + 1, 3, 2, C.outline);
      p.rect(11, cy - 1, 4, 1, C.wood1);
      p.rect(17, cy - 1, 4, 1, C.wood1);
      for (let i = 0; i < 3; i += 1) {
        const a = (i / 3) * Math.PI * 2 + (f.index / Math.max(1, f.count)) * Math.PI * 2;
        p.disc(16 + Math.round(Math.cos(a) * 13), cy + Math.round(Math.sin(a) * 9), 2, C.neutral1);
      }
      if (casting) p.rect(26, cy, 4, 3, C.earth);
      return;
    }
    default:
      paintUnknown(p, f);
  }
}

// ---------------------------------------------------------------------------
// Puzzle objects
// ---------------------------------------------------------------------------

function paintObjects(p: PixelPen, f: FrameInfo): void {
  const t = f.count > 1 ? f.index / (f.count - 1) : 0;
  switch (f.anim) {
    case 'burnable_vine_idle':
    case 'burnable_vine_burn': {
      const burning = f.anim.endsWith('burn');
      const keep = burning ? 1 - t : 1;
      p.rect(6, 0, 4, Math.round(16 * keep), C.foliage2);
      p.rect(2, 3, 5, 3, C.foliage3);
      p.rect(9, 9, 5, 3, C.foliage3);
      if (burning) {
        p.rect(3, Math.round(16 * keep) - 4, 10, 6, C.fire);
        p.rect(5, Math.round(16 * keep) - 2, 6, 3, C.gold);
      }
      return;
    }
    case 'wooden_crate_idle':
    case 'wooden_crate_burn': {
      const burning = f.anim.endsWith('burn');
      const h = burning ? Math.max(2, Math.round(16 * (1 - t))) : 16;
      const y = 16 - h;
      p.rect(0, y, 16, h, C.wood1);
      p.rect(1, y + 1, 14, h - 2, C.wood2);
      p.line(2, y + 2, 13, 13, 1, C.wood1);
      if (burning) p.rect(2, y, 12, 4, C.fire);
      return;
    }
    case 'torch_unlit':
    case 'torch_lit': {
      p.rect(6, 12, 4, 20, C.wood1);
      p.rect(4, 10, 8, 3, C.neutral3);
      if (f.anim === 'torch_lit') {
        const h = 7 + (f.index % 2) * 2;
        p.rect(4, 10 - h, 8, h, C.fire);
        p.rect(6, 10 - h + 2, 4, h - 2, C.gold);
      }
      return;
    }
    case 'ice_block_idle':
    case 'ice_block_melt': {
      const h = f.anim === 'ice_block_melt' ? Math.max(2, Math.round(16 * (1 - t))) : 16;
      p.rect(0, 16 - h, 16, h, C.water3);
      p.rect(1, 17 - h, 14, h - 2, C.ice);
      p.rect(3, 18 - h, 4, 2, C.highlight);
      return;
    }
    case 'water_surface_water':
      p.rect(0, 2, 16, 14, C.water2);
      for (let x = 0; x < 16; x += 4) p.rect((x + f.index) % 16, 2, 2, 1, C.water3);
      return;
    case 'water_surface_frozen':
      p.rect(0, 0, 16, 16, C.water3);
      p.rect(0, 0, 16, 2, C.ice);
      p.rect(3, 5, 6, 1, C.highlight);
      return;
    case 'magic_seed_seed':
    case 'magic_seed_grow':
    case 'magic_seed_grown': {
      const grow = f.anim === 'magic_seed_seed' ? 0 : f.anim === 'magic_seed_grown' ? 1 : (f.index + 1) / f.count;
      const h = Math.round(4 + grow * 60);
      p.rect(5, 58, 6, 6, C.earth2);
      p.rect(7, 64 - h, 2, h, C.foliage2);
      if (grow >= 0.5) p.rect(1, 32, 14, 3, C.foliage3);
      if (grow >= 1) p.rect(1, 0, 14, 3, C.foliage3);
      return;
    }
    case 'windmill_idle':
    case 'windmill_spin': {
      p.rect(22, 20, 4, 28, C.wood1);
      const a0 = f.anim === 'windmill_spin' ? (f.index / f.count) * Math.PI * 2 : 0.4;
      for (let i = 0; i < 4; i += 1) {
        const a = a0 + (i * Math.PI) / 2;
        p.line(24, 20, 24 + Math.cos(a) * 18, 20 + Math.sin(a) * 18, 3, i % 2 ? C.highlight : C.wind);
      }
      p.disc(24, 20, 3, C.neutral4);
      return;
    }
    case 'cracked_wall_idle':
    case 'cracked_wall_break': {
      const breaking = f.anim === 'cracked_wall_break';
      const gap = breaking ? Math.round(t * 10) : 0;
      p.rect(0 - gap, 0, 16, 32, C.neutral2);
      p.rect(16 + gap, 0, 16, 32, C.neutral2);
      p.line(10, 2, 18, 14, 1, C.outline);
      p.line(18, 14, 12, 24, 1, C.outline);
      p.line(12, 24, 20, 31, 1, C.outline);
      return;
    }
    case 'pressure_plate_up':
    case 'pressure_plate_down': {
      const down = f.anim.endsWith('down');
      p.rect(0, 6, 32, 2, C.neutral1);
      p.rect(2, down ? 5 : 2, 28, down ? 2 : 4, down ? C.gold : C.neutral4);
      return;
    }
    case 'gate_door_closed':
    case 'gate_door_open': {
      const open = f.anim === 'gate_door_open' ? (f.index + 1) / f.count : 0;
      const h = Math.round(48 * (1 - open));
      p.rect(0, 0, 32, Math.max(1, h), C.neutral3);
      for (let x = 3; x < 32; x += 7) p.rect(x, 0, 3, Math.max(1, h), C.neutral1);
      if (h > 4) p.rect(0, h - 4, 32, 4, C.gold);
      return;
    }
    default:
      paintUnknown(p, f);
  }
}

// ---------------------------------------------------------------------------
// World 1 enemies
// ---------------------------------------------------------------------------

function paintLeafWisp(p: PixelPen, f: FrameInfo): void {
  const t = f.count > 1 ? f.index / (f.count - 1) : 0;
  const dying = f.anim.endsWith('death');
  const r = dying ? Math.max(1, Math.round(7 * (1 - t))) : 7;
  const flap = f.index % 2 ? 2 : 0;
  const cy = 14;
  const body = f.anim.endsWith('hurt') ? C.highlight : C.wind;
  // ใบไม้ 2 ใบเป็นปีก
  if (!dying) {
    p.rect(4, cy - 6 + flap, 8, 4, C.foliage3);
    p.rect(20, cy - 6 + flap, 8, 4, C.foliage3);
  }
  p.disc(16, cy, r, C.wind2);
  p.disc(16, cy, Math.max(1, r - 2), body);
  if (!dying) {
    const eyeY = f.anim.endsWith('dive') ? cy + 1 : cy - 1;
    p.rect(18, eyeY, 2, 2, C.outline);
  }
}

function paintThornBeetle(p: PixelPen, f: FrameInfo): void {
  const t = f.count > 1 ? f.index / (f.count - 1) : 0;
  const flipped = f.anim.endsWith('flipped');
  const dying = f.anim.endsWith('death');
  const h = dying ? Math.max(2, Math.round(14 * (1 - t))) : 14;
  const y = 32 - h;
  if (flipped) {
    // หงายท้อง: ท้องสีอ่อน ขาดิ้น
    p.rect(5, 22, 22, 10, C.earth4);
    for (let i = 0; i < 3; i += 1) p.rect(8 + i * 6, 18 + (f.index + i) % 2, 2, 4, C.outline);
    return;
  }
  const body = f.anim.endsWith('hurt') ? C.highlight : C.earth;
  p.rect(4, y + 2, 22, h - 2, C.earth1);
  p.rect(5, y + 3, 20, h - 4, body);
  // เกราะหนามด้านหน้า (หันขวา)
  p.rect(24, y, 6, h, C.foliage1);
  for (let i = 0; i < 3; i += 1) p.rect(29, y + 2 + i * 4, 3, 2, C.highlight);
  if (!dying) {
    p.rect(21, y + 4, 2, 2, C.outline);
    const leg = f.anim.endsWith('walk') ? f.index % 2 : 0;
    p.rect(8 + leg, 30, 2, 2, C.outline);
    p.rect(16 - leg, 30, 2, 2, C.outline);
  }
}

// ---------------------------------------------------------------------------
// Bramble King
// ---------------------------------------------------------------------------

function paintBrambleKing(p: PixelPen, f: FrameInfo): void {
  const t = f.count > 1 ? f.index / (f.count - 1) : 0;
  switch (f.anim) {
    case 'vine_whip': {
      for (let x = 0; x < 64; x += 1) {
        const y = 8 + Math.round(Math.sin(x / 5 + f.index) * 3);
        p.rect(x, y - 1, 1, 3, C.foliage2);
        if (x % 8 === f.index % 8) p.rect(x, y - 3, 2, 2, C.highlight);
      }
      return;
    }
    case 'vine_shield_idle':
    case 'vine_shield_burn': {
      const keep = f.anim.endsWith('burn') ? 1 - t : 1;
      const h = Math.max(2, Math.round(32 * keep));
      for (let i = 0; i < 4; i += 1) p.line(4 + i * 7, 32, 8 + i * 6, 32 - h, 2, i % 2 ? C.foliage3 : C.foliage2);
      p.rect(2, 32 - h, 28, 3, C.foliage1);
      if (f.anim.endsWith('burn')) {
        p.rect(6, 32 - h - 4, 20, 6, C.fire);
        p.rect(10, 32 - h - 2, 12, 3, C.gold);
      }
      return;
    }
    case 'thorn_seed':
      p.disc(8, 8, 5, C.wood1);
      p.rect(7, 1 + (f.index % 2), 2, 4, C.foliage3);
      p.rect(3, 8, 2, 2, C.highlight);
      return;
    default:
      break;
  }

  // ลำตัวต้นไม้ยักษ์ 192×192 หันซ้ายเข้าหาผู้เล่น
  const dying = f.anim === 'death';
  const sink = dying ? Math.round(t * 120) : 0;
  const sway = f.anim === 'idle' ? Math.round(Math.sin((f.index / f.count) * Math.PI * 2) * 2) : 0;
  const lean = f.anim === 'vine_attack' ? -Math.round(Math.sin(t * Math.PI) * 10) : 0;
  const top = 40 + sink;
  p.rect(56 + lean, top, 104, 192 - top, C.wood1);
  p.rect(64 + lean, top + 4, 88, 192 - top - 4, C.wood2);
  for (let i = 0; i < 5; i += 1) p.rect(70 + i * 16 + lean, top + 12, 3, 140, C.wood1);
  // มงกุฎหนาม
  if (!dying || t < 0.7) {
    for (let i = 0; i < 7; i += 1) {
      const x = 52 + i * 16 + sway + lean;
      p.line(x, top + 6, x + 6, top - 26 - (i % 2) * 10, 3, C.foliage2);
      p.rect(x + 4, top - 30 - (i % 2) * 10, 4, 4, C.fire);
    }
  }
  // ตา
  const roar = f.anim === 'roar';
  p.rect(80 + lean, top + 34, 12, 8, roar ? C.fire : C.gold);
  p.rect(116 + lean, top + 34, 12, 8, roar ? C.fire : C.gold);
  if (roar) p.rect(88 + lean, top + 60, 32, 10 + (f.index % 2) * 6, C.outline);
  // จุดอ่อน: แกนเรืองแสงด้านหน้าซ้ายล่าง
  const exposed = f.anim === 'weak_exposed';
  p.disc(44, 150, exposed ? 14 + (f.index % 2) * 2 : 10, exposed ? C.magic : C.wood1);
  p.disc(44, 150, exposed ? 8 : 5, exposed ? C.pink3 : C.earth1);
  // ราก
  p.rect(30, 180, 140, 12, C.wood1);
  if (f.anim === 'hurt') p.rect(56, top, 104, 6, C.highlight);
}
