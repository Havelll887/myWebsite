"""Dawn Bay | free-standing west terrace, record sideboard and entrance runner.
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P assets/blender/cabin_decor.py -- --export
"""
import sys
from functools import lru_cache
from math import cos, sin, pi, tau, sqrt, copysign
from pathlib import Path

import bpy
from mathutils import Vector, Euler

if not bpy.app.background or bpy.data.filepath:
    raise RuntimeError("Use a fresh background process with --factory-startup")

bpy.ops.wm.read_factory_settings(use_empty=True)
root = Path(__file__).resolve().parents[2]
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
floor = .33
sides = (-1, 1)
oak, teak, walnut, dark = "CE8040", "A95D2D", "743A21", "422532"
honey, cane, wheat = "F1B65E", "DC9045", "F5CD8C"
brass, ink, sea, aqua = "E8AD54", "143948", "14686E", "4EAFA9"
cream, milk, sand, rust = "FFF0CE", "FFFBED", "E4BD8B", "C14F2D"


def node(name, parent=None, at=(0, 0, 0), yaw=0, data=None):
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.parent, obj.location, obj.rotation_euler.z = parent, at, yaw
    return obj


# Blender +Y runs towards the rear wall. The glTF exporter maps (X,Y,Z) to (X,Z,-Y).
def placed(name, u, v, angle=0):
    return node(name, at=(u, -v, floor), yaw=-angle)


@lru_cache(None)
def finish(key):
    mat = bpy.data.materials.new("BayDecor_" + key)
    mat.use_nodes = True
    mat.use_backface_culling = key not in ('Cloth', 'Petals', 'Shade')
    tree = mat.node_tree
    shader = tree.nodes.get('Principled BSDF')
    color = tree.nodes.new('ShaderNodeVertexColor')
    color.layer_name = "Dye"
    tree.links.new(color.outputs['Color'], shader.inputs['Base Color'])
    shader.inputs['Roughness'].default_value = {
        'Glaze': .23, 'Glass': .13, 'Brass': .31, 'Cloth': .9, 'Record': .29
    }.get(key, .61)
    if key == 'Brass':
        shader.inputs['Metallic'].default_value = .61
    if key == 'Glass':
        mat.blend_method = 'BLEND'
        shader.inputs['Alpha'].default_value = .115
    if key == 'Shade':
        shader.inputs['Emission Color'].default_value = (1, .42, .095, 1)
        shader.inputs['Emission Strength'].default_value = .65
    return mat


@lru_cache(None)
def rgb(code):
    return tuple(int(code[i:i+2], 16)/255 for i in (0, 2, 4)) + (1,)


def circle(n):
    return [tau*j/n for j in range(n)]


def unit(n):
    return [j/n for j in range(n+1)]


def spow(t, p):
    return copysign(abs(t)**p, t)


class Batch:
    """Share vertices within each sweep, then batch by finish at each movable root."""
    def __init__(self):
        self.points, self.faces, self.dyes, self.smooth = [], [], [], []

    def patch(self, points, faces, color, smooth=True):
        i = len(self.points)
        self.points.extend(points)
        self.faces.extend(tuple(j+i for j in face) for face in faces)
        self.dyes.extend(color if isinstance(color, list) else [color]*len(faces))
        self.smooth.extend([smooth]*len(faces))

    def grid(self, rows, color, wrap=True, loop=False, caps=False, smooth=True):
        # Rows of closed rings, or an open cloth strip. +column cross +row faces out.
        m, n = len(rows), len(rows[0])
        faces, dyes = [], []
        for i in range(m if loop else m-1):
            a, b = i*n, (i+1)%m*n
            for j in range(n if wrap else n-1):
                k = (j+1)%n
                faces.append((a+j, a+k, b+k, b+j))
                dyes.append(color(i, j) if callable(color) else color)
        if caps:
            faces += [tuple(reversed(range(n))), tuple(range((m-1)*n, m*n))]
            dyes += [dyes[0], dyes[-1]]
        self.patch([v for row in rows for v in row], faces, dyes, smooth)
        if caps:
            self.smooth[-2:] = [False]*2

    def lathe(self, xy, rz, color, n=20, smooth=True, caps=True):
        x, y = xy
        rows = [[(x+r*cos(t), y+r*sin(t), z) for t in circle(n)] for r, z in rz]
        self.grid(rows, color, caps=caps, smooth=smooth)

    def tube(self, path, radius, color, n=6, loop=False, caps=True):
        path = list(map(Vector, path))
        rows, axis = [], None
        for i, point in enumerate(path):
            p = path[i-1] if i or loop else path[0]
            q = path[(i+1)%len(path)] if i < len(path)-1 or loop else point
            tangent = (q-p).normalized()
            if axis is None:
                axis = tangent.orthogonal().normalized()
            axis = (axis-tangent*axis.dot(tangent)).normalized()
            cross = tangent.cross(axis)
            r = radius[i] if isinstance(radius, list) else radius
            rows.append([point+r*(axis*cos(t)+cross*sin(t)) for t in circle(n)])
        self.grid(rows, color, loop=loop, caps=caps and not loop)

    def hoop(self, xy, r, z, width, color, n=28, section=5):
        self.tube([(xy[0]+r*cos(t), xy[1]+r*sin(t), z) for t in circle(n)],
                  width, color, section, loop=True)

    def leg(self, a, b, r1, r2, color):
        # Horizontal end cuts keep splayed feet flush with the finished floor.
        self.grid([[(x+r*cos(t), y+r*sin(t), z) for t in circle(9)]
                   for (x,y,z),r in ((a,r1),(b,r2))], color, caps=True)

    def box(self, center, size, color, bevel=0, rot=(0, 0, 0)):
        x, y, z = (v/2 for v in size)
        b = bevel
        matrix, at = Euler(rot).to_matrix(), Vector(center)
        rows = []
        for h, d in ([(-z, b), (b-z, 0), (z-b, 0), (z, b)] if b else [(-z, 0), (z, 0)]):
            a, c = x-d, y-d
            corners = [(-a, -c), (a, -c), (a, c), (-a, c)]
            if b:
                f = b-.55*d
                corners = [(-a+f,-c),(a-f,-c),(a,f-c),(a,c-f),(a-f,c),(f-a,c),(-a,c-f),(-a,f-c)]
            rows.append([at + matrix @ Vector((u,v,h)) for u,v in corners])
        self.grid(rows, color, caps=True, smooth=False)

    def emit(self, parent, key, name=None):
        name = name or parent.name + key
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.points, [], self.faces)
        assert not mesh.validate(), name
        mesh.polygons.foreach_set('use_smooth', self.smooth)
        layer = mesh.color_attributes.new(name='Dye', type='BYTE_COLOR', domain='CORNER')
        layer.data.foreach_set("color_srgb", [v for face, dye in zip(self.faces, self.dyes)
                                              for v in rgb(dye)*len(face)])
        mesh.materials.append(finish(key))
        mesh.update()
        return node(name, parent, data=mesh)


# U-shaped continuous steam-bent arm rail. All radial dimensions include
# the rounded return at each end, so the wrap stays clear of the glass-side walk.
def rim(t, z, offset=0):
    r = (abs(cos(t))**2.65 + abs(sin(t))**2.65)**(-1/2.65)
    return Vector(((.455*r+offset)*cos(t), (.443*r+offset)*sin(t), z))


def arm_z(t):
    if sin(t) < -.26:
        # Shorten the two outer spokes where the hand grip curls down.
        return .696-.044*(max(0, -sin(t)-.5)/.14)**1.5
    return .696 + .292*(.5+.5*sin(pi*(sin(t)-.37)/1.26))


def rattan(parent):
    b = Batch()
    # Splayed legs and paired binding collars.
    for x in sides:
        for y in sides:
            foot = (.305*x, .29*y, 0)
            b.leg(foot, (.278*x, .26*y, .31), .032, .042, teak)
            for h, c in ((.009, walnut), (.032, cane), (.094, honey)):
                b.lathe((x*(.305-h*.09), y*(.29-h*.1)), [(.037,h),(.037,h+.013)], c, 9)
    for h, r, c in ((.135,.021,teak),(.164,.013,cane),(.292,.021,teak),(.326,.018,cane)):
        b.tube([rim(t,h,-.013) for t in circle(40)], r, c, 7, loop=True)
    b.grid([[rim(t,h,-.033) for t in circle(36)] for h in (.269,.341)], walnut, caps=True)
    for j, t in enumerate(circle(52)):
        b.tube([rim(t-.023,.142,-.014),rim(t+.023,.301,-.014)],
               .011, (oak,cane,teak,cane)[j%4], 5, caps=False)
    for i, h in enumerate((.203,.223)):
        b.tube([rim(t,h,-.014+.014*cos(26*t+i*pi)) for t in circle(104)],
               .007, (honey,oak)[i], 4, loop=True)
    # The spokes bow out very slightly under the tension of the weft.
    span = pi+1.39
    def reed(t, a, d=0):
        return rim(t, .316 + (arm_z(t)-.316)*a, d+.009*sin(pi*a))
    for j in range(33):
        t = span*j/32-.695
        b.tube([reed(t,a) for a in (0,.5,1)], .020 if j%8 == 0 else .012,
               (teak,cane,oak,honey)[j%4], 7 if j%8==0 else 5, caps=False)
    for i, a in enumerate((.13,.18,.48,.53,.805,.855,.905)):
        b.tube([reed(span*j/64-.695, a, .014*cos(j*pi/2+i*pi)) for j in range(65)],
               .0072, (honey,oak,cane,wheat,cane,oak,honey)[i], 4, caps=False)
    # Rolled hand grips curl down into the lower rail.
    rail = [rim(-.695,.305), rim(-.748,.49), rim(-.755,.565), rim(-.737,.616),
            rim(-.698,.653), rim(-.628,.678), rim(-.54,.692)]
    rail += [rim(t,arm_z(t)) for t in [u*(pi+.92)-.46 for u in unit(38)]]
    rail += [Vector((-x,y,z)) for x,y,z in rail[:7][::-1]]
    b.tube(rail, .029, "C47732", 9)
    for side in sides:
        for t in (-.49, .14, .82):
            for j in range(-2, 3):
                a = t+j*.021
                p, q = [rim(k,arm_z(k)) for k in (a-.009,a+.009)]
                p.x *= side
                q.x *= side
                b.tube([p,q], .032, (wheat,teak,honey)[abs(j)], 8, caps=False)
    b.emit(parent, 'Cane')


# Puffed canvas cover. Rings pinch at the seam and the corners pull away
# from the filling. The print follows the actual curved front of the pillow.
def pillow(b, center, angles, size, color, welt, sun=False):
    matrix = Euler(angles).to_matrix()
    x, y, z = size
    def cover(u, v, back=False, lift=0):
        r = (abs(u)**5 + abs(v)**5)**.2
        pinch = (abs(u*v)**2)*r
        depth = y*sqrt(max(0,1-r*r))*(1-.11*pinch)
        return Vector(center) + matrix @ Vector((x*u*(1+.075*pinch),
            (depth+lift)*(1 if back else -1), z*v*(1+.085*pinch)))
    def ring(r, back=False):
        return [cover(r*spow(cos(t),.4),r*spow(sin(t),.4),back) for t in circle(32)]
    radii = [.23,.45,.65,.80,.91,.97,1]
    b.grid([ring(r,True) for r in radii] + [ring(r) for r in radii[-2::-1]],
           color, caps=True)
    b.tube(ring(1), .005, welt, 5, loop=True)
    if not sun:
        return
    def embroidery(u,v):
        return cover(u, v-.16, lift=.005)
    for i in range(9):
        t = pi*i/8
        a, d = .425, .69 if i%2==0 else .575
        b.tube([embroidery(r*cos(t),r*sin(t)) for r in (a,(a+d)/2,d)],
               [.027*x, .036*x, .021*x], cream, 6)
    b.tube([embroidery(.345*cos(pi*u),.345*sin(pi*u)) for u in unit(20)], .005, milk)
    for h, w in ((-.015,.515),(-.105,.39),(-.19,.235)):
        b.tube([embroidery(u*w,h) for u in (-1,-.5,0,.5,1)], .004, cream, 5)


def blanket(b):
    # Wrap one textile continuously across the rolling arm, with fluted folds,
    # short twisted tassels, two fine contrasting hems and a free hanging end.
    def point(u, v):
        t = -.66+.9*u
        wrinkle = .011*sin(8*pi*u+.8*v) + .004*cos(13*pi*u-1.7*v)
        h = arm_z(t)
        if v < 0:
            d = -.052+.005*v + wrinkle
            h += v*(h-.49)
        elif v <= 1:
            d = -(.052-wrinkle)*cos(pi*v)
            h += (.053+wrinkle)*sin(pi*v)
        else:
            d = .049+wrinkle+.008*(v-1)
            h -= (v-1)*(.416+.025*cos(5*pi*u)+.014*sin(11*pi*u))
        return rim(t,h,d)
    rows = [-1,-.65,-.31,0,.16,.32,.5,.68,.84,1,1.25,1.55,1.81,1.89,1.93,1.97,2]
    def stripe(i,j):
        if i in (13,15):
            return sand if i==13 else milk
        return (cream,cream,cream,aqua,sea,sea,sea,aqua)[j%8]
    b.grid([[point(u,v) for u in unit(36)] for v in rows], stripe, wrap=False)
    for u in (0,1):
        b.tube([point(u,v) for v in rows],.004,cream,5)
    for j, u in enumerate(unit(30)):
        p = point(u,2)
        b.tube([p,p+Vector((.003,.002*sin(j),-.016)),p+Vector((.006,.008*sin(j),-.068+.012*sin(3*j)))],
               [.004,.003,.005], cream if j%3 else sand,4)


def chair(name, u, v, angle, first):
    chair_root = placed(name,u,v,angle)
    node(name+'Seat', chair_root, (0,-.09,.48))
    rattan(chair_root)
    b = Batch()
    sections = [(.315,-.111),(.326,-.062),(.351,-.035),(.394,-.027),(.436,-.034),
                (.462,-.058),(.477,-.12),(.48,-.22)]
    b.grid([[rim(t,h,d) for t in circle(36)] for h,d in sections],
           lambda i,j: ("D19C66","ECC58E","F5D8A5","FFE8BF","FFF0D6",milk,milk)[i],caps=True)
    for h,d in ((.341,-.04),(.45,-.041)):
        b.tube([rim(t,h,d) for t in circle(36)],.005,sand,5,loop=True)
    pillow(b,(0,.285,.739),(-.19, -.055 if first else .056,0),(.336,.103,.278),cream,sand)
    if first:
        pillow(b,(-.04,.113,.682),(-.286,.122,-.07),(.239,.091,.217),"E86B0A","FFBC56",True)
        blanket(b)
    else:
        pillow(b,(.055,.106,.671),(-.269,-.127,.09),(.241,.094,.209),"FBEBCC","338080")
    b.emit(chair_root,'Cloth')
    return chair_root


def citrus(b, center, normal, r):
    # Visible rind, pith and individual pulp segments just under the glass.
    c, n = Vector(center), Vector(normal).normalized()
    x = n.orthogonal().normalized()
    y = n.cross(x)
    def p(t, s, h=0):
        return c+r*(s*(cos(t)*x+sin(t)*y)+h*n)
    b.grid([[p(t,s,h) for t in circle(20)] for s,h in ((1,-.13),(1,0),(.88,.03))],
           lambda i,j: "F68C11" if i==0 else "FFBC33")
    b.patch([p(t,.885,.025) for t in circle(20)],[tuple(range(20))],"FFF0A0",False)
    for i in range(8):
        a = pi*i/4
        b.patch([p(a+u,s,.047) for u,s in ((.14,.13),(.06,.79),(.39,.82),(.72,.79),(.64,.13))],
                [(0,1,2,3,4)], ("FFB615","FFCA27")[i%2],False)


def tea(parent):
    b, glass = Batch(), Batch()
    for i, (x,y) in enumerate(((.084,.027),(-.091,-.188),(-.066,.197))):
        big = i == 0
        r = .094 if big else .055
        z = .452
        # Blown glass with the liquid and bubbles kept in the opaque pass.
        if big:
            shape = [(.068,0),(.076,.008),(.096,.046),(.098,.09),(.089,.15),
                     (.058,.199),(.06,.26),(.071,.273)]
            liquid = [(.071,.014),(.09,.046),(.093,.09),(.083,.15),(.08,.155)]
            handle = [(x,y-d,z+h) for d,h in ((.055,.231),(.109,.239),(.144,.222),
                      (.159,.179),(.15,.127),(.122,.081),(.09,.068))]
            glass.tube(handle,.011,"F6DDAE",8)
            b.tube([(x-.01,y,z) for x,y,z in handle[1:6]],.0017,milk,4)
            # Pinched pouring lip at the rim.
            glass.grid([[(x+d*cos(t),y+d*sin(t)+max(0,sin(t))**18*f,z+h)
                         for t in circle(28)] for d,h,f in ((.06,.26,0),(.069,.273,.025),
                         (.07,.279,.026),(.064,.28,.026),(.055,.26,0))],"FFEDC4")
        else:
            shape = [(.042,0),(.048,.007),(.055,.129)]
            liquid = [(.044,.012),(.048,.077),(.048,.088)]
            glass.hoop((x,y),r,z+.129,.003,"FFF3D9",20)
        rim = shape[-1][1]
        glass.lathe((x,y),[(d,z+h) for d,h in shape], "F9CE88",24,caps=False)
        glass.hoop((x,y),shape[0][0],z+.005,.004,"FFF4D7",20)
        b.lathe((x,y),[(d,z+h) for d,h in liquid],
                lambda k,j: ("802609","A3400A","CB4906","E56C0D")[k],24)
        # Short reflected streaks read even without an environment texture.
        for angle, length in ((2.72,.89),(2.84,.76)):
            b.tube([(x+(d+.001)*cos(angle), y+(d+.001)*sin(angle), z+h)
                    for d,h in (shape[1:5] if big else [(.051,.057),(.055,rim*length)])],
                   .0018, milk, 4)
        if big:
            citrus(b,(x-.091,y-.004,z+.113),(-1,0,.09),.045)
            citrus(b,(x-.052,y+.061,z+.067),(-.6,.84,.08),.037)
            citrus(b,(x+.012,y+.01,z+.159),(.15,.1,1),.043)
        else:
            citrus(b,(x,y+.038,z+.115),(-.73,-.61,.19),.027)
            for j in sides:
                glass.box((x+j*.019,y,z+.09),(.031,.031,.031),milk,.004,(.1,j*.28,.4))
    b.emit(parent,'Glaze','CitrusTea')
    glass.emit(parent,'Glass')


def table():
    group = placed("TerraceTable",-6.96,-7.91)
    node("TeaService",group,(0,0,.452))
    b = Batch()
    # Straw sun mat. Offset stitches alternate on either side of the braided edge.
    rings = [.02,.422,.44,.49,.506,.548,.562,.599,.614,.665,.68,.713,.73,.756,.775]
    b.lathe((0,0),[(.021,0),(.021,.007)],sand,16)
    colors = [sand,oak,"EBC386",cream,"E2AF6D",oak,wheat,cream,sand,teak,honey,sand,cream,cane]
    b.grid([[(r*cos(t),r*sin(t),.007+.003*(i%2)) for t in circle(72)]
            for i,r in reversed(list(enumerate(rings)))],
           lambda i,j: colors[-1-i] if i!=6 or j%2 else teak)
    for j, t in enumerate(circle(72)):
        b.tube([(r*cos(a),r*sin(a),.01) for r,a in ((.763,t-.046),(.79,t-.023),
                (.795,t),(.79,t+.023),(.763,t+.046))], .009, wheat if j%2 else sand,4,caps=False)
    for x in sides:
        for y in sides:
            b.box((x*.226,y*.226,.201),(.068,.068,.38),teak,.006,(.065*y,-.065*x,0))
            b.box((x*.235,y*.235,.055),(.07,.07,.029),walnut,.004)
            b.box((x*.22,y*.22,.301),(.071,.071,.012),honey)
    for s in sides:
        b.box((0,s*.221,.344),(.425,.045,.073),walnut,.004)
        b.box((s*.221,0,.344),(.045,.425,.073),teak,.004)
    for i in range(2):
        b.box((0,0,.135),(.648,.044,.059),oak,.006,(0,0,(2*i+1)*pi/4))
    b.lathe((0,0),[(.39,.359),(.436,.385),(.44,.411),(.435,.431),(.428,.437)],
            lambda i,j: [teak,oak,cane,honey][i],44)
    b.hoop((0,0),.432,.387,.006,walnut,44)
    # Clip individual planks to a common circular rim.
    for i in range(8):
        width = .844/8
        pts = []
        for u in unit(6):
            x = -.422 + width*i + .001 + (width-.002)*u
            pts.append((x, sqrt(.422**2-x*x)))
        profile = [(x,-y) for x,y in pts]+pts[::-1]
        b.grid([[(x,y,h) for x,y in profile] for h in (.436,.441)],
               ("DB924B","D38B43","DF9C55","E2A05B")[i%4],caps=True,smooth=False)
    b.lathe((0,0),[(.291,.441),(.296,.446),(.292,.452)],cream,40)
    for r,c in ((.289,sea),(.276,honey),(.267,teak)):
        b.hoop((0,0),r,.452,.0024,c,40,4)
    b.emit(group,'Wood')
    tea(group)


def daisies():
    group = placed("TerraceDaisies",-6.38,-6.25)
    b = Batch()
    pot = [(.092,0),(.098,.012),(.143,.049),(.159,.131),(.147,.188),(.124,.219),
           (.137,.224),(.138,.236),(.119,.241),(.115,.218)]
    b.lathe((0,0),pot,lambda i,j: [ink,sea,"217776","309193","479FA1",sea,sea,honey,ink][i],24)
    for z,r,c in ((.028,.117,honey),(.19,.146,wheat),(.208,.134,honey)):
        b.hoop((0,0),r,z,.003,c,24)
    b.emit(group,"Glaze")
    b = Batch()
    green = ("508035","86AD35","A2BC3A","347158","668D24")
    for i in range(27):
        t = i*2.4
        r = .156 + .064*sin(3.8*i)
        h = .291+.066*cos(i*1.8)
        vx, vy = Vector((cos(t),sin(t),0)), Vector((-sin(t),cos(t),0))
        rows = []
        for u in (0,.35,.68,1):
            p = (.057+(r-.057)*u)*vx + Vector((0,0,.223+u*(h-.223)+.094*sin(pi*u)))
            w = .004+.04*sin(pi*u)
            rows.append([p-w*vy,p+Vector((0,0,.012*sin(pi*u))),p+w*vy])
        b.grid(rows,lambda k,j: green[(i+j)%len(green)],wrap=False)
    flowers = [(0,0,.558,.052),(-.118,-.068,.412,.054),(.05,.083,.506,.052),
               (-.075,.105,.44,.045),(.078,-.111,.472,.046),(-.021,-.129,.392,.038),
               (-.053,.003,.475,.059),(.141,.026,.413,.047),(.067,.15,.405,.039)]
    for i,(x,y,z,r) in enumerate(flowers):
        p = Vector((x,y,z))
        normal = Vector((x*5-.44,y*6,.64+.14*cos(i))).normalized()
        a = normal.orthogonal().normalized()
        d = normal.cross(a)
        b.tube([(x*.29,y*.29,.222),(x*.70,y*.71,z-.116),p],.0042,"65853B",5,caps=False)
        for j,t in enumerate(circle(11)):
            ray, side = a*cos(t)+d*sin(t), d*cos(t)-a*sin(t)
            pts = [p+r*(ray*u+side*v+normal*w) for u,v,w in
                   ((.12,0,0),(.68,-.17,.05),(.96,-.092,.19),(1,.083,.21),(.68,.17,.062))]
            b.patch(pts,[(0,1,2,3,4)], milk if (i+j)%3 else cream)
        b.tube([p-normal*r*.054,p+normal*r*.11,p+normal*r*.18],
               [r*.32,r*.307,r*.19],"FAB51D",9)
    b.emit(group,'Petals')


def sideboard():
    group = placed('FrontWindowConsole',9.40,4.855,pi)
    b, metal = Batch(), Batch()
    for s in sides:
        for t in sides:
            p, q = (s*1.019,t*.175,0), (s*.968,t*.144,.214)
            b.leg((s*1.011,t*.17,.034),q,.029,.046,walnut)
            metal.leg(p,(s*1.01,t*.169,.039),.027,.032,brass)
        b.box((s*1.086,0,.466),(.056,.423,.5),teak,.006)
        b.box((s*.395,0,.466),(.045,.419,.5),teak,.006)
    b.box((0,.192,.467),(2.15,.032,.524),"482622")
    b.box((0,0,.191),(2.254,.448,.059),teak,.009)
    b.box((0,0,.731),(2.3,.47,.058),oak,.009)
    b.box((0,-.213,.696),(2.22,.013,.019),walnut)
    metal.box((0,-.232,.725),(2.27,.005,.006),brass)
    # Tambour slider on the left, two wide recessed drawers on the right.
    b.box((-.739,-.176,.454),(.643,.05,.463),walnut)
    for i in range(21):
        x = -1.043+.0304*i
        b.box((x,-.206,.454),(.025,.022,.458),(oak,teak,"BC713D")[i%3],.004)
    metal.tube([(-.513,-.222,.379),(-.513,-.222,.529)],.011,brass,8)
    for h in (.379,.529):
        metal.tube([(-.513,-.207,h),(-.513,-.222,h)],.008,brass)
    for h in (.339,.572):
        b.box((.737,-.178,h),(.632,.066,.223),teak,.007)
        b.box((.737,-.213,h),(.576,.012,.169),"C57A42",.004)
        metal.tube([(.648,-.228,h+.028),(.826,-.228,h+.028)],.007,brass,8)
        for x in (.655,.819):
            metal.tube([(x,-.211,h+.028),(x,-.228,h+.028)],.006,brass)
    # LP sleeves all face the room. One square jacket shows a sail at sunset.
    colors = (ink,rust,cream,sea,oak,"E6B052","61443D")
    for i in range(12):
        x = -.34+i*.021
        h = .326+.006*sin(4*i)
        b.box((x,-.022,.221+h/2),(.019,.314,h),colors[i%7])
        for a in (.26,.48):
            b.box((x,-.182,a),(.015,.008,.009),honey)
    b.box((.151,-.119,.394),(.346,.039,.346),sea,.005)
    b.box((.151,-.142,.394),(.315,.01,.316),"F5C377")
    def jacket(points, c, d):
        b.patch([(.151+x,-.148-d*.001,.394+z) for x,z in points],
                [tuple(range(len(points)))],c,False)
    jacket([(-.018+.086*cos(t),.033+.086*sin(t)) for t in circle(26)],rust,0)
    jacket([(-.158,-.157),(.158,-.157),(.158,.02),(.04,-.013),(-.09,.021),(-.158,.018)],aqua,1)
    jacket([(-.158,-.157),(.158,-.157),(.158,-.061),(.067,-.034),(-.158,-.072)],ink,2)
    jacket([(-.047,-.065),(.091,-.065),(.072,-.085),(-.024,-.085)],teak,3)
    jacket([(.008,-.047),(.049,.073),(.049,-.047)],milk,4)
    jacket([(.057,-.047),(.057,.033),(.096,-.047)],cream,4)
    # Belt-drive turntable, static pickup and separate LP with a centred spindle.
    b.box((-.711,0,.783),(.551,.392,.039),walnut,.006)
    b.box((-.711,0,.817),(.558,.396,.045),cane,.008)
    b.box((-.711,0,.843),(.533,.377,.014),"225058",.004)
    platter = (-.773,-.005)
    metal.lathe(platter,[(.165,.848),(.165,.869)],"CC9754",40)
    metal.lathe(platter,[(.005,.865),(.005,.898)],brass,10)
    record = node("FrontWindowVinyl",group,(*platter,.87))
    vinyl = Batch()
    vinyl.lathe((0,0),[(.157,0),(.157,.006),(.15,.008)],"151C2A",48)
    for r in (.135,.118,.092):
        vinyl.hoop((0,0),r,.008,.0008,"344350",36,3)
    vinyl.lathe((0,0),[(.054,.007),(.054,.009)],rust,28)
    vinyl.hoop((0,0),.037,.01,.0015,honey,24)
    vinyl.emit(record,"Record")
    metal.lathe((-.501,.123),[(.031,.85),(.031,.904)],brass,12)
    metal.tube([(-.501,.122,.903),(-.517,-.041,.902),(-.593,-.119,.889)],.007,brass,8)
    b.box((-.597,-.122,.887),(.029,.048,.021),ink,.003,(0,0,-.69))
    for x in (-.488,-.538):
        metal.lathe((x,-.155),[(.016,.848),(.016,.869)],brass,12)
    node("FrontWindowTea",group,(.271,0,.79))
    b.box((.28,0,.779),(.609,.318,.038),walnut,.012)
    for x,y,h,r,c in ((.077,.053,.172,.067,sea),(.233,.05,.131,.062,rust)):
        b.lathe((x,y),[(r-.006,.798),(r,.804),(r,.782+h),(r-.007,.79+h)],c,16)
        metal.lathe((x,y),[(r,.783+h),(r,.795+h),(r-.009,.801+h)],brass,16)
        metal.hoop((x,y),r,.823,.0025,brass,16,4)
        b.box((x,y-r,.804+.49*h),(.042,.004,.048),cream)
    for x in (.389,.517):
        b.lathe((x,-.057),[(.032,.798),(.032,.807),(.052,.833),(.056,.871),
                            (.05,.871),(.048,.857)],cream,18)
        b.lathe((x,-.057),[(.048,.856),(.049,.86)],"97430E",18)
        b.hoop((x,-.057),.055,.863,.003,sea,18)
    # A single fluted fabric shade. No lights or animation enter the GLB.
    xy = (.889,.019)
    b.lathe(xy,[(.077,.76),(.105,.784),(.118,.863),(.101,.936),(.053,.974),
                (.046,1.011)],sea,24)
    for z,r in ((.777,.099),(.913,.108),(.965,.066)):
        metal.hoop(xy,r,z,.004,brass,24)
    metal.lathe(xy,[(.018,1),(.018,1.333)],brass,12)
    shade = Batch()
    shade.grid([[(xy[0]+(r+.009*(j%2))*cos(t),xy[1]+(r+.009*(j%2))*sin(t),z)
                 for j,t in enumerate(circle(64))] for r,z in ((.193,1.069),(.104,1.301))],
               lambda i,j: "FFEEB9" if j%2 else "EEC383",smooth=False)
    for z,r in ((1.069,.198),(1.301,.109)):
        metal.hoop(xy,r,z,.006,brass,32)
    shade.emit(group,'Shade')
    b.emit(group,'Wood')
    metal.emit(group,'Brass')


def runner():
    # Keep the whole 3.6 m opening free. The woven mat terminates before
    # the sliding-door track and is the only new geometry in this passage.
    group = placed("EntryRunner",4,4.275)
    b = Batch()
    b.box((0,0,.005),(2.77,1.47,.01),"A6442B",.004)
    def border(inset,w,c):
        x, y = 1.385-inset,.735-inset
        for s in sides:
            b.box((0,s*(y-w/2),.011),(x*2,w,.002),c)
            b.box((s*(x-w/2),0,.011),(w,2*(y-w),.002),c)
    for i,w,c in ((.014,.018,honey),(.044,.102,ink),(.155,.011,cream),
                  (.189,.009,honey),(.212,.017,cream)):
        border(i,w,c)
    for s in sides:
        for j in range(-15,16):
            b.box((.082*j,s*.641,.013),(.028,.028,.002),wheat,0,(0,0,pi/4))
        for j in range(-7,8):
            b.box((1.29*s,.082*j,.013),(.028,.028,.002),wheat,0,(0,0,pi/4))
        for j in range(-24,25):
            b.box((1.404*s,.029*j,.005),(.049,.012,.007),sand if j%2 else cream)
    # Sun facing the arriving visitor. The same half-disc appears on the cushion.
    b.patch([(.218*cos(pi*u),.218*sin(pi*u)-.04,.012) for u in unit(32)],
            [tuple(range(33))],honey,False)
    for j in range(11):
        a = pi*j/10
        b.tube([(r*cos(a),r*sin(a)-.04,.013) for r in (.258,.421 if j%2 else .359)],
               [.014,.005],cream,4)
    for s in sides:
        for j,x in enumerate((.58,.757,.934)):
            b.box((x*s,.034,.012),(.087,.087,.002),cream if j==1 else honey,0,(0,0,pi/4))
    for w,c,h in ((.82,cream,.116),(.58,ink,.21),(.35,honey,.304)):
        b.grid([[(w*(u*2-1),-.04*sin(6*pi*u)-h-d,.012) for u in unit(48)]
                for d in (.033,0)],c,wrap=False)
    b.emit(group,"Cloth")


chair('TerraceChairA',-5.92,-6.95,2.05,True)
chair('TerraceChairB',-5.96,-8.80,.895,False)
table()
daisies()
sideboard()
runner()
bpy.context.view_layer.update()
triangles = sum(len(p.vertices)-2 for o in scene.objects if o.type=='MESH' for p in o.data.polygons)
print(f"Cabin decor: {triangles:,} triangles")
if "--export" in sys.argv:
    target = root / "public/models/cabin-decor.glb"
    bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB',
                              export_yup=True, export_vertex_color='ACTIVE',
                              export_animations=False, export_cameras=False, export_lights=False)
    print(target, target.stat().st_size, 'bytes')
