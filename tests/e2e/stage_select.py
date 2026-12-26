"""Stage Select (Phase E): 5 โลก 14 ด่าน, หมุด stage_aclaire_pin, วงแหวน locked/open/cleared, Spirit Shard ตาม slot,
เข้าเล่นเฉพาะด่านที่เปิด, ด่านล็อกกดไม่เข้า, กลับจากการเล่นโฟกัสด่านเดิม, Gallery / Title / ลบเซฟ
รันทั้งโหมดปกติและ ?lowres ภาพหน้าจอลง SHOT_DIR"""
import os
import sys

from playwright.sync_api import sync_playwright

BASE = os.environ.get('GAME_URL', 'http://localhost:4173/')
SHOT_DIR = os.environ.get('SHOT_DIR', 'tests/e2e/shots')
os.makedirs(SHOT_DIR, exist_ok=True)

WM = "window.__game.scene.getScene('WorldMapScene')"
CODES = ['1-1', '1-2', '1-3', '2-1', '2-2', '2-3', '3-1', '3-2', '3-3', '4-1', '4-2', '4-3', '5-1', '5-2']
NODE_X = {3: [110, 320, 530], 2: [198, 442]}
PATH_Y = 178
failures = []


def check(ok, msg):
    print(('PASS ' if ok else 'FAIL ') + msg)
    if not ok:
        failures.append(msg)


def run(mode):
    tag = mode.strip('?') or 'normal'
    with sync_playwright() as pw:
        br = pw.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
        page = br.new_page(viewport={'width': 1280, 'height': 720})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))

        def active(key):
            return page.evaluate(f"() => window.__game.scene.isActive('{key}')")

        def wait(key, ms=8000):
            page.wait_for_function(f"() => window.__game.scene.isActive('{key}')", timeout=ms)
            page.wait_for_timeout(300)

        def tap(key, ms=150):
            page.keyboard.down(key)
            page.wait_for_timeout(70)
            page.keyboard.up(key)
            page.wait_for_timeout(ms)

        def state():
            return page.evaluate(f"""() => {{
              const s = {WM}; const st = s.selectedStage; const p = s.pin;
              const bg = s.children.list.find(o => o.type === 'Image' && o.texture.key.startsWith('stage_select_world_'));
              const nodes = s.children.list.filter(o => o.frame && o.frame.name.startsWith('world_map_node_')).map(o => [o.x, o.y, o.frame.name, o.displayWidth]);
              const shards = s.children.list.filter(o => o.frame && o.frame.name.startsWith('stage_shard_')).sort((a, b) => a.x - b.x).map(o => o.frame.name.replace('stage_shard_', ''));
              const ring = s.children.list.find(o => o.frame && o.frame.name === 'stage_focus_ring');
              const texts = s.children.list.filter(o => o.type === 'Text' || o.type === 'BitmapText').map(o => o.text);
              return {{ world: s.selection.world, stage: s.selection.stage, code: st.code,
                pin: [p.x, p.y, p.originX, p.originY, p.frame.name, p.width, p.height, p.visible],
                ring: [ring.x, ring.y, ring.width, ring.height], bg: bg ? bg.texture.key : null, nodes, shards, texts }};
            }}""")

        page.goto(BASE + mode)
        wait('TitleScene')
        page.evaluate("() => localStorage.clear()")
        page.reload()
        wait('TitleScene')
        tap('Enter', 400)
        wait('WorldMapScene')

        # ---- 1. เดินหมุดครบ 14 จุดด้วยปุ่มจริง ----
        seen = []
        for i in range(len(CODES)):
            s = state()
            n = 2 if s['world'] == 4 else 3
            x = NODE_X[n][s['stage']]
            ok = (s['code'] == CODES[i] and s['pin'][:4] == [x, PATH_Y - 12, 0.5, 1] and s['pin'][4:7] == ['stage_aclaire_pin', 33, 42]
                  and s['ring'][:2] == [x, PATH_Y] and s['ring'][2:] == [40, 28] and s['bg'] == f"stage_select_world_{s['world'] + 1}")
            check(ok, f"[{tag}] pin on {s['code']} at ({s['pin'][0]}, {s['pin'][1]}) ring {s['ring']} bg {s['bg']}")
            seen.append(s['code'])
            if s['stage'] == 0:
                page.screenshot(path=f"{SHOT_DIR}/stage_select_w{s['world'] + 1}_{tag}.png")
            tap('ArrowRight')
        check(seen == CODES, f'[{tag}] visited all 14 stages in order {seen}')
        check(state()['code'] == '5-2', f'[{tag}] RIGHT stops at the last stage')
        s = state()
        check(len(s['nodes']) == 2 and [n[0] for n in s['nodes']] == [198, 442] and all(n[3] == 32 for n in s['nodes']), f"[{tag}] world 5 has two nodes at 198/442 scale 2 {s['nodes']}")
        check('0/6 SHARDS' in s['texts'], f'[{tag}] world 5 total is /6')

        # ---- 2. สลับโลกด้วย UP/DOWN และปุ่มเลข ----
        tap('ArrowUp')
        check(state()['code'] == '4-2', f"[{tag}] UP moves to world 4 keeping the stage index ({state()['code']})")
        tap('1')
        check(state()['code'] == '1-2', f"[{tag}] key 1 jumps to world 1 ({state()['code']})")
        tap('ArrowDown')
        check(state()['code'] == '2-2', f"[{tag}] DOWN moves to world 2 ({state()['code']})")

        # ---- 3. ด่านล็อกและด่านที่ยังไม่มีข้อมูล กดยืนยันแล้วไม่เข้า ----
        tap('Enter', 400)
        s = state()
        check(active('WorldMapScene') and not active('GameScene'), f'[{tag}] ENTER on locked 2-2 stays on the map')
        check(any('Locked' in t for t in s['texts']), f'[{tag}] 2-2 locked')
        tap('ArrowRight')
        tap('Enter', 400)
        s = state()
        check(s['code'] == '2-3' and active('WorldMapScene') and any('BOSS Magma Serpent' in t and 'Locked' in t for t in s['texts']), f'[{tag}] 2-3 requires Frozen Passage')
        tap('ArrowLeft')
        tap('1')
        tap('ArrowRight')
        tap('Enter', 400)
        s = state()
        check(s['code'] == '1-3' and active('WorldMapScene') and not active('GameScene'), f'[{tag}] ENTER on locked 1-3 stays on the map')
        check(any('Locked' in t for t in s['texts']) and any('BOSS Bramble King' in t for t in s['texts']), f'[{tag}] 1-3 shows boss + Locked')
        check(s['pin'][0] == 530 and s['pin'][7], f'[{tag}] pin also points at the locked stage')

        # ---- 4. วงแหวนและ Shard ตามเซฟ ----
        page.evaluate("() => { const p = window.__game.registry.get('progress'); p.markCleared('w1_1'); p.addShards('w1_1', [0, 2]); p.addShards('w1_2', [1]); }")
        page.evaluate(f"() => {{ {WM}.scene.restart(); }}")
        wait('WorldMapScene')
        s = state()
        check([n[2] for n in s['nodes']] == ['world_map_node_cleared', 'world_map_node_open', 'world_map_node_locked'], f"[{tag}] ring states {[n[2] for n in s['nodes']]}")
        check(s['shards'] == ['collected', 'empty', 'collected', 'empty', 'collected', 'empty', 'empty', 'empty', 'empty'], f"[{tag}] shard slots follow the save {s['shards']}")
        check('3/9 SHARDS' in s['texts'], f'[{tag}] world 1 total 3/9')
        check(s['code'] == '1-2', f"[{tag}] default focus is the latest open stage ({s['code']})")
        page.screenshot(path=f'{SHOT_DIR}/stage_select_progress_{tag}.png')

        # ---- 5. เข้าด่านที่เปิด แล้วกลับมาโฟกัสด่านเดิม ----
        tap('Enter', 400)
        wait('GameScene')
        check(page.evaluate("() => window.__game.scene.getScene('GameScene').def.key") == 'w1_2', f'[{tag}] ENTER on 1-2 starts w1_2')
        page.wait_for_function("() => window.__game.scene.isActive('UIScene')")
        tap('Escape', 300)
        tap('x', 300)
        wait('WorldMapScene')
        check(state()['code'] == '1-2', f"[{tag}] back from play focuses 1-2 ({state()['code']})")
        tap('ArrowLeft')
        tap('Enter', 400)
        wait('GameScene')
        check(page.evaluate("() => window.__game.scene.getScene('GameScene').def.key") == 'w1_1', f'[{tag}] cleared 1-1 is replayable')
        tap('Escape', 300)
        tap('x', 300)
        wait('WorldMapScene')
        check(state()['code'] == '1-1', f"[{tag}] back from 1-1 focuses 1-1 ({state()['code']})")

        # ---- 6. Gallery, Title, ลบเซฟ ----
        texts = state()['texts']
        check(any('Gallery 0/3' in t for t in texts) and any('G gallery' in t for t in texts), f'[{tag}] Gallery count and G hint')
        tap('g', 500)
        check(active('GalleryScene'), f'[{tag}] G opens the Gallery')
        tap('Escape', 500)
        check(active('WorldMapScene'), f'[{tag}] ESC returns from the Gallery')
        tap('Delete', 200)
        check(any('Press DEL again' in t for t in state()['texts']), f'[{tag}] first DEL asks to confirm')
        tap('Delete', 500)
        wait('WorldMapScene')
        check(page.evaluate("() => window.__game.registry.get('progress').toJSON().cleared") == [], f'[{tag}] second DEL erases progress')
        s = state()
        check([n[2] for n in s['nodes']] == ['world_map_node_open', 'world_map_node_locked', 'world_map_node_locked'] and s['code'] == '1-1', f'[{tag}] map resets to 1-1')
        tap('Escape', 500)
        check(active('TitleScene'), f'[{tag}] ESC goes to Title')
        check(not errors, f'[{tag}] no page errors {errors}')
        br.close()


for m in ['', '?lowres']:
    run(m)
print(f'{len(failures)} failures')
sys.exit(1 if failures else 0)
