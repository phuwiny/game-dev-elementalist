"""Living Spirits integration. Run with the same GAME_URL / SHOT_DIR as spirits.py."""
import os
from pathlib import Path
from base64 import b64decode
from playwright.sync_api import sync_playwright

shots = Path(os.environ.get('SHOT_DIR', 'art/previews/2026-12-19_living_spirits_game'))
shots.mkdir(parents=True, exist_ok=True)
url = os.environ.get('GAME_URL', 'http://127.0.0.1:5173/')
names = ['burnil', 'wata', 'valvaliz', 'eathy']

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),
                                 args=['--enable-unsafe-swiftshader', '--enable-webgl'])
    page = browser.new_page(viewport={'width': 1280, 'height': 720})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(18000)
    page.goto(url + '?unlock')
    ev = page.evaluate
    wait = page.wait_for_function
    wait("window.__game && __game.scene.isActive('TitleScene')")
    ev("__game.scene.getScene('TitleScene').scene.start('GameScene',{level:'w1_1'}); void 0")
    wait("__game.scene.isActive('GameScene')")
    ev("""() => {
      window.g = __game.scene.getScene('GameScene');
      window.p = g.player; window.c = g.companion; window.s = c.sprite;
      window.stats = {frames:0, wrong:0, switches:0, bad:0, shots:{}, seen:[], maxStep:0};
      const ids = {fire:'burnil', water:'wata', wind:'valvaliz', earth:'eathy'};
      let prev = '', last = null;
      g.events.on('postupdate', () => {
        stats.frames++;
        const a = c.action, el = g.elements.selector.selected;
        if (!s.visible || s.displayWidth!==32 || s.displayHeight!==32 || s.originX!==0.5 || s.originY!==0.5 ||
            s.frame.width!==96 || !s.frame.name.startsWith(ids[el]+'_'+a+'_') ||
            s.texture.key !== (['fire','water'].includes(el)?'spirits':'spirits_hd')) stats.wrong++;
        if (last && last.el!==el) {
          stats.switches++;
          if (['brake','turn','reply'].includes(a)) stats.bad++;
          stats.maxStep=Math.max(stats.maxStep,Math.hypot(s.x-last.x,s.y-last.y));
        }
        last={el,x:s.x,y:s.y};
        if (a!==prev) { stats.seen.push(a); prev=a; }
        if (!window.take) return;
        const f = +s.frame.name.slice(-3);
        if (a==='reply' && f>=4 && f<=9 && ((s.x-p.x)*p.facing < 20 || s.flipX !== (p.facing>0))) stats.bad++;
        if (['fly','brake','reply'].includes(a) && f>=(a==='reply'?(el==='fire'?7:9):a==='brake'?4:3)) {
          const key = take+'_'+a;
          if (!(key in stats.shots)) {
            stats.shots[key]=null;
            __game.renderer.snapshot(img => {stats.shots[key]=img.src.split(',')[1]});
          }
        }
      });
    }""")

    assert ev('c.trail.depth < s.depth && s.depth < g.layer.depth && s.depth < p.depth')

    def tap(key):
        page.keyboard.press(key, delay=75)

    def prepare(index, right):
        ev(f"""() => {{
          window.take = null;
          p.body.reset({146 if right else 240}, 319);
          c.snap();
          stats.seen = [];
        }}""")
        wait("p.mode==='idle' && g.elements.selector.sinceSwitchMs>=250")
        tap('Digit' + str(index + 1))
        wait(f"s.frame.name.startsWith('{names[index]}_')")
        page.wait_for_timeout(150)

    def run(right):
        key = 'ArrowRight' if right else 'ArrowLeft'
        page.keyboard.down(key)
        wait("c.motion.run>=415")
        page.keyboard.up(key)
        wait("c.action==='brake'")

    def save():
        for key, data in ev('stats.shots').items():
            assert data, key
            (shots / ('2026-12-19_' + key + '.png')).write_bytes(b64decode(data))
        ev('stats.shots={}')

    for i, name in enumerate(names):
        for right in (True, False):
            prepare(i, right)
            tag = name + ('_right' if right else '_left')
            ev(f"window.take='{tag}'")
            run(right)
            wait("stats.seen.includes('reply') && c.action==='idle'")
            seq = ev('stats.seen')
            print(tag, seq, ev('[p.x,p.y,s.x,s.y,stats.bad,stats.wrong]'))
            assert all(x in seq for x in ['fly', 'brake', 'turn', 'reply', 'idle'])
            assert len(ev('Object.keys(stats.shots)')) == 3
            assert abs(ev('(s.x-p.x)*p.facing') + 24) < 1
            save()
    print('motion', ev('stats'))
    # Change element while braking, then switch repeatedly while the player stands still.
    prepare(0, True)
    run(True)
    tap('Digit3')
    assert ev("c.element==='wind' && c.action!=='brake' && c.trail.commandBuffer.length===0")
    for key in ['Digit4', 'Digit1', 'KeyQ', 'Digit2', 'KeyE', 'Digit3', 'Digit4', 'Digit1'] * 2:
        tap(key)
    assert ev('stats.switches>=4')
    print('rapid switches', ev('[stats.switches,stats.maxStep,c.element]'))
    wait("c.action==='reply'")
    tap('KeyE')
    assert ev("c.action==='idle' && c.trail.commandBuffer.length===0")
    wait("Math.abs(s.x-p.x+24*p.facing)<1 && c.action==='idle'")
    print('switch in reply', ev('stats.maxStep'))
    assert ev('stats.maxStep') < 0.01

    # A real cast during a reply, then a switch before the cast animation ends.
    prepare(0, False)
    run(False)
    wait("c.action==='reply'")
    before = ev('g.elements.energy.value')
    tap('KeyK')
    assert ev('g.elements.energy.value') < before
    assert ev("c.action==='cast' && !c.trail.commandBuffer.length")
    tap('Digit4')
    assert ev("c.element==='earth' && c.action==='idle'")
    print('cast interrupted', ev('stats.seen'))

    # Invoke the scene damage hook to reproduce an exact hit during the gesture.
    prepare(2, True)
    run(True)
    wait("c.action==='reply'")
    ev('g.damagePlayer(3,p.x+30); c.playCast()')
    assert ev("c.action==='surprise' && g.vitals.hp===2")
    wait("c.action==='worry'")
    assert ev("!c.trail.commandBuffer.length")
    page.screenshot(path=str(shots / '2026-12-19_low_hp.png'))
    ev('g.killPlayer()')
    wait("p.isDead && s.alpha===0.4 && c.action==='worry'")
    wait("!p.isDead && g.vitals.hp===5 && c.action==='idle' && s.alpha===1")
    assert ev("!c.trail.commandBuffer.length && !c.dx && !c.dy && !s.angle && Math.abs(s.x-p.x+24*p.facing)<1")
    page.wait_for_timeout(400)
    page.screenshot(path=str(shots / '2026-12-19_respawn.png'))
    print('hit, low HP, death and respawn', ev('stats.seen'))

    # Jump during a reply and call the goal handler in mid-air.
    prepare(3, True)
    run(True)
    wait("c.action==='reply'")
    tap('Space')
    wait("p.mode==='jump' && c.action==='idle'")
    ev('g.reachGoal()')
    assert ev("c.action==='cheer' && p.mode==='victory' && !c.trail.commandBuffer.length && !c.dx && !c.dy")
    page.screenshot(path=str(shots / '2026-12-19_finish.png'))
    wait("__game.scene.isActive('StageClearScene')")
    assert ev("!s.scene && !c.trail.scene")
    print('stage clear', ev('stats'))
    assert ev('stats.bad===0 && stats.wrong===0')
    assert not errors, errors
    browser.close()
