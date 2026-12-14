"""GLB writer for cabin.py --export. No changes to the editable meshes.

Keep one indexed primitive per visibility group and material. Linear vertex
colours preserve wood shades across the merged objects. The source solids
are faceted by design. Bake the text but omit the render-only edge modifiers.
"""
from collections import defaultdict
import json
from struct import pack

import bpy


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


def append_faces(obj, mesh, layer):
    mesh.calc_loop_triangles()
    world = obj.matrix_world
    assert world.determinant() > 0, obj.name
    normal_matrix = world.to_3x3().inverted().transposed()
    points = [y_up(world @ p.co) for p in mesh.vertices]
    tint = mesh.color_attributes.get("Larch")
    cache = {}
    for face in mesh.loop_triangles:
        if face.area < 1e-10:
            continue
        mat = mesh.materials[face.material_index]
        kind = surface(mat)
        bucket = (layer, kind)
        rgb8 = tuple(round(255*c) for c in mat.diffuse_color[:3])
        n = y_up((normal_matrix @ face.normal).normalized())
        normal_key = tuple(round(v, 5) for v in n)
        for i in face.vertices:
            key = (i, normal_key, mat)
            if key not in cache:
                cache[key] = len(vertices[bucket])
                color = tuple(round(255*c) for c in tint.data[i].color[:3]) if tint else rgb8
                vertices[bucket].append((points[i], n, color))
            indices[bucket].append(cache[key])


vertices, indices = defaultdict(list), defaultdict(list)
# Keep the closed world-space geometry for the material shaders. Each moving
# part carries the same travel and pivot as its editable Blender parent.
leaves = {}
for joint,pivot,turn in openings["moving"]:
    key = joint["leaf"]
    leaves[key] = dict(leaf=key, slide=joint["slide"], swing=joint["swing"],
                       pivot=[pivot[0],pivot[2],-pivot[1]])
deps = bpy.context.evaluated_depsgraph_get()
for group, layer in [(base,"Base"), (walls,"Lower"), (glass,"Lower"), (lid,"Upper")]:
    for obj in sorted(group.all_objects, key=lambda o:o.name):
        if obj.type == "MESH":
            owner = obj.parent.get("leaf") if obj.parent else None
            append_faces(obj, obj.data, owner or layer)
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


for key, verts in sorted(vertices.items()):
    layer, kind = key
    name = "Cabin"+layer+kind
    count = len(verts)
    v = view(b"".join(pack("<6f3Bx", *p, *n, *col) for p,n,col in verts), 34962, byteStride=28)
    axes = list(zip(*(p for p,n,col in verts)))
    attributes = dict(POSITION=accessor(v,count,"VEC3",5126,min=list(map(min,axes)),max=list(map(max,axes))),
                      NORMAL=accessor(v,count,"VEC3",5126,12),
                      COLOR_0=accessor(v,count,"VEC3",5121,24,normalized=True))
    idx = indices[key]
    short = count < 65536
    data = pack(f"<{len(idx)}" + ("H" if short else "I"), *idx)
    primitive = dict(attributes=attributes, material=material_id(kind),
                     indices=accessor(view(data,34963),len(idx),"SCALAR",5123 if short else 5125))
    doc["scenes"][0]["nodes"].append(len(doc["nodes"]))
    node = dict(name=name, mesh=len(doc["meshes"]))
    if layer in leaves:
        node["extras"] = leaves[layer]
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
