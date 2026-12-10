import type Phaser from 'phaser';
import { onRenderScaleChanged, renderScale } from '../systems/Display';

/**
 * กล้องของหน้าเมนูและ HUD: วางของด้วยพิกัด logical 640×360 แล้วขยายเต็ม canvas (scale ตามจอ ปรับ zoom ใหม่เองเมื่อ scale เปลี่ยน)
 */
export function useUiCamera(scene: Phaser.Scene): Phaser.Cameras.Scene2D.Camera {
  const cam = scene.cameras.main.setOrigin(0, 0).setZoom(renderScale());
  onRenderScaleChanged(scene, (scale) => cam.setZoom(scale));
  return cam;
}
