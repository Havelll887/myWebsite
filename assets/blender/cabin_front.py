"""Entrance joinery and projecting gable. Inherits the measured shell from cabin_detail.py."""
from random import Random

hood = collection("正面门廊 · 出挑山花", 3, lid)
brand = collection("门楣 · 浮雕字标与整木匾", 3, lid)
columns = collection("前柱 · 灯笼与门框", 2, walls)
patina = material("门楣原木", "B46632", .53)
teak = material("迎光木缘", "D78943", .54)
stripe = material("木纹深色", "995329", .6)
spline = material("木纹浅色", "C9783A", .6)
gable_oak = material("门廊阴木", "884524", .61)
grain_rng = Random(379)
lintel_w = 2*portal_half-.46
lintel_base = 4.57
board_y = portal_y-.195

# Trim the end of the single, full-length roof. Keep the whale on the ridge.
box(hood,"脊首铜帽",iron,(CENTER,crown_y-.176,RIDGE-.063),(.426,.398,.558),.018)
stud(hood,(CENTER,crown_y-.386,RIDGE),.098)
span(hood,"脊下牛腿",teak,(CENTER,fy-.08,RIDGE-1.38),
     (CENTER,crown_y+.015,RIDGE-.506),.341,.41)
for s in SIDES:
    _,tip,slope,intercept,*_ = roof_layout(s,True)

    def pitched(name,mat,d1,d2,start,end,h,lift):
        pitch_panel(hood,name,mat,CENTER+s*d1,CENTER+s*d2,start,end,slope,intercept,h,lift)

    pitched("山花厚封边",oak,0,tip+.02,crown_y-.144,crown_y+.19,.303,-.116)
    pitched("山花木缘",teak,.12,tip,crown_y-.166,crown_y-.129,.176,-.111)
    pitched("山花金属包边",slate,0,tip+.065,crown_y-.17,crown_y+.12,.161,.108)
    pitched("内侧承梁",trim,0,tip,crown_y+.17,crown_y+.38,.238,-.254)
    for j in range(12):
        y = crown_y+(fy-crown_y)*j/12
        pitched("檐下拼板",cedar[j%3],0,tip,y,y+(fy-crown_y)/12-.005,.029,-.089)
    for d in ((2.43,4.99,7.08,9.62,12.16) if s<0 else (2.43,4.99,7.08)):
        x = CENTER+s*d
        h = main_z(x)-.447
        box(hood,"出挑檩木",oak,(x,(crown_y+fy)/2,h),(.32,fy-crown_y+.415,.374),.021)
        box(hood,"檩头端木",teak,(x,crown_y-.22,h),(.287,.056,.333))
        box(hood,"檩端铁箍",iron,(x,crown_y-.034,h),(.342,.096,.393),.006)
        stud(hood,(x,crown_y-.258,h),.041)
    x = CENTER+s*portal_half
    # Keep the lower part within the existing glazed wall's collision envelope.
    # Above head height, the corbels carry the projecting fascia and lanterns.
    box(columns,"门廊整木柱",teak,(x,fy,(F+5.99)/2),(.46,.198,5.99-F),.02)
    box(columns,"铁柱靴",iron,(x,fy,F+.22),(.506,.2,.44),.011)
    box(columns,"柱靴上缘",brass,(x,fy,F+.39),(.518,.2,.04),.005)
    box(hood,"门廊柱头",patina,(x,fy-.264,5.35),(.46,.69,2.69),.022)
    box(hood,"门廊抱头梁",oak,(x,fy-.52,4.61),(.44,1.42,.32))
    span(hood,"挑梁牛腿",teak,(x,fy-.04,3.08),(x,fy-1.041,4.51),.264,.235)
    span(hood,"檩下长撑",oak,(x,portal_y,5.38),(x,crown_y+.53,RIDGE-pitch*portal_half-.447),.254,.262)
    for direction in SIDES:
        span(hood,"门廊斜撑",teak,(x,fy-.11,3.66),(x+direction*1.10,fy-.28,4.63),.214,.226)
    box(hood,"柱顶铁抱箍",iron,(x,portal_y,5.08),(.64,.506,.545))
    stud(hood,(x,portal_y-.263,5.08),.09)
    for a in SIDES:
        for b in SIDES:
            stud(hood,(x+a*.224,portal_y-.26,5.08+b*.178),.021)
    box(hood,"柱身铜箍",iron,(x,fy-.043,3.25),(.505,.314,.169))
    stud(hood,(x,fy-.209,3.25),.041)
    box(hood,"山墙垂木",oak,(x,fy-.185,6.48),(.42,.504,1.91))
    box(hood,"两侧檐下横木",patina,(x+s*1.417,portal_y+.092,4.99),(2.63,.33,.404))
    for d in (2.445,):
        box(hood,"连梁铁箍",iron,(x+s*d,portal_y+.092,4.99),(.18,.352,.423))
        stud(hood,(x+s*d,portal_y-.098,4.99),.036)
    # Slim doubled frames flanking the unobstructed entrance.
    edge = CENTER+s*(DOOR+.095)
    box(columns,"正门内包边",frame,(edge,fy,1.937),(.188,.232,3.212))
    box(columns,"正门外包边",frame,(edge+s*.204,fy,1.937),(.062,.139,3.212))
    for z in (1.39,1.8):
        box(columns,"把手支座",brass,(edge,fy-.159,z),(.045,.129,.043))
    box(columns,"门边拉手",brass,(edge,fy-.212,1.595),(.04,.048,.562))
    # Hanging lanterns are carried by the fascia, clear of the open door.
    lx,ly = x-s*.82,portal_y-.21
    box(columns,"灯钩座",iron,(lx,ly+.127,4.532),(.127,.356,.075))
    box(columns,"门灯吊链",brass,(lx,ly,4.337),(.032,.032,.387))
    box(columns,"门灯灯芯",lamp,(lx,ly,3.684),(.508,.46,.568),.026)
    for z,w,h in ((3.344,.661,.087),(4.004,.724,.077),(4.107,.30,.058)):
        box(columns,"门灯托盘",iron,(lx,ly,z),(w,w,h),.016)
    lower,upper=.369,.133
    verts = [(dx*r,dy*r,z) for r,z in ((lower,0),(upper,.139)) for dx,dy in ((-1,-1),(1,-1),(1,1),(-1,1))]
    solid(columns,"四坡灯帽",patina,(lx,ly,4.024),verts,[(3,2,1,0),(4,5,6,7)]+
          [(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)],.009)
    for dx in SIDES:
        for dy in SIDES:
            box(columns,"门灯铜框",iron,(lx+dx*.27,ly+dy*.247,3.683),(.04,.04,.619),.005)
        box(columns,"灯面铜条",brass,(lx+dx*.144,ly-.234,3.683),(.02,.022,.599),.004)
    stud(columns,(lx,ly,3.264),.069)

# A single timber spans the two widened uprights. The relief and its shadow
# stand off the surface. Horizontal heartwood markings are part of the GLB.
box(brand,"整木门楣",patina,(CENTER,portal_y,(lintel_base+SILL)/2),
    (lintel_w,.39,SILL-lintel_base),.025)
box(hood,"门楣托底",trim,(CENTER,(portal_y+fy)/2,lintel_base-.026),
    (lintel_w+.23,.653,.136))
for z in (lintel_base+.046,SILL-.043):
    box(brand,"门楣木边",teak,(CENTER,board_y-.015,z),(lintel_w,.075,.067),.007)
for j in range(64):
    x=grain_rng.uniform(-lintel_w/2+.048,lintel_w/2-.48)
    w=min(lintel_w/2-.033-x,grain_rng.uniform(.42,2.7))
    z=grain_rng.uniform(lintel_base+.095,SILL-.095)
    t=grain_rng.uniform(.005,.019)
    bend=grain_rng.uniform(-.043,.043)
    profile(brand,"门楣木理",spline if j%3 else stripe,(CENTER+x,board_y-.003,z),
            [(0,0),(.41*w,bend-t),(.68*w,bend*.63-t*.5),(w,0),
             (.68*w,bend*.63+t),(.41*w,bend+t)],.009,0)

# bay-brand paths in the website's original 56 x 36 units. Z points up in
# Blender. Keep both nested A strokes and the vertical stem of Y distinct.
mark_strokes = (((2,31),(18,4),(33,31)),((11,31),(18,19),(24.9,31)),
                ((27,4),(38.5,23),(50,4)),((38.5,23),(38.5,31)))
mark_x,mark_y,mark_z = CENTER-2.20,board_y-.078,5.198
unit=.0285
def point(p):
    return (mark_x+p[0]*unit,mark_y,mark_z+(17.5-p[1])*unit)

for stroke in mark_strokes:
    for a,b in zip(stroke,stroke[1:]):
        span(brand,"AY 字标",ivory,point(a),point(b),.062,.080,.006)
for p in sorted({p for stroke in mark_strokes for p in stroke}):
    profile(brand,"圆笔端",ivory,point(p),arc(.031,0,2*pi,12)[:-1],.079,.003)
profile(brand,"AY 铜点",brass,point((50,29)),arc(2.25*unit,0,2*pi,24)[:-1],.104,.008)
sign_text = label(brand,"门楣字  |  AO YUE","AO YUE",ivory,(CENTER+.918,mark_y,mark_z),.564,(pi/2,0,0))
sign_text.data.space_character = 1.42
sign_text.data.extrude = .044
sign_text.data.bevel_depth = 0
sign_text.data.resolution_u = 8
assert abs(lintel_w/(2*radius)-1.6)<.035
assert abs(fan_height/(2*radius)-.34)<.01
