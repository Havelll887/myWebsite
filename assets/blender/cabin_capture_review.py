"""Background-only Cycles stages, excluded from the capture GLB."""
from math import cos, sin, pi
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

from cabin_capture_mesh import linear

ROOT = Path(__file__).resolve().parents[2]
REVIEW = ROOT / "docs/dawn-bay/reviews/cabin-capture"


def studio():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 5
    scene.cycles.seed = 8
    scene.world = bpy.data.worlds.new("Bay")
    scene.world.use_nodes = True
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    try:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.compute_device_type = "OPTIX"
        prefs.refresh_devices()
        if any(d.type == "OPTIX" for d in prefs.devices):
            for d in prefs.devices:
                d.use = d.type == "OPTIX"
            scene.cycles.device = 'GPU'
            scene.cycles.denoiser = 'OPTIX'
    except (KeyError, TypeError):
        pass
    return scene


def aim(obj, loc, target):
    obj.location = loc
    obj.rotation_euler = (Vector(target)-Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(obj)
    return obj


def camera(loc, target, lens):
    cam = bpy.data.objects.new("Review", bpy.data.cameras.new("Review"))
    bpy.context.scene.camera = aim(cam, loc, target)
    cam.data.lens = lens
    return cam


def light(kind, loc, target, power, tint, radius):
    bulb = bpy.data.lights.new(kind, kind)
    bulb.color = linear(tint)[:3]
    bulb.energy = power
    if kind == "AREA":
        bulb.shape = 'DISK'
        bulb.size = radius
    elif kind == "SUN":
        bulb.angle = radius
    else:
        bulb.shadow_soft_size = radius
    return aim(bpy.data.objects.new(kind, bulb), loc, target)


def terrace_chair():
    """Use the same rocker and upholstery as the web terrace, in chair-local axes."""
    bpy.ops.import_scene.gltf(filepath=str(ROOT / "public/models/cabin-decor.glb"))
    chair = bpy.data.objects["TerraceChairA"]
    meshes = [obj for obj in chair.children_recursive if obj.type == "MESH"]
    if not meshes:
        raise ValueError("TerraceChairA has no mesh children")
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH" and obj not in meshes:
            obj.hide_render = True
    chair.parent = None
    chair.matrix_world = Matrix.Identity(4)
    bpy.context.view_layer.update()
    return meshes


def chair_views(folder, motion=False):
    scene = studio()
    scene.cycles.samples = 8
    scene.render.film_transparent = True
    scene.render.resolution_x = scene.render.resolution_y = 640
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.43,.56,.7,1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = .6
    meshes = terrace_chair()
    light("AREA", (-2,-2,3.8), (0,0,.5), 235,"FFE9BC",2)
    light("AREA", (1.1,1.5,2), (0,0,.6), 210,"FFB550",1.5)
    cam = camera((0,-3,1.8),(0,0,.6),48)
    cam.data.type = "ORTHO"
    # The held-out view and orbit are illustrations, never presented as reconstructed data.
    angles = [(.58,1.76),(-.42,1.65),(2.14,2.07),(.88,3.56)]
    angles.extend((.58 - .14*i, 1.76 + .27*sin(i*pi/12)) for i in range(1,13))
    # Frame the entire rocker, including the footrest. Use one scale throughout
    # the sweep so the subject cannot grow or shrink between views.
    target = Vector((0,-.06,.535))
    views = [Vector((3*sin(a),-3*cos(a),z)) for a,z in angles]
    corners = [obj.matrix_world @ Vector(corner) - target for obj in meshes for corner in obj.bound_box]
    rotations = [(target-eye).to_track_quat("-Z","Y") for eye in views]
    radius = max(max(abs(v.x), abs(v.y)) for q in rotations
                 for v in (q.inverted() @ c for c in corners))
    cam.data.ortho_scale = 2.06 * radius
    for i, (eye, rotation) in enumerate(zip(views if motion else views[:4], rotations)):
        cam.location = eye
        cam.rotation_euler = rotation.to_euler()
        scene.render.filepath = str(folder / f"angle{i}.png")
        bpy.ops.render.render(write_still=True)


def preview(model):
    scene = studio()
    bpy.ops.import_scene.gltf(filepath=str(model))
    bpy.ops.import_scene.gltf(filepath=str(ROOT / "public/models/bay-cabin.glb"))
    for obj in scene.objects:
        if obj.name.startswith("Cabin") and "Glass" in obj.name:
            obj.hide_render = True

    # Same panorama as the cabin. A distant water plane stands in for the web ocean.
    nodes, links = scene.world.node_tree.nodes, scene.world.node_tree.links
    sky = nodes.new("ShaderNodeTexEnvironment")
    sky.image = bpy.data.images.load(str(ROOT/"public/environments/bay-sky.webp"))
    # Low amber light along the horizon and a small solar disc reflected by the bay.
    warmth = nodes.new("ShaderNodeMixRGB")
    warmth.blend_type = 'MULTIPLY'
    warmth.inputs[0].default_value = .68
    warmth.inputs[2].default_value = (1.9,1.01,.59,1)
    links.new(sky.outputs[0], warmth.inputs[1])
    links.new(warmth.outputs[0], nodes["Background"].inputs[0])
    nodes["Background"].inputs[1].default_value = .94
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=1.25,
        location=(-2.32+65*sin(.476),.78-65*cos(.476),2.21+65*.041))
    disc = bpy.context.object
    disc.visible_shadow = False
    disc.visible_diffuse = False
    mat = bpy.data.materials.new("Review sunset")
    mat.use_nodes = True
    disc.data.materials.append(mat)
    emit = mat.node_tree.nodes.new("ShaderNodeEmission")
    emit.inputs[0].default_value = (1,.536,.176,1)
    # The sky disc is bright in the lens but its reflection must retain wave detail.
    path = mat.node_tree.nodes.new("ShaderNodeLightPath")
    strength = mat.node_tree.nodes.new("ShaderNodeMath")
    strength.operation = "MULTIPLY_ADD"
    strength.inputs[1].default_value = 16
    strength.inputs[2].default_value = 2.1
    mat.node_tree.links.new(path.outputs["Is Camera Ray"],strength.inputs[0])
    mat.node_tree.links.new(strength.outputs[0],emit.inputs[1])
    mat.node_tree.links.new(emit.outputs[0],mat.node_tree.nodes['Material Output'].inputs[0])
    bpy.ops.mesh.primitive_plane_add(size=460,location=(0,0,-2.75))
    water = bpy.data.materials.new("Review water")
    water.use_nodes = True
    bpy.context.object.data.materials.append(water)
    nodes, links = water.node_tree.nodes,water.node_tree.links
    shader = nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = linear("146079")
    shader.inputs["Metallic"].default_value = .69
    shader.inputs["Roughness"].default_value = .13
    ripple, bump = nodes.new("ShaderNodeTexNoise"),nodes.new("ShaderNodeBump")
    ripple.inputs["Scale"].default_value = 1.65
    links.new(nodes.new("ShaderNodeTexCoord").outputs["Object"],ripple.inputs[0])
    links.new(ripple.outputs[0],bump.inputs["Height"])
    bump.inputs["Strength"].default_value = .23
    links.new(bump.outputs[0],shader.inputs["Normal"])

    # Let the exported ash grain pick up the floorboards, like the site's timber shader.
    wood = bpy.data.materials["Wood"]
    nodes, links = wood.node_tree.nodes, wood.node_tree.links
    socket = nodes["Principled BSDF"].inputs["Base Color"]
    multiply = nodes.new("ShaderNodeMixRGB")
    multiply.blend_type = 'MULTIPLY'
    multiply.inputs[0].default_value = .9
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = next(n.image for n in bpy.data.materials['CaptureWood'].node_tree.nodes if n.type=='TEX_IMAGE')
    scale = nodes.new("ShaderNodeVectorMath")
    scale.operation = 'MULTIPLY'
    scale.inputs[1].default_value = (.43,1.44,.75)
    links.new(nodes.new("ShaderNodeTexCoord").outputs["Object"],scale.inputs[0])
    links.new(scale.outputs[0],tex.inputs[0])
    links.new(socket.links[0].from_socket,multiply.inputs[1])
    links.new(tex.outputs[0],multiply.inputs[2])
    links.new(multiply.outputs[0],socket)
    wood.node_tree.nodes["Principled BSDF"].inputs['Roughness'].default_value=.43

    focal = (-1.34,-2.61,1.32)
    cam = camera((-2.32,.78,2.21),focal,27.1)
    cam.data.dof.use_dof = True
    cam.data.dof.focus_distance = 3.55
    cam.data.dof.aperture_fstop = 1.1
    sun = light("SUN",(4,-8,2.24),(0,0,0),4.7,"FFBB69",.075)
    sun.visible_glossy = False
    light("AREA",(.39,-5.12,2.79),(-2,-2.5,.91),360,"FFB966",1.03)
    light("AREA",(-1.71,.35,3.7),focal,112,"FFE8C8",3.3)
    light("AREA",(-3.38,-2.89,2.87),(-.71,-2.49,.96),86,"BEDCFF",2.3)
    light("POINT",(-1.074,-2.944,1.806),(-1.1,-2.6,1.13),5.7,"FFCF92",.095)
    scene.use_nodes = True
    glare = scene.node_tree.nodes.new("CompositorNodeGlare")
    glare.glare_type = 'FOG_GLOW'
    glare.quality = 'HIGH'
    glare.threshold = 1.15
    glare.size = 8
    glare.mix = -.42
    scene.node_tree.links.new(scene.node_tree.nodes["Render Layers"].outputs[0],glare.inputs[0])
    scene.node_tree.links.new(glare.outputs[0],scene.node_tree.nodes["Composite"].inputs[0])
    scene.cycles.samples = 36
    scene.cycles.adaptive_threshold = .019
    scene.render.resolution_x,scene.render.resolution_y = 2560,1440
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 95
    scene.render.image_settings.color_mode = "RGB"
    REVIEW.mkdir(parents=True,exist_ok=True)
    scene.render.filepath = str(REVIEW/"preview.jpg")
    bpy.ops.render.render(write_still=True)

    # Same seated review angle as at-desk.jpg, keeping the whole process in focus.
    seated = camera((-2.09,-1.25,1.665),(-1.898,-2.8,1.555),24)
    seated.data.dof.use_dof = True
    seated.data.dof.focus_distance = 1.52
    seated.data.dof.aperture_fstop = 3.8
    scene.render.filepath = str(REVIEW/"at-desk.jpg")
    bpy.ops.render.render(write_still=True)
