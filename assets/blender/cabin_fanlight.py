"""Two-sided, brass-set whale and sun for the opening in cabin.py."""
from mathutils.geometry import interpolate_bezier

lights = collection("鲸与日轮 · 夹层彩窗", 4, gable)


def pane_color(name, code):
    mat = material(name, code, .31, glow=.43)
    mat["surface"] = "Opal"
    return mat


milk = pane_color("透光乳玉", "FFEDCA")
marine = pane_color("鲸背 · 靛蓝", "11506C")
aqua = pane_color("潮线 · 海松", "17AEA6")
amber = pane_color("琥珀日轮", "FFAE28")
flipper = pane_color("胸鳍 · 深海", "0C344E")
enamel = pane_color("腹部 · 象牙", "FFF7DB")
lead = pane_color("逆光铜条", "AD6226")


def curve(start, *segments):
    pts = [start]
    for a,b,end in segments:
        pts.extend(tuple(v) for v in interpolate_bezier(pts[-1], a, b, end, 11)[1:])
    return pts


def insert(name, mat, points, depth):
    # Nested solids put the same image on both sides of the frosted light.
    profile(lights, name, mat, (CENTER,fy,SILL), points, depth, 0)


def came(line, depth, width=.015, closed=True):
    # Sweep a brass ribbon along a smooth contour. Sharp tips get capped
    # by adjacent strips instead of extending a long mitre into the sky.
    if closed:
        line = line[:-1]
    left,right = [],[]
    for i,p in enumerate(line):
        start = line[i-1] if i or closed else p
        end = line[(i+1)%len(line)] if closed or i+1<len(line) else p
        x,z = (Vector(end)-Vector(start)).normalized()*width
        left.append((p[0]-z, p[1]+x))
        right.append((p[0]+z, p[1]-x))
    verts = [(x,t,z) for t in (-depth/2,depth/2) for pair in zip(left,right) for x,z in pair]
    n = len(verts)//2
    faces = []
    for i in range(0,n if closed else n-2,2):
        j = (i+2)%n
        faces.extend([(i,i+1,j+1,j), (n+i,n+j,n+j+1,n+i+1),
                      (i,j,n+j,n+i), (i+1,n+i+1,n+j+1,j+1)])
    solid(lights, "嵌铜丝", lead, (CENTER,fy,SILL), verts, faces, 0)


insert("乳色底玻", milk, fan, .044)
for r,w,m,d in ((radius,.20,trim,.36),(radius-.047,.067,brass,.39),(radius+.125,.036,brass,.255)):
    insert("拱框压条",m,fan_arc(r+w/2)+fan_arc(r-w/2)[::-1],d)
box(lights,"窗底槛",trim,(CENTER,fy,SILL),(2*radius+.24,.38,.108))
tide = curve((-2.97,.09),((-2.35,.83),(-1.56,.085),(-.14,.09)),
             ((1.08,.028),(1.95,.66),(2.97,.09)))
insert("潮涌",aqua,tide+[(2.97,.015),(-2.97,.015)],.061)
came(tide,.074,.016,False)
sun = [(.34+x,1.49+z) for x,z in arc(.326,0,2*pi,48)]
insert("一轮朝日", amber, sun[:-1], .078)
came(sun,.093,.022)

# A continuous silhouette, without stars or radial bars.
tail = (-1.64,1.47)
nose = (1.89,1.19)
whale = curve(tail,
    ((-1.47,1.235),(-1.17,1.41),(-1.05,1.08)),
    ((-.992,1.35),(-.64,1.27),(-.50,1.48)),
    ((-.445,1.15),(-.686,.976),(-.96,.949)),
    ((-.54,.29),(.80,1.402),nose),
    ((1.947,.967),(1.196,.30),(.644,.233)),
    ((-.054,.111),(-.69,.405),(-1.101,.938)),
    ((-1.491,.954),(-1.664,1.21),tail))
insert("鲸影", marine, whale[:-1], .091)
belly = curve((-.80,.65), ((.06,-.027),(1.17,.538),nose),
              ((1.947,.967),(1.196,.30),(.644,.233)),
              ((.011,.118),(-.463,.356),(-.80,.65)))
insert("月白腹",enamel,belly[:-1],.106)
came(whale,.124,.017)
fin = curve((.72,.582), ((.644,.56),(.548,.218),(.172,.066)),
            ((.659,.036),(1.025,.494),(.808,.596)), ((.78,.607),(.74,.60),(.72,.582)))
insert("鲸鳍",flipper,fin[:-1],.136)
came(fin,.15,.012)
insert("金睛", amber, [(1.18+x,.89+z) for x,z in arc(.04,0,2*pi,16)[:-1]],.116)
