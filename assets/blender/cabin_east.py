"""Standalone east-wing furnishings. Run in a factory-startup Blender 4.2 background process.

Local modelling axes are right, back, up. Only the top-level placements use the
cabin's (u, v) coordinates. All heights below are relative to the finished floor.
"""
import sys
from collections import defaultdict
from contextlib import contextmanager
from math import cos, sin, pi, sqrt, exp, radians, atan2
from pathlib import Path
from runpy import run_path

import bpy
import numpy as np
from mathutils import Matrix, Vector, Euler
from mathutils.bvhtree import BVHTree

if not bpy.app.background:
    raise RuntimeError("Run this script in a separate Blender background process.")
source = Path(__file__)
root = source.parents[2]
target = root / "public/models/cabin-east.glb"
review = root / "docs/dawn-bay/reviews/cabin-east"
args = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
bpy.ops.wm.read_factory_settings(use_empty=True)
F = .33
TAU = 2*pi
sides = (-1, 1)

# Each swatch is (surface, sRGB). Bake colour per point, batch per room/surface.
cedar, walnut, honey, edge, dark = [('Ash', s) for s in
                                    ('AD6438','764025','C98147','E4A564','4F291D')]
teal, sea, line, deep, spice, cream, saffron = [('Linen', s) for s in
    ('256463','35817B','8FB6A0','18454C','C4532E','FFE4B4','E4993C')]
brass, bronze, iron = [('Satin', s) for s in ('E7AD54','A06630','263440')]
ink, paper, ivory, gold, red, leaf, blue = '173544','FFE6B5','FFF4D4','E7952C','C54A26','548459','339599'


def linear(hexcode):
    return tuple(((c/255+.055)/1.055)**2.4 for c in bytes.fromhex(hexcode))


finish = run_path(str(source.with_name('cabin_east_materials.py')))['finish']
finishes = {'Ash': finish('Ash',.409), 'Linen': finish('Linen',.84),
            'Twill': finish('Twill',.89), 'Satin': finish('Satin',.29,.55),
            'Print': finish('Print',.57), 'Glaze': finish('Glaze',.205,.065)}
tile_size = {'Ash':(1.71,.68),'Linen':(.293,.293),'Twill':(.264,.264)}
transform = Matrix.Identity(4)
batches = defaultdict(lambda: ([], [], [], [], []))
anchors = {}
joints = {}
scene = bpy.context.scene
scene.render.fps = 24
scene.frame_start,scene.frame_end = 0,404
sheets = []


@contextmanager
def at(p, rz=0, rx=0, ry=0, depth_scale=1, scale=1):
    global transform
    parent = transform
    transform = parent @ Matrix.Translation(p) @ Euler((rx,ry,rz)).to_matrix().to_4x4()
    if depth_scale != 1:
        transform = transform @ Matrix.Diagonal((1,depth_scale,1,1))
    if scale != 1:
        transform = transform @ Matrix.Scale(scale,4)
    try:
        yield
    finally:
        transform = parent


def anchor(name, p, yaw=0):
    anchors[name] = (transform @ Vector(p), transform.to_euler().z + yaw)


def atlas_frame():
    return transform.copy()


@contextmanager
def moving(name, pivot, pose):
    """Build one local mesh at its paper hinge, independent of static batching."""
    global transform, room
    parent,area = transform,room
    joints[name] = (parent @ Matrix.Translation(pivot),pose)
    room = name
    transform = Matrix.Translation(-Vector(pivot))
    try:
        yield
    finally:
        transform,room = parent,area


def ease(frame,begin,end):
    t = min(1,max(0,(frame-begin)/(end-begin)))
    return t*t*(3-2*t)


def animate(obj,base,pose):
    """Key only changed channels. Each pose is relative to a local paper hinge."""
    obj.rotation_mode = 'QUATERNION'
    size = base.to_scale()
    for frame in range(scene.frame_start,scene.frame_end+1):
        offset,rotation,scale = pose(frame)
        obj.location = base @ Vector(offset)
        obj.rotation_quaternion = base.to_quaternion() @ Euler(rotation).to_quaternion()
        obj.scale = tuple(a*b for a,b in zip(size,scale))
        for path in ('location','rotation_quaternion','scale'):
            obj.keyframe_insert(data_path=path,frame=frame)


def part(c, points, faces, smooth=False, shade=None, uv=None):
    kind, code = c if isinstance(c,tuple) else ('Print',c)
    cols = linear(code)
    vs, fs, smooths, rgb, coords = batches[room,kind]
    start = len(vs)
    vs.extend(transform @ Vector(p) for p in points)
    fs.extend(tuple(start+i for i in f) for f in faces)
    smooths.extend(smooth if isinstance(smooth,list) else [smooth]*len(faces))
    rgb.extend([cols]*len(points) if shade is None else [tuple(v*k for v in cols) for k in shade])
    if kind in tile_size:
        # Planar mapping in the object's own frame. Project steep sides separately.
        width,height = tile_size[kind]
        # Adjacent drawer fronts should not be sawn from the very same patch.
        shift = .213*transform.translation.x+.129*transform.translation.y if kind=='Ash' else 0
        for f in faces:
            a,b,d = (Vector(points[i]) for i in f[:3])
            normal = (b-a).cross(d-a)
            axis = max(range(3),key=lambda i:abs(normal[i]))
            i,j = [(1,2),(0,2),(0,1)][axis]
            for k in f:
                u,v = uv[k] if uv else (points[k][i],points[k][j])
                coords.extend((u/width+shift,v/height+shift*.47))


def circle(n):
    return [(cos(TAU*i/n),sin(TAU*i/n)) for i in range(n)]


def outline(w,d,r,n=4):
    if not r:
        return [(w/2,d/2),(-w/2,d/2),(-w/2,-d/2),(w/2,-d/2)]
    return [(sx*(w/2-r)+r*cos(a),sy*(d/2-r)+r*sin(a))
            for q,(sx,sy) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1)))
            for a in [(q+i/n)*pi/2 for i in range(n+1)]]


def loft(c, rings, smooth=True, cap=True, shade=None):
    n = len(rings[0])
    faces = [(k+i,k+(i+1)%n,k+(i+1)%n+n,k+i+n)
             for k in range(0,n*(len(rings)-1),n) for i in range(n)]
    flags = [smooth]*len(faces)
    if cap:
        faces += [tuple(reversed(range(n))),tuple(range(n*(len(rings)-1),n*len(rings)))]
        flags += [False,False]
    part(c,[p for ring in rings for p in ring],faces, flags,
         [v for v in shade for _ in range(n)] if shade else None)


def box(c,p,size,r=0,b=0,n=2):
    x,y,z = p
    w,d,h = size
    steps = [(0,-h/2),(0,h/2)]
    if b:
        steps = [(b,-h/2),(0,-h/2+b),(0,h/2-b),(b,h/2)]
    loft(c,[[(x+u,y+v,z+dz) for u,v in outline(w-2*k,d-2*k,r-k if r else 0,n)]
            for k,dz in steps],smooth=bool(r))


def lathe(c,p,profile,n=20,smooth=True,cap=True):
    x,y,z = p
    loft(c,[[(x+r*a,y+r*b,z+dz) for a,b in circle(n)] for r,dz in profile],smooth,cap)


def disc(c,p,r,h,n=20):
    lathe(c,p,[(r,-h/2),(r,h/2)],n)


def tube(c,path,r,n=6,closed=False):
    # Below a yarn's width the colour reads better than overlapping UV seams.
    # Batch narrow threads with the other solid colours, keeping the textile
    # normal map on the large panels where the yarn is visible.
    if isinstance(c,tuple) and c[0]=='Linen' and (max(r) if isinstance(r,list) else r)<=.008:
        c = c[1]
    pts = [Vector(p) for p in path]
    rings = []
    up = None
    for i,p in enumerate(pts):
        a = pts[i-1] if i or closed else p
        b = pts[(i+1)%len(pts)] if i+1<len(pts) or closed else p
        t = (b-a).normalized()
        if up is None:
            up = Vector((0,0,1) if abs(t.z)<.94 else (0,1,0))
        side = up.cross(t).normalized()
        up = t.cross(side).normalized()
        radius = r[i] if isinstance(r,list) else r
        rings.append([p+radius*(side*x+up*y) for x,y in circle(n)])
    loft(c,rings+rings[:int(closed)],cap=not closed)


def welt(c,w,d,h,r,thick=.005):
    tube(c,[(x,y,h) for x,y in outline(w,d,r,3)],thick,4,True)


def cushion(c,w,d,h,thread,*,sink=0):
    """A stuffed, rounded envelope. A depressed centre leaves a raised front roll."""
    rings, shades = [], []
    for r,z,k in ((.59,-.48,.66),(.88,-.405,.74),(.98,-.26,.87),(1,-.08,.93),
                  (.988,.04,.91),(.998,.14,.97),(.94,.315,1),(.785,.442,1),
                  (.59,.496,1),(.39,.5,1),(.205,.5,.98),(.085,.5,.95)):
        loop = []
        for a,b in circle(20):
            scale = r/(abs(a)**3.45+abs(b)**3.45)**(1/3.45)
            u,v = scale*a,scale*b
            height = z*h + .009*cos(13*u+v)*sin(8*v)*r*r
            if z>0:
                height -= sink*exp(-3.65*r*r)
            loop.append((u*w/2,v*d/2,height))
        rings.append(loop)
        shades.append(k)
    loft(c,rings,shade=shades)
    tube(thread,rings[4],.006,4,True)


def pillow(c,w,h,depth,thread,embroidery=False):
    """Two puffed panels sharing a pinched seam. Local front points towards -Y."""
    def patch(u,v,s=-1):
        edge = (1-u*u)*(1-v*v)
        fold = .016*cos(17*u+3*v)*exp(-6*(1-abs(v)))+.012*cos(15*v-u)*exp(-5*(1-abs(u)))
        pinch = exp(-34*(u+.065)**2-6*(1-v))
        y = s*max(.008,.02+(depth*.5-.02)*max(0,edge)**.31+fold-.019*pinch)
        x = w*u*(.498-.039*v**8-.012*exp(-23*(v+.32)**2))
        z = h*(v*(.49-.039*u**8)-.061*pinch+.017*sin(6*u+v))
        return x,y,z
    k = 12 if w>.7 else 10
    seam = []
    for s in sides:
        pts = [patch(2*i/k-1,2*j/k-1,s) for j in range(k+1) for i in range(k+1)]
        faces = []
        for j in range(k):
            for i in range(k):
                a = j*(k+1)+i
                f = (a,a+1,a+k+2,a+k+1)
                faces.append(f if s<0 else f[::-1])
        # The seam allowance and pinched folds are slightly darker than the crown.
        shade = []
        for j in range(k+1):
            for i in range(k+1):
                u,v = 2*i/k-1,2*j/k-1
                border = min(i,k-i,j,k-j)
                shade.append((.762 if border==0 else .945 if border==1 else 1)
                             -.099*exp(-36*(u+.065)**2-6*(1-v))
                             -.067*exp(-22*(v+.32)**2-6*(1-abs(u))))
        part(c,pts,faces,True,shade,[(p[0],p[2]) for p in pts])
        rim = [pts[i] for i in list(range(k))+[i*(k+1)+k for i in range(k)]
               +[k*(k+1)+k-i for i in range(k)]+[(k-i)*(k+1) for i in range(k)]]
        seam.append(rim)
    loft(c,seam[::-1],cap=False)
    # Pull the cord around the pinched corners.
    tube(thread,[(x,0,z) for x,_,z in seam[0]],.006,4,True)
    if not embroidery:
        return

    def stitch(col,points,r=.007):
        # Lay stitches on the tessellated front rather than floating them above
        # the analytic puff near the corners.
        def front(u,v):
            a,b=(u+1)*k/2,(v+1)*k/2
            i,j=int(a),int(b)
            x,z=a-i,b-j
            corners = [Vector(patch(2*(i+du)/k-1,2*(j+dv)/k-1))
                       for du,dv in ((0,0),(1,0),(0,1),(1,1))]
            return corners[0]*(1-x)*(1-z)+corners[1]*x*(1-z)+corners[2]*(1-x)*z+corners[3]*x*z
        tube(col,[front(u,v)+Vector((0,-.002,0)) for u,v in points],r,4)
    if embroidery=='dawn':
        # Repeat the sun and ripples from the journal on a pair of rust pillows.
        for radius,c in ((.305,cream),(.234,saffron)):
            stitch(c,[(radius*cos(i*pi/16),.014+radius*sin(i*pi/16)) for i in range(17)])
        for i in range(9):
            a=(i+.5)*pi/9
            stitch(cream,[(r*cos(a),.014+r*sin(a)) for r in (.393,.51 if i%2 else .58)],.005)
        for row,(r,c) in enumerate(((.65,cream),(.52,saffron),(.32,cream))):
            stitch(c,[(r*i/10,-.086-.144*row+.032*sin(i*.72+row*.6)) for i in range(-10,11)])
    elif embroidery=='border':
        for s in sides:
            for cut,col in ((.58,sea),(.68,saffron)):
                stitch(col,[(s*cut,j*.1) for j in range(-9,10)],.006)
    else:
        for v in (-.54,0,.54):
            for offset,col in ((0,thread),(.083,saffron)):
                stitch(col,[(i/11,v+offset+.093*cos(i*pi/3)) for i in range(-10,11)],.006)


def label(text,p,w,col,font=None):
    """Convert the built-in Blender font directly to flat ink geometry."""
    data = bpy.data.curves.new('Type','FONT')
    data.body, data.align_x, data.align_y = text,'CENTER','CENTER'
    if font:
        data.font = font
    data.resolution_u = 2
    obj = bpy.data.objects.new('Proof',data)
    bpy.context.scene.collection.objects.link(obj)
    bpy.context.view_layer.update()
    scale = w/obj.dimensions.x
    mesh = obj.to_mesh()
    part(col,[Vector(p)+v.co*scale for v in mesh.vertices],[tuple(f.vertices) for f in mesh.polygons])
    obj.to_mesh_clear()
    bpy.data.objects.remove(obj,do_unlink=True)


def build():
    for name,(position,angle) in anchors.items():
        obj = bpy.data.objects.new(name,None)
        obj.location = position
        obj.rotation_euler.z = angle
        obj.empty_display_size = .08
        bpy.context.scene.collection.objects.link(obj)
    # A restrained short-range occlusion tint keeps seams readable in flat web lighting.
    for (area,kind),(vs,fs,smooths,colors,uvs) in batches.items():
        mesh = bpy.data.meshes.new(area if area in joints else area+kind)
        mesh.from_pydata(vs,[],fs)
        mesh.polygons.foreach_set('use_smooth',smooths)
        mesh.update()
        if uvs:
            mesh.uv_layers.new(name='UVMap').data.foreach_set('uv',np.asarray(uvs,dtype='f'))
        mesh.materials.append(finishes[kind])
        obj = bpy.data.objects.new(mesh.name,mesh)
        bpy.context.scene.collection.objects.link(obj)
        if area in joints:
            animate(obj,*joints[area])
        tree = BVHTree.FromPolygons(vs,fs)
        layer = mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
        mesh.color_attributes.active_color = layer
        mesh.color_attributes.render_color_index = 0
        for i,vert in enumerate(mesh.vertices):
            n,p = vert.normal,vert.co
            a = n.orthogonal().normalized()
            b = n.cross(a)
            reach = .15 if kind in ('Ash','Linen') else .035
            rays = (n,n*.61+a*.79,n*.61-a*.79,n*.61+b*.79,n*.61-b*.79)
            shadows = (tree.ray_cast(p+n*.001,d,reach)[3] for d in rays)
            ao = 1-.085*sum((1-hit/reach)**2 for hit in shadows if hit is not None)
            layer.data[i].color = (*[v*ao for v in colors[i]],1)


room = 'EastStudy'
with at((0,0,F)):
    run_path(str(source.with_name('cabin_east_study.py')),init_globals=globals())
room = 'EastCinema'
with at((0,0,F)):
    run_path(str(source.with_name('cabin_east_cinema.py')),init_globals=globals())
build()
run_path(str(source.with_name("cabin_east_pages.py")),init_globals=globals())
scene.frame_set(scene.frame_start)
bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',export_vertex_color='ACTIVE',
                          export_all_vertex_colors=False,export_image_format='AUTO',export_extras=True,
                          export_animations=True,export_animation_mode='ACTIVE_ACTIONS',
                          export_nla_strips_merged_animation_name='EastPortfolio',
                          export_current_frame=True,export_yup=True)
if '--review' in args or '--motion' in args:
    run_path(str(source.with_name('cabin_east_review.py')),init_globals=globals())
