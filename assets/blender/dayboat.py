"""Build the Dawn Bay launch in an empty background Blender session.
All dimensions below are in the game's metres (X aft, Y up, Z port).
Keep the unbatched objects/modifiers in the source. Batch only for export.
"""
from pathlib import Path
from math import sin, cos, pi, sqrt, ceil
import bpy
from mathutils import Vector

root = Path(__file__).resolve().parents[2]
assert bpy.app.background
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
bpy.context.preferences.filepaths.save_version = 0


def xyz(v):
    return Vector((v[0], -v[2], v[1]))


def material(name, tint, metal=0, rough=.32, glow=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    color = [pow(int(tint[i:i+2], 16)/255, 2.2) for i in (0, 2, 4)] + [1]
    m.diffuse_color = color
    p = m.node_tree.nodes.get("Principled BSDF").inputs
    p['Base Color'].default_value = color
    p['Metallic'].default_value = metal
    p['Roughness'].default_value = rough
    if glow:
        p["Emission Color"].default_value = color
        p["Emission Strength"].default_value = glow
    return m


pearl = material('Porcelain', 'fff9ed', .12, .24)
teal = material('Lagoon', '007587', .26, .22)
trim = material('Stainless', 'd6e2e9', .78, .17)
champagne = material('Champagne', 'e9b372', .56, .23)
shadow = material('Seal', '223a46', .15, .43)
quilt = material('Quilt', 'f8d9ad', 0, .7)
vinyl = material('Ivory', 'ffe5c4', 0, .53)
seam = material('Stitch', 'cfab89', 0, .55)
sole = material('NonSlip', 'b7c3c9', 0, .82)
ink = material('Graphite', '203045', .14)
glass = material('Visor', '82d7ee', 0, .15)
glass.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .26
glass.blend_method = 'BLEND'
port = material('Port', 'ff5e35', glow=1.3)
starboard = material('Starboard', '4affcb', glow=1.3)
warm = material('Running', 'ffe4ad', glow=1.7)


def empty(name, p):
    o = bpy.data.objects.new(name, None)
    scene.collection.objects.link(o)
    o.location = xyz(p)
    o.empty_display_size = .05
    return o


fixed = empty("Hull", (0, 0, 0))
seat = empty("Bench", (2.65, .72, -.32))
support = empty("BenchBase", (2.39, .482, .255))
gate = empty("Gate", (2.764, .41, -.32))
wheel = empty("Wheel", (-.696, 1.06, -.24))
lever = empty("Throttle", (-.795, .912, .33))
for name, p in {
    'Berth': (0, 0, 0), 'Landing': (3.19, .4, .26), 'Stern': (2.49, .4, .26),
    'Aisle': (.65, .4, .53), 'Seat': (-.32, .749, -.24), 'Follow': (6, 3.4, 0),
    'Grab': (2.78, 1.06, .815), 'Chart': (-1.021, 1.211, .076)
}.items():
    anchor = empty(name, p)
    if name == 'Chart':
        anchor.rotation_euler.y = -.265
for s, suffix in [(1, 'L'), (-1, 'R')]:
    empty('Hand'+suffix, (-.696, 1.06, -.24+s*.236))
    empty('Foot'+suffix, (-.51, .425, -.24+s*.163))
    empty('Wake'+suffix, (2.78, .02, s*.67))
    empty('Light'+suffix, (-2.42, .654, s*.624))


def mesh(name, mat, v, faces, parent=fixed, smooth=False):
    data = bpy.data.meshes.new(name)
    data.from_pydata([xyz(p)-parent.location for p in v], [], faces)
    data.materials.append(mat)
    data.update()
    for poly in data.polygons:
        poly.use_smooth = smooth
    o = bpy.data.objects.new(name, data)
    scene.collection.objects.link(o)
    o.parent = parent
    return o


def box(name, mat, p, size, bevel=.015, parent=fixed):
    v = [[p[i]+size[i]*d[i]*.5 for i in range(3)] for d in
         [(-1,-1,-1), (1,-1,-1), (1,1,-1), (-1,1,-1), (-1,-1,1), (1,-1,1), (1,1,1), (-1,1,1)]]
    o = mesh(name, mat, v, [(3,2,1,0), (4,5,6,7), (0,1,5,4), (1,2,6,5),
                            (2,3,7,6), (3,0,4,7)], parent, True)
    modifier = o.modifiers.new('Soft edge', 'BEVEL')
    modifier.width = min(min(size)*.48, bevel)
    modifier.segments = 5 if bevel >= .04 else 3
    o.modifiers.new('Face normals', 'WEIGHTED_NORMAL')
    return o


def tube(name, mat, path, r, parent=fixed, n=8, loop=False):
    path = [Vector(p) for p in path]
    v, faces = [], []
    axis = None
    for i, p in enumerate(path):
        tangent = (path[(i+1)%len(path)] if loop or i+1 < len(path) else p) - (path[i-1] if i or loop else p)
        tangent.normalize()
        if axis is None:
            axis = tangent.orthogonal()
        cross = tangent.cross(axis).normalized()
        axis = cross.cross(tangent).normalized()
        for j in range(n):
            a = j*2*pi/n
            v.append(p + r*(axis*cos(a) + cross*sin(a)))
            if i or loop:
                k, h = i*n+j, i*n+(j+1)%n
                faces.append(((k-n)%(len(path)*n), (h-n)%(len(path)*n), h, k))
    if not loop:
        faces += [tuple(reversed(range(n))), tuple(range(len(v)-n, len(v)))]
    mesh(name, mat, v, faces, parent, True)


def ring(name, mat, p, radius, r, parent=fixed, flat=False):
    path = []
    for i in range(48):
        a = i*pi/24
        x, y = radius*cos(a), radius*sin(a)
        path.append((p[0]+(x if flat else 0), p[1]+(0 if flat else x), p[2]+y))
    tube(name, mat, path, r, parent, loop=True)


# Curved stem, flared sheer, two spray chines, rolled coaming and inset cockpit.
stations = [(-2.8,0), (-2.76,.155), (-2.67,.339), (-2.55,.487), (-2.4,.637),
            (-2.2,.79), (-1.97,.927), (-1.7,1.048), (-1.45,1.126), (-1.16,1.185),
            (-.83,1.222), (-.42,1.245), (0,1.25), (.55,1.248), (1.2,1.242), (1.8,1.226),
            (2.12,1.207), (2.37,1.17), (2.54,1.119), (2.68,1.05), (2.76,.977), (2.8,.893)]


# Fair the offsets before lofting. Each section rolls continuously over
# the gunwale, with two true hard edges either side of the rubbing strip.
def fair(stations):
    result = []
    for i, p in enumerate(stations[:-1]):
        a, b, c, d = [Vector(stations[max(0, min(k, len(stations)-1))]) for k in [i-1,i,i+1,i+2]]
        for j in range(3):
            t = j / 3
            result.append(tuple(.5 * (2*b + (c-a)*t + (2*a-5*b+4*c-d)*t*t + (3*b-a-3*c+d)*t**3)))
    return result + [stations[-1]]


stations = fair(stations)


def rail(s, y, scale, rise=0):
    return [(x+max(0, .51-y)*max(0, -x-1.6)**2*.385, y+rise*(max(0,-x-1)/1.8)**2,
             s*w*scale) for x,w in stations]


def skin(name, mat, a, b, flip=False):
    n = len(a)
    faces = [(i,i+1,n+i+1,n+i) for i in range(n-1)]
    mesh(name, mat, a+b, [f[::-1] for f in faces] if flip else faces, smooth=True)


def loft(name, mat, rows, flip=False, parent=fixed):
    width = len(rows[0])
    faces = []
    for i in range(1,len(rows)):
        for j in range(width-1):
            k = (i-1)*width+j
            face = (k,k+1,k+width+1,k+width)
            faces.append(face[::-1] if flip else face)
    mesh(name, mat, [p for row in rows for p in row], faces, parent, True)


def half_width(x):
    for (u,a),(v,b) in zip(stations, stations[1:]):
        if u <= x <= v:
            return a+(b-a)*(x-u)/(v-u)
    raise ValueError(x)


def pill(name, mat, x, y, w, h, side, offset=.006, scale=.998):
    # Flush, round-ended inset formed against the actual hull curve.
    rows = []
    for fac, depth in [(.99,0),(.94,.007),(.84,.009),(.001,.01)]:
        row = []
        for i in range(33):
            angle = (i+.5)*pi/16
            xx = x + ((w-h)*(.5 if cos(angle)>0 else -.5) + h*.5*fac*cos(angle))
            row.append((xx,y+h*.5*fac*sin(angle),side*(scale*half_width(xx)+offset+depth)))
        rows.append(row)
    loft(name,mat,rows,side<0)


for s in [-1, 1]:
    outline = [(-.36,0,0), (-.143,.72,0), (-.09,.826,0), (.026,.879,.022), (.235,.941,.034),
               (.46,.991,.057), (.49,.994,.057), (.53,1,.059), (.719,.996,.079), (.768,.984,.08),
               (.79,.958,.08), (.79,.902,.08), (.766,.88,.078), (.72,.872,.073), (.38,.862,0)]
    contours = [rail(s,*spec) for spec in outline]
    for first,last,mat in [(0,2,teal),(2,5,teal),(5,6,trim),(6,14,pearl)]:
        loft('Hull strake', mat, contours[first:last+1], s < 0)
    skin('Sole', sole, rail(s,.4,0), rail(s,.4,.87), s > 0)
    skin('Foredeck', pearl, rail(s,.79,0,.08)[:25], rail(s,.79,.91,.08)[:25], s > 0)
    tube('Rubber buffer',shadow,rail(s,.491,.993,.057),.026)
    tube('Rub rail',trim,rail(s,.502,1.008,.057),.012)
    tube('Champagne pinstripe',champagne,rail(s,.428,.989,.053),.007)
    tube('Cap rail',trim,rail(s,.788,.935,.08),.008)
    # Paired tapered hull graphics rise at the bow and fade into the stern.
    for dy,mat in [(0,pearl),(.041,champagne)]:
        rows = [[],[]]
        for i in range(49):
            t = i/48
            x = -2.19 + t*4.48
            y = .155 + .171*(2*t-1)**2 + dy
            for j in range(2):
                h = y + (.009 if dy else .026)*j*sin(pi*t)
                z = half_width(x)*(.918 + (h-.155)*.246)+.009
                rows[j].append((x,h,s*z))
        skin('Sheer stripe',mat,*rows,s<0)
    # Formed bow hatch, hinges, pull ring and keeper.
    edge = rail(s,.794,.607,.08)[9:25]
    skin('Bow step',sole,rail(s,.794,0,.08)[9:25],edge,s>0)
    tube('Gasket',shadow,[(edge[0][0],edge[0][1],0),*edge],.009)
    tube('Hatch bead',trim,rail(s,.8,.576,.08)[9:24],.005)
    for x in [-2.23,-1.87]:
        y = .804+.08*((x+1)/1.8)**2
        z = s*(half_width(x)*.605)
        box('Hinge plate',trim,(x,y,z),(.134,.018,.083),.009)
        tube('Pin',shadow,[(x+d,y+.007,z) for d in [-.045,.045]],.009)
        for d in [-.044,.044]:
            tube('Fastener',ink,[(x+d,y,z+.028),(x+d,y+.012,z+.028)],.006)
    # Cap the submerged transom all the way down to the keel.
    bottom = [line[-1] for line in contours[:7]]
    mesh('Transom chine',teal,bottom+[(2.8,.49,0)],[tuple(range(len(bottom)+1))[::-s]])
    tube('Inlay', trim, rail(s,.405,.834)[24:-1], .009)
    # Fair the open end of each quarter into the jamb at the transom.
    edge = [line[-1] for line in contours[6:]]
    mesh('Jamb', pearl, edge, [tuple(range(len(edge)))[::s]])
    for xx, zz, yy in [(-1.94,.719,.823), (1.42,1.156,.8)]:
        box('Backing plate',shadow,(xx,yy,s*zz),(.213,.016,.09))
        box('Polished shoe',trim,(xx,yy+.009,s*zz),(.202,.014,.081))
        for d in [-.057,.057]:
            tube('Cleat foot',trim,[(xx+d,yy+.012,s*zz),(xx+1.23*d,yy+.062,s*zz)],.017)
        tube('Horn cleat',trim,[(xx+d,yy+.066+1.3*d*d,s*zz) for d in [-.127,-.09,-.05,.05,.09,.127]],.019,n=12)
    # Stainless surrounds and coloured lenses sit directly on the curved bow.
    pill('Running light frame',trim,-2.41,.674,.282,.113,s)
    pill('Lamp gasket',shadow,-2.41,.674,.248,.088,s,.015)
    pill('Lens',port if s==1 else starboard,-2.41,.674,.208,.053,s,.025)
    pill('LED core',warm,-2.41,.68,.176,.016,s,.034)
    # Aft ventilators and recessed shore-power socket.
    pill('Vent flange',trim,1.736,.633,.651,.15,s,.002)
    pill('Intake',shadow,1.736,.633,.625,.126,s,.011)
    for i in range(8):
        x = 1.511+i*.064
        tube('Louvre',trim,[(x+d,.633+1.7*d,s*(half_width(x+d)+.023)) for d in [-.022,.022]],.009)
    for radius,mat,z in [(.072,trim,.004),(.055,shadow,.013),(.046,trim,.019)]:
        pill('Power socket',mat,2.24,.644,radius*2,radius*2,s,z)
    # Recessed side pocket, grille, and a double rail beneath the coaming.
    for y in [.565,.727]:
        tube('Hand rail',trim,[(x,y,s*(half_width(x)*.854-d)) for x,d in [(.475,0),(.55,.04),(1.05,.04),(1.13,0)]],.014)
    for radius,mat,z in [(.115,trim,1.073),(.097,shadow,1.058)]:
        tube('Speaker',mat,[(.092,.59,s*z),(.092,.59,s*(z-.017))],radius,n=24)
    for i in range(-3,4):
        dx = sqrt(.091**2 - (i*.023)**2)
        tube('Grille',trim,[(.092+d,.59+i*.023,1.04*s) for d in [-dx,dx]],.004,n=6)
    for x in [.72,.965]:
        ring('Cup rim', trim, (x,.8,1.159*s),.066,.011,flat=True)
        tube('Cup liner', ink, [(x,.78,1.159*s),(x,.796,1.159*s)],.064,n=24)

ring('Recessed hatch lift',trim,(-2.324,.847,0),.061,.01,flat=True)
tube('Lift well',shadow,[(-2.324,.84,0),(-2.324,.848,0)],.054,n=24)
box('Pull',trim,(-2.324,.854,0),(.025,.015,.091))
box('Transom',teal,(2.747,.145,0),(.106,.49,1.783),.046)
box('Step',pearl,(2.739,.378,0),(.122,.043,1.784))
box('Forward bulkhead',pearl,(-1.473,.579,0),(.09,.41,1.96),.042)
# A sealed inspection hatch and a flush latch, clear of the passage.
for z in [-.426,.426]:
    tube('Sole seal',shadow,[(x,.403,z) for x in [.76,1.81]],.005)
for x in [.76,1.81]:
    tube('Sole seal',shadow,[(x,.403,z) for z in [-.426,.426]],.005)
ring('Deck lift',trim,(1.68,.405,0),.062,.009,flat=True)
box('Deck handle',trim,(1.68,.407,0),(.021,.009,.093))
for z in [-.922,.896]:
    box('Quarter',pearl,(2.498,.58,z),(.51,.36,.164),.065)
tube('Boarding rail', trim, [(2.46,.742,.91),(2.46,.994,.91),(2.49,1.06,.898),
     (2.58,1.06,.815),(2.78,1.06,.815),(2.78,1.006,.815),(2.78,.403,.815)],.022,n=12)
box('Drop gate',pearl,(2.764,.55,.255),(.064,.28,1.14),.03,gate)
box('Gate rail',trim,(2.764,.691,.255),(.072,.032,1.14),.015,gate)
for z in [-.287,.763]:
    box('Latch',ink,(2.798,.618,z),(.004,.058,.041),.002,gate)


def back(x, y, z, width, parent, side=False):
    def at(a,b,c):
        return (x+c,y+b,z-a) if side else (x+a,y+b,z+c)
    def dim(a,b,c):
        return (c,b,a) if side else (a,b,c)
    box('Bolster',vinyl,at(0,0,0),dim(.144,.475,width),.071,parent)
    # Each diamond is a padded panel with a recessed seam, including the
    # partial diamonds where the panel rolls into the edge piping.
    w = width/2-.076
    steps = ceil(2*w/.019)
    rows = []
    for i in range(17):
        dy = -.146+i*.017
        row = []
        for j in range(steps+1):
            dz = w*(2*j/steps-1)
            puff = abs(sin((dz+dy)*pi/.141)*sin((dz-dy)*pi/.141))**.78
            edge = min(1,(w-abs(dz))/.032,i/2,(16-i)/2)
            row.append(at(-.070-edge*(.005+.016*puff),dy,dz))
        rows.append(row)
    loft('Diamond quilting',quilt,rows,False,parent)
    for slope in [-1,1]:
        for i in range(-7,8):
            low,high = max(-.139,-w+.012-i*.141),min(.119,w-.012-i*.141)
            if high-low>.013:
                tube('Quilt stitch',seam,[at(-.079,t,slope*(t+i*.141)) for t in (low,high)],.002,parent,5)
    for sign in [-1,1]:
        tube('Seat seam',seam,[at(-.074,y,sign*w) for y in [-.146,.126]],.0035,parent)
        tube('Seat seam',seam,[at(-.074,-.01+sign*.136,z) for z in [-w,w]],.0035,parent)
    tube('Welt',teal,[at(0,.238,-width*.39),at(0,.238,width*.39)],.006,parent)


for z,width,parent in [(-.67,.671,fixed),(.255,1.14,seat)]:
    box('Cushion',vinyl,(2.372,.64,z),(.565,.16,width),.067,parent)
    box('Skirt',pearl,(2.39,.482,z),(.51,.157,width-.018),.041,support if parent==seat else fixed)
    tube('Piping',teal,[(2.089,.636,z+u*width) for u in (-.416,.416)],.005,parent)
    back(2.618,.86,z,width,parent)
box('Chaise',pearl,(1.62,.49,-.805),(.926,.185,.527),.055)
box('Corner pad',vinyl,(1.61,.64,-.811),(.951,.16,.556),.066)
tube('Piping',teal,[(x,.64,-.532) for x in [1.207,2.02]],.006)
for x in [1.27,1.98]:
    box('Seat support trim',trim,(x,.493,-.536),(.05,.122,.014))
box('Corner infill',vinyl,(2.429,.837,-.966),(.42,.446,.151),.072)
back(1.838,.86,-1.004,1.39,fixed,True)
# Driving position. Recess the front of the pedestal behind the ankle line.
box('Pedestal',pearl,(-.021,.513,-.24),(.383,.228,.553),.081)
box('Bucket',vinyl,(-.129,.679,-.24),(.472,.14,.682),.068)
box('Seat shell',pearl,(.333,.748,-.24),(.107,.473,.686),.051)
back(.294,.9,-.24,.668,fixed)
for s in [-1,1]:
    tube('Seat piping',teal,[(-.299,.69,-.24+.34*s),(.09,.69,-.24+.34*s),
         (.20,.736,-.24+.34*s),(.257,.82,-.24+.34*s),(.269,1.038,-.24+.34*s)],.007)
box('Footrest',ink,(-.597,.412,-.24),(.412,.026,.655))
for i in range(7):
    box('Foot grip',trim,(-.763+.048*i,.425,-.24),(.014,.002,.6))
# Helm, binnacle, throttle quadrant and switch bank.
# Keep the binnacle clear of both the knees and the helm-side walkway.
box('Console',pearl,(-1.226,.742,-.035),(.57,.693,1.562),.126)
# Angle the instrument glass towards the seated eye point. The display
# plane in Three inherits this same mounting transform from Chart.
def dash(name,mat,depth,w,h,r,offset):
    o = box(name,mat,(0,0,0),(depth,w,h),r)
    pivot = bpy.data.objects['Chart']
    o.location = pivot.location - xyz((cos(.265),sin(.265),0))*(depth/2+offset)
    o.rotation_euler.y = -.265


dash('Dash shell',pearl,.293,.447,1.318,.099,.057)
dash('Dash bezel',trim,.078,.397,1.269,.038,.027)
dash('Dash glass',ink,.041,.37,1.216,.019,.003)
tube('Binnacle eyebrow',shadow,[(-1.124,1.394,z) for z in [-.504,.662]],.014)
for i in range(3):
    y = 1.111+i*.034
    x = -1.021-.35/cos(.265)-(y-1.211)*sin(.265)/cos(.265)
    box('Instrument cooling',shadow,(x,y,.073),(.016,.012,.805),.006)
box('Shelf',pearl,(-.931,.838,.314),(.536,.113,.653),.049)
for i in range(5):
    z = .108+i*.097
    box('Switch boot',ink,(-.925,.899,z),(.091,.022,.066))
    box('Switch',trim,(-.926,.915,z),(.069,.034,.051))
    box('Pilot light',starboard if i<3 else warm,(-.934,.933,z),(.012,.003,.032))
box('Quadrant',ink,(-.795,.907,.33),(.199,.079,.14),.035)
tube('Lever',trim,[(-.795,.926,.33),(-.795,1.057,.33)],.019,lever)
box('Throttle grip',trim,(-.795,1.061,.33),(.06,.056,.155),.028,lever)
tube('Steering column',ink,[(-1,1.06,-.24),(-.696,1.06,-.24)],.048,n=18)
ring('Leather',ink,(-.696,1.06,-.24),.236,.024,wheel)
ring('Chrome',trim,(-.673,1.06,-.24),.236,.003,wheel)
ring('Wheel stitching',champagne,(-.68,1.06,-.24),.218,.0028,wheel)
tube('Wheel centre mark',champagne,[(-.696,1.296,z) for z in [-.254,-.226]],.025,wheel,16)
for i in range(3):
    a = 2*pi*i/3
    tube('Spoke',trim,[(-.696,1.06-r*cos(a),-.24+r*sin(a)) for r in [0,.231]],.026,wheel)
    tube('Spoke insert',shadow,[(-.672,1.06-r*cos(a),-.24+r*sin(a)) for r in [.097,.178]],.006,wheel)
for x,r,m in [(-.696,.072,ink),(-.655,.056,trim),(-.637,.034,teal)]:
    tube('Boss',m,[(x-.023,1.06,-.24),(x+.017,1.06,-.24)],r,wheel,24)
# One wraparound curved visor with a swept and tapered trailing edge.
def arc(t):
    return [(-1.661+.87*u**4+.215*t,.787+t*(.671-.607*u**4),u*(.984-.078*t))
            for u in [i/24 for i in range(-24,25)]]
skin('Windshield',glass,arc(0),arc(1))
tube('Window seal',shadow,arc(0),.023)
for t in (0,1):
    tube('Window bead',trim,arc(t),.016)
for i in [4,12,24,36,44]:
    x,y,z = arc(0)[i]
    box('Visor mount',trim,(x,y+.022,z),(.054,.069,.052))
    tube('Visor rivet',ink,[(x-.026,y+.033,z),(x-.031,y+.033,z)],.009)
for i in [-1,0]:
    tube('Endcap',trim,[arc(0)[i],arc(1)[i]],.015)
for s in [-1,1]:
    tube('Transom light', warm, [(2.794,.249,s*.546),(2.794,.249,s*.792)],.019)

bpy.ops.wm.save_as_mainfile(filepath=str(root/'assets/blender/dayboat.blend'), compress=True)
# Flatten by parent and finish only in the transient export scene.
deps = bpy.context.evaluated_depsgraph_get()
groups = {}
for o in list(scene.objects):
    if o.type != 'MESH':
        continue
    evaluated = o.evaluated_get(deps)
    data = bpy.data.meshes.new_from_object(evaluated)
    # The batch inherits the moving parent's origin, but not each part's
    # mounting transform. Bake local placement, including the dash rake.
    data.transform(evaluated.matrix_local)
    baked = bpy.data.objects.new('Baked',data)
    scene.collection.objects.link(baked)
    baked.parent = o.parent
    groups.setdefault((o.parent,o.data.materials[0]), []).append(baked)
    bpy.data.objects.remove(o, do_unlink=True)

for (parent,mat), items in groups.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in items:
        o.select_set(True)
    bpy.context.view_layer.objects.active = items[0]
    if len(items)>1:
        bpy.ops.object.join()
    items[0].name = parent.name+'_'+mat.name
bpy.ops.export_scene.gltf(filepath=str(root/'public/models/bay-dayboat.glb'), export_format='GLB',
                          export_yup=True, export_animations=False, export_texcoords=False)
