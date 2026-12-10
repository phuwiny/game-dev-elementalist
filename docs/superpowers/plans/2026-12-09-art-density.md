# Art Density 3× — แผนงาน

**เป้าหมาย:** ภาพทุกชิ้นในเกมใช้ขนาด pixel เดียวกับ Aclaire: 1 pixel ของไฟล์ = 0.5 pixel logical
- ภาพในด่าน (พิกัด world, 1 world px = 1.5 logical): **3 pixel ไฟล์ต่อ 1 world px**
- ภาพ UI/HUD (พิกัด logical): **2 pixel ไฟล์ต่อ 1 logical px**

**ขอบเขต (ผู้ใช้เลือก):** ฉากในด่าน, ตัวละครในด่าน, UI และ HUD

**แบ่งงาน:** Claude ทำโค้ดให้รองรับก่อน (ระยะ 0) จนเกมเล่นได้ทั้งกับภาพเดิมและภาพใหม่ แล้ว Codex ค่อยวาดชุดทดลอง (ระยะ 1) ให้ผู้ใช้อนุมัติสไตล์ ก่อนวาดที่เหลือ (ระยะ 2)

## การตัดสินใจหลัก

1. **ตรวจ density จากขนาดไฟล์จริงตอนโหลด** ไม่ประกาศตายตัวใน manifest
   - manifest เก็บขนาดของภาพ**ในเกม** (world px หรือ logical px) ส่วน density คำนวณจาก `ขนาดไฟล์ ÷ ขนาดในเกม` ซึ่งต้องเป็นจำนวนเต็ม 1–3 ถ้าไม่ลงตัวให้เตือนใน console และใช้ภาพแบบ density 1
   - ผลคือ Codex วางไฟล์ใหม่แทนไฟล์เดิมได้ทีละชิ้น โดยไม่ต้องรอ Claude แก้ manifest และระหว่างทางภาพเก่ากับภาพใหม่ใช้ปนกันได้
   - placeholder สร้างที่ density เป้าหมาย (3 หรือ 2)
2. **hitbox และตำแหน่งทั้งหมดใช้หน่วย world px** ไม่ผูกกับขนาดภาพอีกต่อไป
   - ตั้ง scale ของ sprite ก่อนสร้าง body
   - `setSize`/`setOffset` ของ dynamic body คูณด้วย density แบบที่ `Player.ts` ทำอยู่แล้ว
   - ต้องให้ gameplay เหมือนเดิมทุก pixel และ e2e เดิมต้องผ่านโดยไม่แก้
3. **tileset:** แผนที่ Tiled และ `tools/levels/w1.py` ใช้ตาราง 16 px เหมือนเดิม ตอนรัน `TerrainArt` สร้าง tilemap ที่ tile ขนาด 16×density แล้วย่อ layer ด้วย `setScale(1/density)` margin และ spacing คูณ density
4. **ฉากหลัง** รองรับ 1280×720 (density 2 ต่อ logical px) ทั้ง `tileSprite` และสูตร parallax
5. **UI:** 9-slice (panel, button) ใช้ขนาดขอบ × density แล้วย่อลง font_hud รองรับ glyph 16×16 ไอคอน HUD ตำแหน่ง World Map และ cursor ย่อตาม density
6. **รวมหน่วยของ density ให้เป็นแบบเดียว**
   - ตอนนี้ `player` นับ density ต่อ logical px ส่วน `spirits_hd` นับต่อ world px
   - ภาพในด่านจะนับต่อ world px ทั้งหมด: Aclaire ไฟล์เดิม = density 3, Valvaliz/Eathy ไฟล์เดิม = density 2 จนกว่า Codex จะวาดใหม่ที่ 96×96
   - ไม่มีภาพไหนเปลี่ยนขนาดบนจอ

## ระยะ 0 — โค้ด (Claude) แยก PR ได้ต่อข้อ

| # | งาน | ไฟล์หลัก | วิธีตรวจ |
| --- | --- | --- | --- |
| 0.1 | ตัวคำนวณ density จากขนาดไฟล์ + manifest เก็บขนาดในเกม | `src/assets/density.ts` (ใหม่, pure), `manifest.ts`, `PreloadScene` | unit test: 48/16 = 3, 32/16 = 2, 20/16 → เตือนแล้วใช้ 1, ไม่มีไฟล์ → density เป้าหมายของ placeholder |
| 0.2 | ศัตรู บอส วัตถุ ไอเทม FX กระสุน และ overlay สถานะ ใช้ scale ตาม density, hitbox เป็น world px | `entities/enemies/*`, `entities/bosses/BrambleKing.ts`, `Projectile.ts`, `PuzzleObjects.ts`, `GameScene.ts` (items, spawnFx, flag) | unit test ขนาด hitbox (แยก helper ไม่พึ่ง Phaser) + e2e เดิมทุกไฟล์ผ่านที่ density 1 **และ** ที่ placeholder density 3 |
| 0.3 | Aclaire และภูตใช้ระบบเดียวกัน (ลบสูตรพิเศษใน `Player.ts`, `spirits.ts`) | `Player.ts`, `SpiritCompanion.ts`, `assets/spirits.ts` | `tests/spirits.test.ts` ปรับตามหน่วยใหม่, `e2e/spirits.py`, `e2e/player_anims.py` |
| 0.4 | tileset density N | `systems/TerrainArt.ts` (+ graybox) | e2e `oneway.py`, `w1_bot.py` ทั้ง 3 ด่าน และ boss ผ่านทั้ง tileset เดิมและ placeholder 48 px, screenshot เทียบตำแหน่งพื้น |
| 0.5 | ฉากหลัง 1280×720 | `ParallaxBackground.ts`, `manifest.ts` | unit test สูตร tilePosition, screenshot ที่ scale 2 และ 4 |
| 0.6 | UI/HUD density 2 | `ui/widgets.ts`, `ui/hudText.ts`, `UIScene.ts`, `WorldMapScene.ts` | e2e `core_ui.py`, `gallery.py`, `settings.py` + screenshot HUD/เมนูเทียบตำแหน่งเดิม |
| 0.7 | `ART_HANDOFF.md`: สเปก density ใหม่ ตารางขนาดไฟล์ทุก asset (×3 หรือ ×2) และรายการชุดทดลองของระยะ 1 | `ART_HANDOFF.md`, `docs/STATUS.md` | ผู้ใช้อ่านแล้วอนุมัติ |

ผลของระยะ 0: เกมหน้าตาเหมือนเดิมทุกอย่าง แต่พร้อมรับไฟล์ความละเอียดใหม่

> **แก้ขอบเขต 2026-12-10 (ผู้ใช้ตัดสินใจ):** วาดใหม่เฉพาะศัตรู บอส และภูตทั้ง 4 ตน ที่ density 3 ส่วน Aclaire (density 3 อยู่แล้ว), FX, วัตถุ, ไอเทม, tileset, ฉากหลัง, UI และ font ใช้ไฟล์เดิม โค้ดระยะ 0 รองรับทุกกลุ่มไว้แล้ว จึงขยายขอบเขตภายหลังได้โดยไม่ต้องแก้โค้ด
> และแก้ pixel หนาไม่เท่ากันในโหมด Fill ด้วยการวาด canvas ที่ scale คู่แล้วให้ browser ย่อแบบ smooth (ทาง ก.) แยก PR

## ระยะ 1 — ชุดทดลอง (Codex) → ผู้ใช้อนุมัติสไตล์

- Moss Slime 96×96 ทุกท่า (ตัวอื่นใน `enemies_w1` ขยาย ×3 แบบ nearest ไปก่อน)

Claude เอาเข้าเกม ถ่าย screenshot เทียบกับภาพเดิมข้าง Aclaire แล้วให้ผู้ใช้ตัดสิน

## ระยะ 2 — วาดที่เหลือ (Codex) ทีละชุด

Leaf Wisp, Thorn Beetle → ภูตทั้ง 4 ตน (96×96) → Bramble King (atlas หลายหน้า) → ศัตรูและบอสโลก 2–5 วาดที่ density 3 ตั้งแต่แรก
ทุกชุด Claude ตรวจในเกม: เท้าตรงพื้น, hitbox, ไม่ jitter

## สิ่งที่ยังต้องตัดสินใจ / ความเสี่ยง

- **palette 35 สี** อาจน้อยไปเมื่อรายละเอียดเพิ่ม 9 เท่า ให้ Codex เสนอในชุดทดลอง แล้วผู้ใช้ตัดสิน
- **`tools/validate_assets.py`** เป็นของ Codex ต้องให้ Codex แก้ให้รับขนาดใหม่
- **จอ 1080p โหมด Fill** 1 pixel ของไฟล์ = 1.5 pixel จอ ทำให้ pixel หนา 1 กับ 2 สลับกัน แก้ด้วยทาง ก. (canvas scale คู่ + ย่อแบบ smooth) แลกกับขอบนุ่มลงเล็กน้อยที่ 1080p
- **ปริมาณงานของ Codex** มากที่สุดในแผนนี้ ภาพแต่ละชิ้นมี pixel เพิ่ม 9 เท่า (ลดลงมากหลังแก้ขอบเขตเหลือแค่ศัตรู บอส และภูต)
- **PR #33** ยังจำเป็น: ภาพ density 3 จะแสดงได้ครบทุก pixel เมื่อ canvas อย่างน้อย 1280×720
