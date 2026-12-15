"""Dawn Bay | free-standing west terrace, record sideboard and entrance runner.
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P assets/blender/cabin_decor.py -- --export
"""
import sys
from functools import lru_cache
from math import asin, atan, cos, sin, pi, tau, sqrt, copysign
from pathlib import Path

import bpy
import numpy as np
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


def surface_maps(key):
    """Small periodic tiles for the terrace. Wood, linen and rush use separate fibres."""
    n = 256
    y,x = np.mgrid[:n,:n]/n
    rng = np.random.default_rng(1988)

    def tile(suffix, rgb, raw=False):
        image = bpy.data.images.new("BayDecor_"+key+suffix,n,n,alpha=False)
        if raw:
            image.colorspace_settings.name = 'Non-Color'
        rgba = np.ones((n,n,4),dtype=np.float32)
        rgba[:,:,:3] = rgb
        image.pixels.foreach_set(rgba.ravel())
        image.file_format = 'PNG'
        image.pack()
        return image

    if key == 'Teak':
        # Long, quiet grain with irregular pores and a few darker growth lines.
        grain = tau*(y+.008*np.sin(tau*(x+2*y))+.006*np.sin(tau*(2*x-y)))
        pore = np.maximum(0,np.cos(41*grain+.7*np.sin(5*grain)+tau*x))**6
        tone = .948+.021*np.sin(5*grain)+.026*np.cos(13*grain)-.061*pore
        tone += .012*np.cos(17*grain+tau*x)+rng.normal(0,.008,(n,n))
        height = None
    elif key == 'Canvas':
        # Fine, low-contrast canvas. The relief follows the thread crossings,
        # not the occasional darker slubs in the undyed yarn.
        warp = tau*(56*x+.081*np.sin(tau*(2*y+x)))
        weft = tau*(56*y+.07*np.cos(tau*(3*x-y)))
        over = .5+.5*np.sin(warp/2)*np.sin(weft/2)
        height = over*np.cos(warp)+(1-over)*np.cos(weft)
        thread = rng.normal(0,.009,n)
        tone = .942+.023*height+thread[None,:]+thread[::-1,None]+rng.normal(0,.012,(n,n))
    else:
        # Rows of interlocking diagonal twists on the jute mat. Each pair of
        # rows reverses the twist, making the pattern repeat at the tile edge.
        cord = 20*y+.042*np.sin(tau*(x*3+y))
        turn = np.abs(cord % 2-1)
        fibre = tau*(38*x+1.45*turn+.05*np.sin(tau*2*y))
        ridge = np.sin(pi*cord)**2
        height = .66*ridge+.34*np.cos(fibre)
        tone = .842+.14*height+.027*np.sin(3*fibre)+rng.normal(0,.016,(n,n))
    color = tile('',np.clip(tone[:,:,None],.64,1)**2.2)
    if height is None:
        return color,None
    # Wrapped central differences avoid a seam under raking light.
    dx = np.roll(height,1,axis=1)-np.roll(height,-1,axis=1)
    dy = np.roll(height,1,axis=0)-np.roll(height,-1,axis=0)
    relief = .078 if key=='Canvas' else .29
    normal = np.stack([dx*relief,dy*relief,np.ones_like(height)],axis=2)
    normal /= np.linalg.norm(normal,axis=2,keepdims=True)
    return color,tile('_Normal',.5+.5*normal,raw=True)


@lru_cache(None)
def finish(key):
    mat = bpy.data.materials.new("BayDecor_" + key)
    mat.use_nodes = True
    mat.use_backface_culling = key not in ('Cloth', 'Canvas', 'Petals', 'Shade')
    tree = mat.node_tree
    shader = tree.nodes.get('Principled BSDF')
    if key in ('Canvas','Teak','Jute'):
        color = tree.nodes.new('ShaderNodeTexImage')
        color.image, normal = surface_maps(key)
        if normal:
            relief = tree.nodes.new('ShaderNodeTexImage')
            relief.image = normal
            tangent = tree.nodes.new('ShaderNodeNormalMap')
            tree.links.new(relief.outputs['Color'], tangent.inputs['Color'])
            tree.links.new(tangent.outputs['Normal'], shader.inputs['Normal'])
    else:
        color = tree.nodes.new('ShaderNodeVertexColor')
        color.layer_name = "Dye"
    tree.links.new(color.outputs['Color'], shader.inputs['Base Color'])
    shader.inputs['Roughness'].default_value = {
        'Glaze': .23, 'Glass': .11, 'Brass': .31, 'Cloth': .96, 'Record': .29,
        'Canvas': .91, 'Teak': .43, 'Jute': .99
    }.get(key, .61)
    if key == 'Brass':
        shader.inputs['Metallic'].default_value = .61
    if key == 'Glass':
        mat.blend_method = 'BLEND'
        shader.inputs['Alpha'].default_value = .16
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

    def emit(self, parent, key, name=None, uv=None):
        name = name or parent.name + key
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.points, [], self.faces)
        assert not mesh.validate(), name
        mesh.polygons.foreach_set('use_smooth', self.smooth)
        if uv:
            coords = [uv(i,*p) for i,p in enumerate(self.points)]
            mesh.uv_layers.new(name='Fabrication').data.foreach_set(
                "uv",[v for face in self.faces for i in face for v in coords[i]])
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
head_station = .787
pad_thickness = .052
seat_station = .18*asin(.012/(.18-pad_thickness))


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


def rocker(b,metal,side):
    # The two running faces are arcs of the same circle, tangent to Z=0
    # under the seat. The end cuts roll back into the laminated top ply.
    x = side*.358
    radius,half = 1.39,.036
    def arc(a):
        return ((radius-half)*sin(a),radius-(radius-half)*cos(a),a)
    section = [(-.027,-1),(.027,-1),(.036,-.78),(.036,-.56),(.036,-.42),
               (.036,.51),(.036,.70),(.03,.95),(.022,1),(-.022,1),
               (-.03,.95),(-.036,.70),(-.036,.51),(-.036,-.42),(-.036,-.56),(-.036,-.78)]
    palette = [walnut,"824124",teak,honey,"B96730","E7A455","CD813A","DB944B",cane,
               "DB944B","CD813A","E7A455","B96730",honey,teak,"824124"]
    angles = [.524,.52,.512]+[.5*(1-u) for u in unit(13)]+[-.44*u for u in unit(12)[1:]]
    angles += [-.452,-.46,-.464]
    rings = []
    for i,a in enumerate(angles):
        k = min(i,len(angles)-1-i)
        taper = (.36,.68,.91,1)[min(3,k)]
        rings.append([pad_point(arc(a),x+dx*(.72+.28*taper),half*dz*taper)
                      for dx,dz in section])
    b.grid(rings,lambda i,j: palette[j],caps=True)

    # A pair of splayed stiles meets the seat rail above each curved runner.
    for angle,top_y,top_h in ((.246,.127,.464),(-.275,-.273,.349)):
        y0,z0,_ = arc(angle)
        rows = []
        for u,w in ((0,.046),(.18,.045),(.54,.033),(.83,.038),(1,.047)):
            y = y0+(top_y-y0)*u
            z = z0+(top_h-z0)*u
            rows.append([(x+dx*.031,y+dy*w,z) for dx,dy in
                        ((-.78,-1),(.78,-1),(1,-.82),(1,.82),(.78,1),(-.78,1),(-1,.82),(-1,-.82))])
        b.grid(rows,lambda i,j: "A6562B" if j%2==0 else "DC9450",caps=True,smooth=False)
        for y,z in ((y0,z0),(top_y,top_h)):
            metal.tube([(x+side*.034,y,z),(x+side*.039,y,z)],.017,brass,12)
            b.tube([(x+side*.038,y,z),(x+side*.041,y,z)],.008,walnut,9)


def teak_frame(parent):
    b,metal = Batch(),Batch()
    for i,s in enumerate(slats):
        plank(b,i,s)
    end_planks = len(b.points)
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
            pins = metal if i%4==0 else b
            pins.tube([pad_point(row,.332*side,h) for h in (-.003,.001)],
                      .007,brass if i%4==0 else "8B4B28",7)
        rocker(b,metal,side)

        # Solid curved arm and a shaped front support, no exposed upholstery frame.
        ys = (.36,.337,.294,.22,.13,.02,-.1,-.21,-.31,-.359,-.385,-.402)
        hand = [(y,arm_top(y)-.026,atan(.083-.36*(y+.045))) for y in ys]
        rail(b,hand,side*.409,.061,.027,(walnut,teak,"BF7234","E09A55"))
        b.tube([(side*.409,y,z) for y,z in ((-.317,.364),(-.321,.446),
                (-.348,.527),(-.346,.575),(-.317,.609))],
               [.036,.028,.025,.029,.036],teak,10)
        # Turned brass washers with a shallow bevel and an inset walnut peg.
        for y,z,d in ((-.317,.363,.439),(.338,.675,.469)):
            b.tube([(side*(d-.03),y,z),(side*(d+.006),y,z)],.032,walnut,14)
            metal.tube([(side*(d+t),y,z) for t in (.005,.009,.011)],
                       [.025,.025,.021],brass,16)
            b.tube([(side*(d+.01),y,z),(side*(d+.014),y,z)],.011,"794425",10)
    for y,z in ((-.347,.151),(.296,.14)):
        b.box((0,y,z),(.715,.046,.048),teak,.005)
    b.emit(parent,'Teak',parent.name+'Wood',
           uv=lambda i,x,y,z: (x,4*(y+.64*z)) if i<end_planks else (y+.5*z,4*(x+.15*z)))
    metal.emit(parent,'Brass')


def seat_cushion(b):
    # A tailored three-part cover. Each panel follows the local surface normal.
    # Narrow foam-free sections let the cover fold over the lumbar and knee bends.
    panels = [(.94,.151,.319),(.151,-.291,.32),(-.291,-.697,.313)]
    def cross(s,w,h,k):
        # Rounded boxed edge, slight crown and a little puckering beside the welt.
        row = deck(s)
        def face(u):
            # The stitch channel pulls the top fabric down just inside the welt.
            pucker = .003*sin(85*s+u*7)*cos(32*s-4*u)*k
            seam = .0032 if abs(u)==.922 else 0
            return pad_point(row,u*w,h-(.006*u**4+seam)*k+pucker*u**6)
        return [pad_point(row,w,.46*h),pad_point(row,w-.002,.72*h),
                pad_point(row,w-.007,.85*h)] + [face(u) for u in
                    (.954,.922,.89,.8,.64,.4,0,-.4,-.64,-.8,-.89,-.922,-.954)] + [
                pad_point(row,.007-w,.85*h),pad_point(row,.002-w,.72*h),
                pad_point(row,-w,.46*h),pad_point(row,.003-w,.005),
                pad_point(row,.013-w,0),pad_point(row,0,-.002),
                pad_point(row,w-.013,0),pad_point(row,w-.003,.005)]
    for index,(start,end,width) in enumerate(panels):
        # A 2 mm separation at each flex line, closed below with fabric tape.
        if index: start -= .001
        if index<2: end += .001
        sample = [start,start-.006,start-.015,start-.031,end+.031,end+.015,end+.006,end]
        sample += [s for s in (*slats,seat_station,.117,.087,.038,-.255,-.334,.244,.405)
                   if end+.038<s<start-.038]
        rings,cords = [],[]
        for s in sorted(set(sample),reverse=True):
            d = min(start-s,s-end)
            k = min(1,d/.032)
            width_loss = .029*(1-k)**2
            w = width-width_loss
            rise = .0018*sin(15*s) if min(abs(s-seat_station),abs(s-slats[0]))>.001 else 0
            h = .024+(pad_thickness-.024+rise)*(1-(1-k)**3)
            rings.append(cross(s,w,h,k))
            cords.append((s,w-.005,.84*h))
        def ticking(i,j):
            if j in (3,14):
                return "EFDEBF"
            return "FFF4DE" if 2<=j<=15 else "ECD3AA"
        b.grid(rings,ticking,caps=True)
        rim = [pad_point(deck(s),w,h) for s,w,h in cords]
        b.tube(rim+[(-x,y,z) for x,y,z in reversed(rim)],.0029,"D1A66D",5,loop=True)
    for s in (.151,-.291):
        b.grid([[pad_point(deck(s+offset),x,.012) for x in (-.293,.293)]
                for offset in (-.01,.01)],"CAAE85",wrap=False)
    # Canvas straps turn over the slats behind the headrest. Side tabs fasten
    # the pad to the wood near each hinge.
    for side in sides:
        b.grid([[pad_point(deck(s),side*.185+dx,h) for dx in (-.017,.017)]
                for s,h in ((.727,.057),(.897,.057),(.925,.053),(.947,.038),
                            (.957,.006),(.957,-.027),(.943,-.032),(.69,-.032))],
               "AF7949",wrap=False)
        for s in (.225,-.255):
            b.grid([[pad_point(deck(s+ds),side*x,h) for ds in (-.014,.014)]
                    for x,h in ((.306,.034),(.354,.012),(.39,-.015),(.4,-.038),
                                (.4,-.089),(.37,-.108),(.336,-.104))],"C3935B",wrap=False)


# Puffed canvas cover. Rings pinch at the seam and the corners pull away
# from the filling. The print follows the actual curved front of the pillow.
def pillow(b, center, angles, size, color, welt, sun=False, stripes=False):
    matrix = Euler(angles).to_matrix()
    x, y, z = size
    def cover(u, v, back=False, lift=0):
        r = (abs(u)**5 + abs(v)**5)**.2
        pinch = (abs(u*v)**2)*r
        pleat = .085*sin(17*u+5*v)*cos(11*v-3*u)*max(0,r-.55)**.5
        depth = y*sqrt(max(0,1-r*r))*(1-.14*pinch+pleat)
        return Vector(center) + matrix @ Vector((x*u*(1+.075*pinch+.012*v),
            (depth+lift)*(1 if back else -1), z*v*(1+.085*pinch-.016*u)))
    def ring(r, back=False):
        return [cover(r*spow(cos(t),.4),r*spow(sin(t),.4),back) for t in circle(32)]
    radii = [.23,.45,.65,.80,.91,.97,1]
    b.grid([ring(r,True) for r in radii] + [ring(r) for r in radii[-2::-1]],
           color, caps=True)
    b.tube(ring(1), .0035, welt, 5, loop=True)
    if stripes:
        for sign in sides:
            for u,w in ((.646,.012),(.727,.004)):
                b.grid([[cover(sign*u+dx,v*.86,lift=.004) for dx in (-w,w)]
                        for v in [2*t-1 for t in unit(14)]],cream,wrap=False)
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
    # Different lengths hang over the inner and outer edges. The hem drops
    # toward the leading corner. Fold lines fan out as they leave the arm.
    def point(u,v):
        tail = max(0,v-1)
        inner = max(0,-v-.75)
        y = .058-.396*u-.039*tail*u+.019*sin(pi*u)*tail+.059*inner*(.35-u)
        h = arm_top(y)-.019
        edge = .442+.047*max(0,(u-.18)/.82)+.05*max(0,1-4*u)
        ripple = .009*sin(7*pi*u-.8*v)+.004*sin(15*pi*u+2.6*v)
        if v < -.75:
            return (.324-.198*inner,y,edge+.012+.009*sin(6*inner+u)+ripple)
        if v<0:
            return (.324+ripple,y,h+v/.75*(h-edge-.012))
        if v<=1:
            return (.409-(.085-ripple)*spow(cos(pi*v),.59),y,h+(.043+ripple)*sin(pi*v)**.54)
        x = .494+ripple*(1+tail)+.019*tail+.011*sin(pi*u)*tail
        z = h-tail*(.312+.115*u+.029*sin(3*pi*u+.4)+.014*sin(7*pi*u))
        return x,y,z
    rows = [-1.42,-1.27,-1.08,-.9,-.75,-.6,-.3,0,.16,.32,.5,.68,.84,1,1.2,1.4,
            1.58,1.73,1.84,1.89,1.925,1.96,2]
    def stripe(i,j):
        if i in (19,21):
            return "C3A87C" if i==19 else cream
        return (cream,cream,"B1C7AC","39837F","247373","247373","39837F","B1C7AC",
                cream,cream,cream,"418E88")[j%12]
    b.grid([[point(u,v) for u in unit(48)] for v in rows], stripe, wrap=False)
    for u in (0,1):
        b.tube([point(u,v) for v in rows],.0035,cream,5)
    for j,u in enumerate(unit(36)):
        p = Vector(point(u,2))
        b.tube([p,p+Vector((.003,.003*sin(j),-.018)),p+Vector((.005,.013*sin(j),-.055+.013*sin(3*j)))],
               [.004,.0025,.004],cream if j%4 else sand,4)


def chair(name, u, v, angle, first):
    chair_root = placed(name,u,v,angle)
    node(name+'Seat',chair_root,pad_point(deck(seat_station),0,pad_thickness))
    neck = .099
    node(name+'Head',chair_root,pad_point(deck(head_station),0,neck+.057*sqrt(1-.23**2)))
    node(name+'Heel',chair_root,pad_point(deck(slats[0]),0,pad_thickness))
    teak_frame(chair_root)
    b = Batch()
    seat_cushion(b)
    pillow(b,pad_point(deck(head_station),0,neck),(slope-pi/2,0,0),(.23,.057,.091),
           "F7E6C7","C7A373")
    if first:
        pillow(b,(-.057,.066,.603),(-.623,.143,-.08),(.211,.079,.181),"E97C22","FFC470",sun=True)
    else:
        pillow(b,(.042,.04,.555),(-.66,-.038,.074),(.24,.077,.123),"368882","DBE2C5",stripes=True)
    fabric_end = len(b.points)
    if first:
        blanket(b)
    b.emit(chair_root,'Canvas',name+'Cloth',
           uv=lambda i,x,y,z: (3.1*x,2.9*y+2.4*z) if i<fabric_end else (3.1*y,3.1*(z-.7*x)))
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
    # Glazed tray. Keep the ceramic and drinks together, separate from the
    # teak grain, so the rim and lip receive the same tight specular highlight.
    b.lathe((0,0),[(.278,.441),(.294,.445),(.299,.458),(.298,.462),
                    (.293,.463),(.287,.455),(.274,.452)],
            lambda i,j: ("37777B","76AAA1",sea,"B2D3BD",cream,milk)[i],48)
    b.hoop((0,0),.274,.452,.0017,"5B9C98",48,4)
    for i, (x,y) in enumerate(((.108,.038),(-.032,-.204),(-.107,.159))):
        big = i == 0
        r = .094 if big else .055
        z = .452
        # Blown glass with the liquid and bubbles kept in the opaque pass.
        if big:
            shape = [(.068,0),(.076,.008),(.096,.046),(.098,.09),(.089,.15),
                     (.058,.199),(.06,.26)]
            liquid = [(.071,.014),(.09,.046),(.093,.09),(.083,.15),(.08,.155),(.076,.156)]
            handle = [(x,y-d,z+h) for d,h in ((.055,.231),(.109,.239),(.144,.222),
                      (.159,.179),(.15,.127),(.122,.081),(.09,.068))]
            glass.tube(handle,.012,"CDE7E4",8)
            b.tube([(px-.011,py,pz) for px,py,pz in handle[1:6]],
                   [.0007,.0017,.002,.0015,.0007],milk,4)
            # Pinched pouring lip at the rim.
            glass.grid([[(x+d*cos(t),y+d*sin(t)+max(0,sin(t))**18*f,z+h)
                         for t in circle(28)] for d,h,f in ((.06,.26,0),(.069,.273,.025),
                         (.07,.279,.026),(.064,.28,.026),(.055,.26,0))],"FFEDC4")
        else:
            shape = [(.042,0),(.048,.007),(.055,.129)]
            liquid = [(.044,.012),(.046,.034),(.048,.074),(.049,.085),(.048,.088),(.044,.089)]
            glass.hoop((x,y),r,z+.129,.003,"FFF3D9",20)
        rim = shape[-1][1]
        glass.lathe((x,y),[(d,z+h) for d,h in shape], "C6EAE5",28,caps=False)
        if big:
            b.tube([(x+.07*cos(t),y+.07*sin(t)+.026*max(0,sin(t))**18,z+.279)
                    for t in circle(28)],.0016,"FCE8BF",4,loop=True)
        else:
            b.hoop((x,y),r,z+rim,.0016,"FCE8BF",24,4)
        glass.hoop((x,y),shape[0][0],z+.005,.004,"D6EEEC",24)
        b.hoop((x,y),shape[0][0],z+.003,.0017,"8BB2A6",24,4)
        b.lathe((x,y),[(d,z+h) for d,h in liquid],
                lambda k,j: ("7B280B","A23508","CC5308","FFAC3E","D9600B")[k],24)
        # Short reflected streaks read even without an environment texture.
        for angle, length in ((2.73,.89),(2.85,.78),(4.52,.95)):
            path = (shape[1:] if big else [(.049,.02),(.051,.054),(.054,rim*length)])
            w = .0021 if angle==2.73 else .001
            b.tube([(x+(d+.001)*cos(angle), y+(d+.001)*sin(angle), z+h)
                    for d,h in path], [w*.26]+[w]*(len(path)-2)+[w*.45],milk,4)
        if big:
            citrus(b,(x-.091,y-.004,z+.113),(-1,0,.09),.045)
            citrus(b,(x-.052,y+.061,z+.067),(-.6,.84,.08),.037)
            citrus(b,(x+.012,y+.01,z+.159),(.15,.1,1),.043)
        else:
            if i==1:
                citrus(b,(x,y+.038,z+.115),(-.73,-.61,.19),.027)
            for j in sides:
                glass.box((x+j*.019,y,z+.09),(.031,.031,.031),milk,.004,(.1,j*.28,.4))
    b.emit(parent,'Glaze','CitrusTea')
    glass.emit(parent,'Glass')


def table():
    group = placed("TerraceTable",-6.36,-7.94)
    node("TeaService",group,(0,0,.452))
    b = Batch()
    # Undyed jute. The woven centre has a single narrow hand-bound edge.
    mat = Batch()
    mat.lathe((0,0),[(.754,0),(.762,.004),(.759,.01),(.749,.011)],"D5AE7A",72)
    for i,t in enumerate(circle(80)):
        mat.tube([(r*cos(a),r*sin(a),.011+.003*sin(2*pi*u)) for u in unit(5)
                  for a,r in [(t+.07854*u,.756+.01*sin(pi*u))]],
                 .008,("CB9F6D","D7AE7F","DAB384","D3AB78")[i%4],4,caps=False)
    # Keep the braided edge clear of the rockers on both sides.
    mat.emit(group,'Jute','TerraceJute',uv=lambda i,x,y,z:(1.28*x,1.18*y)).scale = (.8,.74,1)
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
    b.emit(group,'Teak',group.name+'Wood',uv=lambda i,x,y,z:(y,4*(x+.16*z)))
    tea(group)


def daisies():
    group = placed("TerraceDaisies",-6.66,-6.24)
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


def matinee(b, metal):
    # A second sleeve faces the room on its own little record stand.
    # The fanlight, sunrise and proscenium pick up the house and cinema.
    x,y,z = -.19,.102,.944
    b.box((x,y,.778),(.367,.132,.035),walnut,.006)
    metal.box((x,y-.064,.785),(.352,.009,.006),brass)
    b.box((x,y,z),(.324,.012,.324),ink,.004)
    def panel(points,colour,layer):
        points=list(points)
        if sum(a*d-b*c for (a,b),(c,d) in zip(points,points[1:]+points[:1])) < 0:
            points.reverse()
        b.patch([(x+.158*u,y-.007-.0008*layer,z+.158*v) for u,v in points],
                [tuple(range(len(points)))],colour,False)
    def arch(radius, height, bottom, color, level):
        panel([(-radius,bottom),(radius,bottom)]+[
            (radius*cos(t*pi), height+radius*sin(t*pi)) for t in unit(28)],color,level)
    for size,c,d in ((1,"EDBE78",0),(.957,"67273A",1),(.899,"9F3542",2)):
        panel([(-size,-size),(size,-size),(size,size),(-size,size)],c,d)
    arch(.84,.032,-.79,"FFC366",3)
    arch(.796,.032,-.75,"1C4D66",4)
    for i in range(1,12):
        t = i*pi/12
        panel([(0,-.18),(.758*cos(t-.047),.013+.758*sin(t-.047)),
               (.758*cos(t+.047),.013+.758*sin(t+.047))],aqua,5)
    panel([(.45*cos(t),.45*sin(t)-.164) for t in circle(36)],"FFBF48",6)
    panel([(.358*cos(t),.358*sin(t)-.164) for t in circle(36)],cream,7)
    for i,colour in enumerate((sea,"12324D")):
        panel([(-.793,-.74),(.793,-.74)]+[
            (.793-1.586*u,-.207-i*.215+.092*sin(u*8+i)) for u in unit(26)],colour,8+i)
    for j in range(3):
        w=.28-.058*j
        panel([(-w,-.32-j*.123),(w,-.32-j*.123),(w-.09,-.364-j*.123),
               (-w+.09,-.364-j*.123)],honey,10)
    for side in sides:
        for i,color in enumerate(("7F2438","C24536","EC6A43")):
            panel([(side*.92,.92),(side*(.14+i*.22),.92),(side*(.764+.054*i),.042),
                   (side*(.54+.117*i),-.83),(side*.92,-.83)],color,11+i)
        panel([(side*.735,.068),(side*.936,.105),(side*.936,-.013),(side*.735,.002)],brass,14)
    metal.box((x,y-.038,.803),(.328,.013,.015),brass,.003)


def sideboard():
    group = placed('FrontWindowConsole',9.40,4.855,pi)
    b, metal = Batch(), Batch()
    for s in sides:
        for t in sides:
            p, q = (s*1.019,t*.175,0), (s*.968,t*.144,.214)
            b.leg((s*1.011,t*.17,.034),q,.029,.046,walnut)
            metal.leg(p,(s*1.01,t*.169,.039),.027,.032,brass)
            metal.leg((s*.982,t*.154,.155),(s*.98,t*.152,.171),.046,.047,brass)
        b.box((s*1.086,0,.466),(.056,.423,.5),teak,.006)
        b.box((s*.395,0,.466),(.045,.419,.5),teak,.006)
    b.box((0,.192,.467),(2.15,.032,.524),"482622")
    b.box((0,0,.191),(2.254,.448,.059),teak,.009)
    b.box((0,0,.731),(2.3,.47,.058),"B66A3A",.009)
    # A shadow reveal keeps the rounded cap clear of the drawer faces.
    b.box((0,0,.688),(2.255,.451,.028),"52291E",.005)
    b.box((0,0,.157),(2.174,.39,.023),"54291B",.006)
    metal.box((0,-.224,.191),(2.226,.004,.006),brass)
    b.box((0,-.213,.696),(2.22,.013,.019),walnut)
    metal.box((0,-.232,.725),(2.27,.005,.006),brass)
    # Tambour slider on the left, two wide recessed drawers on the right.
    b.box((-.739,-.176,.454),(.643,.05,.463),"48291D")
    for i in range(21):
        x = -1.043+.0304*i
        b.box((x,-.206,.454),(.024,.028,.433),("B76C3E","AF6231","BC713D")[i%3],.008)
    for h in (.234,.667):
        b.box((-.739,-.215,h),(.643,.019,.021),walnut,.004)
    b.box((-.513,-.222,.45),(.052,.008,.216),"542C21",.003)
    metal.box((-.513,-.226,.45),(.034,.004,.192),brass,.002)
    metal.box((-.513,-.229,.45),(.018,.004,.139),ink,.002)
    for h in (.337,.564):
        b.box((.737,-.172,h),(.632,.066,.217),"7F4125",.007)
        b.box((.737,-.206,h),(.594,.008,.178),"C07946",.003)
        b.box((.737,-.211,h),(.571,.007,.157),"9E542D",.003)
        # Recessed fan-shaped pulls, with a rolled brass lip and two pins.
        for r,c,y in ((.085,walnut,-.215),(.075,brass,-.216),(.058,ink,-.217)):
            arc=[(.737+r*cos(t*pi),y,h-.021+r*.73*sin(t*pi)) for t in unit(20)]
            b.patch(arc,[tuple(range(len(arc)))],c,False)
        metal.tube([(.646,-.218,h-.018),(.677,-.225,h-.021),(.797,-.225,h-.021),
                    (.828,-.218,h-.018)],.008,brass,8)
        for s in sides:
            p=.737+s*.091
            metal.tube([(p,-.214,h-.018),(p,-.223,h-.018)],.012,brass,10)
            metal.box((.737+s*.226,-.216,h),(.02,.004,.02),brass,.001,(0,pi/4,0))
    b.emit(group,'Teak','ConsoleJoinery',uv=lambda i,x,y,z:(.91*x+.34*y,3.3*z+1.8*y))
    b = Batch()
    # The moon and the matinée jackets have separate original illustrations.
    colors = (ink,rust,cream,sea,oak,"E6B052","61443D")
    for i in range(12):
        x = -.34+i*.021
        h = .326+.006*sin(4*i)
        b.box((x,-.022,.221+h/2),(.019,.314,h),colors[i%7])
        for a in (.26,.48):
            b.box((x,-.182,a),(.015,.008,.009),honey)
        if i%3:
            b.box((x,-.181,.414),(.014,.007,.053),cream)
            b.box((x,-.185,.412),(.01,.003,.019),ink)
    moon_record(b)
    matinee(b,metal)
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
    for h,r,c in ((.857,.166,walnut),(.863,.166,brass),(.874,.155,ink)):
        metal.hoop(platter,r,h,.0018,c,48,4)
    metal.lathe((-.501,.123),[(.031,.85),(.031,.904)],brass,12)
    metal.tube([(-.501,.122,.903),(-.517,-.041,.902),(-.593,-.119,.889)],.007,brass,8)
    metal.tube([(-.501,.139,.904),(-.501,.089,.904)],.017,brass,12)
    metal.tube([(-.54,-.064,.898),(-.558,-.083,.894)],.011,brass,10)
    b.box((-.597,-.122,.887),(.029,.048,.021),ink,.003,(0,0,-.69))
    for x in (-.488,-.538):
        metal.lathe((x,-.155),[(.016,.848),(.016,.869)],brass,12)
    metal.tube([(-.442,0,.82),(-.377,0,.82),(-.375,-.069,.848),(-.327,-.069,.848)],
               .007,brass,8)
    b.tube([(-.35,-.069,.848),(-.296,-.069,.848)],[.012,.016],walnut,10)
    b.emit(group,'Wood')
    b = Batch()
    node("FrontWindowTea",group,(.271,0,.79))
    b.box((.28,0,.779),(.609,.318,.038),walnut,.012)
    for s in sides:
        b.box((.28,s*.15,.805),(.592,.013,.019),teak,.004)
        metal.box((.28+s*.294,0,.807),(.013,.297,.015),brass,.004)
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
    for i in range(12):
        a=i*tau/12
        b.box((xy[0]+.116*cos(a),xy[1]+.116*sin(a),.86),(.019,.005,.031),
              honey if i%2 else aqua,.002,(0,.28,a+pi/2))
    metal.lathe(xy,[(.018,1),(.018,1.333)],brass,12)
    shade = Batch()
    shade.grid([[(xy[0]+(r+.009*(j%2))*cos(t),xy[1]+(r+.009*(j%2))*sin(t),z)
                 for j,t in enumerate(circle(64))] for r,z in ((.193,1.069),(.104,1.301))],
               lambda i,j: "FFEEB9" if j%2 else "EEC383",smooth=False)
    for z,r in ((1.069,.198),(1.301,.109)):
        metal.hoop(xy,r,z,.006,brass,32)
    shade.emit(group,'Shade')
    b.emit(group,'Glaze')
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


chair('TerraceChairA',-5.98,-6.9,1.71,True)
chair('TerraceChairB',-6.13,-9.01,1.405,False)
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
