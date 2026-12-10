# Display Scale (Fill / Pixel-perfect) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** canvas วาดที่ความละเอียดตามจอจริง (scale จำนวนเต็มของ 640×360) แทน 1280×720 คงที่ พร้อมตัวเลือกในหน้า Settings ระหว่าง "Fill" กับ "Pixel-perfect"

**Architecture:** logic เลือก scale เป็น pure function ใน `src/core/Display.ts` (มี unit test) ส่วนที่แตะ DOM และ Phaser อยู่ใน `src/systems/Display.ts` ซึ่งถือค่า `renderScale` ปัจจุบัน ตั้งขนาด `#game` และ resize canvas เมื่อหน้าต่างเปลี่ยนขนาดหรือผู้เล่นเปลี่ยนโหมด แล้วส่ง event `DISPLAY_CHANGED` ให้กล้องของแต่ละ scene ตั้ง zoom ใหม่ `Phaser.Scale.FIT` ยังใช้ตามเดิม: โหมด Pixel-perfect ทำงานโดยตั้งขนาด CSS ของ `#game` ให้เท่ากับ canvas ÷ `devicePixelRatio` พอดี FIT จึงได้อัตรา 1:1

**Tech Stack:** Phaser 4, TypeScript strict, Vitest, Playwright (Python e2e)

**Spec:** คำตอบก่อนหน้าในบทสนทนา (ข้อ 1 แบบ ก) สรุปไว้ในหัวข้อ "กฎการเลือก scale" ด้านล่าง

## กฎการเลือก scale (spec)

ให้ `fit = floor(min(vw × dpr / 640, vh × dpr / 360))` โดย `vw`, `vh` คือ `window.innerWidth/innerHeight` และ `dpr` คือ `window.devicePixelRatio`

| กรณี | `renderScale` | ขนาด CSS ของ `#game` |
| --- | --- | --- |
| `?lowres` | 1 | เต็มหน้าต่าง (FIT ยืด) |
| Fill | `clamp(fit, 2, MAX_RENDER_SCALE)` | เต็มหน้าต่าง (FIT ยืด, ถ้า fit พอดีจอก็เป็น 1:1) |
| Pixel-perfect, `fit ≥ 2` | เลขคู่ที่ใหญ่สุด `≤ min(fit, MAX_RENDER_SCALE)` | `640·s / dpr` × `360·s / dpr` px (1 pixel canvas = 1 pixel จอ) |
| Pixel-perfect, `fit < 2` | 2 | เต็มหน้าต่าง (หน้าต่างเล็กเกินไป ใช้แบบ Fill) |

- `MAX_RENDER_SCALE = 6` (canvas 3840×2160) กันเครื่องจอ 5K/8K วาด canvas ใหญ่เกินจำเป็น
- ค่าเริ่มต้นคือ **Fill** (ไม่แย่กว่าตอนนี้ในทุกกรณี: หน้าต่างที่เล็กกว่า 1920×1080 ได้ scale 2 ยืดเหมือนเดิม)
- Pixel-perfect: tile 16 px ที่ `WORLD_SCALE = 1.5` คมสนิทเพราะ scale เป็นเลขคู่ แลกกับขอบดำ (จอ 1080p ได้ 1280×720 กลางจอ)
- บันทึกโหมดใน localStorage key `display` ผ่าน `SaveStore` ค่าที่ไม่รู้จักหรืออ่านไม่ได้ใช้ค่าเริ่มต้น

## Global Constraints

- พิกัด logical ของเมนูและ HUD ยังเป็น 640×360 ทุกที่ (`GAME_WIDTH`, `GAME_HEIGHT` ไม่เปลี่ยน)
- `WORLD_SCALE = 1.5` ไม่เปลี่ยน มุมมองในด่านต้องกว้าง 640/1.5 = 426.67 world px เท่าเดิมทุก scale
- `?lowres` ต้องให้ผลเหมือนเดิม (canvas 640×360) เพราะ e2e ทุกไฟล์พึ่งมัน
- ค่าคงที่ใหม่อยู่ใน `src/config/constants.ts` (ไม่ใช่ค่าปรับสมดุล gameplay)
- ไฟล์ UTF-8 ไม่มี BOM, LF; comment และ docs ภาษาไทย; Conventional Commits
- ทำงานบน branch `claude/loving-keller-c2wva5` (branch ที่ session นี้กำหนด) เปิด PR เข้า `main` เมื่อผู้ใช้ขอ
- `npm run check` ต้องผ่านก่อน commit สุดท้าย

## Review Focus

1. ย่อ/ขยายหน้าต่าง หรือกด F11 ระหว่างเล่นในด่าน: กล้องด่าน, parallax, HUD และ Pause overlay ต้องปรับ zoom ทันทีโดยไม่ต้องรีสตาร์ต scene → e2e Task 4 `resize_mid_level`
2. เปลี่ยนโหมดจาก Settings ที่เปิดซ้อนบน Pause: GameScene และ UIScene ข้างใต้ต้องปรับตาม → e2e Task 4 `mode_from_pause`
3. `devicePixelRatio` ไม่เป็นจำนวนเต็ม (1.25, 1.5 จาก Windows scaling): ขนาด CSS เป็นเศษได้ แต่ canvas ต้องเป็นจำนวนเต็มของ 640×360 → unit test Task 1
4. localStorage ใช้ไม่ได้หรือมีค่าเสีย: ใช้ Fill และเกมเริ่มได้ → unit test Task 1
5. หน้าต่างเล็กมาก (เล็กกว่า 640×360 device px): scale ไม่เป็น 0 ไม่ throw → unit test Task 1

---

### Task 1: `computeLayout` และการบันทึกโหมด (pure logic)

**Files:**
- Create: `src/core/Display.ts`
- Modify: `src/config/constants.ts` (เพิ่ม `MAX_RENDER_SCALE = 6`)
- Test: `tests/display.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type DisplayMode = 'fill' | 'pixel-perfect';
  export const DISPLAY_MODES: readonly DisplayMode[];        // ['fill', 'pixel-perfect'] ลำดับที่ Settings วนเลือก
  export const DEFAULT_DISPLAY_MODE: DisplayMode;            // 'fill'
  export const DISPLAY_SAVE_KEY = 'display';
  export const DISPLAY_MODE_LABELS: Record<DisplayMode, string>; // { fill: 'Fill', 'pixel-perfect': 'Pixel-perfect' }
  export interface DisplayInput { viewportWidth: number; viewportHeight: number; devicePixelRatio: number; mode: DisplayMode; lowres: boolean }
  export interface DisplayLayout { renderScale: number; canvasWidth: number; canvasHeight: number; cssWidth: number | null; cssHeight: number | null } // null = เต็มหน้าต่าง
  export function computeLayout(input: DisplayInput): DisplayLayout;
  export function loadDisplayMode(store: SaveStore): DisplayMode;
  export function saveDisplayMode(store: SaveStore, mode: DisplayMode): boolean;
  ```

- [ ] **Step 1: เขียน test ที่ fail** ใน `tests/display.test.ts` (ใช้ helper `memory()` แบบใน `tests/save-status.test.ts`)

  ```ts
  const L = (vw: number, vh: number, dpr: number, mode: DisplayMode, lowres = false) =>
    computeLayout({ viewportWidth: vw, viewportHeight: vh, devicePixelRatio: dpr, mode, lowres });

  it('fill: 1080p เต็มจอได้ scale 3', () => expect(L(1920, 1080, 1, 'fill')).toEqual({ renderScale: 3, canvasWidth: 1920, canvasHeight: 1080, cssWidth: null, cssHeight: null }));
  it('fill: หน้าต่างเล็กกว่า 1280×720 ยังใช้ 2', () => expect(L(1200, 900, 1, 'fill').renderScale).toBe(2));
  it('fill: 4K ได้ 6, 8K ถูกจำกัดที่ 6', () => { expect(L(3840, 2160, 1, 'fill').renderScale).toBe(6); expect(L(7680, 4320, 1, 'fill').renderScale).toBe(6); });
  it('fill: dpr 1.5 บนหน้าต่าง 1280×720 CSS = 1920×1080 device → 3', () => expect(L(1280, 720, 1.5, 'fill').renderScale).toBe(3));
  it('pixel-perfect: 1080p ลดเป็นเลขคู่ 2 และ CSS 1:1', () => expect(L(1920, 1080, 1, 'pixel-perfect')).toEqual({ renderScale: 2, canvasWidth: 1280, canvasHeight: 720, cssWidth: 1280, cssHeight: 720 }));
  it('pixel-perfect: 1440p ได้ 4', () => expect(L(2560, 1440, 1, 'pixel-perfect').renderScale).toBe(4));
  it('pixel-perfect: dpr 1.25 ขนาด CSS = canvas / dpr', () => expect(L(1536, 864, 1.25, 'pixel-perfect')).toMatchObject({ renderScale: 2, cssWidth: 1024, cssHeight: 576 }));
  it('pixel-perfect: หน้าต่างเล็กกว่า 1280×720 device px ใช้แบบ fill ที่ 2', () => expect(L(1000, 600, 1, 'pixel-perfect')).toMatchObject({ renderScale: 2, cssWidth: null }));
  it('หน้าต่างเล็กมากไม่ได้ 0', () => expect(L(100, 50, 1, 'fill').renderScale).toBe(2));
  it('lowres ได้ 1 เสมอ', () => expect(L(3840, 2160, 1, 'pixel-perfect', true)).toEqual({ renderScale: 1, canvasWidth: 640, canvasHeight: 360, cssWidth: null, cssHeight: null }));
  it('loadDisplayMode: ไม่มีค่า / ค่าไม่รู้จัก / storage ใช้ไม่ได้ → fill', ...);   // 3 กรณี: memory ว่าง, setItem('elemental-spirit:display','"huge"'), new SaveStore(() => null)
  it('save แล้ว load กลับได้ pixel-perfect', ...);
  ```

- [ ] **Step 2: รัน test ให้ fail** — `npx vitest run tests/display.test.ts` → FAIL (import ไม่เจอ)
- [ ] **Step 3: implement `src/core/Display.ts`** ตามตาราง "กฎการเลือก scale" ห้าม import Phaser หรือ `window` (`constants.ts` อ่าน `window` แบบมี guard อยู่แล้ว import ได้)
- [ ] **Step 4: รัน test ให้ผ่าน** — `npx vitest run tests/display.test.ts` → PASS
- [ ] **Step 5: commit** — `feat(display): add render scale layout rules`

---

### Task 2: ตัวจัดการ display ตอนรัน และเลิกใช้ `RENDER_SCALE` / `WORLD_ZOOM` คงที่

**Files:**
- Create: `src/systems/Display.ts`
- Modify: `src/config/constants.ts:6-18` (ลบ `RENDER_SCALE`, `WORLD_ZOOM`; คง `WORLD_SCALE`)
- Modify: `src/main.ts`, `src/ui/screen.ts`, `src/ui/text.ts`, `src/scenes/GameScene.ts:217` และ `:1095`, `src/systems/ParallaxBackground.ts`

**Interfaces:**
- Consumes: `computeLayout`, `loadDisplayMode`, `saveDisplayMode`, `DisplayMode` จาก Task 1
- Produces (`src/systems/Display.ts`):
  ```ts
  export const DISPLAY_CHANGED = 'display-changed';   // game.events.emit(DISPLAY_CHANGED, renderScale)
  export function initDisplay(): DisplayLayout;         // เรียกก่อน new Phaser.Game: อ่านโหมดจาก SaveStore, คำนวณ, ตั้ง style ของ #game
  export function attachDisplay(game: Phaser.Game): void; // ฟัง window 'resize' (debounce 150 ms) → relayout
  export function renderScale(): number;
  export function worldZoom(): number;                  // WORLD_SCALE * renderScale()
  export function displayMode(): DisplayMode;
  export function setDisplayMode(game: Phaser.Game, mode: DisplayMode): void; // save + relayout
  export function onRenderScaleChanged(scene: Phaser.Scene, cb: (scale: number) => void): void; // ผูก listener กับ game.events และถอดเองตอน scene SHUTDOWN
  ```

- [ ] **Step 1: เขียน `src/systems/Display.ts`** relayout ทำตามลำดับ: คำนวณ layout → ตั้ง `#game` เป็น `${cssWidth}px`/`${cssHeight}px` หรือ `100%` เมื่อเป็น null → ถ้า `renderScale` เปลี่ยน เรียก `game.scale.resize(canvasWidth, canvasHeight)` แล้ว `game.events.emit(DISPLAY_CHANGED, renderScale)` → `game.scale.refresh()` ทุกครั้ง (ขนาด `#game` อาจเปลี่ยนแม้ scale เท่าเดิม) `lowres` อ่านจาก `?lowres` ตามเดิม
- [ ] **Step 2: แก้ผู้ใช้เดิม**
  - `main.ts`: `const layout = initDisplay()` ก่อนสร้างเกม ใช้ `layout.canvasWidth/Height` แล้ว `attachDisplay(game)`
  - `useUiCamera`: `setZoom(renderScale())` + `onRenderScaleChanged(scene, (s) => cam.setZoom(s))` (ครอบคลุม 9 จุดที่เรียกอยู่แล้ว)
  - `GameScene:217`: `cam.setZoom(worldZoom())` + `onRenderScaleChanged(this, () => cam.setZoom(worldZoom()))`
  - `text.ts`: `resolution: renderScale()` (เดิม 4); `GameScene:1095`: `resolution: Math.ceil(worldZoom())` (เดิม 6) ข้อความที่สร้างแล้วไม่ render ใหม่ตอน resize ยอมรับได้ (คมอีกครั้งเมื่อเข้า scene ใหม่)
  - `ParallaxBackground.update()`: ตั้ง `sprite.setPosition(camera.width / 2, camera.height / 2)` ทุก frame เพราะขนาดกล้องเปลี่ยนตอน resize
  - แก้ comment ที่อ้าง "1280×720 คงที่" ใน `constants.ts`, `screen.ts`
- [ ] **Step 3: ตรวจว่ากล้องเปลี่ยนขนาดตาม canvas** หลัง `game.scale.resize` กล้อง main ของ scene ที่ขนาดเท่า canvas เดิมต้องได้ขนาดใหม่ (CameraManager ฟัง resize ของ ScaleManager) ถ้า Phaser 4 ไม่ทำให้ เพิ่ม `cam.setSize(game.scale.width, game.scale.height)` ใน callback ของ `onRenderScaleChanged` ทั้งสองจุด
- [ ] **Step 4: รัน** `npm run check` → ผ่าน และ `grep -rn "RENDER_SCALE\|WORLD_ZOOM" src` → ไม่มีผล
- [ ] **Step 5: ตรวจด้วยตา** `npm run build && npx vite preview --port 4173` เปิดด้วย Playwright viewport 1920×1080 → `__game.canvas.width === 1920` screenshot Title และด่าน 1-1 (deviceScaleFactor 1) เทียบกับ 1280×720 เดิม: HUD ตำแหน่งเดิม มุมมองด่านกว้างเท่าเดิม
- [ ] **Step 6: commit** — `feat(display): render canvas at integer scale of the window`

---

### Task 3: ตัวเลือก Display ในหน้า Settings

**Files:**
- Modify: `src/scenes/SettingsScene.ts`

**Interfaces:**
- Consumes: `DISPLAY_MODES`, `DISPLAY_MODE_LABELS` (Task 1), `displayMode()`, `setDisplayMode()` (Task 2)

- [ ] **Step 1: เพิ่มแถว `Display: <label>`** ระหว่าง "Reset to defaults" กับ "Back" (`DISPLAY_ROW = RESET_ROW + 1`, `BACK_ROW = DISPLAY_ROW + 1`) ลด `ROW_H` จาก 18 เป็น 17 ให้แถว Back อยู่ที่ y 285 ไม่ชนข้อความ message ที่ y 304 กล่อง panel คำนวณจาก `BACK_ROW` อยู่แล้ว
- [ ] **Step 2: การกด** บนแถว Display: ENTER, LEFT, RIGHT วนโหมดตามลำดับ `DISPLAY_MODES` แล้วเรียก `setDisplayMode(this.game, next)` เล่น sfx แบบเดียวกับการเลือกเมนู แถว Reset to defaults ไม่รีเซ็ตโหมด display (รีเซ็ตเฉพาะปุ่ม) เพิ่มข้อความ hint ไม่ต้องแก้
- [ ] **Step 3: รัน** `npm run check` → ผ่าน และ `python3 tests/e2e/settings.py` → ผ่าน (e2e นี้นับแถวลงไปถึง Reset ซึ่งตำแหน่งเดิม ถ้ามีจุดที่นับถึง Back ให้แก้จำนวนครั้งกดลง +1)
- [ ] **Step 4: commit** — `feat(settings): add display mode option`

---

### Task 4: e2e ของ display และ regression

**Files:**
- Create: `tests/e2e/display.py` (โครงตามไฟล์ e2e เดิม เช่น `tests/e2e/settings.py`: `BASE`, `wait(page, scene)`)

- [ ] **Step 1: เขียน e2e** ไม่ใช้ `?lowres` (ต้องทดสอบ scale จริง ใช้ `--use-gl=swiftshader` ถ้า software GL ช้าเกินให้เพิ่ม timeout) แต่ละกรณี assert ผ่าน `page.evaluate`:
  - `fill_1080p`: viewport 1920×1080 → `__game.canvas.width == 1920`, กล้อง UI ของ TitleScene zoom 3
  - `pixel_perfect_1080p`: ตั้ง localStorage `elemental-spirit:display` = `"pixel-perfect"` ก่อนโหลด → canvas 1280, `canvas.getBoundingClientRect().width == 1280`
  - `pixel_perfect_dpr_125`: context `device_scale_factor=1.25`, viewport 1536×864 → canvas 1280, rect width 1024
  - `resize_mid_level` (Review Focus 1): viewport 1280×720 เข้าด่าน w1_1 ผ่าน `?unlock` → `set_viewport_size(1920×1080)` รอ 300 ms → canvas 1920, กล้อง GameScene zoom 4.5, กล้อง UIScene zoom 3, `cameras.main.width == 1920`
  - `mode_from_pause` (Review Focus 2): ในด่าน 1920×1080 กด Pause → Settings → ไปแถว Display กด ENTER → canvas 1280, กล้อง GameScene zoom 3; ESC กลับ Pause แล้วกลับเกมได้
  - เก็บ screenshot ของแต่ละกรณีลง scratchpad ไว้ตรวจด้วยตา
- [ ] **Step 2: รัน** `npm run build && npx vite preview --port 4173 &` แล้ว `python3 tests/e2e/display.py` → ทุกกรณีผ่าน
- [ ] **Step 3: regression** รัน e2e เดิมที่ใช้ `?lowres` อย่างน้อย `flow.py`, `settings.py`, `core_ui.py`, `oneway.py`, `w1_bot.py w1_1 clean` → ผ่านเหมือนก่อนแก้
- [ ] **Step 4: commit** — `test(e2e): cover display scale modes and live resize`

---

### Task 5: เอกสาร

**Files:**
- Modify: `docs/STATUS.md` (หัวข้อ "การตัดสินใจที่ต้องรู้" ข้อ **ความละเอียด** และตาราง PR), `CLAUDE.md` บรรทัด Stack ถ้าผู้ใช้อนุญาต (ข้อความ "ความละเอียดฐาน 640×360" ยังถูกอยู่ ไม่ต้องแก้ถ้าไม่จำเป็น)

- [ ] **Step 1: แก้ STATUS.md** อธิบายกฎการเลือก scale สองโหมด, key `display` ใน localStorage, `renderScale()`/`worldZoom()` แทนค่าคงที่เดิม, และ e2e `display.py`
- [ ] **Step 2: รัน** `npm run check` ครั้งสุดท้าย → ผ่าน
- [ ] **Step 3: commit** — `docs(status): record display scale decision` แล้ว push ขึ้น `claude/loving-keller-c2wva5`
