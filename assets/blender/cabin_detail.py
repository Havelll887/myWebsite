"""Permanent shell and joinery. Run from cabin.py with the T0 anchors in scope."""
from random import Random

woods = collection("板材 · 山墙与挂板", 3, lid)
flash = collection("屋面 · 立缝与泛水", 5, lid)
hardware = collection("上部 · 梁端金具与铭牌", 2, lid)
joinery = collection("柱脚与入口", 3, walls)
rail_trim = collection("扶手及柱脚", 2, rails)
plinths = collection("檐下 · 石脚与联结件", 2, supports)
grain = Random(312)
cedar = [material(f"西部红杉 {j}", code) for j,code in
         enumerate(("B76C3B","C87942","C77538","DB8C48","BE703D","CD8048"))]
copper = material("铜绿折边  |  Seams", "316679", .43)
copper["surface"] = "Roof"
gap = material("板缝  |  Deep oak", "633D2E")
inkwood = material("背板  |  Oiled cedar", "7C3C24")
ivory = material("标识  |  Ivory", "FFF2D5", .49, glow=.29)


def planks(obj, along_y, rows, length, palette):
    """Keep the slab anchors and height. Inset its top, seat staggered boards in it."""
    mesh = obj.data
    # Local coordinates before the bevel modifier. Preserve the vertical face
    # materials on the stair risers and the exact interface with terrain_study.
    hx,hy,hz = map(abs, mesh.vertices[-1].co)
    run,wide = (hy,hx) if along_y else (hx,hy)
    base_z = hz - .012
    verts = [(p.co.x,p.co.y,min(base_z,p.co.z)) for p in mesh.vertices]
    if obj in steps:
        # Recess the top of the front face behind the separate riser panels.
        # Retain the original footprint along the toe at ground level.
        verts = [(u, v+.019 if v<0 and z>0 else v, z) for u,v,z in verts]
    faces = [tuple(f.vertices) for f in mesh.polygons]
    slots = [f.material_index for f in mesh.polygons]
    slots[1] = len(mesh.materials)
    mesh.materials.append(gap)
    first = len(mesh.materials)
    for mat in palette:
        mesh.materials.append(mat)
    for row in range(rows):
        lo = -wide + 2*wide*row/rows
        hi = lo + 2*wide/rows
        a,b = -run,-run+length*(1-(row%3)*.285)
        while a < run:
            if b > run-.56:
                b = run
            # Recessed joints, bevelled on all four sides. Rotate 90 degrees for
            # the western deck to meet its transverse joists.
            x,t = a+.003,b-.003
            y,z = lo+.003,hi-.003
            i = len(verts)
            for h,d in [(base_z,0),(hz,.002)]:
                for u,v in [(x+d,y+d),(t-d,y+d),(t-d,z-d),(x+d,z-d)]:
                    verts.append((-v,u,h) if along_y else (u,v,h))
            faces.append((i+4,i+5,i+6,i+7))
            slots.append(first+grain.randrange(len(palette)))
            for j in range(4):
                k = (j+1)%4
                faces.append((i+j,i+k,i+k+4,i+j+4))
                slots.append(slots[-1])
            a,b = b,b+length
    obj.modifiers.clear()
    mesh.clear_geometry()
    mesh.from_pydata(verts, [], faces)
    mesh.polygons.foreach_set("material_index", slots)
    mesh.update()


larch = [deck, honey, *[material("落叶松 "+code,code) for code in ("D98A4D","D08246","C87B47")]]
ash = [floor, *[material("白蜡木 "+code,code) for code in ("E6B780","DFAC75","E1AC73")]]
planks(terrace,True,24,4,larch)
planks(platform,False,12,4.8,larch)
planks(inside,True,80,4,ash)
for step in steps:
    planks(step,False,2,3.2,larch)


def stud(c, pos, rad=.029, mat=brass, side=False):
    # Low-poly headed fastener, axis along Y or X.
    outline = [(rad*cos(pi*i/4),rad*sin(pi*i/4)) for i in range(8)]
    cap = profile(c,"铜钉",mat,pos,outline,.026,.003)
    if side:
        cap.rotation_euler.z = pi/2
    return cap


# Stair nosings are recessed inside the original footprint. Break up each
# long riser at the board joints, with brass strips marking the two ends.
for i in range(3):
    y,z = -TOE+i*depth,F*(i+1)/3
    box(plinths,"踏步前缘",honey,(9.2,y+.017,z-.025),(19.19,.034,.026),.005)
    for j in range(6):
        box(plinths,"踏步立板",cedar[(j+i)%len(cedar)],
            (STAIR_L+(j+.5)*3.2,y+.011,z-.07),(3.19,.018,.061),.002)
    for x in (STAIR_L+.093, STAIR_R-.093):
        box(plinths,"踏步端条",brass,(x,y+.2,z-.001),(.045,.37,.006),.001)

# A continuous raised handrail, separate post caps, foot plates and steel
# shoes. The tall outer posts remain on their existing pier centres.
for o in list(rails.objects):
    x,y,z = o.location
    if o.name.startswith(("临海檐柱","栏柱")):
        tall = o.name.startswith("临海檐柱")
        width = .219 if tall else .157
        box(rail_trim,"栏柱底靴",iron,(x,y,F+.08),(width,width,.16))
        box(rail_trim,"铜箍",brass,(x,y,F+.152),(width+.005,width+.005,.02),.003)
        if tall:
            box(hardware,"檐柱头抱箍",iron,(x,y,seat_z-.255),(.242,.255,.27))
            stud(hardware,(x-.128,y,seat_z-.258),.033,side=True)
            box(hardware,"斜撑肩箍",iron,(x,y,seat_z-.915),(.206,.213,.157))
            stud(hardware,(x-.11,y,seat_z-.92),side=True)
        else:
            box(rail_trim,"栏柱帽",iron,(x,y,1.442),(.18,.18,.051),.008)
            box(rail_trim,"帽顶木",honey,(x,y,1.474),(.16,.16,.033),.009)
    elif o.name.startswith("横栏") and z > 1:
        length = o.data.vertices[-1].co.z*2
        size = (.142,length,.043) if abs(x-eave_x) < .001 or x > EAST-.2 else (length,.142,.043)
        box(rail_trim,"宽扶手",trim,(x,y,1.425),size,.007)
for foot in feet:
    x,y,z = foot.location
    box(plinths,"石脚上承台",stone,(x,y,z+.134),(.323,.323,.063),.013)
    box(plinths,"架空柱底靴",iron,(x,y,z+.201),(.253,.253,.092),.007)
    if x < -8:
        box(plinths,"承梁连接板",iron,(x-.115,y,-.075),(.026,.18,.29),.004)
        for high in (-.159,.013):
            stud(plinths,(x-.132,y,high),.024,side=True)
        stud(plinths,(x-.134,y,z+.2),.023,side=True)

# Seam layout follows the roof fall. Split it at each actual light well, leaving
# both glass surfaces open, including the one above the reading room.
for s,main in ((-1,True),(1,True),(1,False)):
    start,end = (0,CENTER-SEA+.52 if s<0 else HALL+.36) if main else (HALL,EAST-CENTER+.52)
    m,b = (-s*pitch,RIDGE+s*pitch*CENTER) if main else (-.14,4.54+.14*DIVIDE)
    y0,y1 = (-FRONT-.82,.52-BACK) if main else (-FRONT-.57,.45-BACK)
    has_glass = not main or s < 0
    a,e = (2.70,6.96) if main else (HALL+1.29,HALL+4.81)

    def strip(name,mat,x1,x2,lo,hi,thickness,offset):
        pitch_panel(flash,name,mat,CENTER+s*x1,CENTER+s*x2,lo,hi,m,b,thickness,offset)

    for j in range(1,31):
        y = y0+(y1-y0)*j/31
        runs = [(start+.09,a-.06),(e+.06,end)] if has_glass and -3.32 < y < 8.32 else [(start+.09,end)]
        for lo,hi in runs:
            strip("立缝",copper,lo,hi,y-.019,y+.019,.059,.2)
        if j%2:
            strip("椽尾",honey,end-(4.98 if s < 0 else .79),end+.016,y-.048,y+.048,.139,-.151)
    if has_glass:
        for x in (a,e):
            strip("天窗侧泛水",copper,x-.071,x+.071,-3.34,8.34,.095,.196)
            strip("天窗内收边",trim,x-.083,x+.083,-3.34,8.34,.092,-.115)
        for y in (-3.25,8.25):
            strip("天窗端泛水",copper,a,e,y-.077,y+.077,.085,.191)
        for j in range(1,6):
            y = -3.25+11.5*j/6
            strip("天窗扣盖",copper,a,e,y-.031,y+.031,.049,.16)
    for y,sign in ((y0,-1),(y1,1)):
        strip("山墙檐口",honey,start,end,y-.082,y+.082,.173,-.137)
        strip("封檐铜边",copper,start,end,y-.092,y+.092,.052,.164)
        for j in range(1,ceil((end-start)/2.25)):
            x = CENTER+s*(start+j*2.25-.42)
            h = m*x+b-.256
            box(hardware,"檩端",oak,(x,y-sign*.391,h),(.2,1.052,.214),.014)
            box(hardware,"檩端箍",iron,(x,y+sign*.055,h),(.219,.073,.228),.007)
            stud(hardware,(x,y+sign*.144,h),.027)
    strip("檐底收边",honey,end-.02,end+.086,y0-.057,y1+.057,.133,-.157)
    if s < 0 or not main:
        strip("檐沟卷边",copper,end+.07,end+.13,y0-.064,y1+.064,.17,.017)

# The inset semicircle uses the exact faceted curve of the T0 opening.
# Trace its sample points along the bottoms of the cedar-clad strips.
def fan_z(x):
    for (u,h),(v,k) in zip(fan,fan[1:]):
        if v <= x <= u:
            return h+(k-h)*(x-u)/(v-u)
    return 0


def cladding(c, middle, y, x0, x1, sill, top, cut=False, pitch_width=.255):
    n = ceil((x1-x0)/pitch_width)
    for j in range(n):
        a,b = (x0+(x1-x0)*i/n for i in (j,j+1))
        a,b = a+.006,b-.006
        if cut:
            bottom = [(a,sill+fan_z(a))]
            bottom += [(x,sill+z) for x,z in reversed(fan) if a<x<b]
            bottom.append((b,sill+fan_z(b)))
        else:
            bottom = [(a,sill),(b,sill)]
        if min(top(a)-bottom[0][1],top(b)-bottom[-1][1]) < .02:
            continue
        outline = bottom+[(b,top(b)),(a,top(a))]
        profile(c,"竖挂板",grain.choice(cedar),(middle,y,0),outline,.034,.003)


for y,sign in ((fy,-1),(by,1)):
    cladding(woods,CENTER,y+sign*.09,-HALL,HALL,SILL,lambda x:RIDGE-.105-abs(x)*pitch,y==fy)
    cladding(woods,0,y+sign*.088,DIVIDE,ex+.04,3.47,lambda x:4.455-(x-DIVIDE)*.138)
cladding(joinery,0,by+.106,.71,DIVIDE-.1,F+.01,lambda x:4.54,pitch_width=.285)

for r,w in ((radius+.104,.048),(.78+.062,.032)):
    profile(gable,"日出铜弧",brass,(CENTER,fy-.126,SILL),arc(r+w/2)+arc(r-w/2)[::-1],.038,.004)
for i in range(1,10):
    a = pi*i/10
    stud(hardware,(CENTER+radius*cos(a),fy-.133,SILL+radius*sin(a)),.031)

# Timber sill, steel straps and hammered pins. Apply the same detail to the
# interior of the middle truss so the high hall reads as a timber frame.
for x in (wx,DIVIDE,CENTER-DOOR-.1,CENTER+DOOR+.1):
    for z,h,w in ((4.865,.663,.245),(3.53,.275,.224)):
        box(hardware,"横梁抱箍",iron,(x,fy,z),(w,.289,h),.012)
        for sign in SIDES:
            stud(hardware,(x,fy-.153,z+sign*(h*.5-.072)),.037 if z>4 else .027)
    for sign in SIDES:
        if WEST < x+sign*.32 < DIVIDE:
            box(hardware,"门楣联板",iron,(x+sign*.235,fy-.139,4.82),(.249,.028,.159),.008)
            stud(hardware,(x+sign*.285,fy-.161,4.82),.028)
for x in (wx,CENTER,DIVIDE):
    box(hardware,"拉梁连接箍",iron,(x,mid,4.71),(.248,.265,.39))
    for sign in SIDES:
        for z in (4.61,4.81):
            stud(hardware,(x,mid+sign*.141,z))
for x in (wx,DIVIDE,ex):
    for y in (fy,by):
        box(joinery,"立柱柱脚",iron,(x,y,F+.14),(.233,.232,.28))
        box(joinery,"柱脚金线",brass,(x,y,F+.26),(.235,.238,.026),.004)
for sign in SIDES:
    x = CENTER+sign*(DOOR+.1)
    box(joinery,"门柱柱脚",iron,(x,fy,F+.16),(.20,.235,.32),.01)
    box(joinery,"柱脚金线",brass,(x,fy,F+.287),(.20,.241,.024),.003)
    # Warm wall lanterns flank the entry, above the travel envelope.
    x += sign*.052
    box(joinery,"壁灯背板",iron,(x,fy-.126,2.85),(.177,.065,.45))
    box(joinery,"挑臂",iron,(x,fy-.27,3.05),(.071,.323,.071))
    box(joinery,"提环座",brass,(x,fy-.387,2.982),(.08,.08,.112))
    box(joinery,"门灯灯芯",lamp,(x,fy-.387,2.64),(.254,.254,.424),.024)
    for z,width,h in [(2.403,.33,.065),(2.863,.36,.064),(2.922,.246,.055)]:
        box(joinery,"门灯顶盖",iron,(x,fy-.387,z),(width,width,h),.013)
    for dx in SIDES:
        for dy in SIDES:
            box(joinery,"灯框",iron,(x+dx*.126,fy-.387+dy*.126,2.64),(.026,.026,.446),.004)
    stud(joinery,(x,fy-.387,2.354),.052)

# Three-dimensional AY monogram and editable letterpress. Keep the text in
# Blender as type, while the export bakes it to triangles.
box(hardware,"铭牌木心",inkwood,(CENTER,fy-.137,4.854),(3.33,.064,.55),.024)
for z in (4.59,5.118):
    box(hardware,"铭牌压边",honey,(CENTER,fy-.17,z),(3.36,.054,.026),.004)
for a,b in [((0,0),(.25,.426)),((.25,.426),(.50,0)),((.14,0),(.325,.316)),
            ((.25,.223),(.37,0)),((.438,.426),(.568,.208)),((.697,.426),(.438,0))]:
    span(hardware,"AY 字标",ivory,(CENTER-1.404+a[0],fy-.207,4.642+a[1]),
         (CENTER-1.404+b[0],fy-.207,4.642+b[1]),.038,.041,.004)
stud(hardware,(CENTER-.566,fy-.215,4.793),.054)
sign_text = label(hardware,"门楣字  |  AO YUE","AO YUE",ivory,(CENTER+.555,fy-.193,4.845),.422,(pi/2,0,0))
sign_text.data.space_character = 1.32
sign_text.data.extrude = .026
sign_text.data.bevel_depth = 0
sign_text.data.resolution_u = 6

# Brass eye and belly inlays on the existing silhouette and a feathered pointer.
for sign in SIDES:
    y = fy-.05+sign*.049
    stud(gable,(CENTER-.618,y,RIDGE+.929),.039)
    for i in range(4):
        x = CENTER-.55+i*.113
        span(gable,"鲸腹铜纹",brass,(x,y,RIDGE+.757),(x+.053,y,RIDGE+.848),.021,.016,.003)
    for i in range(3):
        x = CENTER+.612+i*.101
        span(gable,"箭尾",brass,(x,fy-.05,RIDGE+.52),(x+.115,fy-.05,RIDGE+.52+sign*.106),.034,.044,.004)
for z,r in ((.327,.074),(.52,.087),(.666,.06)):
    profile(gable,"风向标铜环",brass,(CENTER,fy-.05,RIDGE+z),arc(r,0,pi*2,12)[:-1],.122,.01)
