import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SceneKey } from '../config/constants';
import { ELEMENT_ORDER } from '../core/ElementSelector';
import { PALETTE, hex } from '../assets/palette';
import { textStyle } from '../ui/text';
import { addHudText, setHudText, type HudText } from '../ui/hudText';
import { addPanel } from '../ui/widgets';
import { useUiCamera } from '../ui/screen';
import { REGISTRY_LEVEL, type GameScene, type HudState } from './GameScene';
import { isAdventure } from '../levels';
import { atlasTextureFor, fitDensity, setAtlasFrame } from '../assets/frames';
import { textureDensity } from '../assets/manifest';
import { sfx } from '../systems/Sfx';
import { addSaveWarning } from '../ui/saveWarning';
import { music } from '../systems/Music';

const BOSS_FILL_WIDTH = 236;
const BOSS_BAR_X = (GAME_WIDTH - 240) / 2;
const BOSS_BAR_Y = GAME_HEIGHT - 24;

/** กล่อง Pause กว้างพอให้บรรทัดคำแนะนำ (~58 ตัวอักษร) อยู่ในขอบ */
const PAUSE_PANEL_W = 400;

/** HUD ซ้ายบนแบบรูปเอแคลร์ (art/reports/phase_e.md) พิกัดเทียบมุม HUD */
const HUD_X = 6;
const HUD_Y = 5;
const GAUGE_X = HUD_X + 79;
const HP_Y = HUD_Y + 21;
const ENERGY_Y = HUD_Y + 38;
const GAUGE_W = 76;
const GAUGE_H = 8;
const SLOT_SELECT_X = (i: number) => HUD_X + 64 + 24 * i;
const SLOT_SELECT_Y = HUD_Y + 46;
const SLOT_X = (i: number) => HUD_X + 66 + 24 * i;
const SLOT_Y = HUD_Y + 48;
/** จังหวะกะพริบของเกจ Energy เมื่อพลังไม่พอ (ms ต่อสถานะ) */
const DENIED_BLINK_MS = 80;

/**
 * HUD ซ้อนบน GameScene (GDD หัวข้อ 7) และระบบ Pause
 * อ่านสถานะจาก GameScene ทุก frame
 */
export class UIScene extends Phaser.Scene {
  private flame!: Phaser.GameObjects.Image;
  private hpFill!: Phaser.GameObjects.Image;
  private hpDividers!: Phaser.GameObjects.Graphics;
  private energyFill!: Phaser.GameObjects.Image;
  private slots: Phaser.GameObjects.Image[] = [];
  private slotSelect!: Phaser.GameObjects.Image;
  private livesText!: HudText;
  private coinsText!: HudText;
  private pauseLayer!: Phaser.GameObjects.Container;
  private pauseHint!: Phaser.GameObjects.Text;
  private bossLayer!: Phaser.GameObjects.Container;
  private bossFill!: Phaser.GameObjects.Image;
  private bossName!: HudText;
  private shownBossHp = -1;
  private shardIcon!: Phaser.GameObjects.Image;
  private shardsText!: HudText;
  private settingsOpen = false;
  private lastKey = '';

  constructor() {
    super(SceneKey.UI);
  }

  create(): void {
    useUiCamera(this);
    addSaveWarning(this);
    this.lastKey = '';
    // ชั้นภาพจากล่างขึ้นบน: เปลวตามธาตุ, กรอบหน้าเอแคลร์, เกจ, วงแหวนเลือก, ไอคอนธาตุ
    this.flame = this.uiImage(HUD_X, HUD_Y, 'hud_flame_fire').setVisible(false);
    this.uiImage(HUD_X, HUD_Y, 'hud_portrait_frame');
    this.hpFill = this.uiImage(GAUGE_X, HP_Y, 'hud_fill_hp');
    this.hpDividers = this.add.graphics();
    this.energyFill = this.uiImage(GAUGE_X, ENERGY_Y, 'hud_fill_spirit');
    this.slotSelect = this.uiImage(0, SLOT_SELECT_Y, 'element_slot_select').setVisible(false);
    this.slots = ELEMENT_ORDER.map((el, i) => this.uiImage(SLOT_X(i), SLOT_Y, `element_icon_${el}_locked`));

    fitDensity(this.add.image(GAME_WIDTH - 104, 12, 'ui', 'lives_icon')).setOrigin(0, 0);
    this.livesText = addHudText(this, GAME_WIDTH - 84, 12, '').setOrigin(0, 0);
    fitDensity(this.add.image(GAME_WIDTH - 102, 34, 'ui', 'coin_icon')).setOrigin(0, 0);
    this.coinsText = addHudText(this, GAME_WIDTH - 84, 32, '').setOrigin(0, 0);

    this.shardIcon = fitDensity(this.add.image(GAME_WIDTH - 104, 52, 'items', 'spirit_shard_shine_000')).setOrigin(0, 0).setVisible(false);
    setAtlasFrame(this.shardIcon, 'items', 'spirit_shard_shine_000');
    this.shardsText = addHudText(this, GAME_WIDTH - 84, 52, '', PALETTE.pink3).setOrigin(0, 0).setVisible(false);

    this.shownBossHp = -1;
    this.bossFill = fitDensity(this.add.image(BOSS_BAR_X + 2, BOSS_BAR_Y + 2, 'ui', 'boss_bar_fill')).setOrigin(0, 0);
    this.bossName = addHudText(this, GAME_WIDTH / 2, BOSS_BAR_Y - 2, '').setOrigin(0.5, 1);
    this.bossLayer = this.add
      .container(0, 0, [fitDensity(this.add.image(BOSS_BAR_X, BOSS_BAR_Y, 'ui', 'boss_bar_frame')).setOrigin(0, 0), this.bossFill, this.bossName])
      .setVisible(false);

    this.pauseHint = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 20, '', textStyle(10, PALETTE.neutral4)).setOrigin(0.5);
    this.pauseLayer = this.add
      .container(0, 0, [
        this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, hex(PALETTE.outline), 0.6).setOrigin(0, 0),
        addPanel(this, GAME_WIDTH / 2 - PAUSE_PANEL_W / 2, GAME_HEIGHT / 2 - 40, PAUSE_PANEL_W, 80),
        this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 10, 'PAUSED', textStyle(24, PALETTE.gold)).setOrigin(0.5),
        this.pauseHint,
      ])
      .setVisible(false)
      .setDepth(100);

    const kb = this.input.keyboard;
    this.settingsOpen = false;
    kb?.on('keydown-ESC', () => {
      if (!this.settingsOpen) this.togglePause();
    });
    kb?.on('keydown-M', () => {
      if (this.settingsOpen) return;
      sfx.toggleMute();
      this.refreshPauseHint();
    });
    // ออกจากด่านได้เฉพาะตอนหยุดเกม
    kb?.on('keydown-X', () => {
      if (!this.pauseLayer.visible || this.settingsOpen) return;
      const level = this.registry.get(REGISTRY_LEVEL) as string | undefined;
      this.scene.stop(SceneKey.Game);
      this.scene.start(level && isAdventure(level) ? SceneKey.WorldMap : SceneKey.Title, { focus: level });
    });
    // ตั้งปุ่มระหว่างหยุดเกม: เปิดหน้า Settings ซ้อนทับ แล้วให้เกมอ่านปุ่มใหม่ตอนปิด
    kb?.on('keydown-S', () => {
      if (!this.pauseLayer.visible || this.settingsOpen) return;
      this.settingsOpen = true;
      this.pauseLayer.setVisible(false);
      this.scene.launch(SceneKey.Settings, { overlay: true });
      this.scene.get(SceneKey.Settings).events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        this.settingsOpen = false;
        (this.scene.get(SceneKey.Game) as GameScene).reloadControls();
        this.pauseLayer.setVisible(true);
        this.refreshPauseHint();
      });
    });
    // สลับแท็บแล้วหยุดเกมไว้ ไม่ให้ตัวละครตายตอนผู้เล่นไม่อยู่
    const onHidden = () => this.setPaused(true);
    this.game.events.on(Phaser.Core.Events.HIDDEN, onHidden);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(Phaser.Core.Events.HIDDEN, onHidden);
      music.setDucked(false);
    });
  }

  override update(): void {
    const game = this.scene.get(SceneKey.Game) as GameScene;
    if (!game.sys.isActive() && !game.sys.isPaused()) return;
    if (!game.player) return;
    this.render(game.hudState());
  }

  private render(s: HudState): void {
    const key = `${s.hp}/${s.maxHp}/${s.lives}/${s.coins}/${s.unlocked.join(',')}/${s.selected}/${s.shards.have}/${s.shards.total}`;
    if (key !== this.lastKey) {
      this.lastKey = key;
      this.renderHp(s.hp, s.maxHp);
      setHudText(this.livesText, `×${s.lives}`);
      setHudText(this.coinsText, String(s.coins).padStart(2, '0'));
      this.shardIcon.setVisible(s.shards.total > 0);
      setHudText(this.shardsText.setVisible(s.shards.total > 0), `${s.shards.have}/${s.shards.total}`);
      ELEMENT_ORDER.forEach((el, i) => {
        setAtlasFrame(this.slots[i], 'ui', `element_icon_${el}_${s.unlocked.includes(el) ? 'normal' : 'locked'}`);
      });
      // สถานะที่เลือก (วงแหวน + เปลว) แยกจากสถานะปลดล็อก (ไอคอน normal/locked) ยังไม่มีธาตุให้ซ่อนทั้งสองชั้น
      const sel = s.selected === null ? -1 : ELEMENT_ORDER.indexOf(s.selected);
      this.slotSelect.setVisible(sel >= 0);
      this.flame.setVisible(sel >= 0);
      if (sel >= 0) {
        this.slotSelect.setX(SLOT_SELECT_X(sel));
        setAtlasFrame(this.flame, 'ui', `hud_flame_${ELEMENT_ORDER[sel]}`);
      }
    }

    this.renderBoss(s.boss);

    const flash = s.energyDenied && Math.floor(this.time.now / DENIED_BLINK_MS) % 2 === 0;
    setAtlasFrame(this.energyFill, 'ui', flash ? 'hud_fill_denied' : 'hud_fill_spirit');
    // จังหวะกะพริบแสดงเต็มราง: ถ้า crop ตามค่าพลัง ตอน Energy เหลือ 0 จะไม่เห็นการกะพริบเลย
    const ratio = flash ? 1 : Phaser.Math.Clamp(s.energy / s.energyMax, 0, 1);
    this.cropGauge(this.energyFill, ratio);
  }

  /** เกจ HP: crop จากซ้ายตาม hp/maxHp และขีดแบ่งช่องตาม maxHp ปัจจุบัน */
  private renderHp(hp: number, maxHp: number): void {
    const max = Math.max(1, maxHp);
    this.cropGauge(this.hpFill, Phaser.Math.Clamp(hp / max, 0, 1));
    this.hpDividers.clear().fillStyle(hex(PALETTE.outline), 1);
    for (let i = 1; i < max; i += 1) this.hpDividers.fillRect(GAUGE_X + Math.round((GAUGE_W * i) / max), HP_Y, 1, GAUGE_H);
  }

  /** crop เกจจากซ้ายตามสัดส่วน ค่า crop เป็น pixel ของ texture จึงคูณ density */
  private cropGauge(fill: Phaser.GameObjects.Image, ratio: number): void {
    const d = textureDensity(fill.texture.key);
    fill.setCrop(0, 0, Math.round(GAUGE_W * ratio) * d, GAUGE_H * d);
  }

  private uiImage(x: number, y: number, frame: string): Phaser.GameObjects.Image {
    return fitDensity(this.add.image(x, y, atlasTextureFor(this.textures, 'ui', frame), frame)).setOrigin(0, 0);
  }

  private renderBoss(boss: HudState['boss']): void {
    this.bossLayer.setVisible(boss !== null && boss.hp > 0);
    if (!boss || boss.hp === this.shownBossHp) return;
    this.shownBossHp = boss.hp;
    setHudText(this.bossName, boss.name);
    const d = textureDensity(this.bossFill.texture.key);
    this.bossFill.setCrop(0, 0, Math.round(BOSS_FILL_WIDTH * (boss.hp / boss.max)) * d, 8 * d);
  }

  private refreshPauseHint(): void {
    const level = this.registry.get(REGISTRY_LEVEL) as string | undefined;
    const exit = level && isAdventure(level) ? 'World Map' : 'Title';
    this.pauseHint.setText(`ESC resume   S settings   M sound ${sfx.muted ? 'OFF' : 'ON'}   X quit to ${exit}`);
  }

  private togglePause(): void {
    this.setPaused(!this.scene.isPaused(SceneKey.Game));
  }

  private setPaused(paused: boolean): void {
    if (!this.scene.isActive(SceneKey.Game) && !this.scene.isPaused(SceneKey.Game)) return;
    if (paused) this.scene.pause(SceneKey.Game);
    else this.scene.resume(SceneKey.Game);
    this.pauseLayer.setVisible(paused);
    music.setDucked(paused);
    if (paused) this.refreshPauseHint();
  }
}
