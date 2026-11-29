"""Render the approved Amber Clearing layers into the World 1 asset slots."""
from pathlib import Path
from random import Random
from runpy import run_path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[3]
STUDY = ROOT / "art/previews/phase_c/2026-11-29_w1_bg_revision/build_study.py"


def soften_layer(layer, radius):
    # Sample across the scroll seam and filter premultiplied color at cutouts.
    pad = 8
    width, height = layer.size
    padded = Image.new("RGBA", (width + 2 * pad, height))
    padded.paste(layer.crop((width - pad, 0, width, height)), (0, 0))
    padded.paste(layer, (pad, 0))
    padded.paste(layer.crop((0, 0, pad, height)), (width + pad, 0))
    bands = [band.filter(ImageFilter.GaussianBlur(radius))
             for band in padded.convert("RGBa").split()]
    soft = Image.merge("RGBa", bands).convert("RGBA").crop((pad, 0, pad + width, height))
    colors = sorted({pixel[:3] for pixel in layer.get_flattened_data() if pixel[3]})
    palette = Image.new("P", (1, 1))
    palette.putpalette(bytes(channel for color in colors + [colors[0]] * (256 - len(colors))
                             for channel in color))
    result = soft.convert("RGB").quantize(palette=palette, dither=Image.Dither.NONE).convert("RGBA")
    mask = soft.getchannel("A").point(lambda alpha: 255 if alpha >= 128 else 0)
    return Image.composite(result, Image.new("RGBA", layer.size), mask)


def render_world():
    study = run_path(str(STUDY))
    far = study["far"](False)
    mid = Image.open(ROOT / "art/source/2026-11-29_mid_assets/2026-11-29_mid.png").convert("RGBA")
    near = Image.open(ROOT / "art/source/2026-11-29_near_assets/2026-11-29_near.png").convert("RGBA")
    boss = Image.open(ROOT / "art/source/2026-11-29_bramble_hollow/2026-11-29_boss_far.png").convert("RGBA")
    poly = study["poly"]
    wrap = study["wrap"]

    # Sandstone and treetops emerge through the lower bands of evening haze.
    def valley_haze(draw, x, seed):
        rng = Random(seed)
        for i in range(4):
            y = 234 + i * 19 + rng.randrange(-4, 5)
            length = rng.randrange(43, 87)
            offset = x + rng.randrange(-18, 18)
            poly(draw, [
                (offset, y + 3), (offset + length // 4, y + 2),
                (offset + length * 3 // 4, y), (offset + length, y),
                (offset + length * 3 // 4 + 5, y + 2),
                (offset + length // 3, y + 4), (offset + 11, y + 4),
            ], 8)

    wrap(far, valley_haze, (14, 156, 311, 509))
    draw = ImageDraw.Draw(far)
    # Break up the bright disk with low cloud so two halves at the wrap read
    # as one sunset, without a hard white outline at both sides of the screen.
    pixels = far.load()
    cream, peach = ((242, 239, 230, 255), (245, 208, 169, 255))
    for y in range(94, 155):
        for x in range(176, 237):
            outside_core = (x - 204) ** 2 + (y - 120) ** 2 > 25 ** 2
            cloud = 128 + (x - 176) // 14 <= y <= 139 + (x - 176) // 18
            if pixels[x, y] == cream and (cloud or (outside_core and (x + y) % 2 == 0)):
                pixels[x, y] = peach
    for x, y, length in ((152, 125, 28), (231, 141, 31), (174, 153, 44), (264, 156, 28)):
        poly(draw, [(x, y + 1), (x + 7, y), (x + length, y), (x + length - 4, y + 1)], 27)
    # The sides of the distant tower and broken span turn away from the sun.
    poly(draw, [(496, 144), (499, 146), (501, 164), (497, 164)], 3)
    poly(draw, [(483, 180), (487, 173), (489, 174), (489, 214), (486, 216), (486, 184)], 3)
    poly(draw, [(113, 274), (117, 274), (118, 286), (114, 286)], 3)

    layers = {"far": far, "mid": mid, "near": near, "boss_far": boss}
    radii = {"far": 1.25, "mid": 1.4, "near": 0.8, "boss_far": 1.2}
    return {name: study["finish_join"](soften_layer(layer, radii[name]))
            for name, layer in layers.items()}


if __name__ == "__main__":
    output = ROOT / "public/assets/backgrounds/w1"
    for layer, image in render_world().items():
        path = output / f"bg_w1_{layer}.png"
        image.save(path)
        print(path.relative_to(ROOT), image.size)
