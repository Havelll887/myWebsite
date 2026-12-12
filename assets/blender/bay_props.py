"""Blender 4.2+ • run in a separate background process with --factory-startup.
Keep the built .blend editable. Bake bevels and merge by prop only for WebGL.
Local metres, Z up, front facing -Y. The front of exported props faces +Z.
"""
from pathlib import Path
from math import pi, sin
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "public/models"
OUTPUT.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0

def finish(name, value):
    m = bpy.data.materials.new(name)
    m.diffuse_color = [((v / 255 + .055) / 1.055) ** 2.4 for v in bytes.fromhex(value)] + [1]
    return m

navy = finish("Marine enamel", "17455a")
blue = finish("Sea glass", "34827e")
gold = finish("Brushed brass", "f1b961")
cream = finish("Ivory", "fff1bc")
wood = finish("Cedar", "ac6237")
dark = finish("Oiled walnut", "552f29")
shadow = finish("Recess", "1b2837")
red = finish("Vermilion seal", "d85439")
paper = finish("Chart paper", "f4cd8b")
props = {}

def prop(name, x):
    global origin, pieces
    origin = Vector((x, 0, 0))
    pieces = []
    props[name] = (origin, pieces)

def part(name, mat, bevel=0):
    obj = bpy.context.object
    obj.name = name
    obj.location += origin
    obj.data.materials.append(mat)
    if bevel:
        mod = obj.modifiers.new("Rounded edge", 'BEVEL')
        mod.width, mod.segments = bevel, 2
        mod.harden_normals = True
        obj.modifiers.new("Face normals", 'WEIGHTED_NORMAL')
    pieces.append(obj)
    return obj

def box(name, mat, xyz, dims, radius=.008, rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=xyz)
    obj = bpy.context.object
    for v in obj.data.vertices:
        v.co.x *= dims[0]
        v.co.y *= dims[1]
        v.co.z *= dims[2]
    obj.rotation_euler = rot
    return part(name, mat, radius)

def roundpart(name, mat, xyz, radius, length, rot=(pi/2,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=radius, depth=length, location=xyz, rotation=rot)
    return part(name, mat, min(.004, radius*.12))

def stroke(name, mat, y, a, b, width=.026):
    start, end = Vector((a[0], y, a[1])), Vector((b[0], y, b[1]))
    obj = box(name, mat, (start+end)*.5, (width, .013, (end-start).length+.009), .004)
    obj.rotation_euler = (end-start).to_track_quat('Z','Y').to_euler()

def monogram(y, size, height):
    paths = [((2,31),(18,4),(33,31)), ((11,31),(18,19),(25,31)), ((27,4),(38.5,23),(50,4)), ((38.5,23),(38.5,31))]
    def pt(p):
        return ((p[0]-26)*size, height+(17.5-p[1])*size)
    for path in paths:
        for a,b in zip(path,path[1:]):
            stroke("AY mark", cream, y, pt(a), pt(b), size*2.4)
    roundpart("Sun", gold, (24*size,y,height-11.5*size), 2.3*size,.016)

prop("Nameplate", -1.65)
box("Edge", dark, (0,0,0), (1.46,.103,.54),.047)
box("Beaded frame",gold,(0,-.05,0),(1.405,.045,.49),.021)
box("Enamel",navy,(0,-.069,0),(1.364,.035,.449),.016)
monogram(-.096,.012,0)
for s in (-1,1):
    for k in (-1,1):
        roundpart("Rivet",gold,(s*.619,-.094,k*.162),.018,.017)
    for j in range(3):
        box("Pinstripe",gold,(s*.482,-.091,(j-1)*.047),(.178-abs(1-j)*.08,.009,.009),.003)

prop("Postbox", 0)
box("Post",wood,(0,0,.524),(.131,.144,1.1),.016)
for z in (.1,.815):
    box("Collar",navy,(0,0,z),(.156,.165,.129),.012)
    box("Trim",gold,(0,0,z+.046),(.16,.173,.018),.006)
box("Mount",dark,(0,0,.939),(.602,.493,.079),.018)
box("Body",navy,(0,0,1.203),(.552,.457,.49),.049)
box("Door",blue,(0,-.231,1.198),(.466,.027,.394),.013)
box("Mail opening",shadow,(0,-.254,1.32),(.335,.033,.05))
box("Rain shield",gold,(0,-.269,1.36),(.376,.087,.027),.008, (.15,0,0))
box("Letter",cream,(0,-.257,1.142),(.229,.028,.139))
for s in (-1,1):
    stroke("Envelope fold",dark,-.277,(s*.11,1.204),(0,1.128),.009)
    box("Eave",navy,(s*.152,0,1.49),(.36,.555,.06),.014,(0,s*.36,0))
    box("Drip edge",gold,(s*.309,0,1.425),(.035,.57,.044))
roundpart("Seal",red,(0,-.285,1.128),.027,.018)
box("Ridge",gold,(0,0,1.556),(.067,.567,.055),.019)
for s in (-1,1):
    roundpart("Bolt",gold,(s*.197,-.25,1.04),.016,.018)
    box("Roof end",navy,(0,.15*s,1.453),(.42,.07,.095),.016)

prop("Archive", 1.61)
box("Pier shelf",wood,(0,0,.006),(1.18,.745,.105),.026)
for s in (-1,1):
    box("Leg", dark,(s*.421,.141,-.448),(.11,.131,.88),.014)
    box("Support",wood,(s*.421,-.069,-.191),(.087,.102,.543),.012,(.86,0,0))
box("Chart case",navy,(0,0,.261),(1.036,.61,.427),.042)
box("Lining",dark,(0,0,.481),(.999,.58,.044),.018)
for z in (.111,.442):
    box("Lip",gold,(0,0,z),(1.048,.622,.032))
for s in (-1,1):
    box("Leather strap",wood,(s*.347,0,.275),(.089,.644,.426),.013)
    box("Clasp",gold,(s*.347,-.329,.337),(.115,.032,.127))
    roundpart("Lock",shadow,(s*.347,-.35,.344),.021,.022)
    roundpart("Hinge",gold,(s*.311,.28,.487),.033,.27,(0,pi/2,0))
box("Lid",navy,(0,.345,.75),(1.05,.119,.59),.037,(-.23,0,0))
box("Frame",gold,(0,.281,.75),(.93,.022,.491),.01,(-.23,0,0))
box("Map",paper,(0,.267,.752),(.88,.019,.448),.008,(-.23,0,0))
for j in range(14):
    u=j/13
    roundpart("Survey track",red,(-.353+.7*u,.225+.046*u,.612+.284*u+.05*sin(8*u)),.013 if j%4 else .021,.027)
for j in range(5):
    box("Survey folio", [blue,paper,red,cream,navy][j],(-.207,-.002,.522+j*.046),(.424,.432,.043),.008,(0,0,.06*j))
for j in range(3):
    loc=(.22+j*.066,-.03,.556+(.087 if j==1 else 0))
    roundpart("Rolled plan",cream,loc,.054,.481)
    for y in (-.143,.079):
        roundpart("Ribbon",red,(loc[0],y,loc[2]),.058,.044)
monogram(-.321,.007,.274)

bpy.ops.object.select_all(action='DESELECT')
bpy.ops.wm.save_as_mainfile(filepath=str(Path(__file__).with_suffix('.blend')),compress=True)
# Export each object with vertex colours and a single material, keeping authored units.
flat=bpy.data.materials.new("Dawn Bay")
for name, (center, parts) in props.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active=parts[0]
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.join()
    obj=bpy.context.object
    obj.name=name
    mesh=obj.data
    rgb=mesh.color_attributes.new(name="Color",type='BYTE_COLOR',domain='CORNER')
    for polygon in mesh.polygons:
        col=mesh.materials[polygon.material_index].diffuse_color
        for idx in polygon.loop_indices:
            rgb.data[idx].color=col
    mesh.materials.clear()
    mesh.materials.append(flat)
    bpy.context.scene.cursor.location=center
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    obj.location=(0,0,0)
bpy.ops.export_scene.gltf(filepath=str(OUTPUT / "bay-props.glb"),export_format='GLB',
                          export_vertex_color='ACTIVE',export_materials='EXPORT',export_texcoords=False)
