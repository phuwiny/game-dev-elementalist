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
                for action in ('curious', 'cheer', 'surprise', 'worry', 'idle', 'cast'):
                    key = f'{atlas}_{name}_{action}'
                    with self.subTest(key=key):
                        clip = clips[key]
                        prefix = f'{name}_{action}_'
                        self.assertEqual((clip['atlas'], clip['prefix']), (atlas, prefix))
                        timing = {'idle': (6, 8, -1), 'cast': (8, 24, 0) if atlas == 'spirits' else (4, 12, 0)}.get(action, (6, 12, 0))
                        self.assertEqual((clip['frames'], clip['frameRate'], clip['repeat']), timing)
                        for i in range(clip['frames']):
                            frame = f'{prefix}{i:03d}'
                            rect = data[frame]['frame']
                            x, y = rect['x'], rect['y']
                            actual = sheet.crop((x, y, x + rect['w'], y + rect['h']))
                            source = ROOT / 'art/frames' / folder / f'{frame}.png'
                            with Image.open(source) as original:
                                self.assertTrue(actual == original.convert('RGBA'), frame)

    def test_effect_timing(self):
        clips = json.loads((ASSETS / 'animations.json').read_text(encoding='utf8'))
        for i, fps in enumerate((32, 32, 24), 1):
            slash = clips[f'fx_slash_{i}']
            self.assertEqual((slash['frames'], slash['frameRate']), (6, fps))
        for element in ('fire', 'water', 'wind', 'earth'):
            aura = clips[f'fx_element_switch_aura_{element}']
            self.assertEqual((aura['frames'], aura['frameRate']), (5, 20))
