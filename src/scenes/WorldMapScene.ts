import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SceneKey } from '../config/constants';
import { PALETTE, hex } from '../assets/palette';
import { GALLERY_IMAGES, STAGE_SELECT_IMAGES, textureScale } from '../assets/manifest';
import { atlasTextureFor, fitDensity } from '../assets/frames';
import { textStyle } from '../ui/text';
import { addHudText } from '../ui/hudText';
import { MenuButton } from '../ui/widgets';
import { useUiCamera } from '../ui/screen';
import { WORLDS } from '../levels';
import type { Progress } from '../core/Progress';
import { SHARDS_PER_LEVEL } from '../core/LevelParser';
import {
  STAGE_LAYOUT,
  defaultStage,
  findStage,
  isPlayable,
  shardSlots,
  stageNodeX,
  stageState,
  stepStage,
  switchWorld,
  worldShards,
  type StageCursor,
  type StageDef,
  type StageState,
} from '../core/StageSelect';
import { sfx } from '../systems/Sfx';
import { music } from '../systems/Music';
import { addSaveWarning } from '../ui/saveWarning';
import { unlockedGallery } from '../core/Gallery';
import { REGISTRY_PROGRESS } from './BootScene';

/** แถบของภาพ world_N.png (logical): หัวข้อ, แผนที่, ข้อมูลด่าน, ปุ่มโลก */
const MAP_TOP = 65;
const MAP_BOTTOM = 235;
const INFO_BOTTOM = 300;
const MARGIN_X = 22;
const WORLD_BUTTON_Y = 323;
const WORLD_BUTTON_W = 58;
const WORLD_BUTTON_GAP = 66;
const HINT_Y = 349;
/** สีพื้นแถบแผนที่ตอนยังไม่มีภาพ (เรียงโลก 1–5) */
const FALLBACK_MAP_COLORS = [PALETTE.fire2, PALETTE.wind2, PALETTE.water3, PALETTE.earth2, PALETTE.magic];

const STATUS_TEXT: Record<StageState, string> = { open: 'Open', cleared: 'Cleared', locked: 'Locked' };

/**
 * Stage Select (GDD หัวข้อ 8, art/reports/phase_e.md): 5 โลก 14 ด่าน
 * LEFT/RIGHT เลื่อนหมุดทีละด่าน (ข้ามโลกได้) UP/DOWN หรือเลข 1–5 สลับโลก
 * ด่านที่ยังไม่มีข้อมูลหรือยังไม่ปลดล็อกเลือกดูได้ แต่กดเข้าไม่ได้
 */
export class WorldMapScene extends Phaser.Scene {
  /** ด่านที่เลือกอยู่ (e2e อ่านค่านี้) */
  selection: StageCursor = { world: 0, stage: 0 };
  pin!: Phaser.GameObjects.Image;
  private focusRing!: Phaser.GameObjects.Image;
  private progress!: Progress;
  private worldLayer: Phaser.GameObjects.GameObject[] = [];
  private shownWorld = -1;
  private worldButtons: MenuButton[] = [];
  private stageTitle!: Phaser.GameObjects.Text;
  private stageStatus!: Phaser.GameObjects.Text;
  private stageHint!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;
  private confirmReset = false;

  constructor() {
    super(SceneKey.WorldMap);
  }

  /** ข้อมูลด่านที่เลือก */
  get selectedStage(): StageDef {
    return WORLDS[this.selection.world].stages[this.selection.stage];
  }

  create(data?: { focus?: string }): void {
    this.progress = this.registry.get(REGISTRY_PROGRESS) as Progress;
    useUiCamera(this);
    this.cameras.main.setBackgroundColor(PALETTE.neutral1);
    music.play('world_map');
    this.worldLayer = [];
    this.shownWorld = -1;
    this.confirmReset = false;

    this.focusRing = this.uiImage(0, STAGE_LAYOUT.pathY, 'stage_focus_ring').setDepth(2);
    // ปลายหมุดแตะขอบบนของวงแหวน: origin (0.5, 1) ที่ (x ของด่าน, pathY - 12)
    this.pin = this.uiImage(0, STAGE_LAYOUT.pathY - STAGE_LAYOUT.pinOffsetY, 'stage_aclaire_pin').setOrigin(0.5, 1).setDepth(5);

    this.stageTitle = this.add.text(MARGIN_X, STAGE_LAYOUT.infoY, '', textStyle(14)).setOrigin(0, 0.5).setDepth(3);
    this.stageStatus = this.add.text(GAME_WIDTH - MARGIN_X, STAGE_LAYOUT.infoY, '', textStyle(10, PALETTE.neutral4)).setOrigin(1, 0.5).setDepth(3);
    this.stageHint = this.add.text(MARGIN_X, STAGE_LAYOUT.infoY + 18, '', textStyle(10, PALETTE.neutral3)).setOrigin(0, 0.5).setDepth(3);

    this.worldButtons = WORLDS.map((w, i) => {
      const b = new MenuButton(this, GAME_WIDTH / 2 + (i - (WORLDS.length - 1) / 2) * WORLD_BUTTON_GAP, WORLD_BUTTON_Y, WORLD_BUTTON_W, `World ${w.index}`);
      b.frame.setDepth(3).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.select(switchWorld(WORLDS, this.selection, i)));
      b.label.setDepth(4).setFontSize(10);
      return b;
    });
    this.hint = this.add
      .text(GAME_WIDTH / 2, HINT_Y, '', textStyle(10, PALETTE.neutral3))
      .setOrigin(0.5)
      .setDepth(3);
    addSaveWarning(this);

    // กลับจากการเล่นให้โฟกัสด่านเดิม ไม่งั้นเลือกด่านล่าสุดที่เล่นได้
    this.select(findStage(WORLDS, data?.focus) ?? defaultStage(WORLDS, this.progress), false);

    const kb = this.input.keyboard;
    const step = (d: number) => this.select(stepStage(WORLDS, this.selection, d));
    const world = (d: number) => this.select(switchWorld(WORLDS, this.selection, this.selection.world + d));
    kb?.on('keydown-LEFT', () => step(-1));
    kb?.on('keydown-A', () => step(-1));
    kb?.on('keydown-RIGHT', () => step(1));
    kb?.on('keydown-D', () => step(1));
    kb?.on('keydown-UP', () => world(-1));
    kb?.on('keydown-W', () => world(-1));
    kb?.on('keydown-DOWN', () => world(1));
    kb?.on('keydown-S', () => world(1));
    kb?.on('keydown', (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= WORLDS.length) this.select(switchWorld(WORLDS, this.selection, n - 1));
    });
    kb?.on('keydown-ENTER', () => this.play());
    kb?.on('keydown-SPACE', () => this.play());
    kb?.once('keydown-ESC', () => this.scene.start(SceneKey.Title));
    kb?.once('keydown-G', () => {
      sfx.play('menu');
      this.scene.start(SceneKey.Gallery, { from: SceneKey.WorldMap });
    });
    // ล้างเซฟต้องกดยืนยันซ้ำ
    kb?.on('keydown-DELETE', () => this.resetSave());
  }

  /** เปลี่ยนด่านที่เลือก วาดโลกใหม่เมื่อเปลี่ยนโลก */
  private select(at: StageCursor, sound = true): void {
    if (sound && (at.world !== this.selection.world || at.stage !== this.selection.stage)) sfx.play('menu');
    this.selection = at;
    if (at.world !== this.shownWorld) this.drawWorld(at.world);
    const n = WORLDS[at.world].stages.length;
    const x = stageNodeX(at.stage, n);
    this.focusRing.setX(x);
    this.pin.setX(x);
    this.refreshInfo();
  }

  private play(): void {
    const stage = this.selectedStage;
    if (!stage.level || !isPlayable(stage, this.progress)) {
      sfx.play('deny');
      this.cameras.main.shake(120, 0.004);
      return;
    }
    sfx.play('menu');
    this.scene.start(SceneKey.Game, { level: stage.level });
  }

  private resetSave(): void {
    if (!this.confirmReset) {
      this.confirmReset = true;
      this.hint.setText('Press DEL again to erase progress').setColor(PALETTE.pink3);
      this.time.delayedCall(2500, () => {
        this.confirmReset = false;
        this.refreshInfo();
      });
      return;
    }
    this.progress.reset();
    this.scene.restart({ focus: undefined });
  }

  private refreshInfo(): void {
    const stage = this.selectedStage;
    const state = stageState(stage, this.progress);
    this.stageTitle.setText(stage.name ? `${stage.code}  ${stage.name}` : stage.code);
    this.stageStatus.setText(stage.boss ? `BOSS ${stage.boss} · ${STATUS_TEXT[state]}` : STATUS_TEXT[state]);
    this.stageStatus.setColor(state === 'locked' ? PALETTE.neutral3 : state === 'cleared' ? PALETTE.gold : PALETTE.highlight);
    let hint: string;
    if (!stage.level) hint = 'Coming soon: this stage is not playable yet';
    else if (isPlayable(stage, this.progress)) hint = `ENTER  Play ${stage.code}`;
    else hint = 'Locked: clear the previous stage';
    this.stageHint.setText(hint);
    if (!this.confirmReset) {
      this.hint
        .setText('LEFT/RIGHT stage  UP/DOWN world  ENTER play  G gallery  ESC title  DEL reset')
        .setColor(PALETTE.neutral3);
    }
  }

  private drawWorld(index: number): void {
    for (const o of this.worldLayer) o.destroy();
    this.worldLayer = [];
    this.shownWorld = index;
    const world = WORLDS[index];
    const keep = <T extends Phaser.GameObjects.GameObject>(o: T): T => {
      this.worldLayer.push(o);
      return o;
    };

    const bg = STAGE_SELECT_IMAGES[index];
    if (bg && this.textures.exists(bg.key)) {
      keep(this.add.image(0, 0, bg.key).setOrigin(0, 0).setDisplaySize(GAME_WIDTH, GAME_HEIGHT).setDepth(0));
    } else {
      keep(this.add.rectangle(0, MAP_TOP, GAME_WIDTH, MAP_BOTTOM - MAP_TOP, hex(FALLBACK_MAP_COLORS[index])).setOrigin(0, 0).setDepth(0));
      keep(this.add.rectangle(0, INFO_BOTTOM, GAME_WIDTH, 1, hex(PALETTE.neutral2)).setOrigin(0, 0).setDepth(0));
    }

    // หัวข้อโลกและยอด Spirit Shard ของโลก (/9 หรือ /6)
    keep(addHudText(this, MARGIN_X, 14, `WORLD ${String(world.index).padStart(2, '0')}`, PALETTE.gold, 1).setOrigin(0, 0).setDepth(3));
    keep(this.add.text(MARGIN_X, 26, world.name, textStyle(18)).setOrigin(0, 0).setDepth(3));
    const shards = worldShards(world, this.progress, SHARDS_PER_LEVEL);
    if (shards.total > 0) keep(
      addHudText(this, GAME_WIDTH - MARGIN_X, 22, `${shards.have}/${shards.total} SHARDS`, PALETTE.pink3, 1)
        .setOrigin(1, 0)
        .setDepth(3),
    );
    const gallery = unlockedGallery(this.progress, GALLERY_IMAGES).length;
    keep(
      this.add
        .text(GAME_WIDTH - MARGIN_X, 36, `Gallery ${gallery}/${GALLERY_IMAGES.length}`, textStyle(10, PALETTE.neutral4))
        .setOrigin(1, 0)
        .setDepth(3),
    );

    // เส้นทางเชื่อมด่าน: ช่วงที่ด่านปลายทางเปิดแล้วใช้สีทอง
    const n = world.stages.length;
    const path = keep(this.add.graphics().setDepth(1));
    for (let i = 0; i < n - 1; i += 1) {
      const x0 = stageNodeX(i, n);
      const x1 = stageNodeX(i + 1, n);
      const open = stageState(world.stages[i + 1], this.progress) !== 'locked';
      path.fillStyle(hex(PALETTE.outline), 1).fillRect(x0, STAGE_LAYOUT.pathY - 2, x1 - x0, 4);
      path.fillStyle(hex(open ? PALETTE.gold : PALETTE.neutral3), 1).fillRect(x0, STAGE_LAYOUT.pathY - 1, x1 - x0, 2);
    }

    world.stages.forEach((stage, i) => {
      const x = stageNodeX(i, n);
      const state = stageState(stage, this.progress);
      const node = keep(this.uiImage(x, STAGE_LAYOUT.pathY, `world_map_node_${state}`).setScale(2 * textureScale('ui')).setDepth(3));
      node.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
        const same = this.selection.world === index && this.selection.stage === i;
        if (same) this.play();
        else this.select({ world: index, stage: i });
      });
      // เลขด่านบนป้ายมืด
      keep(this.add.rectangle(x, STAGE_LAYOUT.labelY, 26, 12, hex(PALETTE.outline)).setDepth(3));
      keep(addHudText(this, x, STAGE_LAYOUT.labelY, stage.code, state === 'locked' ? PALETTE.neutral4 : PALETTE.highlight, 1).setOrigin(0.5).setDepth(4));
      // Spirit Shard 3 ช่องตาม slot ที่เก็บจริง
      shardSlots(stage, this.progress, world.shardsPerStage ?? SHARDS_PER_LEVEL).forEach((got, s, slots) => {
        const sx = x + (s - (slots.length - 1) / 2) * STAGE_LAYOUT.shardSpacing;
        keep(this.uiImage(sx, STAGE_LAYOUT.shardY, got ? 'stage_shard_collected' : 'stage_shard_empty').setDepth(3));
      });
    });

    this.worldButtons.forEach((b, i) => b.setState(i === index ? 'hover' : 'normal'));
  }

  private uiImage(x: number, y: number, frame: string): Phaser.GameObjects.Image {
    return fitDensity(this.add.image(x, y, atlasTextureFor(this.textures, 'ui', frame), frame));
  }
}
