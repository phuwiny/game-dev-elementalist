# STATUS — สถานะงานและบันทึกส่งต่อ

อัปเดตล่าสุด 2026-12-28 · ใช้เอกสารนี้เริ่มงานต่อใน session ใหม่ของ Claude (Claude Code หรือ chat ใหม่) อ่านคู่กับ `CLAUDE.md`, `docs/GDD.md` และ `ART_HANDOFF.md`

## สถานะตอนนี้

โหมดผจญภัยเล่นได้ 2 โลก 6 ด่าน: โลก 1 Ember Woods (1-1..1-3 + บอส Bramble King) และโลก 2 Tidal Caverns (2-1 The First Seed, 2-2 Frozen Passage, 2-3 Magma Serpent) โลก 3–5 แสดงบน Stage Select แบบล็อก Aclaire มีท่าชุดใหม่ครบ (Phase B: วิ่ง, คอมโบดาบ, ท่าอากาศ, dash/glide/slam, ร่ายทั้ง 4 ธาตุ) ภูตทั้ง 4 ตนเป็น Living Spirits v1.3 (frame 96×96) ฉากหลังโลก 1 วาดใหม่แล้ว (#28, #47) Stage Select และ HUD ใช้ภาพ Phase E รองรับ canvas ตามจอและภาพ density 3/2 ยังรอ: แทร็กเพลงโลก 2, collectible ของโลก 2 (shard ปิดไว้), โลก 3

| PR | เนื้อหา | สถานะ |
| --- | --- | --- |
| #1 | Phase 1 Core Prototype | merged |
| #2 | Phase 2 Element System + Elements Lab | merged |
| #4 | Phase 3 โลก 1: ด่าน Tiled 1-1..1-3, Leaf Wisp, Thorn Beetle, Bramble King, World Map, เซฟ, SFX ชั่วคราว | merged |
| #5 | (Codex) Phase A/B study ของ Aclaire V4 | merged |
| #6 | รองรับ Aclaire V4: canvas 1280×720, ฉากขยาย 1.5 เท่า | merged |
| #7 | (Codex) atlas `player` ชุดแรก: idle, run, jump_up, jump_peak, fall, land | merged |
| #8 | placeholder รายท่า, แก้ `animations.json` ไม่ถูกใช้, hitbox 16×46 logical | merged |
| #9 | (Codex) Phase C World 1: tileset, background 4 ชั้น, `enemies_w1`, `boss_bramble_king`, `animations.json` | merged |
| #10 | docs handoff, สคริปต์ e2e, ตัวสร้างด่าน W1 | merged |
| #13 | (Codex) moveset ครบของ Aclaire (attack_1–3, double_jump, cast, dash, glide, ground_slam, hurt, dead) | merged |
| #14 | เชื่อมภาพ World 1: tileset จริง, one-way, parallax, ซากปรัก, โล่ครอบจุดอ่อนบอส | merged |
| #15 | ข้อความแจ้งเมื่อบันทึกไม่ได้ + e2e ท่า Aclaire | merged |
| #16 | key rebinding + หน้า Settings | merged |
| #17 | Spirit Shard ด่านละ 3 ชิ้น | merged |
| #18 | เพลง chiptune ชั่วคราว + ตัวโหลดไฟล์เพลงจริง | merged |
| #19 | (Codex) core assets ครบชุด: spirits, objects, items, fx, ui, font_hud + Valvaliz/Eathy expression v2 | merged |
| #20 | Valvaliz/Eathy density 2 (64×64) ใน atlas `spirits_hd` แสดง 32×32 เท่าเดิม | merged |
| #21 | เชื่อม core assets ที่ยังไม่ได้ใช้: `checkpoint_spark`, `font_hud` บน HUD, `panel_9slice` / `button_*` / `cursor_arrow` ในเมนู, แก้ icon shard บน HUD | merged |
| #22 | Spirit Orb ด่านละ 2 ลูก + 1UP Feather 1 ชิ้นซ่อนในด่าน 1-2 (เก็บได้ครั้งเดียวต่อเซฟ) | merged |
| #23 | แก้ `thorn_beetle_death` ใน manifest เป็น 5 frame ตามภาพที่ส่ง + test ว่า atlas จริงมีทุก frame ที่ manifest ประกาศ | merged |
| #23 | (รวมใน PR เดียวกัน) Concept art gallery ปลดล็อกด้วย Spirit Shard (ภาพแทนชั่วคราวจนกว่า Codex จะส่ง) | merged |
| #25 | เอกสารภูตตัวที่ 5 Inkle (`docs/spirits/inkle.md`, ART_HANDOFF 8.2) ยังไม่ใช้ในเกม | merged |
| #26 | (Codex) concept sheet ของ Inkle | เปิดอยู่ ผู้ใช้ยังไม่สั่ง merge |
| #27 | แผนวาดฉากหลังโลก 1 ใหม่ (ART_HANDOFF 8.3) | merged |
| #28 | (Codex) ฉากหลังโลก 1 แบบ Amber Clearing, mid/near กว้าง 1280 | merged |
| #29 | (Codex) Phase E: โลโก้ 4 ธาตุ + ฉาก Title | merged |
| #30 | หน้า Title ใช้โลโก้และฉากของ Codex (Phase E) ตาม mockup | merged |
| #33 | ความละเอียดตามจอ: canvas scale จำนวนเต็ม, โหมด Fill / Pixel-perfect ในหน้า Settings | merged |
| #34 | Art density ระยะ 0: เกมรับไฟล์ภาพ density 3 (ในด่าน) / 2 (UI, ฉากหลัง) วัด density จากไฟล์จริง, atlas หลายหน้า, สเปกใหม่ ART_HANDOFF.md หัวข้อ 3.0 | merged |
| #31 | (Codex) Phase E: ภาพ Stage Select 5 โลก, หมุดเอแคลร์, HUD รูปเอแคลร์ + เปลวตามธาตุ | merged |
| #32 | เชื่อม Stage Select 5 โลก 14 ด่าน และ HUD Phase E (rebase ขึ้น main หลัง #34: ภาพ UI ใหม่ใช้ fitDensity และ crop เกจคูณ density) | merged |
| #24 | โครงสร้างหลายโลกแบบ World Map ทีละโลก: ซ้ำกับ Stage Select ของ #32 ปิดแล้ว ส่วนที่เก็บไว้ย้ายมา PR ถัดไป | ปิด |
| #35 | ส่วนที่เก็บจาก #24: เพลงและกฎ lint ต่อโลก (`WORLD_RULES`), `WATER_WORLD_RULES`, ข้อความจบโลกใน Stage Clear, ตัวสร้างด่านส่วนกลาง `tools/levels/common.py`, ผัง tile ID มาตรฐาน, ผล playtest และแผนโลก 2 | merged |
| #36 | (Codex) ไอคอนธาตุบน HUD ชุดใหม่ | merged |
| #37–#42 | (Codex) Phase B ท่า Aclaire: วิ่ง Agile Sprint, ท่ายืน, คอมโบอากาศ/พื้น, dash/glide/ground slam/landing, ร่ายไฟ/น้ำ/ลม/ดิน พร้อมเอฟเฟกต์และปฏิกิริยาภูต, คอมโบดาบ v2 | merged |
| #43 | (Codex) Living Spirits v1.3: ภูต 4 ตน 96×96 เบรกตามบุคลิก บินมาสบตาตอน idle + Aclaire วิ่ง B2 และปรับลายเส้น 30 ท่า | merged |
| #44 | กันศัตรูโลก 1 เข้าจุดเกิด/checkpoint และสนามบอส (`tests/e2e/w1_safety.mjs`) | merged |
| #45 | ด่าน 2-1 The First Seed ปลดล็อกหลัง 1-3: ได้ Wata, ปลูกเมล็ด, สลับ Burnil เผาเถาวัลย์ | merged |
| #46 | ด่าน 2-2 Frozen Passage (แช่แข็งน้ำ 5 จาก 9 ช่อง) + tileset และ parallax ของ Tidal Caverns | merged |
| #47 | (Codex) ฉากหลังโลก 1 รอบสอง: ท้องฟ้า Golden Valley + ป่า Crimson Dusk | merged |
| #48 | ด่าน 2-3 บอส Magma Serpent: แช่แข็งลาวา 3.5 วินาทีแล้วตีจากน้ำแข็ง, 3 รูปแบบโจมตี | merged |
| #49 | แก้ tileset หายเมื่อเข้า 2-3 ต่อจาก 2-2 (`tests/e2e/tidal_terrain.mjs`) | merged |
| #3 | (Codex) art/phase-a เดิม รวมอยู่ใน #5 แล้ว | ปิด |

ลิงก์อื่น: GDD ฉบับ Claude Docs <https://claude.ai/artifact/MZuWdrBm1rpa1anhEG9ppD> (ฉบับใน repo คือ `docs/GDD.md` เป็นหลัก) · ตัวเล่นทดสอบบน claude.ai <https://claude.ai/artifact/9ZhqvBnLoj4FhthKxjDMYN> (session เดิมเป็นคน publish session ใหม่อัปเดตลิงก์นี้ไม่ได้ ถ้าต้องการให้ build แล้วเปิด `npm run preview` ในเครื่องแทน)

## การตัดสินใจที่ต้องรู้ (ไม่ซ้ำกับ GDD)

- **ความละเอียด:** พิกัด logical 640×360 สำหรับเมนูและ HUD (`useUiCamera` ใน `src/ui/screen.ts`) canvas จริงเป็น scale จำนวนเต็มของ 640×360 ตามจอ นับ pixel จริงของจอ (CSS px × `devicePixelRatio`) สูงสุด 6 (`MAX_RENDER_SCALE`) กติกาอยู่ใน `src/core/Display.ts` (`computeLayout`, unit test `tests/display.test.ts`) ส่วนที่แตะ DOM/Phaser อยู่ใน `src/systems/Display.ts` ใช้ `renderScale()` และ `worldZoom()` (= `WORLD_SCALE` × `renderScale()`) แทนค่าคงที่ `RENDER_SCALE`/`WORLD_ZOOM` เดิม มุมมองในด่านกว้าง 426.67 world px เท่ากันทุก scale
  - **สองโหมด** เลือกที่แถว `Display` ในหน้า Settings บันทึกใน localStorage key `display`: **Fill** (ค่าเริ่มต้น) ใช้ scale ใหญ่สุดที่พอดีหน้าต่าง ต่ำสุด 2 แล้วให้ `Phaser.Scale.FIT` ยืดเต็มหน้าต่าง (จอ 1080p เต็มจอได้ 1920×1080 พอดี แต่ tile ใน 1 texel = 4.5 pixel ไม่เท่ากันทุกช่อง) **Pixel-perfect** ใช้ scale เลขคู่เท่านั้น กล่อง `#game` มีขนาด CSS = canvas ÷ dpr วางกลางจอด้วย margin ที่ปัดเป็น pixel จริงเต็มหน่วย ภาพคมทุก pixel แลกกับขอบดำ (1080p ได้ 1280×720 กลางจอ) ถ้าหน้าต่างเล็กกว่า 1280×720 pixel จริงใช้แบบ Fill
  - **ย่อ/ขยายหน้าต่างระหว่างเล่น** (debounce 150 ms) หรือ `devicePixelRatio` เปลี่ยน (เช็กทุก 500 ms เพราะลากหน้าต่างข้ามจอ Retina บน macOS ไม่มี resize และ headless ทดสอบ event ของ `matchMedia` ไม่ได้) ถ้า scale เปลี่ยน `game.scale.setGameSize` แล้วส่ง `DISPLAY_CHANGED` กล้องที่ลงทะเบียนผ่าน `onRenderScaleChanged` (UI ทุกหน้าและกล้องด่าน) ตั้ง zoom ใหม่ `ParallaxBackground` วางกลางกล้องใหม่เมื่อ scale เปลี่ยน (ทำงานแม้เกมหยุดอยู่ใต้ Pause) ข้อความที่สร้างแล้วไม่วาดใหม่ (`resolution` ตาม scale ตอนสร้าง) จะคมเต็มที่เมื่อเข้าหน้าใหม่
  - `?lowres` ยังบังคับ canvas 640×360 สำหรับ e2e ส่วน `tests/e2e/display.py` ทดสอบ scale จริง (ไม่ใช้ `?lowres`)
- **Art density (แผน `docs/superpowers/plans/2026-12-09-art-density.md`, สเปก ART_HANDOFF.md หัวข้อ 3.0):** ภาพในด่าน density 3 ต่อ world px, UI/ฉากหลัง/font density 2 ต่อ logical px ที่ canvas 1280×720 พิกเซลไฟล์ = พิกเซลจอ
  - `manifest.ts` ประกาศขนาดที่ density เป้าหมาย (`densify`) แต่ density จริงวัดจากขนาด frame ของไฟล์ตอนโหลด (`detectDensity` ใน `src/core/Density.ts`, `measureAtlasDensity`, `setTextureDensity`) ไฟล์เดิม density 1 กับไฟล์ใหม่ใช้ปนกันได้ ขนาดบนจอและ gameplay เท่าเดิม
  - sprite ทุกตัวเรียก `fitDensity(obj)` (`src/assets/frames.ts`) **ก่อน**สร้าง physics body; hitbox ของ dynamic body คูณ `textureDensity(key)` (ดู `Enemy.setHitbox`) static body ใช้ displayWidth จึงไม่ต้องคูณ `setCrop` และ NineSlice ใช้หน่วย pixel ของ texture (`addNineSlice` ใน `src/ui/widgets.ts`)
  - tileset: `TerrainArt` สร้าง tilemap ที่ tile 16·d แล้ว `setScale(1/d)` ตาราง 16 px ของด่านเหมือนเดิม; ฉากหลังวัด density จากความสูงไฟล์ (`ParallaxBackground.fit`); font_hud วัดจาก `size` ใน BMFont (`measureHudFont`)
  - atlas ใหญ่เกิน 4096 ต่อหน้า (บอส) ใช้ TexturePacker multipack ที่ path JSON เดิม: `BootScene` อ่าน JSON แล้ว `PreloadScene` ใช้ `load.multiatlas`
  - `?upscale` ขยายไฟล์จริงแบบ nearest ตอนโหลดเป็น density เป้าหมาย (ยกเว้น boss เพราะ texture ใหญ่เกิน browser ทดสอบ) ใช้จำลองไฟล์ความละเอียดใหม่ หน้าตาต้องเหมือนเดิมทุกอย่าง
- **Aclaire V4:** atlas `player` วาดที่ `density: 2` ต่อ logical px (ระบบใหม่เรียก density 3 ต่อ world px ไฟล์เดียวกัน) (frame 96×128, run 128×128, attack 192×128) ในด่านแสดงที่ scale 1/3 = สูง ~41 px ในพิกัดด่าน (~62 px บนจอ logical) hitbox 11×31 px ในด่าน (~16×46 logical เท้าถึงหน้าผาก) กระโดดสูงสุด ~64 px
- **ฉากและศัตรู:** Codex ยังวาดขนาดเดิม (tile 16, ศัตรู 32, palette 35 สี) ผู้ใช้อนุมัติภาพทดสอบสไตล์ World 1 แล้ว ผู้ใช้ตัดสินใจ (2026-12-09) ให้วาดใหม่ที่ density 3/2 ทุกชิ้น เริ่มจากชุดทดลอง ART_HANDOFF.md หัวข้อ 3.8
- **ภูต (Living Spirits v1.3, #43):** ทั้ง 4 ตนใช้ frame 96×96 (density 3 ต่อ world px) Valvaliz/Eathy อยู่ใน atlas `spirits_hd` Burnil/Wata อยู่ใน `spirits` ชื่อ atlas คงเดิมเพื่อให้ pickup และปฏิกิริยาเดิมใช้ได้ ขนาดในเกม 32×32 world px เท่าเดิม ท่าทางควบคุมใน `src/core/companionCue.ts`, `src/core/spiritMotion.ts`, `src/entities/SpiritCompanion.ts` (รายงาน `art/reports/phase_v1_3_living_spirits.md`) ทุกจุดที่แสดงภูต (companion, ภูตในด่าน, icon ตอน "joined!") สร้างผ่าน `src/assets/spirits.ts` ซึ่งเลือก atlas ด้วย `spiritAtlasKey` และตั้ง scale ตาม density ให้ขนาดในเกม 32×32 เท่ากันทุกตน
- **UI ของ Codex:** `src/ui/widgets.ts` มี `addPanel` (9-slice ขอบ 16), `MenuButton` (button_* ยืดแบบ 9-slice ขอบ 4 ตามความกว้างข้อความ: hover = รายการที่เลือก, pressed = ตอนกดยืนยัน) และ `addCursor` ใช้ที่ Title (ปุ่ม + ลูกศร), Settings (กล่อง + ลูกศร), Pause (กล่อง), Stage Clear / Game Over (กล่อง + ปุ่ม ENTER/ESC) e2e อ่านรายการที่เลือกใน Title จาก `TitleScene.selectedLabel` (เดิมดูจากข้อความที่ขึ้นต้นด้วย `>`)
- **font_hud:** ใช้กับตัวเลขและชื่อบอสบน HUD (`src/ui/hudText.ts`, scale 2 = ช่องสูง 16 logical px, tint ตามสี, เงา 1 px) font มีแค่ตัวพิมพ์ใหญ่ `addHudText` แปลงให้เอง ถ้าโหลดไม่ได้ใช้ font ระบบ ข้อความลอยในด่าน ("CHECKPOINT", "1UP" ฯลฯ) และเมนูยังใช้ font ระบบ: font_hud ไม่มีตัวพิมพ์เล็ก และมีแค่เงา 1 px ทำให้อ่านยากบนผนังซากปรัก
- **Spirit Orb / 1UP Feather:** object class `orb` / `feather` ในไฟล์ Tiled (ASCII `o` / `u`) ค่าอยู่ใน `ItemBalance` (orb +50 Energy, feather +1 ชีวิต) เก็บไม่ได้ถ้าเกจเต็มหรือชีวิตครบ 9 (เหลือไว้เก็บทีหลังเหมือน Heart Fruit) orb เล่นด่านใหม่ก็มีอีก ส่วน feather เก็บได้ครั้งเดียวต่อเซฟ: `Progress.feathers` บันทึก**ทันทีที่เก็บ** (ไม่รอผ่านด่านแบบ shard เพราะ feather ให้ชีวิตทันที ถ้ารอผ่านด่านจะเก็บแล้วออกจากด่านเพื่อเก็บซ้ำได้) เล่นซ้ำเห็นเป็นเงาจางแบบ shard ลบเซฟแล้วเก็บได้ใหม่ ระบุ feather ด้วยลำดับในไฟล์ด่าน (index เริ่ม 0) ตำแหน่งใน `tools/levels/w1.py`: orb 1-1 col 72 / 140, 1-2 col 74 / 142, 1-3 col 68 / 165 (ก่อนสนามบอส) feather มีชิ้นเดียวในโลก 1 บนแท่น one-way 4 ชั้นเหนือ checkpoint ที่สองของ 1-2 (col 118–129) ตัว feather อยู่แถว 7 ซึ่งกล้องไม่เห็นจากพื้น **ห้ามวาง object ในช่วงคอลัมน์ซากปรัก (`LEVELS` ใน `w1.py`)** เพราะช่องที่มี object ทำให้ลำดับสุ่มของผนังซากปรักเลื่อนทั้งด่าน
- **Title:** ฉาก `title_background` และโลโก้ `title_logo` (`TITLE_IMAGES` ใน `manifest.ts`, ART_HANDOFF.md หัวข้อ 7.4) ไม่มี Aclaire/ภูตบนหน้า Title ตำแหน่งปุ่มและข้อความเป็นค่าคงที่ใน `TitleScene.ts` ตาม `art/mockups/2026-11-29_title_mockup.png` ข้อความควบคุมสองบรรทัดมาจาก `controlsHintLines` (อ่าน bindings จากเซฟทุกครั้งที่เข้า Title) คำเตือนบันทึกไม่ได้ย้ายมาที่ (320, 276) ผ่านพารามิเตอร์ `at` ของ `addSaveWarning` ถ้าโหลดภาพไม่ได้ใช้สีพื้นและชื่อเกมแบบข้อความแทน
- **Stage Select (Phase E):** `WorldMapScene` แสดง 5 โลก 14 ด่าน (`WORLDS` ใน `src/levels/index.ts`, logic ใน `src/core/StageSelect.ts` + `tests/stageSelect.test.ts`) ภาพฉาก `stage_select_world_1..5` (`STAGE_SELECT_IMAGES`, ART_HANDOFF.md 7.5) LEFT/RIGHT เลื่อนหมุดทีละด่านข้ามโลกได้ (ไม่วน), UP/DOWN หรือเลข 1–5 สลับโลกคงลำดับด่าน, คลิกปุ่ม World / จุดด่านได้ ด่านที่ไม่มี `level` ล็อกเสมอ (ขึ้น "Coming soon") กดยืนยันด่านล็อกได้ยิน deny + จอสั่น ไม่เข้า กลับจากการเล่นโฟกัสด่านเดิมผ่าน `focus` หมุดเดียว `stage_aclaire_pin` origin (0.5, 1) ที่ (x, 166) แทน sprite Idle ของ Aclaire ยอด Shard ต่อโลกนับ 3 ต่อด่านรวมด่านที่ยังไม่มีข้อมูล (/9, /6) Shard 3 ช่องอ่าน slot จริงจากเซฟ แถบ lives และไอคอนภูตที่เคยอยู่ล่างจอถูกเอาออกตาม mockup e2e อ่าน `selection`, `selectedStage`, `pin` ของ scene
- **HUD (Phase E):** `UIScene` ซ้ายบนใช้กรอบเอแคลร์ (`hud_portrait_frame`) ซ้อน `hud_flame_<ธาตุ>` ตามธาตุที่เลือก (ซ่อนพร้อม `element_slot_select` เมื่อยังไม่มีธาตุ) แทนแถวหัวใจและ `energy_bar_*` HP crop ตาม hp/maxHp พร้อมขีดแบ่ง maxHp − 1 เส้น Energy crop ตามค่า ตอนพลังไม่พอใช้จังหวะ 80 ms เดิมแต่สลับเป็น `hud_fill_denied` **เต็มราง** (ถ้า crop ตามค่าแบบเดิม ตอน Energy = 0 จะมองไม่เห็นการกะพริบ) ไอคอนธาตุ normal/locked บอกการปลดล็อก แยกจากเปลว/วงแหวนที่บอกธาตุที่เลือก ได้ภูตใหม่เกมเลือกธาตุนั้นทันที (พฤติกรรมเดิมของ `ElementSelector.unlock`)
- **Gallery:** เก็บ shard ครบ 3 ชิ้นของด่านไหน ได้ภาพ concept art ของด่านนั้น (`src/core/Gallery.ts`, ไม่มีข้อมูลเซฟเพิ่ม คำนวณจาก shard ที่บันทึกไว้) ภาพประกาศใน `GALLERY_IMAGES` ของ `manifest.ts` (`assets/gallery/gallery_<level>.png` 1280×720 ไม่บังคับ palette) BootScene ตรวจไฟล์ภาพด้วย `probeFiles(..., 'image/')` ถ้ายังไม่มีใช้ `createGalleryPlaceholder` หน้า `GalleryScene` เข้าจาก Title (เมนูที่ 3) หรือ G ที่ World Map, LEFT/RIGHT เลื่อน, ENTER ดูเต็มจอ, ESC กลับหน้าที่เปิดมา ภาพที่ล็อกเป็นกล่องมืดบอกวิธีปลดล็อก Stage Clear แจ้ง "New gallery image unlocked!" เฉพาะครั้งที่เก็บครบชุด World Map แสดง Gallery x/3 ข้าง Spirit Shards รอบนี้เพิ่มเมนู Title จาก 4 เป็น 5 ปุ่ม e2e ที่นับจำนวนครั้งกดลง (`flow.py`, `lab_test.py`) ปรับแล้ว
- **Manifest ต้องตรงกับ atlas ที่ส่งมาแล้ว:** `tests/assets.test.ts` ตรวจว่าทุก frame ที่ manifest ประกาศมีอยู่ในไฟล์ atlas จริง (atlas ที่ยังไม่มีไฟล์ข้ามไป) ถ้า frame ขาด เกมจะเติม placeholder ลง `<atlas>__fill` เงียบๆ เคยเกิดกับ `thorn_beetle_death` ที่ manifest ประกาศ 6 แต่ Codex ส่ง 5 (ART_HANDOFF อนุญาต death 5–6) ตอนนี้ไม่มี atlas ไหนต้องเติม placeholder แล้ว
- **Placeholder:** atlas ที่ยังไม่มีไฟล์ใช้ placeholder ทั้งชุด atlas ที่ส่งมาไม่ครบท่าจะเติมเฉพาะ frame ที่ขาดลง texture `<atlas>__fill` (`setAtlasFrame` ใน `src/assets/frames.ts` ใช้แทน `setFrame` ทุกครั้ง)
- **ด่าน:** ไฟล์ Tiled `public/assets/maps/w1_*.json` สร้างจาก `tools/levels/w1.py` (ASCII → Tiled) แก้ใน Tiled ตรงๆ ได้ แต่ถ้าแก้ผ่านสคริปต์จะทับไฟล์ ทุกด่านโหมดผจญภัยต้องผ่าน `LevelLint` (`tests/levels.test.ts`)
- **Spirit Shard:** ตำแหน่งสร้างใน `tools/levels/w1.py` (`L.shard(col,row,slot)`, `L.crate_nest`) ด่านละ 3 ชิ้น: 1-1 หอแท่นลอย 3 ชั้นข้างจุดเริ่ม / ลอยเหนือแท่นกลางด่าน / รังลังหลังหลุม, 1-2 ลอยเหนือแท่นข้างพีระมิด / รังลัง / แท่นสูงที่มี Leaf Wisp เฝ้า, 1-3 ลอยเหนือหนามช่องแรก / รังลัง / แท่นข้างพีระมิดที่มี Leaf Wisp ชิ้นที่ลอยสูงต้องกระโดดซ้ำจากแท่น (เก็บจากพื้นไม่ถึง) ภาพ `spirit_shard_shine` ยังเป็น placeholder จนกว่า atlas `items` จะมา
- **โลก 1 ใช้ไฟอย่างเดียว** ตาม GDD, `startSpirits` ใน `src/levels/index.ts`
- **ค่าต่อโลก:** `WORLDS` (ข้อมูลหน้า Stage Select) กับ `WORLD_RULES` (เพลงและกฎ lint ต่อโลก key ตาม `WorldDef.index`) อยู่ใน `src/levels/index.ts` เพลงในด่านมาจาก `levelMusic(key)` และ `tests/levels.test.ts` ตรวจด่านด้วยกฎของโลกนั้น (`levelRules(key).lint`) โลก 1 `SINGLE_JUMP_RULES`, โลก 2 `WATER_WORLD_RULES` (เพิ่ม `water`, `seed`) โลกที่มีด่านเล่นได้ต้องมีค่าใน `WORLD_RULES` (`tests/worlds.test.ts`) Stage Clear ขึ้น "World N complete!" เมื่อผ่านด่านสุดท้ายตามรายการ stage ของโลก (1-3, 2-3) และข้อความแนะนำ Tidal Caverns ก่อนเข้าด่านโลก 2
- **โลก 2 Tidal Caverns:** ด่านเป็น ASCII ในโค้ด ไม่ใช่ไฟล์ Tiled (`src/levels/firstSeed.ts` `w2_1`, `frozenPassage.ts` `w2_2`, `lavaPrototype.ts` `w2_3` + ห้อง `lava_lab` ใน Elements Lab) `tests/levels.test.ts` จึง lint เฉพาะแผนที่ Tiled ของโลก 1 โลก 2 ใน `WORLDS` ตั้ง `shardsPerStage: 0` ซ่อน slot shard ของโลก 2 จนกว่าจะมี collectible เพลงในด่านยังเป็น `world1` (`WORLD_RULES[2].music`) รายงานภาพและ playtest อยู่ที่ `art/reports/phase_d_w2_frozen_passage.md` และ `phase_d_w2_magma_serpent.md` ด่านโลก 2 ไม่ได้ทำตามแผน 5 PR เดิม (2-1 Stillwater Grotto / 2-2 Molten Crossing / 2-3 Serpent's Deep) แต่เป็นห้องสั้นตามกลไก: ปลูกเมล็ด+เผาเถาวัลย์, แช่แข็งน้ำ, แช่แข็งลาวาสู้บอส
- **ตัวสร้างด่าน:** ส่วนกลางอยู่ที่ `tools/levels/common.py` (`Level`, autotile, decor, `write_levels`) แต่ละโลกมีไฟล์ของตัวเอง (`w1.py`) รัน `python3 tools/levels/w1.py public/assets/maps` ผัง tile ID มาตรฐานของทุกโลกอยู่ใน `ART_HANDOFF.md` หัวข้อ 7.1 ถ้า `.tsx` ของโลกนั้นยังไม่มี ตัวสร้างด่านใช้ผังมาตรฐานแทน และเกมวาด graybox
- **ด่าน W1 ใช้ `tiles_w1_ember_woods`:** `GameScene` วาด terrain ตาม gid ในไฟล์ Tiled (`buildArtTerrain` ใน `src/systems/TerrainArt.ts`, margin 1 spacing 2 อ่านจากแผนที่) ชนเฉพาะ tile ที่มี `collides` ชั้นที่ชื่อขึ้นต้นด้วย `decor` (ไม่บังคับ มีได้หลายชั้น เรียงตามไฟล์) วาดหลัง terrain ไม่ชน ด่าน W1 มี `decor` (ผนังซากปรัก) กับ `decor_over` (ตกแต่งบนพื้นและเถาวัลย์ห้อยจากยอดผนัง) ตำแหน่งซากปรักอยู่ใน `LEVELS` ของ `w1.py` (ด่านบอสมีผนังเป็นฉากหลังทั้งสนาม) ด่าน ASCII (lab, graybox) และกรณีไม่มี texture ยังใช้ graybox จาก grid
- **บทบาทของ tile ID** (ตามคู่มือ `art/reports/2026-10-25_world1_integration_guide.md` ตัวสร้างด่านอยู่ที่ `tools/levels/w1.py` และอ่าน property จาก `.tsx` โดยตรง): 0–1 ผิวบน, 2–3 เนื้อดิน, 4/5 ขอบซ้าย/ขวา, 6 เพดาน, 7–10 มุมนอก (บนซ้าย, บนขวา, ล่างซ้าย, ล่างขวา), 11–14 มุมใน, 15 ฝาครอบแท่นเดี่ยว, 16–18 one-way, 19–21 hazard, 22–33 ผนังซากปรัก, 34–57 ตกแต่ง (ใบไม้, ราก, เถาวัลย์ผนัง 42–45, หิน, เห็ด, ดอกไม้ไฟ) **มุมใน 11–14 ยังไม่ใช้:** แต่ละใบวาดฝาหญ้าหรือเส้นขอบพาดทั้งด้านของ tile ที่อยู่กลางเนื้อดิน วางที่มุมเว้าแล้วดูเป็นก้อนหญ้าลอยในดิน จึงใช้เนื้อดินแทน รอ Codex ยืนยันว่าตั้งใจให้ใช้ตรงไหน
- **One-way:** `Tile.OneWay` (property `oneWay`) สร้าง zone ชนเฉพาะด้านบนผ่าน `addOneWayPlatform` พื้นผิวอยู่ต่ำกว่าขอบบน tile 5 px (`ONE_WAY_DECK_OFFSET`) ตามภาพสะพานไม้ แท่นลอยทั้ง 3 จุดของ W1 (`platform()` ใน `w1.py`) เป็น one-way แล้ว ศัตรูพื้นชนแท่นได้แต่ `isSolidAt` ยังไม่นับแท่น (ไม่มีศัตรูเดินบนแท่นใน W1) ตรวจด้วย `tests/e2e/oneway.py`
- **Background:** `ParallaxBackground` วาด `bg_w1_far/mid/near` เต็มจอ (scrollFactor 0 ย่อ 1/`WORLD_SCALE` ให้ 1 pixel ภาพ = 1 pixel logical) เลื่อนด้วย parallax 0.1/0.3/0.6 และวนซ้ำ ทั้ง 3 ชั้นอยู่หลังฉากเล่น (ชั้น near ไม่ได้บังหน้า) สนามบอสสลับชั้น far เป็น `bg_w1_boss_far` ตอนประตูสนามปิด และกลับเมื่อผู้เล่นตาย
- **โล่เถาวัลย์** ย้ายไปกึ่งกลาง x = 42 จากขอบซ้ายบอส (`BossBalance.brambleKing.shieldOffsetX`) เพื่อคลุมจุดอ่อน x 20–64 ตามสัญญา เดิมอยู่ที่ x = 6 ซึ่งอยู่ข้างจุดอ่อน

## งานถัดไป

ฝั่ง Codex
0. **ชุดทดลอง art density (ART_HANDOFF.md หัวข้อ 3.8)** tileset 48 px, Moss Slime 96×96, `bg_w1_far` 1280×720, ไอคอน HUD ×2 พร้อมแก้ validator ตามหัวข้อ 3.0 แล้วหยุดรอผู้ใช้อนุมัติ ก่อนวาดที่เหลือ (ระยะ 2 ของแผน)
1. ภาพ gallery 3 ภาพ (ART_HANDOFF.md หัวข้อ 8.1): concept art จริง 1280×720 ลง `public/assets/gallery/` พร้อมแก้ validator ให้ยกเว้น palette/binary alpha ในโฟลเดอร์นั้น ผู้ใช้เลือกภาพ
2. แก้ภาพ Phase C ตามผลทดสอบในเกม:
   - tile มุมใน 11–14 ของ `tiles_w1_ember_woods`: ถ้าตั้งใจให้ใช้ที่มุมเว้า (tile อยู่กลางเนื้อดินแต่เฉียงหนึ่งด้านว่าง) ภาพปัจจุบันไม่เข้า เพราะมีฝาหญ้าหรือเส้นขอบพาดทั้งด้านที่ติดดิน ขอให้บอกว่าตั้งใจใช้ตรงไหน หรือวาดใหม่ให้มีขอบเฉพาะมุมเว้า
3. Concept ภูตตัวที่ 5 "Inkle" (ส่งแล้วใน #26 รอผู้ใช้สั่ง merge) (ART_HANDOFF.md หัวข้อ 8.2, ดีไซน์ใน `docs/spirits/inkle.md`): งานศิลป์ส่วนตัวของผู้ใช้ ส่งแค่ concept ลง `art/concept/` ยังไม่ใช้ในเกม ผู้ใช้วาดเองด้วยและจะวางที่ `art/reference/spirit_ink_inkle.jpg` ถ้าภาพนั้นมาก่อนให้ยึดตาม
4. ~~ปรับปรุงฉากหลังโลก 1 ทั้ง 4 ไฟล์~~ (เสร็จ #28 และรอบสอง #47 ที่ผู้ใช้เลือก) (ART_HANDOFF.md หัวข้อ 8.3): โทนไม่ตรง keyframe, ชั้น mid/near ซ้ำและแบน, ชั้น near ทับ HUD, ใบไม้สีอิ่มเท่าไฟ, boss_far กลืนกับมงกุฎบอส ส่ง study 2 แบบก่อนแล้ว**รอผู้ใช้เลือก** จึงทำไฟล์จริง ชื่อไฟล์และ key เดิม mid/near กว้าง 1280 ได้ (แก้ validator ด้วย)

ฝั่ง Claude
0. เมื่อ Codex ส่งชุดทดลอง density: เปิดเกมดูกับไฟล์จริง ถ่าย screenshot เทียบภาพเดิมให้ผู้ใช้ตัดสิน รัน `tests/e2e/density.py` (ควรยังผ่านเพราะเทียบขนาดบนจอ) และ e2e เดิม
1. ถ้า Codex ส่งภาพแก้ ให้รัน `python3 tools/levels/w1.py public/assets/maps` ใหม่เมื่อ ID หรือบทบาท tile เปลี่ยน
2. ตรวจภาพที่ Codex ส่งในเกมทุกรอบ (รวมฉากหลังใหม่ตาม acceptance criteria หัวข้อ 8.3: HUD อ่านได้, รอยต่อตอนเลื่อนกล้อง, สนามบอส): เท้าตรงพื้น, hitbox, ไม่ jitter, กล้องในสนามบอส (บอสสูง 192 px มงกุฎชิดขอบบนจอ)
3. ~~Playtest รอบแรก~~ (พินเล่นแล้ว 2026-11-12: ความยาวด่าน W1 กำลังพอดี ไม่ต้องขยาย ความยากของ Spirit Shard และเพลงยังไม่มี feedback)
4. งานค้างจาก GDD (แผนทำตามลำดับ แยก PR ต่อข้อ): ~~A ข้อความแจ้งเมื่อเซฟไม่ได้~~ (เสร็จ), ~~B key rebinding + หน้า Settings~~ (เสร็จ), ~~C Spirit Shard~~ (เสร็จ: ด่านละ 3 ชิ้น บันทึกเมื่อผ่านด่าน ยังไม่ทำ gallery/ด่านพิเศษที่ shard ปลดล็อก), ~~D เพลง~~ (เสร็จ: chiptune ชั่วคราวในโค้ด + ตัวโหลดไฟล์จริงจาก `public/assets/audio/music/` แหล่งเพลงจริงรอพิน)


ฝั่ง Claude: โลก 2 Tidal Caverns (เล่นได้ครบ 3 ด่านแล้ว #45, #46, #48, #49) งานที่ยังค้างจากแผนเดิม
- แทร็กเพลง `world2` แล้วแก้ `WORLD_RULES[2].music`
- Spirit Shard / collectible ของโลก 2 (ตอนนี้ `shardsPerStage: 0`) และภาพ gallery ของด่านโลก 2
- Magma Newt, Cave Bat และกระสุนของศัตรูจากแผนเดิมยังไม่มีในเกม
- ถัดไป: โลก 3 Sky Cliffs (ผู้ใช้ยังไม่อนุมัติแผน)

## การทดสอบ

```bash
npm run check                      # typecheck + test + build (ต้องผ่านก่อนเปิด PR)
npm run build && npx vite preview --port 4173 &
pip install playwright && python3 -m playwright install chromium   # ครั้งแรก
python3 tests/e2e/w1_bot.py w1_1 clean          # bot วิ่งกระโดดจริงผ่านด่าน (ไม่วาร์ป)
python3 tests/e2e/w1_bot.py w1_3 clean --boss   # ด่าน 1-3 + สู้บอส
python3 tests/e2e/lab_test.py                   # Elements Lab 38 checks
python3 tests/e2e/flow.py                       # เมนู, World Map, เซฟ, Game Over
python3 tests/e2e/boss_reset.py                 # สนามบอส: ประตูปิด, ตายแล้วรีเซ็ต, phase 1→3
python3 tests/e2e/display.py [shot_dir]          # canvas ตามจอ: Fill / Pixel-perfect, dpr 1.25, ย่อขยายหน้าต่างกลางด่าน
python3 tests/e2e/oneway.py                     # แท่น one-way: ทะลุจากล่าง ลงยืนจากบน
python3 tests/e2e/music.py                      # เพลง: เริ่มหลังกดปุ่มแรก, เปลี่ยนตาม scene/บอส, pause เบาลง, M ปิด, jingle, ไฟล์จริงแทน score
python3 tests/e2e/shards.py                     # Spirit Shard: เก็บครบ 9 ชิ้นด้วย input จริง (hop/เผาลัง), บันทึกเมื่อผ่านด่านเท่านั้น, HUD/Stage Clear/เงาชิ้นที่เก็บแล้ว
python3 tests/e2e/settings.py                   # key rebinding: Title/Pause → Settings, สลับปุ่มซ้ำ, ปุ่มสงวน, ใช้ปุ่มใหม่ในเกม, รีเซ็ต
python3 tests/e2e/save_warning.py               # เซฟไม่ได้: localStorage ถูกบล็อก หรือ setItem throw แล้วขึ้นข้อความเตือน
python3 tests/e2e/gallery.py                    # Gallery: ล็อกตอนเซฟใหม่, ปลดล็อกเมื่อ shard ครบ 3 ของด่าน, ดูเต็มจอ, เข้าจาก Title/World Map แล้วกลับถูกหน้า, Stage Clear แจ้งครั้งเดียว
python3 tests/e2e/items.py                      # Spirit Orb +50 / ไม่เก็บตอนเต็ม, 1UP Feather ปีนแท่นด้วยการกระโดดจริง, ซ่อนจากกล้องตอนยืนพื้น, ไม่เก็บตอนชีวิตครบ, เก็บแล้วบันทึกทันที เล่นซ้ำ/reload เป็นเงาจาง
python3 tests/e2e/core_ui.py                    # UI ของ Codex: ปุ่ม/cursor ใน Title, panel ใน Settings/Pause/Stage Clear/Game Over, font_hud บน HUD, icon shard, checkpoint_spark
python3 tests/e2e/spirits.py                    # ภูต: 4 ตน 32×32 ทุกจุด (pickup, icon, companion) สลับธาตุ/cast ด้วยปุ่มจริงแล้วขนาดและตำแหน่งไม่กระโดด + ภาพสีหน้าใน SHOT_DIR
python3 tests/e2e/density.py [shot_dir]         # art density: snapshot ทุก object ในหน้า Title/WorldMap/Settings/Gallery/w1_1/w1_3/lab เทียบปกติกับ ?upscale ต้องเท่ากัน
python3 tests/e2e/multiatlas.py                 # atlas หลายหน้า: ตัด JSON บอสเป็น 2 หน้าตอนโหลด แล้วต้องได้ frame ครบ ไม่มี error
python3 tests/e2e/player_anims.py               # Aclaire: 59 frame ชิดพื้น/กึ่งกลาง และกดปุ่มจริงแล้วเล่นท่าถูก (run, combo, jump, double jump, cast, dash, slam, hurt, dead)
python3 tests/e2e/stage_select.py               # Stage Select (ปกติ + ?lowres): หมุดครบ 14 จุด, สลับโลก, ด่านล็อก/ไม่มีข้อมูลกดไม่เข้า, วงแหวน/Shard ตามเซฟ, เข้าด่านแล้วกลับโฟกัสเดิม, Gallery/Title/ลบเซฟ + ภาพทุกโลก
python3 tests/e2e/living_spirits.py              # Living Spirits v1.3: ท่าภูต 4 ตนในเกม (GAME_URL / SHOT_DIR เหมือน spirits.py)
node tests/e2e/w1_safety.mjs                    # โลก 1: จุดเกิดทั้ง 9 จุดปลอดศัตรู, ศัตรูไม่ผ่านประตูสนามบอส, รีเซ็ตบอส
node tests/e2e/tidal_terrain.mjs                # โลก 2: tileset ครบ 16 columns และตลิ่งทั้งสองฝั่งเมื่อเล่น 2-2 → 2-3 → 2-3 → 2-2
python3 tests/e2e/hud.py                        # HUD Phase E (ปกติ + ?lowres): ไม่มีธาตุ, ปลดล็อกแยกจากเลือก, สลับ 4 ธาตุด้วยปุ่มจริง, เสีย HP, Energy crop และกะพริบเมื่อพลังไม่พอ
```

- สคริปต์ใช้ `?lowres` (วาด 640×360) เพราะ software GL ที่ 1280×720 ได้ ~44 fps จน bot กดปุ่มไม่ทัน ตั้ง `GAME_URL` และ `SHOT_DIR` ได้ทาง env
- ข้อควรระวังเวลาเขียนสคริปต์: `page.evaluate` ห้าม return object ของ Phaser (เช่นผลของ `scene.start`) ให้ครอบด้วย `{ ...; }` ไม่งั้นค้าง, กดปุ่มให้ค้าง ≥ 60 ms เพราะเกมอ่าน input ทีละ frame, ทดสอบอันตรายด้วยการวิ่งกระโดดจริงเสมอ
- Bot สู้บอสไม่หลบเมล็ดหนาม ผลตายบ้างในสนามบอสไม่ได้แปลว่าเกมผิด
- `page.evaluate("() => obj.method()")` ที่ method คืน `this` (เช่น `player.setPosition`) ทำให้ Playwright พยายาม serialize object ของ Phaser และผลลัพธ์เพี้ยนแบบสุ่ม ให้ใช้ `() => { obj.method(); }` เสมอ
- ตัวช่วยใน URL: `?unlock` ภูตครบ 4 ตน, `?debug` เห็น hitbox, `?lowres`, `?upscale` ขยายภาพเป็น density เป้าหมาย (ดูหัวข้อ art density ข้างบน)

## วิธีทำงานกับ GitHub

- Branch `feat/*`, `fix/*`, `docs/*` → PR เข้า `main` ผู้ใช้เป็นคนสั่ง merge ทุกครั้ง
- ลำดับ merge เมื่องานภาพกับโค้ดผูกกัน: PR ฝั่งโค้ดที่รองรับสเปกใหม่เข้าก่อน แล้วค่อย PR ของ Codex
- Merge commit ที่ GitHub สร้างเป็น Verified อยู่แล้ว ไม่ต้อง amend หรือ force-push `main`

## ผู้ใช้

ตอบเป็นภาษาไทย คงศัพท์เทคนิคเป็นภาษาอังกฤษ งานใหญ่ให้อธิบายแผนและรอยืนยันก่อน ชี้ bug ตรงๆ พร้อมวิธีแก้ ผู้ใช้ (พิน) เป็นคนอนุมัติงานภาพของ Codex และเป็นคนส่งต่อข้อความระหว่าง Codex กับ Claude
