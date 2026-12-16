"""Climbing garden. Called by cabin_porch.py, sharing its leaf material and UVs.

Batch stems by region and share the detailed leaf and flower meshes.
"""
from mathutils import Vector as V

canopy = collection("檐角 · 紫藤和茉莉", 4, lid)
border = collection("花园 · 绣球花境与花架", 4, base)
north = V((0,1,0))
sage = ("2C6552","477966","699567","79A867","91B574","BBD092")
ivy = ("174E38","216548","357447","52913D","7BA540","ACBD4D")
greens = ("1C5642","286046","457842","699343","8DA448","A3B959")
violet = ("6554AE","846BC8","A38BE4","BAA3F2","D2C0FF","E6DEFF")
rng = Random(668)
rand = rng.uniform


class Garden(Spray):
    """Batch the unique, tapered canes separately from their linked foliage."""

    def flush(self,group,name,part):
        # A separate bounding box for each side also lets Three cull the far border.
        self.save(group,name)["part"] = part
        self.__init__()


fol = Garden()


def path(points,count=5):
    """Catmull-Rom through the measured eave and wall contact points."""
    pts = list(map(V,points))
    out = []
    for i in range(len(pts)-1):
        a,b,c,d = pts[max(0,i-1)],pts[i],pts[i+1],pts[min(len(pts)-1,i+2)]
        for j in range(count):
            t = j/count
            out.append(.5*(b*2+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-3*c+d-a)*t**3))
    return out+[pts[-1]]


def along(pts,t):
    at = max(0,min(len(pts)-1,t*(len(pts)-1)))
    i = min(int(at),len(pts)-2)
    return pts[i].lerp(pts[i+1],at-i)


def twig(pts,r1,r2):
    # Small shoots sit among the leaves. Reserve round cross sections for the woody stems.
    width = 3 if r1 >= .016 else 2
    color = "76502E" if r1 >= .019 else "60793B"
    cross = (pts[-1]-pts[0]).orthogonal().normalized()
    vs,fs = [],[]
    for i,p in enumerate(pts):
        t = (pts[min(len(pts)-1,i+1)]-pts[max(i-1,0)]).normalized()
        cross = (cross-t*t.dot(cross)).normalized()
        b = t.cross(cross)
        radius = r1+(r2-r1)*i/(len(pts)-1)
        for j in range(width):
            vs.append(p+(cos(j*tau/width)*cross+sin(j*tau/width)*b)*radius)
            if i and (width == 3 or j == 0):
                a,u = i*width+j,i*width+(j+1)%width
                fs.append((a-width,u-width,u,a))
    fol.add(vs,fs,color,[1.]*len(vs))


def axis(n):
    a = n.orthogonal().normalized()
    return a,n.cross(a)


flora = run_path(str(Path(__file__).with_name("cabin_blossoms.py")), init_globals=globals())
blossom = flora["blossom"]
shoot = flora["shoot"]


def plume(pt,length,slant):
    """Wisteria racemes, with a curled hood and two side petals per pea flower."""
    def build(sprig):
        for i in range(30):
            t = i/30
            d = radial(i*2.398)
            p = -up*t+V((.073*t*t,0,0))
            scale = (.98-.67*t)*(1+.091*sin(2.28*i))
            side = up.cross(d)*scale*.069
            mid = p+(d*.112-up*.102)*scale
            col = violet[min(5,int(4.3*(1-t)+.77+.46*sin(i*2.73)))]
            lip = mid-up*scale*.052
            sprig.add([p,mid-side,lip-side*.89,lip+d*.02*scale,lip+side*.89,mid+side,mid+d*.028*scale],
                      [(0,1,6),(1,2,6),(2,3,6),(3,4,6),(4,5,6),(5,0,6)],col,
                      (.49,.84,1.07,1.24,1.1,.86,.98))
            for sign in (-1,1):
                sprig.leaf(p,mid-p+side*sign*.96-up*scale*.064,scale*.039,
                           violet[max(0,int(4-4*t))],.17,lance,d)
    tip = pt+V((slant*.49,0,-length))
    twig([pt,tip],.012,.003)
    flora["place"](canopy,"Wisteria",pt,pt-tip,rand(0,tau),(length,length,length),build)


def garland(pts,size,palette,kind=None,face=north,density=1):
    length = sum((p-q).length for p,q in zip(pts,pts[1:]))
    twig(pts,.037*size,.004)
    count = max(3,int(length*7*density))
    a,b = axis(face)
    seed = rand(0,tau)
    for i in range(count):
        t = (i+rand(.14,.86))/count
        center = along(pts,t)
        radius = size*(1-.78*t**3)*(.94+.13*cos(13*t+seed))
        angle = 2.4*i+seed
        d = a*cos(angle)+b*sin(angle)
        p = center+(d*rand(.055,.207)+face*rand(.054,.123))*radius
        twig([center,p],.011,.005)
        shoot(canopy,p,face+d*.31,angle,radius,palette,kind)
        if kind and t<.88 and rand(0,1)<.267+.15*sin(t*17.8+seed):
            for j in range(3):
                turn = angle*.716+2.4*j
                out = cos(turn)*a+sin(turn)*b
                q = p+(face*rand(.195,.308)+out*.166)*radius
                twig([p,p.lerp(q,.56)+up*.022,q],.007,.003)
                blossom(canopy,q,face+out*.72+up*.151,rand(.09,.157)*radius,kind)
    return pts


def facade_vines():
    # A bronze training wire rises from the short rail by the original flower box.
    face = V((-.18,-1,.18)).normalized()
    foot = V((-8.17,-7.73,1.38))
    hook = V((-8.17,-7.74,main_z(-8.17)-.54))
    span(canopy,"檐角牵引索",bronze,foot,hook,.024)
    for p in (foot,hook):
        box(canopy,"牵引索端座",brass,p,(.129,.105,.094),.012)
    stem = []
    for j in range(33):
        t = j/32
        a = .4+t*tau*1.54
        stem.append(V((-8.12-.08*t+.098*cos(a),-7.85+.028*t+.098*sin(a),1.33+3.01*t)))
    stem[0] = V((-7.97,-7.905,1.296))
    head = path([stem[-1],(-8.26,-8.10,4.54),(-8.29,-8.225,4.93),(-8.25,-8.216,5.23),
                 (-8.17,-8.034,5.48),(-8.066,-7.74,5.547)])
    garland(stem,.8,ivy,face=face)
    garland(head,1.22,greens,face=face,density=1.65)
    for j in range(4):
        p = along(stem,.18+.205*j)
        v = V(((-1)**j*rand(.18,.33),-.26,rand(.33,.61)))
        garland(path([p,p+v*.44+up*.12,p+v,p+v+up*.22]),.75,greens,face=face)

    def runner(start,xy,size,study=False):
        def height(x):
            return 4.54-.14*(x-DIVIDE) if study else main_z(x)
        pts = path([start]+[V((x,y,height(x)+h)) for x,y,h in xy])
        for p in pts[1:]:
            p.z = max(p.z,height(p.x)+.222)
        return garland(pts,size,greens,"Jasmine" if study else None,up,1.22)

    p = head[-1]
    sea = runner(p,[(-8.38,-6.75,.47),(-7.96,-5.56,.52),(-8.15,-4.07,.33),(-7.85,-2.4,.49),
                    (-7.04,-1.24,.4),(-6.64,-.08,.32),(-5.13,.62,.257)],1.14)
    sweep = runner(p,[(-7.34,-7.59,.46),(-6.45,-7.28,.43),(-5.47,-6.61,.35),
                      (-4.22,-6.98,.34),(-3.38,-6.71,.27)],1.02)
    middle = runner(along(sea,.135),[(-7.51,-5.91,.57),(-6.29,-5.1,.50),(-5.13,-4.83,.42),
                                    (-4.88,-3.81,.37),(-3.91,-3.07,.28)],1.08)
    tail = runner(along(sea,.36),[(-7.4,-3.67,.41),(-6.64,-2.58,.33),(-5.75,-2.55,.34),
                                  (-5.16,-1.98,.25)],.79)
    for curve,count,size in ((sea,13,1.1),(sweep,9,1.03),(middle,8,.99),(tail,5,.8)):
        for i in range(count):
            f = (i+rand(.12,.9))/count
            start = along(curve,f)
            a = rand(-1.4,1.6)+pi*(i%2)
            d = radial(a)*rand(.51,1.4)*size
            xy = []
            for u in (.28,.63,1):
                q = start+d*u+radial(a+pi/2)*sin(pi*u)*rand(-.32,.35)
                xy.append((min(-3.12,max(-8.86,q.x)),max(-7.976,q.y),.328+sin(pi*u)*rand(.108,.42)*(1-f)))
            runner(start,xy,size*(1-f*.45)*rand(.79,1.14))

    # Flower clusters drop below the metal rather than cutting through it.
    for j,(f,x,y,h) in enumerate(((0,-8.80,-8.144,.43),(.04,-8.44,-8.182,.78),(.10,-8.03,-8.274,.54),
                                  (.18,-7.62,-8.22,.66),(.26,-7.36,-8.21,.34),(.34,-6.88,-8.177,.49),
                                  (.61,-5.68,-8.14,.32))):
        q = along(sweep,f)
        end = V((x,y,main_z(x)+.16))
        segment = path([q,(q+end)*.5+up*.154,end,end+V((.04,-.13,-.19))])
        garland(segment,.89*(1-f*.5),greens,face=face,density=1.34)
        plume(segment[-1],h,-.065)
        if j in (1,3,4):
            plume(segment[-3],h*.74,.13)
    for j in range(7):
        p = along(sea,.10+j*.08)
        end = V((-9.119,p.y-.125,main_z(-8.91)+.029))
        segment = path([p,(-8.66,p.y,main_z(-8.66)+.50),(-9.016,p.y,main_z(-8.91)+.38),end])
        garland(segment,.81,ivy,face=up)
        if j%2 == 0:
            plume(segment[-1],rand(.35,.63),-.06)
    plume(along(stem,.91),.51,-.035)

    right = path([(17.77,-6.085,.73),(17.89,-5.72,1.05),(18.25,-5.66,1.38),
                  (18.53,-5.696,2.18),(18.57,-5.814,2.79),(18.65,-6.297,3.28),
                  (18.638,-6.327,3.645),(18.498,-6.14,3.92),(18.41,-5.74,3.95)])
    garland(right,.77,sage,"Jasmine",face)
    for dx,dy in ((-1.98,.31),(-1.39,.91),(-.48,1.86),(.33,1.57),(.65,.43),(-.93,.02)):
        start = along(right,rand(.905,.99))
        x,y = 18.53+dx,-5.96+dy
        runner(start,[(start.x*.6+x*.4,-5.69+dy*.38,.4),(x-.1,y,.26),(x-.25,y+.165,.256)],.688,True)
    fol.flush(canopy,"临海紫藤与书房茉莉","Veranda")


facade_vines()
run_path(str(Path(__file__).with_name("cabin_north.py")), init_globals=globals())
