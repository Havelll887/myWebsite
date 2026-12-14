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
NAMES = dict(sketch='DeskSketch', enamel='DeskEnamel', wood='DeskTimber', paint='DeskDetails', metal='DeskHardware', seat='DeskChair',
             glow='DeskLamp', indicator='DeskTowerLight', main='DeskMain', side='DeskPortrait',
             photo='DeskFrame', album='DeskAlbum')
oak, walnut, honey, dark = ('wood:'+c for c in ('cd783f', 'a45831', 'e7a464', '723b27'))
sea, petrol, pine, ink = '357373', '234e53', '183c40', '162832'
brass, bronze = 'metal:e0a35a', 'metal:9f6137'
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
        pts = [(a*.064*r, -b*.049*r, h) for radius, h in [(1, -.01), (1, 0), (.85, .018), (.47, .032), (.11, .037)]
               for i, (a, b) in enumerate(rim) for r in [radius*(1-.12*(i%2))]]
        faces = [(k+i+1, k+i, k+i+13, k+i+14) for k in range(0, 52, 13) for i in range(12)]
        faces.extend([tuple(range(13)), tuple(reversed(range(52, 65)))])
        submit(brass, pts, faces)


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
        box('enamel:ffffff', (bx, -.034, mid+.002), (bw-.025, .016, h-.022), .006)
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
        slab('wood:e29053', outline, .757, .056, .012, 3)
    # Small dovetail keys on the end grain.
    for i in range(4):
        box(walnut, (-3.165+i*.207, 6.594, .754), (.048, .003, .014), .001)
    for j in range(3):
        box(walnut, (.141, 9.352+j*.217, .754), (.003, .048, .014), .001)


def monitor(key, center, yaw, width):
    height = width*(9/16 if key == 'main' else 16/9)
    with at(center, radians(yaw)):
        base = TOP-center[2]
        lift = .074 if key == 'main' else 0
        if lift:
            box(walnut, (0, .036, base+.058), (1.23, .282, .032), .009, 2)
            for s in sides:
                box(oak, (s*.553, .036, base+.021), (.061, .253, .042), .006)
                rod(brass, (s*.553, -.093, base+.023), (s*.553, -.086, base+.023), .009)
        box(ink, (0, .041, base+lift+.014), (.406, .245, .028), .013, 2)
        box('475459', (0, .041, base+lift+.03), (.382, .221, .01), .004)
        box(ink, (0, .098, (base+lift)/2), (.111, .071, -base-lift), .013, 2)
        box(bronze, (0, .061, base+lift+.065), (.089, .006, .015), .002)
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
        box(pine, (0, .02, .006), (1.206, .446, .012), .005)
        box('enamel:c9c8ba', (0, .02, .012), (1.19, .431, .004), .001)
        for s in sides:
            box('caa46d', (0, .02+.198*s, .0141), (1.155, .003, .0002))
            box('caa46d', (.577*s, .02, .0141), (.003, .397, .0002))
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
    with at((-3.06, 7.728, TOP), radians(14)):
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
    hide, trim, gilt, wheel = ('seat:'+c for c in ('295151', '133436', 'cf934f', '1a292e'))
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
        box(hide, (0, 0, .455), (.58, .529, .14), .064, 5)
        seam = []
        for j in range(4):
            for k in range(5):
                a = pi/2*(j+k/4)
                seam.append(((.226 if j in (0, 3) else -.226)+.064*cos(a),
                             (.201 if j < 2 else -.201)+.064*sin(a), .46))
        sweep('seat:93724a', seam, .004, True)
        for s in sides:
            sx = .316*s
            # Steam-bent arms, broad in the hand with a turned-under nose.
            sweep('seat:985732', [(sx*.68, .102, .382), (sx*.91, .1, .402), (sx, .111, .454),
                                   (sx, .117, .533), (sx, .137, .615), (sx, .169, .662)], .026, n=10)
            rod(gilt, (sx*.76, -.232, .653), (sx, -.136, .675), .019)
            profile = [(-.214, .677), (-.147, .7), (-.015, .726), (.102, .74),
                       (.185, .735), (.226, .716), (.225, .686), (.166, .673),
                       (.051, .677), (-.064, .665), (-.196, .64)]
            with at((sx, 0, 0), pi/2):
                with at((0, 0, 0), pi/2, 'X'):
                    slab('seat:c67740', profile[::-1], 0, .092, .013, 3)
            rod(gilt, (sx, .12, .466), (sx+s*.029, .12, .466), .011)
        # Bent leather shell with an inset rear, piping and brass tacks.
        with at((0, -.30, .794), radians(9), 'X'):
            def arc(x, y, z):
                return (x, y+.086*(x/.30)**2+.012*(z/.3)**2, z)
            perimeter = []
            for j in range(4):
                for k in range(6):
                    a = pi/2*(j+k/5)
                    perimeter.append(((.218 if j in (0, 3) else -.218)+.09*cos(a),
                                      (.236 if j < 2 else -.236)+.09*sin(a)))
                if j in (0, 2):
                    perimeter.extend((i*.062*(j-1), .326*(1-j)) for i in range(-3, 4))
            count = len(perimeter)
            rings = [(.25, -.069), (.82, -.067), (.92, -.06), (.96, -.068), (1, -.029),
                     (1, .015), (.97, .061), (.85, .087), (.52, .092), (.25, .084)]
            pts = [arc(r*a, d, r*b) for r, d in rings for a, b in perimeter]
            faces = [(i+k, i+count+k, (i+1)%count+count+k, (i+1)%count+k)
                     for k in range(0, len(pts)-count, count) for i in range(count)]
            faces.extend([tuple(range(count)), tuple(reversed(range(len(pts)-count, len(pts))))])
            submit(hide, pts, faces, True)
            sweep('seat:946541', [arc(a, -.012, b) for a, b in perimeter], .005, True)
            sweep(trim, [arc(a*.92, -.064, b*.92) for a, b in perimeter], .004, True)
            for s in sides:
                for i in range(11):
                    for a, b in ((.261*s, (i-5)*.042), ((i-5)*.039, .278*s)):
                        p = arc(a, -.071, b)
                        rod(gilt, p, (p[0], p[1]+.016, p[2]), .006, 6)
                for a, b in ((.223, .268), (.249, .243)):
                    for t in sides:
                        p = arc(a*s, -.071, b*t)
                        rod(gilt, p, (p[0], p[1]+.016, p[2]), .006, 6)
            # Dawn insignia on the back, echoing the sun on Ray's pack.
            for z, w in [(.129, .078), (.104, .098)]:
                sweep(gilt, [arc(i*w/10, -.073, z+.005*sin(i*.65)) for i in range(-10, 11)], .003)
            sweep(gilt, [arc(.048*cos(i*pi/16), -.073, .127+.04*sin(i*pi/16))
                         for i in range(17)], .004)
            for i in range(11):
                a = pi*(i+.5)/11
                r = .103 if i%2 else .085
                rod(gilt, arc(.06*cos(a), -.073, .127+.054*sin(a)),
                    arc(r*cos(a), -.073, .127+r*sin(a)), .0023, 5)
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
    # Drooping heart-shaped leaves. Keep stems in the pot and pitch each tip separately.
    for i in range(count):
        inner = i/count
        with at((x, y, h+size*1.403), i*2.4+rand.uniform(-.22, .22)):
            reach = size*(1.56-.93*inner)*rand.uniform(.85, 1.11)
            height = size*(.47+1.88*inner)*rand.uniform(.75, 1.21)
            end = (reach*.56, 0, height)
            rod('628042', (0, 0, 0), end, .0035, 5, .002)
            width = size*rand.uniform(.37, .61)
            droop = size*rand.uniform(.44, 1.07)
            tilt = rand.uniform(-.58, .58)
            points, faces = [], []
            for j, breadth in enumerate((.21, .88, 1, .85, .54, .26, .014)):
                t = j/6
                a = end[0]+size*.82*t
                z = height+.14*size*sin(pi*t)-droop*t*t
                for s in (-1, 0, 1):
                    b = s*width*breadth
                    points.append((a-abs(b)*.73*(1-t), b, z+b*tilt-abs(b)*.41))
                if j:
                    for k in (0, 1):
                        n = 3*j+k
                        # Keep exactly the same diagonal on both sides of each folded leaf.
                        faces.extend([(n-3, n, n+1), (n+1, n-2, n-3)])
            leaf = rand.choice(['6f923d', '919f38', '477339', '8da646', '375e38', 'b2b944'])
            submit(leaf, points, faces, True)
            submit('527537', [(a, b, c-.001) for a, b, c in points], [f[::-1] for f in faces], True)


def coffee():
    with at((-2.603, 7.84, TOP), radians(48)):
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
                if s == 1:
                    with at((0, 0, .011), -pi/2, 'X'):
                        panel('sketch', .207, .259, dict(slot='study'))
                else:
                    for i in range(8):
                        box('c9ad89', (0, .1-i*.026, .0108), (.176, .002, .0006))
                        box('876854', (-.02, .107-i*.026, .0112), (rand.uniform(.066, .131), .005, .0007))
        for j in range(9):
            sweep(bronze, [(.018*cos(i*pi/6), (j-4)*.032, .039+.014*sin(i*pi/6))
                           for i in range(7)], .002, n=4)
        box(clay, (.123, -.142, .012), (.018, .104, .004))
        with at((-.106, -.01, .048), .48):
            rod('e99130', (0, -.124, 0), (0, .093, 0), .009, 6)
            rod('f0bb75', (0, .093, 0), (0, .121, 0), .009, 6, .001)
            rod(petrol, (0, -.132, 0), (0, -.112, 0), .01)


def speaker(x, y, yaw):
    # Low two-way monitors keep the sightline over the left cabinet clear.
    with at((x, y, TOP), radians(yaw)):
        box(ink, (0, 0, .006), (.163, .167, .012), .004)
        box('wood:b66635', (0, 0, .127), (.188, .192, .236), .011, 2)
        box('412b23', (0, -.096, .127), (.165, .007, .214), .003)
        for s in sides:
            for t in sides:
                rod(bronze, (s*.07, -.099, .127+t*.094), (s*.07, -.104, .127+t*.094), .005, 6)
        # A recessed cone, rubber surround and domed dust cap.
        with at((0, -.1, .099), pi/2, 'X'):
            rim = [(.073, 0), (.071, .008), (.064, .008), (.062, .003)]
            turn(bronze, (0, 0, 0), rim, 20, False)
            turn('171c20', (0, 0, 0), [(.064, .002), (.059, .012), (.052, .013), (.047, .007)], 20, False)
            turn('444049', (0, 0, 0), [(.047, .007), (.019, .001)], 20, False)
            turn('1a2025', (0, 0, 0), [(.023, .001), (.02, .011), (.011, .018)], 16)
        with at((0, -.1, .197), pi/2, 'X'):
            disc(brass, 0, 0, 0, .031, .004, 16)
            disc(ink, 0, 0, .004, .027, .004, 16)
            turn(bronze, (0, 0, .008), [(.013, 0), (.012, .006), (.006, .011)], 12)


def film_camera():
    # Keep the album artwork exposed. The short sea-green case supports the camera.
    silver, black = 'metal:e6dac1', '22232a'
    with at((-.952, 9.62, TOP), radians(6)):
        box(petrol, (0, 0, .055), (.288, .23, .11), .012, 2)
        box(sea, (0, 0, .112), (.296, .236, .038), .009, 2)
        box(brass, (0, -.121, .089), (.046, .01, .051), .004)
        for s in sides:
            box(bronze, (s*.127, -.119, .112), (.022, .008, .031), .003)
        with at((0, .013, .131), radians(19)):
            box(silver, (0, 0, .074), (.241, .103, .148), .012, 2)
            box(black, (0, -.001, .067), (.245, .106, .103), .009, 2)
            box('44312c', (-.096, -.054, .068), (.043, .024, .101), .009)
            box(ink, (.073, -.053, .134), (.046, .005, .019), .002)
            box('7097a0', (.07, -.056, .134), (.031, .002, .012))
            with at((0, 0, .146), pi/2, 'X'):
                slab(silver, [(-.052, 0), (.052, 0), (.031, .037), (-.031, .037)], 0, .099, .004)
            box(black, (0, -.051, .163), (.046, .005, .015), .002)
            for s in sides:
                disc(black, s*.087, 0, .148, .024, .013, 14)
                disc(silver, s*.087, 0, .161, .022, .005, 14)
                disc(bronze, s*.087, 0, .166, .008, .003, 10)
            disc(brass, -.067, -.035, .148, .011, .008, 10)
            # Concentric metal mount and focus rings around blue-coated optical glass.
            with at((0, -.053, .079), pi/2, 'X'):
                disc(silver, 0, 0, 0, .071, .014)
                disc(black, 0, 0, .014, .067, .094)
                for z, c in [(.023, bronze), (.037, '393a3e'), (.081, '393a3e'), (.099, silver)]:
                    disc(c, 0, 0, z, .068, .005)
                turn('10191f', (0, 0, 0), [(.067, .108), (.059, .117), (.046, .117), (.042, .108)], 24, False)
                turn('153345', (0, 0, .108), [(.043, 0), (.036, .006), (.024, .009)], 20)
                disc('091725', 0, 0, .117, .023, .001)
                disc('73b6bb', -.017, .016, .118, .008, .001, 10)
                disc('cee8dc', -.006, .027, .116, .003, .001, 8)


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
    # Pen crock behind the album.
    with at((-.69, 9.809, TOP)):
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
                         for k in ('main', 'side', 'photo', 'album', 'glow', 'indicator', 'sketch')]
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
                              export_image_format='JPEG', export_jpeg_quality=88,
                              export_vertex_color='ACTIVE', export_materials='EXPORT',
                              export_texcoords=True, export_extras=True, export_cameras=False,
                              export_lights=False, export_animations=False)
    with GLB.open('rb') as src:
        src.seek(12)
        length, kind = struct.unpack('<I4s', src.read(8))
        gltf = json.loads(src.read(length))
    meshes = {m['name']: m['primitives'] for m in gltf['meshes']}
    assert set(meshes) == set(NAMES.values()), meshes.keys()
    assert len(gltf['images']) == 11, [img['name'] for img in gltf['images']]
    materials = {m['name']: m for m in gltf['materials']}
    for name in ('DeskChair', 'DeskTimber'):
        assert 'normalTexture' in materials[name]
    assert 'metallicRoughnessTexture' in materials['DeskTimber']['pbrMetallicRoughness']
    total = 0
    for key, name in NAMES.items():
        parts = meshes[name]
        assert len(parts) == 1
        attrs = parts[0]['attributes']
        if key in ('main', 'side', 'photo', 'album', 'wood', 'seat', 'enamel', 'sketch'):
            assert 'TEXCOORD_0' in attrs
        if key in ('wood', 'paint', 'metal', 'seat', 'enamel'):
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
    plant(-3.087, 7.29, TOP, .091, 'dbc28b', 19)
    plant(-.161, 9.707, TOP, .148, 'b65d36', 26)
    coffee()
    notes()
    keepsakes()
    computer_tower()
    headphones()
    speaker(-3.164, 8.112, 85)
    speaker(-1.251, 9.633, 3)
    film_camera()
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
    sky.inputs[0].default_value = (.4, .58, 1, 1)
    sky.inputs[1].default_value = .195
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
    bs.inputs['Roughness'].default_value = .66
    # The studio floor shares the wood texture but is never part of the GLB.
    tree = ground.node_tree
    grain = tree.nodes.new('ShaderNodeTexImage')
    grain.image = next(im for im in bpy.data.images if 'DeskAsh.' in im.name or im.name == 'DeskAsh')
    color = tree.nodes.new('ShaderNodeMixRGB')
    color.blend_type = 'MULTIPLY'
    color.inputs[0].default_value = .56
    color.inputs[1].default_value = (*linear('514342'), 1)
    tree.links.new(grain.outputs[0], color.inputs[2])
    tree.links.new(color.outputs[0], bs.inputs['Base Color'])
    for point in bpy.context.object.data.uv_layers.active.data:
        point.uv = (point.uv.x*64, point.uv.y*119)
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

    light('AREA', (-5.5, 6.7, 3.6), (.46, .72, 1), 235, 4.2)
    light('AREA', (1.5, 5.4, 2.83), (1, .87, .74), 340, 3.6)
    light('AREA', (.96, 8.36, 2.37), (.47, .76, 1), 68, 2.1)
    light('AREA', (-1.65, 10.72, 2.95), (1, .56, .25), 136, 2.3)
    light('POINT', (-2.759, 7.389, 1.599), (1, .42, .09), 23, .079)
    light('SUN', (-9.2, 5.3, 5.12), (1, .49, .18), 8.9, .014)

    # Project window and leaf shadows. The light flags are separate from the GLB.
    verts, faces = [], []

    def shadow(shape):
        start = len(verts)
        verts.extend((x, y, 3.15) for x, y in shape)
        faces.append(tuple(range(start, len(verts))))

    for x0, x1 in [(-24, -8.44), (-7.67, -7.56), (-5.86, -5.75), (-3.73, 20)]:
        shadow([(x0, -15), (x1, -15), (x1, 25), (x0, 25)])
    for y0, y1 in [(-15, 4.6), (5.94, 6.03), (7.8, 7.91), (8.65, 25)]:
        shadow([(-8.44, y0), (-3.73, y0), (-3.73, y1), (-8.44, y1)])
    rng = Random(113)
    for cx, cy in [(-7.3, 5.48), (-7.02, 6.42), (-6.27, 7.95), (-5.42, 7.61),
                   (-7.35, 7.4), (-4.19, 6.99), (-6.74, 4.81), (-5.91, 5.45)]:
        for _ in range(56):
            x, y = rng.gauss(cx, .357), rng.gauss(cy, .31)
            angle, r = rng.uniform(0, pi), rng.uniform(.054, .143)
            c, s = r*cos(angle), r*sin(angle)
            shadow([(x+a*c-b*s, y+a*s+b*c) for a, b in
                    [(-1, 0), (-.46, -.36), (.25, -.4), (1, 0), (.19, .35), (-.47, .29)]])
    mesh = bpy.data.meshes.new('Light flags')
    mesh.from_pydata(verts, [], faces)
    flags = bpy.data.objects.new('Light flags', mesh)
    scene.collection.objects.link(flags)
    flags.visible_camera = flags.visible_diffuse = flags.visible_glossy = False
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
