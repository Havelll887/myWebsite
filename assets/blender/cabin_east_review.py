"""Render a single sheet from the exported GLB. No staging assets go into the model."""
from tempfile import TemporaryDirectory
from random import Random

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=str(target))
bpy.ops.import_scene.gltf(filepath=str(root/'public/models/bay-cabin.glb'))
for obj in scene.objects:
    if 'Glass' in obj.name:
        obj.hide_render = True

scene.render.engine = 'CYCLES'
scene.cycles.samples = 24
scene.cycles.max_bounces = 5
scene.cycles.use_denoising = True
prefs = bpy.context.preferences.addons['cycles'].preferences
try:
    prefs.compute_device_type = 'OPTIX'
    prefs.get_devices()
    for device in prefs.devices:
        device.use = device.type == 'OPTIX'
    if any(device.use for device in prefs.devices):
        scene.cycles.device = 'GPU'
except TypeError:
    pass

scene.world = bpy.data.worlds.new('Backdrop')
scene.world.use_nodes = True
sky = scene.world.node_tree.nodes['Background']
sky.inputs[0].default_value = (.50,.79,1,1)
sky.inputs[1].default_value = 1.37
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = .31
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'OPEN_EXR'

cam = bpy.data.cameras.new('Review')
scene.camera = bpy.data.objects.new('Review',cam)
scene.collection.objects.link(scene.camera)
cam.clip_start = .02


def point(obj,p,subject):
    obj.location = p
    obj.rotation_euler = (Vector(subject)-Vector(p)).to_track_quat('-Z','Y').to_euler()


def light(kind,p,focus,color,energy,size):
    lamp = bpy.data.lights.new(kind,kind)
    lamp.color,lamp.energy = color,energy
    if kind == 'SUN':
        lamp.angle = size
    elif kind == 'AREA':
        lamp.shape,lamp.size = 'DISK',size
    else:
        lamp.shadow_soft_size = size
    o = bpy.data.objects.new(kind,lamp)
    scene.collection.objects.link(o)
    point(o,p,focus)
    return lamp


# A small colour study of the meadow beyond the glass, for depth and reflected light.
# It deliberately ends outside the building, separate from the real garden web scene.
rng = Random(34)
hues = ['A1B85C','A6BE61','76A568','55968A','93AC45','EBCF69','689951','49835C','78513A']
palette = []
for col in hues:
    m = bpy.data.materials.new(col)
    m.diffuse_color = (*linear(col),1)
    palette.append(m)
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2)
rock = bpy.context.object
for m in palette:
    rock.data.materials.append(m)
rock.hide_render = True


def mound(x,y,z,w,d,h,tone):
    o = bpy.data.objects.new('Green',rock.data)
    scene.collection.objects.link(o)
    o.location,o.scale = (x,y,z),(w,d,h)
    o.rotation_euler.z = rng.random()*pi
    o.material_slots[0].link = 'OBJECT'
    o.material_slots[0].material = palette[tone]


mound(21,14,-4.91,31,32,5,0)
for i in range(15):
    a = i*.14-.25
    mound(16+31*cos(a),7+31*sin(a),-5,17,17,8+2*cos(i),i%4)
for i in range(19):
    a = rng.uniform(-.56,2.16)
    r = rng.uniform(10,25)
    x,y = 16+r*cos(a),7+r*sin(a)
    h = rng.uniform(1.9,3.8)
    mound(x,y,h*.38,.17,.18,h*.51,8)
    for j in range(14):
        b = j*2.4
        k = rng.uniform(.2,1.3)
        mound(x+k*cos(b),y+k*sin(b),h-k*.47,.88,.78,.46,rng.choice((2,3,4,6,7)))
for i in range(132):
    a = rng.uniform(-.52,2.35)
    r = rng.uniform(5.2,9.7)
    x,y = 16+r*cos(a),7+r*sin(a)
    mound(x,y,.19,.53,.41,rng.uniform(.15,.52),rng.randrange(1,8))


def render(path,w,h,p,aim,lens,aperture):
    scene.render.resolution_x, scene.render.resolution_y = w,h
    cam.lens = lens
    point(scene.camera,p,aim)
    cam.dof.use_dof = True
    cam.dof.aperture_fstop = aperture
    cam.dof.focus_distance = (Vector(p)-Vector(aim)).length
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    view = bpy.data.images.load(str(path),check_existing=False)
    buf = np.empty(w*h*4,dtype='f')
    view.pixels.foreach_get(buf)
    bpy.data.images.remove(view)
    return buf.reshape(h,w,4)


review.mkdir(parents=True,exist_ok=True)
with TemporaryDirectory(dir=review) as folder:
    stage = Path(folder)/'frame.exr'
    sun = light('SUN',(23,5.5,4.6),(16,7,0),(1,.797,.516),6.0,.051)
    window = light('AREA',(16,9.62,3),(15,6,.6),(1,.91,.735),97,3.5)
    fill = light('AREA',(13.4,5.22,3.3),(16,8,.4),(1,.829,.578),144,3.5)
    main = render(stage,1680,1128,(12.53,4.3,1.88),(16.27,8.06,1.09),23.4,1.38)
    book = render(stage,896,560,(15.46,6.13,1.525),(15.445,6.826,.86),29.8,7)
    sky.inputs[1].default_value = .105
    fill.energy = window.energy = sun.energy = 0
    for s in sides:
        light('POINT',(15.81+s*2.285,2.77,1.98),(0,0,0),(1,.51,.173),56,.21)
    for y in (.3,-3.86):
        light('POINT',(18.19,y,2.141),(0,0,0),(1,.51,.173),63,.23)
    light('AREA',(14.8,-3.78,2.72),(15.7,-1,.56),(1,.652,.345),103,2.5)
    light('AREA',(14.25,.47,3.6),(15.8,-1.42,.56),(1,.783,.518),102,2.35)
    light('AREA',(17.66,1.2,2.54),(15.8,-1.27,.56),(.53,.8,1),66,2.54)
    cinema = render(stage,896,560,(12.22,-.08,3.4),(15.75,.19,.95),20,3.5)

sheet = np.full((1128,2584,4),(.016,.026,.03,1),dtype='f')
sheet[:,:1680] = main
sheet[568:,1688:] = book
sheet[:560,1688:] = cinema
image = bpy.data.images.new('East',width=2584,height=1128,float_buffer=True)
image.pixels.foreach_set(sheet.ravel())
scene.render.image_settings.file_format = 'JPEG'
scene.render.image_settings.quality = 96
image.save_render(str(review/'east.jpg'),scene=scene)
