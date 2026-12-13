"""T1 planning render. Start in an empty background Blender, without --save.
Reuses cabin.py and the same site coordinates as the illustrated scale plan.
The slopes outside the cabin and the proxy landscape are for scale review only.
"""
import json
import os
from pathlib import Path
from random import Random
from math import sin, cos, pi
from runpy import run_path
import subprocess
import sys

import bpy
import bmesh
import numpy as np

if not bpy.app.background or bpy.data.filepath:
    raise RuntimeError("Use blender --background --factory-startup")
here = Path(__file__).resolve().parent
docs = here.parents[1] / 'docs/dawn-bay/terrain'
site = json.loads(subprocess.check_output(['node', str(docs / 'check.cjs'), '--sample']))
args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
sys.argv = [sys.argv[0]]
model = run_path(str(here / 'cabin.py'))
scene = model['scene']
material, solid, box, span, link, rgb, camera = (
    model[k] for k in ('material', 'solid', 'box', 'span', 'link', 'rgb', 'camera'))
for o in model['stage'].objects:
    if o.type == 'MESH':
        o.hide_render = True
group = model['collection']("09  T1 • Site", 4)
rng = Random(412)
ox, oz = site['origin']
base = site['foundation']
for name, key in [('inside','body'),('terrace','terrace'),('platform','deck'),('steps','steps')]:
    mesh = model[name]
    a,b,c,d,_,_ = model['bounds'](mesh if isinstance(mesh,list) else [mesh])
    assert np.allclose([a+ox, oz-d, b+ox, oz-c],site[key]), key
for name,key in [('MAIN_DOOR','entry'),('SIDE_DOOR','sideDoor')]:
    u,v,_ = model[name]
    assert np.allclose([ox+u,oz+v],site[key]), key
close = np.allclose
assert close(model['desk_y'],site['deskY'])
assert close(-model['tea'][1], site['teaZ'])
assert close(-model['chair_a'][1], site['teaZ']+.96)
assert close(-model['chair_b'][1], site['teaZ']-.89)
assert close(model['DIVIDE']+ox,site['divider'])
# Join the right-hand path to the main door via the porch, including the
# section east of the midpoint route already checked inside cabin.py.
u,v = site['paths'][2][-1]
assert site['steps'][0]+.63 < u < site['steps'][2]-.63
assert close(v,site['steps'][3])
porch = sum(site['deck'][1::2])/2
route = [(u,v),(u,porch),(site['entry'][0],porch),site['entry']]
for key in ('walls','glass','eaves','rails','study'):
    for obj in model[key].all_objects:
        if obj.type != 'MESH':
            continue
        a,b,c,d,lo,hi = model['bounds']([obj])
        if hi <= model['F']+.03 or lo >= model['F']+1.90:
            continue
        for (x,z),(t,w) in zip(route,route[1:]):
            dx = max(a+ox-max(x,t),min(x,t)-b-ox,0)
            dz = max(oz-d-max(z,w),min(z,w)-oz+c,0)
            assert np.hypot(dx,dz) >= .63, obj.name
print("Site and cabin agree. Porch connection verified.",flush=True)
if '--check' in args:
    sys.exit(0)
shore = np.array(site['shore']).T


def pos(x,z,h):
    return (x-ox,oz-z,h-base)


def smooth(t):
    t = np.clip(t,0,1)
    return t*t*(3-2*t)


def terrain(x,z):
    d = x-np.interp(z,shore[0],shore[1])
    beach = np.interp(z,shore[0],shore[2])
    # Cross-section specified by the cabin study. Hold the front landing flat.
    yard = np.clip(1.82+(x-3.5)*.20,1.82,2.78)
    high = smooth((site["garden"][1]-z)/4.5)*1.32 + smooth((x-36)/9)*1.9
    inland = yard + high - smooth((z+12.6)/12)*(.65+.41*np.cos(x*.22))
    sand = np.clip(d*.165,0,.70)
    h = sand + (inland-sand)*smooth((d-3.5)/(np.maximum(9.6,beach+3.25)-3.5))
    h += (.013*np.sin(4*d+z+1.8*np.sin(z))+.006*np.cos(8*x-5*z)+.009*np.sin(7.2*x+3*z))*smooth(-d/3)
    # Feather the foot of the pier into the sand.
    pier = (1-smooth((abs(x+6.1)-.7)/2))*(1-smooth((abs(z+16)-1.15)/1.76))
    return h + (.66-h)*pier,d,beach


def location(x,z,r=0):
    return pos(x,z,float(terrain(x,z)[0])+r)


# One mesh, with world-space colours. Paths follow the same polylines as the plan.
step = .10
x,z = np.meshgrid(np.arange(-39.,57.,step),np.arange(22.,-63.,-step))
h,d,beach = terrain(x,z)
rows,cols = x.shape
color = np.empty((rows,cols,4),dtype=np.float32)
color[:] = rgb('176482')


def paint(hexcode,weight):
    color[:] += (np.array(rgb(hexcode),dtype=np.float32)-color)*weight[...,None]


paint('329799',smooth((d+17)/14))
paint('7adacc',smooth((d+6)/6))
paint('ebffed',smooth((-d-.01)*2)*smooth((np.cos(d*6+.3*np.sin(z*6))+.25*np.cos(z*7)-.94)*4)*.48*smooth((3+d)/2))
paint('fff6d3',smooth((d+.48+.06*np.sin(z*3))/.29))
paint('eac580',smooth((d+.14)/.35))
paint('f7dfab',smooth((d-.6)/1.27))
paint('b3c867',smooth(d-beach+.61+.14*np.sin(z*2)))
paint('99bc6d',smooth(d-beach-.08))
for key in ('zone','garden'):
    l,b,r,t = site[key]
    paint('b5cc70',smooth(np.minimum(np.minimum(x-l,r-x),np.minimum(z-b,t-z))/.44)*.57)
for i,route in enumerate(site['paths']):
    dist = np.full_like(x,1e6)
    for (u,v),(a,b) in zip(route,route[1:]):
        dx,dz = a-u,b-v
        f = np.clip(((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz),0,1)
        dist = np.minimum(dist,(x-u-dx*f)**2+(z-v-dz*f)**2)
    radius = 1.12 if i<3 else .86
    paint('eec58a',smooth((radius+.115-np.sqrt(dist))/.21))
    paint('f4d398',smooth((radius-.12-np.sqrt(dist))/.52)*.74)
color[:,:,:3] *= (1+.035*np.sin(x*1.3+z*.8)*np.cos(z*1.4)+
                    np.random.default_rng(45).normal(0,.037,x.shape))[...,None]
verts = np.stack(pos(x,z,h),axis=-1).reshape(-1,3)
k = np.arange(rows*cols).reshape(rows,cols)[:-1,:-1].ravel()
faces = np.stack([k,k+1,k+cols+1,k+cols],axis=-1)
land = material("Study • Coast",'99bd72',.85)
mesh = solid(group,"Study • site",land,(0,0,0),verts.tolist(),faces.tolist(),0).data
mesh.polygons.foreach_set("use_smooth",np.ones(len(faces),dtype=bool))
vc = mesh.color_attributes.new(name="Tint",type='FLOAT_COLOR',domain='POINT')
vc.data.foreach_set("color",color.ravel())
attr = land.node_tree.nodes.new("ShaderNodeVertexColor")
attr.layer_name = "Tint"
land.node_tree.links.new(attr.outputs[0],land.node_tree.nodes['Principled BSDF'].inputs['Base Color'])

# Reuse a small set of meshes for massing. Flower beds stay on the garden edges.
timber = model['oak']
leaf = [material('Foliage',s) for s in ('377665','477b48','82a344','99ae51','588743','659953')]
petal = [material('Bloom',s) for s in ('fff1c5','fa9236','fe6a52','ffce51','e6e0fa')]
stone = [material('Stone',s) for s in ('837969','ab9f87','9e9585')]
templates = {}


def mass(x,z,level,r,mat,stretch=(1,1,1)):
    if mat not in templates:
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1)
        m = bpy.data.meshes.new("Cluster")
        bm.to_mesh(m)
        bm.free()
        m.materials.append(mat)
        templates[mat] = m
    o = link(group,'Study',templates[mat],pos(x,z,level))
    o.scale = [r*i for i in stretch]
    o.rotation_euler.z = rng.random()*6.28


for x,z in site['trees']:
    y = float(terrain(x,z)[0])
    size = rng.uniform(.79,1.17)
    span(group,"Trunk",timber,pos(x,z,y-.26),pos(x+.1,z,y+3.7*size),.3)
    for j in range(11):
        a = j*2.4
        u,v = x+1.13*size*cos(a),z+1.13*size*sin(a)
        k = y+size*(2.3+.17*j)
        span(group,'Branch',timber,pos(x,z,k-1.3),pos(u,v,k),.145)
        mass(u,v,k,1.18*size,leaf[j%3],(1,1,.78))
        for i in range(6):
            mass(u+.67*cos(i),v+.64*sin(i),k+.35*size,.64*size,rng.choice(leaf[1:]),(1,1,.89))
    mass(x,z,y+4.18*size,1.27*size,leaf[2],(1,1,.83))
for x,z in site['rocks']:
    y = float(terrain(x,z)[0])
    for j in range(4):
        mass(x+.38*cos(2*j),z+.33*sin(2*j),y+.13,.64 if j==0 else .4,rng.choice(stone),(1.15,.84,.83))
for i in range(113):
    x = 4.05+26.1*i/112
    z = site["garden"][1]+.77+.19*cos(1.9*x)+2.85*(abs(i-56)/56)**19
    y = float(terrain(x,z)[0])
    mass(x,z,y+.18,.43+rng.random()*.27,rng.choice(leaf))
    hue = rng.choice(petal)
    for j in range(7):
        mass(x+.22*cos(j),z+.31*sin(j),y+.52+.27*rng.random(),rng.uniform(.064,.15),hue)
for i in range(315):
    z = rng.uniform(-48,5)
    x = float(np.interp(z,shore[0],shore[1])+np.interp(z,shore[0],shore[2]))+rng.random()*.84
    if z>-8.2:
        continue
    y = float(terrain(x,z)[0])
    mass(x,z,y,.19+rng.random()*.19,rng.choice(leaf[2:]),(1,.86,.54))
    if i%3:
        mass(x,z,y+.14,.08,rng.choice(petal[:2]))

# Pier and moored skiff for scale.
p = site['dock']
for j in range(42):
    box(group,'Plank',rng.choice([model['honey'],model['deck']]),
        pos(-6.55-j*.274,-16,.67),(.266,p['half']*2,.10))
for s in (-1,1):
    last = None
    for i in range(6):
        x,z = -7.1-2.12*i,-16+s*1.21
        box(group,'Pile',timber,pos(x,z,.59),(.21,.21,1.64))
        box(group,'Cap',model['honey'],pos(x,z,1.42),(.26,.26,.096))
        if last:
            mid = pos(x+1.06,z,1.05)
            span(group,'Rail',model['cream'],last,mid,.045)
            span(group,'Rail',model['cream'],mid,pos(x,z,1.31),.045)
        last = pos(x,z,1.31)
boat = [(-1.65,.0),(-1.29,.53),(.19,.68),(1.37,.48),(1.55,.0),(1.37,-.48),(.19,-.68),(-1.29,-.53)]
for scale,mat,h,t in [(1,model['slate'],.14,.39),(1.04,model['honey'],.38,.12),(.9,timber,.445,.022)]:
    model['profile'](group,'Skiff',mat,pos(-15,-13.4,h),[(a*scale,b*scale) for a,b in boat],t,.008,True)
for x in (-15.74,-15.,-14.27):
    box(group,'Bench',model['honey'],pos(x,-13.4,.5),(.23,1.06,.08))
span(group,'Mooring',timber,pos(-16.58,-13.4,.46),pos(-17.7,-14.79,.86),.04)
wx,wz = site['workshop']
box(group,'Distant workshop',model['cream'],pos(wx,wz,5.68),(9.6,6.8,3.33))
for s in (-1,1):
    box(group,'Roof',model['slate'],pos(wx,wz+s*1.83,8.12),(10.25,4.18,.24),rot=(s*.46,0,0))

# Single-use render. No changes to the saved .blend or application settings.
scene.camera = camera("Site • SW",(-15,-44,71),(-1.2,2.5,.8),-73)
scene.render.resolution_x,scene.render.resolution_y = 1728,1296
scene.render.resolution_percentage = 50 if '--draft' in args else 100
scene.cycles.samples = 5 if '--draft' in args else 12
scene.cycles.max_bounces = 4
scene.render.filepath = os.environ.get('BAY_STUDY_OUT',str(docs/'garden.png'))
prefs = bpy.context.preferences.addons['cycles'].preferences
for api in ("OPTIX","CUDA","HIP","METAL"):
    try:
        prefs.compute_device_type = api
    except TypeError:
        continue
    prefs.refresh_devices()
    if any(device.type==api for device in prefs.devices):
        for device in prefs.devices:
            device.use = device.type==api
        scene.cycles.device = 'GPU'
        break
bpy.ops.render.render(write_still=True)
model['lid'].hide_render = True
scene.camera = camera("Site • open roof",(-4,-28,68),(4.15,5.1,.1),-55)
target = Path(scene.render.filepath)
scene.render.filepath = str(target.with_name(target.stem+'-open.png'))
bpy.ops.render.render(write_still=True)
