"""HUD ซ้ายบนแบบรูปเอแคลร์ (Phase E): ยังไม่มีธาตุซ่อนเปลวและวงแหวน, สลับ 4 ธาตุด้วยปุ่มจริง, ปลดล็อกแยกจากการเลือก,
เกจ HP แบ่งช่องตาม maxHp และลดเมื่อโดนตี, เกจ Energy crop ตามค่า และกะพริบ hud_fill_denied เมื่อพลังไม่พอ
รันทั้งโหมดปกติและ ?lowres ภาพหน้าจอลง SHOT_DIR"""
import os
import sys

from playwright.sync_api import sync_playwright

BASE = os.environ.get('GAME_URL', 'http://localhost:4173/')
SHOT_DIR = os.environ.get('SHOT_DIR', 'tests/e2e/shots')
os.makedirs(SHOT_DIR, exist_ok=True)

GS = "window.__game.scene.getScene('GameScene')"
UI = "window.__game.scene.getScene('UIScene')"
ELEMENTS = ['fire', 'water', 'wind', 'earth']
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

        def tap(key, ms=200):
            page.keyboard.down(key)
            page.wait_for_timeout(80)
            page.keyboard.up(key)
            page.wait_for_timeout(ms)

        def hud():
            return page.evaluate(f"""() => {{
              const u = {UI}; const g = {GS};
              const img = (o) => [o.x, o.y, o.frame.name, o.visible, o.width, o.height];
              const crop = (o) => o.isCropped ? o._crop.width : o.width;
              const portrait = u.children.list.find(o => o.frame && o.frame.name === 'hud_portrait_frame');
              const hearts = u.children.list.filter(o => o.frame && o.frame.name.startsWith('heart_')).length;
              const dividers = u.hpDividers.commandBuffer.filter(c => c === 3 || c === 'fillRect').length;
              return {{ flame: img(u.flame), portrait: img(portrait), slotSelect: img(u.slotSelect), slots: u.slots.map(img),
                hpCrop: crop(u.hpFill), hpFill: img(u.hpFill), energyCrop: crop(u.energyFill), energy: img(u.energyFill), hearts, dividers,
                state: g.hudState() }};
            }}""")

        page.goto(BASE + mode)
        page.wait_for_function("() => window.__game.scene.isActive('TitleScene')")
        page.evaluate("() => localStorage.clear()")
        page.reload()
        page.wait_for_function("() => window.__game.scene.isActive('TitleScene')")
        page.evaluate("() => { window.__game.scene.getScene('TitleScene').scene.start('GameScene', { level: 'w1_1' }); }")
        page.wait_for_function(f"() => window.__game.scene.isActive('UIScene') && {GS}.player && {GS}.player.body")
        page.wait_for_timeout(600)
        page.evaluate(f"() => {{ {GS}.enemies.getChildren().forEach(e => e.vanish()); }}")

        # ---- 1. ยังไม่มีธาตุ ----
        h = hud()
        check(h['portrait'][:4] == [6, 5, 'hud_portrait_frame', True] and h['portrait'][4:] == [164, 74], f"[{tag}] portrait frame at (6,5) 164x74 {h['portrait']}")
        check(h['hearts'] == 0, f'[{tag}] old heart row removed')
        check(not h['flame'][3] and not h['slotSelect'][3], f'[{tag}] no element: flame and select ring hidden')
        check([s[2] for s in h['slots']] == [f'element_icon_{e}_locked' for e in ELEMENTS], f"[{tag}] all icons locked {[s[2] for s in h['slots']]}")
        check([s[:2] for s in h['slots']] == [[72 + 24 * i, 53] for i in range(4)], f"[{tag}] icons at (66+24i, 48) from HUD corner {[s[:2] for s in h['slots']]}")
        check(h['hpFill'][:2] == [85, 26] and h['energy'][:2] == [85, 43], f"[{tag}] gauges at (79,21)/(79,38) from HUD corner")
        check(h['hpCrop'] == 76 and h['dividers'] == h['state']['maxHp'] - 1, f"[{tag}] full HP crop {h['hpCrop']} dividers {h['dividers']} (maxHp {h['state']['maxHp']})")
        page.screenshot(path=f'{SHOT_DIR}/hud_no_element_{tag}.png', clip={'x': 0, 'y': 0, 'width': 640, 'height': 220})

        # ---- 2. ปลดล็อกทีละธาตุ: ไอคอนเปลี่ยนเป็น normal แยกจากการเลือก ----
        page.evaluate(f"() => {{ {GS}.elements.unlock('fire'); }}")
        page.wait_for_timeout(200)
        h = hud()
        check(h['slots'][0][2] == 'element_icon_fire_normal' and h['state']['selected'] == 'fire', f"[{tag}] fire unlocked + selected")
        check(h['flame'][2] == 'hud_flame_fire' and h['flame'][3] and h['slotSelect'][3] and h['slotSelect'][0] == 70, f"[{tag}] fire flame + ring at slot 0 {h['flame'][2:4]} {h['slotSelect'][:2]}")
        check([s[2].endswith('locked') for s in h['slots']] == [False, True, True, True], f'[{tag}] other elements stay locked')
        for el in ELEMENTS[1:]:
            page.evaluate(f"() => {{ {GS}.elements.unlock('{el}'); }}")
        page.wait_for_timeout(1000)
        h = hud()
        check(all(s[2].endswith('normal') for s in h['slots']), f'[{tag}] all four unlocked show normal icons')
        # ได้ภูตใหม่แล้วเกมเลือกธาตุนั้นทันที (ElementSelector.unlock) HUD ตามค่าที่เลือก ไม่ใช่ตามธาตุล่าสุดที่ปลดล็อก
        check(h['state']['selected'] == 'earth' and h['flame'][2] == 'hud_flame_earth' and h['slotSelect'][0] == 70 + 24 * 3,
              f"[{tag}] newest spirit (earth) is selected: flame + ring follow ({h['state']['selected']})")

        # ---- 3. สลับทั้งสี่ธาตุด้วยปุ่ม 1-4 และ Q/E ----
        for i, el in enumerate(ELEMENTS):
            tap(str(i + 1), 450)
            h = hud()
            check(h['state']['selected'] == el and h['flame'][2] == f'hud_flame_{el}' and h['slotSelect'][0] == 70 + 24 * i and h['slots'][i][2] == f'element_icon_{el}_normal',
                  f"[{tag}] key {i + 1}: {el} flame + ring x {h['slotSelect'][0]}")
            page.screenshot(path=f'{SHOT_DIR}/hud_{el}_{tag}.png', clip={'x': 0, 'y': 0, 'width': 640, 'height': 220})
        tap('e', 450)
        check(hud()['state']['selected'] == 'fire', f'[{tag}] E cycles earth -> fire')
        tap('q', 450)
        check(hud()['flame'][2] == 'hud_flame_earth', f'[{tag}] Q cycles fire -> earth flame')
        tap('1', 450)

        # ---- 4. เสีย HP ----
        page.evaluate(f"() => {{ const g = {GS}; g.damagePlayer(1, g.player.x + 20); }}")
        page.wait_for_timeout(300)
        h = hud()
        hp, mx = h['state']['hp'], h['state']['maxHp']
        check(hp == mx - 1 and h['hpCrop'] == round(76 * hp / mx), f"[{tag}] HP {hp}/{mx} crop {h['hpCrop']}")
        check(h['flame'][2] == 'hud_flame_fire', f'[{tag}] HP change does not touch the flame layer')
        page.screenshot(path=f'{SHOT_DIR}/hud_hurt_{tag}.png', clip={'x': 0, 'y': 0, 'width': 640, 'height': 220})

        # ---- 5. Energy crop และพลังไม่พอ (กด cast จริง) ----
        page.evaluate(f"() => {{ const e = {GS}.elements.energy; e.drain(1000, 1000); e.add(30); }}")
        page.wait_for_timeout(100)
        h = hud()
        expect = round(76 * h['state']['energy'] / h['state']['energyMax'])
        check(abs(h['energyCrop'] - expect) <= 1 and h['energy'][2] == 'hud_fill_spirit', f"[{tag}] energy {h['state']['energy']:.1f} crop {h['energyCrop']} (~{expect})")
        page.evaluate(f"() => {{ {GS}.elements.energy.drain(1000, 1000); window.__fills = new Set(); const u = {UI}; u.events.on('postupdate', () => window.__fills.add(u.energyFill.frame.name + ':' + (u.energyFill.isCropped ? u.energyFill._crop.width : 76))); }}")
        page.keyboard.down('k')
        page.wait_for_function(f"() => {UI}.energyFill.frame.name === 'hud_fill_denied'")
        for i in range(4):
            page.screenshot(path=f'{SHOT_DIR}/hud_denied_{tag}_{i}.png', clip={'x': 0, 'y': 0, 'width': 640, 'height': 220})
            page.wait_for_timeout(30)
        page.wait_for_timeout(200)
        page.keyboard.up('k')
        page.wait_for_timeout(500)
        fills = page.evaluate("() => [...window.__fills]")
        check('hud_fill_denied:76' in fills and 'hud_fill_spirit:0' in fills, f'[{tag}] casting with no energy blinks hud_fill_denied across the whole track {fills}')
        check(hud()['energy'][2] == 'hud_fill_spirit', f'[{tag}] blink stops after the denied window')
        check(not errors, f'[{tag}] no page errors {errors}')
        br.close()


for m in ['', '?lowres']:
    run(m)
print(f'{len(failures)} failures')
sys.exit(1 if failures else 0)
