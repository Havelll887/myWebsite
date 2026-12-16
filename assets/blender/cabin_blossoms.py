"""Linked meshes for climbing shoots, individual corollas and bedding plants.

A flower's local +Z points out of the corolla. Each template is built only
once. Its linked copies stay editable in Blender and share geometry in Three.
"""
from mathutils import Quaternion

templates = {}
petal_colors = {
    "Jasmine": ("E4E1CA","FBF7E0","FFFEF4"),
    "Clematis": ("6260AE","A49ADF","D9D5FF"),
    "Cream": ("E2A84C","FFD87B","FFF0B4"),
    "Salvia": ("594398","8B68CA","C2A7EC"),
}


def place(group, key, p, axis, angle, scale, build):
    if key not in templates:
        sprig = Spray()
        build(sprig)
        obj = sprig.save(group,key)
        templates[key] = obj.data
    else:
        obj = link(group,key,templates[key],p)
    obj["spray"] = key
    obj.location = p
    axis = axis.normalized()
    obj.rotation_mode = 'QUATERNION'
    obj.rotation_quaternion = Quaternion(axis,angle) @ up.rotation_difference(axis)
    obj.scale = scale


def whorl(sprig,center,count,radius,lift,width,color,phase):
    """Fold each petal about a midrib and turn the rounded lip back into the light."""
    for i in range(count):
        t = phase+i*tau/count
        d = radial(t)*radius*(1+.066*sin(i*5.38+phase))
        w = radial(t+pi/2)*radius*width
        h = up*lift
        def point(x,y,z):
            return center+d*x+w*y+h*z
        pts = [center,point(.36,-.68,.49),point(.72,-1,.91),point(.932,-.77,1.06),
               point(1,-.275,1),point(1.018,.348,1.14),point(.89,.81,1.04),
               point(.68,1,.79),point(.31,.62,.42),point(.64,0,.39)]
        sprig.add(pts,[(9,j,(j+1)%9) for j in range(9)],color,
                  (.34,.61,.85,1.06,1.16,1.19,1.03,.79,.64,.9))


def calyx(sprig,size):
    """Sepals meet the stalk below the bloom, including when viewed from under an eave."""
    for i in range(5):
        d = radial(i*tau/5)
        w = up.cross(d)*size*.142
        root = -up*size*.218
        tip = d*size*.61+up*size*.053
        mid = d*size*.296-up*size*.096
        sprig.add([root,mid-w,tip,mid+w,mid+up*.05],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],
                  "59763E",(.39,.79,1.18,.81,1.02))


def pollen(sprig,h,r):
    center = up*h
    ring = [center+radial(i*tau/9)*r for i in range(9)]
    sprig.add(ring+[center+up*.081],[(i,(i+1)%9,9) for i in range(9)],
              "E29932",(.78,1,.9,1.2,1.1,.9,1,.86,1,1.31))
    for i in range(10):
        a = i*tau/10
        start = center+radial(a)*(.9*r)
        tip = start+up*(.077+.039*sin(i*2.4))+radial(a)*r*.31
        side = radial(a+pi/2)*.035
        sprig.add([start-side*.453,start+side*.453,tip,tip-side,tip+side,tip+up*.051],
                  [(0,1,2),(3,4,5)],"FFD96B",(.55,.76,1.03,.94,1.08,1.34))


def rose(sprig,stage):
    # The petal arcs overlap around a low centre. Open outer petals curl
    # outward at the edge while the younger inner petals fold into a spiral.
    calyx(sprig,1)
    closed = stage=="RoseBud"
    cup = stage=="RoseCup"
    layers = [(7,1,.305,"FFD2AF"),(6,.796,.452,"FBA07F"),
              (5,.591,.576,"EB7960"),(4,.395,.64,"E2664E"),(3,.222,.657,"BF4C38")]
    if closed:
        layers = [(4,.502,.97,"FCA889"),(3,.279,1.04,"E0674B")]
    for k,(count,r,h,color) in enumerate(layers):
        spread = pi/count*1.36
        for i in range(count):
            angle = i*tau/count+2.391*k
            phase = 2.147*i+k*.753
            height = h+.051*sin(phase)+(.126 if cup else 0)
            pts,faces,tones = [Vector()],[],[.385]
            for row in range(3):
                for j in range(7):
                    s = (j-3)/3
                    theta = angle+spread*s+(.324+.065*k)*row
                    rr = r*(1+.094*sin(phase))*(1-.27*s*s)
                    if row==0:
                        radius,z = rr*.621,height*.35+.058*s*s
                    elif row==1:
                        radius,z = rr*.866,height*.86+.067*s
                    else:
                        fold = .148*cos(3*s+phase)-.145*s
                        radius = rr*(1.03+fold-.14*cup-.415*closed-.047*k)
                        z = height+.087*(1-s*s)+.052*sin(5*s+phase)+.061*s-.122*s*s
                    pts.append(radial(theta)*radius+up*z)
                    tones.append((.617,.913,1.24)[row]*(1-.113*s*s))
                    idx = len(pts)-1
                    if j:
                        faces.append((0,idx-1,idx) if not row else (idx-8,idx-1,idx,idx-7))
            sprig.add(pts,faces,color,tones)
    if closed:
        # Close the gap between the furled inner petals, including side views.
        for j in range(9):
            a = tau*j/9
            b = tau*(j+1)/9
            p,q = radial(a)*.228,radial(b)*.228
            sprig.add([Vector(),p+up*.54,q+up*.54,p*.64+up*.906,q*.64+up*.906,up*1.019],
                      [(0,2,1),(1,2,4,3),(3,4,5)],"D96455",(.42,.73,.79,.98,1.02,1.23))
        for j in range(5):
            d = radial(j*tau/5)
            sprig.leaf(-up*.162,d*.45+up*.893,.121,"537435",.112,oval,d)
    else:
        pollen(sprig,.622 if not cup else .733,.149)


def corolla(sprig,kind):
    if kind.startswith("Rose"):
        rose(sprig,kind)
        return
    if kind=="Daisy":
        sprig.daisy(Vector(),up,1.)
        calyx(sprig,.707)
        return
    _,mid,light = petal_colors[kind]
    if kind=="Salvia":
        whorl(sprig,up*-.12,3,.664,.947,.61,mid,.16)
        whorl(sprig,up*.32,3,.479,.59,.66,light,.76)
        return
    calyx(sprig,.83)
    whorl(sprig,up*-.095,6 if kind=="Clematis" else 5,1,.44,.455,mid,.185)
    whorl(sprig,up*.052,5,.326,.202,.462,light,.62)
    pollen(sprig,.239,.169)


def blossom(group,p,n,r,kind):
    turn = rand(0,tau)
    if kind=="Rose":
        if r<.086 or turn<.74:
            kind = "RoseBud"
            n = n+up*.416
        elif turn<2.67:
            kind = "RoseCup"
    place(group,kind,p,n,turn,(r,r,r*rand(.84,1.17)),lambda sprig: corolla(sprig,kind))


def shoot(group,p,n,turn,size,pal,flower=None):
    # A climbing rose has paired leaflets and a terminal blade. The white
    # climber carries opposite leaves, wisteria has a longer drooping stem.
    if flower=="Rose":
        key = "RoseLeaf"
    elif flower=="Clematis" or (flower is None and group==canopy):
        key = "WisteriaLeaf"
    else:
        key = "SilverLeaf" if pal is sage else "Woodbine" if pal is ivy else "JasmineLeaf"

    def build(sprig):
        if key in ("RoseLeaf","WisteriaLeaf"):
            is_rose = key=="RoseLeaf"
            colors = (("215142","37653C","487C45","659646") if is_rose else
                      ("296044","3B8048","669C50","8FB352"))
            shape = (.39,.733,.942,1,.912,.764,.535,.284) if is_rose else oval
            def spine(t):
                return Vector((.469*t,.038*sin(pi*t),.086*sin(t*pi)-.084*t*t))
            for k in range(4):
                base,tip = spine(k/4),spine((k+1)/4)
                sprig.add([base-Vector((0,.005,0)),base+Vector((0,.005,0)),
                           tip+Vector((0,.004,0)),tip-Vector((0,.004,0))],
                          [(0,1,2,3)],"6C853A",(.6,.88,1,.78))
            for j in range(7):
                level = j//2
                side = (-1)**j if j<6 else 0
                t = .126+.262*level+.023*side
                length = (.22,.209,.173,.203)[level]
                d = Vector((.5+.096*level if side else 1.,side*.856,.162*sin(j*1.7)-.136*level))
                sprig.leaf(spine(t),d.normalized()*length,length*(.312 if is_rose else .214),
                           colors[level],.148,shape,up,side*.278)
            return
        thin = key=="SilverLeaf"
        direction = Vector((.321,-.018,.081))
        sprig.leaf(Vector(),direction,.007,pal[2],.023,lance)
        for i in range(5):
            side = (-1)**i
            a = side*(1.22-.128*i) if i<4 else 0
            length = (.251,.21,.236,.184,.19)[i]
            d = radial(a)*length+up*(.027,.068,-.058,.064,-.053)[i]
            sprig.leaf(direction*(.108+.21*i),d,length*(.213 if thin else .32),
                       pal[(1,2,1,3,4)[i]],.133+.037*sin(i),oval,up,.229*cos(a*1.81))

    place(group,key,p,n,turn,(size*.878,size,size),build)


def flower_head(group,p,stem,r,index):
    # Reuse the porch flower heads. Garden visitors can also see below the skirt.
    def build(sprig):
        hydrangea(sprig,up*.83,.225,Vector(),index,with_stem=False,skirt=9)
    size = r/.225
    place(group,"Hydrangea"+str(index),p,stem,pi+rand(-.713,.713),
          (size,size,stem.length/.83),build)


def grass_blades(group,p,h,w,ears):
    def build(sprig):
        for k in range(21):
            d = radial(k*2.4)
            side = up.cross(d)*(.047+.016*cos(k*3.1))
            start = d*(.13+.096*sin(k*3.97))
            reach = .67+.46*sin(k*1.365)
            points,faces,tones = [],[],[]
            for i in range(6):
                t = i/5
                pos = start+d*reach*(.17*t+.83*t*t)+up*t*(1.26-.79*reach*t+.123*cos(k))
                pos += side*sin(t*4.2)*.79
                half = side*(1.06-t**2)
                j = 2*i
                points.extend((pos-half,pos+half))
                tones.extend((.335+.73*t,.43+.76*t))
                if i:
                    faces.append((j-2,j-1,j+1,j))
            sprig.add(points,faces,("478140","749B42","7B9240","A0AD4C","B4B654")[k%5],tones)
        if ears:
            for k in range(5):
                d = radial(k*2.4)
                q = d*.75+up*(.916+.14*sin(k*1.92))
                sprig.leaf(Vector(),q,.013,"9E9344",.035,lance,north)
                v = (up+d*.57)*.316
                for j in range(9):
                    direction = v*.311+radial(2.38*j)*(.093-.005*j)
                    sprig.leaf(q+v*(j*.099),direction,.04,"F1CE83",.135,lance,north)
    place(group,"Oats" if ears else "Sedge",p,up,rand(0,tau),(w,w,h),build)
