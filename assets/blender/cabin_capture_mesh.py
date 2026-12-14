"""Small indexed batches for the capture stations. Local front is -Y, up is Z."""
from collections import defaultdict
from contextlib import contextmanager
from functools import lru_cache
from math import cos, pi, sin, sqrt, tau

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector
from mathutils.bvhtree import BVHTree


@lru_cache(None)
def block(size, radius, steps):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=list(bm.verts))
    if radius:
        bmesh.ops.bevel(bm, geom=list(bm.verts) + list(bm.edges),
                        offset=min(radius, .49 * min(size)), segments=steps, profile=.5, affect="EDGES")
    bm.verts.index_update()
    points = [v.co.copy() for v in bm.verts]
    faces = [[v.index for v in f.verts] for f in bm.faces]
    bm.free()
    return points, faces


def linear(hex_code):
    return tuple(((x / 255 + .055) / 1.055) ** 2.4 for x in bytes.fromhex(hex_code)) + (1,)


@lru_cache(None)
def material(kind, folder):
    mat = bpy.data.materials.new("Capture" + kind)
    mat.use_nodes = True
    mat.use_backface_culling = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = {"Metal": .32, "Wood": .45}.get(kind, .57)
    if kind == "Metal":
        shader.inputs["Metallic"].default_value = .55
    if kind in ("Display", "Wood"):
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(str(folder / ("atlas.png" if kind == "Display" else "ash.jpg")))
        if kind == "Display":
            # Emissive atlas, including the handset. Three can replace each screen separately.
            emission = nodes.new("ShaderNodeEmission")
            links.new(tex.outputs[0], emission.inputs[0])
            links.new(emission.outputs[0], nodes.get("Material Output").inputs[0])
            return mat
    vertex = nodes.new("ShaderNodeVertexColor")
    vertex.layer_name = "Pigment"
    base = vertex.outputs[0]
    if kind == "Wood":
        mult = nodes.new("ShaderNodeMixRGB")
        mult.blend_type = 'MULTIPLY'
        mult.inputs[0].default_value = 1
        links.new(tex.outputs[0], mult.inputs[1])
        links.new(base, mult.inputs[2])
        base = mult.outputs[0]
    links.new(base, shader.inputs["Base Color"])
    if kind in ("Amber", "Mint"):
        shader.inputs["Emission Color"].default_value = linear("FFB355" if kind == "Amber" else "40FFCF")
        shader.inputs["Emission Strength"].default_value = 2.0 if kind == "Amber" else .85
    return mat


def empty(name, parent=None, pos=(0, 0, 0), **extras):
    obj = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    obj.location = pos
    for key, value in extras.items():
        obj[key] = value
    return obj


class Shapes:
    def __init__(self):
        self.mat = Matrix.Identity(4)
        self.batches = defaultdict(lambda: ([], [], [], []))
        self.part = "Case"

    @contextmanager
    def at(self, loc=(0, 0, 0), rot=(0, 0, 0), scale=1):
        matrix = self.mat
        rotation = Euler(rot).to_matrix() if isinstance(rot, tuple) else rot
        self.mat = matrix @ Matrix.Translation(loc) @ rotation.to_4x4()
        if scale != 1:
            self.mat @= Matrix.Scale(scale, 4)
        yield
        self.mat = matrix

    def add(self, color, vertices, polys, uv=None):
        kind, _, tint = color.rpartition(":")
        # Coalesce fixed geometry across the station. Keep swappable screens independent.
        key = self.part if kind == "Display" else "Bench"
        pts, faces, colors, coords = self.batches[key, kind or "Paint"]
        start = len(pts)
        pts.extend(self.mat @ Vector(v) for v in vertices)
        colors.extend([linear(tint)] * len(vertices))
        for f in polys:
            faces.append([start + i for i in f])
            if uv:
                coords.extend(uv[i] for i in f)
            elif kind == "Wood":
                a, b, c = (Vector(vertices[i]) for i in f[:3])
                n = (b-a).cross(c-a)
                # Long grain on horizontal planks and vertical on narrow side rails.
                up = abs(n.z) > max(abs(n.x), abs(n.y))
                k = 0 if up or abs(n.x) < abs(n.y) else 1
                for i in f:
                    v = Vector(vertices[i])
                    coords.append((v[k] * .85 + .5, (v.y if up else v.z) * 1.55 + .5))

    def box(self, color, loc, size, bevel=0, steps=1, rot=(0, 0, 0)):
        with self.at(loc, rot):
            self.add(color, *block(size, bevel, steps))

    def lathe(self, color, loc, profile, n=24, rot=(0, 0, 0)):
        pts = [(r*cos(i*tau/n), r*sin(i*tau/n), h) for r, h in profile for i in range(n)]
        faces = [list(reversed(range(n))), list(range(len(pts)-n, len(pts)))]
        for row in range(len(profile)-1):
            for i in range(n):
                a, b = row*n+i, row*n+(i+1)%n
                faces.append((a,b,b+n,a+n))
        with self.at(loc, rot):
            self.add(color, pts, faces)

    def cyl(self, color, loc, r, h, n=16, rot=(0, 0, 0), bevel=0):
        z = h / 2
        profile = [(r, -z), (r, z)]
        if bevel:
            b = min(bevel, .49*h, .8*r)
            profile = [(r-b,-z), (r,b-z), (r,z-b), (r-b,z)]
        self.lathe(color, loc, profile, n, rot)

    def rod(self, color, a, b, r, n=8):
        d = Vector(b)-Vector(a)
        self.cyl(color, Vector(a)+d*.5, r, d.length, n, d.to_track_quat('Z', 'Y').to_matrix())

    def wire(self, color, path, r, n=7):
        pts, faces = [], []
        points = list(map(Vector, path))
        for j, p in enumerate(points):
            d = (points[min(j+1,len(points)-1)]-points[max(j-1,0)]).normalized()
            x = d.orthogonal().normalized() if not j else (x-d*d.dot(x)).normalized()
            y = d.cross(x)
            for i in range(n):
                a = tau*i/n
                pts.append(p+r*(cos(a)*x+sin(a)*y))
                if j:
                    u, v = (j-1)*n+i, (j-1)*n+(i+1)%n
                    faces.append((u,v,v+n,u+n))
        self.add(color, pts, faces)

    def display(self, name, loc, w, h, rect):
        x, y, r, b = rect
        self.part = name
        with self.at(loc):
            self.add("Display:ffffff", [(i*w/2,0,j*h/2) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]],
                     [(0,1,2,3)], [(i/2560,1-j/1024) for i,j in [(x,b),(r,b),(r,y),(x,y)]])

    def finish(self, root, folder=None):
        # Short contact rays only. Keep the preview sun, lamp light and floor out of the asset.
        meshes, materials = [], {}
        for (part, kind), (pts, faces, colors, uv) in self.batches.items():
            name = root.name + part + (kind if kind != "Paint" else "")
            mesh = bpy.data.meshes.new(name)
            mesh.from_pydata(pts, [], faces)
            if kind != "Display":
                for poly in mesh.polygons:
                    poly.use_smooth = True
                mesh.set_sharp_from_angle(angle=.72)
            if uv:
                layer = mesh.uv_layers.new()
                for loop, pair in zip(layer.data, uv):
                    loop.uv = pair
            if kind not in materials:
                materials[kind] = material(kind, folder)
            mesh.materials.append(materials[kind])
            obj = bpy.data.objects.new(name, mesh)
            obj.parent = root
            if "bayHit" in root:
                obj["bayHit"] = root["bayHit"]
            bpy.context.scene.collection.objects.link(obj)
            meshes.append((kind, mesh, colors))
        if folder:
            v, f = [], []
            for kind, mesh, _ in meshes:
                start = len(v)
                v.extend(p.co.copy() for p in mesh.vertices)
                f.extend(tuple(start+i for i in p.vertices) for p in mesh.polygons)
            tree = BVHTree.FromPolygons(v, f)
        for kind, mesh, colors in meshes:
            if kind == "Display":
                continue
            attr = mesh.color_attributes.new(name='Pigment', type='BYTE_COLOR', domain='POINT')
            for p, c, col in zip(mesh.vertices, colors, attr.data):
                if folder and kind not in ("Mint", "Amber"):
                    n = p.normal
                    tangent = n.orthogonal().normalized()
                    bitangent = n.cross(tangent)
                    blocked = 0
                    for j in range(8):
                        a, z = j * 2.4, sqrt((j+.5)/8)
                        d = z*n + sqrt(1-z*z)*(tangent*cos(a)+bitangent*sin(a))
                        t = tree.ray_cast(p.co+n*.0003, d, .13)[3]
                        if t is not None:
                            blocked += (1-t/.13)
                    c = tuple(i*(1-.074*blocked) for i in c[:3]) + (1,)
                col.color = c
