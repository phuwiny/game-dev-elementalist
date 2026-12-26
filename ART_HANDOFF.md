# ART_HANDOFF.md — Elemental Spirit (working title)

เอกสารนี้คือ task spec สำหรับ Codex ในการผลิต **concept art** และ **visual asset ที่ใช้ในเกมจริง** ของเกม 2D action platformer แบบ pixel art 16-bit ที่รันบน browser ด้วย Phaser 4 + TypeScript

แหล่งอ้างอิงด้าน gameplay คือ `docs/GDD.md` เอกสารนี้เป็นแหล่งอ้างอิงหลักด้าน **ขนาด, palette, naming และรูปแบบไฟล์** ถ้าสองเอกสารขัดกันเรื่องภาพ ให้ยึดเอกสารนี้ และแจ้งความขัดแย้งในรายงานส่งงาน

---

## 0. กฎการทำงานของ Codex

1. ทำงานตาม Phase A → E ตามลำดับ **หยุดหลังจบ Phase A** เพื่อรอผู้ใช้อนุมัติ style ก่อนเริ่ม Phase B
2. หลังจบแต่ละ Phase ให้หยุดและส่งรายงานตามหัวข้อ 10 ก่อนเริ่ม Phase ถัดไป
3. แก้ไขได้เฉพาะ `art/`, `public/assets/` (ยกเว้น `public/assets/maps/` และ `public/assets/audio/`) และ `tools/` **ห้ามแก้ `src/`** และไฟล์ config ของโปรเจกต์
4. ห้ามลบหรือเขียนทับไฟล์ที่ผู้ใช้อนุมัติแล้ว ถ้าต้องแก้ ให้สร้างเวอร์ชันใหม่และบอกในรายงาน
5. ห้ามลอกหรืออ้างอิงตัวละคร, sprite หรือ tileset จากเกมหรือแฟรนไชส์ที่มีอยู่จริง ทุกอย่างต้องออกแบบใหม่ ยกเว้นภาพใน `art/reference/` ซึ่งเป็นงานออกแบบของผู้ใช้เองและเป็นต้นแบบที่ต้องยึด
6. Asset ในเกม (`public/assets/`) ต้องผ่าน `tools/validate_assets.py` (หัวข้อ 9) ทุกไฟล์ก่อนส่ง
7. ถ้าข้อมูลในเอกสารไม่พอให้ตัดสินใจ ให้เลือกทางที่สมเหตุสมผลที่สุด บันทึกเป็น "assumption" ในรายงาน และอย่าเดา dimension หรือ naming ที่กำหนดไว้แล้ว
8. `art/reference/` เป็นของผู้ใช้ **อ่านอย่างเดียว ห้ามแก้ ห้ามลบ ห้ามย้าย**
9. ระหว่างที่ยังไม่มีไฟล์จริง โค้ดเกมจะสร้าง placeholder ขณะรัน เมื่อวางไฟล์ตาม path และชื่อในเอกสารนี้ เกมจะใช้ไฟล์จริงทันทีโดยไม่ต้องแก้โค้ด path ขนาด frame และ density ที่เกมโหลดอยู่ใน `src/assets/manifest.ts` (อ่านได้ ห้ามแก้) ถ้าเห็นว่า path ไม่ตรงกับเอกสารนี้ ให้แจ้งในรายงาน

### วิธีผลิตงาน
- **Concept art (`art/concept/`)** ใช้ image generation หรือวาดแบบ illustration ได้ ไม่บังคับ pixel และไม่บังคับ palette แต่ต้องใช้โทนสีประจำธาตุตามหัวข้อ 2
- **In-game asset (`public/assets/`)** ต้องเป็น pixel art จริง: ทุก pixel อยู่ใน palette ที่กำหนดในหัวข้อ 2, ไม่มี semi-transparent pixel (alpha เป็น 0 หรือ 255 เท่านั้น)
  - แนะนำให้สร้างด้วยสคริปต์ Python + Pillow ที่วาดแบบ pixel-level และ deterministic เก็บสคริปต์ไว้ใน `tools/art/` เพื่อแก้ไขและ regenerate ได้
  - ถ้าใช้ image generation เป็นจุดเริ่มต้น ต้อง downscale แบบ nearest-neighbor, quantize เข้า palette และเก็บงาน (clean-up) ให้คม จนผ่าน validator

---

## 1. Art Direction

| หัวข้อ | กำหนด |
|---|---|
| สไตล์ | Pixel art 16-bit, แฟนตาซีทั่วไป, สดใสอ่านง่าย ไม่มืดหม่น |
| ความละเอียดฐานของเกม | 640×360 px logical ในด่านกล้องขยาย 1.5 เท่า (1 world px = 1.5 logical px) ภาพทุกชิ้นวาดที่ density สูงตามหัวข้อ 3.0 จนที่ canvas 1280×720 พิกเซลของไฟล์ 1 จุด = พิกเซลจอ 1 จุด |
| Tile | 16×16 px |
| ทิศทางแสง | จากซ้ายบน |
| การลงเงา | Cel shading 2–3 ระดับต่อวัสดุ ไม่ใช้ dithering หนัก (dither ได้เฉพาะ background ชั้นไกล) |
| Outline | 1 px ใช้สี `#0f0b1a` หรือเฉดเข้มสุดของ ramp วัสดุนั้น (selective outline) ห้ามใช้ `#000000` |
| ทิศทางตัวละคร | วาดหันขวาเท่านั้น engine จะ flip เอง |
| ความอ่านง่าย | ตัวเอก, ศัตรู และวัตถุที่โต้ตอบได้ ต้องมี contrast สูงกว่า background ชัดเจน background ใช้สีอิ่มตัวต่ำกว่าและสว่าง/มืดน้อยกว่า foreground |

---

## 2. Master Palette (35 สี)

Asset ในเกมใช้สีต่อไปนี้เป็นค่าเริ่มต้น บันทึกเป็น `art/palette/master_palette.png` (35×1 px) และ `art/palette/master_palette.hex` ยกเว้น Aclaire V4 ตามข้อยกเว้นด้านล่าง

สี 32–34 เพิ่มมาเพื่อเสื้อชมพูของ Aclaire ใน Phase A ถ้าเทียบกับภาพ reference แล้วสียังไม่ตรง (เช่น ผมส้ม ถุงเท้าเทาเข้ม เกราะเงิน) ให้เสนอค่า hex ใหม่หรือสีเพิ่มในรายงานได้ แต่ห้ามเปลี่ยนสีประจำธาตุ (12, 17, 22, 26)

ผมของ Aclaire ใช้ fire ramp เหมือนธาตุไฟ ต้องตรวจใน mockup ว่าตัวละครยังแยกจาก effect ไฟได้ชัด ถ้าไม่ชัด ให้เสนอปรับใน Phase A

| # | Hex | กลุ่ม |
|---|---|---|
| 0 | `#0f0b1a` | Outline / เงาเข้มสุด |
| 1 | `#2b2440` | Neutral |
| 2 | `#4a4466` | Neutral |
| 3 | `#7b7896` | Neutral |
| 4 | `#b4b2c9` | Neutral |
| 5 | `#f2efe6` | Highlight |
| 6 | `#5a3a2e` | Skin / Wood |
| 7 | `#9c5f45` | Skin / Wood |
| 8 | `#d99a6c` | Skin |
| 9 | `#f5d0a9` | Skin highlight |
| 10 | `#6e1a1a` | Fire ramp |
| 11 | `#b8321f` | Fire ramp |
| 12 | `#e8572a` | **Fire identity** |
| 13 | `#ff9a3c` | Fire ramp |
| 14 | `#ffd36b` | Fire / Gold highlight |
| 15 | `#12305a` | Water ramp |
| 16 | `#1f5f9e` | Water ramp |
| 17 | `#2f9ed9` | **Water identity** |
| 18 | `#7fd6f5` | Water / Ice |
| 19 | `#d4f4ff` | Ice highlight |
| 20 | `#12483f` | Wind ramp |
| 21 | `#1f8a6c` | Wind ramp |
| 22 | `#48c9a0` | **Wind identity** |
| 23 | `#a8f0cf` | Wind highlight |
| 24 | `#3d2a17` | Earth ramp |
| 25 | `#6e4a26` | Earth ramp |
| 26 | `#a8772f` | **Earth identity** |
| 27 | `#d9a94a` | Earth highlight |
| 28 | `#1e3d1f` | Foliage |
| 29 | `#3a6b2e` | Foliage |
| 30 | `#6fa83c` | Foliage |
| 31 | `#6b3fa0` | Spirit magic / UI accent |
| 32 | `#8c2a55` | Pink ramp (เงาเสื้อ Aclaire) |
| 33 | `#e0508a` | Pink ramp (เสื้อ Aclaire) |
| 34 | `#ff9ec4` | Pink highlight |

**สีประจำธาตุ** (ต้องตรงกันทุกที่: ภูต, FX, ไอคอน HUD, เกราะ Spirit Knight, phase ของบอสสุดท้าย)

| ธาตุ | Identity | Ramp ที่ใช้ |
|---|---|---|
| Fire | `#e8572a` | 10–14 |
| Water | `#2f9ed9` | 15–19 |
| Wind | `#48c9a0` | 20–23 |
| Earth | `#a8772f` | 24–27 |

**ข้อจำกัดต่อไฟล์:** sprite ของตัวละครหรือศัตรูอื่นใช้ไม่เกิน 16 สี, tileset ต่อโลกไม่เกิน 24 สี

**Aclaire V4 (Phase B):** ใช้ชุดสี 247 สีที่สกัดจาก idle seed ที่ผู้ใช้อนุมัติใน `art/palette/2026-10-24_aclaire_v4_palette.hex` เท่านั้น จำกัดสีทึบในแต่ละ frame และทั้ง atlas `player` ไม่เกิน **247 สี** (transparent ไม่นับ) ไม่บังคับ master palette 35 สีหรือเพดาน 16 สีของตัวละครอื่น การเพิ่มสีใหม่ต้องมีภาพเปรียบเทียบและการอนุมัติจากผู้ใช้ก่อนแก้เพดานนี้ ห้าม quantize ภาพ V4 ลงเหลือ 16 สีเพียงเพื่อให้ validator ผ่าน

**โทนของแต่ละโลก**

| โลก | ชื่อ | โทนหลัก |
|---|---|---|
| 1 | Ember Woods | ป่าใบไม้แดง-ส้มยามเย็น ใช้ fire ramp + foliage + wood |
| 2 | Tidal Caverns | ถ้ำน้ำเงินเข้ม มีจุดเรืองแสงฟ้าและบ่อลาวาส้ม |
| 3 | Sky Cliffs | ฟ้าสว่าง เมฆขาว หน้าผาเขียวมิ้นต์-เทา |
| 4 | Stone Citadel | หินเทา-น้ำตาลอำพัน คูน้ำฟ้า กลไกทองเหลือง |
| 5 | Spirit Sanctum | วิหารลอยฟ้าม่วง `#6b3fa0` ผสมองค์ประกอบของทุกโลก |

---

## 3. Technical Specs (บังคับ)

### 3.0 Density (ความละเอียดของไฟล์) — สเปกใหม่ 2026-12-09

**density** คือจำนวน pixel ของไฟล์ต่อ 1 pixel ในเกม (ต่อด้าน) ทุก asset วาดที่ density สูงขึ้นเพื่อให้ภาพละเอียดเท่า Aclaire

| กลุ่ม | นับต่อ | density | ที่ canvas 1280×720 |
|---|---|---|---|
| ภาพในด่าน: ตัวละคร, ภูต, ศัตรู, บอส, FX, วัตถุ, ไอเทม, tileset | world px (1 world px = 1.5 logical px) | **3** | 1 pixel ไฟล์ = 1 pixel จอ |
| ภาพ UI และฉากหลัง: atlas `ui`, `font_hud`, background, หน้า Title | logical px | **2** | 1 pixel ไฟล์ = 1 pixel จอ |

- **ตารางขนาดในหัวข้อ 3.1, 5, 6, 7 เป็นขนาดในเกม** (world px หรือ logical px) ขนาดไฟล์ = ขนาดในเกม × density เช่นศัตรู 32×32 → frame ในไฟล์ 96×96, หัวใจ 16×16 → 32×32 ตัวเลขตำแหน่งในเอกสาร (pivot, จุดอ่อนบอส, hitbox) เป็นหน่วยในเกมเช่นกัน
- **เกมวัด density จากขนาดไฟล์จริงตอนโหลด** วางไฟล์ใหม่แทนไฟล์เดิมได้ทีละไฟล์โดยไม่ต้องแก้โค้ด ระหว่างทางไฟล์ density 1 เดิมกับไฟล์ใหม่ใช้ปนกันได้ ขนาดบนจอเท่าเดิม
  - ทุก frame ใน atlas หรือไฟล์เดียวกันต้องเป็น density เดียวกัน (เกมวัดจาก frame แรกที่พบ)
  - ขนาดไฟล์ต้องเป็น ขนาดในเกม × 1, 2 หรือ 3 พอดี ถ้าไม่ลงตัว console ขึ้น `[assets] ... check ART_HANDOFF.md` และภาพจะแสดงผิดขนาด
- **ความหนาเส้น:** ที่ density 3 เส้นขอบ (outline) หนา 3 pixel ไฟล์ = 1 world px เท่าภาพเดิม ถ้าวาดเส้น 1–2 px จะได้รายละเอียดละเอียดขึ้น เลือกตามสไตล์ที่ผู้ใช้อนุมัติในชุดทดลอง (หัวข้อ 3.8)
- **palette:** ใช้ master palette 35 สีเหมือนเดิม ภาพที่ใหญ่ขึ้น 9 เท่าอาจดูแบนถ้าใช้สีน้อย ถ้าเห็นว่าต้องเพิ่มเฉดสี ให้เสนอในรายงานของชุดทดลอง อย่าเพิ่มเอง
- **validator:** `tools/validate_assets.py` เป็นของ Codex ต้องแก้ให้รับขนาดใหม่ทั้งหมดในหัวข้อนี้ (รับทั้ง density เดิมและใหม่ระหว่างช่วงเปลี่ยน) และ atlas หลายหน้า (หัวข้อ 3.3)

**ขนาดไฟล์ใหม่ (สรุป)**

| Asset | ขนาดในเกม | ไฟล์ density เดิม | ไฟล์ใหม่ |
|---|---|---|---|
| Aclaire `player` | 32×42.67 world px (48×64 logical) | 96×128, run 128×128, attack 192×128 | **ไม่เปลี่ยน** ไฟล์เดิมเป็น density 3 อยู่แล้ว |
| ภูต `spirits` (Burnil, Wata) | 32×32 | 32×32 | 96×96 |
| ภูต `spirits_hd` (Valvaliz, Eathy) | 32×32 | 64×64 (density 2) | 96×96 (วางทับไฟล์ `hd/` เดิมได้) |
| ศัตรูทั่วไป / Golemling, Sentinel / Spirit Knight | 32×32 / 48×48 / 32×48 | ตามขนาดในเกม | 96×96 / 144×144 / 96×144 |
| บอส Bramble King, vine_whip, vine_shield, thorn_seed | 192×192, 64×16, 32×32, 16×16 | ตามขนาดในเกม | 576×576, 192×48, 96×96, 48×48 |
| บอสอื่น (หัวข้อ 6) | 128–192 | — | ×3 |
| `fx`, `objects`, `items` | ตามหัวข้อ 5.3–5.5 | ตามขนาดในเกม | ×3 (เช่นเหรียญ 12×12 → 36×36, tile-size object 16×16 → 48×48) |
| Tile | 16×16 | 16×16 (ไฟล์ 288×72) | 48×48 (ไฟล์ 864×216, margin 3, spacing 6 ตามหัวข้อ 3.4) |
| Background `far` / `mid`, `near` | 640×360 logical | 640×360 / 1280×360 | 1280×720 / 2560×720 (หรือ 1280×720) |
| atlas `ui` | ตามหัวข้อ 7.3 | ตามขนาดในเกม | ×2 (หัวใจ 32×32, panel 96×96 ขอบ 32, button 192×48 ขอบ 8) |
| `font_hud` | glyph 8×8 | glyph 8×8, BMFont `size="8"` | glyph 16×16, `size="16"` และค่าตำแหน่ง/advance/lineHeight ×2 |
| หน้า Title, ภาพ Gallery | 640×360 logical | 1280×720 | **ไม่เปลี่ยน** |

### 3.1 ขนาด frame

ตารางนี้เป็น**ขนาดในเกม** ขนาดไฟล์ดูหัวข้อ 3.0

| หมวด | Frame size | หมายเหตุ |
|---|---|---|
| Aclaire idle/jump และท่าทั่วไป | 48×64 logical; 96×128 physical (density 3 ต่อ world px) | ไฟล์เดิมที่เคยเรียกว่า density 2 ต่อ logical px คือไฟล์เดียวกัน |
| Aclaire run | 64×64 logical; 128×128 physical (density 3) | กรอบกว้างขึ้น แต่ความสูงบนจอเท่า idle |
| Aclaire attack_1–3 | 96×64 logical; 192×128 physical (density 3) | ลำตัวอยู่กึ่งกลางล่างตำแหน่งเดียวกับ idle แนวดาบยื่นไปทางขวาได้ไม่เกิน 40 logical px จากกึ่งกลางตัว |
| ภูต | 32×32 (ไฟล์ 96×96; Valvaliz, Eathy ไฟล์เดิม 64×64 density 2) | เผื่อปีกของ Valvaliz และลูกหินที่ลอยรอบ Eathy |
| ศัตรูทั่วไป | 32×32 | ยกเว้นตามตาราง 5 |
| Rock Golemling, Stone Sentinel | 48×48 | |
| Spirit Knight | 32×48 | |
| บอส | 128×128 ถึง 192×192 | ตามตาราง 6 |
| Tile | 16×16 | |
| Projectile ขนาดเล็ก | 12×12 หรือ 16×16 | |

### 3.2 Pivot และการจัดตำแหน่ง
- Origin ของตัวละครและศัตรูทุกตัวคือ **กึ่งกลางล่าง (bottom-center)** ฝ่าเท้าต้องอยู่ที่แถว pixel ล่างสุดของ frame
- ทุก frame ของ animation เดียวกัน ตำแหน่งลำตัวต้องไม่เลื่อนซ้ายขวาโดยไม่ตั้งใจ (ไม่ jitter)
- เอฟเฟกต์ที่ยื่นออกนอก frame เช่นแนวฟันของดาบ ให้แยกเป็น FX sprite; กรอบ run ของ Aclaire ใช้ข้อยกเว้น 64×64 logical ตามหัวข้อ 5
- ศัตรูบินและภูตใช้ origin กึ่งกลาง (center)

### 3.3 ไฟล์และ Atlas
- รูปแบบภาพ: PNG 32-bit RGBA, พื้นหลังโปร่งใส, alpha เป็น 0 หรือ 255 เท่านั้น
- Sprite รวมเป็น texture atlas: `<atlas_name>.png` + `<atlas_name>.json` รูปแบบ **Phaser JSON Hash** (โครงสร้างเดียวกับ TexturePacker "JSON (Hash)")
- ขนาด atlas สูงสุด **4096×4096 ต่อหน้า**, padding ระหว่าง frame 2 px, ห้าม trim, ห้าม rotate
- atlas ที่ใหญ่เกินหนึ่งหน้า (เช่นบอส 576×576 × 51 frame) ให้แบ่งเป็นหลายหน้าแบบ **TexturePacker multipack**: JSON ไฟล์เดียวที่ path เดิม (`boss_bramble_king.json`) รูปแบบ `{ "textures": [ { "image": "boss_bramble_king-0.png", "size": {...}, "frames": [ { "filename": "idle_000", "frame": {...}, ... } ] }, ... ], "meta": {...} }` ภาพแต่ละหน้าอยู่โฟลเดอร์เดียวกับ JSON และ**ต้องชื่อไม่ซ้ำกัน** เกมตรวจรูปแบบนี้เองแล้วโหลดทุกหน้าเป็น atlas เดียว atlas ที่พอหนึ่งหน้าใช้ JSON Hash แบบเดิม
- เขียนสคริปต์ `tools/art/pack_atlas.py` เพื่อ pack จาก frame แยกใน `art/frames/<atlas_name>/` ให้ regenerate ได้

### 3.4 Tileset
- 1 tileset ต่อโลก กว้าง 16 tile ต่อแถว
- **Extrude รอบทุก tile เท่ากับ density** เพื่อกันเส้นรอยต่อตอน scale ใน Phaser: density 1 = 1 px (margin 1, spacing 2), density 3 = 3 px (margin 3, spacing 6) เกมไม่อ่าน `.tsx` แต่อ่านค่า tileset จากแผนที่ใน `public/assets/maps/` (ฝั่งโค้ด) ซึ่งคงตาราง 16 px, margin 1, spacing 2, `imagewidth` 288 แล้ววัด density จากความกว้าง PNG จริงเทียบกับ `imagewidth` และคูณ margin/spacing เอง ส่วน `.tsx` ของ Codex ให้ตรงกับ PNG จริง (`tilewidth` 48, margin 3, spacing 6) เพื่อเปิดใน Tiled ได้ ลำดับ tile และ property ต้องเหมือนเดิม
- ให้ไฟล์ `.tsx` สำหรับ Tiled คู่กับ PNG และกำหนด custom property `collides: true` ให้ tile ที่เป็น terrain แข็ง, `oneWay: true` ให้ one-way platform, `hazard: true` ให้หนาม/ลาวา
- ไม่มีทางลาด (slope) เพราะใช้ Arcade Physics

### 3.5 Background
- Parallax 3 ชั้นต่อโลก: `far`, `mid`, `near`
- แต่ละชั้น 640×360 logical (ไฟล์ใหม่ **1280×720**, density 2) และ **ต่อกันได้แนวนอนแบบไร้รอยต่อ** (tileable horizontally) ชั้น `mid` และ `near` กว้าง 2 เท่าได้ (ไฟล์ใหม่ 2560×720) เพื่อลดการซ้ำ (หัวข้อ 8.3) แต่ละชั้นเป็น density ต่างกันได้ เกมวัดจากความสูงของไฟล์
- ชั้น `far` ทึบทั้งภาพ ส่วน `mid` และ `near` มีพื้นที่โปร่งใส

### 3.6 Naming Convention
- ไฟล์และโฟลเดอร์: `snake_case` ภาษาอังกฤษเท่านั้น
- ชื่อ frame ใน atlas: `<anim>_<NNN>` เช่น `run_000`, `run_001` (เลข 3 หลักเริ่มที่ 000)
- Animation key ที่ใช้ในเกม: `<atlas>_<anim>` เช่น `player_run`, `enemies_w1_moss_slime_move`
- ใน atlas ที่รวมหลายตัว ใส่ชื่อตัวไว้หน้า anim: `moss_slime_move_000`
- Asset ที่มีหลายสถานะ (ตารางที่เขียนว่า "idle 1, burn 6" เป็นต้น) ตั้งชื่อ anim เป็น `<asset>_<state>` และชื่อ frame เป็น `<asset>_<state>_<NNN>` แม้มี frame เดียวก็ต้องมี `_000` เช่น `torch_unlit_000`, `torch_lit_000`…`torch_lit_003`, `earth_block_idle_000`, `freeze_shatter_004`
- ภูตใน atlas `spirits` และ `spirits_hd` ใช้ชื่อภูตเป็น prefix: `burnil_idle_000`, `wata_cast_000` ส่วน icon ไม่มีเลข: `burnil_icon`
- Frame นิ่งใน atlas `ui` ไม่มีเลขต่อท้าย ใช้ `<element>_<state>` เช่น `heart_full`, `heart_empty`, `energy_bar_fill_normal`, `element_icon_fire_locked` ส่วน element ที่มีสถานะเดียวใช้ชื่อ element ตรงๆ เช่น `energy_bar_frame`, `lives_icon`
- รายชื่อ frame ที่เกมใช้อยู่ตอนนี้ดูได้ที่ `src/assets/manifest.ts` (เพิ่มตามแต่ละ phase ของการพัฒนา) asset ที่มีมากกว่าในไฟล์นั้นไม่ทำให้เกมพัง

### 3.7 Animation Manifest
ทุก atlas ต้องมีรายการ animation ใน `public/assets/animations.json` เพื่อให้โค้ดสร้าง animation อัตโนมัติ

```json
{
  "player_run": { "atlas": "player", "prefix": "run_", "frames": 4, "frameRate": 8, "repeat": -1 },
  "player_attack_1": { "atlas": "player", "prefix": "attack_1_", "frames": 4, "frameRate": 16, "repeat": 0 }
}
```

`repeat: -1` = loop, `0` = เล่นครั้งเดียว

### 3.8 ชุดทดลอง density ใหม่ (ทำก่อนชิ้นอื่น แล้วหยุดรอผู้ใช้อนุมัติ)

1. `tiles_w1_ember_woods.png` ที่ tile 48×48 (ไฟล์ 864×216, margin 3, spacing 6) ลำดับ tile เดิม และแก้ขนาดใน `.tsx` ตาม
2. Moss Slime ใน `enemies_w1` ที่ 96×96 (ศัตรูตัวอื่นใน atlas เดียวกันต้องขยาย ×3 แบบ nearest ไปก่อน เพราะทั้ง atlas ต้อง density เดียวกัน)
3. `bg_w1_far.png` ที่ 1280×720
4. ไอคอน HUD ใน atlas `ui` ที่ ×2: `heart_*`, `energy_bar_*`, `element_icon_*` (ชิ้นอื่นใน atlas ขยาย ×2 แบบ nearest ไปก่อน)

ส่งพร้อมภาพเทียบ before/after และรายงานเรื่องความหนาเส้นและ palette (หัวข้อ 3.0) Claude จะเอาเข้าเกมและถ่าย screenshot ให้ผู้ใช้ตัดสินก่อนวาดที่เหลือ

---

## 4. โครงสร้างโฟลเดอร์

```
art/
  palette/         master_palette.png, master_palette.hex
  concept/         concept art ทั้งหมด (ไม่ถูกโหลดในเกม)
  frames/          frame แยกก่อน pack แบ่งโฟลเดอร์ตาม atlas
  previews/        contact sheet และ GIF ตัวอย่าง animation สำหรับรีวิว
  mockups/         ภาพจำลองหน้าจอเกม 640x360
tools/
  art/             สคริปต์สร้าง sprite, pack_atlas.py
  validate_assets.py
public/assets/
  sprites/
    player/        player.png, player.json
    spirits/       spirits.png, spirits.json (Burnil, Wata 32×32)
      hd/          spirits.png, spirits.json (Valvaliz, Eathy, atlas key `spirits_hd`)
    fx/            fx.png, fx.json
    objects/       objects.png, objects.json
    items/         items.png, items.json
    enemies/       enemies_w1.png/.json ... enemies_w5.png/.json
    bosses/        boss_bramble_king.png/.json ... boss_hollow_warden.png/.json (หลายหน้า: boss_bramble_king.json + boss_bramble_king-0.png, -1.png ...)
  tilesets/        tiles_w1_ember_woods.png/.tsx ... tiles_w5_spirit_sanctum.png/.tsx
  backgrounds/
    w1/            bg_w1_far.png, bg_w1_mid.png, bg_w1_near.png
    ... w5/
  ui/              ui.png, ui.json, font_hud.png, font_hud.xml
  gallery/         gallery_w1_1.png ... (concept art 1280×720 หัวข้อ 8.1)
  animations.json
  maps/            (ผู้พัฒนาดูแล ห้ามแก้)
  audio/           (ไม่อยู่ในขอบเขต ห้ามแก้)
```

---

## 5. Asset List — ตัวละครหลัก, ศัตรู, FX, วัตถุ

ตัวเลขในวงเล็บ = จำนวน frame, ค่า fps เป็นค่าแนะนำ

### 5.1 ตัวเอก Aclaire — atlas `player` (density 3 ต่อ world px)
**ภาพต้นแบบ (ดีไซน์ v2 ใช้ภาพนี้เป็นหลัก ถ้าภาพไม่ตรงกัน ให้ยึดภาพนี้)**

| ไฟล์ใน `art/reference/` | ใช้ทำอะไร |
|---|---|
| `aclaire_character_sheet_v2.png` | **ต้นแบบหลัก** มีมุม front / side / back, portrait และ sprite ตัวอย่าง 6 ท่าในแถว GAME REFERENCE (idle, blink, run, run, jump, fall) |
| `aclaire_expressions_v2.png` | สีหน้า 12 แบบ (happy, laughing, wink, confident, surprised, determined, angry, worried, sad, embarrassed, curious, relieved) ใช้เป็นแนวทางสีหน้าใน sprite และ concept art |
| `aclaire_prompt_v2.txt` | คำอธิบายดีไซน์ v2 ฉบับเต็ม รวมกฎเรื่องแนวดาบ ใช้ประกอบการอ่านภาพ |
| `aclaire_full_mode.jpg` | ภาพวาดมือฉบับแรก ใช้ดูรายละเอียดฝักดาบและสายคาด **ห้ามใช้สีผม** |
| `aclaire_character_sheet.png` | ดีไซน์เก่า (เสื้อยืดลายหัวใจ กางเกงยีนส์) **ห้ามใช้** |

**นิสัยที่ต้องเห็นในท่าทาง:** สดใส เป็นมิตร ขี้เล่น มีพลัง ท่า idle และ run ต้องดูร่าเริง ไม่ขึงขัง

| ส่วน | รายละเอียด | สีอ้างอิงจาก master palette (V4 ใช้ชุดสีเฉพาะ) |
|---|---|---|
| ผม | สีส้มสดโทนอุ่น ไฮไลต์ส้มทอง เงาส้มเข้ม มัดหางม้าสูงด้วยยางรัดผมสีชมพู ผมหน้าม้าและปอยข้างฟูยุ่งมีชีวิตชีวา | 11, 12, 13, 14 (ยางรัดผม 33) |
| ตา | สีฟ้าสด โต | 16, 17, 19 |
| เสื้อ | แขนกุดสีชมพู คอตั้ง มีกระดุมที่คอ ไหล่และคอเสื้อยังมองเห็น | 32, 33, 34 |
| เกราะอก | แผ่นเกราะเล็กสีเงิน-เทาบนกลางอกด้านบน ขอบมนผสมเหลี่ยม แบนและเบา ไม่คลุมทั้งตัว ไม่มีเกราะไหล่ ด้านหลังมีแค่สายรัดเล็กๆ ใน pixel art ลดเหลือก้อนสีเงิน 2–3 ระดับ | 3, 4, 5 |
| สายสะพาย | สายหนังสีดำพาดทแยงทับเกราะอก มีหัวเข็มขัดเงิน ใช้แขวนดาบ | 0, 1, 4 |
| เข็มขัด | หนังสีน้ำตาล หัวเข็มขัดธรรมดา | 6, 7 |
| กางเกง | ขาสั้นสีน้ำตาลอ่อน (tan) พับปลายขา | 25, 26, 27 |
| ถุงเท้า | ถุงเท้ายาวสีเทาเข้ม (charcoal) ด้าน ยาวเหนือเข่าเล็กน้อย ยังเห็นต้นขาระหว่างขอบถุงเท้ากับขากางเกง ต้องแยกสีจากบูทได้ชัด | 1, 2 |
| รองเท้า | บูทยาวใต้เข่าสีดำ ขอบบนพับสีขาว พื้นหนาสีขาว | 0, 1, 5 |
| เครื่องประดับ | กำไลสีทองที่ข้อมือ | 14, 27 |
| ดาบ | ดาบใหญ่ 1 เล่มในฝักสะพายหลัง | ดูด้านล่าง |

**ดาบและฝัก:** ปุ่มท้ายด้ามเป็นลูกกลมสีแดง (11, 12), ด้ามจับพันเกลียวสีเหลืองสลับเขียว (14, 29), กันมือสีเหลือง (14, 27), ฝักสีดำล้วนทรงกว้างปลายโค้งไม่มีลาย (0, 1, 2), สายคาดฝักใช้หัวเข็มขัดแบบเข็มขัดทั่วไป

**กฎแนวดาบ (ห้ามผิด):** ปุ่มด้าม ด้าม กันมือ ปากฝัก และตัวฝักต้องอยู่บนแกนตรงเส้นเดียว เป็นของแข็งชิ้นเดียว **ห้ามหักงอ ห้ามด้ามลอยแยก** มีดาบเล่มเดียว ไม่มีผ้าคลุม
- มุมหน้า: ด้ามอยู่เหนือไหล่ขวาของตัวละคร (ฝั่งซ้ายของผู้ชม) ฝักเฉียงลงไปทางสะโพกซ้าย (ฝั่งขวาของผู้ชม)
- มุมหลัง: กลับด้าน ด้ามอยู่ฝั่งขวาของผู้ชม ปลายฝักอยู่ฝั่งซ้าย
- มุมข้าง (sprite ในเกมทุกท่า): ดาบเกือบตั้งตรงอยู่หลังแผ่นหลัง ด้ามโผล่เหนือไหล่ใกล้ท้ายทอย ผมและไหล่บังด้ามบางส่วนได้ ดาบที่ถูกบังแต่ตรงดีกว่าดาบที่เห็นครบแต่งอ เอียงได้เล็กน้อยตามแถว GAME REFERENCE แต่ต้องเป็นเส้นตรงเส้นเดียว

**การใช้ดาบในเกม:** ท่าปกติดาบอยู่ในฝักบนหลัง ท่าโจมตีชักดาบออกมาฟัน (ฝักยังอยู่บนหลัง) แล้วเก็บกลับ ท่าอื่นทั้งหมดดาบอยู่บนหลัง

**สัดส่วน:** chibi ประมาณ 2.5 หัวตามแถว GAME REFERENCE ใน `aclaire_character_sheet_v2.png` ใช้ 6 ท่าในแถวนั้นเป็นแนวทางท่าทางของ idle, blink, run, jump และ fall โดยยึด V4 seed ที่ผู้ใช้อนุมัติเป็นฐานสีและใบหน้า ข้อความบนภาพ (เช่น "ACTION SIDE-SCROLLER") ไม่ต้องนำมาใช้

**ซิลูเอตที่ต้องอ่านออกแม้เป็นเงาดำ:** หางม้าสูงฟู + ดาบใหญ่บนหลัง + บูทยาว

**จุดที่อ่านต้องออกที่ขนาด 48×64 logical:** ผมส้ม, ตาฟ้าและสีหน้า, เสื้อชมพูกับเกราะเงินบนอก, กางเกง tan, ช่วงต้นขาสีผิว → ถุงเท้าเทาเข้ม → บูทดำขอบขาว

**ขนาด frame:** `idle`, `jump_up`, `jump_peak` และท่าทั่วไปใช้ 48×64 logical / 96×128 physical; `run` ใช้ 64×64 logical / 128×128 physical. ทุกภาพเป็น density 3 ต่อ world px (= 2 ต่อ logical px ชื่อเดิมในเอกสารรุ่นก่อน) และยึด pivot กึ่งกลางล่างร่วมกัน `attack_1`–`attack_3` ใช้ 96×64 logical / 192×128 physical (ภาพท่าโจมตียังไม่มี seed ที่อนุมัติ ต้องรีวิวก่อนผลิตจริง) ท่า `ground_slam` ใช้ 48×64 เหมือนท่าทั่วไป. hitbox ในเกมประมาณ 16×46 logical (กึ่งกลางล่าง คลุมเท้าถึงหน้าผาก) วาดลำตัวให้อยู่ในช่วงนี้ ผมและหางม้าเกินได้ จุดปล่อยพลังอยู่สูงจากเท้าประมาณ 27 logical px และ FX ซ้อนตัว (slash, aura) วางที่ประมาณ 33 logical px. ภาพ 32×48 ใน Phase A เป็นงานศึกษาเดิม ไม่ใช่ production spec ปัจจุบัน

| Animation | Frames | fps | Loop |
|---|---|---|---|
| idle (มี frame กะพริบตา 1 frame) | 6 | 8 | ✓ |
| run (V4 key study; ยังต้องเก็บ motion) | 4 | 8 | ✓ |
| jump_up | 2 | 10 | |
| jump_peak | 2 | 10 | |
| fall | 2 | 10 | ✓ |
| land | 2 | 14 | |
| double_jump | 4 | 14 | |
| attack_1 (ฟันแนวนอน, 96×64 logical) | 4 | 16 | |
| attack_2 (ฟันเฉียงขึ้น, 96×64 logical) | 4 | 16 | |
| attack_3 (ฟันหนักลงพื้น, 96×64 logical) | 5 | 16 | |
| cast | 4 | 12 | |
| dash | 3 | 16 | |
| glide | 4 | 10 | ✓ |
| ground_slam | 5 | 14 | |
| hurt | 2 | 10 | |
| dead | 6 | 10 | |

`idle` และ `jump_up` มี preview ผ่านการรีวิวภาพแล้ว; `run` ใช้ V4 สี่ key ที่พินรับไว้ชั่วคราวและยังต้องเก็บความลื่นไหล ก่อนส่ง production ต้องตรวจที่ 1:1, nearest-neighbor enlargement และบนจอ 640×360 การผ่าน validator ยืนยันเฉพาะไฟล์และข้อกำหนดเชิงเทคนิค

### 5.2 ภูต — atlas `spirits` และ `spirits_hd` (32×32 ในเกม), origin center

ทุกตนแสดงในเกมขนาด 32×32 เท่ากัน แต่แยกไฟล์ตาม density

| atlas key | ไฟล์ | ภูต | frame physical | density | ขนาดในเกม |
|---|---|---|---|---|---|
| `spirits` | `public/assets/sprites/spirits/spirits.png/.json` | Burnil, Wata | 32×32 (ใหม่ 96×96) | 1 (ใหม่ 3) | 32×32 |
| `spirits_hd` | `public/assets/sprites/spirits/hd/spirits.png/.json` | Valvaliz, Eathy | 64×64 (ใหม่ 96×96) | 2 (ใหม่ 3) | 32×32 |

- ชื่อ frame ใน `spirits_hd` เหมือนเดิม (`valvaliz_idle_000`, `eathy_icon`) ชื่อ animation ในเกมเป็น `spirits_hd_valvaliz_idle`
- ไฟล์ใน `hd/` ชื่อ `spirits.*` เพื่อให้ validator อนุญาต icon ที่ไม่มีเลขต่อท้าย (เช็กจากชื่อไฟล์ `spirits`) ถ้าจะเปลี่ยนชื่อไฟล์ต้องแก้ validator ด้วย
- frame 32×32 เดิมของ Valvaliz/Eathy ที่ยังอยู่ใน atlas `spirits` เกมไม่ใช้แล้ว จะเก็บไว้หรือเอาออกก็ไม่ทำให้เกมพัง
- ภาพ density 2 (ไฟล์ `hd/` ปัจจุบัน) ในด่านแสดงที่ 1.5 pixel ของจอ 1280×720 ต่อ 1 pixel ภาพ (ไม่เป็นจำนวนเต็ม) เส้น 1 px บางเส้นจะหนาไม่เท่ากัน ควรตรวจภาพในเกมด้วย `tests/e2e/spirits.py`

ต้นแบบของภูตทุกตนอยู่ใน `art/reference/` ให้ยึดรูปร่าง สีหน้า และนิสัยตามภาพ

| ภูต (key) | ธาตุ | ต้นแบบ | รูปลักษณ์ | นิสัยที่ต้องเห็นใน animation |
|---|---|---|---|---|
| Burnil (`burnil`) | Fire | `spirit_fire_burnil.jpg` | ก้อนไฟหนามสีเหลือง-ส้ม-แดง ตาคมรูปหยดน้ำ ยิ้มมีเขี้ยว 2 ซี่ | ใจร้อน บุ่มบ่าม กล้าหาญ: idle กระดุกกระดิกไม่อยู่นิ่ง |
| Wata (`wata`) | Water | `spirit_water_wata.jpg` | ก้อนน้ำทรงสไลม์สีฟ้าอ่อน มีจุกน้ำเล็กบนหัว ตาโตสีน้ำเงิน แก้มแดง ปาก ω | ขี้อ้อน ขี้งอแง ใจดี: idle ยืด-หดตัวเด้งดึ๋ง |
| Valvaliz (`valvaliz`) | Wind | `spirit_wind_valvaliz.jpg` | สาวจิ๋วผมยาวสีเขียว ตาเขียว ปีกขาว 2 คู่ ชุดเดรสแขนกุดสีฟ้าอ่อน ถุงเท้ายาวสีดำ | ขี้อาย ซุ่มซ่าม: idle กระพือปีกช้าๆ ตัวโคลงเล็กน้อย |
| Eathy (`eathy`) | Earth | `spirit_earth_eathy.jpg` | ก้อนกลม ผมสีน้ำตาลเข้ม คาดผ้าขาวที่หน้าผาก ผิวสีส้มพีช คิ้วขมวด มีลูกหินดำลอยรอบตัว | จุกจิกแต่ใจเย็น: idle ลอยนิ่ง ลูกหินหมุนรอบตัว |

Animation ต่อภูต (ชื่อ frame เช่น `burnil_idle_000`)

| Animation | Frames | fps | เนื้อหา |
|---|---|---|---|
| `<key>_idle` | 6 | 8 | loop ตามนิสัยด้านบน |
| `<key>_cast` | 4 | 12 | Burnil ยิงไฟ, Wata พ่นฟองน้ำ, Valvaliz สร้างพายุหมุนเล็ก, Eathy พุ่งโขกหัว |
| `<key>_icon` | 1 | — | หน้าตรง ใช้ในหน้าจอได้รับภูต |

ภูตทั้ง 4 ตนวาดเป็นตัวการ์ตูนกลมๆ ขนาดเล็กกว่า Aclaire ชัดเจน (สูงไม่เกิน 24 px ภายใน frame 32×32 ยกเว้นปีกของ Valvaliz) Valvaliz และ Eathy ฉบับ density 2 (expression v2, 2026-11-04) ผู้ใช้อนุมัติให้หน้าใหญ่ขึ้นและตัวเล็กลงเพื่อให้เห็นสีหน้า ตัวเต็มกรอบ 64×64 ได้

### 5.3 FX — atlas `fx`

| FX | Frame size | Frames |
|---|---|---|
| slash_1, slash_2, slash_3 (แนวดาบ) | 32×32 | 3 แต่ละอัน |
| hit_spark | 16×16 | 4 |
| poof (ศัตรูตาย) | 32×32 | 6 |
| fireball (loop) | 16×16 | 4 |
| fire_burst | 32×32 | 6 |
| burn_status (loop) | 16×16 | 4 |
| water_bubble (ฟองน้ำของ Wata, loop) | 16×16 | 4 |
| water_splash (ฟองน้ำแตก) | 32×32 | 5 |
| freeze (ศัตรูถูกแช่แข็ง) | 32×32 | `freeze_overlay` 1, `freeze_shatter` 5 |
| wind_wave | 32×32 | 5 |
| dash_trail | 32×48 | 3 |
| ground_slam_wave | 64×32 | 6 |
| stone_shield (โล่หินของ Eathy ตอนกด K ค้าง ตั้งอยู่หน้าตัวละคร origin กึ่งกลางล่าง) | 16×32 | appear 4, idle 1, break 4 |
| earth_block | 32×32 | appear 4, idle 1, crumble 4 |
| element_switch_aura (4 สีตามธาตุ) | 32×48 | 5 ต่อธาตุ ชื่อ anim `element_switch_aura_fire`, `_water`, `_wind`, `_earth` |
| checkpoint_spark | 16×16 | 5 |

FX ที่ซ้อนบนศัตรูหรือตัวละคร (`freeze_overlay`, `burn_status`) วาดให้ฐานล่างตรงกับเท้า เพราะเกมวาง origin ที่กึ่งกลางล่าง

### 5.4 วัตถุ puzzle — atlas `objects`

| Object | Frame size | Animations |
|---|---|---|
| burnable_vine | 16×16 | idle 1, burn 6 |
| wooden_crate (เผาได้) | 16×16 | idle 1, burn 6 |
| torch | 16×32 | unlit 1, lit 4 (loop) |
| ice_block (ละลายได้) | 16×16 | idle 1, melt 5 |
| water_surface | 16×16 | water 4 (loop), frozen 1 |
| magic_seed (เมล็ด → ต้นที่มีใบให้เหยียบ) | 16×64 | seed 1, grow 8, grown 1 (ใบ 2 ชั้นที่สูง 32 และ 64 px จากพื้น ตรงกับแท่นเหยียบในเกม) |
| windmill | 48×48 | idle 1, spin 8 (loop) |
| cracked_wall | 32×32 | idle 1, break 6 (ในด่านวางซ้อน 2 ชิ้นเป็นกำแพงสูง 64 px ลายร้าวควรต่อกันได้) |
| pressure_plate | 32×8 | up 1, down 1 |
| gate_door | 32×48 | closed 1, open 6 |

### 5.5 Items — atlas `items`

| Item | Frame size | Animations |
|---|---|---|
| coin | 12×12 | spin 6 (loop) |
| heart_fruit | 16×16 | bob 4 (loop) |
| spirit_orb | 16×16 | pulse 4 (loop) |
| oneup_feather | 16×16 | float 4 (loop) |
| spirit_shard | 16×16 | shine 6 (loop) |
| checkpoint_shrine | 32×48 | unlit 1, lighting 6, lit 4 (loop) |
| goal_flag | 32×64 | wave 6 (loop) |

### 5.6 ศัตรู — atlas `enemies_w1` ถึง `enemies_w5`
แต่ละตัวอยู่ใน atlas ของโลกที่ปรากฏครั้งแรก ทุกตัวต้องมี `hurt` (2) และ `death` (5–6)

| ศัตรู | ธาตุ | Atlas | Frame | Animations อื่น | Projectile |
|---|---|---|---|---|---|
| moss_slime | — | enemies_w1 | 32×32 | idle 4, move 6 | |
| leaf_wisp | Wind | enemies_w1 | 32×32 | fly 6, dive 3 | |
| thorn_beetle | Earth | enemies_w1 | 32×32 | walk 6, flipped 4 | |
| magma_newt | Fire | enemies_w2 | 32×32 | idle 4, walk 6, spit 5 | newt_fireball 12×12 (4) |
| cave_bat | Wind | enemies_w2 | 32×32 | hang 2, fly 6 | |
| storm_hawk | Wind | enemies_w3 | 32×32 | fly 6, swoop 3 | |
| rock_golemling | Earth | enemies_w3 | 48×48 | walk 6, slam 6 | shockwave 32×16 (4) |
| tide_crab | Water | enemies_w4 | 32×32 | walk 6, shoot 4 | bubble 12×12 (4) |
| stone_sentinel | Earth | enemies_w4 | 48×48 | idle 4, shoot 5 | rock_bullet 12×12 (2) |
| spirit_knight | สลับ | enemies_w5 | 32×48 | walk 6, attack 5, switch 4 | |

ชื่อ anim ของ enemies_w1 ที่เกมใช้แล้ว (Phase 3): `moss_slime_idle/move/hurt/death`, `leaf_wisp_fly/dive/hurt/death`, `thorn_beetle_walk/flipped/hurt/death` เช่น frame `leaf_wisp_dive_002`, `thorn_beetle_flipped_000`
- Leaf Wisp บินลอย ใช้ origin กึ่งกลาง (หัวข้อ 3.2) ท่า `dive` คือพุ่งเฉียงลงหาผู้เล่น
- Thorn Beetle มีเกราะหนามด้านหน้า (ด้านขวาของภาพ เพราะวาดหันขวา) ให้เห็นชัดว่าด้านหลังไม่มีหนาม เพราะผู้เล่นต้องอ่านออกว่าต้องตีจากด้านหลัง ท่า `flipped` คือหงายท้องดิ้น

Spirit Knight ต้องมี 4 ชุดสีเกราะตามสีประจำธาตุ ตั้งชื่อ frame เป็น `spirit_knight_fire_walk_000` เป็นต้น

---

## 6. Asset List — บอส

| บอส | Atlas | Frame | Animations | ชิ้นส่วนเพิ่ม |
|---|---|---|---|---|
| Bramble King (ต้นไม้ยักษ์มีมงกุฎหนาม) | boss_bramble_king | 192×192 | idle 6, vine_attack 8, roar 6, weak_exposed 4, hurt 2, death 10 | vine_whip 64×16 (6), vine_shield 32×32 (idle 1, burn 6) |
| Magma Serpent (งูลาวา) | boss_magma_serpent | 192×128 | emerge 6, swim 6, spit 6, hurt 2, death 10 | lava_ball 16×16 (4), frozen_lava_platform 48×16 (1) |
| Tempest Roc (นกพายุยักษ์) | boss_tempest_roc | 192×160 | fly 8, dive 4, gust 6, hurt 2, death 10 | storm_feather 16×16 (2) |
| Moat Hydra (ไฮดราน้ำ 3 หัว) | boss_moat_hydra | 128×128 ต่อหัว | rise 6, bite 6, spit 5, sink 6, hurt 2, death 8 | drain_valve 32×32 (closed 1, open 4), water_jet 16×16 (4) |
| Hollow Warden (ผู้พิทักษ์วิหารเปลี่ยนธาตุ) | boss_hollow_warden | 160×192 | idle 6, attack_fire 8, attack_water 8, attack_wind 8, attack_earth 8, transition 8, hurt 2, death 12 | orb ต่อธาตุ 16×16 (4) |

**Bramble King (ใช้ในเกมแล้ว Phase 3)** ทุกชิ้นอยู่ใน atlas `boss_bramble_king` ชื่อ anim:
- ตัวบอส 192×192: `idle`, `vine_attack`, `roar`, `weak_exposed`, `hurt`, `death` (frame เช่น `idle_000`, `death_009`)
- ชิ้นส่วน: `vine_whip` 64×16 (6, loop), `vine_shield_idle` 32×32 (1), `vine_shield_burn` 32×32 (6), `thorn_seed` 16×16 (2, loop) เมล็ดหนามที่ตกจากด้านบนใน phase 2–3
- บอสวางด้วย origin **มุมล่างซ้าย** ของ frame (ไม่ใช่กึ่งกลางล่าง) และหันหน้าไปทางซ้าย (ผู้เล่นเข้ามาจากซ้าย)
- ตำแหน่งในเกมนับจากมุมล่างซ้ายของ frame: จุดอ่อน (ปุ่มไม้/แกนกลางที่เปิดตอน `weak_exposed`) อยู่ที่ x 20–64, สูงจากพื้น 16–68 px ลำต้นที่เป็นกำแพงเริ่มที่ x 60 ไปทางขวา โล่เถาวัลย์ซ้อนกันขึ้นไปที่ x ประมาณ 6 (กึ่งกลางชิ้น) ชิ้นละ 32 px สูงสุด 3 ชั้น แส้เถาวัลย์กวาดไปทางซ้ายติดพื้น ให้วาดหันซ้าย

ลำตัวส่วนที่อยู่ใต้น้ำของ Moat Hydra ให้วาดเป็นส่วนหนึ่งของ background ชั้น `near` ของด่านบอส (`bg_w4_boss_near.png` ขนาด 640×360)

---

## 7. Asset List — Tileset, Background, UI

### 7.1 Tileset ต่อโลก (`tiles_wN_<name>.png`)
แต่ละ tileset ต้องมีอย่างน้อย:
- Terrain set: top, fill, ด้านซ้าย/ขวา, ceiling, outer corner 4, inner corner 4, ปลายแท่นเดี่ยว (รวม ≥ 16 tile) อย่างน้อย 2 รูปแบบ fill ไม่ให้ดูซ้ำ
- One-way platform: ซ้าย, กลาง, ขวา
- Hazard: หนาม 2 แบบ + hazard เฉพาะโลก (ลาวา 4 frame ใน W2, เหวลมในหน้าผา W3 ใช้ background)
- Background wall tiles สำหรับ layer หลัง terrain 8–12 tile
- Decoration 16–24 tile (หญ้า, หิน, เห็ด, ธง, โซ่ ฯลฯ ตามธีม)

**ผัง tile ID มาตรฐาน (ทุกโลกใช้ผังเดียวกับ `tiles_w1_ember_woods`)** ตัวสร้างด่าน (`tools/levels/common.py`) เลือก tile จากเลข ID ตามตารางนี้ ไม่ได้ดูจากภาพ ถ้า tileset ของโลกใหม่วาง tile ผิดช่อง ด่านจะแสดงผิดทั้งด่าน จำนวนช่อง 64 ช่อง 16 columns, `margin=1`, `spacing=2` (extrude 1 px) ตามหัวข้อ 3.4 ขนาด tile และขนาดไฟล์ตาม density ในหัวข้อ 3.0

| Tile ID (0-based) | Tiled property | ใช้เป็น |
|---|---|---|
| 0–1 | `collides` | ผิวบน 2 ลาย |
| 2–3 | `collides` | เนื้อใน (fill) 2 ลาย |
| 4, 5 | `collides` | ขอบซ้าย, ขอบขวา |
| 6 | `collides` | เพดาน (ผิวล่าง) |
| 7–10 | `collides` | มุมนอก บนซ้าย, บนขวา, ล่างซ้าย, ล่างขวา |
| 11–14 | `collides` | มุมใน บนซ้าย, บนขวา, ล่างซ้าย, ล่างขวา (tile อยู่กลางเนื้อใน มีขอบเฉพาะมุมเว้าด้านที่ระบุ ไม่มีผิวบนหรือเส้นขอบพาดทั้งด้าน) |
| 15 | `collides` | ฝาครอบแท่นเดี่ยว (กว้าง 1 ช่อง สูง 1 ช่อง) |
| 16–18 | `oneWay` | แท่น one-way ซ้าย, กลาง, ขวา (พื้นผิวที่ยืนอยู่ต่ำกว่าขอบบน tile 5 px) |
| 19–21 | `hazard` | หนาม 2 แบบ และ hazard เฉพาะโลก 1 แบบ |
| 22–33 | ไม่มี | ผนังชั้นหลัง 12 ช่อง |
| 34–57 | ไม่มี | ตกแต่ง 24 ช่อง: 34–41 และ 46–57 วางบนพื้น (ชิดขอบล่างของช่อง), 42–45 ห้อยจากด้านบน (ชิดขอบบนของช่อง เช่น เถาวัลย์ หินย้อย) |
| 58–63 | ไม่มี | สำรอง ไม่วางลงด่าน |

ก่อนภาพของโลกใหม่มาถึง ฝั่งโค้ดสร้างด่านด้วยผังนี้และเกมวาด tile ชั่วคราวแทน เมื่อไฟล์ `.png` และ `.tsx` ตามผังมาถึง ด่านจะแสดงภาพจริงโดยไม่ต้องสร้างด่านใหม่

| โลก | ไฟล์ | Decoration เฉพาะ |
|---|---|---|
| 1 | tiles_w1_ember_woods | ใบไม้แดง, รากไม้, ซากเสาหิน |

ด่าน 1-1 ถึง 1-3 (`public/assets/maps/w1_*.json` ของฝั่งโค้ด) ตอนนี้อ้างถึง tileset ชั่วคราว `graybox` (3 tile: fill, top, หนาม) เกมอ่านเฉพาะ property `collides` / `hazard` จาก tile เมื่อ `tiles_w1_ember_woods` พร้อม Claude จะเปลี่ยนด่านและการวาดไปใช้ tileset จริง ดังนั้น tileset ต้องกำหนด property ตามหัวข้อ 3.4 ให้ครบ
| 2 | tiles_w2_tidal_caverns | หินงอก, คริสตัลเรืองแสง, บ่อลาวา (animated 4) |
| 3 | tiles_w3_sky_cliffs | สะพานเชือก, ธงผ้า, ก้อนเมฆ one-way |
| 4 | tiles_w4_stone_citadel | อิฐปราการ, เฟือง, โซ่, ธงปราสาท |
| 5 | tiles_w5_spirit_sanctum | เสาวิหาร, รูนเรืองแสง 4 สีธาตุ |

### 7.2 Background
- โลก 1–5: ชั้น `far`, `mid`, `near` ตามหัวข้อ 3.5
- ด่านบอสแต่ละโลกมี `bg_wN_boss_far.png` เพิ่มอีก 1 ชั้น (และ `bg_w4_boss_near.png` สำหรับ Hydra)

### 7.3 UI — atlas `ui`

ขนาดในตารางเป็น logical px ไฟล์ใหม่ ×2 (หัวข้อ 3.0) ขอบ 9-slice ในไฟล์ก็ ×2 เช่น panel ขอบ 32 px ในไฟล์

| Element | ขนาด | สถานะ |
|---|---|---|
| heart | 16×16 | full, empty |
| energy_bar_frame | 96×12 | — |
| energy_bar_fill | 92×8 | normal, flash (กะพริบเมื่อ Energy ไม่พอ) |
| element_icon (fire, water, wind, earth) | 24×24 | normal, locked (เงาเทา) |
| element_slot_select | 28×28 | กรอบเลือก |
| lives_icon | 16×16 | — |
| coin_icon | 12×12 | — |
| boss_bar_frame / boss_bar_fill | 240×12 / 236×8 | — (เกมตัด fill จากซ้ายตาม HP บอส) |
| panel_9slice | 48×48 | ใช้ทำกล่องเมนู ขอบ 16 px |
| button | 96×24 | normal, hover, pressed (เกมยืดความกว้างแบบ 9-slice ขอบ 4 px ตามข้อความ ความสูงคงที่ 24) |
| cursor_arrow | 8×8 | — |
| world_map_node | 16×16 | locked, open, cleared (frame `world_map_node_locked` ฯลฯ เกมขยาย 2 เท่าบนแผนที่โลก) |
| stage_aclaire_pin | 33×42 | หมุดเลือกด่านใน Stage Select (Phase E) origin (0.5, 1) ปลายหมุดอยู่ขอบล่าง |
| stage_focus_ring | 40×28 | วงแหวนโฟกัสหลังจุดด่านที่เลือก (scale 1) |
| stage_shard_empty / stage_shard_collected | 8×10 | Spirit Shard ต่อ slot ใต้จุดด่าน |
| hud_flame_fire / water / wind / earth | 164×74 | เปลวรอบกรอบหน้า HUD ตามธาตุที่เลือก (Phase E) |
| hud_portrait_frame | 164×74 | กรอบอัญมณี หน้าเอแคลร์ยิ้มปิดปาก และรางเกจว่าง |
| hud_fill_hp / hud_fill_spirit / hud_fill_denied | 76×8 | เกจ HP / Spirit Energy (เกมตัดจากซ้ายตามค่า) และสีกะพริบเมื่อพลังไม่พอ |

**HUD ซ้ายบน (Phase E)** แทนแถวหัวใจและ `energy_bar_*` เดิม (frame เดิมยังอยู่ใน atlas แต่ HUD ไม่ใช้แล้ว) วางทุกชั้นด้วย origin (0, 0) เทียบมุม HUD (6, 5) logical จากล่างขึ้นบน: `hud_flame_<ธาตุ>` (0, 0) ซ่อนเมื่อยังไม่มีธาตุ → `hud_portrait_frame` (0, 0) → `hud_fill_hp` (79, 21) พร้อมขีดแบ่งช่องตาม maxHp → `hud_fill_spirit` หรือ `hud_fill_denied` (79, 38) → `element_slot_select` (64 + 24i, 46) ซ่อนเมื่อยังไม่มีธาตุ → `element_icon_<ธาตุ>_normal/locked` (66 + 24i, 48) เรียงไฟ น้ำ ลม ดิน ไอคอนบอกสถานะปลดล็อก ส่วนเปลวและวงแหวนบอกธาตุที่เลือก ตอนพลังไม่พอเกจกะพริบ `hud_fill_denied` เต็มรางทุก 80 ms

**Bitmap font HUD** (`font_hud.png` + `font_hud.xml` รูปแบบ BMFont XML): ตัวเลข 0–9, A–Z, เครื่องหมาย `× : / - + !` ขนาด glyph 8×8 logical (ไฟล์ใหม่ glyph 16×16, `<info size="16">` และ x/y/width/height/xadvance/lineHeight ×2 เกมวัด density จาก `size`)

คำถามเปิด: ภาษาของ UI และเมนูยังไม่ได้ตัดสิน ถ้าเป็นภาษาไทยจะใช้ web font ที่รองรับไทยแทน bitmap font ในส่วนเมนู Codex ไม่ต้องทำฟอนต์ไทย

### 7.4 หน้า Title (Phase E)

| key | ไฟล์ | ขนาดไฟล์ | ขนาดในเกม (logical) | ตำแหน่ง |
|---|---|---|---|---|
| `title_background` | `public/assets/title/title_background.png` | 1280×720 ทึบ | 640×360 | (0, 0) origin (0, 0) |
| `title_logo` | `public/assets/title/title_logo.png` | 432×258 binary alpha | 216×129 | (212, 3) origin (0, 0) |

- วาด density 2 ใช้ master palette แสดงแบบ nearest ไม่มีตัวละครหรือภูตบนหน้า Title (ดาบของ Aclaire เป็นส่วนหนึ่งของโลโก้)
- เมนูวางทับฉากที่ y 133–265 (ปุ่ม 204×24 กึ่งกลาง x=320) และข้อความที่ y 276–340 ห้ามวางรายละเอียด contrast สูงในบริเวณนี้ ภาพอ้างอิงคือ `art/mockups/2026-11-29_title_mockup.png`

### 7.5 Stage Select (Phase E)

| key | ไฟล์ | ขนาด | โลก |
|---|---|---|---|
| `stage_select_world_1` … `stage_select_world_5` | `public/assets/stage_select/world_1.png` … `world_5.png` | 640×360 ทึบ แสดงเต็มจอ | Ember Woods, Tidal Caverns, Sky Cliffs, Stone Citadel, Spirit Sanctum |

- แถบในภาพ (logical): หัวข้อ y 0–65, แผนที่ y 65–235, ข้อมูลด่าน y 235–300, ปุ่มโลกและคำสั่ง y 300–360 เกมวาดชื่อโลก ยอด Shard เส้นทาง เลขด่าน และคำสั่งทับเอง ภาพไม่ต้องมีข้อความ
- เส้นทางที่ y=178 จุดด่าน x=110, 320, 530 (3 ด่าน) หรือ x=198, 442 (2 ด่าน) ใช้ `world_map_node_*` scale 2, `stage_focus_ring` หลังจุดที่เลือก, `stage_aclaire_pin` origin (0.5, 1) ที่ (x, 166), เลขด่าน y=202, Shard 3 ช่อง y=222 ห่างกัน 11 px
- ภาพอ้างอิง `art/mockups/2026-12-08_stage_select_production.png` ถ้าโหลดภาพไม่ได้ เกมใช้สีพื้นแทน

---

## 8. Concept Art (Phase A และ E)

ส่งเป็น PNG ใน `art/concept/` ความละเอียดอย่างน้อย 1920×1080 (หรือ 1024×1024 สำหรับ character sheet)

| ไฟล์ | เนื้อหา |
|---|---|
| style_guide.png | Palette swatch, ตัวอย่าง outline, การลงเงา 3 ระดับ, ทิศแสง, ตัวอย่าง tile 3×3 และตัวเอก 1 frame ที่ขนาดจริงและขยาย ×8 |
| aclaire_pixel_study.png | แปลง Aclaire จาก `aclaire_character_sheet_v2.png` เป็น pixel art 32×48 (idle 1 frame + attack 64×48 1 frame) ที่ขนาดจริงและขยาย ×8 เสนอ 2 แบบที่ต่างกันเรื่องการลดรายละเอียด (โดยเฉพาะเกราะอก ถุงเท้า และแนวดาบ) |
| aclaire_action_poses.png | pose ฟันดาบ 3 จังหวะ และ pose ใช้พลัง 4 ธาตุ (illustration ตามดีไซน์ v2) ไม่ต้องทำ turnaround หรือสีหน้าใหม่ เพราะมีใน reference แล้ว |
| spirits_sheet.png | ภูต 4 ตนตามต้นแบบ พร้อม expression 3 แบบต่อตน และ pixel study 32×32 ต่อตน |
| enemies_lineup.png | ศัตรู 10 ตัว เทียบขนาดกับตัวเอก |
| boss_<name>.png ×5 | บอสแต่ละตัว + ภาพแสดงจุดอ่อน |
| world_wN_keyframe.png ×5 | ภาพบรรยากาศแต่ละโลก + palette strip ของโลกนั้น |
| key_art_title.png (Phase E) | ภาพหน้า title 1920×1080 |

**In-game mockups** (`art/mockups/`): ภาพ 640×360 ที่ประกอบจาก asset จริงในเกม แสดง HUD, ตัวเอก, ศัตรู และ tileset ใช้ตรวจว่าอ่านภาพได้ชัดที่ขนาดจริง ทำ 1 ภาพต่อโลกตั้งแต่ Phase C

### 8.1 ภาพ Gallery ในเกม (ปลดล็อกด้วย Spirit Shard)

เก็บ Spirit Shard ครบ 3 ชิ้นของด่านไหน ผู้เล่นได้ภาพ concept art ของด่านนั้น 1 ภาพ ดูได้ที่หน้า Gallery (เมนู Title หรือกด G ที่ World Map) ผู้ใช้เลือกให้ใช้ **concept art จริง** ไม่ต้องวาดใหม่เป็น pixel art

| key | ไฟล์ | ปลดล็อกด้วย | เนื้อหาที่แนะนำ |
|---|---|---|---|
| `gallery_w1_1` | `public/assets/gallery/gallery_w1_1.png` | shard 3/3 ของ 1-1 Ember Trail | เลือกจาก concept ที่อนุมัติแล้วใน `art/concept/` เช่น Aclaire กับ Burnil หรือป่าไฟตอนเริ่มทาง |
| `gallery_w1_2` | `public/assets/gallery/gallery_w1_2.png` | shard 3/3 ของ 1-2 Burning Canopy | เช่น ภูตทั้ง 4 ตน หรือฉากเรือนยอดไม้ลุกไฟ |
| `gallery_w1_3` | `public/assets/gallery/gallery_w1_3.png` | shard 3/3 ของ 1-3 Bramble Hollow | เช่น Bramble King |

- PNG 1280×720 (16:9) RGB หรือ RGBA, **ไม่บังคับ master palette และไม่บังคับ binary alpha** ย่อจากต้นฉบับใน `art/concept/` ห้ามยืดสัดส่วน ถ้าต้นฉบับไม่ใช่ 16:9 ให้ crop หรือเติมขอบสี `#0f0b1a`
- ขนาดไฟล์ไม่เกินภาพละ 1.5 MB (เกมโหลดทุกภาพตอนเริ่ม)
- เกมแสดงในกรอบ 416×234 logical (832×468 บนจอ 1280×720) และกด ENTER ดูเต็มจอที่ 1:1
- ภาพที่ยังล็อกจะไม่ถูกแสดงเลย (กล่องมืดพร้อมบอกวิธีปลดล็อก) ไม่ต้องทำภาพเงา
- ระหว่างที่ยังไม่มีไฟล์ เกมสร้างภาพแทนที่เขียนว่า "CONCEPT ART ... placeholder" วางไฟล์ตาม path แล้วเกมใช้ทันที (BootScene ตรวจไฟล์ก่อนโหลด)
- **ต้องแก้ `tools/validate_assets.py` (ของ Codex) พร้อมกัน:** ตอนนี้ validator บังคับ master palette และ binary alpha กับ PNG ทุกไฟล์ใน `public/assets` ภาพ gallery จะไม่ผ่าน ให้ยกเว้นโฟลเดอร์ `gallery/` จากสองข้อนั้น แต่ยังตรวจขนาด 1280×720 และชื่อไฟล์ snake_case

### 8.2 Concept ภูตตัวที่ 5 "Inkle" (งานศิลป์ส่วนตัว ยังไม่ใช้ในเกม)

ผู้ใช้ขอภูตตัวที่ 5 ไว้เป็นงานศิลป์ส่วนตัวเนื่องในวันเกิด ดีไซน์ทั้งหมดอยู่ใน `docs/spirits/inkle.md` (ลักษณะ, palette, นิสัย, expression) **ส่งแค่ concept art ห้ามทำ sprite, atlas หรือไฟล์ใดๆ ใน `public/assets/` และห้ามเพิ่มสีใน master palette**

| ไฟล์ | เนื้อหา |
|---|---|
| `art/concept/2026-11-22_inkle_concept_source.png` | ขนาดอย่างน้อย 1024×1024 เหมือน `spirits_sheet.png` แต่มีภูตตนเดียว ได้แก่ ภาพเต็มตัว 1 ภาพ, expression 3 แบบ (ปกติ / ตั้งใจวาด / ดีใจ), pixel study 64×64 1 frame ที่ขนาดจริงและขยาย ×8 และภาพเทียบขนาดกับภูต 4 ตนเดิม |

- ถ้ามี `art/reference/spirit_ink_inkle.jpg` (ภาพที่ผู้ใช้วาดเอง) ให้ยึดภาพนั้นเหนือคำบรรยายใน `docs/spirits/inkle.md`
- ใน concept ใช้สีนอก master palette ได้ แต่ pixel study ให้ใช้ palette ในหัวข้อ 3 ของ `docs/spirits/inkle.md` (12 สี)
- รายงานส่งงานเขียนที่ `art/reports/inkle_concept.md`

### 8.3 ปรับปรุงฉากหลังโลก 1 (Background Revision)

ฉากหลังชุด Phase C (`public/assets/backgrounds/w1/`) ผ่าน validator แต่เมื่อวางในเกมแล้วคุณภาพต่ำกว่า tileset, ศัตรู และ Aclaire ชัดเจน รอบนี้วาดใหม่ทั้ง 4 ไฟล์ โดย**คงชื่อไฟล์ key และจำนวนชั้นเดิม** โค้ดไม่ต้องแก้ วางไฟล์ทับแล้วเกมใช้ทันที

**ปัญหาที่พบ (จากภาพในเกมที่ 1280×720 ด่าน 1-1 และสนามบอส 1-3)**

| ชั้น | ปัญหา |
|---|---|
| ทุกชั้น | โทนเทาม่วงเย็นทั้งภาพ ไม่ตรงกับ `art/concept/world_w1_keyframe.png` ที่อนุมัติแล้ว (ป่าใบไม้แดง-ส้มยามเย็น แสงอุ่นจากดวงอาทิตย์ หมอกส้มอ่อน) |
| `bg_w1_far` | ใช้แค่ 5 สี ภูเขา ป่า และซากปรักเป็นเงาเทาแบนติดกันเป็นก้อนเดียว ไม่มีชั้นระยะ (aerial perspective) |
| `bg_w1_mid` | ต้นไม้ 5 ต้นหน้าตาเหมือนกันวางห่างเท่ากัน เสาหิน 3 ต้นเป็นสี่เหลี่ยมเทาเรียบ ใบไม้เป็นจุดสี่เหลี่ยมกระจายแบบสุ่ม ไม่มีรูปทรงพุ่มใบ ไม่มีแสงเงา ซ้ำทุก 640 px เห็นชัด |
| `bg_w1_near` | กิ่งห้อยและใบไม้กินพื้นที่บนสุด ~75 px ของจอ ทับ HUD (หัวใจ เกจ icon ธาตุ ตัวนับ) จนอ่านยาก ใบไม้ใช้ส้ม/แดงอิ่มตัวเท่ากับไฟและผมของ Aclaire ขัดกับกฎหัวข้อ 1 ที่ให้ background อิ่มตัวต่ำกว่า foreground ส่วนล่างของภาพมีแค่กิ่งไม้เส้นเดียวซ้ำๆ ซึ่งโผล่ให้เห็นในหลุม |
| `bg_w1_boss_far` | แถบสีแบน 2 แถบ ต้นไม้ทรง Y เหมือนกันทั้งแถว ดวงอาทิตย์แดงวงใหญ่อยู่หลังมงกุฎใบไม้ส้มของ Bramble King ทำให้ซิลูเอตบอสกลืนกับฉาก |
| รอยต่อ | ขอบขวาที่ blend กับภาพกลับด้านของขอบซ้าย (64 px สุดท้าย) ทำให้เกิดรูปทรงแปลกตรงรอยต่อ เช่น กิ่ง `/\` ที่ปลายชั้น near และเสาครึ่งต้นในชั้น mid |

**เป้าหมาย**

- บรรยากาศตาม `world_w1_keyframe.png`: ป่าใบไม้แดงยามเย็น ซากสะพานโค้งและปราสาทบนเขาไกลๆ แสงอุ่นจากด้านหลัง หมอกบางระหว่างชั้น
- อ่านเป็นภาพเดียวกับ tileset `tiles_w1_ember_woods` (ผิวหญ้า ดินน้ำตาล ผนังซากปรักหินเทามีมอส) แต่ถอยไปข้างหลังด้วยความอิ่มตัวและ contrast ที่ต่ำกว่า
- ผู้เล่น ศัตรู ไอเทม และ HUD ต้องอ่านง่ายกว่าเดิม ไม่ใช่สวยขึ้นแต่รกขึ้น

**สเปกที่คงเดิม**

- ไฟล์ `bg_w1_far.png`, `bg_w1_mid.png`, `bg_w1_near.png`, `bg_w1_boss_far.png` ใน `public/assets/backgrounds/w1/`
- สูง 360 px, ต่อกันแนวนอนไร้รอยต่อ, `far` และ `boss_far` ทึบทั้งภาพ, `mid` และ `near` มีพื้นที่โปร่งใส, binary alpha, ใช้สีใน master palette หัวข้อ 2 เท่านั้น
- เกมแสดงที่ 1 pixel ภาพ = 1 pixel logical (2×2 pixel บนจอ 1280×720) เลื่อน parallax 0.1 / 0.3 / 0.6 สนามบอสสลับเฉพาะชั้น far เป็น `boss_far` ส่วน mid/near ยังแสดงทับอยู่

**สเปกที่เปลี่ยน / เพิ่ม**

1. **ความกว้าง 640 หรือ 1280 px:** ด่าน W1 ยาว ~3,000 px ชั้น near (parallax 0.6) วน 640 px ราว 4–5 รอบต่อด่านจึงเห็นการซ้ำชัด อนุญาตให้ `mid` และ `near` กว้าง 1280 px ได้ (`far` และ `boss_far` คง 640) โค้ดรองรับอยู่แล้วเพราะใช้ TileSprite ที่วนตามขนาดภาพ **Codex ต้องแก้ `tools/validate_assets.py` ให้รับความกว้าง 640 หรือ 1280** (สูง 360 เท่านั้น) และตรวจรอยต่อซ้าย-ขวาเหมือนเดิม
2. **ระดับค่าสี (value) ต่อชั้น:** far สว่างและจางที่สุด → mid → near เข้มขึ้นตามระยะ แต่ทุกชั้นยังอิ่มตัวต่ำกว่า terrain ห้ามใช้ `#e8572a` (fire identity), `#ff9a3c` และ `#ffd36b` เป็นพื้นที่ใหญ่ในชั้น mid/near เพราะเป็นสีของไฟ ผม Aclaire และ Burnil ใบไม้ในชั้นหลังให้ใช้ `#6e1a1a` / `#b8321f` / `#9c5f45` ผสมกับ neutral 2–4 แทน ใช้ส้มสว่างได้เฉพาะแสงอาทิตย์และขอบฟ้าใน far
3. **พื้นที่ปลอด HUD:** ชั้น `near` แถวบนสุด y 0–80 ต้องโปร่งใสเกือบทั้งหมด (ทึบไม่เกิน 15% ของพื้นที่แถบนั้น) ห้ามมีใบไม้หรือกิ่งที่ contrast สูงในมุมซ้ายบน x 0–130 และมุมขวาบน x 500–640 ของทุกช่วง 640 px ชั้น `mid` แถบเดียวกันใช้ได้แค่ค่าสีใกล้ท้องฟ้า
4. **แถบเส้นขอบฟ้าของพื้นดิน:** พื้นในด่านอยู่ราว y 290 ของจอ ส่วนล่างของ `mid`/`near` (y ≥ 280) จะเห็นเฉพาะในหลุม ให้เป็นโคนต้นไม้ พุ่มไม้ หรือรากที่จมลงหมอกมืด ไม่ใช่เส้นกิ่งเดี่ยวลอยๆ
5. **ห้ามซ้ำแบบ copy-paste:** ต้นไม้และเสาในชั้นเดียวกันต้องต่างกันอย่างน้อย 3 แบบ (ความสูง ทรงพุ่ม การเอียง) ระยะห่างไม่เท่ากัน
6. **รอยต่อ:** ออกแบบให้องค์ประกอบที่ขอบภาพข้ามรอยต่อได้จริง (วาดบน canvas กว้างกว่าแล้วตัดแบบ wrap หรือวาดแบบ offset ครึ่งภาพแล้วซ่อมกลางภาพ) ไม่ใช้วิธี blend กับภาพกลับด้าน
7. **`boss_far`:** สนามปิดของ Bramble Hollow ฉากโพรงป่าลึก ต้นไม้ใหญ่โค้งเข้าหากันเป็นซุ้ม แสงสลัวแดงเข้ม หลังตัวบอส (x 380–620, y 20–290 บนจอ) ต้องเป็นค่าสีมืดและอิ่มตัวต่ำ ห้ามมีดวงอาทิตย์หรือวงแสงสว่างตรงนั้น เพื่อให้มงกุฎใบไม้ส้มของบอสแยกออกจากฉาก แสงเน้นให้อยู่ที่ขอบจอหรือด้านบน
8. **รายละเอียดและการลงเงา:** ใช้ cel shading 2–3 ระดับต่อวัสดุ (เปลือกไม้ หิน พุ่มใบ) มีขอบรับแสงจากดวงอาทิตย์ด้านหลัง dither ได้เฉพาะ far ตามหัวข้อ 1 จำนวนสีต่อชั้นไม่บังคับ แต่ทั้ง 4 ไฟล์ต้องอยู่ใน master palette

**ขั้นตอนการทำงาน (มี gate รอผู้ใช้)**

1. **Study (ยังไม่แตะ `public/assets/`):** ส่งภาพ mockup 640×360 อย่างน้อย 2 แบบที่โทนต่างกันลง `art/previews/phase_c/<date>_w1_bg_revision/` แต่ละแบบประกอบ far + mid + near ใหม่กับ tileset จริง, Aclaire, Leaf Wisp, Thorn Beetle และ HUD (ใช้ `art/mockups/2026-10-24_world1_gameplay_mockup.png` เป็นฐานได้) พร้อมภาพ boss_far + Bramble King 1 ภาพ และภาพเทียบ before/after ที่ ×2 **หยุดรอผู้ใช้เลือกแบบ**
2. **Production:** วาดไฟล์จริงตามแบบที่เลือก ต้นฉบับความละเอียดสูงหรือไฟล์ layer เก็บใน `art/concept/` หรือ `art/source/` ตามที่ใช้อยู่
3. **ตรวจรอยต่อแบบเคลื่อนไหว:** ทำ GIF หรือ preview HTML ที่เลื่อนกล้องผ่านภาพ 3 รอบด้วย parallax 0.1/0.3/0.6 ลง `art/previews/phase_c/` (ใช้ preview Phaser เดิมของ Phase C ได้)
4. **ส่งงาน:** รัน `python3 tools/validate_assets.py` ให้ผ่าน เขียนรายงานที่ `art/reports/<date>_w1_background_revision.md` (ปัญหาที่แก้ แบบที่ผู้ใช้เลือก สีที่ใช้ต่อชั้น วิธีทำรอยต่อ) แล้วเปิด PR แยกของ Codex

**Acceptance criteria**

- [ ] Validator ผ่าน รวมถึงความกว้าง 640/1280 และรอยต่อ
- [ ] ในเกมที่ 1280×720 ตัวเลข HUD ทุกตัว (หัวใจ, เกจ, icon ธาตุ, ชีวิต, เหรียญ, shard) อ่านได้ชัดตลอดด่าน 1-1 ถึง 1-3
- [ ] Aclaire, Burnil, Leaf Wisp, Thorn Beetle, เหรียญ, shard และ Bramble King แยกจากฉากหลังได้ชัดเมื่อดูภาพแบบ grayscale
- [ ] เดินทั้งด่านแล้วไม่เห็นรอยต่อหรือองค์ประกอบซ้ำในจังหวะเดียวกันอย่างชัดเจน
- [ ] โทนสีอ่านเป็นโลกเดียวกับ `world_w1_keyframe.png` และ tileset

---

## 9. Validator และ Acceptance Criteria

Codex ต้องเขียน `tools/validate_assets.py` (Python 3 + Pillow) ที่ตรวจทุกไฟล์ใน `public/assets/` ยกเว้น `maps/` และ `audio/` แล้วออก exit code ≠ 0 เมื่อพบข้อผิดพลาด

**สิ่งที่ validator ต้องตรวจ**
- [ ] ทุก pixel ที่ alpha = 255 เป็นสีใน master palette หรือชุดสี Aclaire V4 สำหรับ `player` ตามหัวข้อ 2
- [ ] ไม่มี alpha ระหว่าง 1–254
- [ ] Aclaire `player` ใช้ไม่เกิน 247 สีทั้ง atlas; ตัวละคร/ศัตรูอื่นไม่เกิน 16 สีต่อ sprite, tileset ไม่เกิน 24 สี
- [ ] ขนาด frame ตรงตามตารางในหัวข้อ 3.1, 5, 6, 7 คูณ density ตามหัวข้อ 3.0 (ทั้ง atlas density เดียว)
- [ ] ชื่อไฟล์และชื่อ frame ตรง naming convention
- [ ] Atlas JSON อ่านได้ (JSON Hash หรือ multipack), ทุก frame อ้างพื้นที่ภายในภาพของหน้าตัวเอง, แต่ละหน้าไม่เกิน 4096×4096
- [ ] ทุก key ใน `animations.json` อ้าง atlas และ frame ที่มีจริง และจำนวน frame ตรง
- [ ] Background ทุกชั้นขนาด 640×360 หรือ 1280×720 (`mid`/`near` กว้าง 2 เท่าได้) และขอบซ้าย-ขวาต่อกันได้ (คอลัมน์ pixel ซ้ายสุดและขวาสุดต่อเนื่อง)
- [ ] Tileset กว้าง 16 tile และมี extrude เท่ากับ density ตามหัวข้อ 3.4

**สิ่งที่ผู้ใช้จะรีวิวด้วยตา**
- [ ] ซิลูเอตของตัวเอกและศัตรูแต่ละตัวแยกออกจากกันได้
- [ ] Animation ไม่ jitter และ loop ต่อเนื่อง (ดูจาก GIF ใน `art/previews/`)
- [ ] สีประจำธาตุถูกต้องและสม่ำเสมอทุก asset
- [ ] Foreground อ่านง่ายเมื่ออยู่บน background ใน mockup ที่ 640×360

---

## 10. Phases และการส่งงาน

| Phase | ส่งก่อน Dev phase | สิ่งที่ส่ง | Gate |
|---|---|---|---|
| **A · Style และ Concept** | Phase 1 Core Prototype | palette, style_guide, aclaire_pixel_study, aclaire_action_poses, spirits_sheet, enemies/bosses concept, world keyframes ×5 | **หยุดรอผู้ใช้เลือก pixel study ของ Aclaire และอนุมัติ style** |
| **B · Core Sprites** | Phase 1–2 | `player`, `spirits`, `fx`, `objects`, `items`, `ui`, font_hud, validator, pack_atlas, animations.json | Validator ผ่าน + รีวิว GIF |
| **C · World 1 Pack** | Phase 3 Vertical Slice | tiles_w1, bg_w1 ×3 + boss bg, enemies_w1, boss_bramble_king, mockup โลก 1 | Validator ผ่าน + รีวิว mockup |
| **D · World 2–5 Packs** | Phase 4 Content Production | ชุดเดียวกับ C สำหรับโลก 2, 3, 4, 5 ส่งทีละโลก | Validator ผ่าน + รีวิว mockup ทีละโลก |
| **E · Polish Art** | Phase 5 Polish | key_art_title, world map (640×360), หน้าจอเมนู, ปรับแก้ตาม feedback | รีวิวรวม |

**รายงานส่งงานท้ายแต่ละ Phase** (เขียนเป็น `art/reports/phase_<X>.md`)
1. รายการไฟล์ที่สร้างหรือแก้ไข
2. ผลรัน `tools/validate_assets.py`
3. Assumption ที่ตัดสินใจเอง
4. จุดที่ขัดแย้งกับ GDD หรือเอกสารนี้ (ถ้ามี)
5. คำถามที่ต้องให้ผู้ใช้ตัดสินใจก่อน Phase ถัดไป
