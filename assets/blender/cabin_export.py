"""GLB writer for cabin.py --export. No changes to the editable meshes.

Keep one indexed primitive per visibility group and material. Linear vertex
colours preserve wood shades across the merged objects. The source solids
are faceted by design. Bake the text but omit the render-only edge modifiers.
"""
from collections import defaultdict
import json
from struct import pack

import bpy
from math import cos, sin, sqrt
from mathutils import Matrix
from mathutils.bvhtree import BVHTree


def y_up(v):
    return (v.x, v.z, -v.y)


def surface(mat):
    if mat == pane:
        return "Glass"
    if mat == slate:
        return "Roof"
    if mat in (frame, saffron):
        return "Metal"
    if mat in (stone, cream):
        return "Stone"
    return mat.get("surface", "Wood")


def opaque_shell(groups):
    """Static neighbours only. An open door must not leave a baked shadow."""
    points, triangles = [], []
    for group, _ in groups:
        for obj in group.all_objects:
            if obj.type != "MESH" or obj.get("spray") or (obj.parent and obj.parent.get("leaf")):
                continue
            mesh = obj.data
            if surface(mesh.materials[0]) in ("Glass", "Glow"):
                continue
            start = len(points)
            points.extend(obj.matrix_world @ p.co for p in mesh.vertices)
            triangles.extend(tuple(start+i for i in t.vertices) for t in mesh.loop_triangles)
    return BVHTree.FromPolygons(points, triangles, all_triangles=True)


def contact_grid(obj, mesh, layer):
    """Bake short-range occlusion into the existing RGB stream on large timbers.

    Split the planar faces near the joints so a dark corner doesn't shade the
    whole span. Preserve the original topology on trim, shaped boards and doors.
    """
    if layer not in ("Lower", "Upper") or len(mesh.vertices) != 8 or len(mesh.polygons) != 6:
        return False
    mat = mesh.materials[0]
    kind = surface(mat)
    if kind not in ("Wood", "Stone") or max(p.area for p in mesh.polygons) < .32:
        return False
    if any(len(f.vertices) != 4 for f in mesh.polygons):
        return False
    points = [obj.matrix_world @ v.co for v in mesh.vertices]
    if any((points[a]+points[c]-points[b]-points[d]).length > .0001
           for a,b,c,d in (f.vertices for f in mesh.polygons)):
        return False
    verts, idx = vertices[layer,kind], indices[layer,kind]

    def stations(length):
        if length < .65:
            return (0, 1)
        inset = min(.28, .27/length)
        return (0, inset, 1-inset, 1)

    for face in mesh.polygons:
        a,b,_,d = (points[i] for i in face.vertices)
        u,v = b-a,d-a
        n = u.cross(v).normalized()
        axes = (u.normalized(),v.normalized())
        rays = [axes[0]*x+axes[1]*y+n*z for x,y,z in hemisphere]
        xs,ys = (stations(u.length),stations(v.length)) if face.area >= .2 else ((0,1),(0,1))
        for j,y in enumerate(ys):
            for i,x in enumerate(xs):
                p = a+u*x+v*y
                # Keep the probe just inside the face, clear of coplanar seams.
                origin = p+n*.006+axes[0]*((.5-x)*.021)+axes[1]*((.5-y)*.021)
                hits = (shell.ray_cast(origin,ray,.78)[3] for ray in rays)
                occlusion = sum((1-h/.78)**2 for h in hits if h is not None)/len(rays)
                color = tuple(round(255*c*(1-weight*occlusion)) for c,weight in
                              zip(mat.diffuse_color,(.90,.83,.65)))
                k = len(verts)
                verts.append((y_up(p),y_up(n),color))
                if i and j:
                    prev = k-len(xs)
                    idx.extend((prev-1,prev,k,prev-1,k,k-1))
    return True


def append_faces(obj, mesh, layer, *, local=False):
    if contact_grid(obj, mesh, layer):
        return
    mesh.calc_loop_triangles()
    world = Matrix.Identity(4) if local else obj.matrix_world
    assert world.determinant() > 0, obj.name
    normal_matrix = world.to_3x3().inverted().transposed()
    points = [y_up(world @ p.co) for p in mesh.vertices]
    tint = mesh.color_attributes.get("Larch")
    blade = mesh.attributes.get("Blade")
    cache = {}
    for face in mesh.loop_triangles:
        if face.area < 1e-10:
            continue
        mat = mesh.materials[face.material_index]
        kind = surface(mat)
        bucket = (layer, kind)
        rgb8 = tuple(round(255*c) for c in mat.diffuse_color[:3])
        n = y_up((normal_matrix @ face.normal).normalized())
        normal_key = None if face.use_smooth else tuple(round(v, 5) for v in n)
        for i in face.vertices:
            key = (i, normal_key, mat)
            if key not in cache:
                cache[key] = len(vertices[bucket])
                color = tuple(round(255*c) for c in tint.data[i].color[:3]) if tint else rgb8
                normal = y_up((normal_matrix @ mesh.vertices[i].normal).normalized()) if face.use_smooth else n
                vertices[bucket].append((points[i], normal, color))
                if blade is not None:
                    u,v = blade.data[i].vector
                    blade_uv[bucket].extend(pack("<2B2x",round(u*255),round(v*255)))
            indices[bucket].append(cache[key])


vertices, indices = defaultdict(list), defaultdict(list)
blade_uv = defaultdict(bytearray)
instances = defaultdict(list)
prototypes = {}
# Keep the closed world-space geometry for the material shaders. Each moving
# part carries the same travel and pivot as its editable Blender parent.
leaves = {}
for joint,pivot,turn in openings["moving"]:
    key = joint["leaf"]
    leaves[key] = dict(leaf=key, slide=joint["slide"], swing=joint["swing"],
                       pivot=[pivot[0],pivot[2],-pivot[1]])
deps = bpy.context.evaluated_depsgraph_get()
groups = [(base,"Base"), (walls,"Lower"), (glass,"Lower"), (lid,"Upper")]
shell = opaque_shell(groups)
# Deterministic cosine-weighted disk lifted onto a hemisphere.
hemisphere = []
for i in range(32):
    r = sqrt((i+.5)/32)
    hemisphere.append((r*cos(2.399963*i), r*sin(2.399963*i), sqrt(1-r*r)))
for group, layer in groups:
    for obj in sorted(group.all_objects, key=lambda o:o.name):
        if obj.type == "MESH":
            # Linked flower heads and shoots share a mesh. Only their transforms repeat.
            species = obj.get("spray")
            if species:
                if species not in prototypes:
                    prototypes[species] = obj.data
                    append_faces(obj, obj.data, species, local=True)
                assert prototypes[species] == obj.data
                p,q,s = obj.matrix_world.decompose()
                instances[species].append((y_up(p),(q.x,q.z,-q.y,q.w),(s.x,s.z,s.y)))
                continue
            owner = obj.parent.get("leaf") if obj.parent else None
            append_faces(obj, obj.data, owner or obj.get("part") or layer)
        elif obj.type == "FONT":
            evaluated = obj.evaluated_get(deps)
            try:
                append_faces(evaluated, evaluated.to_mesh(), layer)
            finally:
                evaluated.to_mesh_clear()

doc = dict(asset={"version":"2.0", "generator":"Dawn Bay / cabin.py"},
           scene=0, scenes=[{"nodes":[]}], meshes=[], nodes=[], materials=[],
           accessors=[], bufferViews=[])
blob = bytearray()
materials = {}


def material_id(kind):
    if kind not in materials:
        pbr = dict(baseColorFactor=[1,1,1,1], metallicFactor=.24 if kind == "Metal" else 0,
                   roughnessFactor={"Metal":.44,"Roof":.48,"Glass":.16}.get(kind,.68))
        m = dict(name=kind, pbrMetallicRoughness=pbr)
        if kind == "Glass":
            pbr["baseColorFactor"][3] = .105
            m["alphaMode"] = "BLEND"
        if kind == "Glow":
            m["emissiveFactor"] = [.78,.34,.064]
        if kind == "Leaves":
            m["doubleSided"] = True
        materials[kind] = len(doc["materials"])
        doc["materials"].append(m)
    return materials[kind]


def view(data, target, **extra):
    ident = len(doc["bufferViews"])
    doc["bufferViews"].append(dict(buffer=0, byteOffset=len(blob), byteLength=len(data),
                                   target=target, **extra))
    blob.extend(data)
    blob.extend(bytes(-len(blob) % 4))
    return ident


def accessor(buffer, count, type_name, component, offset=0, **extra):
    ident = len(doc["accessors"])
    doc["accessors"].append(dict(bufferView=buffer, byteOffset=offset, count=count,
                                 type=type_name, componentType=component, **extra))
    return ident


def instance_attributes(copies):
    result = {}
    for name, values in zip(("TRANSLATION","ROTATION","SCALE"),zip(*copies)):
        n = len(values[0])
        data = b"".join(pack(f"<{n}f",*v) for v in values)
        result[name] = accessor(view(data,34962),len(values),f"VEC{n}",5126)
    return result


extensions = []
if blade_uv:
    extensions.append("KHR_mesh_quantization")
if instances:
    extensions.append("EXT_mesh_gpu_instancing")
if extensions:
    doc["extensionsUsed"] = doc["extensionsRequired"] = extensions

for key, verts in sorted(vertices.items()):
    layer, kind = key
    name = "Cabin"+layer+kind
    count = len(verts)
    if key in blade_uv:
        # Foliage is diffuse. Store its smooth normals at signed byte
        # precision, retaining full positions and the existing material batch.
        assert len(blade_uv[key]) == count*4
        data = bytearray()
        for i,(p,n,col) in enumerate(verts):
            data.extend(pack("<3f3bx3Bx",*p,*(round(127*a) for a in n),*col))
            data.extend(blade_uv[key][4*i:4*i+4])
        v = view(data,34962,byteStride=24)
        normal = accessor(v,count,"VEC3",5120,12,normalized=True)
        color_offset = 16
    else:
        v = view(b"".join(pack("<6f3Bx", *p, *n, *col) for p,n,col in verts), 34962, byteStride=28)
        normal = accessor(v,count,"VEC3",5126,12)
        color_offset = 24
    axes = list(zip(*(p for p,n,col in verts)))
    attributes = dict(POSITION=accessor(v,count,"VEC3",5126,min=list(map(min,axes)),max=list(map(max,axes))),
                      NORMAL=normal,
                      COLOR_0=accessor(v,count,"VEC3",5121,color_offset,normalized=True))
    if key in blade_uv:
        attributes["TEXCOORD_0"] = accessor(v,count,"VEC2",5121,20,normalized=True)
    idx = indices[key]
    short = count < 65536
    data = pack(f"<{len(idx)}" + ("H" if short else "I"), *idx)
    primitive = dict(attributes=attributes, material=material_id(kind),
                     indices=accessor(view(data,34963),len(idx),"SCALAR",5123 if short else 5125))
    doc["scenes"][0]["nodes"].append(len(doc["nodes"]))
    node = dict(name=name, mesh=len(doc["meshes"]))
    if layer in leaves:
        node["extras"] = leaves[layer]
    if layer in instances:
        node["extensions"] = {"EXT_mesh_gpu_instancing":{"attributes":instance_attributes(instances[layer])}}
    doc["nodes"].append(node)
    doc["meshes"].append(dict(name=name, primitives=[primitive]))

doc["buffers"] = [dict(byteLength=len(blob))]
header = json.dumps(doc, separators=(",", ":")).encode()
header += b" " * (-len(header) % 4)
data = (pack("<4sIII4s", b"glTF", 2, 28+len(header)+len(blob), len(header), b"JSON")
        + header + pack("<I4s", len(blob), b"BIN\x00") + blob)
target = root / "public/models/bay-cabin.glb"
temp = target.with_suffix(".glb.tmp")
temp.write_bytes(data)
temp.replace(target)
print("GLB",len(data),"bytes",sum(map(len,indices.values()))//3,"triangles",
      [m["name"] for m in doc["meshes"]],flush=True)
