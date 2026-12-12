"""Production packet checks: frame coverage, lossless packing and anchors."""
from pathlib import Path
import json
import hashlib
import unittest
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]


class MovementPacketTests(unittest.TestCase):
    def test_approved_movement_pixels(self):
        # Hash decoded RGBA so PNG encoder changes do not invalidate approved art.
        for name, count, digest in (
            ('idle', 12, '6c0a638026070af58b39c7169549695d12b1e211c4ff9ce5438c39c86e693c8e'),  # approved motion study
            ('run', 16, 'e8290f6ada10b5dc9367f0a954788a056add6c1474dcbe370ff7817cfdcf7f53'),  # Agile Sprint V3 A
        ):
            pixels = hashlib.sha256()
            for i in range(count):
                with Image.open(ROOT / f'art/frames/player/{name}_{i:03}.png') as frame:
                    pixels.update(frame.convert('RGBA').tobytes())
            self.assertEqual(digest, pixels.hexdigest(), name)

    def test_roundtrip_coverage_and_baseline(self):
        data=json.loads((ROOT/'public/assets/sprites/player/player.json').read_text())
        atlas=Image.open(ROOT/'public/assets/sprites/player/player.png').convert('RGBA')
        counts={'idle':12,'run':16,'jump_up':4,'jump_peak':4,'fall':6,'land':4}
        expected={f'{anim}_{i:03}' for anim,count in counts.items() for i in range(count)}
        self.assertTrue(expected.issubset(data['frames']))
        for name in sorted(expected):
            info = data['frames'][name]
            with self.subTest(frame=name):
                r=info['frame']; w,h=r['w'],r['h']
                self.assertFalse(info['trimmed'])
                self.assertFalse(info['rotated'])
                self.assertEqual({'w':w,'h':h},info['sourceSize'])
                self.assertEqual({'x':0,'y':0,'w':w,'h':h},info['spriteSourceSize'])
                self.assertEqual({'x':.5,'y':1.0},info['pivot'])
                frame=atlas.crop((r['x'],r['y'],r['x']+w,r['y']+h))
                source=Image.open(ROOT/f'art/frames/player/{name}.png').convert('RGBA')
                self.assertEqual(source.tobytes(),frame.tobytes())
                bottom = h
                if name.startswith('run_'):
                    # Two steps with four grounded and four airborne frames each.
                    bottom = (128, 128, 128, 128, 126, 121, 116, 122)[int(name[-3:]) % 8]
                self.assertEqual(bottom, frame.getbbox()[3])
                self.assertEqual((128 if name.startswith('run_') else 96,128),frame.size)

    def test_manifest_uses_approved_counts_and_timing(self):
        data=json.loads((ROOT/'public/assets/animations.json').read_text())
        expected={'idle':(12,6,-1),'run':(16,32,-1),'jump_up':(4,20,0),
                  'jump_peak':(4,20,0),'fall':(6,12,-1),'land':(4,24,0)}
        for anim,(count,fps,repeat) in expected.items():
            self.assertEqual({'atlas':'player','prefix':anim+'_','frames':count,'frameRate':fps,'repeat':repeat},data['player_idle_base' if anim == 'idle' else 'player_'+anim])


if __name__ == '__main__':
    unittest.main()
