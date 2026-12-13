"""Dawn Bay studio, architectural study T0. Run only in a fresh background Blender.

blender -b --factory-startup --python-exit-code 1 -P assets/blender/cabin.py -- --save --render
The saved scene is unbaked. Only the review renders use the plan annotations.
"""
import argparse
from math import atan2, ceil, cos, hypot, pi, radians, sin, sqrt
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

if not bpy.app.background or bpy.data.filepath:
    raise RuntimeError("Start a new Blender background process with --factory-startup")
parser = argparse.ArgumentParser()
parser.add_argument("--save", action="store_true", help="Write the editable cabin.blend")
parser.add_argument("--render", action="store_true", help="Render the review cameras")
parser.add_argument("--draft", action="store_true", help="Half-size, low-sample review")
parser.add_argument("--views", nargs="+", choices=("porch", "hall", "plan", "window"))
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
root = Path(__file__).resolve().parents[2]
reviews = root / "docs/dawn-bay/reviews/cabin-t0"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.name = "曦光海湾  •  私人工作室  /  T0"
scene.unit_settings.system = 'METRIC'
scene.unit_settings.length_unit = 'METERS'

# Local Blender coordinates: X = u, Y = -v, Z = height above the 2.78 m terrain pad.
W, HALL, D = 8.4, 4.2, 4.1
DECK, TOE, STAIR, F = 7.9, 9.1, 3.6, .33
DOOR, SILL, RISE, RIDGE = 1.8, 4.10, 4.24, 7.16
SIDES = (-1, 1)
scene["web_origin_xyz"] = [11.9, 2.78, -21.7]
scene["web_mapping"] = "X=11.9+x, Y=2.78+z, Z=-21.7-y"
scene["study"] = "T0 only. Hide 04 for plan, 05 for empty rooms. No GLB."


def collection(label, color, parent=None):
    c = bpy.data.collections.new(label)
    (parent or scene.collection).children.link(c)
    c.color_tag = 'COLOR_0' + str(color)
    return c


base = collection("01  地坪 · 门廊 · 台阶", 3)
walls = collection("02  主厅 · 柱网与墙体", 2)
glass = collection("03  开口 · 固定落地玻璃", 5)
lid = collection("04  屋顶与上部结构  |  隐藏查看平面", 4)
gable = collection("山墙 · 半圆日出窗 · 鲸鱼", 3, lid)
truss = collection("挑高木梁 · 过梁", 2, lid)
roof = collection("蓝绿坡屋面 · 天窗", 5, lid)
shade = collection("西侧遮阳篷", 3, lid)
study = collection("05  尺度占位  |  非成品家具", 6)
west = collection("西翼 · 海景工位", 6, study)
lounge = collection("主厅 · 起居", 6, study)
east = collection("东翼 · 阳光书房", 6, study)
chairs = collection("门廊 · 藤椅与茶桌占位", 6, study)
stage = collection("06  预览用底板 · 灯光 · 相机", 8)
measure = collection("07  平面尺寸  |  m", 7)
measure.hide_render = True


def rgb(code):
    return tuple(((i / 255 + .055) / 1.055) ** 2.4 for i in bytes.fromhex(code)) + (1,)


def material(name, code, roughness=.6, glow=0, clear=0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = rgb(code)
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    bsdf = nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = rgb(code)
    bsdf.inputs['Roughness'].default_value = roughness
    if glow:
        bsdf.inputs['Emission Color'].default_value = rgb(code)
        bsdf.inputs['Emission Strength'].default_value = glow
    if clear:
        # A thin transparent sheet keeps the study windows readable in both directions.
        transmit = nodes.new('ShaderNodeBsdfTransparent')
        mix = nodes.new('ShaderNodeMixShader')
        transmit.location = (-260, 360)
        mix.location = (340, 300)
        mix.inputs[0].default_value = clear
        links.new(bsdf.outputs[0], mix.inputs[1])
        links.new(transmit.outputs[0], mix.inputs[2])
        links.new(mix.outputs[0], nodes.get('Material Output').inputs['Surface'])
        m.diffuse_color = (*rgb(code)[:3], .16)
    return m


oak = material("梁柱  |  Cedar", "985432")
honey = material("木缘  |  Honey", "D79052")
floor = material("室内地坪  |  Ash", "E5B47D")
deck = material("门廊  |  Larch", "CE8851")
soffit = material("檐底  |  Pine", "C67C46")
cream = material("内墙  |  Linen", "F5E0B8")
chalk = material("布篷  |  Canvas", "FFF0D2")
slate = material("坡屋面  |  Ocean", "24556A", .45)
frame = material("窗框  |  Petrol", "183B46", .44)
trim = material("深木  |  Walnut", "673621")
stone = material("基座  |  Stone", "AA9683")
pane = material("固定玻璃  |  Sky", "81C7D8", .16, clear=.9)
amber = material("日出扇窗  |  Dawn", "FFB540", .34, glow=1.2, clear=.12)
sunlit = material("日出中心  |  Sun", "FFE991", .34, glow=2.8, clear=.07)
ocean = material("陈设  |  Bay", "397573")
saffron = material("陈设  |  Sunrise", "F8A138")
clay = material("陈设  |  Clay", "B95135")
ground = material("展台  |  Mist", "ABC9D4")


def link(c, name, data, p, mat=None):
    o = bpy.data.objects.new(name, data)
    c.objects.link(o)
    o.location = p
    if mat:
        data.materials.append(mat)
        if mat == pane:
            o.display_type = 'WIRE'
    return o


def solid(c, name, mat, p, verts, faces, radius=.012):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.update()
    o = link(c, name, data, p, mat)
    if radius:
        mod = o.modifiers.new("Soft edges", 'BEVEL')
        mod.width, mod.segments, mod.harden_normals = radius, 3, True
        o.modifiers.new("Face normals", 'WEIGHTED_NORMAL')
    return o


def box(c, name, mat, p, size, r=.012, rot=(0, 0, 0)):
    x, y, z = (s / 2 for s in size)
    assert min(x, y, z) > 0, (name, size)
    verts = [(a*x, b*y, h*z) for h in SIDES for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))]
    o = solid(c, name, mat, p, verts, [(3,2,1,0), (4,5,6,7), (0,1,5,4),
              (1,2,6,5), (2,3,7,6), (3,0,4,7)], min(r, .44*min(x, y, z)))
    o.rotation_euler = rot
    return o


def span(c, name, mat, a, b, width, depth=None, r=.01):
    delta = Vector(b) - Vector(a)
    o = box(c, name, mat, (Vector(a)+Vector(b))*.5, (width, depth or width, delta.length), r)
    o.rotation_euler = delta.to_track_quat('Z', 'Y').to_euler()
    return o


def profile(c, name, mat, p, points, thickness, r=.006, horizontal=False):
    # A closed 2D outline extruded in depth, or in height for footprint studies.
    n = len(points)
    if sum(a*d-b*e for (a,b),(e,d) in zip(points, points[1:]+points[:1])) < 0:
        points = points[::-1]
    verts = [(x,t,z) for t in (-thickness/2, thickness/2) for x,z in points]
    if horizontal:
        verts = [(x,z,-t) for x,t,z in verts]
    faces = [list(range(n)), list(range(2*n-1, n-1, -1))]
    faces.extend((i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n))
    return solid(c, name, mat, p, verts, faces, r)


def arc(radius, a=0, b=pi, n=48):
    return [(radius*cos(a+(b-a)*i/n), radius*sin(a+(b-a)*i/n)) for i in range(n+1)]


def label(c, name, value, mat, p, size, angle=(0,0,0)):
    data = bpy.data.curves.new(name, 'FONT')
    data.body, data.size, data.space_character = value, size, 1.13
    data.extrude, data.bevel_depth = .012, .002
    data.align_x = data.align_y = 'CENTER'
    o = link(c, name, data, p, mat)
    o.rotation_euler = angle
    return o


# One continuous level connects inside and out. Treads rise from the approach pad.
box(base, "基础  16.8 × 8.2", stone, (0,0,.115), (2*W,2*D,.23))
box(base, "室内  +0.33", floor, (0,0,F-.05), (2*W,2*D,.1))
box(base, "门廊基座", trim, (0,-6,.155), (16.66,3.72,.21))
platform = box(base, "门廊  16.8 × 3.8", deck, (0,-(DECK+D)/2,F-.04), (2*W,DECK-D,.08))
steps = []
for i in range(3):
    height = F*(i+1)/3
    depth = (TOE-DECK)/3
    steps.append(box(base, f"踏步 {i+1}  +{height:.2f}", deck, (0,-TOE+(i+.5)*depth,height/2),
                     (2*STAIR, depth, height), .018))
    steps[-1].data.materials.append(oak)
    for face in steps[-1].data.polygons:
        if face.normal.z < .5:
            face.material_index = 1
for s in SIDES:
    for y in (-4.35, -6.05, -7.75):
        box(base, "侧栏立柱", oak, (8.29*s,y,.82), (.12,.12,.98))
    for z in (.58,1.31):
        box(base, "侧栏", honey, (8.29*s,-6.05,z), (.135,3.55,.087))

# A clear front door, transparent bays and two full-height west/east window walls.
# Structural posts line up with the intersections of the three roof volumes.
for s in SIDES:
    for x in (s*HALL, s*(W-.10)):
        h = 4.00 if abs(x) == HALL else 2.97
        for y in (-4,0,4):
            box(walls, "主木柱" if h == 4 else "翼柱", oak, (x,y,(h+F)/2), (.20,.20,h-F))
    box(walls, "入口门柱", oak, (s*(DOOR+.10),-4,1.92), (.20,.20,3.18))
    box(truss, "上缘系梁", oak, (s*HALL,0,3.87), (.22,8.6,.27))
    box(truss, "侧窗过梁", oak, (s*8.30,0,2.967), (.20,8.20,.18))
    box(glass, "主厅前窗", pane, (s*3.05,-4,1.92), (2.1,.018,3.16), 0)
    box(glass, "固定窗竖梃", frame, (s*3.05,-4,1.92), (.055,.09,3.16))
    box(glass, "主厅窗底", frame, (s*3.05,-4,.377), (2.1,.10,.094))
    # No track or movable door leaves. The frame stays at the outer edge of the room.
    for y in (-2,2):
        box(glass, "海景窗" if s < 0 else "书房侧窗", pane, (s*8.30,y,1.61), (.018,3.8,2.54), 0)
        box(glass, "侧窗竖梃", frame, (s*8.30,y,1.61), (.09,.065,2.54))
        box(glass, "侧窗底", frame, (s*8.30,y,.377), (.10,3.8,.094))
    for y in (-4,4):
        if y == 4 and s < 0:
            box(walls, "工作区背墙", cream, (-6.25,4,1.61), (3.9,.16,2.56))
        else:
            box(glass, "翼面落地窗", pane, (s*6.25,y,1.61), (3.9,.018,2.54), 0)
            # Leave the entire view from the desk to both chair positions unobstructed.
            for x in ((5.6,6.9) if s > 0 else ()):
                box(glass, "翼面竖梃", frame, (s*x,y,1.61), (.06,.09,2.54))
            box(glass, "翼面窗底", frame, (s*6.25,y,.377), (3.9,.10,.094))
        box(truss, "翼面过梁", oak, (s*6.25,y,2.967), (4,.20,.18))
        profile(truss, "翼面坡顶收口", soffit, (0,y,0),
                [(4.25*s,3.04),(8.33*s,3.04),(4.25*s,3.86)], .145)
box(walls, "主墙", cream, (0,4,2.25), (8.20,.18,3.84))
box(truss, "入口门楣", oak, (0,-4,3.805), (8.52,.245,.61))

# The fanlight is an actual opening in the triangular gable. The radial bars,
# warm glazing and centre can be moved independently in the saved scene.
pitch = (RIDGE-RISE)/HALL
radius = 2.03
fan = arc(radius)
gable_top = [(HALL,4.11), (0,RIDGE-.13), (-HALL,4.11)]
profile(gable, "正山墙开洞", soffit, (0,-4,0),
        [(x,SILL+z) for x,z in fan[::-1]] + gable_top, .15)
profile(gable, "后山墙", honey, (0,4,0), gable_top, .15)
profile(gable, "日出窗玻璃", amber, (0,-4,SILL), fan, .04, 0)
profile(gable, "日轮", sunlit, (0,-4.065,SILL), arc(.52), .08)
for r, w in ((radius,.1),(.52,.061)):
    profile(gable, "半圆窗框", trim, (0,-4,SILL), arc(r+w/2)+arc(r-w/2)[::-1], .24)
for i in range(1,10):
    x, z = cos(pi*i/10), sin(pi*i/10)
    span(gable, "扇窗放射梃", trim, (.52*x,-4,SILL+.52*z), (radius*x,-4,SILL+radius*z), .053,.15)
box(gable, "半圆窗底槛", trim, (0,-4,SILL), (4.35,.28,.075))
label(gable, "标识尺度  |  可编辑", "AY  ·  AO YUE", chalk, (0,-4.14,3.80), .43, (pi/2,0,0))

# A single simplified weather-vane silhouette, facing the sea.
box(gable, "风向标基座", frame, (0,-4.05,7.64), (.075,.075,.84))
box(gable, "方向杆", honey, (0,-4.05,7.68), (1.76,.065,.061))
profile(gable, "箭头", saffron, (0,-4.05,7.68), [(-1,0),(-.75,-.10),(-.75,.10)], .07)
whale = [(-.89,.04),(-.85,.17),(-.75,.26),(-.55,.32),(-.3,.32),(-.05,.27),
         (.27,.16),(.42,.141),(.55,.204),(.63,.337),(.49,.39),(.38,.51),
         (.36,.61),(.54,.59),(.66,.53),(.72,.48),(.84,.56),(1.03,.60),
         (.99,.47),(.89,.365),(.75,.32),(.64,.12),(.49,-.022),(.28,-.11),
         (-.02,-.171),(-.30,-.19),(-.58,-.16),(-.77,-.103),(-.86,-.04)]
profile(gable, "鲸鱼剪影", frame, (0,-4.05,7.99), whale, .085, .01)


def pitch_panel(c, name, mat, x1, x2, y1, y2, slope, offset, thickness, z_offset=0):
    cx = (x1+x2)*.5
    box(c, name, mat, (cx, (y1+y2)*.5, offset+slope*cx+z_offset),
        (abs(x2-x1)*sqrt(1+slope*slope), y2-y1, thickness), .009, (0,-atan2(slope,1),0))


def slope_roof(s, main, skylight):
    start, end = (0,4.56) if main else (4.2,8.92)
    m, b = (-s*pitch, RIDGE) if main else (-s*.20,4.78)
    y0,y1 = (-4.92,4.62) if main else (-4.67,4.55)

    def panel(c, name, mat, a, e, y, t, h, lift=0):
        pitch_panel(c,name,mat,s*a,s*e,y,t,m,b,h,lift)

    if skylight:
        a,e = (1.70,3.53) if main else (5.06,6.55)
        p,q = -2.68,2.68
        cuts = [(start,a,y0,y1),(e,end,y0,y1),(a,e,y0,p),(a,e,q,y1)]
        panel(roof,"天窗玻璃",pane,a,e,p,q,.034,.066)
        for u in (a,e):
            panel(roof,"天窗边框",frame,u-.045,u+.045,p-.05,q+.05,.205,.035)
        for j in range(5):
            y = p+(q-p)*j/4
            panel(roof,"天窗横框",frame,a,e,y-.046,y+.046,.185,.035)
    else:
        cuts = [(start,end,y0,y1)]
    for a,e,p,q in cuts:
        panel(roof,"坡顶内衬",soffit,a,e,p,q,.16)
        panel(roof,"屋面",slate,a,e,p,q,.066,.136)
    for y in (y0,y1):
        panel(roof,"封檐",slate,start,end,y-.08,y+.08,.22,.042)
        panel(roof,"山墙檐边",oak,start,end,y-.046,y+.046,.148,-.13)
    panel(roof,"侧檐",slate,end-.035,end+.085,y0-.07,y1+.07,.26,.014)
    for y in (-4,0,4):
        panel(truss,"斜梁",oak,start,end,y-.11,y+.11,.205,-.205)


for s in SIDES:
    slope_roof(s, True, s == -1)
    slope_roof(s, False, s == 1)
    for y in (-4,0,4):
        span(truss, "梁下斜撑", oak, (s*4.2,y,3.05),(s*3.21,y,3.82),.15,.16)
    span(truss,"中榀斜撑",oak,(s*1.28,0,4.03),(s*2.48,0,5.16),.17,.17)
box(truss, "中榀拉梁", oak, (0,0,3.91), (8.50,.23,.27))
box(truss, "后拉梁", oak, (0,3.88,3.91), (8.50,.22,.27))
box(truss, "中柱", oak, (0,0,5.37), (.20,.21,2.75))
box(truss, "屋脊木梁", oak, (0,0,6.80), (.25,9.26,.34))
box(roof, "屋脊", slate, (0,-.15,7.282), (.235,9.82,.19))
for x in (-8.29,-4.22):
    box(shade, "篷柱", oak, (x,-7.24,1.48), (.109,.109,2.30))
    span(shade,"篷边",honey,(x,-7.30,2.62),(x,-4.17,3.04),.11)
box(shade, "篷前梁", honey, (-6.255,-7.24,2.61), (4.25,.12,.129))
box(shade, "遮阳篷体块", chalk, (-6.255,-5.80,2.88), (4.20,3.252,.068), .01, (.134,0,0))

# Low-detail proxies, grouped so the building can be inspected without furniture.
def mass(c, title, mat, x, y, w, d, h, lift=0, r=.045):
    return box(c,title,mat,(x,y,F+lift+h/2),(w,d,h),r)


mass(west,"临窗桌面",honey,-7.46,.81,1.03,4.83,.095,.69)
for y in (-1.30,2.89):
    mass(west,"支承体",oak,-7.46,y,.91,.56,.69)
mass(west,"工作屏幕",frame,-7.62,.7,.111,1.52,.83,.91)
mass(west,"屏幕底座",frame,-7.62,.7,.28,.27,.13,.78)
mass(west,"工位座椅",ocean,-6.36,.70,.66,.72,.47)
mass(west,"工位靠背",ocean,-6.08,.70,.15,.72,.56,.44)
mass(west,"设备区预留",oak,-5.69,3.40,2.24,.76,.92)
mass(lounge,"地毯范围",clay,0,1.10,5.37,3.54,.022)
mass(lounge,"沙发座",ocean,0,2.98,3.69,1.13,.47,0,.12)
mass(lounge,"沙发靠背",ocean,0,3.45,3.69,.29,.65,.42,.102)
for s in SIDES:
    mass(lounge,"沙发扶手",ocean,s*1.73,2.93,.26,1,.38,.38,.09)
    mass(lounge,"书架体块",oak,s*3.22,3.56,1.27,.59,2.72)
mass(lounge,"茶桌",honey,0,1.27,2.2,.88,.40,.022,.08)
mass(lounge,"海湾地图预留",trim,0,3.85,4.46,.095,1.87,1.38)
mass(lounge,"地图画幅占位",ocean,0,3.786,4.23,.04,1.66,1.485)
mass(east,"窗边坐榻",ocean,7.54,.62,1.08,5.54,.51,0,.112)
mass(east,"转角坐榻",ocean,5.84,3.31,2.32,1.01,.51,0,.10)
mass(east,"手记桌面",honey,5.89,.79,1.22,1.84,.51)
mass(east,"手记位置",chalk,5.86,.82,.49,.77,.083,.51)


def round_mass(c, name, mat, x,y,z,r,h):
    return profile(c,name,mat,(x,y,z),arc(r,0,2*pi,40)[:-1],h,.023,True)


for name,x,y,angle,color in (("A  重建对象预留",-5.16,-6.1,1.35,saffron),
                             ("B  同伴座位",-7.29,-6.03,-.74,cream)):
    round_mass(chairs,name,chalk,x,y,F+.24,.50,.47)
    shell = arc(.549,.04,pi-.04)+arc(.45,.04,pi-.04)[::-1]
    back = profile(chairs,name+"  靠背",color,(x,y,F+.64),shell,.66,.022,True)
    back.rotation_euler.z = -angle
round_mass(chairs,"茶几",honey,-6.21,-6.85,F+.20,.44,.40)

# Dimension chains belong to the plan view only. End ticks are aligned to the
# exterior faces, not to the projection of the eaves.
ink = material("尺寸标注  |  Ink", "142F3C")
ink_nodes = ink.node_tree.nodes
flat = ink_nodes.new("ShaderNodeEmission")
flat.inputs['Color'].default_value = rgb("142F3C")
ink.node_tree.links.new(flat.outputs[0],ink_nodes.get('Material Output').inputs['Surface'])
ticks = set()


def dim(a,b,offset,value):
    v = Vector(b)-Vector(a)
    side = Vector((-v.y,v.x,0)).normalized()
    a,b = Vector(a),Vector(b)
    half = side*.115
    span(measure,"Dimension",ink,a,b,.021,r=0)
    for point in (a,b):
        if tuple(point) not in ticks:
            span(measure,"Tick",ink,point-half,point+half,.026,r=0)
            ticks.add(tuple(point))
    label(measure,"m",value,ink,(a+b)/2 + side*offset,.34,(0,0,atan2(v.y,v.x)))


dim((-W,5.48,.04),(W,5.48,.04),.22,"16.80 m")
for x,t in ((-W,-HALL),(-HALL,HALL),(HALL,W)):
    dim((x,4.67,.04),(t,4.67,.04),.22,f"{t-x:.2f}")
for y,t in ((-D,D),(-DECK,-D),(-TOE,-DECK)):
    dim((9.10,y,.04),(9.10,t,.04),-.28,f"{t-y:.2f}")
dim((-STAIR,-9.54,.04),(STAIR,-9.54,.04),-.26,"7.20")

# All cameras use the same model. No proxy sea, vegetation or web terrain.
board = box(stage, "预览地面", ground, (0,0,-.07), (2000,2000,.14), 0)
scene.world = bpy.data.worlds.new("Light • coastal study")
scene.world.use_nodes = True
env = scene.world.node_tree.nodes['Background']
env.inputs[0].default_value = (.57,.78,1,1)
env.inputs[1].default_value = .66


def look(obj, target):
    obj.rotation_euler = (Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()


def light(name,kind,location,target,color,energy,size):
    data = bpy.data.lights.new(name, kind)
    o = link(stage, name, data, location)
    data.energy,data.color = energy,color
    if kind == 'SUN':
        data.angle = radians(size)
    else:
        data.shape = 'DISK'
        data.size = size
    look(o,target)
    return o


daylight = (-14,-4.5,9)
sun = light("西南阳光",'SUN',daylight,(0,0,0),(1,.798,.61),5.5,5)
light("主厅漫反射",'AREA',(0,-1,4.9),(0,1.5,0),(1,.90,.78),280,5)
light("西侧补光",'AREA',(-10,-8,8),(0,1,2),(1,.87,.68),620,8)
light("右翼补光",'AREA',(9,-8,6),(3,-1,2),(.78,.92,1),560,7)


def camera(title, p, target, lens):
    data = bpy.data.cameras.new(title)
    o = link(stage,title,data,p)
    look(o,target)
    if lens < 0:
        data.type,data.ortho_scale = 'ORTHO',-lens
    else:
        data.lens = lens
    data.clip_start, data.clip_end = .04,300
    return o


views = {
    "porch": camera("A  门廊与立面",(-10.3,-32.5,8.7),(-.27,-1.76,3.32),49),
    "hall": camera("B  入口看主厅",(.18,-4.38,1.91),(0,2.2,2.82),13.25),
    "plan": camera("C  尺寸平面",(0,-2.05,30),(0,-2.05,0),-21.05),
    "window": camera("D  工位看门廊",(-5.48,2.22,1.86),(-8.31,-4.31,1.37),22)
}
scene.camera = views["porch"]
scene.render.engine = 'CYCLES'
scene.cycles.samples = 32
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 6
scene.cycles.transparent_max_bounces = 12
scene.render.resolution_x,scene.render.resolution_y = 1920,1152
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'

for o in [*stage.objects,*measure.objects]:
    o.hide_set(True)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type != 'VIEW_3D':
            continue
        space = area.spaces.active
        space.overlay.show_overlays = False
        space.shading.color_type = 'MATERIAL'
        if space.shading.type == 'SOLID' and space.shading.light == 'STUDIO':
            space.shading.studio_light = 'paint.sl'
        space.shading.show_cavity = True
        space.shading.cavity_type = 'BOTH'
        space.shading.show_shadows = True
        rv = space.region_3d
        rv.view_location = (0,-1.65,3.0)
        rv.view_distance = 30
        rv.view_rotation = (Vector((0,-1.65,3))-Vector((-14,-32,13))).to_track_quat('-Z','Y')
        rv.view_perspective = 'PERSP'


def bounds(objects):
    points = [o.matrix_world @ Vector(v) for o in objects for v in o.bound_box]
    return tuple(round(f(p[k] for p in points),4) for k in range(3) for f in (min,max))


bpy.context.view_layer.update()
assert bounds([platform]) == (-8.4,8.4,-7.9,-4.1,.25,.33)
assert bounds(steps) == (-3.6,3.6,-9.1,-7.9,0,.33)
assert bounds(walls.objects)[:4] == (-8.4,8.4,-4.1,4.1)


def verify_routes():
    # Conservative box check against unbaked geometry, using Ray's 0.63 m radius.
    # Pass through the centre, branch toward the desk, journal and porch seat.
    paths = [[(0,-9.1),(0,-.1)], [(0,-2),(-5.58,-2),(-5.58,-.7)],
             [(0,-2),(5.89,-2),(5.89,-1)], [(0,-5.3),(-3.55,-5.3),(-3.55,-6.10)]]
    obstacles = {}
    for c in (walls,glass,shade,study):
        for o in c.all_objects:
            a,b,d,e,bottom,top = bounds([o])
            if top > F+.03 and bottom < F+1.9:
                obstacles[o.name] = (a,b,d,e)
    for route in paths:
        for (x,y),(u,v) in zip(route,route[1:]):
            count = ceil(hypot(u-x,v-y)/.05)
            for i in range(count+1):
                px,py = x+(u-x)*i/count, y+(v-y)*i/count
                for name,(a,b,d,e) in obstacles.items():
                    clearance = hypot(max(a-px,px-b,0),max(d-py,py-e,0))
                    assert clearance >= .63, (name,px,py,clearance)


def verify_views():
    # Test the desk-to-chair sightlines and two west-facing views at seated height.
    # Stop at the building perimeter. Site planting and terrain are separate.
    solids = []
    for c in (base,walls,glass,lid,west,lounge,east):
        for o in c.all_objects:
            if o.type != 'MESH' or o.active_material == pane:
                continue
            points = [o.matrix_world @ p.co for p in o.data.vertices]
            tree = BVHTree.FromPolygons(points,[face.vertices[:] for face in o.data.polygons])
            solids.append((o.name,tree))
    for a,b in [((-6.36,.7,1.58),(-5.16,-6.1,1.04)),
                ((-6.36,.7,1.58),(-7.29,-6.03,1.04)),
                ((-6.36,.7,1.58),(-9.1,-2.15,1.58)),
                ((-5.16,-6.1,1.54),(-9.1,-6.98,1.54))]:
        delta = Vector(b)-Vector(a)
        for name,tree in solids:
            assert tree.ray_cast(Vector(a),delta.normalized(),delta.length)[0] is None, (a,b,name)


verify_routes()
verify_views()
print("Cabin T0",len(scene.objects),"objects. Envelope, deck, stairs, routes and sightlines OK.", flush=True)
if args.save:
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(__file__).with_suffix(".blend")),compress=True)

if args.render:
    # Hardware selection is transient and never written to user preferences.
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for api in ("OPTIX","CUDA","HIP","METAL"):
        try:
            prefs.compute_device_type = api
        except TypeError:
            continue
        prefs.refresh_devices()
        if any(d.type == api for d in prefs.devices):
            for d in prefs.devices:
                d.use = d.type == api
            scene.cycles.device = 'GPU'
            break
    if args.draft:
        scene.cycles.samples = 5
        scene.render.resolution_percentage = 50
    reviews.mkdir(parents=True,exist_ok=True)
    for key in args.views or views:
        plan = key == "plan"
        scene.camera = views[key]
        lid.hide_render = plan
        measure.hide_render = not plan
        sun.location = (-2,-1,20) if plan else daylight
        look(sun,(0,0,0))
        scene.render.resolution_y = 1536 if plan else 1152
        scene.render.filepath = str(reviews/(key+".png"))
        print("Review:",key,flush=True)
        bpy.ops.render.render(write_still=True)
