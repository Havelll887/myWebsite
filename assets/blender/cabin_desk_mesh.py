"""Batch construction and short-range vertex AO for the standalone desk GLB."""
from contextlib import contextmanager
from functools import lru_cache
from math import pi, cos, sin, sqrt
from random import Random

import bpy
import bmesh
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree


@lru_cache(None)
def linear(code):
    return tuple(((v/255 + .055)/1.055)**2.4 for v in bytes.fromhex(code))


def pose(origin, angle=0, axis='Z'):
    return Matrix.Translation(origin) @ Matrix.Rotation(angle, 4, axis)


class Batch:
    def __init__(self):
        self.positions, self.faces, self.smooth = [], [], []
        self.colors, self.uv = [], []
        self.extras = {}


groups = {}
transform = Matrix.Identity(4)
wood_offsets = Random(217)


@contextmanager
def at(origin, angle=0, axis='Z'):
    global transform
    prev = transform
    transform = prev @ pose(origin, angle, axis)
    try:
        yield
    finally:
        transform = prev


def submit(code, points, faces, smooth=False, uv=None):
    key, _, tint = code.partition(':')
    if not tint:
        key, tint = 'paint', code
    batch = groups.setdefault(key, Batch())
    start = len(batch.positions)
    batch.positions.extend(transform @ Vector(p) for p in points)
    batch.colors.extend([linear(tint)] * len(points))
    for i, f in enumerate(faces):
        batch.faces.append(tuple(start+j for j in f))
        batch.smooth.append(smooth if isinstance(smooth, bool) else smooth[i])
    if key == 'enamel':
        # Reuse the same worn border on upright drawers and the horizontal mat.
        plane = 1 if max(p[1] for p in points) > .1 else 2
        width, height = (2*max(p[a] for p in points) for a in (0, plane))
        flip = 1 if start % 5 < 2 else -1
        for f in faces:
            for i in f:
                p = points[i]
                batch.uv.append((.5+flip*.996*p[0]/width, .5+.996*p[plane]/height))
    elif key in ('wood', 'seat'):
        # Run grain down each timber. Project upholstered parts in their own local space.
        shift = wood_offsets.random(), wood_offsets.random()
        for face in faces:
            axes = sorted(range(3), key=lambda k: max(points[i][k] for i in face) - min(points[i][k] for i in face))
            for i in face:
                x, y, z = points[i]
                if key == 'seat':
                    uv = ((x+.24*y)*2.5, (z+.5*y)*2.5)
                else:
                    uv = (points[i][axes[2]]*.51+shift[0], points[i][axes[1]]*.85+shift[1])
                batch.uv.append(uv)
    elif uv:
        batch.uv.extend(uv)


@lru_cache(None)
def beveled(outline, height, bevel, steps):
    n = len(outline)
    pts = [(x, y, z) for z in (-height/2, height/2) for x, y in outline]
    faces = [tuple(reversed(range(n))), tuple(range(n, 2*n))]
    faces.extend((i, (i+1)%n, n+(i+1)%n, n+i) for i in range(n))
    if not bevel:
        return pts, faces, False
    bm = bmesh.new()
    verts = [bm.verts.new(p) for p in pts]
    for f in faces:
        bm.faces.new([verts[i] for i in f])
    bm.normal_update()
    result = bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=steps, clamp_overlap=True,
                             affect='EDGES', profile=.5)
    bm.verts.index_update()
    rounded = set(result["faces"])
    coords = [v.co[:] for v in bm.verts]
    polys = [tuple(v.index for v in f.verts) for f in bm.faces]
    smooth = [steps > 1 and f in rounded for f in bm.faces]
    bm.free()
    return coords, polys, smooth


def slab(c, outline, z, h, r=0, steps=1):
    with at((0, 0, z)):
        submit(c, *beveled(tuple(outline), h, r, steps))


def box(c, pos, size, r=0, steps=1):
    a, b, h = size[0]/2, size[1]/2, size[2]
    with at(pos):
        submit(c, *beveled(((-a, -b), (a, -b), (a, b), (-a, b)), h, r, steps))


def turn(c, pos, profile, n=16, caps=True, aspect=1):
    # A list of (radius, height) pairs, bottom first, in the local Z axis.
    pts = [(pos[0]+r*cos(i*2*pi/n), pos[1]+r*sin(i*2*pi/n)*aspect, pos[2]+z)
           for r, z in profile for i in range(n)]
    faces = [(k+i, k+(i+1)%n, k+(i+1)%n+n, k+i+n)
             for k in range(0, len(pts)-n, n) for i in range(n)]
    smooth = [True]*len(faces)
    if caps:
        faces.extend([tuple(reversed(range(n))), tuple(range(len(pts)-n, len(pts)))])
        smooth.extend([False, False])
    submit(c, pts, faces, smooth)


def rod(c, a, b, radius, n=10, end=None):
    delta = Vector(b)-Vector(a)
    with at(a):
        pts = [(r*cos(i*2*pi/n), r*sin(i*2*pi/n), z)
               for z, r in [(0, radius), (delta.length, end or radius)] for i in range(n)]
        q = delta.to_track_quat('Z', 'Y')
        faces = [(i, (i+1)%n, n+(i+1)%n, n+i) for i in range(n)]
        faces.extend([tuple(reversed(range(n))), tuple(range(n, 2*n))])
        submit(c, [q @ Vector(p) for p in pts], faces, [True]*n+[False]*2)


def sweep(c, points, r, closed=False, n=6):
    # Continuous welting, curved arms and cables. Carry the tangent frame along the path.
    path = list(map(Vector, points))
    pts, faces = [], []
    count = len(path)
    for i, p in enumerate(path):
        a = path[i-1] if closed or i else p
        b = path[(i+1)%count] if closed or i+1 < count else p
        t = (b-a).normalized()
        if not i:
            u = t.orthogonal().normalized()
        u = (u-t*t.dot(u)).normalized()
        v = t.cross(u)
        pts.extend(p + r*(cos(j*2*pi/n)*u+sin(j*2*pi/n)*v) for j in range(n))
        if closed or i+1 < count:
            k, m = i*n, ((i+1)%count)*n
            faces.extend((k+j, k+(j+1)%n, m+(j+1)%n, m+j) for j in range(n))
    submit(c, pts, faces, True)


def panel(key, w, h, info):
    submit(key+':ffffff', [(-w/2, 0, -h/2), (w/2, 0, -h/2), (w/2, 0, h/2), (-w/2, 0, h/2)],
           [(0, 1, 2, 3)], uv=[(0,0), (1,0), (1,1), (0,1)])
    groups[key].extras = dict(info, width=w, height=h)


def material(name, key, maps):
    image = maps.get(key)
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = True
    nodes, link = mat.node_tree.nodes, mat.node_tree.links.new
    bs = nodes.get('Principled BSDF')
    bs.inputs['Roughness'].default_value = {'wood': .45, 'metal': .395, 'seat': .39, 'enamel': .47}.get(key, .57)
    if key == 'metal':
        bs.inputs['Metallic'].default_value = .7
    if key == 'indicator':
        bs.inputs['Base Color'].default_value = (.025, .16, .17, 1)
        bs.inputs['Emission Color'].default_value = (.085, .72, .71, 1)
        bs.inputs['Emission Strength'].default_value = 1.25
        return mat
    if key == 'glow':
        bs.inputs['Base Color'].default_value = (1, .64, .22, 1)
        bs.inputs['Emission Color'].default_value = (1, .57, .19, 1)
        bs.inputs['Emission Strength'].default_value = 3.2
        return mat
    if key+'Normal' in maps:
        tex = nodes.new('ShaderNodeTexImage')
        tex.image = maps[key+'Normal']
        normal = nodes.new('ShaderNodeNormalMap')
        link(tex.outputs[0], normal.inputs['Color'])
        link(normal.outputs[0], bs.inputs['Normal'])
    if key+'ORM' in maps:
        tex = nodes.new('ShaderNodeTexImage')
        tex.image = maps[key+'ORM']
        split = nodes.new('ShaderNodeSeparateColor')
        link(tex.outputs[0], split.inputs[0])
        link(split.outputs[1], bs.inputs['Roughness'])
    if image:
        tex = nodes.new('ShaderNodeTexImage')
        tex.image = image
        if key in ('main', 'side'):
            bs.inputs['Base Color'].default_value = (.003, .006, .012, 1)
            link(tex.outputs[0], bs.inputs['Emission Color'])
            bs.inputs['Emission Strength'].default_value = 1.25 if key == 'main' else .86
            bs.inputs['Roughness'].default_value = .39
            return mat
        if key not in ('wood', 'seat', 'enamel'):
            link(tex.outputs[0], bs.inputs['Base Color'])
            return mat
    vc = nodes.new('ShaderNodeVertexColor')
    vc.layer_name = "Color"
    color = vc.outputs[0]
    if image:
        mix = nodes.new("ShaderNodeMixRGB")
        mix.blend_type = 'MULTIPLY'
        mix.inputs[0].default_value = 1
        link(color, mix.inputs[1])
        link(tex.outputs[0], mix.inputs[2])
        color = mix.outputs[0]
    link(color, bs.inputs['Base Color'])
    return mat


def bake(mesh, colors, tree):
    # Same deterministic hemisphere sampling as studio.py, shortened for desk details.
    samples = []
    for i in range(16):
        z = (i+.5)/16
        r = sqrt(1-z*z)
        samples.append(Vector((r*cos(i*2.4), r*sin(i*2.4), z)))
    layer = mesh.color_attributes.new(name="Color", type='BYTE_COLOR', domain='POINT')
    for i, v in enumerate(mesh.vertices):
        n = v.normal
        q = n.to_track_quat('Z', 'Y')
        p = v.co+.001*n
        shade = 0
        for sample in samples:
            d = tree.ray_cast(p, q @ sample, .21)[3]
            if d is not None:
                shade += 1-d/.21
        layer.data[i].color = tuple(c*(1-.59*shade/len(samples)) for c in colors[i]) + (1,)


def assemble(names, maps):
    objects = {}
    pts, faces = [], []
    for key, g in groups.items():
        if key in ('paint', 'metal', 'wood', 'seat', 'enamel'):
            offset = len(pts)
            faces.extend(tuple(j+offset for j in f) for f in g.faces)
            pts.extend(g.positions)
    tree = BVHTree.FromPolygons(pts, faces)
    for key, g in groups.items():
        name = names[key]
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(g.positions, [], g.faces)
        mesh.update()
        assert not mesh.validate(), name
        for poly, smooth in zip(mesh.polygons, g.smooth):
            poly.use_smooth = smooth
        if g.uv:
            assert len(g.uv) == len(mesh.loops)
            uv = mesh.uv_layers.new()
            for loop, coord in zip(uv.data, g.uv):
                loop.uv = coord
        if key in ('paint', 'metal', 'wood', 'seat', 'enamel'):
            bake(mesh, g.colors, tree)
        mesh.materials.append(material(name, key, maps))
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        for k, value in g.extras.items():
            obj[k] = value
        objects[key] = obj
        # Give each replaceable panel a true local pivot, local +Z in Three faces the user.
        if key in ('main', 'side', 'photo', 'album'):
            p, q, _, s = g.positions
            right, up = (q-p).normalized(), (s-p).normalized()
            frame = Matrix((right, up.cross(right), up)).transposed().to_4x4()
            frame.translation = sum(g.positions, Vector())/4
            mesh.transform(frame.inverted())
            obj.matrix_world = frame
        elif key == 'seat':
            obj.location = Vector(g.extras['pivot'])
            mesh.transform(Matrix.Translation(-obj.location))
            del obj['pivot']
    bpy.context.view_layer.update()
    return objects, tree
