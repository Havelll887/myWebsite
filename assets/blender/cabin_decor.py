"""Dawn Bay | free-standing west terrace, record sideboard and entrance runner.
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P assets/blender/cabin_decor.py -- --export
"""
import sys
from functools import lru_cache
from math import atan, cos, sin, pi, tau, sqrt, copysign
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
        'Glaze': .23, 'Glass': .13, 'Brass': .31, 'Cloth': .96, 'Record': .29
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


# Teak chaise. Station zero is the low point of the seat. The back follows
# an arc into a straight 50 degree rake, the front rolls gently over the knee.
slope = 50*pi/180
slats = [i*.072-.666 for i in range(23)]
head_station = .797
heel_padding = .092


def deck(s):
    if s >= 0:
        angle = min(s/.18,slope)
        straight = max(0,s-.18*slope)
        return (-.102+.18*sin(angle)+straight*cos(angle),
                .381+.18*(1-cos(angle))+straight*sin(angle), angle)
    a = min(1,-s/.255)
    b = max(0,(-s-.255)/.48)
    z = .381+.046*a*a*(3-2*a)-.132*b*b*(3-2*b)
    return -.102+s,z,atan(.132*6*b*(1-b)/.48-.046*6*a*(1-a)/.255)


def pad_point(row, x, h):
    y,z,p = row
    return (x,y-h*sin(p),z+h*cos(p))


def plank(b, i, station):
    # Vary the cut on each board. Grain ribbons share the top surface vertices
    # with the bevel, so no extra texture, overlay or draw call is needed.
    y,z,p = deck(station)
    w = .032 if station >= 0 else .032/cos(p)
    rings = []
    for u in unit(6):
        x = .724*(u-.5)
        d = .0025*sin(i*4.1+6*u)
        e = .003*sin(i*1.7+5*u)
        section = [(-w+.004,-.027),(w-.004,-.027),(w,-.023),(w,-.005),
                   (w-.005,0),(.012+d,0),(.008+d+.001*cos(u*8),0),
                   (-.009+e,0),(-.016+e,0),(.005-w,0),(-w,-.005),(-w,-.023)]
        rings.append([(x,y+v*cos(p)-h*sin(p),z+v*sin(p)+h*cos(p)) for v,h in section])
    base,light,vein = (("C67A3D","D48C4B","B96D37"),("D18A4C","DF9A56","C77D41"),
                       ("C37A40","D68A48","BC7338"),("D38A47","E19652","C77D3E"),
                       ("CA8142","D88F4E","BE7237"))[i%5]
    palette = (teak,oak,teak,light,base,vein,base,light,base,light,teak,oak)
    b.grid(rings,lambda k,j: palette[j],caps=True,smooth=False)


def rail(b, rows, x, width, depth, palette):
    # Section in the X / surface-normal plane. Broad eased edges catch the sun.
    section = [(-.79,-1),(.79,-1),(1,-.73),(1,.54),(.93,.85),(.76,1),
               (-.76,1),(-.93,.85),(-1,.54),(-1,-.73)]
    b.grid([[pad_point(row,x+width*u,h*depth) for u,h in section] for row in rows],
           lambda k,j: palette[(0,1,2,3,3,2,3,3,2,1)[j]],caps=True,smooth=False)


def arm_top(y):
    return .702+.083*y-.18*(y+.045)**2


def teak_frame(parent):
    b = Batch()
    for i,s in enumerate(slats):
        plank(b,i,s)
    # The centre of each stringer is 59 mm below the contact surface.
    stations = [.96-1.665*u for u in unit(40)]
    spine = []
    for s in stations:
        row = deck(s)
        _,y,z = pad_point(row,0,-.059)
        spine.append((y,z,row[2]))
    for side in sides:
        x = .358*side
        rail(b,spine,x,.036,.041,(walnut,"884321","A65A2D","D38C49"))
        b.tube([pad_point(row,x+.036*side,.014) for row in spine],.0035,honey,5)
        # Through pins and flush plugs at the ends of the boards.
        for i,s in enumerate(slats):
            if -.3<s<.17:
                continue
            row = deck(s)
            b.tube([pad_point(row,.332*side,h) for h in (-.003,.001)],
                   .007,brass if i%4==0 else "8B4B28",7)
        # Paired tapered cross legs. The rear leg passes behind the front one.
        for xx,foot,top,h in ((.318,.406,-.319,.365),(.376,-.354,.228,.54)):
            top_x = side*xx
            def leg_points(t,scale):
                y = foot+(top-foot)*t
                return [(top_x+u*.031*scale,y+v*.05*scale,h*t)
                        for u,v in ((-.8,-1),(.8,-1),(1,-.86),(1,.86),
                                    (.8,1),(-.8,1),(-1,.86),(-1,-.86))]
            b.grid([leg_points(t,r) for t,r in ((0,.76),(.09,.78),(.66,1.1),(1,1))],
                   lambda k,j: walnut if not k else ("9C5127" if j%2==0 else "CB8346"),
                   caps=True,smooth=False)
        # Solid curved arm and a shaped front support, no exposed upholstery frame.
        ys = (.36,.337,.294,.22,.13,.02,-.1,-.21,-.31,-.359,-.385,-.402)
        hand = [(y,arm_top(y)-.026,atan(.083-.36*(y+.045))) for y in ys]
        rail(b,hand,side*.409,.061,.027,(walnut,teak,"BF7234","E09A55"))
        b.tube([(side*.409,y,z) for y,z in ((-.317,.364),(-.321,.446),
                (-.348,.527),(-.346,.575),(-.317,.609))],
               [.036,.028,.025,.029,.036],teak,10)
        # Bronze shoulder washers and recessed walnut dowels.
        for y,z,d in ((-.057,.259,.407),(-.317,.363,.439),(.338,.675,.469)):
            b.tube([(side*(d-.03),y,z),(side*(d+.006),y,z)],.032,walnut,14)
            b.tube([(side*(d+.005),y,z),(side*(d+.011),y,z)],.024,brass,14)
            b.tube([(side*(d+.01),y,z),(side*(d+.014),y,z)],.011,"794425",10)
    for y,z in ((-.264,.088),(.235,.087)):
        b.box((0,y,z),(.753 if y<0 else .655,.046,.048),teak,.005)
    b.emit(parent,'Wood')


def seat_cushion(b):
    # One continuous pad over the seat and roll-down leg rest. Follow the
    # planks at the knee, pulling the cover in slightly along the stitched fold.
    rows = [(.067,.521,.017,.261),(.055,.511,.043,.303),(.016,.481,.063,.333),
            (-.038,.445,.063,.339),(-.09,.427,.053,.341),(-.161,.436,.057,.341),
            (-.246,.455,.057,.344),(-.32,.472,.055,.347)]
    for s,thickness,w in ((-.252,.099,.347),(-.276,.093,.346),(-.291,.081,.341),
                          (-.296,.077,.34),(-.301,.081,.341),(-.32,.096,.347),
                          (-.368,.106,.35),(-.45,.112,.351),(-.535,.11,.351),
                          (-.607,.103,.35),(-.641,.099,.348),(slats[0],heel_padding,.344)):
        y,z,_ = deck(s)
        rows.append((y,z+thickness/2-.002,thickness/2+.002,w))
    # Round over the leading edge, keeping the welt inside the timber footprint.
    rows.extend([(-.785,.344,.039,.334),(-.797,.345,.026,.32),(-.8,.345,.012,.301)])
    b.grid([[(w*spow(cos(t),.49),y,z+d*spow(sin(t),.67)) for t in circle(32)]
            for y,z,d,w in rows],lambda i,j: "EACD9D" if j>=16 else
            ("EED7AF" if i in (10,11) else "FFF0D4"),caps=True)
    for sign in sides:
        b.tube([(sign*w,y,z) for y,z,d,w in rows],.0045,sea,5)
    for y,z,d,w in (rows[0],rows[-1]):
        b.tube([(-w,y,z),(w,y,z)],.0045,sea,5)
    # Leather ties loop around the head rail behind the removable neck cushion.
    for sign in sides:
        b.grid([[pad_point(deck(s),sign*.191+dx,h) for dx in (-.018,.018)]
                for s,h in ((.685,.003),(.943,.003),(.957,-.007),(.957,-.027),
                            (.943,-.032),(.69,-.032))],"81421F",wrap=False)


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
    # A woven throw turns over the starboard arm and pools slightly on the seat.
    def point(u,v):
        y = -.021-.31*u
        h = arm_top(y)-.021
        edge = .483+.034*u
        ripple = .008*sin(8*pi*u+.9*v)+.003*cos(13*pi*u-1.5*v)
        if v < -.8:
            return (.33+.196*(v+.8),y+.014*sin(4*u),edge+ripple*.59-.012*v)
        if v < 0:
            return (.33+ripple,y,h+(v/.8)*(h-edge-.008))
        if v<=1:
            return (.409-(.079-ripple)*spow(cos(pi*v),.59),y,h+(.038+ripple)*sin(pi*v)**.52)
        return (.488+ripple+.009*(v-1),y,h-(v-1)*(.385+.02*cos(5*pi*u)+.013*sin(10*pi*u)))
    rows = [-1.34,-1.17,-1,-.8,-.66,-.36,0,.16,.32,.5,.68,.84,1,1.25,1.55,1.81,1.89,1.93,1.97,2]
    def stripe(i,j):
        if i in (16,18):
            return sand if i==16 else milk
        return (cream,cream,cream,aqua,sea,sea,sea,aqua)[j%8]
    b.grid([[point(u,v) for u in unit(36)] for v in rows], stripe, wrap=False)
    for u in (0,1):
        b.tube([point(u,v) for v in rows],.004,cream,5)
    for j, u in enumerate(unit(30)):
        p = Vector(point(u,2))
        b.tube([p,p+Vector((.003,.002*sin(j),-.016)),p+Vector((.006,.008*sin(j),-.068+.012*sin(3*j)))],
               [.004,.003,.005], cream if j%3 else sand,4)


def chair(name, u, v, angle, first):
    chair_root = placed(name,u,v,angle)
    node(name+'Seat', chair_root, (0,-.09,.48))
    node(name+'Head', chair_root, pad_point(deck(head_station),0,.082+.086*sqrt(1-.23**2)))
    y,z,_ = deck(slats[0])
    node(name+'Heel', chair_root, (0,y,z+heel_padding))
    teak_frame(chair_root)
    b = Batch()
    seat_cushion(b)
    pillow(b,pad_point(deck(head_station),0,.082),(slope-pi/2,0,0),(.278,.086,.101),
           "FFEBCC",sea)
    if first:
        pillow(b,(-.044,.117,.66),(-.569,.105,-.044),(.226,.09,.202),"E86B0A","FFBC56",True)
        blanket(b)
    else:
        pillow(b,(.028,.117,.65),(-.572,-.102,.054),(.232,.09,.19),"379894",cream)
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


def gramophone(metal):
    # A return tube clears the platter, turning into a double-walled fluted bell.
    # The scallops and rolled lip remain inside the 470 mm depth of the cabinet.
    c = Vector((-.607,-.006,1.35))
    axis = Vector((.61,-.695,.4)).normalized()
    x = Vector((-axis.y,axis.x,0)).normalized()
    y = axis.cross(x)
    stem = (-.939,.129)
    metal.lathe(stem,[(.047,.842),(.047,.881),(.038,.888),(.028,.953),(.034,.964),
                      (.034,.98),(.023,.987)],lambda i,j: (brass,walnut,"875327",brass,
                                                        "B37835",brass)[i],16)
    pipe = [Vector((*stem,.974)),Vector((*stem,1.012)),Vector((-.986,.135,1.05)),
            Vector((-1.025,.141,1.092)),Vector((-1.039,.154,1.144)),
            Vector((-1.026,.171,1.197)),Vector((-.981,.19,1.225)),
            Vector((-.909,.201,1.23)),Vector((-.837,.2,1.219)),c-.285*axis]
    metal.tube(pipe,.023,"C48A42",12)
    metal.tube([c-.294*axis,c-.268*axis],.037,brass,16)
    metal.tube([c-.265*axis,c-.256*axis],.04,"8D5223",16)
    flare = [(.28,.028),(.246,.034),(.201,.042),(.158,.056),(.121,.076),(.084,.105),
             (.056,.141),(.035,.184),(.018,.23),(.006,.262),(0,.282)]
    def petal(t,i,delta=0):
        h,r = flare[i]
        k = (.5+.5*cos(10*t))*(r/.282)**1.3
        return c + (.016*k-h)*axis + (r*(1+.046*k)+delta)*(cos(t)*x+sin(t)*y)
    steps = circle(60)
    inside = ["47271B","6D3618","8D4219","A95A1D","C87B25","D98B2F",
              "F3B744","FBC354","E9A339","C27927"]
    outside = ["95602E","B1752D","CA8433","D8A044","EAB24E",
               "E1A642","D8973C","BD7428","B27630","CC8736"]
    metal.grid([[petal(t,i) for t in steps] for i in range(11)],
               lambda i,j: outside[i])
    metal.grid([[petal(t,i,-.005) for t in steps] for i in range(10,-1,-1)],
               lambda i,j: inside[9-i] if j%6 not in (2,3) else outside[9-i])
    metal.tube([petal(t,10,-.002) for t in steps],.008,"FFD275",8,loop=True)
    for t in circle(10):
        metal.tube([petal(t+pi/10,i,-.005) for i in range(4,11)],
                   .0026,"FFDA7D",5,caps=False)
    metal.tube([c-.275*axis,c-.273*axis],.026,"291B18",18)


def moon_record(b):
    # An LP peeks out from behind its illustrated paper sleeve.
    x,y,z = .193,-.145,.388
    b.grid([[(x+r*cos(t),y-off,z+r*sin(t)) for t in circle(48)]
            for r,off in ((.157,0),(.157,.005),(.146,.005),(.142,.005),(.127,.005),
                          (.124,.005),(.089,.005))],
           lambda i,j: ["111421","121624","353340","161B27","363644","101A29"][i],
           caps=True,smooth=False)
    x,z = .055,.389
    b.box((x,-.159,z),(.334,.016,.334),"0E2336",.003)
    # Normalised XZ artwork, facing -Y. All layers are flat-coloured geometry.
    def art(points,color,depth):
        points=list(points)
        if sum(a*d-b*c for (a,b),(c,d) in zip(points,points[1:]+points[:1])) < 0:
            points.reverse()
        b.patch([(x+.155*u,-.168-.0005*depth,z+.155*v) for u,v in points],
                [tuple(range(len(points)))],color,False)
    def disk(u,v,r,color,d):
        art([(u+r*cos(t),v+r*sin(t)) for t in circle(24)],color,d)
    art([(-1,-1),(1,-1),(1,1),(-1,1)],"C69355",0)
    art([(-.973,-.973),(.973,-.973),(.973,.973),(-.973,.973)],"133052",1)
    disk(-.419,.468,.325,"FBD38C",2)
    disk(-.303,.563,.285,"133052",3)
    for a,h,r in ((-.77,.776,.045),(-.83,.089,.036),(.037,.68,.043),
                  (.31,.817,.063),(.417,.323,.026),(.846,.766,.041),(.106,.278,.054)):
        art([(a+(r if i%2==0 else .29*r)*cos(t),h+(r if i%2==0 else .29*r)*1.55*sin(t))
             for i,t in enumerate(circle(8))],cream,4)
    # Humpback, pale throat pleats and swept pectoral fin.
    art([(-.809,-.143),(-.742,-.024),(-.57,.087),(-.32,.13),(-.116,.116),
         (.2,.001),(.426,-.02),(.55,.04),(.607,.209),(.573,.311),(.396,.381),
         (.276,.538),(.468,.521),(.613,.473),(.669,.391),(.72,.514),(.889,.616),
         (.876,.458),(.793,.333),(.706,.295),(.678,.096),(.62,-.064),
         (.517,-.194),(.346,-.282),(.134,-.354),(-.201,-.431),(-.51,-.407),
         (-.703,-.319),(-.785,-.23)],"42BEBE",5)
    art([(-.808,-.136),(-.72,-.194),(-.519,-.228),(-.31,-.224),(-.096,-.181),
         (.224,-.167),(.409,-.134),(.55,-.084),(.391,-.228),(.132,-.355),
         (-.196,-.437),(-.519,-.406),(-.726,-.316)],cream,6)
    for j in range(4):
        a=-.704+.079*j
        art([(a,-.239),(a+.082,-.337-.013*j),(a+.22,-.385-.011*j),
             (a+.09,-.32-.01*j)],"79B3BD",7)
    disk(-.525,-.112,.03,ink,7)
    disk(-.529,-.105,.011,milk,8)
    art([(-.244,-.169),(-.133,-.147),(.009,-.195),(.121,-.352),(.315,-.493),
         (.17,-.488),(.011,-.442),(-.186,-.309)],"1F7596",8)
    for j,(h,color) in enumerate(((-.564,"246383"),(-.669,"319B9D"),(-.805,"14486B"))):
        art([(-.968,-.965),(.968,-.965)]+[(.968-1.936*t,h+.08*sin(8*t+j*1.6))
            for t in unit(24)],color,9+j)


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
    b.box((0,0,.731),(2.3,.47,.058),"B66A3A",.009)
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
        b.box((.737,-.213,h),(.576,.012,.169),"AC5D30",.004)
        for s in sides:
            b.box((.737,-.22,h+.071*s),(.543,.003,.004),walnut)
            b.box((.737+s*.27,-.22,h),(.004,.003,.144),walnut)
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
    moon_record(b)
    gramophone(metal)


    # Belt-drive turntable, static pickup and separate LP with a centred spindle.
    b.box((-.711,0,.783),(.551,.392,.039),walnut,.006)
    b.box((-.711,0,.817),(.558,.396,.045),"843D1C",.008)
    metal.box((-.711,-.198,.804),(.525,.005,.005),brass)
    metal.box((-.711,-.198,.831),(.525,.005,.005),brass)
    metal.box((-.711,-.20,.817),(.094,.008,.021),brass,.002)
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
    metal.tube([(-.442,0,.82),(-.377,0,.82),(-.375,-.069,.848),(-.327,-.069,.848)],
               .007,brass,8)
    b.tube([(-.35,-.069,.848),(-.296,-.069,.848)],[.012,.016],walnut,10)
    node("FrontWindowTea",group,(.271,0,.79))
    b.box((.28,0,.779),(.609,.318,.038),walnut,.012)
    for x,y,h,r,c in ((.077,.053,.172,.067,sea),(.233,.05,.131,.062,rust)):
        b.lathe((x,y),[(r-.006,.798),(r,.804),(r,.782+h),(r-.007,.79+h)],c,16)
        metal.lathe((x,y),[(r,.783+h),(r,.795+h),(r-.009,.801+h)],brass,16)
        metal.hoop((x,y),r,.823,.0025,brass,16,4)
        b.box((x,y-r,.804+.49*h),(.042,.004,.048),cream)
        for s in sides:
            b.box((x+s*.006,y-r-.003,.804+.49*h),(.009,.002,.02),sea,.0007,(0,s*.54,0))
    for x in (.389,.517):
        b.lathe((x,-.057),[(.032,.798),(.032,.807),(.052,.833),(.056,.871),
                            (.05,.871),(.048,.857)],cream,18)
        b.lathe((x,-.057),[(.048,.856),(.049,.86)],"97430E",18)
        b.hoop((x,-.057),.055,.863,.003,sea,18)
        metal.hoop((x,-.057),.053,.853,.0018,brass,18)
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
