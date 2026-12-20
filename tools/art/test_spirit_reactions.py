import json
import unittest
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / 'public/assets'


class SpiritReactions(unittest.TestCase):
    def test_companion_frames(self):
        clips = json.loads((ASSETS / 'animations.json').read_text(encoding='utf8'))
        for folder, atlas, names in [
            ('spirits', 'spirits', ('burnil', 'wata')),
            ('spirits/hd', 'spirits_hd', ('valvaliz', 'eathy')),
        ]:
            path = ASSETS / 'sprites' / folder / 'spirits'
            data = json.loads(path.with_suffix('.json').read_text(encoding='utf8'))['frames']
            sheet = Image.open(path.with_suffix('.png')).convert('RGBA')
            for name in names:
                fire = name == 'burnil'
                directory = '2026-12-19_burnil' if fire else '2026-12-19_living_spirits_v4'
                source = ROOT / 'art/previews' / directory / f'2026-12-19_{name}_sheet.png'
                approved = Image.open(source).convert('RGBA')
                new = {'idle': 8 if fire else 12, 'fly': 8, 'brake': 10 if fire else 12,
                       'turn': 5 if fire else 7, 'reply': 12 if fire else 16, 'blink': 1}
                idle_fps = {'burnil': 8, 'wata': 10, 'valvaliz': 12, 'eathy': 11}[name]
                n = 0
                for action in (*new, 'curious', 'cheer', 'surprise', 'worry', 'cast', 'icon'):
                    key = f'{atlas}_{name}_{action}'
                    with self.subTest(key=key):
                        count = new.get(action, {'icon': 1, 'cast': 8}.get(action, 6))
                        if action != 'icon':
                            clip = clips[key]
                            self.assertEqual((clip['atlas'], clip['prefix']), (atlas, f'{name}_{action}_'))
                            self.assertEqual(clip['frames'], count)
                            self.assertEqual(clip['repeat'], -1 if action in ('idle', 'fly') else 0)
                            if action == 'idle' or action not in new:
                                self.assertEqual(clip['frameRate'], {'idle': idle_fps, 'cast': 24}.get(action, 12))
                        for i in range(count):
                            frame = f'{name}_icon' if action == 'icon' else f'{name}_{action}_{i:03d}'
                            rect = data[frame]['frame']
                            self.assertEqual((rect['w'], rect['h']), (96, 96))
                            self.assertEqual(data[frame]['pivot'], {'x': .5, 'y': .5})
                            x, y = rect['x'], rect['y']
                            actual = sheet.crop((x, y, x + 96, y + 96))
                            if action in new:
                                u, v = n % 8 * 96, n // 8 * 96
                                self.assertEqual(actual.tobytes(), approved.crop((u, v, u+96, v+96)).tobytes(), frame)
                                n += 1
                            else:
                                # Compare the packed pixels directly to the original nearest-neighbour samples.
                                with Image.open(ROOT / 'art/frames' / folder / f'{frame}.png') as original:
                                    samples = [(2*j + 1) * original.width // 192 for j in range(96)]
                                    pixels = original.convert('RGBA').load()
                                    expected = [pixels[u, v] for v in samples for u in samples]
                                    self.assertTrue(list(actual.get_flattened_data()) == expected, frame)
                self.assertEqual(n, 44 if fire else 56)

    def test_effect_timing(self):
        clips = json.loads((ASSETS / 'animations.json').read_text(encoding='utf8'))
        for i, fps in enumerate((32, 32, 24), 1):
            slash = clips[f'fx_slash_{i}']
            self.assertEqual((slash['frames'], slash['frameRate']), (6, fps))
        for element in ('fire', 'water', 'wind', 'earth'):
            aura = clips[f'fx_element_switch_aura_{element}']
            self.assertEqual((aura['frames'], aura['frameRate']), (5, 20))
