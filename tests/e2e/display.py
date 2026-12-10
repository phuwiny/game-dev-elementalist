"""Display scale: canvas เป็น scale เลขคู่ของ 640×360 ตามจอ (needs `npm run build` + preview on :4173).

usage: python3 display.py [shot_dir]
ไม่ใช้ ?lowres เพราะต้องทดสอบ scale จริง (software GL จึงช้ากว่า e2e อื่น)
 - fill 1080p: canvas 2560×1440 (scale คู่ 4) ย่อเต็มจอ 1920×1080 แบบ smooth, กล้อง UI zoom 4
 - pixel-perfect 1080p: canvas 1280×720 แสดง 1:1 กลางจอ
 - pixel-perfect dpr 1.25 (Windows scaling 125%): canvas 1280 แสดง 1024 CSS px
 - ขยายหน้าต่างระหว่างเล่นในด่าน: canvas, กล้องด่าน, กล้อง HUD ปรับตาม มุมมองด่านกว้างเท่าเดิม
 - เปลี่ยนโหมดจาก Settings ที่เปิดจาก Pause: ด่านข้างใต้ปรับ zoom แล้วเล่นต่อได้
"""
import os
import sys
from playwright.sync_api import sync_playwright

BASE = os.environ.get('GAME_URL', 'http://localhost:4173/')
SHOT_DIR = sys.argv[1] if len(sys.argv) > 1 else None
SAVE_KEY = 'elemental-spirit:display'
VIEW_W = 640 / 1.5  # ความกว้างมุมมองในด่าน (world px) ต้องเท่ากันทุก scale
failures = []

STATE_JS = """() => {
  const g = window.__game;
  const cam = (k) => g.scene.isActive(k) || g.scene.isPaused(k) ? g.scene.getScene(k).cameras.main : null;
  const r = g.canvas.getBoundingClientRect();
  const game = cam('GameScene'), ui = cam('UIScene') || cam('TitleScene');
  return { w: g.canvas.width, h: g.canvas.height, cssW: r.width, cssH: r.height, left: r.left, top: r.top,
    gameZoom: game && game.zoom, gameCamW: game && game.width, viewW: game && game.worldView.width,
    uiZoom: ui && ui.zoom, uiCamW: ui && ui.width, rendering: getComputedStyle(g.canvas).imageRendering };
}"""


def check(ok, what):
    print(('PASS ' if ok else 'FAIL ') + what)
    if not ok:
        failures.append(what)


def near(a, b, eps=0.01):
    return a is not None and abs(a - b) < eps


with sync_playwright() as pw:
    br = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
    errors = []

    def open_page(w, h, dpr=1, mode=None):
        ctx = br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dpr)
        if mode:
            ctx.add_init_script(f"localStorage.setItem('{SAVE_KEY}', JSON.stringify('{mode}'))")
        page = ctx.new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(BASE + '?unlock')
        page.wait_for_function("() => window.__game && window.__game.scene.isActive('TitleScene')", timeout=60000)
        page.wait_for_timeout(500)
        return ctx, page

    def state(page):
        return page.evaluate(STATE_JS)

    def shot(page, name):
        if SHOT_DIR:
            page.screenshot(path=os.path.join(SHOT_DIR, f'display_{name}.png'))

    def start_level(page):
        page.evaluate("() => window.__game.scene.getScene('TitleScene').scene.start('GameScene', { level: 'w1_1' })")
        page.wait_for_function("() => window.__game.scene.isActive('UIScene')", timeout=60000)
        page.wait_for_timeout(1000)

    def tap(page, key):
        page.keyboard.down(key); page.wait_for_timeout(80); page.keyboard.up(key); page.wait_for_timeout(60)

    # ---- fill 1080p ----
    ctx, page = open_page(1920, 1080)
    s = state(page)
    check((s['w'], s['h']) == (2560, 1440), f"fill 1080p: canvas 2560×1440 ({s['w']}×{s['h']})")
    check(near(s['cssW'], 1920) and near(s['cssH'], 1080), f"fill 1080p: scaled down to fill 1920×1080 ({s['cssW']}×{s['cssH']})")
    check(s['rendering'] == 'auto', f"fill 1080p: smooth scaling, not nearest ({s['rendering']})")
    check(near(s['uiZoom'], 4), f"fill 1080p: Title camera zoom 4 ({s['uiZoom']})")
    shot(page, 'fill_1080p')
    ctx.close()

    # ---- pixel-perfect 1080p ----
    ctx, page = open_page(1920, 1080, mode='pixel-perfect')
    s = state(page)
    check((s['w'], s['h']) == (1280, 720), f"pixel-perfect 1080p: canvas 1280×720 ({s['w']}×{s['h']})")
    check(near(s['cssW'], 1280) and near(s['cssH'], 720), f"pixel-perfect 1080p: shown 1:1 ({s['cssW']}×{s['cssH']})")
    check(near(s['left'], 320) and near(s['top'], 180), f"pixel-perfect 1080p: centered at (320, 180) ({s['left']}, {s['top']})")
    check(s['rendering'] == 'pixelated', f"pixel-perfect 1080p: nearest ({s['rendering']})")
    shot(page, 'pixel_perfect_1080p')
    ctx.close()

    # ---- pixel-perfect dpr 1.25 ----
    ctx, page = open_page(1536, 864, dpr=1.25, mode='pixel-perfect')
    s = state(page)
    check(s['w'] == 1280, f"pixel-perfect dpr 1.25: canvas 1280 ({s['w']})")
    check(near(s['cssW'], 1024) and near(s['cssH'], 576), f"pixel-perfect dpr 1.25: shown 1024×576 CSS px ({s['cssW']}×{s['cssH']})")
    # ขอบซ้าย/บนต้องตรง pixel จริงของจอ ไม่งั้นภาพเบลอ
    check(near((s['left'] * 1.25) % 1, 0) and near((s['top'] * 1.25) % 1, 0), f"pixel-perfect dpr 1.25: offset on whole device px ({s['left']}, {s['top']})")
    ctx.close()

    # ---- dpr changes, window size stays (ลากหน้าต่างจากจอ Retina ไปจอธรรมดาบน macOS) ----
    ctx, page = open_page(1280, 720, dpr=2, mode='pixel-perfect')
    s = state(page)
    check(s['w'] == 2560 and near(s['cssW'], 1280), f"dpr 2: canvas 2560 shown at 1280 CSS px ({s['w']}, {s['cssW']})")
    cdp = ctx.new_cdp_session(page)
    cdp.send('Emulation.setDeviceMetricsOverride', {'width': 1280, 'height': 720, 'deviceScaleFactor': 1, 'mobile': False})
    page.wait_for_timeout(1000)
    s = state(page)
    check(page.evaluate('() => window.devicePixelRatio') == 1 and s['w'] == 1280 and near(s['cssW'], 1280),
          f"dpr 2 → 1, same window: canvas 1280 shown 1:1 ({s['w']}, {s['cssW']})")
    ctx.close()

    # ---- resize mid-level ----
    ctx, page = open_page(1280, 720)
    start_level(page)
    s = state(page)
    check(s['w'] == 1280 and near(s['gameZoom'], 3), f"level at 1280×720: canvas 1280, zoom 3 ({s['w']}, {s['gameZoom']})")
    page.set_viewport_size({'width': 1920, 'height': 1080})
    page.wait_for_timeout(600)
    s = state(page)
    check(s['w'] == 2560, f"resize mid-level: canvas 2560 ({s['w']})")
    check(near(s['gameZoom'], 6) and s['gameCamW'] == 2560, f"resize mid-level: level camera zoom 6, width 2560 ({s['gameZoom']}, {s['gameCamW']})")
    check(near(s['uiZoom'], 4) and s['uiCamW'] == 2560, f"resize mid-level: HUD camera zoom 4, width 2560 ({s['uiZoom']}, {s['uiCamW']})")
    check(near(s['viewW'], VIEW_W), f"resize mid-level: level view still {VIEW_W:.2f} world px ({s['viewW']})")
    shot(page, 'resize_mid_level')

    # ---- mode from Pause → Settings ----
    tap(page, 'Escape')
    check(page.evaluate("() => window.__game.scene.isPaused('GameScene')"), 'ESC pauses')
    tap(page, 's')
    page.wait_for_function("() => window.__game.scene.isActive('SettingsScene')")
    page.wait_for_timeout(200)
    for _ in range(12):  # 11 action rows + Reset to defaults → Display
        tap(page, 'ArrowDown')
    tap(page, 'Enter')
    page.wait_for_timeout(500)
    s = state(page)
    check(s['w'] == 1280 and near(s['cssW'], 1280), f"mode from Pause: canvas 1280 shown 1:1 ({s['w']}, {s['cssW']})")
    check(near(s['gameZoom'], 3), f"mode from Pause: paused level camera zoom 3 ({s['gameZoom']})")
    # เกมหยุดอยู่ update() ไม่ทำงาน แต่ฉากหลังยังวาดใต้ Pause ต้องย้ายกลางกล้องใหม่ทันที
    bg = page.evaluate("""() => { const g = window.__game.scene.getScene('GameScene'); const cam = g.cameras.main;
      return g.background.layers.map(l => [l.sprite.x - cam.width / 2, l.sprite.y - cam.height / 2]); }""")
    check(len(bg) > 0 and all(near(dx, 0) and near(dy, 0) for dx, dy in bg), f"mode from Pause: parallax centered on resized camera while paused ({bg})")
    check(page.evaluate(f"() => localStorage.getItem('{SAVE_KEY}')") == '"pixel-perfect"', 'mode from Pause: saved')
    shot(page, 'mode_from_pause')
    tap(page, 'Escape')  # close Settings
    page.wait_for_timeout(300)
    tap(page, 'Escape')  # resume
    page.wait_for_timeout(300)
    check(not page.evaluate("() => window.__game.scene.isPaused('GameScene')"), 'mode from Pause: game resumes')
    ctx.close()

    check(not errors, f'no page errors {errors}')
    br.close()

print('\nALL PASS' if not failures else f'\n{len(failures)} FAILED')
sys.exit(1 if failures else 0)
