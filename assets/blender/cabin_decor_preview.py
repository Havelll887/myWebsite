"""Render the exported GLB against the existing shell in a new, unsaved scene."""
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from math import radians

import bpy
import numpy as np
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

if not bpy.app.background or bpy.data.filepath:
    raise RuntimeError("Run in background Blender with --factory-startup")
root = Path(__file__).resolve().parents[2]
reviews = root / "docs/dawn-bay/reviews/cabin-decor"
reviews.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
for file in ("bay-cabin.glb", "cabin-decor.glb"):
    bpy.ops.import_scene.gltf(filepath=str(root / "public/models" / file))

# Preview the transforms and embedded surfaces directly from the web asset.
for key,count in (('Teak',1),('Canvas',2),('Jute',2)):
    mat = bpy.data.materials['BayDecor_'+key]
    maps = [n.image for n in mat.node_tree.nodes if n.type == 'TEX_IMAGE']
    assert len(maps) == count and all(tuple(im.size)==(256,256) and im.has_data for im in maps), key

scene.render.engine = 'CYCLES'
scene.cycles.samples = 24
scene.cycles.max_bounces = 5
scene.cycles.diffuse_bounces = 2
scene.cycles.use_denoising = True
scene.cycles.sample_clamp_indirect = 4
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - High Contrast'
scene.view_settings.exposure = -.36
scene.world = bpy.data.worlds.new("Sky")
scene.world.use_nodes = True
sky = scene.world.node_tree.nodes.get("Background")
sky.inputs['Color'].default_value = (.52,.76,1,1)
sky.inputs['Strength'].default_value = .57


def aim(obj, at, focus):
    obj.location = at
    obj.rotation_euler = (Vector(focus)-Vector(at)).to_track_quat('-Z','Y').to_euler()


def light(kind, at, focus, size, watts, color):
    source = bpy.data.lights.new(kind,kind)
    obj = bpy.data.objects.new(kind,source)
    scene.collection.objects.link(obj)
    aim(obj,at,focus)
    source.energy, source.color = watts, color
    if kind=='SUN':
        source.angle = radians(size)
    else:
        source.shape, source.size = 'DISK',size


# Review illumination only. Nothing here is written back to either model.
light('SUN',(-1,-.78,.59),(0,0,0),5,3.9,(1,.79,.58))
light('AREA',(-7.86,8.78,3.2),(-6.2,7.6,.83),3,94,(.78,.91,1))
light('AREA',(-5.1,5.84,2.86),(-6.1,7.66,.65),2.4,74,(1,.82,.61))
light('AREA',(7.78,-2.96,3.44),(9.1,-4.61,.99),3.1,218,(1,.88,.69))
light('AREA',(4.6,-2.7,3.39),(4,-4.12,.33),2.73,152,(1,.87,.68))
camera = bpy.data.objects.new("Review",bpy.data.cameras.new("Review"))
scene.collection.objects.link(camera)
scene.camera = camera
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'OPEN_EXR'


def panel(path, label, size, at, target, lens, near, names):
    print("View", label, flush=True)
    width,height = size
    scene.render.resolution_x, scene.render.resolution_y = size
    aim(camera,at,target)
    camera.data.lens, camera.data.clip_start = lens, near
    bpy.context.view_layer.update()
    # Check projected extents before tracing. All of each subject stays inside its panel.
    for name in names:
        pts = [world_to_camera_view(scene,camera,obj.matrix_world @ vertex.co)
               for obj in bpy.data.objects[name].children_recursive if obj.type=='MESH'
               for vertex in obj.data.vertices]
        bounds = np.min(pts,axis=0),np.max(pts,axis=0)
        print(name, 'bounds', *[v.round(3) for v in bounds], flush=True)
        assert bounds[0][2] > near and min(bounds[0][:2])>0 and max(bounds[1][:2])<1, name
    scene.render.filepath = str(path / (label+'.exr'))
    bpy.ops.render.render(write_still=True)
    source = bpy.data.images.load(scene.render.filepath)
    pixels = np.empty(width*height*4,dtype=np.float32)
    source.pixels.foreach_get(pixels)
    source.buffers_free()
    bpy.data.images.remove(source)
    return pixels.reshape(height,width,4)


def save_panel(out,file):
    result = bpy.data.images.new("CabinDecor",width=out.shape[1],height=out.shape[0],float_buffer=True)
    result.pixels.foreach_set(out.ravel())
    scene.render.image_settings.file_format = 'JPEG'
    scene.render.image_settings.quality = 95
    result.save_render(str(reviews / file),scene=scene)
    bpy.data.images.remove(result)
    scene.render.image_settings.file_format = 'OPEN_EXR'


with TemporaryDirectory(dir=reviews, ignore_cleanup_errors=True) as scratch:
    path = Path(scratch)
    # Camera over the seaward handrail. Its near plane cuts the rail, not the mat.
    out = panel(path,"terrace",(1568,1120),(-8.85,6.03,2.96),(-6.17,7.55,.673),34.5,2.74,
                ("TerraceChairA","TerraceChairB","TerraceTable","TerraceDaisies"))
    if "--terrace" not in sys.argv:
        out = np.pad(out, ((0,0),(0,1104),(0,0)), constant_values=.85)
        out[:,:,3] = 1
        out[376:,1576:] = panel(path,"console",(1096,744),(8.936,-2.175,1.938),(9.4,-4.855,1.09),33.3,.1,
                                ("FrontWindowConsole",))
        out[:368,1576:2120] = panel(path,"brass",(544,368),(9.255,-3.721,1.914),
                                    (10.15,-4.831,1.512),37.6,.1,())
        out[:368,2128:] = panel(path,"album",(544,368),(9.578,-3.793,.799),
                                (9.394,-4.696,.72),45,.1,())

    save_panel(out,"preview.jpg")
    if "--rocker" in sys.argv:
        # Inspect the clear side of the second chair without the table in projection.
        for key in ("TerraceChairA","TerraceTable","TerraceDaisies"):
            for obj in bpy.data.objects[key].children_recursive:
                obj.hide_render = True
        side = panel(path,"rocker",(1176,784),(-7.33,11.57,1.075),(-6.18,9,.846),
                     47,1.94,("TerraceChairB",))
        save_panel(side,"rocker.jpg")
