"""Dawn Bay studio, architectural shell T1. Run only in a fresh background Blender.

blender -b --factory-startup --python-exit-code 1 -P assets/blender/cabin.py -- --save --export --render
The saved scene is unbaked. Only the review renders use the plan annotations.
"""
import argparse
from math import atan2, ceil, cos, hypot, pi, radians, sin, sqrt
from pathlib import Path
from runpy import run_path
import sys

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

if not bpy.app.background or bpy.data.filepath:
    raise RuntimeError("Start a new Blender background process with --factory-startup")
parser = argparse.ArgumentParser()
parser.add_argument("--save", action="store_true", help="Write the editable cabin.blend")
parser.add_argument("--export", action="store_true", help="Write the merged Y-up bay-cabin.glb")
parser.add_argument("--render", action="store_true", help="Render the review cameras")
parser.add_argument("--draft", action="store_true", help="Half-size, low-sample review")
parser.add_argument("--views", nargs="+", choices=("porch", "hall", "plan", "window", "coast", "passage", "front", "entry", "deck", "seated", "standing", "approach", "broadside", "veranda"))
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
root = Path(__file__).resolve().parents[2]
reviews = root / "docs/dawn-bay/reviews/cabin-t1/coastal"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.name = "曦光海湾  •  私人工作室  /  T1"
scene.unit_settings.system = 'METRIC'
scene.unit_settings.length_unit = 'METERS'

# Local Blender coordinates: X = u, Y = -v, Z = height above the 2.78 m terrain pad.
# T0 revision, shared site dimensions in (u, v) metres. Front is +v.
# Enlarged floor u[-8.4, 18.8] v[-10.5, 7.9]. Indoor footprint 22.4 x 16.0.
# Main hall + west workstation u[-3.6, 11.6]. Sun room u[11.6, 18.8].
SEA, WEST, DIVIDE, EAST = -8.4, -3.6, 11.6, 18.8
CENTER, HALL = (WEST+DIVIDE)/2, (DIVIDE-WEST)/2
BACK, FRONT, DECK, TOE, F = -10.5, 5.5, 7.9, 9.1, .33
STAIR_L, STAIR_R = -.4, EAST
MAIN_DOOR = (CENTER, FRONT, 3.6)            # u=4.0, v=5.5, world XZ (15.9, -16.2)
SIDE_DOOR = (WEST, (BACK+FRONT)/2, 2.4)    # u=-3.6, v=-2.5, world XZ (8.3, -24.2)
DOOR, SILL = MAIN_DOOR[2]/2, 5.84
SIDES = (-1, 1)
# Both gable ends share the same peak. At the glazing line the west roof
# eases into a shallower veranda pitch without an upstand or separate ridge.
RIDGE = 5.82 + HALL*(2.2/4.2)
pitch = 2.2/4.2 - .90/12.975
RISE = RIDGE - HALL*pitch
deck_pitch = .268


def main_z(x):
    return RISE+(x-WEST)*deck_pitch if x < WEST else RIDGE-abs(x-CENTER)*pitch


eave_x = -8.16
seat_z = main_z(eave_x)-.32
portal_half = 4.99
portal_y = -FRONT-.32
crown_y = -DECK+.03
scene["web_origin_xyz"] = [11.9, 2.78, -21.7]
scene["web_mapping"] = "X=11.9+x, Y=2.78+z, Z=-21.7-y"
scene["study"] = "T1 shell. Hide 04 for plan, 05 for empty rooms. GLB contains only 01–04."


def collection(label, color, parent=None):
    c = bpy.data.collections.new(label)
    (parent or scene.collection).children.link(c)
    c.color_tag = 'COLOR_0' + str(color)
    return c


base = collection("01  地坪 · 门廊 · 台阶", 3)
walls = collection("02  主厅 · 柱网与墙体", 2)
glass = collection("03  开口 · 落地窗与侧门", 5)
lid = collection("04  屋顶与上部结构  |  隐藏查看平面", 4)
gable = collection("山墙 · 半圆日出窗 · 鲸鱼", 3, lid)
truss = collection("挑高木梁 · 过梁", 2, lid)
roof = collection("蓝绿坡屋面 · 天窗", 5, lid)
eaves = collection("西侧通长屋檐 · 檐梁与斜撑", 3, lid)
study = collection("05  尺度占位  |  非成品家具", 6)
west = collection("主厅西侧 · 海景工位", 6, study)
lounge = collection("主厅 · 起居", 6, study)
east = collection("东翼 · 阳光书房", 6, study)
chairs = collection("露台 · 藤椅与茶桌占位", 6, study)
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


oak = material("梁柱  |  Cedar", "92583A")
honey = material("木缘  |  Honey", "D3A16A")
floor = material("室内地坪  |  Ash", "E5B47D")
deck = material("门廊  |  Larch", "C99361")
soffit = material("檐底  |  Pine", "BE8252")
cream = material("内墙  |  Linen", "F5E0B8")
chalk = material("占位  |  Canvas", "FFF0D2")
slate = material("坡屋面  |  Ocean", "29475B", .45)
frame = material("窗框  |  Petrol", "213C45", .44)
trim = material("深木  |  Walnut", "673621")
stone = material("基座  |  Stone", "C6B397")
pane = material("固定玻璃  |  Sky", "81C7D8", .16, clear=.9)
sunlit = material("日出中心  |  Sun", "FFE991", .34, glow=2.8, clear=.07)
sunlit["surface"] = "Glow"
ocean = material("陈设  |  Bay", "397573")
saffron = material("陈设  |  Sunrise", "F8A138")
clay = material("陈设  |  Clay", "B95135")
ground = material("展台  |  Mist", "ABC9D4")
brass = material("金具  |  Brass", "F3B454", .32)
brass["surface"] = "Metal"
iron = material("锻铁  |  Iron", "253C44", .4)
iron["surface"] = "Metal"
lamp = material("门灯  |  Amber", "FFCC71", .33, glow=3.3)
lamp["surface"] = "Glow"
for m in (brass, iron):
    m.node_tree.nodes["Principled BSDF"].inputs["Metallic"].default_value = .38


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


# The deck stays level over the linear cut. The separate underside framing can
# be isolated from the railing and floor surfaces in the Outliner.
def ground_z(u):
    return min(0, max(-.96, -.96 + .2*(u-SEA)))


def slab(name, mat, u0, u1, v0, v1, bottom, top):
    return box(base, name, mat, ((u0+u1)/2,-(v0+v1)/2,(top+bottom)/2),
               (u1-u0,v1-v0,top-bottom))


slab("室内基础", stone, WEST,EAST,BACK,FRONT,0,.23)
inside = slab("室内  22.4 × 16",floor,WEST,EAST,BACK,FRONT,.23,F)
slab("前廊基座", trim, WEST,EAST-.04,FRONT,DECK-.04,0,.25)
platform = slab("前廊  22.4 × 2.4",deck,WEST,EAST,FRONT,DECK,.25,F)
terrace = slab("架空露台  4.8 × 18.4",deck,SEA,WEST,BACK,DECK,.25,F)
steps = []
for i in range(3):
    depth = (TOE-DECK)/3
    step = slab(f"踏步 {i+1}", deck, STAIR_L,STAIR_R,TOE-(i+1)*depth,TOE-i*depth,0,F*(i+1)/3)
    steps.append(step)
    step.data.materials.append(oak)
    for face in step.data.polygons:
        if face.normal.z < .5:
            face.material_index = 1

supports = collection("坡地 · 石脚与木构架",2,base)
rails = collection("西缘篱笆 · 两端回栏",3,base)
post_rows = [-BACK-.2-2*i for i in range(10)]
feet = []
for x in (eave_x,-6.12):
    soil = ground_z(x)
    box(supports,"通长承梁",trim,(x,1.3,.015),(.216,18.34,.19))
    for i,y in enumerate(post_rows):
        feet.append(box(supports,"石柱脚",stone,(x,y,soil+.044),(.396,.396,.244),.025))
        low,high = soil+.166,-.08
        box(supports,"架空木柱",oak,(x,y,(low+high)/2),(.218,.218,high-low))
        if x < -8:
            for sign in SIDES:
                if 0 <= i-sign < len(post_rows):
                    span(supports,"纵向斜撑",honey,(x,y,low+.085),(x,y+.84*sign,-.028),.126)
            span(supports,"横向斜撑",oak,(x,y,low+.08),(x+.88,y,.163),.126)
box(supports,"靠墙托梁",trim,(-3.71,1.3,.049),(.22,18.34,.122))
for i in range(28):
    box(supports,"横向搁栅",oak,(-6,post_rows[0]-i*18/27,.18),(4.76,.124,.14))
box(supports,"临海封边",oak,(-8.35,1.30,.18),(.1,18.4,.14))
for y in (-BACK-.07,-DECK+.07):
    box(supports,"端梁",oak,(-6,y,.18),(4.7,.125,.14))


def fence(points):
    for x,y in points:
        if x == eave_x and y in post_rows[::2]:
            box(rails,"临海檐柱",oak,(x,y,(F+seat_z-.236)/2),(.195,.195,seat_z-.236-F))
        else:
            box(rails,"栏柱",oak,(x,y,.884),(.133,.133,1.108))
    for (x,y),(u,v) in zip(points,points[1:]):
        span(rails,"横栏",honey,(x,y,1.36),(u,v,1.36),.085)
        span(rails,"下枋",oak,(x,y,.486),(u,v,.486),.053)
        for j in range(1,8):
            z = .486+.108*j
            span(rails,"海侧水平拉索",iron,(x,y,z),(u,v,z),.011,r=0)


fence([(-3.72,post_rows[0]),(-6.01,post_rows[0])]+[(eave_x,y) for y in post_rows]+[(-6.01,-7.7),(-3.72,-7.7)])
fence([(EAST-.11,-5.63),(EAST-.11,-7.75)])

# Main gable centres over the entrance. The west side faces the open deck.
fy, by = -FRONT+.1, -BACK-.1
wx, ex = WEST+.1, EAST-.1
door_y, clear = -SIDE_DOOR[1], SIDE_DOOR[2]/2
jambs = (door_y-clear-.1, door_y+clear+.1)
for x,h,rows in ((wx,5.60,(fy,*jambs,by)),(DIVIDE,5.60,(fy,jambs[0],by)),
                 (ex,3.48,(fy,jambs[0],by))):
    for y in rows:
        box(walls,"木柱",oak,(x,y,(h+F)/2),(.20,.20,h-F))
    top = RIDGE-abs(x-CENTER)*pitch-.048 if x != ex else h+.01
    box(truss,"纵向过梁",oak,(x,door_y,(top+h-.26)/2),(.2,FRONT-BACK,top-h+.26))
for s in SIDES:
    box(walls,"前门柱",frame,(CENTER+s*(DOOR+.1),fy,2.44),(.20,.20,4.22))
box(truss,"正墙承梁",oak,(CENTER,fy,(4.54+SILL)/2),(2*HALL,.24,SILL-4.54))


def window(name, axis, line, a, b, top, panes=1, bottom=F):
    def part(label,mat,u,z,w,h,d):
        p,size = ((u,line,z),(w,d,h)) if axis == "X" else ((line,u,z),(d,w,h))
        # Hide high windows with the roof so the plan shows open thresholds.
        box(truss if bottom > F else glass,label,mat,p,size,0 if mat == pane else .008)
    part(name,pane,(a+b)/2,(bottom+top)/2,b-a,top-bottom,.018)
    part("固定窗底",frame,(a+b)/2,bottom+.042,b-a,.084,.103)
    part("窗顶压框",frame,(a+b)/2,top-.027,b-a,.054,.11)
    for u in (a+.028,b-.028):
        part("靠柱边框",frame,u,(bottom+top)/2,.056,top-bottom,.115)
    if bottom == F:
        part("落地窗木槛",trim,(a+b)/2,bottom+.035,b-a,.07,.175)
        part("窗槛压边",honey,(a+b)/2,bottom+.084,b-a,.024,.144)
    for j in range(1,panes):
        part("窗梃",frame,a+(b-a)*j/panes,(bottom+top)/2,.06,top-bottom,.085)


# The main timber surrounds occupy the same 20 cm wall strip as the glazing.
# Door jambs and corner posts keep the T0 positions and passage clearances.
front_bays = [(wx+.1,CENTER-portal_half-.23), (CENTER-portal_half+.23,CENTER-DOOR-.2),
              (CENTER+DOOR+.2,CENTER+portal_half-.23),(CENTER+portal_half+.23,DIVIDE-.1)]
for a,b in front_bays:
    window("前门侧窗","X",fy,a,b,3.50,2)
window("工位转角后窗","X",by,wx+.1,.56,4.56,2)
box(walls,"后窗边柱",oak,(.635,by,2.445),(.15,.20,4.23))
box(walls,"主厅后墙",cream,(6.105,by,2.445),(10.79,.18,4.23))
for y in (fy,by):
    window("书房转角落地窗","X",y,DIVIDE+.1,ex-.1,3.23,4)
    box(truss,"书房过梁",oak,((DIVIDE+ex)/2,y,3.35),(ex-DIVIDE,.20,.24))
    profile(truss,"书房坡顶收口",soffit,(0,y,0),[(DIVIDE,3.47),(ex+.05,3.47),(DIVIDE,4.455)],.145)
for a,b in ((fy+.1,jambs[0]-.1),(jambs[0]+.1,by-.1)):
    window("书房侧窗","Y",ex,a,b,3.23,4 if b-a < 7 else 5)
window("临海前窗","Y",wx,fy+.1,jambs[0]-.1,3.74,3)
window("工位海景窗","Y",wx,jambs[1]+.1,by-.1,3.74)

# Glazed bands keep the raised roof visibly connected to the open door bays.
for a,b in front_bays+[(CENTER-DOOR,CENTER+DOOR)]:
    window("前厅高窗","X",fy,a,b,4.54,2 if b-a < 3 else 1,3.50)
box(truss,"前门横梁",frame,(CENTER,fy,3.53),(2*HALL-.12,.18,.126))
for a,b in ((fy+.1,jambs[0]-.1),(jambs[0]+.1,jambs[1]-.1),(jambs[1]+.1,by-.1)):
    window("海侧高窗","Y",wx,a,b,5.34,3 if b-a > 4 else 2,3.74)
box(truss,"海侧通梁",oak,(wx,door_y,3.78),(.205,FRONT-BACK,.154))
box(truss,"书房高侧墙",soffit,(DIVIDE,door_y,5.012),(.17,FRONT-BACK,1.088))
box(truss,"书房屋面支承",oak,(DIVIDE,door_y,4.372),(.22,FRONT-BACK+.04,.22))

# Two open leaves. The clear 2.40 m bay contains neither a fixed pane nor a rail.
doors = collection("临海侧门 · 双扇向外开",5,glass)
box(truss,"侧门过梁",oak,(wx,door_y,3.148),(.20,2.40,.165))
box(truss,"侧门上亮",pane,(wx,door_y,3.485),(.018,2.4,.51),0)
for s in SIDES:
    hinge = link(doors,"玻璃门铰轴",None,(WEST-.01,door_y-s*(clear+.04),F))
    hinge.empty_display_size = .09
    hinge.rotation_euler.z = s*pi/2
    width,height = clear+.038,2.692
    # Local +Y is the closed position of the front leaf. Each hinge uses local Z.
    for name,mat,along,z,w,h,d in [
        ("门扇玻璃",pane,width/2,height/2,width-.12,height-.133,.025),
        ("铰边",frame,.03,height/2,.06,height,.08),
        ("合边",frame,width-.03,height/2,.06,height,.08),
        ("上框",frame,width/2,height-.035,width,.07,.08),
        ("下框",frame,width/2,.035,width,.07,.08)]:
        leaf = box(doors,name,mat,(0,s*along,z+.022),(d,w,h),.005)
        leaf.parent = hinge
    for z in (.23,1.35,2.47):
        box(doors,"铜合页",brass,(-.012,s*.028,z),(.096,.077,.129),.008).parent = hinge
    for z in (.92,1.30):
        box(doors,"执手座",iron,(-.081,s*(width-.05),z),(.09,.048,.056)).parent = hinge
    box(doors,"门扇执手",brass,(-.13,s*(width-.05),1.11),(.044,.044,.52)).parent = hinge


# A segmental fanlight cut through the cedar wall, with concentric amber panes.
radius = 3.02
fan_height = 2.04


def fan_arc(r):
    return [(x,z*fan_height/radius) for x,z in arc(r)]


fan = fan_arc(radius)
gable_top = [(HALL,SILL), (HALL,RISE-.09), (0,RIDGE-.09), (-HALL,RISE-.09), (-HALL,SILL)]
profile(gable, "正山墙开洞", soffit, (CENTER,fy,0),
        [(x,SILL+z) for x,z in fan[::-1]] + gable_top, .15)
profile(gable,"后山墙",honey,(CENTER,by,0),
        [(HALL,5.18),(HALL,RISE-.09),(0,RIDGE-.09),(-HALL,RISE-.09),(-HALL,5.18)],.15)
for j,(r0,r1,code) in enumerate(((.78,1.36,"FFDA50"),(1.36,1.94,"FFBB36"),
                                 (1.94,2.51,"FF9A24"),(2.51,radius,"F57C1E"))):
    glow = material("晨光渐层 "+str(j+1),code,.34,glow=1.38-.15*j,clear=.06)
    glow["surface"]="Glow"
    profile(gable,"日出渐层玻璃",glow,(CENTER,fy,SILL),fan_arc(r1)+fan_arc(r0)[::-1],.042,0)
profile(gable,"日轮",sunlit,(CENTER,fy-.04,SILL),fan_arc(.78),.105)
for r,w in ((radius,.156),(.78,.106)):
    profile(gable,"日出窗框",trim,(CENTER,fy-.044,SILL),fan_arc(r+w/2)+fan_arc(r-w/2)[::-1],.32)
for i in range(1,8):
    x,z = cos(pi*i/8),sin(pi*i/8)*fan_height/radius
    span(gable,"扇窗放射梃",trim,(CENTER+.78*x,fy-.035,SILL+.78*z),
         (CENTER+radius*x,fy-.035,SILL+radius*z),.078,.173)
box(gable,"日出窗底槛",trim,(CENTER,fy-.05,SILL),(2*radius+.24,.38,.089))

# Weather vane facing the sea. The brass details are in cabin_detail.py.
vane_y, vane_z = crown_y+.19, RIDGE+.16
box(gable, "风向标基座", frame, (CENTER,vane_y,vane_z+.48), (.075,.075,.84))
box(gable, "方向杆", brass, (CENTER,vane_y,vane_z+.52), (1.76,.065,.061))
profile(gable, "箭头", saffron, (CENTER,vane_y,vane_z+.52), [(-1,0),(-.75,-.10),(-.75,.10)], .07)
whale = [(-.89,.04),(-.85,.17),(-.75,.26),(-.55,.32),(-.3,.32),(-.05,.27),
         (.27,.16),(.42,.141),(.55,.204),(.63,.337),(.49,.39),(.38,.51),
         (.36,.61),(.54,.59),(.66,.53),(.72,.48),(.84,.56),(1.03,.60),
         (.99,.47),(.89,.365),(.75,.32),(.64,.12),(.49,-.022),(.28,-.11),
         (-.02,-.171),(-.30,-.19),(-.58,-.16),(-.77,-.103),(-.86,-.04)]
profile(gable, "鲸鱼剪影", frame, (CENTER,vane_y,vane_z+.83), whale, .085, .01)


def pitch_panel(c, name, mat, x1, x2, y1, y2, slope, offset, thickness, z_offset=0):
    if slope == pitch and min(x1,x2) < WEST:
        # Extrude ONE cross-section including the fold. The seam, fascia,
        # roof skin and soffit meet at exactly the same x with no open joint.
        a,b = sorted((x1,x2))
        xs = (a,WEST,b) if b > WEST else (a,b)
        half = thickness*sqrt(1+pitch*pitch)/2
        outline = [(x,main_z(x)+z_offset-half) for x in xs]
        outline += [(x,main_z(x)+z_offset+half) for x in reversed(xs)]
        return profile(c,name,mat,(0,(y1+y2)/2,0),outline,y2-y1,min(.006,.17*thickness))
    cx = (x1+x2)*.5
    box(c, name, mat, (cx, (y1+y2)*.5, offset+slope*cx+z_offset),
        (abs(x2-x1)*sqrt(1+slope*slope), y2-y1, thickness), .009, (0,-atan2(slope,1),0))


def roof_layout(s, main):
    # One ridge and one datum for lining, roof skin, openings and flashings.
    # Three groups of west lights let daylight in between the timber frames.
    if main:
        end = CENTER-SEA+.52 if s < 0 else HALL+.36
        lights = ((-4.96,-1.36),(-.16,3.44),(4.64,8.24)) if s < 0 else ()
        return 0,end,-s*pitch,RIDGE+s*pitch*CENTER,crown_y,.52-BACK,2.18,6.49,lights
    return HALL,EAST-CENTER+.52,-.14,4.54+.14*DIVIDE,-FRONT-.57,.45-BACK,HALL+1.29,HALL+4.81,((-3.25,8.25),)


def slope_roof(s, main):
    start,end,m,b,y0,y1,a,e,lights = roof_layout(s,main)

    def panel(c, name, mat, a, e, y, t, h, lift=0):
        pitch_panel(c,name,mat,CENTER+s*a,CENTER+s*e,y,t,m,b,h,lift)

    if lights:
        cuts = [(start,a,y0,y1),(e,end,y0,y1)]
        cursor = y0
        for p,q in lights:
            cuts.append((a,e,cursor,p))
            cursor = q
            panel(roof,"天窗玻璃",pane,a,e,p,q,.034,.091)
            for u in (a,e):
                panel(roof,"天窗边框",frame,u-.045,u+.045,p-.05,q+.05,.205,.035)
            n = 3 if main else 6
            for j in range(n+1):
                y = p+(q-p)*j/n
                panel(roof,"天窗横框",frame,a,e,y-.037,y+.037,.185,.035)
        cuts.append((a,e,cursor,y1))
    else:
        cuts = [(start,end,y0,y1)]
    for lo,hi,p,q in cuts:
        panel(roof,"坡顶内衬",soffit,lo,hi,p,q,.16)
        panel(roof,"屋面",slate,lo,hi,p,q,.066,.136)
    for y in ((y1,) if main else (y0,y1)):
        panel(roof,"封檐",slate,start,end,y-.08,y+.08,.22,.042)
        panel(roof,"山墙檐边",oak,start,end,y-.046,y+.046,.148,-.13)
    panel(roof,"侧檐",slate,end-.035,end+.085,y0-.07,y1+.07,.26,.014)
    for y in (fy,mid,by):
        offset = .12 if main and y==fy else 0
        panel(truss,"斜梁",oak,start,end,y-.11+offset,y+.11+offset,.205,-.205)


mid = jambs[0]
for s in SIDES:
    slope_roof(s, True)
    for y in (fy,mid,by):
        span(truss, "梁下斜撑", oak, (CENTER+s*(HALL-.10),y,3.78),(CENTER+s*(HALL-1.15),y,4.63),.15,.16)
    span(truss,"中榀斜撑",oak,(CENTER+s*2.46,mid,4.86),(CENTER+s*4.7,mid,RIDGE-4.7*pitch-.23),.17,.17)
slope_roof(1, False)
tie = box(truss, "中榀拉梁", oak, (CENTER,mid,4.71), (2*HALL,.23,.31))
box(truss, "后拉梁", oak, (CENTER,by,4.86), (2*HALL,.238,.64))
box(truss, "中柱", oak, (CENTER,mid,(RIDGE+4.26)/2), (.22,.23,RIDGE-5.18))
ridge_end = .52-BACK
box(truss, "屋脊木梁", oak, (CENTER,(crown_y+ridge_end)/2,RIDGE-.36), (.32,ridge_end-crown_y,.41))
box(roof, "屋脊", slate, (CENTER,(crown_y+ridge_end)/2,RIDGE+.122), (.265,ridge_end-crown_y+.19,.19))

# Run the beam through to the front rake, level over the full deck.
box(eaves,"通长檐梁",oak,(eave_x,(crown_y+ridge_end)/2,seat_z-.118),(.224,ridge_end-crown_y,.236))
for i in range(0,len(post_rows),2):
    y = post_rows[i]
    for sign in SIDES:
        if 0 <= i-sign < len(post_rows)-1:
            span(eaves,"檐下纵撑",oak,(eave_x,y,seat_z-.94),(eave_x,y+.80*sign,seat_z-.16),.129)
    span(eaves,"檐下横撑",oak,(eave_x,y,seat_z-.91),(eave_x+.98,y,seat_z+.28),.135)
    if i > 0:
        pitch_panel(eaves,"檐下斜梁",oak,-8.92,wx,y-.095,y+.095,pitch,RIDGE-pitch*CENTER,.205,-.205)


run_path(str(Path(__file__).with_name("cabin_detail.py")), init_globals=globals())


# Low-detail proxies, grouped so the building can be inspected without furniture.
def mass(c, title, mat, x, y, w, d, h, lift=0, r=.045):
    return box(c,title,mat,(x,y,F+lift+h/2),(w,d,h),r)


# Keep the furniture metric sizes fixed. The added width goes to circulation,
# separate work areas and a clear view from the entrance to the rear wall.
desk_y = 7.91
mass(west,"临窗桌面",honey,-2.85,desk_y+.16,.98,2.95,.095,.69)
for y in (desk_y-1.02,desk_y+1.33):
    mass(west,"桌下支承",oak,-2.85,y,.89,.51,.69)
mass(west,"工作屏幕",frame,-3.02,desk_y+1,.111,1.14,.83,.91)
mass(west,"屏幕底座",frame,-3.02,desk_y+1,.28,.27,.13,.78)
mass(west,"工位座椅",ocean,-1.63,desk_y,.66,.72,.47)
mass(west,"工位靠背",ocean,-1.35,desk_y,.15,.72,.56,.44)
mass(west,"设备区预留",oak,-2.92,-2.64,.8,1.94,.92)
mass(west,"设备桌占位",honey,.10,-2.64,1.04,2.38,.88)
mass(lounge,"地毯范围",clay,CENTER,6.72,4.65,3.4,.022)
mass(lounge,"沙发座",ocean,CENTER,8.42,3.69,1.13,.47,0,.12)
mass(lounge,"沙发靠背",ocean,CENTER,8.89,3.69,.29,.65,.42,.102)
for s in SIDES:
    mass(lounge,"沙发扶手",ocean,CENTER+s*1.73,8.37,.26,1,.38,.38,.09)
    mass(lounge,"书架体块",oak,CENTER+s*2.63,by-.44,1.14,.59,2.72)
mass(lounge,"茶桌",honey,CENTER,6.71,2.2,.88,.40,.022,.08)
mass(lounge,"海湾地图预留",trim,CENTER,by-.15,3.84,.095,1.87,1.38)
mass(lounge,"地图画幅占位",ocean,CENTER,by-.214,3.62,.04,1.66,1.485)
mass(lounge,"阅读座",ocean,8.54,6.78,.98,1.1,.47,0,.09)
mass(lounge,"阅读靠背",ocean,8.96,6.78,.20,1.1,.56,.44,.08)
mass(lounge,"边桌",honey,8.60,8.03,.64,.64,.50)
mass(lounge,"书柜",oak,9.84,by-.44,1.14,.59,2.72)
mass(east,"窗边坐榻",ocean,ex-.76,by-3.38,1.08,5.54,.51,0,.112)
mass(east,"转角坐榻",ocean,ex-2.35,by-.69,2.10,1.01,.51,0,.10)
mass(east,"手记桌面",honey,15.81,by-3.21,1.22,1.84,.51)
mass(east,"手记位置",chalk,15.81,by-3.18,.49,.77,.083,.51)
mass(east,"书房矮柜",oak,ex-.59,-1.43,.70,2.95,.76)


def round_mass(c, name, mat, x,y,z,r,h):
    return profile(c,name,mat,(x,y,z),arc(r,0,2*pi,40)[:-1],h,.023,True)


# Match the web chairs and their collision centres behind the west doors.
chair_a,chair_b = (-5.92,desk_y-.96),(-5.96,desk_y+.89)
tea = (-6.96,desk_y)
for name,(x,y),angle,color in (("A  重建对象预留",chair_a,2.05,saffron),
                               ("B  同伴座位",chair_b,.895,cream)):
    for dx in SIDES:
        for dy in SIDES:
            box(chairs,"座脚",oak,(x+.285*dx,y+.268*dy,F+.157),(.075,.075,.314))
    round_mass(chairs,name,honey,x,y,F+.314,.50,.12)
    round_mass(chairs,"坐垫",chalk,x,y,F+.43,.487,.144)
    for z,w,mat in ((.64,.56,honey),(.94,.075,oak)):
        shell = arc(.53,.04,pi-.04)+arc(.455,.04,pi-.04)[::-1]
        back = profile(chairs,name+"  靠背",mat,(x,y,F+z),shell,w,.019,True)
        back.rotation_euler.z = -angle
    box(chairs,"靠枕",color,(x+.29*sin(angle),y+.29*cos(angle),F+.738),(.61,.235,.525),.16,
        (-.15,0,-angle))
round_mass(chairs,"桌脚",oak,*tea,F+.19,.146,.38)
round_mass(chairs,"茶几",honey,*tea,F+.403,.44,.08)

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
    label(measure,"m",value,ink,(a+b)/2 + side*offset,.45,(0,0,atan2(v.y,v.x)))


dim((SEA,12.02,.04),(EAST,12.02,.04),.31,"27.20 m")
for x,t in ((SEA,WEST),(WEST,EAST)):
    dim((x,11.1,.04),(t,11.1,.04),.30,f"{t-x:.2f}")
for y,t in ((-FRONT,-BACK),(-DECK,-FRONT),(-TOE,-DECK)):
    dim((EAST+.85,y,.04),(EAST+.85,t,.04),-.34,f"{t-y:.2f}")
dim((SEA-.85,-DECK,.04),(SEA-.85,-BACK,.04),.34,"18.40")
dim((STAIR_L,-9.75,.04),(STAIR_R,-9.75,.04),-.31,"19.20")
dim((WEST+.78,door_y-clear,.385),(WEST+.78,door_y+clear,.385),-.32,"2.40")
dim((CENTER-DOOR,-FRONT-.72,.385),(CENTER+DOOR,-FRONT-.72,.385),-.32,"3.60")


# A sectional ground surface shared by all review cameras. It follows the
# site slope beneath the deck, with flat upper and lower landing planes.
terrain = collection("08  预览坡地  |  西低东高",4)
section = [(-10.5,-1.27),(21,-1.27),(21,0),(WEST,0),(SEA,-.96),(-10.5,-.96)]
board = profile(terrain,"临海坡地",ground,(0,1,0),section,23,0)
board.hide_render = True
board.hide_select = True
full = [(-1000,-2),(1000,-2),(1000,0),(WEST,0),(SEA,-.96),(-1000,-.96)]
preview_ground = profile(stage,"渲染用延伸坡地",ground,(0,0,0),full,2000,0)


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
light("主厅漫反射",'AREA',(4,4,7.1),(4,6,0),(1,.90,.78),700,7)
light("西侧补光",'AREA',(-10,-8,8),(0,1,2),(1,.87,.68),620,8)
light("右翼补光",'AREA',(17,-8,8),(10,-1,2),(.78,.92,1),870,8)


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


review = run_path(str(Path(__file__).with_name("cabin_review.py")))
views = {
    "porch": camera("A  门廊与立面",(-15.8,-43.2,14.8),(4.45,.35,3.37),47),
    "hall": camera("B  入口看主厅",(3.37,-4.53,1.95),(4.44,4.67,3.22),17.5),
    "plan": camera("C  尺寸平面",(5.2,1.06,36),(5.2,1.06,0),-32.1),
    "window": camera("D  工位看露台",(-.82,desk_y-.67,1.84),(-5.68,desk_y-.33,1.48),23),
    "coast": camera("E  临海架空结构",(-26.1,-16.1,1.04),(-4.83,-1.91,3.21),31),
    "passage": camera("F  主厅通往露台",(.74,1.59,1.82),(-4.85,2.65,1.76),21),
    "front": camera("G  步道看通长屋檐",(-1.8,-34.5,1.80),(5.10,-4.1,4.61),33),
    "entry": camera("H  门楣与山墙",(2.02,-17.54,4.18),(3.95,-5.66,5.87),30),
    "deck": camera("I  临海檐下",(-6.85,-7.5,1.86),(-5.94,1.48,1.99),22),
    "seated": camera("J  座位 A 坐姿",*review["sea_camera"]("seated")),
    "standing": camera("K  座位 A 站姿",*review["sea_camera"]("standing")),
    "broadside": camera("M  海侧屋脊与檐下四跨",(-37,1.55,5.93),(-5,1.55,4.91),41),
    "veranda": camera("N  侧门看向休息区",(-4.99,3.35,1.91),(-6.52,7.8,1.83),22),
    "approach": camera("L  左前方看门廊",(-8.92,-28.9,2.47),(3.24,-4.58,4.79),28),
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
        rv.view_location = (5.2,1,3.0)
        rv.view_distance = 44
        rv.view_rotation = (Vector((5.2,1,3))-Vector((-14,-32,13))).to_track_quat('-Z','Y')
        rv.view_perspective = 'PERSP'


def bounds(objects):
    points = [o.matrix_world @ Vector(v) for o in objects for v in o.bound_box]
    return tuple(round(f(p[k] for p in points),4) for k in range(3) for f in (min,max))


bpy.context.view_layer.update()
assert bounds([inside]) == (-3.6,18.8,-5.5,10.5,.23,.33)
assert bounds([platform]) == (-3.6,18.8,-7.9,-5.5,.25,.33)
assert bounds([terrace]) == (-8.4,-3.6,-7.9,10.5,.25,.33)
assert bounds(steps) == (-.4,18.8,-9.1,-7.9,0,.33)
assert bounds(walls.objects)[:4] == (-3.6,18.8,-5.5,10.5)
assert abs(F-ground_z(SEA)-1.29) < .0001
assert abs(bounds([tie])[4]-F-4.225) < .0001
for o in doors.objects:
    if o.type == 'MESH':
        _,_,left,right,_,_ = bounds([o])
        assert left >= door_y+clear or right <= door_y-clear, (o.name,left,right)
for foot in feet:
    a,b,_,_,bottom,top = bounds([foot])
    assert bottom < ground_z(a) < ground_z(b) < top


def verify_routes():
    # Conservative box check against unbaked geometry, using Ray's 0.63 m radius.
    # Main stairs and door, workspace, study, open side door, seating and return loop.
    paths = [[(9.2,-9.1),(9.2,-6.8),(CENTER,-6.8),(CENTER,door_y)],
             [(CENTER,door_y),(-1.65,door_y),(-1.65,desk_y-1.10)],
             [(CENTER,-2.5),(15.81,-2.5),(15.81,5.39)],
             [(CENTER,door_y),(-6.1,door_y),(-6.1,desk_y-2.55)],
             [(-6.1,door_y),(-6.1,.15),(-4.48,.15),(-4.48,-6.8),(CENTER,-6.8)],
             [(CENTER,door_y),(CENTER,5.3),(7,5.3),(7,7.1)]]


    obstacles = {}
    for c in (walls,glass,eaves,rails,study):
        for o in c.all_objects:
            if o.type != 'MESH':
                continue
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
    for a,b in [((-1.63,desk_y,1.58),(*chair_a,1.04)),
                ((-1.63,desk_y,1.58),(*chair_b,1.04)),
                ((-1.63,desk_y,1.58),(-9.1,desk_y-.33,1.58)),
                ((*chair_a,1.54),(-9.1,chair_a[1]+1.64,1.54))]:
        delta = Vector(b)-Vector(a)
        for name,tree in solids:
            assert tree.ray_cast(Vector(a),delta.normalized(),delta.length)[0] is None, (a,b,name)

    # Test both seats and the now clear forward deck at the two eye heights.
    for x,y in (chair_a,chair_b,(-5.92,-4.9),(-5.96,-3.05)):
        for eye,angle in ((1.21,45),(1.60,41)):
            for elevation in (0,radians(angle)):
                direction = Vector((-cos(elevation),0,sin(elevation)))
                for name,tree in solids:
                    assert tree.ray_cast(Vector((x,y,F+eye)),direction,4.5)[0] is None, (name,x,y,eye,angle)


verify_routes()
verify_views()
print("Cabin T1",len(scene.objects),"objects. Envelope, deck, stairs, routes and sightlines OK.", flush=True)
if args.export:
    run_path(str(Path(__file__).with_name("cabin_export.py")), init_globals=globals())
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
    studio_world = scene.world
    coast_world = review["horizon"](scene)
    for key in args.views or views:
        plan = key == "plan"
        preview_ground.hide_render = key in ("seated","standing")
        scene.world = coast_world if preview_ground.hide_render else studio_world
        scene.camera = views[key]
        if not args.draft:
            scene.cycles.samples = 16 if preview_ground.hide_render else 32
        lid.hide_render = plan
        measure.hide_render = not plan
        sun.location = (-2,-1,20) if plan else daylight
        look(sun,(0,0,0))
        scene.render.resolution_y = 1536 if plan else 1152
        scene.render.filepath = str(reviews/(key+".png"))
        print("Review:",key,flush=True)
        bpy.ops.render.render(write_still=True)
