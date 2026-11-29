"""Compose two Ember Woods background studies with in-game art."""
from pathlib import Path
from random import Random
from math import cos, sin, pi
from io import BytesIO
from subprocess import check_output
from xml.etree import ElementTree as ET

from PIL import Image, ImageDraw, ImageFont, ImageOps

OUT = Path(__file__).resolve().parent
ROOT = OUT.parents[3]
ASSETS = ROOT / "public/assets"
FRAMES = ROOT / "art/frames"
SIZE = (640, 360)
P = (ROOT / "art/palette/master_palette.hex").read_text().split()
NEAREST = Image.Resampling.NEAREST


def poly(draw, points, color):
    draw.polygon(points, fill=P[color])


def wrap(layer, paint, anchors):
    """Draw each feature once in world space, with copies across the period."""
    draw = ImageDraw.Draw(layer)
    for anchor in anchors:
        for shift in (-layer.width, 0, layer.width):
            paint(draw, anchor + shift, anchor)


def ridge(layer, knots, color, seed, rough=3):
    """Closed skyline with gradual turns and stepped rock silhouettes."""
    rng = Random(seed)
    width = layer.width
    profile = []
    for x in range(0, width, 4):
        index = next(i for i in range(len(knots) - 1) if knots[i][0] <= x < knots[i + 1][0])
        left, right = knots[index:index + 2]
        t = (x - left[0]) / (right[0] - left[0])
        y = int(left[1] + (right[1] - left[1]) * t) + rng.randrange(-rough, rough + 1)
        if x < 8 or x >= width - 8:
            y = knots[0][1]
        profile.extend([(x, y), (x + 3, y)])
    poly(ImageDraw.Draw(layer), [(0, 359), *profile, (width - 1, 359)], color)


def sky(layer, hollow):
    draw = ImageDraw.Draw(layer)
    upper, middle, light = (3, 8, 9) if hollow else (4, 9, 8)
    bands = (46, 150) if hollow else (34, 174)
    for x in range(640):
        phase = 2 * pi * x / 639
        y1 = bands[0] + int(10 * cos(phase) + 4 * cos(3 * phase))
        y2 = bands[1] + int(12 * cos(phase - .35))
        draw.line((x, 0, x, y1), fill=P[upper])
        draw.line((x, y1 + 1, x, y2), fill=P[middle])
        draw.line((x, y2 + 1, x, 359), fill=P[light])
        if 7 < x < 632:
            for y in range(y1 - 7, y1 + 8):
                if ((x % 2) * 2 + y % 2) < (y - y1 + 8) // 4:
                    draw.point((x, y), fill=P[middle])
    rng = Random(409 if hollow else 511)
    for x, y, length in ((75, 101, 124), (250, 69, 89), (442, 104, 116), (520, 129, 73), (175, 132, 173), (350, 146, 180)):
        if hollow:
            y += 12
        for n in range(5):
            a = x + rng.randrange(-25, 30)
            b = x + length + rng.randrange(-24, 20)
            yy = y + n * rng.randrange(2, 6)
            poly(draw, [(a, yy + 2), (a + 21, yy), (b - 30, yy - 1), (b, yy), (b - 38, yy + 2), (a + 56, yy + 3)], 9 if hollow else 8)
    if not hollow:
        draw.ellipse((169, 87, 243, 161), fill=P[9])
        draw.ellipse((176, 94, 236, 154), fill=P[5])
        for x, y, w in ((162, 139, 65), (190, 146, 70), (206, 154, 34)):
            poly(draw, [(x, y + 2), (x + 13, y), (x + w, y), (x + w - 24, y + 3)], 8)


def aqueduct(draw, x, y, scale, color, rim, broken=False):
    def points(values):
        return [(x + int(a * scale), y + int(b * scale)) for a, b in values]

    poly(draw, points([(0, 32), (0, 1), (14, 1), (14, 5), (31, 4), (41, 6), (79, 6), (95, 2), (114, 4), (123, 0), (123, 87), (111, 87), (111, 36), (107, 27), (98, 23), (90, 27), (86, 37), (86, 89), (73, 89), (73, 39), (69, 30), (59, 25), (50, 30), (46, 40), (46, 85), (34, 85), (34, 38), (30, 29), (22, 25), (14, 30), (12, 40), (12, 80), (0, 80)]), color)
    draw.line(points([(2, 9), (32, 11), (71, 12), (107, 9), (121, 8)]), fill=P[rim], width=max(1, int(scale * 2)))
    for left, right, top in ((1, 10, 27), (35, 45, 41), (74, 84, 43), (112, 122, 38)):
        draw.line(points([(left + 2, top), (left + 1, top + 28), (left + 1, top + 44)]), fill=P[rim])
        for height in range(top + 6, min(top + 46, 78), 7):
            draw.line(points([(left + 1, height), (right - 2 - height % 3, height)]), fill=P[rim])
    if not broken:
        poly(draw, points([(88, 6), (88, -23), (94, -23), (95, -30), (100, -30), (100, -25), (107, -25), (108, -34), (115, -31), (116, -21), (120, -22), (122, 9)]), color)
        draw.line(points([(98, -17), (98, -9)]), fill=P[rim], width=1)


def conifer(draw, x, y, height, color, tilt=0):
    top = x + tilt
    points = [(top, y - height)]
    for i in range(1, 5):
        yy = y - height + (height * i) // 5
        px = top - tilt * i // 5
        points.extend([(px - i * height // 19, yy + height // 7), (px - i * height // 27, yy + height // 7)])
    points.append((x - height // 5, y))
    points.append((x + height // 4, y))
    for i in range(4, 0, -1):
        yy = y - height + (height * i) // 5
        px = top - tilt * i // 5
        points.extend([(px + i * height // 25, yy + height // 7), (px + i * height // 19, yy + height // 7)])
    poly(draw, points, color)


def foliage(draw, x, y, rx, ry, ramp, seed, detail=True):
    """Use one contiguous canopy with asymmetrical overlapping leaf clusters."""
    rng = Random(seed)
    shape = []
    profile = (1, .89, .97, 1, .99, .79, .92, .94, .82, .99)
    for k in range(52 if detail else 28):
        angle = 2 * pi * k / (52 if detail else 28)
        bump = profile[k % len(profile)] * rng.uniform(.89, 1.1)
        shape.append((int(x + cos(angle) * rx * bump), int(y + sin(angle) * ry * bump)))
    poly(draw, shape, ramp[0])
    for k in range(21 if detail else 5):
        dx, dy = rng.uniform(-.72, .72), rng.uniform(-.72, .55)
        xx, yy = x + int(dx * rx), y + int(dy * ry)
        a = max(2, int(rx * rng.uniform(.08, .23)))
        b = max(2, int(ry * rng.uniform(.10, .28)))
        if ((xx - x) / rx) ** 2 + ((yy - y) / ry) ** 2 > .7:
            continue
        color = ramp[2] if dy < -.32 and k % 4 == 0 else ramp[1]
        poly(draw, [(xx - a, yy + 1), (xx - a + 1, yy - 1), (xx - a // 2, yy - 2), (xx - a // 3, yy - b), (xx, yy - b + 1), (xx + a // 4, yy - b - 1), (xx + a // 2, yy - 1), (xx + a, yy), (xx + a - 2, yy + 2), (xx + a // 2, yy + b), (xx, yy + b - 1), (xx - a // 2, yy + b)], color)
        if detail and a > 4 and dy < -.12 and k % 3 == 0:
            draw.line((xx - a // 3, yy - b, xx, yy - b), fill=P[ramp[2]])


def far(hollow):
    layer = Image.new("RGBA", SIZE)
    sky(layer, hollow)
    height = 11 if hollow else 0
    ridge(layer, [(0, 182), (50, 169), (92, 159), (139, 177), (194, 191), (253, 171), (285, 171), (329, 142), (357, 150), (381, 127), (439, 158), (470, 159), (548, 134), (605, 162), (639 + 1, 182)], 8 if hollow else 9, 66)
    draw = ImageDraw.Draw(layer)
    poly(draw, [(276, 185), (294, 176), (299, 172), (309, 168), (313, 160), (327, 151), (320, 161), (324, 163), (310, 173), (311, 177), (294, 183)], 9 if hollow else 8)
    poly(draw, [(343, 159), (356, 149), (365, 148), (379, 129), (388, 137), (380, 139), (380, 145), (368, 145), (364, 153), (351, 153)], 9 if hollow else 8)
    poly(draw, [(489, 173), (510, 162), (523, 153), (525, 149), (548, 137), (538, 148), (529, 150), (525, 157), (516, 158), (515, 162), (507, 164)], 9 if hollow else 8)
    ridge(layer, [(0, 223), (57, 204), (103, 192), (148, 213), (225, 225), (283, 207), (339, 198), (377, 211), (432, 177 + height), (455, 158 + height), (493, 167 + height), (544, 197), (583, 209), (640, 223)], 7 if hollow else 8, 18)
    draw = ImageDraw.Draw(layer)
    aqueduct(draw, 287 if hollow else 425, 185 if hollow else 161, .69 if hollow else .62, 3 if hollow else 7, 8)
    aqueduct(draw, 60 if hollow else 92, 210 if hollow else 222, 1.07, 7, 8, True)

    def grove(d, x, seed):
        rng = Random(seed + 233 + height)
        for _ in range(13):
            dx = rng.randrange(-24, 28)
            y = rng.randrange(235, 274) + int(13 * cos(2 * pi * (seed / 640 - .34)))
            h = rng.randrange(15, 53)
            if rng.randrange(3) == 0:
                conifer(d, x + dx, y, h, 7 if hollow else 8, rng.randrange(-4, 5))
            else:
                foliage(d, x + dx, y - h // 2, rng.randrange(9, 23), h // 2, (7, 8, 8) if hollow else (8, 9, 9), seed + dx, False)

    wrap(layer, grove, (36, 172, 262, 350, 420, 545, 615))
    ridge(layer, [(0, 284), (78, 269), (133, 270), (188, 279), (252, 267), (305, 262), (361, 255), (423, 244), (475, 268), (551, 260), (609, 275), (640, 284)], 7 if hollow else 8, 31)

    def foreground_grove(d, x, seed):
        rng = Random(seed * 7 + 15)
        for _ in range(7):
            dx = rng.randrange(-34, 35)
            y = rng.randrange(279, 316)
            rx, ry = rng.randrange(11, 27), rng.randrange(8, 23)
            ramp = (7, 8, 8) if hollow else (7, 8, 9)
            if rng.randrange(5) == 0:
                conifer(d, x + dx, y + 4, ry * 3, 7, rng.randrange(-5, 5))
            else:
                foliage(d, x + dx, y, rx, ry, ramp, seed + dx, False)

    wrap(layer, foreground_grove, (36, 115, 219, 310, 406, 512, 571, 615))
    # Long, interrupted bands of haze sit between the foothills.
    for x, y, length in ((21, 263, 85), (149, 268, 109), (284, 279, 75), (376, 264, 81), (499, 284, 89)):
        color = 8 if hollow else 9
        draw = ImageDraw.Draw(layer)
        poly(draw, [(x, y + 2), (x + 17, y + 1), (x + 29, y), (x + length, y - 1), (x + length - 14, y + 1), (x + length - 43, y + 2), (x + 22, y + 3)], color)
        draw.line((x + 22, y + 6, x + length - 16, y + 5), fill=P[color])
    ridge(layer, [(0, 340), (90, 329), (177, 308), (257, 324), (341, 312), (420, 337), (514, 313), (573, 332), (640, 340)], 6 if hollow else 7, 7, 1)
    return layer


# x, canopy y, lean, canopy half-width, trunk half-width, ground
AMBER_TREES = (
    (63, 143, -23, 60, 16, 321), (277, 158, 33, 36, 8, 329),
    (622, 111, -46, 68, 18, 345), (781, 147, 18, 43, 10, 315),
    (1017, 130, -29, 73, 15, 342), (1152, 179, 35, 32, 7, 310),
)
HOLLOW_TREES = (
    (84, 122, -18, 73, 23, 350), (199, 162, 33, 36, 8, 323),
    (599, 118, 30, 74, 20, 339), (711, 163, -55, 53, 13, 332),
    (940, 135, 20, 58, 12, 332), (1172, 116, -32, 74, 19, 351),
)
AMBER_STONE = ((141, 217, 24, 310, 1), (168, 248, 22, 326, 2), (501, 259, 26, 324, 0), (901, 243, 16, 330, 1), (933, 268, 23, 333, 0), (1099, 208, 25, 327, 2))
HOLLOW_STONE = ((139, 228, 25, 329, 2), (327, 249, 19, 307, 0), (549, 221, 27, 336, 1), (755, 247, 27, 328, 2), (1093, 255, 19, 311, 0), (1222, 213, 24, 334, 1))


def tree(draw, x, y, lean, rx, width, ground, seed, dark):
    end = x + lean
    h = ground - y
    colors = (1, 6, 7) if dark else (6, 7, 8)
    roots = [(x - width * 3, ground + 17), (x - width * 2, ground + 4), (x - width, ground - 15)]
    spine = [(x - width, ground - 41), (x + lean // 3 - width, y + h // 2), (end - width // 2, y + 29), (end - 3, y - 4), (end + 5, y - 6), (end + width // 2, y + 36), (x + lean // 2 + width, y + h // 2), (x + width, ground - 21), (x + width * 2, ground + 5), (x + width * 3, ground + 13), (x + width, ground + 9), (x + width // 2, ground + 17), (x - width // 2, ground + 8)]
    poly(draw, roots + spine, colors[0])
    poly(draw, [(x - width * 2, ground + 7), (x - width, ground - 16), (x - width + 2, ground - 39), (x + lean // 3 - width + 3, y + h // 2), (end - width // 2 + 3, y + 23), (end - 1, y + 9), (end + 1, y + 24), (x + lean // 2 - 3, y + h // 2), (x + width // 3, ground - 28), (x - width + 4, ground - 10)], colors[1])
    draw.line([(end - 2, y + 14), (end - width // 2 + 1, y + 32), (x + lean // 3 - width + 2, y + h // 2), (x - width + 1, ground - 34)], fill=P[colors[2]], width=1)
    rng = Random(seed)
    for _ in range(width + 5):
        t = rng.uniform(.43, .88)
        yy = int(y + t * h)
        xx = x + int(lean * (1 - t) * .75) + rng.randrange(-width // 3, width // 3 + 1)
        draw.line([(xx, yy), (xx - 1, yy + 4), (xx + 1, yy + rng.randrange(6, 15))], fill=P[colors[rng.randrange(2)]])
    branch_style = (seed + width) % 3
    branches = (
        ((-1, 33), (1, 41), (-1, 58)),
        ((-1, 48), (1, 28), (1, 68)),
        ((-1, 50), (1, 35), (-1, 71)),
    )[branch_style]
    for side, rise in branches:
        bx = end + side * (rx * (64 + rng.randrange(21)) // 100)
        by = y + rng.randrange(-5, 22)
        poly(draw, [(end - 2, y + rise + 17), (end + side * rx // 3, y + rise - 2), (bx, by + 5), (bx + side * 6, by - 5), (end + side * (rx // 3 + 2), y + rise + 4), (end + 5, y + rise + 25)], colors[0])
        draw.line([(end, y + rise + 16), (end + side * rx // 3, y + rise - 1), (bx, by + 5)], fill=P[colors[1]])
    canopy = (
        ((0, -5, .60), (-.51, 11, .46), (.56, 14, .42), (-.28, 23, .35), (.31, 4, .28)),
        ((-.21, 0, .54), (-.57, 23, .37), (.56, 24, .45), (.24, 36, .33), (.51, -3, .36)),
        ((-.36, 1, .63), (-.16, 20, .43), (.51, 28, .48), (.12, 9, .52), (-.73, 29, .26)),
    )[branch_style]
    for index, (dx, dy, scale) in enumerate(canopy):
        ramp = (10, 7, 11) if dark else (7, 11, 8)
        if index in (2, 3):
            ramp = (6, 10, 7) if dark else (6, 7, 11)
        foliage(draw, end + int(dx * rx), y + dy, int(rx * scale), rng.randrange(14, 24), ramp, seed + dy)


def pillar(draw, x, y, w, ground, style, dark):
    shadow, face, rim = (1, 2, 3) if dark else (2, 3, 7)
    lean = (0, -6, 4)[style]
    poly(draw, [(x - 3, ground), (x, y + 11), (x + lean - 3, y + 9), (x + lean - 3, y + 4), (x + lean + 6, y), (x + lean + 11, y + 3), (x + lean + w - 7, y + 2), (x + lean + w, y + 10), (x + w - 3, ground + 5)], shadow)
    poly(draw, [(x + 2, ground - 4), (x + lean + 2, y + 11), (x + lean + w - 8, y + 10), (x + w - 9, ground - 3)], face)
    draw.line((x + lean + 3, y + 5, x + lean + w - 6, y + 6), fill=P[rim], width=2)
    rng = Random(x % 1280 + y)
    for yy in range(y + 19, ground - 6, 9 + style * 2):
        xx = x + int(lean * (ground - yy) / (ground - y))
        split = xx + rng.randrange(5, w - 5)
        draw.line((xx + 2, yy, xx + w - 5, yy + rng.randrange(-2, 2)), fill=P[shadow])
        draw.line((split, yy - 4, split - 1, yy), fill=P[shadow])
        draw.line((xx + 3, yy + 2, split - 2, yy + 2), fill=P[rim])
    if style == 2:
        draw.line([(x + w - 3, y + 10), (x + w - 6, y + 23), (x + w - 4, y + 34), (x + w - 10, y + 43)], fill=P[shadow], width=2)
    foliage(draw, x + w // 3, y + 7, w // 2 + 3, 5, (1, 6, 7), x % 1280)


def mid(hollow):
    layer = Image.new("RGBA", (1280, 360))
    trees = {entry[0]: entry[1:] for entry in (HOLLOW_TREES if hollow else AMBER_TREES)}
    stone = {entry[0]: entry[1:] for entry in (HOLLOW_STONE if hollow else AMBER_STONE)}
    wrap(layer, lambda d, x, seed: tree(d, x, *trees[seed], seed, hollow), trees)
    wrap(layer, lambda d, x, seed: pillar(d, x, *stone[seed], hollow), stone)

    def undergrowth(draw, x, seed):
        rng = Random(seed)
        for _ in range(9):
            dx = rng.randrange(-26, 29)
            foliage(draw, x + dx, rng.randrange(302, 353), rng.randrange(10, 26), rng.randrange(7, 16), (1, 6, 7) if hollow else (6, 7, 7), seed + dx, False)

    wrap(layer, undergrowth, (48, 153, 251, 343, 557, 669, 756, 865, 948, 1051, 1165, 1254))
    return layer


def near(hollow):
    layer = Image.new("RGBA", (1280, 360))
    clusters = {
        48: (321, 48), 224: (345, 62), 337: (351, 59), 415: (337, 49),
        596: (342, 87), 758: (308, 65),
        985: (335, 72), 1133: (351, 43), 1272: (335, 50),
    }

    def roots(draw, x, seed):
        y, r = clusters[seed]
        rng = Random(seed + int(hollow) * 8)
        for k in range(3):
            a = x + rng.randrange(-r // 2, r // 2)
            side = -1 if k % 2 else 1
            yy = y + k * 5
            tip = a + side * (r // 2 + k * 7)
            poly(draw, [(a - 15, 359), (a - 11, yy + 10), (a, yy), (a + side * r // 4, yy - 8), (tip, yy - 1), (a + side * r // 6, yy + 2), (a + 7, yy + 11), (a + 16, 359)], 1)
            draw.line([(a - 10, min(359, yy + 10)), (a, yy + 3), (a + side * r // 4, yy - 6), (tip - side * 4, yy - 1)], fill=P[6], width=2)
            foliage(draw, a + side * r // 3, yy + 4, r // 3, 12, (1, 6, 10) if hollow else (1, 6, 7), seed + k * 33)
        for k in range(3):
            foliage(draw, x - r // 2 + k * r // 3, y + 28 + k * 2, r // 3, 15, (1, 2, 6), seed + k)

    wrap(layer, roots, clusters)
    return layer


def boss_far():
    layer = Image.new("RGBA", SIZE, P[1])
    ridge(layer, [(0, 194), (67, 185), (131, 155), (203, 133), (249, 143), (294, 169), (363, 224), (468, 247), (550, 222), (640, 194)], 2, 513, 1)
    draw = ImageDraw.Draw(layer)
    # Depth in the hollow comes from receding arches and off-center light.
    poly(draw, [(37, 149), (118, 93), (154, 74), (199, 66), (234, 76), (260, 96), (276, 128), (263, 147), (249, 118), (224, 97), (189, 91), (149, 103), (100, 140)], 6)
    poly(draw, [(41, 131), (113, 85), (170, 63), (198, 61), (219, 65), (208, 69), (169, 68), (129, 82), (89, 105)], 10)
    for x, bend, y, w in ((67, 64, 80, 18), (130, 39, 110, 17), (250, -38, 91, 20), (304, -59, 63, 23), (461, -15, 89, 13), (544, -40, 59, 18)):
        poly(draw, [(x - w * 2, 295), (x - w, 264), (x - w, 187), (x + bend // 2 - w, 125), (x + bend, y), (x + bend + w, y - 4), (x + bend // 2 + w, 133), (x + w, 206), (x + w, 261), (x + w * 2, 298)], 2 if x > 380 else 1)
        if x <= 380:
            draw.line([(x + bend, y + 3), (x + bend // 2 - w + 3, 129), (x - w + 3, 187), (x - w + 3, 243)], fill=P[6], width=3)
    ridge(layer, [(0, 298), (89, 289), (171, 265), (252, 284), (327, 287), (450, 262), (530, 274), (640, 298)], 2, 76, 2)
    draw = ImageDraw.Draw(layer)
    poly(draw, [(0, 68), (52, 56), (93, 30), (155, 6), (217, 0), (351, 0), (398, 14), (455, 42), (497, 57), (551, 66), (600, 69), (639, 68), (639, 114), (605, 112), (560, 108), (520, 96), (456, 65), (391, 39), (345, 28), (283, 20), (211, 24), (158, 37), (99, 64), (56, 91), (0, 114)], 0)
    poly(draw, [(18, 99), (76, 69), (132, 40), (184, 23), (229, 18), (258, 20), (210, 27), (150, 43), (113, 61), (76, 83), (29, 106)], 6)
    poly(draw, [(43, 90), (104, 58), (156, 39), (211, 25), (238, 22), (213, 29), (149, 46), (105, 63), (65, 85)], 10)

    def side_tree(d, x, seed):
        # The buttressed trunk crosses the left/right boundary.
        poly(d, [(x - 74, 357), (x - 43, 312), (x - 27, 269), (x - 21, 199), (x - 30, 146), (x - 53, 100), (x - 65, 63), (x - 45, 76), (x - 14, 112), (x + 4, 157), (x + 18, 118), (x + 38, 91), (x + 81, 57), (x + 112, 45), (x + 99, 66), (x + 64, 94), (x + 42, 129), (x + 29, 165), (x + 18, 220), (x + 24, 276), (x + 50, 322), (x + 83, 359)], 0)
        for seam in (-1, 1):
            poly(d, [(x + seam * 10, 334), (x + seam * 19, 271), (x + seam * 14, 215), (x + seam * 22, 163), (x + seam * 33, 140), (x + seam * 24, 188), (x + seam * 20, 244), (x + seam * 31, 302), (x + seam * 46, 340)], 1)
        d.line([(x + 28, 157), (x + 48, 110), (x + 69, 85), (x + 91, 69)], fill=P[6], width=2)
        for points in (
            [(2, 321), (13, 288), (10, 253), (15, 225), (14, 208)],
            [(10, 201), (16, 174), (27, 150), (45, 114), (52, 108)],
            [(18, 280), (23, 307), (35, 324), (43, 330)],
            [(35, 151), (49, 123), (57, 117), (65, 104), (87, 90)],
            [(-59, 326), (-33, 282), (-30, 251), (-27, 229)],
            [(-24, 209), (-24, 194), (-31, 153), (-36, 144)],
        ):
            d.line([(x + a, b) for a, b in points], fill=P[2], width=1)

    wrap(layer, side_tree, (0,))
    # Carve the arch into angled grain and leave the right bay in shadow.
    for i in range(11):
        rng = Random(911 + i)
        x = 20 + 15 * i
        y = int(94 - (x / 190) * 64) + rng.randrange(-6, 6)
        poly(draw, [(x, y + 4), (x + 8, y), (x + 14, y - 1), (x + 27, y - 8), (x + 16, y + 1), (x + 11, y + 2), (x + 3, y + 7)], 1 if i % 3 else 6)
    for x, y, r in ((92, 64, 36), (126, 49, 34), (187, 29, 46), (264, 19, 54), (317, 28, 40), (370, 30, 42), (590, 129, 28)):
        foliage(draw, x, y, r, 11, (0, 1, 2) if x > 290 else (0, 1, 6), x)
    for x, y, width in ((67, 274, 53), (172, 279, 45), (250, 296, 33), (320, 284, 57), (479, 286, 40), (567, 278, 53)):
        foliage(draw, x, y, width, 8, (2, 1, 6) if x < 330 else (2, 1, 1), x, False)
    return layer


def finish_join(layer):
    # Existing validator compares equal endpoint columns. Match the 639/640
    # (or 1279/1280) samples of the same wrapped drawing at the pixel boundary.
    layer.paste(layer.crop((0, 0, 1, 360)), (layer.width - 1, 0))
    return layer


def source(name, size=None):
    frame = Image.open(FRAMES / (name + ".png")).convert("RGBA")
    return frame.resize(size, NEAREST) if size else frame


TILES = Image.open(ASSETS / "tilesets/tiles_w1_ember_woods.png").convert("RGBA")
FONT = Image.open(ASSETS / "ui/font_hud.png").convert("RGBA")
GLYPHS = {int(node.attrib["id"]): {k: int(v) for k, v in node.attrib.items()} for node in ET.parse(ASSETS / "ui/font_hud.xml").findall(".//char")}


def tile(screen, index, x, y):
    u, v = 1 + index % 16 * 18, 1 + index // 16 * 18
    screen.alpha_composite(TILES.crop((u, v, u + 16, v + 16)).resize((24, 24), NEAREST), (x, y))


def hud_text(screen, text, x, y, fill=5):
    for char in text:
        glyph = GLYPHS.get(ord(char))
        if glyph is None:
            x += 8
            continue
        u, v = glyph["x"], glyph["y"]
        crop = FONT.crop((u, v, u + glyph["width"], v + glyph["height"]))
        px, py = x + 2 * glyph["xoffset"], y + 2 * glyph["yoffset"]
        mask = crop.getchannel("A").resize((crop.width * 2, crop.height * 2), NEAREST)
        screen.paste(P[0], (px + 1, py + 1, px + 1 + mask.width, py + 1 + mask.height), mask)
        screen.paste(P[fill], (px, py, px + mask.width, py + mask.height), mask)
        x += 2 * glyph["xadvance"]


def hud(screen, boss):
    for i in range(5):
        screen.alpha_composite(source("ui/heart_empty" if i == 4 else "ui/heart_full"), (12 + 17 * i, 12))
    screen.alpha_composite(source("ui/energy_bar_frame"), (12, 32))
    screen.alpha_composite(source("ui/energy_bar_fill_normal").crop((0, 0, 74, 8)), (14, 34))
    screen.alpha_composite(source("ui/element_slot_select"), (10, 48))
    for i, element in enumerate(("fire", "water", "wind", "earth")):
        state = "normal" if i == 0 else "locked"
        screen.alpha_composite(source(f"ui/element_icon_{element}_{state}"), (12 + 28 * i, 50))
    for name, x, y in (("ui/lives_icon", 536, 12), ("ui/coin_icon", 538, 34), ("items/spirit_shard_shine_000", 536, 52)):
        screen.alpha_composite(source(name), (x, y))
    hud_text(screen, "×3", 556, 12)
    hud_text(screen, "08", 556, 32)
    hud_text(screen, "1/3", 556, 52, 34)
    if boss:
        screen.alpha_composite(source("ui/boss_bar_frame"), (200, 336))
        screen.alpha_composite(source("ui/boss_bar_fill").crop((0, 0, 190, 8)), (202, 338))
        hud_text(screen, "BRAMBLE KING", 264, 318)


def scenery(screen, boss=False):
    for i in range(27):
        if boss or i not in (12, 13, 14, 15, 16):
            x = i * 24
            y = 312 if boss else 288 if i < 17 else 264
            top = 7 if not boss and i == 17 else 8 if not boss and i == 11 else 0
            tile(screen, top, x, y)
            for py in range(y + 24, 360, 24):
                tile(screen, (2, 3, 2, 5, 3)[(i * 3 + py // 24) % 5], x, py)
    if boss:
        for x, i in ((72, 36), (276, 34), (602, 37)):
            tile(screen, i, x, 288)
        screen.alpha_composite(source("boss_bramble_king/idle_000", (288, 288)), (324, 24))
        screen.alpha_composite(source("boss_bramble_king/vine_shield_idle_000", (48, 48)), (364, 220))
        screen.alpha_composite(source("player/idle_000", (48, 64)), (125, 248))
        screen.alpha_composite(source("spirits/burnil_idle_000", (48, 48)), (170, 222))
    else:
        for x, idx in ((288, 16), (312, 17), (336, 17), (360, 18)):
            tile(screen, idx, x, 242)
        for y, idx in ((192, 22), (216, 25), (240, 32)):
            tile(screen, idx, 574, y)
        for x, y, idx in ((10, 264, 36), (67, 264, 54), (245, 264, 35), (442, 240, 37), (542, 240, 50), (612, 240, 36)):
            tile(screen, idx, x, y)
        for name, at, size in (
            ("player/idle_000", (110, 224), (48, 64)),
            ("spirits/burnil_idle_000", (171, 200), (48, 48)),
            ("enemies_w1/leaf_wisp_fly_000", (345, 118), (48, 48)),
            ("enemies_w1/thorn_beetle_walk_000", (478, 216), (48, 48)),
            ("items/coin_spin_000", (311, 215), (24, 24)),
            ("items/coin_spin_002", (335, 215), (24, 24)),
            ("items/spirit_shard_shine_000", (533, 210), (24, 24)),
        ):
            screen.alpha_composite(source(name, size), at)
    hud(screen, boss)


def view(layer, shift):
    image = Image.new("RGBA", SIZE)
    x = -(shift % layer.width)
    while x < SIZE[0]:
        image.alpha_composite(layer, (x, 0))
        x += layer.width
    return image


def composite(layers, offsets, boss=False):
    result = Image.new("RGBA", SIZE)
    for layer, shift in zip(layers, offsets):
        result.alpha_composite(view(layer, shift))
    scenery(result, boss)
    return result.convert("RGB")


def load_before():
    layers = []
    for name in ("far", "mid", "near", "boss_far"):
        path = f"public/assets/backgrounds/w1/bg_w1_{name}.png"
        raw = check_output(["git", "show", f"0c2f3de:{path}"], cwd=ROOT)
        with Image.open(BytesIO(raw)) as image:
            layers.append(image.convert("RGBA"))
    return layers


def main():
    originals = load_before()
    options = []
    for name, hollow in (("amber_clearing", False), ("crimson_hollow", True)):
        layers = [finish_join(layer) for layer in (far(hollow), mid(hollow), near(hollow))]
        for role, layer in zip(("far", "mid", "near"), layers):
            work = OUT / "layers" / name
            work.mkdir(parents=True, exist_ok=True)
            layer.save(work / f"{role}.png")
        options.append((name, layers))
    offsets = (0, 0, 0)
    before = composite(originals[:3], offsets)
    previews = []
    for name, layers in options:
        preview = composite(layers, offsets)
        preview.save(OUT / f"{name}.png")
        previews.append(preview)
    cavern = finish_join(boss_far())
    cavern.save(OUT / "layers" / "boss_far.png")
    # Sample a common camera offset for all boss layers (logical scroll = 100).
    boss_offsets = (10, 30, 60)
    boss_before = composite([originals[3], *originals[1:3]], boss_offsets, True)
    boss_after = composite([cavern, *options[1][1][1:3]], boss_offsets, True)
    boss_after.save(OUT / "bramble_hollow.png")
    row_height = 752
    board = Image.new("RGB", (2560, row_height * 3), P[0])
    captions = ImageDraw.Draw(board)
    font = ImageFont.load_default(size=21)
    for row, (old, new, name) in enumerate(zip(
        (before, before, boss_before),
        (*previews, boss_after),
        ("Amber Clearing", "Crimson Hollow", "Bramble Hollow"),
    )):
        y = row * row_height
        captions.text((20, y + 3), "Before", font=font, fill=P[5])
        captions.text((1300, y + 3), name, font=font, fill=P[5])
        board.paste(old.resize((1280, 720), NEAREST), (0, y + 32))
        board.paste(new.resize((1280, 720), NEAREST), (1280, y + 32))
    board.save(OUT / "before_after_2x.png")
    grayscale = Image.new("L", (640, 1080))
    for i, scene in enumerate((*previews, boss_after)):
        grayscale.paste(ImageOps.grayscale(scene), (0, i * 360))
    grayscale.save(OUT / "grayscale.png")


if __name__ == "__main__":
    main()
