"""Folded eaves and roof lights. All four elevations use the roof_layout datum."""
from math import tau

trim_metal = collection("海蓝檐带 · 黄铜五金与天窗护角", 5, lid)


def finish(name, color, roughness, metal):
    mat = material(name, color, roughness)
    mat.node_tree.nodes["Principled BSDF"].inputs["Metallic"].default_value = metal
    mat["surface"] = "Metal"
    return mat


blue = finish("檐口 · 海蓝烤漆", "133347", .29, .22)
edge = finish("金属折口", "24526A", .36, .29)
shadow = finish("金属阴缝", "0D2435", .39, .15)
# Give the enamel the roof's soft cool highlight. Keep the brighter, warm
# specular lobe on the bronze lip and rivets only.
for enamel in (blue,edge,shadow):
    enamel["surface"] = "Roof"
bronze = finish("仿古铜座", "A3652B", .38, .55)
rim = finish("黄铜亮边", "FFCF71", .25, .48)


def bolt(p, normal, radius, mat=brass):
    n = Vector(normal).normalized()
    a = n.orthogonal().normalized()
    b = n.cross(a)
    count = 10 if radius > .05 else 6
    vertices = []
    for height, scale in ((0,1), (.43,.88), (.67,.49)):
        for i in range(count):
            angle = i*tau/count
            vertices.append(radius*(height*n + scale*(cos(angle)*a + sin(angle)*b)))
    faces = []
    for j in range(2):
        for i in range(count):
            u,v = j*count+i, j*count+(i+1)%count
            faces.append((u,v,v+count,u+count))
    faces.append(tuple(range(2*count,3*count)))
    obj = solid(trim_metal,"半圆铆钉",mat,p,vertices,faces,0)
    for poly in obj.data.polygons:
        poly.use_smooth = True


def end_cap(x, y, z, sign, width):
    # Attach to the end grain. The rear purlins and study are a size smaller.
    def at(d):
        return x,y+sign*d*width,z
    box(trim_metal,"檩端套",blue,at(.042),(width,.202*width,1.064*width),.012)
    box(trim_metal,"檩端折边",edge,at(.162),(.84*width,.06*width,.9*width),.008)
    profile(trim_metal,"铜钉座",bronze,at(.214),arc(.351*width,0,tau,12)[:-1],.066*width,.004)
    bolt(at(.247),(0,sign,0),.294*width)


def fascia(main, sign):
    # sign points outside: -Y front, +Y garden. Keep the west fold continuous.
    _,end,m,b,y0,y1,*_ = roof_layout(1,main)
    xs = [DIVIDE,CENTER+end+.085]
    if main:
        west_end = roof_layout(-1,True)[1]
        xs = [CENTER-west_end-.085,WEST,CENTER,xs[-1]]
    depth = .175 if main and sign < 0 else .106
    y = (y0 if sign < 0 else y1)+sign*depth
    outside = (0,sign,0)

    def z(x):
        return main_z(x) if main else m*x+b

    def band(label,mat,low,high,d,width):
        outline = [(x,z(x)+low) for x in xs]+[(x,z(x)+high) for x in reversed(xs)]
        profile(trim_metal,label,mat,(0,y+sign*d,0),outline,width,.008)

    band("海蓝折边",blue,-.140,.215,0,.098)
    band("檐下暗线",shadow,-.148,-.087,.041,.045)
    band("黄铜下收口",brass,-.130,-.092,.068,.038)
    band("外翻滴水边",brass,.161,.235,.012,.155)
    band("黄铜压条",rim,.193,.231,.084,.033)
    for x,side in ((xs[0],1),(xs[-1],-1)):
        if not main and side > 0:
            continue
        shoe = [(0,-.158),(.365,-.158),(.365,-.089),(.219,.005),
                (.23,.097),(.365,.18),(.365,.247),(0,.247)]
        profile(trim_metal,"檐角护套",brass,(0,y+sign*.110,0),
                [(x+side*u,z(x+side*u)+d) for u,d in shoe],.051,.012)
        for h in (-.063,.143):
            tip = x+side*.104
            bolt((tip,y+sign*.136,z(tip)+h),outside,.038,rim)
    if main:
        # The weather vane already projects in front of the southern fascia.
        cap_y = crown_y-.426 if sign<0 else y+.116
        profile(trim_metal,"脊首压角",brass,(CENTER,cap_y,RIDGE),
                [(-.39,.065),(0,.277),(.39,.065),(.335,-.035),(0,.12),(-.335,-.035)],.075,.009)
        for side in SIDES:
            bolt((CENTER+.254*side,cap_y+sign*.038,RIDGE+.051),outside,.035,rim)


def skylight(left,right,y0,y1,m,b):
    # Width is measured along the slope, so both roof pitches share the same fittings.
    x0,x1 = sorted((left,right))
    scale = sqrt(1+m*m)
    normal = Vector((-m,0,1))/scale

    def panel(label,mat,a,e,p,q,thickness,offset):
        pitch_panel(trim_metal,label,mat,a,e,p,q,m,b,thickness,offset)

    for h,thick,w,mat in ((.222,.086,.211,shadow),(.259,.081,.163,blue),
                          (.306,.049,.068,edge),(.321,.048,.049,brass),(.349,.013,.021,rim)):
        for x,sign in ((x0,-1),(x1,1)):
            mid = x+sign*(w*.5-.047)/scale
            panel("天窗侧包边",mat,mid-w*.5/scale,mid+w*.5/scale,y0-w+.047,y1+w-.047,thick,h)
        for y,sign in ((y0,-1),(y1,1)):
            mid = y+sign*(w*.5-.047)
            panel("天窗端包边",mat,x0+.047/scale,x1-.047/scale,mid-w*.5,mid+w*.5,thick,h)
    for i in (1,2):
        y = y0+(y1-y0)*i/3
        panel("天窗压盖",blue,x0,x1,y-.036,y+.036,.058,.199)
    for x,sx in ((x0,1),(x1,-1)):
        for y,sy in ((y0,1),(y1,-1)):
            def corner(u,v,h):
                t = x+sx*u/scale
                return Vector((t,y+sy*v,b+m*t+h))
            outline = [(-.096,-.096),(.312,-.096),(.312,.018),(.183,.058),
                       (.058,.183),(.018,.312),(-.096,.312)]
            if sx*sy < 0:
                outline.reverse()
            verts = [corner(u,v,h) for h in (.325,.39) for u,v in outline]
            n = len(outline)
            faces = [tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]
            faces.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
            solid(trim_metal,"天窗铜护角",brass,(0,0,0),verts,faces,.012)
            for u,v,r in ((.004,.004,.032),(.239,-.028,.024),(-.028,.239,.024)):
                bolt(corner(u,v,.39),normal,r,bronze)


for main_roof in (True,False):
    for outward in SIDES:
        fascia(main_roof,outward)
