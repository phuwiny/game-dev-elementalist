"""Render the approved Amber Clearing layers into the World 1 asset slots."""
from pathlib import Path
from random import Random
from runpy import run_path

from PIL import ImageDraw

ROOT = Path(__file__).resolve().parents[3]
STUDY = ROOT / "art/previews/phase_c/2026-11-29_w1_bg_revision/build_study.py"


def render_world():
    study = run_path(str(STUDY))
    far = study["far"](False)
    mid = study["mid"](False)
    near = study["near"](False)
    boss = study["boss_far"]()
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

    # Finish the exposed shoulders of the heaviest trees with broken bark grain.
    def bark(draw, x, seed):
        span, base, lean = {
            63: (12, 321, -23),
            622: (17, 345, -46),
            1017: (15, 342, -29),
        }[seed]
        rng = Random(seed)
        for i in range(10):
            y = base - 13 - i * 6 + rng.randrange(-4, 5)
            s = x + (base - y) * lean // 250 + rng.randrange(-span // 2, span // 2)
            poly(draw, [(s, y), (s + 3, y - 8), (s + 4, y - 8), (s + 2, y + 2), (s + 1, y + 7)], 7)

    wrap(mid, bark, (63, 622, 1017))

    # The boss can move across nearly the whole visible texture as the camera
    # follows Aclaire. Keep the arch's light shallow and quiet on both turns.
    draw = ImageDraw.Draw(boss)
    foliage = study["foliage"]
    for x, y, length in ((49, 113, 26), (89, 87, 31), (122, 69, 28), (161, 53, 29)):
        poly(draw, [(x, y + 3), (x + 8, y), (x + length, y - 10), (x + length - 5, y - 5), (x + 12, y + 3)], 24)
    for x, y, width in ((82, 248, 32), (127, 231, 25), (171, 273, 47), (268, 259, 34), (325, 271, 31)):
        foliage(draw, x, y, width, 10, (1, 2, 1), x)

    layers = {"far": far, "mid": mid, "near": near, "boss_far": boss}
    return {name: study["finish_join"](layer) for name, layer in layers.items()}


if __name__ == "__main__":
    output = ROOT / "public/assets/backgrounds/w1"
    for layer, image in render_world().items():
        path = output / f"bg_w1_{layer}.png"
        image.save(path)
        print(path.relative_to(ROOT), image.size)
