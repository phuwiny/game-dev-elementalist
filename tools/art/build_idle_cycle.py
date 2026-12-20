"""Run after packing player.png. Reuse existing rectangles for the in-game Idle loop."""
import json
from pathlib import Path

ASSETS = Path(__file__).resolve().parents[2] / 'public/assets'
PREFIX = 'idle_cycle_'
FPS = 8
CUES = [(5, 'look'), (10, 'tilt'), (15, 'stretch'), (30, 'yawn')]


def timeline():
    # Resample the original 12-frame, two-second breathing cycle at 8 fps.
    names = []
    for second, pose in CUES:
        gap = second * FPS - len(names)
        names.extend(f'idle_{i * 6 // FPS % 12:03}' for i in range(gap))
        names.extend(f'idle_{pose}_{i:03}' for i in range(10))
    names.extend(f'idle_{i * 6 // FPS:03}' for i in range(32 * FPS - len(names)))
    return names


def build():
    atlas = ASSETS / 'sprites/player/player.json'
    config = ASSETS / 'animations.json'
    data = json.loads(atlas.read_text(encoding='utf8'))
    animations = json.loads(config.read_text(encoding='utf8'))
    frames = {k: v for k, v in data['frames'].items() if not k.startswith(PREFIX)}
    sequence = timeline()
    for i, name in enumerate(sequence):
        frames[f'{PREFIX}{i:03}'] = frames[name]
    data['frames'] = frames
    animations.setdefault('player_idle_base', animations['player_idle'])
    animations['player_idle'] = dict(atlas='player', prefix=PREFIX, frames=len(sequence),
                                     frameRate=FPS, repeat=-1)
    for path, obj in [(atlas, data), (config, animations)]:
        path.write_text(json.dumps(obj, ensure_ascii=False, indent=2) + '\n',
                        encoding='utf8', newline='\n')


if __name__ == '__main__':
    build()
