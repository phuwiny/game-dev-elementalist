"""Art density: ไฟล์ความละเอียดใหม่ต้องแสดงผลเหมือนไฟล์เดิมทุกจุด (needs `npm run build` + preview on :4173).

usage: python3 density.py [shot_dir]
เปิดเกมสองรอบ: ปกติ กับ `?upscale` (ขยายไฟล์จริงทุกไฟล์เป็น density เป้าหมายแบบ nearest ตอนโหลด)
แล้วเทียบทุก object ที่วาดในแต่ละหน้า: ขนาดบนจอ และ hitbox (ขนาดและตำแหน่งเทียบกับตัว object) ต้องเท่ากัน
ถ้าโค้ดส่วนไหนยังผูกกับขนาดไฟล์ ภาพจะใหญ่ขึ้น 3 เท่า (UI 2 เท่า) และ test นี้จะบอกว่า object ไหน
"""
import os
import sys
from playwright.sync_api import sync_playwright

BASE = os.environ.get('GAME_URL', 'http://localhost:4173/')
SHOT_DIR = sys.argv[1] if len(sys.argv) > 1 else None
EPS = 0.02
failures = []

# ทุก object ที่มี texture ใน scene: ชนิด, texture (ตัด __fill), ตำแหน่ง, ขนาดบนจอ, hitbox
SNAPSHOT_JS = """(key) => {
  const s = window.__game.scene.getScene(key);
  const out = [];
  const walk = (list) => { for (const o of list) {
    if (o.list) walk(o.list);
    if (!o.texture || o.texture.key === '__DEFAULT' || o.texture.key === '__MISSING') continue;
    if (o.visible === false) continue;
    // dynamic body เทียบกับตัว object (ตำแหน่งในโลกของสิ่งที่ขยับขึ้นกับจังหวะเวลา) static body ไม่ขยับตาม tween จึงเทียบตำแหน่งจริง
    const isStatic = o.body && o.body.physicsType === 1; // Phaser.Physics.Arcade.STATIC_BODY
    const b = !o.body ? null : isStatic ? [o.body.x, o.body.y, o.body.width, o.body.height] : [o.body.x - o.x, o.body.y - o.y, o.body.width, o.body.height];
    out.push({ type: o.type, tex: o.type === 'Text' ? 'text' : o.texture.key.replace(/__fill$/, ''),
      w: o.displayWidth, h: o.displayHeight, body: b,
      tile: o.type === 'TilemapLayer' ? [o.layer.tileWidth * o.scaleX, o.layer.width * o.scaleX]
        // TileSprite: ภาพวนกี่รอบในกรอบ และเลื่อนไปกี่ส่วนของภาพ (ขนาดกรอบไม่ขึ้นกับไฟล์ จึงต้องวัดแบบนี้)
        : o.type === 'TileSprite' ? [o.width / (o.tileScaleX * o.frame.width), o.tilePositionX / o.frame.width] : null });
  } };
  walk(s.children.list);
  return out;
}"""

PAGES = [
    ('Title', None),
    ('WorldMap', "() => window.__game.scene.getScene('TitleScene').scene.start('WorldMapScene')"),
    ('Settings', "() => window.__game.scene.getScene('TitleScene').scene.start('SettingsScene')"),
    ('Gallery', "() => window.__game.scene.getScene('TitleScene').scene.start('GalleryScene', { from: 'TitleScene' })"),
    ('w1_1', "() => window.__game.scene.getScene('TitleScene').scene.start('GameScene', { level: 'w1_1' })"),
    ('w1_3', "() => window.__game.scene.getScene('TitleScene').scene.start('GameScene', { level: 'w1_3' })"),
    ('lab', "() => window.__game.scene.getScene('TitleScene').scene.start('GameScene', { level: 'lab' })"),
]
SCENES = {'Title': ['TitleScene'], 'WorldMap': ['WorldMapScene'], 'Settings': ['SettingsScene'], 'Gallery': ['GalleryScene']}


def check(ok, what):
    print(('PASS ' if ok else 'FAIL ') + what)
    if not ok:
        failures.append(what)


def same(a, b):
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return abs(a - b) < EPS
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(same(a[k], b[k]) for k in a)
    if isinstance(a, list) and isinstance(b, list):
        return len(a) == len(b) and all(same(x, y) for x, y in zip(a, b))
    return a == b


def capture(br, query, name, start):
    page = br.new_page(viewport={'width': 1280, 'height': 720})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(BASE + '?unlock' + query)
    page.wait_for_function("() => window.__game && window.__game.scene.isActive('TitleScene')", timeout=60000)
    page.wait_for_timeout(400)
    if start:
        page.evaluate(start)
    scenes = SCENES.get(name, ['GameScene', 'UIScene'])
    page.wait_for_function(f"() => window.__game.scene.isActive('{scenes[-1]}')", timeout=60000)
    page.wait_for_timeout(800)
    # หยุดเวลาให้ animation/tween/physics ไม่ทำให้สองรอบต่างกัน
    page.evaluate("() => { for (const s of window.__game.scene.getScenes(true)) { s.anims.pauseAll(); s.tweens.pauseAll(); if (s.physics) s.physics.pause(); } }")
    page.wait_for_timeout(100)
    snap = {k: page.evaluate(SNAPSHOT_JS, k) for k in scenes}
    if SHOT_DIR:
        page.screenshot(path=os.path.join(SHOT_DIR, f"density_{name}{'_up' if query else ''}.png"))
    page.close()
    return snap, errors


with sync_playwright() as pw:
    br = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
    for name, start in PAGES:
        base, e1 = capture(br, '', name, start)
        up, e2 = capture(br, '&upscale', name, start)
        for scene in base:
            a, b = base[scene], up[scene]
            if len(a) != len(b):
                check(False, f'{name}/{scene}: object count {len(a)} vs {len(b)}')
                continue
            bad = [(x, y) for x, y in zip(a, b) if not same(x, y)]
            detail = '' if not bad else f' first: {bad[0][0]} vs {bad[0][1]}'
            check(not bad, f'{name}/{scene}: {len(a)} objects identical with ?upscale ({len(bad)} differ){detail}')
        check(not e1 and not e2, f'{name}: no page errors {e1 + e2}')
    br.close()

print('\nALL PASS' if not failures else f'\n{len(failures)} FAILED')
sys.exit(1 if failures else 0)
