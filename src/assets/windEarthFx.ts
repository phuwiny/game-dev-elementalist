import Phaser from 'phaser';

/** A short pulse at a fixed point, or a glow attached to the lifetime of a moving sprite. */
export function magicGlow(scene: Phaser.Scene, x: number, y: number, radius: number, color: number,
  target: Phaser.GameObjects.Sprite | number): void {
  const light = scene.add.graphics().setPosition(x, y).setDepth(8);
  light.fillStyle(color, 0.055);
  for (let i = 1; i <= 12; i++) light.fillCircle(0, 0, radius * i / 12);
  if (typeof target === 'number') {
    scene.tweens.add({ targets: light, alpha: 0, duration: target, onComplete: () => light.destroy() });
    return;
  }

  const follow = () => {
    light.setPosition(target.x, target.y);
    light.setAlpha(target.alpha);
    light.setScale(1 + Math.sin(scene.time.now * 0.009) * 0.2);
  };
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, follow);
  target.once(Phaser.GameObjects.Events.DESTROY, () => {
    scene.events.off(Phaser.Scenes.Events.POST_UPDATE, follow);
    light.destroy();
  });
}
