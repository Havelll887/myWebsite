"""Glazed walls with six movable panels. The file and web model start closed.

Called by cabin.py. Heights use the site datum. All door dimensions refer to
clear openings. Surrounds and fittings are built outside those openings.
"""
from math import pi

fixed = collection("落地窗 · 固定玻璃与压条", 5, glass)
joints = collection("门套 · 柚木与铜收边", 3, glass)
front_doors = collection("正门 · 双扇向两侧收开", 5, glass)
side_doors = collection("临海侧门 · 双扇向外开", 5, glass)
garden_doors = collection("书房花园门 · 双扇向外开", 5, glass)
heads = collection("通高门窗 · 过梁及高窗", 3, lid)
teak = material("门套 · 油浸柚木", "B9733E")
heart = material("木饰面 · 芯材", "9F5C34")
edge = material("门套 · 浅色榫口", "D69655")
bronze = material("窗框 · 深青铜", "30444A", .42)
rubber = material("玻璃嵌缝", "17272B", .68)
satin = material("五金 · 哑光黄铜", "D3A15D", .41)
for m in (bronze,rubber,satin):
    m["surface"] = "Metal"

# Same underside for both headers. The west transom used to stop well above
# the door, with an extra narrow strip of glass between the two beams.
head_z = 3.47
upper_z = 3.68
post = .20


def member(group, name, mat, along_x, line, u, z, w, h, d, bevel=.005):
    p,size = ((u,line,z),(w,d,h)) if along_x else ((line,u,z),(d,w,h))
    return box(group,name,mat,p,size,bevel)


def window(name, along_x, line, a, b, top, count=1, bottom=F, group=None):
    """Rebated fixed lights. The glass ends behind the beads on all four sides."""
    high = bottom > F
    if group is None:
        group = heads if high else fixed
    def part(label,mat,u,z,w,h,d,offset=0):
        member(group,label,mat,along_x,line+offset,u,z,w,h,d,0 if mat==pane else .004)
    mid,width = (a+b)/2,b-a
    sill = bottom+(.037 if high else .107)
    cap = top-.036
    height,cz = cap-sill,(cap+sill)/2
    if not high:
        part("落地窗木槛",heart,mid,F+.04,width,.08,.18)
        part("窗槛圆边",edge,mid,F+.081,width,.022,.187)
        part("底槽",bronze,mid,F+.099,width,.026,.095)
    else:
        part("上亮底槽",bronze,mid,bottom+.0185,width,.037,.08)
    part("压顶",bronze,mid,top-.018,width,.036,.083)
    for s in SIDES:
        part("靠柱收边",bronze,mid+s*(width/2-.017),cz,.034,height,.091)
    for j in range(count):
        left = a+width*j/count+(.034 if j==0 else .020)
        right = a+width*(j+1)/count-(.034 if j==count-1 else .020)
        part(name,pane,(left+right)/2,cz,right-left,height,.018)
        if j:
            u = left-.020
            part("窄窗梃",bronze,u,cz,.04,height,.081)
            for s in SIDES:
                part("窗梃压盖",satin,u,cz,.012,height,.004,s*.042)
    for z in (sill+.003,cap-.003):
        part("嵌玻压条",rubber,mid,z,width-.068,.009,.035)


# The two original approaches retain their clear openings.
front_bays = ((wx+.1,CENTER-portal_half-.23), (CENTER-portal_half+.23,CENTER-DOOR-post),
              (CENTER+DOOR+post,CENTER+portal_half-.23),(CENTER+portal_half+.23,DIVIDE-.1))
for a,b in front_bays:
    window("前门侧窗",True,fy,a,b,head_z)
    window("前厅高窗",True,fy,a,b,4.54,bottom=upper_z)
window("正门上亮",True,fy,CENTER-DOOR,CENTER+DOOR,4.54,bottom=upper_z)
for y0,y1,count,name in ((fy+.1,jambs[0]-.1,2,"临海前窗"),(jambs[1]+.1,by-.1,1,"工位海景窗")):
    window(name,False,wx,y0,y1,head_z,count)
    window("海侧高窗",False,wx,y0,y1,5.34,count,bottom=upper_z)
window("露台门上亮",False,wx,door_y-clear,door_y+clear,5.34,bottom=upper_z)

window("工位转角后窗",True,by,wx+.1,.56,4.56,2)
gx,_,g_width = GARDEN_DOOR
g_half,g_head = g_width/2,2.83
window("书房花园景窗",True,by,gx+g_half+.15,ex-.1,3.23,3)
window("书房侧窗",False,ex,-DIVIDER[1],by-.1,3.23,4)
window("花园门上亮",True,by,gx-g_half,gx+g_half,3.23,2,bottom=g_head+.095)
member(joints,"花园门横楣",teak,True,by,gx,g_head+.0475,g_width,.095,.20)
member(base,"花园门槛嵌条",satin,True,by,gx,F-.001,g_width,.006,.103)
for side in SIDES:
    x = gx+side*(g_half+.075)
    member(joints,"花园门柱",teak,True,by,x,(F+3.23)/2,.15,3.23-F,.20)
    member(joints,"门柱铜靴",bronze,True,by,x,F+.092,.154,.184,.208)
    member(joints,"花园门框止口",bronze,True,by-.04,x-side*.06,(F+g_head)/2,.028,g_head-F,.13)
    member(joints,"花园门柱饰带",satin,True,by+.102,x,F+.187,.146,.016,.008)

# Face the same layered timber portal towards each approach. No central rail.
def portal(front, centre, line, half, end_height, length, mid):
    def part(group,name,mat,u,z,w,h,d,offset=0):
        member(group,name,mat,front,line+offset,u,z,w,h,d)
    part(heads,"通长木过梁",oak,mid,(head_z+upper_z)/2,length,upper_z-head_z,.185)
    part(heads,"木梁下缘",teak,mid,head_z+.026,length,.052,.207)
    part(heads,"木梁顶压条",edge,mid,upper_z-.019,length,.038,.198)
    for s in SIDES:
        u = centre+s*(half+post/2)
        # Lower jambs continue up through the transom as solid timber.
        part(joints,"门框立柱",heart,u,(head_z+F)/2,post,head_z-F,.20)
        part(heads,"上亮间柱",heart,u,(upper_z+end_height)/2,post,end_height-upper_z,.20)
        part(joints,"门框底靴",bronze,u,F+.095,.2,.19,.215)
        part(joints,"底靴嵌铜",satin,u,F+.181,.20,.016,.218)
        if not front:
            part(joints,"侧门窄包边",bronze,u-s*.082,(head_z+F)/2,.033,head_z-F,.218)
            continue
        for side in SIDES:
            # Set the warm face and dark shadow line back from the clear edge.
            part(joints,"门套正面",teak,u,(head_z+F+.19)/2,.142,head_z-F-.19,.022,side*.108)
            part(joints,"门档",bronze,u-s*.082,(head_z+F+.19)/2,.031,head_z-F-.19,.022,side*.108)
            part(joints,"嵌铜细条",satin,u-s*.061,(head_z+F+.19)/2,.009,head_z-F-.19,.006,side*.122)
            part(joints,"门套外缘",edge,u+s*.084,(head_z+F+.19)/2,.027,head_z-F-.19,.027,side*.109)
            # The corner returns are above the door and leave the passage clear.
            part(heads,"门头端木",teak,u,head_z+.122,.26,.244,.049,side*.123)
            part(heads,"方铜扣座",bronze,u,head_z+.122,.118,.118,.016,side*.153)
            part(heads,"铜扣",brass,u,head_z+.122,.052,.052,.014,side*.165)
    for side in (SIDES if front else ()):
        part(heads,"门楣明榫",teak,centre,head_z+.098,2*half-.26,.147,.034,side*.108)
        part(heads,"门楣细边",satin,centre,head_z+.049,2*half-.26,.012,.012,side*.128)
    # Flush inlay at the board change. The top is within 2 mm of the deck.
    part(base,"过门木",heart,centre,F-.009,2*half,.021,.199)
    for side in SIDES:
        part(base,"铜嵌缝",satin,centre,F-.002,2*half-.006,.008,.012,side*.082)


portal(True,CENTER,fy,DOOR,4.54,2*HALL-.16,CENTER)
portal(False,door_y,wx,clear,5.34,FRONT-BACK-.2,door_y)

# Position each leaf in its closed pose. Export travel in metres or radians,
# with the matching local pivot so the browser never has to guess a hinge.
moving = []


def leaf(entrance,s):
    front = entrance == "entry"
    garden = entrance == "garden"
    if garden:
        group,hinge = garden_doors,"花园门铰轴"
        pivot = (gx+s*(g_half+.04),-BACK+.012,F)
        turn = pi if s>0 else 0
        width = g_half+.037
        key = "GardenRight" if s>0 else "GardenLeft"
    elif front:
        group,hinge = front_doors,"正门平移"
        pivot = (CENTER+s*(DOOR+.024),fy-.267,F)
        turn = pi if s>0 else 0
        width = DOOR+.021
        key = "EntryRight" if s>0 else "EntryLeft"
    else:
        group,hinge = side_doors,"露台门铰轴"
        pivot = (WEST-.012,door_y+s*(clear+.04),F)
        turn = -s*pi/2
        width = clear+.037
        key = "TerraceRear" if s>0 else "TerraceFront"
    joint = link(group,hinge,None,pivot)
    joint.empty_display_size = .06
    joint.rotation_euler.z = turn
    joint["leaf"] = key
    joint["slide"] = s*(DOOR+.022) if front else 0.
    joint["swing"] = 0. if front else -s*pi/2
    moving.append((joint,pivot,turn))

    def part(name,mat,x,z,w,h,d,offset=0):
        box(group,name,mat,(x,offset,z),(w,d,h),.004).parent = joint

    def pin(name,mat,x,y,z,r,h):
        profile(group,name,mat,(x,y,z),arc(r,0,2*pi,12)[:-1],h,.002,True).parent = joint

    bottom,top = .014,(g_head if garden else head_z)-F-.014
    rail = .124 if front else .049
    high = top-(.126 if front else .052)
    low = bottom+(.445 if front else .084)
    height = high-low
    centre = (high+low)/2
    span_w = width-2*rail
    part("通透玻璃",pane,width/2,centre,span_w,height,.021)
    part("下框",heart if front else bronze,width/2,(bottom+low)/2,width,low-bottom,.066)
    part("上框",teak if front else bronze,width/2,(top+high)/2,width,top-high,.072)
    for x in (rail/2,width-rail/2):
        part("门扇边框",teak if front else bronze,x,centre,rail,height,.072)
    if not front:
        # A slim, unbroken pane and an inset pull on the passage face.
        for z in (.256,1.515,top-.23):
            pin("暗轴",bronze,0,0,z,.021,.128)
            part("合页",bronze,.022,z,.044,.094,.011,s*.034)
        x = width-rail/2
        part("内嵌执手",satin,x,1.12,.026,.289,.005,s*.037)
        for z in (.95,1.29):
            part("拉手座",bronze,x,z,.036,.04,.069,-s*.063)
        pin("短执手",bronze,x,-s*.095,1.12,.016,.413)
        return

    # The front entrance has a raised field, rebated glass, long handles and
    # a brass sun inlaid on both faces of each panel, below the sightline.
    for f in SIDES:
        for x in (rail-.014,width-rail+.014):
            part("深色嵌口",bronze,x,centre,.028,height,.016,f*.038)
        for z in (low-.015,high+.015):
            part("嵌口横边",bronze,width/2,z,span_w+.055,.03,.017,f*.038)
        for x in (.011,width-.011):
            part("边梃嵌铜",satin,x,(bottom+top)/2,.012,top-bottom,.006,f*.037)
        part("踢脚护面",bronze,width/2,.048,width,.064,.018,f*.035)
        part("门芯阴线",trim,width/2,.251,width-.135,.297,.012,f*.038)
        part("门芯浮板",teak,width/2,.251,width-.184,.251,.013,f*.05)
        for z in (.142,.360):
            part("门芯压线",edge,width/2,z,width-.205,.013,.007,f*.058)
        for x in (.106,width-.106):
            part("门芯竖边",edge,x,.251,.012,.215,.007,f*.058)
        # A small fan matching the fanlight above the entrance.
        x0,z0 = width/2,.193
        profile(group,"日出嵌铜",satin,(x0,f*.061,z0),arc(.068,n=16),.009,.001).parent = joint
        for j in range(1,8):
            angle = j*pi/8
            def point(r):
                return x0+r*cos(angle),f*.061,z0+r*sin(angle)
            span(group,"日光",satin,point(.082),point(.13),.011,.009,.001).parent = joint
        part("海平线",satin,x0,z0,.388,.01,.009,f*.061)
        for d in SIDES:
            part("海平线延长",satin,x0+d*.399,z0,.346,.008,.009,f*.061)
        x = width-.067
        part("执手背板",trim,x,1.201,.064,.97,.012,f*.041)
        for z in (.824,1.578):
            part("拉手座",satin,x,z,.062,.061,.083,f*.079)
        pin("长执手",trim,x,f*.113,1.201,.024,.93)
        for z in (.766,1.636):
            pin("黄铜端头",brass,x,f*.113,z,.029,.073)
        for z in (.872,1.53):
            pin("握把铜环",satin,x,f*.113,z,.026,.015)


def pose_doors(fraction):
    for joint,pivot,turn in moving:
        joint.location.x = pivot[0]+joint["slide"]*fraction
        joint.rotation_euler.z = turn+joint["swing"]*fraction
    bpy.context.view_layer.update()


# Front pocket above the leaves. No floor guide or exposed sliding rod.
member(heads,"门楣暗槽",heart,True,fy-.215,CENTER,head_z+.098,7.50,.195,.221)
member(heads,"槽口铜边",satin,True,fy-.329,CENTER,head_z+.028,7.49,.015,.012)
for side in SIDES:
    member(joints,"搭接木档",heart,True,fy-.173,CENTER+side*(DOOR+.045),
           (head_z+F)/2,.081,head_z-F,.114)
    leaf("entry",side)
    leaf("terrace",side)
    leaf("garden",side)
