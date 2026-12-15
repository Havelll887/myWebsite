"""Dawn Bay close-up assets. Blender 4.2, --background --factory-startup --python.
All dimensions are metres. Local coordinates follow the web scene (X right,
Y up, Z towards viewer). Keep the editable collection hierarchy before baking.
"""
from pathlib import Path
from math import sin, cos, pi, sqrt
import bpy
import sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree

root = Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
assets = {}
palette = {}
ink, graphite, oil, sea = '162136','34435b','174153','377979'
gold, brass, ivory, cream = 'ffce78','bd773b','f1d8aa','fff1cf'
leather, wood, amber, red, led = '643531','9b5232','e09956','c5432e','8bffff'
side = (-1,1)
front = (pi/2,0,0)
across = (0,pi/2,0)

def xyz(p):
    return Vector((p[0],-p[2],p[1]))

def start(name, pos):
    global group, offset
    offset = xyz(pos)
    group = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(group)
    assets[name] = group

def part(name,c,p,bevel=0,segments=3):
    o = bpy.context.object
    o.name = name
    o.location = offset + xyz(p)
    for g in o.users_collection:
        g.objects.unlink(o)
    group.objects.link(o)
    if c not in palette:
        m = bpy.data.materials.new(c)
        m.diffuse_color = [((n/255+.055)/1.055)**2.4 for n in bytes.fromhex(c)] + [1]
        palette[c]=m
    o.data.materials.append(palette[c])
    if bevel:
        edge=o.modifiers.new('Rolled edge','BEVEL')
        edge.width,edge.segments = bevel,segments
        edge.harden_normals=True
        o.modifiers.new('Panel normals','WEIGHTED_NORMAL')
    return o

def box(c,p,size,r=.008,rot=(0,0,0),name='Inlay',steps=3):
    bpy.ops.mesh.primitive_cube_add(size=1,rotation=rot)
    o = bpy.context.object
    for v in o.data.vertices:
        v.co.x*=size[0]
        v.co.y*=size[2]
        v.co.z*=size[1]
    return part(name,c,p,r,steps)

def cyl(c,p,r,h,rot=(0,0,0),bevel=.003,n=24):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=h,rotation=rot)
    return part('Turned part',c,p,bevel,2)

def tube(c,a,b,r):
    d=xyz(b)-xyz(a)
    return cyl(c,tuple((x+y)*.5 for x,y in zip(a,b)),r,d.length,d.to_track_quat('Z','Y').to_euler(),0,12)

def ring(c,p,r,w,rot=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_segments=36,minor_segments=8,major_radius=r,minor_radius=w,rotation=rot)
    return part('Ring',c,p)

def cable(c,pts,w):
    curve=bpy.data.curves.new('Spline','CURVE')
    curve.dimensions='3D'
    curve.resolution_u=4
    curve.bevel_depth=w
    curve.bevel_resolution=1
    path=curve.splines.new('BEZIER')
    path.bezier_points.add(len(pts)-1)
    for point,p in zip(path.bezier_points,pts):
        point.co=xyz(p)
        point.handle_left_type=point.handle_right_type='AUTO'
    o=bpy.data.objects.new('Cable',curve)
    group.objects.link(o)
    bpy.context.view_layer.objects.active=o
    part('Cable',c,(0,0,0))

def optics(x,y,z,r):
    for color,scale,d in [(graphite,1.18,0),(gold,1.04,.19),(ink,.94,.31),('256d87',.74,.37),('163855',.57,.42)]:
        cyl(color,(x,y,z+d*r),scale*r,.19*r,front,.002,32)
    cyl(led,(x-.27*r,y+.28*r,z+.55*r),.19*r,.08*r,front,0,16)

def bench(width):
    box(wood,(0,.772,0),(width,.109,1.04),.026,name='Walnut slab')
    box(amber,(0,.825,0),(width+.014,.045,1.055),.015)
    box(leather,(0,.707,0),(width-.15,.055,.9))
    for s in side:
        x=s*(width*.5-.122)
        for t in side:
            box(oil,(x,.37,.391*t),(.081,.716,.093),.012,name='Frame')
            box(brass,(x,.066,.391*t),(.09,.088,.101),.01)
        box(oil,(x,.158,0),(.07,.061,.84))
        box(wood,(s*width*.235,.623,.021),(width*.44,.146,.86),.014,name='Drawer')
        box(gold,(s*width*.235,.624,.467),(.176,.026,.04),.008)
    box(oil,(0,.859,.014),(width-.22,.019,.821),.009,name='Felt')

start('Computer',(0,0,0))
bench(2.7)
box(ink,(0,.887,-.2),(.59,.036,.336),.016)
box(brass,(0,1.115,-.236),(.12,.44,.086))
box(graphite,(0,1.472,-.237),(1.64,.926,.089),.044,name='Monitor',steps=5)
box(ink,(0,1.472,-.191),(1.606,.894,.024),.012)
box(led,(.72,1.054,-.174),(.042,.009,.008),.003)
box(graphite,(-.082,.895,.22),(.888,.052,.327),.022,name='Keyboard')
for j in range(5):
    for i in range(15):
        if j==4 and 4<i<11: continue
        space=j==4 and i==4
        c=red if i==j==0 else gold if i==14 and j==3 else 'a3bdbb' if i in (0,14) or not j else ivory
        box(c,(-.475+(7 if space else i)*.056,.929,.103+j*.057),(.387 if space else .049,.026,.049),.005,steps=1)
box(ivory,(.549,.912,.227),(.144,.091,.222),.045,name='Mouse',steps=5)
box(ink,(.55,.955,.191),(.012,.012,.061),.004)
for s in side:
    box(leather,(s*.969,1.038,-.182),(.205,.34,.254),.021,name='Monitor speaker')
    box(ink,(s*.969,1.038,-.048),(.184,.317,.017),.007)
    for h,r in [(1.107,.046),(.976,.071)]:
        cyl(brass,(s*.969,h,-.037),r,.014,front)
        cyl(graphite,(s*.969,h,-.027),r*.86,.011,front)
        cyl(ink,(s*.969,h,-.02),r*.51,.009,front)
    cable(ink,[(s*.969,.99,-.31),(s*.78,.891,-.39),(s*.13,.883,-.413),(0,1.18,-.31)],.009)
cyl(cream,(.96,.984,.265),.102,.223)
cyl('40272b',(.96,1.096,.265),.088,.006)
ring(gold,(.96,1.053,.265),.104,.007)
ring(cream,(1.065,.987,.265),.056,.014,front)
# Counterbalanced task lamp
cyl(oil,(-1.116,.892,.147),.122,.045)
joints=[(-1.116,.914,.147),(-1.275,1.495,.102),(-.935,1.864,.157)]
for a,b in zip(joints,joints[1:]):
    for s in side:
        tube(oil,(a[0]+.022*s,*a[1:]),(b[0]+.022*s,*b[1:]),.012)
for p in joints:
    cyl(gold,p,.042,.072,front)
bpy.ops.mesh.primitive_cone_add(vertices=32,radius1=.156,radius2=.055,depth=.156,rotation=(0,-.35,0))
part('Enamel shade',sea,(-.908,1.787,.157),.01)
cyl('ffefad',(-.881,1.71,.157),.141,.021,(0,-.35,0))


# The desk has an open knee space, a shallow plan chest and a ventilated PC.
box('432b28',(-.917,.02,.008),(.421,.04,.741),.01)
box('58382a',(-.917,.295,.008),(.479,.51,.827),.019,name='Plan chest')
for i in range(3):
    h=.137+.16*i
    box('ad6934',(-.92,h,.43),(.443,.145,.04),.012,name='Oak drawer')
    box(leather,(-.92,h,.451),(.171,.061,.021),.005)
    box(ivory,(-.92,h+.005,.465),(.134,.024,.005),.001,steps=1)
    tube(brass,(-1.001,h-.027,.482),(-.839,h-.027,.482),.009)
box(ink,(.929,.021,.021),(.31,.042,.572),.01)
box(graphite,(.929,.296,.021),(.348,.508,.634),.033,name='Workstation')
box(oil,(.929,.314,.344),(.327,.49,.036),.017)
for h in (.211,.412):
    cyl(ink,(.929,h,.366),.095,.02,front,.005)
    ring('59dbd3',(.929,h,.38),.084,.005,front)
    for j in range(7):
        a=j*pi*2/7
        box(graphite,(.929+.043*sin(a),h+.043*cos(a),.38),(.026,.071,.009),.004,(0,a+.53,0),steps=1)
    cyl('84919a',(.929,h,.386),.024,.008,front,.002,16)
for j in range(5):
    box(ink,(.78,.15+.072*j,.363),(.013,.04,.014),.002,steps=1)
cyl(led,(1.044,.52,.369),.013,.013,front)
for s in side:
    tube(ink,(s*1.22,.59,-.315),(s*1.22,.19,.343),.016)
cable(ink,[(.02,1.08,-.346),(.02,.871,-.478),(.22,.54,-.562),(.27,.29,-.549),(.91,.25,-.28)],.012)
# Open field notebook with page blocks, binding and a hexagonal pencil.
for s in side:
    x=-.768+s*.099
    box('3d614e',(x,.88,.252),(.206,.017,.294),.006)
    box('f9dc9d',(x,.895,.252),(.189,.017,.276),.004)
    for j in range(6):
        box('ae8660',(x,.904,.166+.026*j),(.13-(j%3)*.023,.001,.002),0)
tube(amber,(-.964,.915,.31),(-.714,.915,.199),.008)
tube(ink,(-.714,.915,.199),(-.699,.914,.191),.004)
# Worn radio headset hangs on a short hook clear of the notebook.
tube(brass,(-1.314,.728,.21),(-1.468,.728,.21),.018)
cable(ink,[(-1.398,.53,.21+.114*cos(j*pi/12)) if j in (0,12) else
    (-1.398,.629+.114*sin(j*pi/12),.21+.114*cos(j*pi/12)) for j in range(13)],.017)
for s in side:
    cyl(graphite,(-1.396,.534,.21+s*.109),.084,.076,front,.016)
    cyl(leather,(-1.396,.534,.21+s*.065),.076,.032,front,.008)
    cyl(brass,(-1.396,.534,.21+s*.152),.046,.014,front,.005)
    cyl(oil,(-1.396,.534,.21+s*.162),.032,.014,front,.004)

start('Scanner',(3.6,0,0))
# Fold-out survey tripod, sliding bright aluminium extensions and rubber feet.
for i in range(3):
    a=pi*(1/3+2*i/3)
    def leg(h,spread=0):
        r=.602-.47*h
        return (sin(a)*r+spread*cos(a),h,cos(a)*r-spread*sin(a))
    tube(graphite,leg(.025),leg(.718),.046)
    tube('accbd0',leg(.114),leg(.679),.049)
    for s in side:
        tube('ee9d28',leg(.48,s*.046),leg(1.201,s*.046),.035)
    for h in (.099,.48,.527,1.095,1.162):
        tube(ink,leg(h-.02),leg(h+.02),.083 if h>.4 else .062)
    tube(graphite,(0,.574,0),leg(.339),.016)
    cyl(ink,leg(.038),.07,.067)
    cyl('f5bf52',leg(.55),.074,.022)
cyl(graphite,(0,.877,0),.041,.68)
cyl(ink,(0,1.209,0),.218,.076)
cyl('f7b535',(0,1.253,0),.188,.032)
cyl('274654',(0,1.316,0),.214,.108)
ring(led,(0,1.349,0),.209,.009)
# Vertical scanner aperture and a rotating sensor seated in a fork.
for s in side:
    box('eee4cb',(s*.223,1.583,0),(.118,.478,.326),.052,name='Yoke',steps=5)
    box(sea,(s*.225,1.606,.154),(.087,.327,.035),.015)
    for i in range(3):
        box(ink,(s*.227,1.492+i*.039,.174),(.056,.014,.009),.004)
    cyl(graphite,(s*.232,1.635,0),.087,.152,across)
    cyl(gold,(s*.31,1.635,0),.061,.012,across)
    cyl(ink,(s*.319,1.635,0),.044,.014,across)
cyl(oil,(0,1.646,0),.224,.309,across,.019,48)
cyl(ink,(0,1.646,0),.228,.193,across,.009,48)
for i in range(13):
    a=(i-6)*.167
    box('6cf3e2',(0,1.646+.231*sin(a),.231*cos(a)),(.021,.041,.012),.004,(-a,0,0))
box('f3b139',(0,1.905,0),(.582,.124,.356),.053,name='Hood',steps=5)
box(graphite,(0,1.953,0),(.338,.071,.176),.029)
for s in side:
    tube(ink,(s*.159,1.949,0),(s*.159,2.053,0),.022)
tube(ink,(-.167,2.058,0),(.167,2.058,0),.024)
# Field case and striped survey staff
box('ce7027',(-.502,.202,-.32),(.594,.386,.41),.043,name='Instrument case')
for h in (.086,.318):
    box(graphite,(-.502,h,-.32),(.62,.041,.428),.012)
for x in (-.692,-.311):
    box(ink,(x,.295,-.096),(.072,.138,.026))
    box(gold,(x,.281,-.079),(.054,.042,.013))
for i in range(10):
    cyl(cream if i%2 else red,(.513,.112+.204*i,-.41),.031,.204)
cyl(graphite,(.513,.071,-.41),.127,.132)


# Prism, levelling screws, a sealed readout and coiled survey lead.
box(ink,(0,1.098,.112),(.328,.211,.103),.018,name='Survey console')
box(oil,(0,1.101,.172),(.304,.185,.024),.01)
box('9adaae',(-.039,1.112,.187),(.184,.102,.008),.004,steps=1)
for j in range(5):
    box('275564',(-.11+j*.034,1.111,.192),(.018,.02+(j*7%5)*.014,.003),0)
for j in range(3):
    cyl([red,ivory,brass][j],(.105,1.047+.053*j,.193),.017,.022,front,.003,12)
    a=j*pi*2/3
    cyl(gold,(.159*sin(a),1.279,.159*cos(a)),.022,.06,n=12)
for s in side:
    for i in range(2):
        cyl(gold,(s*.222,1.701+.063*i,.176),.013,.015,front,.002,10)
    cyl(oil,(s*.293,1.569,-.037),.025,.112,across)
optics(.222,1.624,.185,.035)
cable(ink,[(-.255,1.493,.117),(-.318,1.325,.168),(-.272,1.061,.133),(-.111,.915,.122),(-.071,1.03,.116)],.01)
tube(graphite,(.29,1.21,-.11),(.047,1.21,0),.015)
tube(ink,(.219,1.21,-.083),(.394,1.21,-.154),.023)
# Seams, lid, protector rails, recessed grip and a cable drum for the case.
box('f39731',(-.5,.398,-.32),(.57,.043,.39),.019)
for s in side:
    box(ink,(-.5+s*.275,.19,-.106),(.035,.337,.034),.008)
    box(brass,(-.5+s*.163,.423,-.315),(.057,.025,.07),.006)
cable(graphite,[(-.645,.43,-.315),(-.623,.504,-.315),(-.382,.504,-.315),(-.36,.43,-.315)],.017)
for j in range(4):
    ring('e6aa5e',(-.507,.084+j*.029,-.011),.115,.017)
for h in (1.01,1.21,1.82,2.129):
    cyl(ink,(.513,h,-.41),.042,.023,n=16)
box(graphite,(.513,2.071,-.41),(.162,.172,.041),.016,name='Reflector')
optics(.513,2.071,-.382,.066)
for j in range(16):
    box(ink,(.532,.416+j*.067,-.381),(.016 if j%4 else .033,.006,.009),0)

start('Rover',(-3.6,0,0))
# An enamel rolling tool chest, drawers, card holders and side handle.
for s in side:
    for t in side:
        cyl(ink,(s*.555,.094,t*.351),.092,.087,across)
        cyl(brass,(s*.555+s*.049,.094,t*.351),.049,.009,across)
box('82352d',(0,.489,0),(1.362,.669,.902),.046,name='Tool chest')
for j in range(3):
    h=.301+j*.18
    box('b3422b',(0,h,.454),(1.277,.161,.062),.018,name='Drawer')
    box(graphite,(0,h+.059,.497),(1.254,.035,.051))
    box('cba575',(0,h+.074,.532),(1.243,.015,.017))
    box(ink,(-.477,h-.013,.49),(.167,.062,.009))
    box(ivory,(-.477,h-.013,.497),(.145,.042,.007))
box(graphite,(0,.84,0),(1.448,.072,1.026),.028)
box('4e6463',(0,.89,0),(1.331,.033,.936),.012)
for s in side:
    box(brass,(s*.661,.499,.431),(.039,.57,.049))
    tube(graphite,(.663,.747,s*.301),(.79,.747,s*.301),.024)
tube(ink,(.79,.747,-.312),(.79,.747,.312),.032)
# A low inspection rover carrying an articulated sampling arm.
box(ink,(0,1.087,.03),(.79,.139,.488),.057,name='Chassis')
for s in side:
    box('293345',(0,1.064,.03+s*.27),(.983,.314,.161),.08,name='Tread',steps=5)
    for i in range(5):
        x=(i-2)*.193
        h=1.045+.04*(abs(i-2)==2)
        cyl(ink,(x,h,.03+s*.355),.098,.035,front)
        cyl(brass,(x,h,.03+s*.375),.074,.013,front)
        cyl(graphite,(x,h,.03+s*.386),.053,.017,front)
        cyl(cream,(x,h,.03+s*.397),.014,.01,front)
    for j in range(12):
        for h in (.918,1.21):
            box(graphite,((j-5.5)*.071,h,.03+s*.27),(.048,.026,.189),.004,steps=1)
box('e89a29',(0,1.264,0),(.785,.154,.486),.042,name='Rover cover')
for i in range(5):
    box(oil,(.06+.049*i,1.268,.241),(.024,.077,.016),.004)
box(graphite,(-.32,1.36,.019),(.173,.151,.384),.043)
optics(-.324,1.36,.213,.061)
cyl(ink,(.158,1.36,0),.163,.092)
cyl('ebb334',(.158,1.428,0),.141,.053)
joints=[(.158,1.466,0),(.391,1.847,0),(-.172,1.969,0),(-.384,1.799,0)]
for j,(p,q) in enumerate(zip(joints,joints[1:])):
    for s in side:
        tube('ffb53c' if j<2 else ivory,(*p[:2],s*.064),(*q[:2],s*.064),.054 if j<2 else .036)
    tube(graphite,p,q,.045)
for p in joints:
    cyl(ink,p,.081,.269,front,.013,32)
    for s in side:
        cyl(ivory,(*p[:2],s*.137),.059,.012,front)
        cyl(brass,(*p[:2],s*.147),.034,.012,front)
for s in side:
    a=(-.384+s*.084,1.719,0)
    tube(graphite,joints[-1],a,.019)
    tube(graphite,a,(-.384+s*.049,1.655,0),.019)
cable(red,[(.154,1.389,-.138),(.522,1.773,-.132),(.297,1.986,-.123),(-.188,1.982,-.114)],.012)


# Roller axles, drive belt teeth, arm actuators and a braided signal lead.
for s in side:
    for i in range(5):
        x=(i-2)*.193; h=1.045+.04*(abs(i-2)==2)
        for k in range(4):
            a=k*pi/2+.45
            cyl('e7bd75',(x+.054*sin(a),h+.054*cos(a),.03+s*.397),.006,.012,front,0,7)
    for k in range(5):
        a=k*pi/4
        box(graphite,(s*(.383+.108*sin(a)),1.065+.14*cos(a),.03+.27),(.049,.02,.178),.003,(0,s*a,0),steps=1)
    tube('b8dbdd',(.216,1.49,s*.135),(.363,1.78,s*.135),.015)
    tube(ink,(.216,1.49,s*.135),(.29,1.632,s*.135),.025)
    cable(graphite,[(.347,1.85,s*.089),(.143,1.965,s*.114),(-.126,1.994,s*.107)],.012)
    for p in joints:
        cyl(graphite,(*p[:2],s*.155),.017,.012,front,0,8)
for i in range(3):
    box('ffdf8c' if i==0 else led,(-.172+.042*i,1.268,.246),(.023,.013,.012),.003,steps=1)
    for j in range(4):
        box('68443b',(-.524+j*.025,.287+i*.18,.502),(.012,.023 if j%2 else .016,.003),0)
    tube(ink,(.524,.94,.33-i*.132),(.526,.94,.241-i*.132),.017)
    tube('a7b7bb',(.524,.94,.238-i*.132),(.524,.94,.133-i*.132),.007)
box(ink,(-.207,1.316,.107),(.106,.064,.099),.009)
for i in range(4):
    cyl(brass,(-.545,.948,.274-i*.173),.034,.073,n=12)
    cyl(ink,(-.545,.983,.274-i*.173),.023,.012,n=8)

# Lapstrake tender. Each strake has a hollow inner face, a bevelled lip and a
# rising sheer. No gaps between beams, including the narrow bow and stern.
start('Skiff',(0,0,4))
def hull(t,h,s,extra=0):
    beam=(1-abs(t)**2.2)*(.59+.295*h)+.028
    return (2.062*t, -.154+.743*h+.24*t*t, s*(beam+extra))

def strake(s,low,high,c,thickness,lip):
    vertices=[]
    faces=[]
    for i in range(41):
        t=i*.05-1
        for h,d in [(low,-thickness),(low,lip),(high,lip+.01),(high,-thickness)]:
            vertices.append(xyz(hull(t,h,s,d)))
        if i:
            for j in range(4):
                a=4*i+j
                b=4*i+(j+1)%4
                faces.append([a-4,b-4,b,a] if s>0 else [a,b,b-4,a-4])
    faces.extend([[0,3,2,1],[160,161,162,163]] if s>0 else [[1,2,3,0],[163,162,161,160]])
    mesh=bpy.data.meshes.new('Plank')
    mesh.from_pydata(vertices,[],[list(reversed(f)) for f in faces])
    mesh.update()
    obj=bpy.data.objects.new('Plank',mesh)
    group.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    part('Clinker plank',c,(0,0,0),.005,2)
for s in side:
    for j,c in enumerate([ink,oil,sea,'528f87',ivory,'ae562e','87422b']):
        strake(s,j/7,(j+1)/7+.006,c,.032,.007)
    strake(s,.962,1.028,amber,.069,.054)
    strake(s,.716,.745,gold,.009,.025)
    strake(s,.404,.428,brass,.009,.022)
    for i in range(-8,9):
        t=i*.106
        tube(wood,hull(t,.27,s,-.062),hull(t,.972,s,-.066),.031)
        cyl(brass,hull(t,.9,s,.02),.015,.023,front,0,10)
    tube(wood,(s*2.058,.058,0),(s*2.058,.863,0),.068)
    cyl(gold,(s*2.058,.858,0),.075,.03)
    ring(brass,(s*1.947,.826,0),.047,.013,front)
    # oars and leather grips
    tube(amber,(-1.34,.499,s*.125),(.97,.516,s*.295),.036)
    tube(leather,(-1.37,.499,s*.123),(-1.046,.501,s*.148),.043)
    box('ce7e3a',(1.17,.523,.315*s),(.667,.062,.176),.029,(0,0,-s*.08),name='Paddle')
    for x in [1.31,1.37]:
        box(cream,(x,.524,s*(.315+(x-1.17)*.08)),(.026,.067,.178),.006)
    ring(brass,(.42,.686,s*.869),.059,.012,across)
    cyl(brass,(.42,.633,s*.869),.026,.091)
for i in range(-4,5):
    box(wood if i%2 else 'b96a3c',(0,.122,.132*i),(3.78-.138*i*i,.063,.125),.011)
for x in (-1.034,0,1.034):
    width=1.015 if x else 1.411
    for s in side:
        box(leather,(x,.298,(width*.5-.106)*s),(.25,.29,.11),.015)
    box('eeb065',(x,.425,0),(.312,.079,width),.018,name='Thwart')
    for s in side:
        for t in side:
            cyl(brass,(x+.108*s,.464,(width*.5-.105)*t),.012,.009,n=10)
for i in range(4):
    ring('edc98a',(-1.52,.178+i*.039,0),.162+i*.006,.022)
cable('e8b879',[(-1.57,.293,.142),(-1.722,.404,0),(-1.859,.738,.039),(-1.94,.83,0)],.022)


# Close-range cabin pieces. Reuse the baked surfaces in multiple placements.
def sheet(name,c,rows,wrap=True):
    w=len(rows[0])
    faces=[]
    for i in range(len(rows)-1):
        for j in range(w-1+wrap):
            k=(j+1)%w
            faces.append((i*w+j,i*w+k,(i+1)*w+k,(i+1)*w+j))
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata([xyz(v) for row in rows for v in row],[],faces)
    mesh.shade_smooth()
    obj=bpy.data.objects.new(name,mesh)
    group.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    part(name,c,(0,0,0))

def radial(a,r,y):
    return Vector((r*sin(a),y,r*cos(a)))

def turned(name,c,profile,n=48,flute=0):
    angles=[i*pi*2/n for i in range(n)]
    sheet(name,c,[[radial(a,r+flute*cos(12*a),h) for a in angles] for r,h in profile])

start('Pendant',(0,0,-3))
turned('Enamel shade',oil,[(.065,.22),(.174,.12),(.262,.083),(.274,.085),
    (.276,.098),(.267,.106),(.22,.121),(.184,.142),(.149,.183),(.123,.232),(.097,.261),(.061,.268)])
turned('Reflector','ffcf75',[(.05,.196),(.132,.132),(.189,.098),(.264,.086)])
ring(brass,(0,.094,0),.274,.009)
ring(gold,(0,.108,0),.249,.0038)
for h,r,c in [(.262,.086,brass),(.28,.068,oil),(.323,.055,brass),(.34,.041,gold),(.756,.036,brass),(.785,.059,oil),(.813,.093,brass),(.844,.125,oil)]:
    cyl(c,(0,h,0),r,.039,n=32)
cyl(ink,(0,.59,0),.011,.7,bevel=0)
ring(brass,(0,.397,0),.04,.008,front)
ring(gold,(0,.453,0),.038,.007,across)
turned('Opaline globe','fff4ba',[(.021,-.188),(.057,-.174),(.096,-.14),(.114,-.099),
    (.123,-.043),(.124,.018),(.115,.091),(.089,.136),(.01,.16)],48)
turned('Globe shoe',oil,[(.001,-.229),(.042,-.217),(.058,-.195),(.079,-.184),(.087,-.158),(.081,-.146)])
for h,r in [(-.199,.053),(-.162,.085),(-.067,.131),(.061,.132)]:
    ring(brass,(0,h,0),r,.005)
for j in range(6):
    a=j*pi/3+.16
    cable('a36231',[radial(a,r,h) for r,h in [(.078,-.17),(.122,-.1),(.137,-.015),(.128,.083),(.109,.128)]],.006)
    cable(sea,[radial(a,r,h) for r,h in [(.24,.114),(.183,.145),(.119,.245),(.082,.266)]],.0037)

# Two related ceramics, each with a distinct plant silhouette. Blades and
# petals follow folded cross sections, with a curved midrib and tapered tips.
for tall in [True,False]:
    start('Lilies' if tall else 'Marigolds',(-2 if tall else 2,0,-3))
    glaze='387778' if tall else 'bc5a3b'
    border='fbd293' if tall else 'f69d62'
    turned('Saucer',glaze,[(0,.002),(.179,.002),(.202,.014),(.216,.048),(.213,.059),(.194,.06),(.173,.028),(0,.028)])
    turned('Fluted porcelain',glaze,[(.095,.025),(.151,.031),(.158,.077),(.194,.103),
        (.235,.187),(.244,.265),(.239,.318),(.218,.362),(.228,.389)],72,.004)
    for y,r,w,c in [(.053,.21,.004,border),(.082,.164,.006,brass),(.343,.228,.005,border),
        (.367,.224,.006,border),(.397,.231,.019,glaze),(.412,.229,.006,border)]:
        ring(c,(0,y,0),r,w)
    cyl('543127',(0,.379,0),.218,.019,n=40)
    for i in range(12):
        a=i*pi/6
        cable(border,[radial(a+da,r,y) for da,r,y in [(-.095,.236,.317),(0,.248,.281),(.095,.236,.317)]],.003)
        cyl('87412a',radial(a*3.4,.171,.386),.022,.018,bevel=.004,n=8)
    for i in range(23 if tall else 28):
        a=i*2.399
        spread=.265+.142*sin(i*1.67)
        h=(.42 if tall else .31)+.125*cos(1.67*i)
        fall=.269 if i%3==0 else .113
        w=(.072 if tall else .051)+.016*cos(i)
        blade=[]
        for j in range(11):
            t=j/10
            center=radial(a+.21*t,.06+spread*t**1.4,.386+h*t+fall*(sin(2.29*t)-t))
            blade.append([center+radial(a+pi/2+.44*t,(.002+w*sin(pi*t)**.79)*u,
                (.027*abs(u)**1.4+.007*u*sin(t*9+i))*sin(pi*t)) for u in [-1,-.48,0,.48,1]])
        sheet('Arching leaf',['346454','629640','8eae4b','467343','658538'][i%5],blade,False)
        if i%2==0:
            cable('aec055',[row[2]+Vector((0,.002,0)) for row in blade[1:-1:2]],.0026)
    for i in range(8 if tall else 12):
        a=2.4*i
        h=(1.18 if tall else .864)-.26*(i%5)/5
        r=.105+.196*(i%4)/4
        tip=radial(a,r,h)
        cable('59843d',[radial(a,.069,.376),radial(a+.16,r*.74,h*.74),tip],.0052)
        normal=radial(a,.83,.59+.36*sin(i)).normalized()
        q=Vector((0,1,0)).rotation_difference(normal)
        for j in range(6 if tall else 11):
            tone=(['ffca68','ffedb4','fff9d1','ffad46'] if tall else ['ff802d','ffb232','ffce61','ffea92'])[i%4]
            angle=j*pi*2/(6 if tall else 11)
            length=(.108 if tall else .075)*(.92+.09*cos(j))
            rows=[]
            for k in range(6):
                t=k/5
                w=.001+(.037 if tall else .023)*sin(pi*t)**.66
                lift=.047*sin(t*2.78) if tall else .034*t*t
                rows.append([tip+q@(radial(angle,t*length,lift+.009*u*u)+radial(angle+pi/2,w*u,0))
                    for u in [-1,-.44,0,.44,1]])
            sheet('Recurved petal',tone,rows,False)
        if tall:
            for j in range(4):
                v=tip+q@radial(j*pi/2,.018,.063)
                tube(gold,tip,v,.0022)
                cyl('ed8a27',v,.0058,.009,bevel=0,n=7)
        else:
            cyl('a64221',tip+normal*.019,.023,.023,xyz(normal).to_track_quat('Z','Y').to_euler(),.007,12)
            cyl('ffb335',tip+normal*.031,.015,.006,xyz(normal).to_track_quat('Z','Y').to_euler(),0,9)

# Save the original construction with editable modifiers and splines.
bpy.ops.object.select_all(action='DESELECT')
if '--export' not in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(__file__).with_suffix('.blend')),compress=True)

# Retain the original stations in the editable source only. The web interior
# streams their replacements from cabin-desk and cabin-capture.
for name in ('Computer', 'Scanner', 'Rover'):
    for obj in list(assets.pop(name).objects):
        bpy.data.objects.remove(obj, do_unlink=True)

finishes = {color: face for face, colors in (
    (1, (wood, amber, '58382a', 'ad6934', '432b28')),
    (2, (gold, brass, 'cba575')),
    (3, (graphite, 'accbd0', 'b8dbdd', 'a7b7bb', '84919a')),
    (4, ('256d87', '163855', '9adaae')),
    (5, (led, '6cf3e2', '59dbd3', 'ffdf8c')),
    (6, (ink, '293345')),
) for color in colors}

def bake(obj):
    # Deterministic, local ambient occlusion. The same baked colours are used
    # on mobile, without a full-screen ambient occlusion pass.
    mesh=obj.data
    tree=BVHTree.FromPolygons([v.co for v in mesh.vertices],[f.vertices[:] for f in mesh.polygons])
    samples=[]
    for i in range(16):
        z=(i+.5)/16
        r=sqrt(1-z*z)
        samples.append(Vector((r*cos(i*2.4),r*sin(i*2.4),z)))
    mesh.color_attributes.new(name="Color",type='BYTE_COLOR',domain='POINT')
    stock=mesh.attributes.new('_stock','FLOAT','POINT') if obj.name in ('Computer','Scanner','Rover') else None
    # Adding a POINT layer can invalidate other RNA layer handles.
    colors=mesh.color_attributes["Color"]
    paints=[None]*len(mesh.vertices)
    for f in mesh.polygons:
        mat=mesh.materials[f.material_index]
        rgb=mat.diffuse_color[:3]
        finish=finishes.get(mat.name,0)
        for index in f.vertices:
            paints[index]=rgb
            if stock is not None:
                stock.data[index].value=finish
    for i,v in enumerate(mesh.vertices):
        n=v.normal
        q=n.to_track_quat('Z','Y')
        p=v.co+.002*n
        occlusion=0
        for sample in samples:
            distance=tree.ray_cast(p,q@sample,.31)[3]
            if distance is not None:
                occlusion+=1-distance/.31
        shade=0 if obj.name=='Pendant' and min(paints[i])>.45 else occlusion/len(samples)
        r,g,b=paints[i]
        colors.data[i].color=(r*(1-.68*shade),g*(1-.74*shade),b*(1-.63*shade),1)
    if stock is not None:
        assert set(d.value for d in stock.data) <= set(range(7)), obj.name
        assert any(d.color[0] < .1 for d in colors.data), obj.name
    mesh.materials.clear()
    mesh.materials.append(flat)

flat=bpy.data.materials.new('Baked pigments')
for name,collection in assets.items():
    bpy.ops.object.select_all(action='DESELECT')
    parts=list(collection.objects)
    # The first item is not necessarily at the origin of the prop.
    origin={'Computer':(0,0,0),'Scanner':(3.6,0,0),'Rover':(-3.6,0,0),'Skiff':(0,0,4),
            'Pendant':(0,0,-3),'Lilies':(-2,0,-3),'Marigolds':(2,0,-3)}[name]
    for obj in parts:
        obj.select_set(True)
    bpy.context.view_layer.objects.active=parts[0]
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.join()
    obj=bpy.context.object
    obj.name=name
    bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
    bpy.context.scene.cursor.location=xyz(origin)
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    obj.location=(0,0,0)
    bake(obj)
    print(name,len(obj.data.vertices))
bpy.ops.export_scene.gltf(filepath=str(root/'public/models/bay-studio.glb'),export_format='GLB',
    export_vertex_color='ACTIVE',export_materials='EXPORT',export_texcoords=False,export_attributes=True)
