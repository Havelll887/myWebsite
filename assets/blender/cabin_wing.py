"""East wing of cabin.py. A quiet reading bay and a solid-backed cinema."""

wing = collection("东翼 · 影音外墙与书房隔断", 3, walls)
lining = collection("东翼 · 墙顶斜封与梁托", 2, lid)
free_end, study_face, screen_face = DIVIDER
depth = screen_face-study_face
y_mid = -(study_face+screen_face)/2
right = ex-.1
top = 3.23
mid_z = (top+F)/2
height = top-F
sill,header = 2.59,3.164
walnut = material("影院 · 烟熏胡桃木","71432D",.48)
walnut_edge = material("影院 · 琥珀封边","AD7040",.44)
teal = material("影院 · 深海青","183D45",.83)
cloth = material("影院 · 孔雀青亚麻","326064",.94)
reveal = material("影院 · 影缝","172B33",.92)
vellum = material("影院 · 云母灯罩","FFDA92",.56,glow=2.1)
vellum["surface"] = "Glow"
for textile in (teal,cloth,reveal):
    textile["surface"] = "Stone"
aged = material("影院 · 拉丝黄铜","D9A85C",.39)
aged["surface"] = "Metal"
screen = material("影院 · 珠灰幕布","ECE4D3",.91)
screen["surface"] = "Stone"

# Continue the transverse wall up to the sloped lining. Keep the west end
# open to both rooms, with a bound edge instead of a freestanding post.
def ceiling(x):
    return 4.54-.14*(x-DIVIDE)-.078


# Recess the core and mouldings into the end cap. The exposed end at
# free_end belongs to the timber alone, even when viewed down the aisle.
core_start = free_end + .124
box(wing,"书房隔墙",cream,((core_start+right)/2,y_mid,mid_z),(right-core_start,depth,height))
profile(lining,"书房隔墙 · 斜顶收口",soffit,(0,y_mid,0),[
    (free_end,top),(right,top),(right,ceiling(right)),(free_end,ceiling(free_end))],depth)
box(wing,"隔墙端木",oak,(free_end+.073,y_mid,mid_z),(.146,depth+.036,height))
box(wing,"端木护脚",iron,(free_end+.073,y_mid,F+.114),(.157,depth+.048,.228))
box(wing,"端木铜线",brass,(free_end+.073,y_mid,F+.221),(.16,depth+.052,.016),.003)
for side in SIDES:
    y = y_mid+side*(depth/2+.013)
    for z,h,mat in ((F+.079,.158,trim),(F+.173,.031,honey),(top-.075,.15,oak)):
        box(wing,"隔墙收边",mat,((core_start+right)/2,y,z),(right-core_start,.035,h))
    span(lining,"隔墙顶线",oak,(free_end,y,ceiling(free_end)-.072),
         (right,y,ceiling(right)-.072),.12,.09)

# Work in wall-local coordinates. Positive depth always points into the room.
def face(along_x,line,sign):
    def part(name,mat,u,z,w,h,d,offset):
        return openings["member"](wing,name,mat,along_x,line+sign*offset,u,z,w,h,d,.006)
    return part


def sconce(part,u,z):
    part("灯座阴影",reveal,u,z,.238,.535,.043,.069)
    part("黄铜灯座",aged,u,z,.19,.49,.028,.092)
    part("云母壁灯",vellum,u,z,.136,.381,.11,.157)
    for sign in SIDES:
        part("壁灯护圈",iron,u,z+sign*.201,.18,.048,.146,.161)
        part("壁灯铜封边",aged,u,z+sign*.172,.17,.014,.134,.16)
        part("壁灯竖棂",aged,u+sign*.063,z,.012,.345,.016,.213)


def panels(part,a,b,count):
    # Linen inset above a rail, framed lower panels below. The small
    # recesses and projecting cap still read when the ceiling is hidden.
    w = (b-a)/count
    m = (a+b)/2
    part("亚麻衬底",teal,m,(sill+F)/2,b-a,sill-F,.017,.008)
    for j in range(count):
        x = a+w*(j+.5)
        part("软包 · 暗缝",reveal,x,1.864,w-.067,1.30,.018,.019)
        part("软包 · 织物",cloth,x,1.864,w-.118,1.243,.039,.028)
        part("木裙 · 框",walnut,x,.747,w-.005,.81,.036,.029)
        part("木裙 · 凹线",trim,x,.763,w-.138,.596,.018,.051)
        part("木裙 · 芯板",walnut,x,.763,w-.17,.553,.025,.057)
    for z,h,d,mat in ((.402,.144,.078,trim),(1.12,.11,.067,walnut),
                      (1.182,.038,.097,walnut_edge),(1.213,.013,.079,aged),
                      (2.512,.040,.07,walnut_edge),(2.56,.060,.102,walnut)):
        part("影院墙线",mat,m,z,b-a,h,d,d/2)


# Permanent frame and inset canvas. Future media can sit just in front of the
# canvas at local v=-2.982 without replacing the timber surround.
stage_x = 15.81
proscenium = face(True,-screen_face,-1)
proscenium("舞台背板",teal,(free_end+right)/2,mid_z,right-free_end-.18,height,.027,.035)
proscenium("投影壁龛",reveal,stage_x,1.999,3.49,2.048,.017,.052)
proscenium("投影面 16 × 9",screen,stage_x,2.00,3.2,1.8,.022,.085)
for s in SIDES:
    x = stage_x+s*2.285
    proscenium("台口软包",cloth,x,2.004,.698,1.939,.033,.053)
    proscenium("台口铜嵌线",aged,x+s*.385,2.004,.018,2.045,.026,.067)
    sconce(proscenium,x,1.98)
    for offset,w,d,mat in ((1.645,.078,.078,walnut),(1.695,.018,.088,aged),
                           (1.751,.085,.103,walnut),(1.834,.081,.065,walnut_edge)):
        proscenium("台口叠框",mat,stage_x+s*offset,1.997,w,2.131,d,.056+d/2)
    proscenium("台口顶侧托",walnut,x,3.015,.86,.11,.092,.093)
    proscenium("壁灯下护墙",walnut,x,.696,.87,.72,.064,.079)
for z,h,w,d,mat in ((1.055,.067,3.45,.09,walnut),(1.091,.015,3.26,.099,aged),
                    (2.94,.088,3.45,.092,walnut),(2.998,.025,3.65,.112,aged),
                    (3.065,.098,3.93,.127,walnut),(3.138,.049,4.08,.156,walnut_edge)):
    proscenium("幕框横楣",mat,stage_x,z,w,h,d,.068+d/2)
sidewall = face(False,ex-.078,-1)
backwall = face(True,fy+.078,1)
panels(sidewall,fy+.15,-screen_face-.07,6)
panels(backwall,DIVIDE+.12,right-.014,5)
for u in (-3.86,.30):
    sconce(sidewall,u,2.141)
for u in (12.41,17.88):
    sconce(backwall,u,2.141)


# The timber infill, reveals and glass are separate solids. The high lights
# meet at the existing corner posts, clear of both the screen and the soffit.
boards = [material("外墙 · 熟杉 "+code,code) for code in
          ("AC693E","B57346","B67649","B37144","A8663D")]
for mat in boards:
    # The GLB writer bakes this same top and bottom falloff into COLOR_0.
    nodes = mat.node_tree.nodes
    attr = nodes.new("ShaderNodeVertexColor")
    attr.layer_name = "Larch"
    mat.node_tree.links.new(attr.outputs["Color"],nodes["Principled BSDF"].inputs["Base Color"])


def siding(along_x,line,a,b,outward):
    # A few extra rings in each cedar board preserve warm bounce at mid-height,
    # a soft contact shadow beneath the projecting sill and a shaded plinth.
    n = round((b-a)/.365)
    rings = ((F+.156,.52),(.75,.88),(1.70,1.),(2.32,.91),(sill-.108,.46))
    for i in range(n):
        x0,x1 = a+(b-a)*i/n+.003,a+(b-a)*(i+1)/n-.003
        mat = grain.choice(boards)
        verts,faces,colors = [],[],[]
        for j,(z,strength) in enumerate(rings):
            for x,d in ((x0,.086),(x1,.086),(x1,.121),(x0,.121)):
                plane = line+outward*d
                verts.append((x,plane,z) if along_x else (plane,x,z))
                colors.append(tuple(v*strength for v in mat.diffuse_color[:3])+(1.,))
            if j:
                for k in range(4):
                    p,q = (j-1)*4+k,(j-1)*4+(k+1)%4
                    faces.append((p,q,q+4,p+4))
        last = len(verts)-4
        faces.extend(((3,2,1,0),tuple(range(last,last+4))))
        # Front boards point towards -Y, side boards towards +X.
        obj = solid(wing,"斜口杉木挂板",mat,(0,0,0),verts,[f[::-1] for f in faces],.003)
        tint = obj.data.color_attributes.new(name="Larch",type="FLOAT_COLOR",domain="POINT")
        tint.data.foreach_set("color",[v for color in colors for v in color])


def facade(along_x,line,a,b,count):
    outward = -1 if along_x else 1
    panel = face(along_x,line,outward)
    width,m = b-a,(a+b)/2
    panel("影音实墙",walnut,m,(sill+F)/2,width,sill-F,.156,0)
    panel("外墙阴缝",trim,m,(sill+F)/2,width,sill-F,.021,.087)
    siding(along_x,line,a,b,outward)
    panel("外墙木地袱",trim,m,F+.086,width,.172,.077,.112)
    panel("地袱收口",oak,m,F+.183,width,.037,.097,.123)
    panel("深窗台下枋",walnut,m,sill-.088,width,.126,.127,.093)
    panel("窗台滴水沿",honey,m,sill-.023,width,.046,.267,.067)
    panel("遮光帘暗槽",trim,m,(top+header)/2,width,top-header,.246,-.015)
    panel("暗槽铜线",aged,m,header+.012,width,.012,.011,-.144)
    panel("外檐线",oak,m,(top+header)/2,width,top-header,.20,.07)
    openings["window"]("影院转角高窗",along_x,line,a,b,header,count,bottom=sill,group=wing)
    for x in (a,b):
        panel("高窗侧收边",oak,x,mid_z,.082,height,.086,.118)
    if not along_x:
        return
    # Frame the seat, leaving the tree at its far end clear of both sconces.
    for x in (12.66,15.56):
        panel("外灯木座",trim,x,1.964,.18,.511,.062,.139)
        panel("檐灯磨砂面",lamp,x,1.964,.202,.314,.198,.255)
        for s in SIDES:
            panel("檐灯压顶",iron,x,1.964+s*.176,.266,.049,.248,.268)
            panel("檐灯竖框",iron,x+s*.100,1.964,.021,.32,.026,.356)
            panel("檐灯铜边",brass,x,1.964+s*.142,.218,.013,.021,.371)


facade(True,fy,DIVIDE+.1,right,5)
facade(False,ex,fy+.1,mid-.1,5)
facade(False,ex,mid+.1,-screen_face,1)
box(wing,"东墙窗边柱",oak,(ex,y_mid,mid_z),(.215,depth,height))

# Strap the new beam to the central tie without dropping a post on the route.
for y in (fy+.33,mid,by-.33):
    box(lining,"主梁抱箍",iron,(DIVIDE,y,4.18),(.31,.138,.56))
    for side in SIDES:
        for z in (4.012,4.334):
            stud(lining,(DIVIDE+side*.16,y,z),.026,side=True)
