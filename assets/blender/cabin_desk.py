"""Dawn Bay | Ray's corner desk. Blender 4.2, --background --factory-startup.
Authoring axes are (u, -v, height above finished floor). Export includes the 0.33 m floor.
"""
from math import cos, sin, pi, radians, hypot, ceil
from pathlib import Path
from random import Random
import json
import struct
import sys

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
from cabin_desk_mesh import at, box, slab, turn, rod, sweep, panel, submit, groups, assemble, linear
from cabin_desk_art import images

ROOT = Path(__file__).resolve().parents[2]
GLB = ROOT / "public/models/cabin-desk.glb"
REVIEW = ROOT / "docs/dawn-bay/reviews/cabin-desk"
FLOOR, TOP = .33, .785
NAMES = dict(wood='DeskTimber', paint='DeskDetails', metal='DeskHardware', seat='DeskChair',
             glow='DeskLamp', indicator='DeskTowerLight', main='DeskMain', side='DeskPortrait',
             photo='DeskFrame', album='DeskAlbum')
oak, walnut, honey, dark = ('wood:'+c for c in ('c47946', '985530', 'e6a364', '70402b'))
sea, petrol, pine, ink = '357373', '234e53', '183c40', '162832'
brass, bronze = 'metal:f3b454', 'metal:b57236'
linen, clay, amber, paper = 'ffeac3', 'c95938', 'f4a63f', 'ffefcd'
sides = (-1, 1)
rand = Random(418)


def disc(c, x, y, z, r, h, n=20):
    turn(c, (x, y, z), [(r, 0), (r, h)], n)


def pull(x, z):
    # Cast half-moon cup with a turned-under edge and two fixings.
    with at((x, -.045, z)):
        box(bronze, (0, 0, 0), (.143, .012, .026), .005)
        for s in sides:
            rod(brass, (.061*s, -.009, 0), (.061*s, -.004, 0), .006)
        rim = [(cos(i*pi/12), sin(i*pi/12)) for i in range(13)]
        pts = [(a*.055*r, -b*.046*r, h) for r, h in [(1, -.01), (1, 0), (.85, .018), (.47, .032), (.11, .037)]
               for a, b in rim]
        faces = [(k+i+1, k+i, k+i+13, k+i+14) for k in range(0, 52, 13) for i in range(12)]
        faces.extend([tuple(range(13)), tuple(reversed(range(52, 65)))])
        submit(brass, pts, faces, [True]*48+[False, False])


def book(x, y, z, w, depth, h, c, upright=False):
    with at((x, y, z), -pi/2 if upright else 0, 'Y'):
        box(paper, (0, .004, 0), (w-.009, depth-.018, h-.009))
        for s in sides:
            box(c, (0, 0, s*(h-.004)/2), (w, depth, .004))
        box(c, (0, -.5*depth+.004, 0), (w, .009, h), .003)
        for s in sides:
            box('eab66a', (s*(w/2-.026), -.5*depth-.001, 0), (.006, .003, h+.001))


def pedestal(width, left):
    # Origin on the front of a low pedestal. Positive Y is into the cabinet.
    sign = -1 if left else 1
    d, w = (.797 if left else .704), width/2
    bx, bw = sign*(w-.297), .498
    shelf = -sign*.265
    colors = ['a54d32', '23606a', 'd69a54', '405467', '805248', '789685', 'd98a51']
    box(dark, (0, d/2, .074), (width-.057, d-.064, .088), .006)
    box(walnut, (0, .12+d/2, .397), (width-.048, d-.276, .624), .008)
    box(oak, (0, d/2, .091), (width, d, .043), .006)
    for s in sides:
        x = s*(w-.021)
        for y in (.021, d-.021):
            box(oak, (x, y, .36), (.055, .055, .72), .006)
            box(bronze, (x, y, .014), (.056, .056, .026), .003)
        for i in range(4):
            step = (d-.094)/4
            box([walnut, oak, 'wood:b56a40', oak][i], (x, .047+(i+.5)*step, .408),
                (.022, step-.003, .553), .003)
        for z in (.113, .687):
            box(oak, (x, d/2, z), (.047, d-.07, .064), .006)
    box(dark, (bx, 0, .406), (bw+.016, .035, .624), .004)
    for bottom, top in zip((.11, .307, .46, .585) if left else (.11, .35, .54),
                           (.307, .46, .585, .716) if left else (.35, .54, .716)):
        h, mid = top-bottom-.009, (top+bottom)/2
        box(petrol, (bx, -.016, mid), (bw, .039, h), .009, 2)
        box(sea, (bx, -.034, mid+.002), (bw-.025, .016, h-.022), .006)
        pull(bx, mid+.004)
    span = width-.59
    box(oak, (sign*(w-.559), -.002, .411), (.03, .055, .603), .005)
    box('4b3024', (shelf, .255, .408), (span, .032, .594))
    # Recess the back of the open cubby. The broad carcass starts behind the spines.
    for z in (.122, .456, .698):
        box(oak, (shelf, .112, z), (span, .282, .025), .004)
    for j in range(6):
        height = rand.uniform(.2, .29)
        x = shelf+(j-2.5)*(span-.028)/6
        book(x, .091+rand.uniform(-.006, .006), .135+height/2, height, .233, (span-.044)/6, colors[j], True)
    for j in range(3):
        book(shelf, .095, .498+j*.057, span-.039-j*.011, .234, .055, colors[6-2*j])


def joinery():
    with at((-2.455, 7.105, 0), pi/2):
        pedestal(.875, True)
    with at((-.395, 9.245, 0)):
        pedestal(.922, False)
    # Back corner support, two skirt boards and a shallow rail under the worktop.
    for x, y in [(-3.21, 9.87), (-3.21, 9.24), (-2.63, 9.87)]:
        box(walnut, (x, y, .36), (.102, .102, .72), .01)
        box(bronze, (x, y, .022), (.105, .105, .044), .005)
    for z, h in [(.588, .259), (.147, .073)]:
        box(walnut, (-3.206, 8.59, z), (.061, 2.446, h), .005)
        box(walnut, (-1.95, 9.861, z), (2.53, .061, h), .005)
    # Two mitred oak slabs. The clipped inside corner supports the angled keyboard.
    a = [(-3.34, 6.595), (-2.36, 6.595), (-2.36, 8.36), (-1.965, 8.755), (-3.34, 10)]
    b = [(-1.965, 8.755), (-1.57, 9.15), (.14, 9.15), (.14, 10), (-3.34, 10)]
    for outline in (a, b):
        slab(walnut, outline, .711, .032, .008, 2)
        slab(honey, outline, .726, .009, .003)
        slab('wood:ce8045', outline, .757, .056, .012, 3)
    # Small dovetail keys on the end grain.
    for i in range(4):
        box(walnut, (-3.165+i*.207, 6.594, .754), (.048, .003, .014), .001)
    for j in range(3):
        box(walnut, (.141, 9.352+j*.217, .754), (.003, .048, .014), .001)


def monitor(key, center, yaw, width):
    height = width*(9/16 if key == 'main' else 16/9)
    with at(center, radians(yaw)):
        base = TOP-center[2]
        box(ink, (0, .041, base+.014), (.406, .251, .028), .013, 2)
        box('475459', (0, .041, base+.03), (.382, .221, .01), .004)
        box(ink, (0, .098, base/2), (.111, .071, -base), .013, 2)
        box(bronze, (0, .061, base+.065), (.089, .006, .015), .002)
        box('273744', (0, .043, 0), (width+.067, .08, height+.072), .03, 3)
        box('0d1923', (0, .011, 0), (width+.046, .019, height+.051), .008, 2)
        panel(key, width, height, dict(bayHit='work', slot=key))
        box('77eacd', (width*.46, .0004, -height/2-.012), (.024, .003, .005), .001)
        box('839092', (0, .0004, -height/2-.012), (.04, .003, .003))
        sweep('253337', [(.068, .09, -.24), (.115, .125, base+.136),
                          (.15, .178, base+.016), (.218, .193, base+.005)], .005)


def equipment():
    monitor('main', (-2.722, 9.017, 1.365), 50, 1.6)
    monitor('side', (-1.789, 9.644, 1.471), 7, .612)
    with at((-2.155, 8.945, TOP), pi/4):
        box(pine, (0, .006, .006), (1.016, .368, .012), .005)
        box('426666', (0, .006, .012), (.991, .344, .004), .001)
        box(ink, (-.062, .011, .031), (.594, .221, .036), .014, 2)
        box('a18366', (-.062, .011, .05), (.576, .207, .008), .003)
        for j in range(5):
            for i in range(15):
                if j == 0 and 4 < i <= 9:
                    continue
                space = j == 0 and i == 4
                key = clay if (i, j) == (0, 4) else amber if (i, j) == (14, 1) else (
                    '84acaa' if i in (0, 14) or j == 4 else paper)
                box(key, (-.062+((6.5 if space else i)-7)*.0378, .01+(j-2)*.04, .064),
                    (.224 if space else .033, .034, .02), .003)
        turn(linen, (.365, .012, .014), [(.045, 0), (.052, .014), (.041, .042), (.016, .057)], aspect=1.56)
        box(petrol, (.365, .03, .069), (.009, .033, .009), .003)


def computer_tower():
    # Tucked inside the return. Keep the air intake and the side vent in view.
    light = 'indicator:ffffff'
    case, recess = '244049', '101b25'
    with at((-1.257, 9.483, 0), radians(9)):
        for s in sides:
            for t in sides:
                box(ink, (.114*s, .201*t, .021), (.059, .079, .042), .008)
        box(case, (0, .007, .327), (.318, .527, .59), .018, 2)
        box(recess, (0, -.255, .306), (.283, .019, .507), .009)
        for s in sides:
            box(walnut, (s*.145, -.255, .327), (.024, .03, .541), .006)
            box(petrol, (s*.16, .007, .32), (.006, .467, .511), .002)
            for j in range(9):
                box(ink, (s*.164, .104, .167+j*.021), (.004, .189, .01))
        # Two recessed fans with swept blades and narrow illuminated rims.
        for z in (.186, .431):
            with at((0, -.265, z), pi/2, 'X'):
                disc('38555f', 0, 0, 0, .116, .004, 28)
                disc(light, 0, 0, .004, .104, .004, 32)
                disc(recess, 0, 0, .008, .094, .003, 32)
                for j in range(7):
                    with at((0, 0, .012), 2*pi*j/7):
                        submit('44777e', [(.015, -.004, 0), (.063, -.043, .001), (.086, -.029, .005),
                                          (.091, .002, .006), (.053, -.004, .004), (.015, .014, 0)],
                               [(0, 1, 4), (1, 2, 3, 4), (0, 4, 5)])
                disc(ink, 0, 0, .012, .033, .009)
                disc(bronze, 0, 0, .021, .022, .003)
        for x in (-.088, -.03):
            box(ink, (x, -.258, .582), (.043, .007, .016), .003)
            box('9cc3bf', (x, -.262, .582), (.028, .002, .005))
        rod(light, (.092, -.255, .581), (.092, -.263, .581), .015, 16)
        rod(ink, (.092, -.263, .581), (.092, -.265, .581), .009, 12)
    groups['indicator'].extras['fixture'] = 'computerFans'


def headphones():
    # A walnut stand, padded arch, adjustable brass forks and hollow oval cushions.
    leather = '202f3b'
    with at((-3.037, 7.804, TOP), radians(14)):
        turn(walnut, (0, 0, 0), [(.102, 0), (.104, .012), (.091, .023)], 20, aspect=.79)
        disc(brass, 0, 0, .023, .034, .009)
        disc(bronze, 0, 0, .031, .012, .244)
        box(oak, (0, 0, .277), (.079, .091, .028), .012, 2)
        with at((0, 0, .186), pi/2, 'X'):
            angles = [pi*i/16 for i in range(17)]
            for c, inner, outer, width in [(leather, .105, .126, .05), (sea, .125, .133, .044)]:
                arch = [(outer*cos(a), outer*sin(a)) for a in angles]
                arch += [(inner*cos(a), inner*sin(a)) for a in reversed(angles)]
                slab(c, arch, 0, width, .003)
        for s in sides:
            box(brass, (s*.116, 0, .184), (.023, .052, .026), .006)
            for t in sides:
                sweep(brass, [(s*.118, .012*t, .181), (s*.124, .052*t, .153),
                              (s*.119, .059*t, .116)], .0055)
            with at((s*.099, 0, .113), s*radians(84), 'Y'):
                turn(leather, (0, 0, 0), [(.041, 0), (.04, -.025), (.047, -.034),
                                          (.063, -.034), (.073, -.026), (.073, -.007), (.067, 0)],
                     18, caps=False, aspect=.81)
                turn(petrol, (0, 0, 0), [(.067, 0), (.071, .006), (.067, .032), (.057, .044)],
                     18, aspect=.81)
                turn(brass, (0, 0, 0), [(.068, .03), (.065, .036)], 18, aspect=.81)
                turn(oak, (0, 0, 0), [(.056, .044), (.047, .052)], 16, aspect=.81)
                disc(brass, 0, 0, .052, .017, .003, 12)


def chair():
    x, y = -1.63, 7.91
    hide, trim, gilt, wheel = ('seat:'+c for c in ('286063', '174449', 'e5a34e', '1a292e'))
    with at((x, y, 0), radians(69)):
        for i in range(5):
            with at((0, 0, 0), 2*pi*i/5):
                rod(gilt, (0, 0, .159), (.316, 0, .097), .032, 8, .018)
                rod(gilt, (.316, 0, .093), (.316, 0, .048), .019)
                for s in sides:
                    rod(wheel, (.316, s*.004, .039), (.316, s*.028, .039), .039, 12)
                    rod(gilt, (.316, s*.028, .039), (.316, s*.03, .039), .014, 10)
        disc(wheel, 0, 0, .112, .063, .159)
        disc(gilt, 0, 0, .235, .045, .175)
        disc(trim, 0, 0, .356, .123, .052)
        box('seat:77472d', (0, 0, .411), (.51, .458, .058), .027, 3)
        box(hide, (0, 0, .461), (.557, .51, .128), .061, 5)
        seam = []
        for j in range(4):
            for k in range(5):
                a = pi/2*(j+k/4)
                seam.append(((.218 if j in (0, 3) else -.218)+.061*cos(a),
                             (.195 if j < 2 else -.195)+.061*sin(a), .472))
        sweep('seat:82aaa0', seam, .004, True)
        for s in sides:
            sx = .311*s
            sweep(gilt, [(sx*.73, .107, .392), (sx*.93, .107, .399), (sx, .114, .43),
                         (sx, .16, .64), (sx, .168, .675)], .017, n=10)
            rod(gilt, (sx*.81, -.238, .646), (sx, -.148, .677), .015)
            box('seat:c77a40', (sx, .01, .69), (.078, .43, .046), .021, 3)
            box(gilt, (sx, .01, .671), (.06, .399, .014), .006)
        # Bent leather shell with an inset rear, piping and brass tacks.
        with at((0, -.31, .785), radians(9), 'X'):
            def arc(x, y, z):
                return (x, y+.059*(x/.29)**2, z)
            perimeter = []
            for j in range(4):
                for k in range(6):
                    a = pi/2*(j+k/5)
                    perimeter.append(((.219 if j in (0, 3) else -.219)+.066*cos(a),
                                      (.246 if j < 2 else -.246)+.066*sin(a)))
                if j in (0, 2):
                    perimeter.extend((i*.062*(j-1), .312*(1-j)) for i in range(-3, 4))
            count = len(perimeter)
            rings = [(.25, -.055), (.89, -.055), (.98, -.042), (1, -.017), (1, .025),
                     (.97, .054), (.87, .068), (.25, .075)]
            pts = [arc(r*a, d, r*b) for r, d in rings for a, b in perimeter]
            faces = [(i+k, i+count+k, (i+1)%count+count+k, (i+1)%count+k)
                     for k in range(0, len(pts)-count, count) for i in range(count)]
            faces.extend([tuple(range(count)), tuple(reversed(range(len(pts)-count, len(pts))))])
            submit(hide, pts, faces, True)
            sweep('seat:87afa1', [arc(a, -.013, b) for a, b in perimeter], .005, True)
            sweep(trim, [arc(a*.93, -.052, b*.93) for a, b in perimeter], .004, True)
            for s in sides:
                for i in range(7):
                    p = arc(.241*s, -.059, (i-3)*.081)
                    rod(gilt, p, (p[0], p[1]+.014, p[2]), .007, 8)
            # Dawn insignia on the back, echoing the sun on Ray's pack.
            rod(gilt, (0, -.061, .18), (0, -.049, .18), .027, 18)
            for z, w in [(.153, .075), (.14, .052)]:
                box(gilt, (0, -.06, z), (w, .012, .005))
            for i in range(5):
                a = pi/4*i
                rod(gilt, (.039*cos(a), -.057, .18+.039*sin(a)), (.05*cos(a), -.057, .18+.05*sin(a)), .0026, 6)
    groups['seat'].extras.update(pivot=[x, y, 0], seatHeight=.525)


def lamp():
    with at((-3.115, 7.034, TOP), radians(65)):
        turn(bronze, (0, 0, 0), [(.134, 0), (.139, .009), (.136, .031), (.11, .045)], 32)
        disc(brass, 0, 0, .043, .109, .009, 32)
        disc(petrol, 0, 0, .052, .066, .012)
        disc(brass, 0, 0, .064, .032, .074)
        pivots = [(0, 0, .129), (-.139, 0, .57), (.388, 0, .782)]
        for i, (a, b) in enumerate(zip(pivots, pivots[1:])):
            for s in sides:
                dx, dz = (.019*s, 0) if not i else (0, .019*s)
                rod(brass, (a[0]+dx, 0, a[2]+dz), (b[0]+dx, 0, b[2]+dz), .009)
        for x, y, z in pivots:
            rod(brass, (x, -.029, z), (x, .029, z), .033, 16)
            rod(bronze, (x, -.033, z), (x, .033, z), .019, 12)
            rod(pine, (x, -.035, z), (x, .035, z), .008, 10)
        sweep(petrol, [(-.021, .019, .007), (-.159, .009, .564), (-.147, .006, .595),
                        (.359, 0, .808), (.395, 0, .8), (.414, -.035, .732)], .004)
        with at(pivots[-1], radians(-36), 'X'):
            with at((0, 0, 0), radians(-14), 'Y'):
                disc(bronze, 0, 0, -.109, .037, .095)
                disc(brass, 0, 0, -.086, .044, .03)
                turn(linen, (0, 0, 0), [(.167, -.232), (.166, -.211), (.147, -.165),
                                         (.112, -.125), (.068, -.102), (.042, -.098)], 32, False)
                disc(brass, 0, 0, -.24, .168, .01, 32)
                disc('glow:ffffff', 0, 0, -.244, .157, .005, 32)
                turn('glow:ffffff', (0, 0, 0), [(.014, -.279), (.04, -.269), (.052, -.241)], 16)
    groups['glow'].extras['fixture'] = 'taskLight'


def plant(x, y, h, size, pot, count):
    turn(pot, (x, y, h), [(r*size, z*size) for r, z in [(.65, 0), (.68, .09), (.92, 1.16), (.96, 1.31)]], 24)
    disc(pot, x, y, h+size*1.22, size, size*.167, 24)
    disc('623622', x, y, h+size*1.39, size*.87, size*.014, 24)
    disc('f0ad60', x, y, h+size*.24, size*.738, size*.055, 24)
    # Each blade is folded along a central vein, then curves out of the pot.
    for i in range(count):
        with at((x, y, h+size*1.403), i*2.4):
            inner = i/count
            reach = size*rand.uniform(1.27, 1.98)*(1.12-inner*.65)
            height = size*rand.uniform(1.3, 1.9)*(1+inner)
            base = (reach*.32, 0, height*.34)
            rod('50804a', (0, 0, 0), base, .004, 5)
            points, faces = [], []
            for j in range(6):
                t = j/5
                breadth = size*(.015+.38*sin(pi*t)**.78)
                z = height*(.34+.52*sin(t*pi*.82)+t*(inner-.42))
                for s in (-1, 0, 1):
                    points.append((reach*(.32+t*.68), s*breadth, z-abs(s)*breadth*.46))
                if j:
                    for k in (0, 1):
                        n = 3*j+k
                        faces.append((n-3, n, n+1, n-2))
            leaf = rand.choice(['578635', '7b9e36', '3a713b', '85b843', '456f32', 'a3bb3e'])
            submit(leaf, points, faces, True)
            submit('487036', [(a, b, c-.0015) for a, b, c in points], [f[::-1] for f in faces], True)


def coffee():
    with at((-2.603, 7.758, TOP), radians(48)):
        disc(walnut, 0, 0, 0, .105, .009)
        turn(linen, (0, 0, .009), [(.051, 0), (.062, .011), (.069, .138),
                                     (.069, .149), (.06, .149), (.06, .128)], 28, False)
        disc('432525', 0, 0, .134, .061, .004, 28)
        disc(brass, 0, 0, .152, .0696, .004, 28)
        disc(sea, 0, 0, .02, .0626, .007, 28)
        sweep(linen, [(.058+.058*sin(i*pi/12), 0, .089+.046*cos(i*pi/12)) for i in range(13)], .01, n=8)
        rod(amber, (0, -.067, .092), (0, -.06, .092), .021, 18)
        for j in range(2):
            rod(sea, (-.027, -.063, .07-.01*j), (.027, -.063, .07-.01*j), .003, 6)


def notes():
    with at((-2.607, 7.012, TOP), radians(78)):
        box('8d4636', (0, 0, .011), (.49, .319, .021), .007)
        for s in sides:
            with at((.115*s, 0, .025), s*.043, 'Y'):
                box(paper, (0, 0, 0), (.223, .302, .021), .006)
                for i in range(9):
                    box('d2b490', (0, .112-i*.026, .0108), (.176, .002, .0006))
                for i in range(6):
                    box('786758', (-.021, .11-i*.026, .0112), (rand.uniform(.066, .131), .004, .0007))
        box(clay, (.123, -.142, .012), (.018, .104, .004))
        with at((.11, -.01, .047), -.33):
            rod('e99130', (0, -.124, 0), (0, .093, 0), .009, 6)
            rod('f0bb75', (0, .093, 0), (0, .121, 0), .009, 6, .001)
            rod(petrol, (0, -.132, 0), (0, -.112, 0), .01)


def keepsakes():
    with at((-3.036, 6.777, TOP), radians(74)):
        rod(walnut, (0, .116, .005), (0, .032, .159), .013)
        with at((0, 0, .004), -.14, 'X'):
            box(walnut, (0, .018, .109), (.272, .035, .218), .008, 2)
            box(linen, (0, -.002, .109), (.248, .006, .195), .002)
            for s in sides:
                box(oak, (.13*s, -.005, .109), (.02, .019, .219), .004)
                box(oak, (0, -.005, .109+.102*s), (.244, .019, .015), .003)
            with at((0, -.006, .11)):
                panel('photo', .208, .156, dict(slot='photo'))
    with at((-.527, 9.456, TOP), -.135):
        book(0, 0, .038, .482, .334, .076, 'ad5130')
        with at((-.011, .007, .076), .18):
            book(0, 0, .033, .433, .316, .066, petrol)
            box('cc9b5b', (0, 0, .067), (.229, .174, .003))
            box(linen, (0, 0, .069), (.215, .163, .002))
            with at((0, 0, .0703), -pi/2, 'X'):
                panel('album', .188, .141, dict(slot='albumCover'))
            for s in sides:
                for t in sides:
                    box(brass, (s*.197, t*.14, .068), (.038, .034, .004), .001)
    # A low enamel case, pen crock and a few differently sharpened pencils.
    with at((-1.209, 9.62, TOP), -.098):
        box(petrol, (0, 0, .104), (.394, .295, .208), .018, 3)
        box(sea, (0, 0, .196), (.401, .299, .052), .015, 2)
        box(brass, (0, -.152, .166), (.06, .009, .059), .004)
        for s in sides:
            box(brass, (s*.171, -.15, .196), (.027, .009, .041), .004)
        box(walnut, (0, 0, .23), (.144, .035, .022), .007)
    with at((-.824, 9.757, TOP)):
        disc('d19856', 0, 0, 0, .091, .188)
        disc(petrol, 0, 0, .007, .092, .17)
        disc(ink, 0, 0, .188, .08, .001)
        for i in range(7):
            a = 2.4*i
            p = (.121*sin(a), .121*cos(a), rand.uniform(.31, .46))
            rod([clay, linen, amber, sea][i%4], (0, 0, .11), p, .012, 7)
            rod('f9c88a', p, (p[0]*1.07, p[1]*1.07, p[2]+.025), .012, 7, .002)


def validate(objects, tree):
    def local(p):
        return Vector((p[0], p[1], p[2]-FLOOR))

    # Include the separate image planes as well as the opaque bodies.
    from mathutils.bvhtree import BVHTree
    surfaces = [tree] + [BVHTree.FromPolygons(groups[k].positions, groups[k].faces)
                         for k in ('main', 'side', 'photo', 'album', 'glow', 'indicator')]
    eye = local((-1.63, 7.91, 1.58))
    for q in [(-5.92, 6.95, 1.04), (-5.96, 8.8, 1.04), (-9.1, 7.58, 1.58)]:
        delta = local(q)-eye
        for surface in surfaces:
            obstruction = surface.ray_cast(eye, delta.normalized(), delta.length)
            assert obstruction[0] is None, (q, obstruction)
    for key, obj in objects.items():
        ps = [obj.matrix_world @ v.co for v in obj.data.vertices]
        low = [min(p[i] for p in ps) for i in range(3)]
        high = [max(p[i] for p in ps) for i in range(3)]
        print(key, 'bounds', *[tuple(round(x, 5) for x in point) for point in (low, high)])
        assert low[0] >= -3.341 and high[0] <= .24 and low[2] >= .32999
        assert low[1] >= 6.59 and high[1] <= 10.001, key
        if key in ('main', 'side', 'album', 'photo'):
            print('  pivot', tuple(round(x, 5) for x in obj.location))
            assert obj.data.polygons[0].normal.dot(Vector((0, -1, 0))) > .999
    # First visible surface when pointing at each monitor from displays.work.approach.
    origin = Vector((-.94, 6.32, 1.91))
    for key in ('main', 'side'):
        target = objects[key]
        ray = (target.location-origin).normalized()
        hit, _, _, _, obj, _ = bpy.context.scene.ray_cast(bpy.context.evaluated_depsgraph_get(), origin, ray)
        assert hit and obj.name == target.name and obj['bayHit'] == 'work', key
    # Conservative colliders for main top, diagonal corner, return, and independent chair.
    rects = [(-3.34, -2.36, 6.59, 10), (-2.36, -1.56, 8.35, 9.15),
             (-2.36, .145, 9.15, 10), (-2.09, -1.17, 7.45, 8.37)]
    for group in groups.values():
        for x, y, _ in group.positions:
            assert any(l-.0001 <= x <= r+.0001 and f-.0001 <= y <= b+.0001 for l, r, f, b in rects), (x, y)
    for a, b in [((.32, .85), (.32, 8.32)), ((.32, 8.32), (11.95, 8.32)),
                 ((.32, 6.32), (-.94, 6.32)), ((.32, 2.5), (-6.1, 2.5))]:
        count = ceil(hypot(a[0]-b[0], a[1]-b[1])/.05)
        for i in range(count+1):
            x, y = (p+(q-p)*i/count for p, q in zip(a, b))
            for l, r, f, back in rects:
                assert hypot(max(l-x, x-r, 0), max(f-y, y-back, 0)) >= .63
    print("Desk sightlines and routes OK")


def export():
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_materials='EXPORT',
                              export_texcoords=True, export_extras=True, export_cameras=False,
                              export_lights=False, export_animations=False)
    with GLB.open('rb') as src:
        src.seek(12)
        length, kind = struct.unpack('<I4s', src.read(8))
        gltf = json.loads(src.read(length))
    meshes = {m['name']: m['primitives'] for m in gltf['meshes']}
    assert set(meshes) == set(NAMES.values()), meshes.keys()
    assert len(gltf['images']) == 5
    total = 0
    for key, name in NAMES.items():
        parts = meshes[name]
        assert len(parts) == 1
        attrs = parts[0]['attributes']
        if key in ('main', 'side', 'photo', 'album', 'wood'):
            assert 'TEXCOORD_0' in attrs
        if key in ('wood', 'paint', 'metal', 'seat'):
            assert 'COLOR_0' in attrs
        count = gltf['accessors'][parts[0]['indices']]['count']//3
        print(name, count)
        total += count
    print('GLB:', len(meshes), 'primitives,', total, 'triangles,', GLB.stat().st_size, 'bytes')


def run():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    joinery()
    equipment()
    chair()
    lamp()
    plant(-3.087, 7.29, TOP, .091, clay, 16)
    plant(-.143, 9.724, TOP, .148, 'db7445', 21)
    coffee()
    notes()
    keepsakes()
    computer_tower()
    headphones()
    objects, tree = assemble(NAMES, images())
    for obj in objects.values():
        obj.location.z += FLOOR
    bpy.context.view_layer.update()
    validate(objects, tree)
    export()



def preview():
    """Reopen the exported file. Lighting, floor and camera exist only in this process."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    assert {o.name for o in scene.objects} == set(NAMES.values())
    scene.render.engine = 'CYCLES'
    scene.render.resolution_percentage = 100
    scene.render.resolution_x, scene.render.resolution_y = 1800, 1125
    scene.cycles.samples = 48
    scene.cycles.max_bounces = 5
    scene.cycles.use_denoising = True
    if '--gpu' in args:
        settings = bpy.context.preferences.addons['cycles'].preferences
        settings.compute_device_type = 'OPTIX'
        settings.get_devices()
        for device in settings.devices:
            device.use = device.type == 'OPTIX'
        scene.cycles.device = 'GPU'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.world = bpy.data.worlds.new('Sky')
    scene.world.use_nodes = True
    sky = scene.world.node_tree.nodes['Background']
    sky.inputs[0].default_value = (.55, .73, 1, 1)
    sky.inputs[1].default_value = .26
    focus = Vector((-1.69, 8.27, 1.24))

    def aim(obj):
        obj.rotation_euler = (focus-obj.location).to_track_quat('-Z', 'Y').to_euler()

    bpy.ops.object.camera_add(location=focus+Vector((6.08, -7.03, 3.16)))
    cam = scene.camera = bpy.context.object
    cam.data.lens = 65
    aim(cam)
    bpy.ops.mesh.primitive_plane_add(size=160, location=(0, 0, FLOOR-.001))
    ground = bpy.data.materials.new('Backdrop')
    ground.use_nodes = True
    bs = ground.node_tree.nodes['Principled BSDF']
    bs.inputs['Base Color'].default_value = (*linear('394f5a'), 1)
    bs.inputs['Roughness'].default_value = .76
    bpy.context.object.data.materials.append(ground)

    def light(kind, position, color, energy, size):
        bpy.ops.object.light_add(type=kind, location=position)
        obj = bpy.context.object
        aim(obj)
        obj.data.color = color
        obj.data.energy = energy
        if kind == 'AREA':
            obj.data.shape = 'DISK'
            obj.data.size = size
        elif kind == 'POINT':
            obj.data.shadow_soft_size = size
        else:
            obj.data.angle = size

    light('AREA', (-5.5, 5.8, 5.9), (1, .69, .4), 320, 4.2)
    light('AREA', (2.8, 5.3, 4.4), (1, .87, .72), 405, 4)
    light('AREA', (-2.2, 11, 4.2), (.56, .82, 1), 390, 3)
    light('POINT', (-2.759, 7.389, 1.634), (1, .49, .105), 16, .093)
    light('SUN', (-8.6, 6, 5.85), (1, .58, .23), 4.75, .031)
    # Narrow shadow flags outside the shot suggest the west window.
    for y in (5.81, 7.31, 9.02):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(-7, y-1.8, 4))
        flag = bpy.context.object
        flag.dimensions = (14, .227, .012)
        flag.visible_camera = False
    REVIEW.mkdir(parents=True, exist_ok=True)
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    scene.render.filepath = str(REVIEW / 'desk.png')
    bpy.ops.render.render(write_still=True)


args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
if '--preview-only' not in args:
    run()
if '--render' in args or '--preview-only' in args:
    preview()
