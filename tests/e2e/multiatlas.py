"""Atlas หลายหน้า (multipack) ใช้ path JSON เดิมได้ (needs `npm run build` + preview on :4173)

usage: python3 multiatlas.py
ตัด JSON ของบอสเป็น 2 หน้าตอนโหลด (หน้าละครึ่งหนึ่งของ frame, ภาพของทั้งสองหน้าใช้ไฟล์ PNG จริง)
แล้วตรวจว่าเกมโหลดด้วย multiatlas ได้ frame ครบ, density ถูก และฉากบอสเปิดได้โดยไม่มี error
"""
import json
import os
import sys
from playwright.sync_api import sync_playwright

BASE = os.environ.get('GAME_URL', 'http://localhost:4173/')
DIR = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'assets', 'sprites', 'bosses')
KEY = 'boss_bramble_king'

failures = []


def check(ok, msg):
    print(('PASS ' if ok else 'FAIL ') + msg)
    if not ok:
        failures.append(msg)


data = json.load(open(os.path.join(DIR, KEY + '.json'), encoding='utf-8'))
png = open(os.path.join(DIR, KEY + '.png'), 'rb').read()
items = list(data['frames'].items())
half = len(items) // 2
pages = [
    # ชื่อภาพต้องต่างกัน เพราะ Phaser ตั้ง key ของแต่ละหน้าจากชื่อไฟล์
    {'image': f'{KEY}-{i}.png', 'format': 'RGBA8888', 'size': data['meta']['size'], 'scale': 1,
     'frames': [dict(v, filename=k) for k, v in part]}
    for i, part in enumerate((items[:half], items[half:]))
]
multi = json.dumps({'textures': pages, 'meta': {'app': 'multiatlas.py'}})

with sync_playwright() as pw:
    br = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
    page = br.new_page(viewport={'width': 640, 'height': 360})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route(f'**/{KEY}-*.png', lambda r: r.fulfill(status=200, content_type='image/png', body=png))
    page.route(f'**/{KEY}.json', lambda r: r.fulfill(status=200, content_type='application/json', body=multi))
    page.goto(BASE + '?lowres&unlock')
    page.wait_for_function("() => window.__game && window.__game.scene.isActive('TitleScene')", timeout=60000)
    info = page.evaluate(f"""() => {{
      const g = window.__game, t = g.textures.get('{KEY}'), names = t.getFrameNames();
      return {{ multi: [...(g.registry.get('multi-atlas') || [])], sources: t.source.length, frames: names.length,
        pages: [...new Set(names.map((n) => t.get(n).sourceIndex))].sort(), w: t.get(names[0]).realWidth }};
    }}""")
    check(any(u.endswith(KEY + '.json') for u in info['multi']), f'boss json detected as multipack ({info["multi"]})')
    check(info['sources'] == 2 and info['pages'] == [0, 1], f'texture has 2 pages ({info["sources"]}, {info["pages"]})')
    check(info['frames'] == len(items), f'all frames loaded ({info["frames"]}/{len(items)})')
    check(info['w'] == items[0][1]['sourceSize']['w'], f'frames keep their file size ({info["w"]})')

    page.evaluate("() => window.__game.scene.getScene('TitleScene').scene.start('GameScene', { level: 'w1_3' })")
    page.wait_for_function("() => window.__game.scene.isActive('UIScene')", timeout=60000)
    page.wait_for_timeout(500)
    check(not errors, f'no page errors ({errors[:3]})')
    br.close()

if failures:
    print(f'{len(failures)} FAILED')
    sys.exit(1)
print('ALL PASS')
