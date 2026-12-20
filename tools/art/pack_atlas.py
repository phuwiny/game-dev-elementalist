"""Pack untrimmed RGBA frames deterministically into a Phaser JSON Hash atlas."""

from pathlib import Path
import argparse
import json
from PIL import Image


def _balance_rows(frames, placements, width, row_height):
    """Fit uniform-height art in the existing texture limit without trimming.

    Place the widest poses first, then pair medium poses to leave contiguous
    gaps for single small frames.
    Keep the ordinary alphabetical layout whenever it already fits.
    """
    rows = [2] * (2046 // (row_height + 2))
    groups = {}
    for name, (image, _, _) in zip(frames, placements):
        groups.setdefault(image.width, []).append((name, image))
    packed = []
    for w in sorted(groups, reverse=True):
        group = groups[w]
        batch = 2 if min(groups) < w < max(groups) else 1
        for start in range(0, len(group), batch):
            row = rows.index(min(rows))
            y = 2 + row * (row_height + 2)
            for name, image in group[start:start + batch]:
                x = rows[row]
                if x + w + 2 > width:
                    raise ValueError('Atlas exceeds 2048px height')
                frames[name]['frame'].update(x=x, y=y)
                packed.append((image, x, y))
                rows[row] += w + 2
    return packed, 2 + len(rows) * (row_height + 2)


def pack(frames_dir: Path, output: Path, width: int = 1024, *, by_height: bool = False) -> dict:
    paths = sorted(frames_dir.glob('*.png'))
    if by_height:
        def height(path):
            with Image.open(path) as source:
                return source.height
        paths.sort(key=height, reverse=True)
    if not paths:
        raise ValueError(f'No frames in {frames_dir}')
    if not 1 <= width <= 2048:
        raise ValueError('Atlas width must be 1..2048')
    frames, placements = {}, []
    x = y = 2
    row_height = 0
    for path in paths:
        with Image.open(path) as source:
            if source.mode != 'RGBA':
                raise ValueError(f'{path}: expected RGBA')
            image = source.copy()
        w, h = image.size
        if w + 4 > width:
            raise ValueError(f'{path}: frame exceeds atlas width')
        if x + w + 2 > width:
            x, y, row_height = 2, y + row_height + 2, 0
        frames[path.stem] = {
            'frame': {'x': x, 'y': y, 'w': w, 'h': h},
            'rotated': False, 'trimmed': False,
            'spriteSourceSize': {'x': 0, 'y': 0, 'w': w, 'h': h},
            'sourceSize': {'w': w, 'h': h},
            'pivot': {'x': 0.5, 'y': 1.0},
        }
        placements.append((image, x, y))
        x += w + 2
        row_height = max(row_height, h)
    height = y + row_height + 2
    if height > 2048:
        if row_height > 2044 or any(im.height != row_height for im, _, _ in placements):
            raise ValueError('Atlas exceeds 2048px height')
        placements, height = _balance_rows(frames, placements, width, row_height)
    atlas = Image.new('RGBA', (width, height))
    for image, x, y in placements:
        atlas.paste(image, (x, y))
    output.parent.mkdir(parents=True, exist_ok=True)
    atlas.save(output.with_suffix('.png'))
    data = {'frames': frames, 'meta': {
        'app': 'Elemental Spirit pack_atlas', 'version': '1',
        'image': output.with_suffix('.png').name, 'format': 'RGBA8888',
        'size': {'w': width, 'h': height}, 'scale': '1',
    }}
    output.with_suffix('.json').write_text(json.dumps(data, indent=2) + '\n', encoding='utf-8', newline='\n')
    return data


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('frames_dir', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--width', type=int, default=1024)
    parser.add_argument('--by-height', action='store_true', help='Group tall frames to reduce empty space')
    args = parser.parse_args()
    result = pack(args.frames_dir, args.output, args.width, by_height=args.by_height)
    print(f"Packed {len(result['frames'])} frames: {result['meta']['size']}")
