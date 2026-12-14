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


def finish(name, rough, metal=0):
    mat = bpy.data.materials.new('East'+name)
    mat.use_nodes = True
    mat.use_backface_culling = name in ('Satin','Ash')
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (1, 1, 1, 1)
    shader.inputs['Roughness'].default_value = rough
    shader.inputs['Metallic'].default_value = metal
    if name in ('Ash','Linen'):
        # Two seamless procedural tiles shared by both rooms. UVs are in metres.
        n = 256 if name == 'Ash' else 128
        rng = np.random.default_rng(12)
        y, x = np.mgrid[:n,:n]*TAU/n
        if name == 'Ash':
            curve = y+.065*np.sin(2*x+y*3)+.08*np.sin(x+2*y)+.016*np.sin(5*x-3*y)
            grain = (.92+.035*np.sin(9*curve)+.025*np.sin(42*curve+np.sin(x))
                     -.105*(.5+.5*np.cos(23*curve))**6+.035*np.sin(4*curve+np.sin(x)))
        else:
            grain = .93+.032*np.cos(32*x)+.037*np.cos(32*y)+.036*np.sin(16*(x+y))
        grain = np.clip(grain+.021*rng.normal(size=(n,n)), .62, 1)
        img = bpy.data.images.new('East'+name, n, n, alpha=False)
        img.pixels.foreach_set(np.stack((grain, grain, grain, np.ones_like(grain)), -1)
                               .astype('f').ravel())
        img.pack()
        tex = mat.node_tree.nodes.new('ShaderNodeTexImage')
        tex.image = img
        mat.node_tree.links.new(tex.outputs[0],shader.inputs['Base Color'])
    return mat


finishes = {'Ash': finish('Ash',.5), 'Linen': finish('Linen',.91),
            'Satin': finish('Satin',.34,.48), 'Print': finish('Print',.69)}
transform = Matrix.Identity(4)
batches = defaultdict(lambda: ([], [], [], [], []))
anchors = {}


@contextmanager
def at(p, rz=0, rx=0, ry=0, depth_scale=1):
    global transform
    parent = transform
    transform = parent @ Matrix.Translation(p) @ Euler((rx,ry,rz)).to_matrix().to_4x4()
    if depth_scale != 1:
        transform = transform @ Matrix.Diagonal((1,depth_scale,1,1))
    try:
        yield
    finally:
        transform = parent


def anchor(name, p, yaw=0):
    anchors[name] = (transform @ Vector(p), transform.to_euler().z + yaw)


def part(c, points, faces, smooth=False, shade=None, uv=None):
    kind, code = c if isinstance(c,tuple) else ('Print',c)
    cols = linear(code)
    vs, fs, smooths, rgb, coords = batches[room,kind]
    start = len(vs)
    vs.extend(transform @ Vector(p) for p in points)
    fs.extend(tuple(start+i for i in f) for f in faces)
    smooths.extend(smooth if isinstance(smooth,list) else [smooth]*len(faces))
    rgb.extend([cols]*len(points) if shade is None else [tuple(v*k for v in cols) for k in shade])
    if kind in ('Ash','Linen'):
        # Planar mapping in the object's own frame. Project steep sides separately.
        scale = (1/1.35,1/.57) if kind == 'Ash' else (9,9)
        for f in faces:
            a,b,d = (Vector(points[i]) for i in f[:3])
            normal = (b-a).cross(d-a)
            axis = max(range(3),key=lambda i:abs(normal[i]))
            i,j = [(1,2),(0,2),(0,1)][axis]
            for k in f:
                u,v = uv[k] if uv else (points[k][i],points[k][j])
                coords.extend((u*scale[0],v*scale[1]))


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


def pad(c,width,depth,height,radius,piping=None):
    """A slightly crowned upholstered cushion with a rolled edge."""
    w,d,h = width,depth,height
    rings = []
    for inset,z in ((.65,-.49),(.19,-.45),(.03,-.32),(0,.03),(.04,.31),(.20,.446),(.69,.50)):
        k = inset*radius
        rings.append([(x,y,z*h) for x,y in outline(w-2*k,d-2*k,radius-k,3)])
    loft(c,rings,shade=[.53,.77,.86,.96,1,1,1])
    if piping:
        welt(piping,w-radius*.067,d-radius*.067,h*.305,radius*.966,min(.006,h*.038))


def pillow(c,w,h,depth,thread,embroidery=False):
    """Two puffed panels sharing a pinched seam. Local front points towards -Y."""
    def patch(u,v,s=-1):
        edge = (1-u*u)*(1-v*v)
        fold = .013*cos(13*u+3*v)*exp(-7*(1-abs(v)))+.008*cos(16*v-u)*exp(-7*(1-abs(u)))
        y = s*(.015+(depth*.5-.015)*sqrt(max(0,edge))**.84+fold)
        return u*w*(.46+.043*v*v),y,v*h*(.455+.05*u*u)+.008*sin(6*u+v)
    k = 10
    seam = []
    for s in sides:
        pts = [patch(2*i/k-1,2*j/k-1,s) for j in range(k+1) for i in range(k+1)]
        faces = []
        for j in range(k):
            for i in range(k):
                a = j*(k+1)+i
                f = (a,a+1,a+k+2,a+k+1)
                faces.append(f if s<0 else f[::-1])
        part(c,pts,faces,True)
        rim = [pts[i] for i in list(range(k))+[i*(k+1)+k for i in range(k)]
               +[k*(k+1)+k-i for i in range(k)]+[(k-i)*(k+1) for i in range(k)]]
        seam.append(rim)
    loft(c,seam[::-1],cap=False)
    tube(thread,[(x,0,z) for x,_,z in seam[0]],.005,4,True)
    if embroidery:
        # Woven chevrons run across the front, following the puff.
        for v in (-.54,0,.54):
            for offset,col in ((0,thread),(.083,saffron)):
                path = [patch(i/11,v+offset+.093*cos(i*pi/3)) for i in range(-10,11)]
                tube(col,[(x,y-.002,z) for x,y,z in path],.006,4)


def label(text,p,w,col):
    """Convert the built-in Blender font directly to flat ink geometry."""
    data = bpy.data.curves.new('Type','FONT')
    data.body, data.align_x, data.align_y = text,'CENTER','CENTER'
    data.resolution_u = 3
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
        mesh = bpy.data.meshes.new(area+kind)
        mesh.from_pydata(vs,[],fs)
        mesh.polygons.foreach_set('use_smooth',smooths)
        mesh.update()
        if uvs:
            mesh.uv_layers.new(name='UVMap').data.foreach_set('uv',np.asarray(uvs,dtype='f'))
        mesh.materials.append(finishes[kind])
        obj = bpy.data.objects.new(mesh.name,mesh)
        bpy.context.scene.collection.objects.link(obj)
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
bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',export_vertex_color='ACTIVE',
                          export_all_vertex_colors=False,export_image_format='AUTO',
                          export_animations=False,export_yup=True)
if '--review' in args:
    run_path(str(source.with_name('cabin_east_review.py')),init_globals=globals())
