"""Small original material maps for the desk. Generated in memory inside Blender."""
from math import pi, sin, cos
from random import Random

import bpy
import numpy as np


def rgb(code):
    return np.array(list(bytes.fromhex(code)), dtype=float)


def texture(name, pixels):
    h, w, _ = pixels.shape
    image = bpy.data.images.new(name, w, h, alpha=False)
    rgba = np.ones((h, w, 4), dtype=np.float32)
    rgba[:, :, :3] = np.clip(pixels[::-1] / 255, 0, 1)
    image.pixels.foreach_set(rgba.ravel())
    image.pack()
    return image


def timber():
    # Periodic grain in the direction of U. Board tints come from COLOR_0.
    y, x = np.mgrid[0:256, 0:256] * (2*pi/256)
    swell = np.sin(2*x + np.cos(y*4)) * .061 + .035*np.sin(x*3 - 2*y)
    bands = y + swell + .017*np.sin(9*x + np.sin(y*5))
    grain = .48*np.sin(17*bands) + .35*np.sin(34*bands) + .12*np.cos(74*bands)
    pores = np.maximum(0, np.cos(83*bands + 4*np.sin(23*y)))**10
    fiber = np.random.default_rng(7).normal(0, 1.6, x.shape)
    value = grain*16 + 5*np.sin(5*bands) - pores*13 + fiber
    return texture("DeskAsh", 236 + value[..., None] * np.array([.72, 1.02, 1.27]))


class Print:
    """Flat shapes in design pixels, supersampled at the end."""
    def __init__(self, w, h, paper):
        self.rng = Random(34)
        self.p = np.full((h*2, w*2, 3), rgb(paper))

    def block(self, c, x, y, w, h):
        self.p[max(0, round(y*2)):round((y+h)*2), max(0, round(x*2)):round((x+w)*2)] = rgb(c)

    def poly(self, c, *vertices):
        # Scanlines also support concave silhouettes.
        color = rgb(c)
        points = [(2*x, 2*y) for x, y in vertices]
        edges = list(zip(points, points[1:] + points[:1]))
        for j in range(max(0, int(min(y for x, y in points))), min(len(self.p), int(max(y for x, y in points))+1)):
            cuts = sorted(x+(j-y)*(u-x)/(v-y) for (x, y), (u, v) in edges if min(y, v) <= j < max(y, v))
            for a, b in zip(cuts[::2], cuts[1::2]):
                self.p[j, max(0, round(a)):max(0, round(b))] = color

    def disc(self, c, x, y, r):
        self.poly(c, *((x + r*cos(j*pi/36), y + r*sin(j*pi/36)) for j in range(72)))

    def fade(self, a, b, top, bottom):
        self.p[a*2:b*2] = np.linspace(rgb(top), rgb(bottom), 2*(b-a))[:, None, :]

    def image(self, name):
        h, w, _ = self.p.shape
        return texture(name, self.p.reshape(h//2, 2, w//2, 2, 3).mean(axis=(1, 3)))


def coast():
    # Dawn, surf, lighthouse. No names, client work, or personal photographs.
    p = Print(768, 432, "142a42")
    p.fade(0, 143, "20587d", "84b7bd")
    p.fade(143, 259, "84b7bd", "ffb571")
    p.disc("ffe59d", 291, 202, 65)
    p.disc("fff3c1", 291, 202, 56)
    for x, y, w in [(111, 132, 96), (639, 64, 153), (22, 84, 67), (364, 157, 53), (511, 91, 47)]:
        for j in range(8):
            k = p.rng.uniform(.35, 1)
            p.block("ffe1ad" if j % 3 else "f9bb8a", x-w*k, y+j*2, w*k*1.6, 2)
    p.poly("6a8e9c", (0, 137), (49, 168), (92, 174), (207, 239), (278, 246), (314, 265), (0, 274))
    p.poly("43637a", (0, 162), (43, 204), (75, 207), (119, 231), (172, 243), (207, 263), (0, 263))
    p.fade(259, 432, "69b5b8", "134564")
    for j in range(180):
        y = p.rng.randrange(260, 432)
        p.block(p.rng.choice(["4eacae", "377c95", "82c8bf"]), p.rng.randrange(768), y, p.rng.randrange(7, 81), .5+j%2)
    for j in range(55):
        w = p.rng.uniform(2, 55-j*.52)
        p.block("ffdf91" if j%2 else "ffb875", 291-w/2 + p.rng.uniform(-25, 25), 260+3*j, w, 1+j%3)
    # Headland with lit western faces and pine silhouettes.
    p.poly("f8d689", (354, 329), (519, 229), (768, 135), (768, 401), (521, 343), (473, 334))
    p.poly("1b4054", (374, 324), (418, 288), (458, 209), (518, 187), (565, 194),
           (603, 163), (652, 161), (722, 113), (768, 108), (768, 391), (547, 339), (507, 322))
    for x, y, w, h in [(420, 289, 35, 38), (457, 210, 52, 96), (527, 211, 51, 118),
                       (603, 204, 39, 88), (670, 246, 56, 118)]:
        p.poly("c86c45", (x-w, y+h), (x, y), (x+w, y-12), (x+14, y+h*.68))
        p.poly("ffb963", (x-w, y+h), (x, y), (x+w*.72, y-8), (x+5, y+15))
        p.poly("804449", (x+14, y+h*.68), (x+w, y-12), (x+w*.72, y+h*.65), (x-11, y+h))
    p.poly("438065", (432, 235), (467, 194), (527, 180), (584, 169), (637, 149),
           (768, 91), (768, 233), (686, 204), (557, 223), (586, 197))
    p.poly("f7c04f", (432, 235), (467, 194), (527, 180), (604, 178), (476, 206))
    for j in range(47):
        x = p.rng.randint(578, 778)
        y = 211-(x-578)*.34+p.rng.uniform(-28, 35)
        h = p.rng.uniform(31, 85)
        p.poly(p.rng.choice(["183647", "225456", "22635b"]), (x-14, y), (x, y-h), (x+16, y))
    p.poly("fff0c5", (488, 192), (498, 100), (521, 100), (531, 185))
    p.poly("e06c43", (494, 132), (525, 132), (526, 149), (492, 149))
    p.poly("9a5752", (514, 100), (521, 100), (531, 185), (517, 188))
    p.block("1d354a", 492, 95, 35, 8)
    p.block("263944", 496, 76, 26, 21)
    p.block("ffca55", 499, 80, 19, 13)
    p.block("fffbc5", 501, 80, 10, 13)
    p.poly("9b4840", (490, 77), (509, 60), (529, 77))
    p.block("203047", 508, 52, 2, 14)
    p.block("284455", 501, 115, 5, 9)
    p.block("284455", 501, 171, 8, 19)
    for x, y, s in [(219, 90, 1), (259, 69, .65), (171, 83, .55), (383, 124, .4)]:
        p.poly("24364d", *((x+i*s, y+j*s) for i, j in [(-22,-6), (-9,-6), (0,0), (13,-10), (22,-10), (0,6)]))
    p.poly("fff0ce", (173, 335), (201, 277), (201, 335))
    p.poly("faad5e", (205, 335), (205, 292), (222, 335))
    p.poly("312f44", (166, 338), (226, 338), (215, 348), (179, 348))
    p.block("b7ddce", 141, 349, 95, 2)
    return p


def secondary():
    # Abstract swatches and indented strokes, deliberately no simulated personal data.
    p = Print(324, 576, "172d43")
    p.block("2b485e", 0, 0, 324, 22)
    p.block("20384d", 0, 22, 33, 554)
    p.block("29536a", 0, 559, 324, 17)
    for i, c in enumerate(["ff8968", "fcaf56", "70c5b1"]):
        p.disc(c, 12+13*i, 11, 3.4)
    for i in range(6):
        p.block("7299a9", 11, 46+i*33, 11, 12)
    for j in range(43):
        y = 39+12*j
        if j in (6, 17, 29, 38):
            continue
        if j == 23:
            p.block("2a5069", 33, y-4, 291, 12)
        p.block("567181", 41, y, 7, 4)
        x = 62+15*[0, 1, 2, 3, 3, 2, 1, 2, 1, 0][j%10]
        for i in range(p.rng.randint(1, 5)):
            w = p.rng.randrange(13, 47)
            p.block(p.rng.choice(["ffae74", "9cc8d0", "7bdcc9", "ffd482", "d78891"]), x, y, w, 4)
            x += w+6
            if x > 240:
                break
    return p.image("DeskStrokes")


def images():
    landscape = coast()
    main = landscape.image("DeskDawn")
    photo = Print(192, 144, "193e54")
    photo.p[:] = landscape.p[256:832:2, 54:822:2]
    album = Print(192, 144, "193e54")
    album.p[:] = landscape.p[44:620:2, 604:1372:2]
    return dict(wood=timber(), main=main, side=secondary(),
                photo=photo.image("DeskSail"), album=album.image("DeskCape"))
