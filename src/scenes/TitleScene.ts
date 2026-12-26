import { LAVA, SERPENT } from '../levels/lavaPrototype';
import Phaser from 'phaser';
import { GAME_WIDTH, SceneKey } from '../config/constants';
import { PALETTE } from '../assets/palette';
import { TITLE_IMAGES } from '../assets/manifest';
import { textStyle } from '../ui/text';
import { useUiCamera } from '../ui/screen';
import { DEV_LEVELS } from '../levels';
import { sfx } from '../systems/Sfx';
import { music } from '../systems/Music';
import { controlsHintLines, loadBindings } from '../core/Bindings';
import { SaveStore } from '../core/SaveStore';
import { addSaveWarning } from '../ui/saveWarning';
import { MenuButton, addCursor } from '../ui/widgets';

/** ตำแหน่งตาม art/mockups/2026-11-29_title_mockup.png (พิกัด logical 640×360) */
const LOGO_POS = { x: 212, y: 3 } as const;
/** กึ่งกลางปุ่มแรก ระยะห่างระหว่างปุ่ม (y = 145, 172, 199, 226, 253) และความกว้างปุ่ม */
const MENU_Y = 145;
const MENU_STEP = 27;
const MENU_WIDTH = 204;
const HELP_Y = 292;
const CONTROLS_Y = [316, 332] as const;
const SAVE_WARNING_Y = 276;

interface MenuItem {
  label: string;
  run: () => void;
}

/**
 * หน้า Title (GDD หัวข้อ 8): ฉากและโลโก้ของ Codex (Phase E) กับเมนู
 * browser ไม่ให้เล่นเสียงก่อนผู้เล่น interact จึงปลดล็อกเสียงที่การกดปุ่มครั้งแรก
 */
export class TitleScene extends Phaser.Scene {
  /** ชื่อรายการที่เลือกอยู่ (สคริปต์ e2e อ่านค่านี้) */
  selectedLabel = '';

  constructor() {
    super(SceneKey.Title);
  }

  create(): void {
    useUiCamera(this);
    this.cameras.main.setBackgroundColor(PALETTE.outline);
    const cx = GAME_WIDTH / 2;
    music.play('title');
    this.addArt();
    addSaveWarning(this, { x: cx, y: SAVE_WARNING_Y, originY: 0.5 });

    const query = new URLSearchParams(window.location.search);
    const trial = query.has('serpent') ? SERPENT : query.has('lava') ? LAVA : null;
    const menu: MenuItem[] = [
      trial
        ? { label: trial.name, run: () => this.scene.start(SceneKey.Game, { level: trial.key }) }
        : { label: 'Adventure', run: () => this.scene.start(SceneKey.WorldMap) },
      { label: 'Settings', run: () => this.scene.start(SceneKey.Settings) },
      { label: 'Gallery', run: () => this.scene.start(SceneKey.Gallery, { from: SceneKey.Title }) },
      ...DEV_LEVELS.map((l) => ({ label: l.name, run: () => this.scene.start(SceneKey.Game, { level: l.key }) })),
    ];

    let selected = 0;
    const buttons = menu.map((m, i) => new MenuButton(this, cx, MENU_Y + i * MENU_STEP, MENU_WIDTH, m.label));
    const cursor = addCursor(this);
    const refresh = () => {
      buttons.forEach((b, i) => b.setState(i === selected ? 'hover' : 'normal'));
      cursor.setPosition(buttons[selected].left - 4, buttons[selected].y);
      this.selectedLabel = menu[selected].label;
    };
    refresh();

    const helpText = this.add.text(cx, HELP_Y, '', textStyle(10, PALETTE.neutral4)).setOrigin(0.5);
    const refreshMute = () => helpText.setText(`UP/DOWN select   ENTER start   M Sound: ${sfx.muted ? 'OFF' : 'ON'}`);
    refreshMute();

    // อ่าน key bindings จากเซฟทุกครั้งที่เข้า Title (กลับจาก Settings แล้วเห็นปุ่มใหม่ทันที)
    controlsHintLines(loadBindings(new SaveStore())).forEach((line, i) => {
      this.add.text(cx, CONTROLS_Y[i], line, textStyle(10, PALETTE.neutral4)).setOrigin(0.5);
    });

    const kb = this.input.keyboard;
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      sfx.unlock();
      sfx.play('menu');
      buttons[selected].setState('pressed');
      menu[selected].run();
    };
    // ปุ่มแรกที่กดคือจังหวะที่ browser อนุญาตให้เปิดเสียง
    kb?.on('keydown', () => sfx.unlock());
    kb?.on('keydown-UP', () => {
      selected = (selected + menu.length - 1) % menu.length;
      sfx.play('menu');
      refresh();
    });
    kb?.on('keydown-DOWN', () => {
      selected = (selected + 1) % menu.length;
      sfx.play('menu');
      refresh();
    });
    kb?.on('keydown-M', () => {
      sfx.toggleMute();
      refreshMute();
    });
    kb?.on('keydown-ENTER', start);
    kb?.on('keydown-SPACE', start);
    this.input.once('pointerdown', start);
  }

  /** ฉากเต็มจอและโลโก้ ภาพวาด density 2 จึงย่อด้วย setDisplaySize ถ้าโหลดไม่ได้ใช้สีพื้นและชื่อแบบข้อความ */
  private addArt(): void {
    const { background, logo } = TITLE_IMAGES;
    if (this.textures.exists(background.key)) {
      this.textures.get(background.key).setFilter(Phaser.Textures.FilterMode.NEAREST);
      this.add.image(0, 0, background.key).setOrigin(0, 0).setDisplaySize(background.width, background.height);
    }
    if (this.textures.exists(logo.key)) {
      this.textures.get(logo.key).setFilter(Phaser.Textures.FilterMode.NEAREST);
      this.add.image(LOGO_POS.x, LOGO_POS.y, logo.key).setOrigin(0, 0).setDisplaySize(logo.width, logo.height);
    } else {
      this.add
        .text(LOGO_POS.x + logo.width / 2, LOGO_POS.y + logo.height / 2, 'ELEMENTAL SPIRIT', textStyle(28, PALETTE.gold))
        .setOrigin(0.5);
    }
  }
}
