"""Front deck furnishings. Executed in cabin_veranda.py's local frame."""
from math import tau
from random import Random

mail = collection("门侧 · 嵌入式信箱", 3, walls)
seat = collection("东翼 · 软垫长凳", 3, walls)
border = collection("临海 · 挂篮与转角花箱", 4, walls)
garden = collection("陶器 · 入口与东翼", 4, walls)


def finish(name, color, kind, rough=.55):
    m = material(name,color,rough)
    m["surface"] = kind
    return m


def smooth(obj):
    for f in obj.data.polygons:
        f.use_smooth = True
    return obj


# Mailbox depth fits the space between the glazing and the outer edge of
# the battens. A single pickable primitive includes the recessed slot.
navy = finish("信箱 · 海蓝烤漆","125269","Metal",.27)
bronze = finish("拉丝青铜","B67336","Metal")
ink = finish("投信口内侧","0C1B22","Metal")
gold = finish("香槟金","FFCF75","Metal",.26)


def mailpoint(x,z,d):
    return (mail_x+x,fy-d,mail_z+z)


def plate(name,mat,w,h,z,d,t,x=0):
    box(mail,name,mat,mailpoint(x,z,d),(w,t,h),.006)


def screw(x,z,r,d,mat):
    profile(mail,"信箱五金",mat,mailpoint(x,z,d),arc(r,0,tau,14)[:-1],.018,.003)


plate("嵌箱",ink,.782,.78,0,.181,.135)
plate("嵌铜框",bronze,.83,.814,0,.256,.027)
plate("面板暗缝",ink,.764,.746,0,.271,.018)
plate("蓝釉门板",navy,.731,.713,0,.282,.021)
for s in SIDES:
    plate("铜框立边",brass,.02,.802,0,.274,.021,s*.402)
    plate("铜框横边",gold,.792,.015,s*.394,.274,.023)
    for t in SIDES:
        screw(s*.317,t*.301,.015,.297,brass)
    plate("合页",bronze,.029,.107,s*.188,.291,.037,-.36)
    plate("信槽端面",brass,.021,.109,.201,.315,.044,s*.248)
plate("投信暗槽",ink,.482,.089,.201,.295,.015)
plate("下折口",brass,.509,.018,.151,.313,.044)
box(mail,"斜面雨盖",gold,mailpoint(0,.253,.326),(.542,.094,.024),.005,(.21,0,0))
for x,z,r,d,m in [(.27,-.082,.041,.30,bronze),(.27,-.082,.032,.319,gold),
                   (.27,-.082,.012,.33,ink)]:
    screw(x,z,r,d,m)
for a,b in [((-.168,0),(.168,0)),((-.168,-.191),(.168,-.191))]:
    span(mail,"信封边",gold,mailpoint(*a,.301),mailpoint(*b,.301),.014)
for s in SIDES:
    for a,b in [((.168,0),(0,-.113)),((.168,-.191),(.063,-.078)),((.168,0),(.168,-.191))]:
        span(mail,"信封折纹",brass,mailpoint(s*a[0],a[1],.303),mailpoint(s*b[0],b[1],.303),.014)
screw(0,-.109,.026,.316,gold)
for piece in mail.objects:
    piece["part"] = "Mail"


def tube(group,name,mat,path,radii,n=8):
    """A tapered, round sweep, with the cross section transported along the branch."""
    path = list(map(Vector,path))
    vs,fs = [],[]
    for i,p in enumerate(path):
        axis = (path[min(i+1,len(path)-1)]-path[max(0,i-1)]).normalized()
        if i==0:
            side = axis.orthogonal().normalized()
        else:
            side = (side-axis*side.dot(axis)).normalized()
        up = axis.cross(side)
        r = radii[i] if isinstance(radii,list) else radii
        for j in range(n):
            a = tau*j/n
            vs.append(p+r*(cos(a)*side+sin(a)*up))
            if i:
                k,l = i*n+j,i*n+(j+1)%n
                fs.append((k-n,l-n,l,k))
    return smooth(solid(group,name,mat,(0,0,0),vs,fs,0))


def rounded(w,d,r):
    return [(s*(w/2-r)+r*cos(i*pi/2+j*pi/10),t*(d/2-r)+r*sin(i*pi/2+j*pi/10))
            for i,(s,t) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))) for j in range(6)]


cloth = finish("细帆布","FFECC9","Stone")
piping = finish("沙色滚边","E4B574","Stone")
stripe = finish("条纹 · 蓝绿","267783","Stone")
cx,cy = 14.11,-5.982
# Furniture backs against the siding below the two sconces. Keep the tread clear.
for s in SIDES:
    for t in SIDES:
        x,y = cx+s*1.645,cy+t*.26
        box(seat,"榫脚",reed,(x,y,F+.183),(.164,.159,.366))
        box(seat,"防潮铁靴",iron,(x,y,F+.046),(.17,.165,.092))
        box(seat,"脚套黄铜线",brass,(x,y,F+.096),(.172,.166,.016))
    box(seat,"长凳牙条",oak,(cx,cy+s*.265,F+.301),(3.31,.091,.155))
    for x in (cx-1.64,cx+1.64):
        profile(seat,"榫钉",brass,(x,cy+s*.346,F+.3),arc(.022,0,tau,12)[:-1],.023)
profile(seat,"座板倒圆",reed,(cx,cy,F+.398),rounded(3.9,.795,.082),.103,.019,True)
profile(seat,"座板下口",honey,(cx,cy,F+.357),rounded(3.91,.802,.082),.022,.004,True)


def cushion(x):
    verts,faces=[],[]
    for h,inset in ((.448,.062),(.463,.022),(.49,0),(.55,.003),(.586,.037),(.6,.125)):
        line = rounded(1.905-inset*2,.746-inset*2,.116-inset*.57)
        n = len(line)
        for i,(u,v) in enumerate(line):
            k=len(verts)
            verts.append((x+u,cy+v,F+h))
            if k>=n:
                j=k+1 if i<n-1 else k+1-n
                faces.append((k-n,j-n,j,k))
    faces.extend([tuple(reversed(range(n))),tuple(range(len(verts)-n,len(verts)))])
    smooth(solid(seat,"鼓面坐垫",cloth,(0,0,0),verts,faces,0))
    for h in (.476,.559):
        line=[(x+u,cy+v,F+h) for u,v in rounded(1.895,.74,.109)]
        tube(seat,"双道滚边",piping,line+[line[0]],.009,6)


for s in SIDES:
    cushion(cx+s*.966)


def pillow():
    # Pinch the seams at the corners, bow the striped faces around the filling.
    def point(u,v,s):
        fill = max(0,(1-u*u)*(1-v*v))**.5
        x = .366*u*(.92+.08*v*v)+.043*v
        h = .328*v*(.88+.12*u*u)+.026*u
        return (cx+1.235+x,cy+.12+h*.4+s*(.155*fill+.014),F+.901+h)
    vs,fs,slots = [],[],[]
    n=12
    for s in SIDES:
        for i in range(n+1):
            for j in range(9):
                k=len(vs)
                vs.append(point(i*2/n-1,j*.25-1,s))
                if i and j:
                    face = (k-10,k-1,k,k-9)
                    fs.append(face if s<0 else face[::-1])
                    slots.append(i%2)
    edge = [i*9 for i in range(n+1)]+list(range(n*9+1,n*9+9))
    edge += [i*9+8 for i in reversed(range(n))]+list(range(7,0,-1))+[0]
    mid=len(vs)//2
    for a,b in zip(edge,edge[1:]):
        fs.append((b,a,a+mid,b+mid))
        slots.append(0)
    obj=smooth(solid(seat,"海蓝条纹靠枕",cloth,(0,0,0),vs,fs,0))
    obj.data.materials.append(stripe)
    obj.data.polygons.foreach_set("material_index",slots)
    tube(seat,"靠枕嵌绳",cloth,[vs[i] for i in edge],.011,6)


pillow()

glaze = finish("半哑青瓷釉","48928C","Ceramic",.62)
soil = finish("松土","413529","Stone")
rope = finish("麻绳","CE9F63","Stone")
willow = finish("藤编","A36839","Stone")
bark = material("橄榄树 · 树皮","855132")
rng=Random(781)
rand=rng.uniform


def turned(group,name,m,p,levels,n=28):
    # Rings share vertices for a continuous glazed silhouette.
    v,f=[],[]
    for i,(z,r) in enumerate(levels):
        for j in range(n):
            a=tau*j/n
            v.append((r*cos(a),r*sin(a),z))
            if i:
                k,l=i*n+j,i*n+(j+1)%n
                f.append((k-n,l-n,l,k))
    if levels[0][0] == 0:
        f.append(tuple(reversed(range(n))))
    return smooth(solid(group,name,m,p,v,f,0))


def planter(x,y,r,h,shallow=False):
    p=(x,y,F)
    # Distinct wheel profiles for a tall jar and a shallow bulb bowl. The
    # unglazed foot and rolled rim are part of the body, not floating rings.
    belly = [(0,.55,"483023"),(.044,.58,"855739"),(.062,.578,"BF905B"),
             (.069,.562,"563825"),(.078,.609,"493C2F")]
    if shallow:
        belly += [(.122,.692,"326665"),(.25,.847,"548F86"),(.44,.965,"76A996"),
                  (.576,1,"A1C0A7"),(.683,.994,"BFCBB1"),(.778,.958,"D0CEAC"),
                  (.833,.906,"CEE0C1"),(.873,.847,"90AD94")]
        neck=.838
    else:
        belly += [(.117,.66,"204744"),(.21,.744,"28645F"),(.36,.844,"42897A"),
                  (.54,.952,"499787"),(.681,1,"58A494"),(.755,.994,"7DB3A0"),
                  (.804,.957,"8DB8A1"),(.845,.894,"6AA18D"),(.875,.797,"4D8C7E"),
                  (.90,.752,"336D63")]
        neck=.746
    belly += [(.919,neck,"244D4B"),(.937,neck+.012,"609684"),
              (.944,neck+.044,"755131"),(.96,neck+.055,"B58656"),
              (.987,neck+.051,"B99668"),(1,neck+.03,"DAB785"),
              (1,neck-.047,"A57749"),(.974,neck-.062,"60422E"),(.82,neck-.07,"30261D")]
    sides=36
    pot=turned(garden,"粉青花钵" if shallow else "海青釉罐",glaze,p,
               [(h*z,r*w) for z,w,_ in belly],sides)
    colors=pot.data.color_attributes.new(name="Larch",type="FLOAT_COLOR",domain="POINT")
    for i,(z,w,code) in enumerate(belly):
        for j in range(sides):
            a=tau*j/sides
            k=i*sides+j
            # Very slight variation in the height of the thrown lip.
            pot.data.vertices[k].co.z += z*.0035*sin(4*a+x)
            c=rgb(code)
            wash=1+.055*cos(5*a+y+z)+.029*sin(9*a+z)
            colors.data[k].color=(*(v*wash for v in c[:3]),1.)
    pot.data.update()
    profile(garden,"栽培土",soil,(x,y,F+h*.902),arc((neck-.06)*r,0,tau,sides)[:-1],.018,0,True)
    return Vector((x,y,F+h*.902))


# Leaf and petal geometry is batched by plant. Pigment at the root is shaded,
# while tips receive skylight. One indexed, double-sided GLB primitive.
leafmat = finish("枝叶与花瓣","FFFFFF","Leaves")
for m in (leafmat,glaze):
    pigment=m.node_tree.nodes.new("ShaderNodeVertexColor")
    pigment.layer_name="Larch"
    m.node_tree.links.new(pigment.outputs["Color"], m.node_tree.nodes.get("Principled BSDF").inputs["Base Color"])
greens = ("26634D","428053","7B9F4C","A4BA53","54934E")
silvers = ("426D4E","7D9A54","A2B765","BEC87E","4D8568")
up = Vector((0,0,1))
vine_green = finish("藤蔓 · 青茎","52703B","Stone")

# Width samples along the blade, excluding its base and tip.
oval = (.50,.84,1,.94,.69,.36)
lance = (.63,1,.75)
heart = (.69,.96,1,.93,.75,.53,.30,.13)


def radial(a):
    return Vector((cos(a),sin(a),0))


class Spray:
    def __init__(self):
        self.points,self.faces,self.tint=[],[],[]
        self.blades=[]

    def add(self,points,faces,color,factors,coords=None):
        start=len(self.points)
        self.points.extend(points)
        self.faces.extend(tuple(start+j for j in f) for f in faces)
        self.blades.extend(coords if coords is not None else [0.,0.]*len(points))
        c=rgb(color)
        for k in factors:
            self.tint.extend([min(1,k*v) for v in c[:3]]+[1])

    def leaf(self,p,d,w,color,curl=.18,shape=lance,normal=up,twist=.24):
        # Sweep the two half-blades around a curved spine. Project the
        # preferred normal onto the blade so trailing leaves can face out.
        axis=d.normalized()
        side=normal.cross(axis).normalized()
        face=axis.cross(side)
        vs,fs,tones,uv=[p],[],[.29],[.5,.02]
        for k,width in enumerate(shape):
            t=(k+1)/(len(shape)+1)
            i=len(vs)
            spine=p+t*d+face*(4*t*(1-t)*d.length*curl)
            off=side*(w*width)
            fold=face*(w*width)
            roll=twist*(2*t-.45)
            # Broad basal lobes curve back towards the petiole.
            lobe=d*(.232*max(0,1-3*t)) if shape is heart else Vector()
            vs.extend((spine-off-fold*(.205+roll)-lobe,spine,
                       spine+off-fold*(.205-roll)-lobe))
            shade=.49+.55*t+.17*sin(pi*t)
            tones.extend((shade*.86,shade*1.11,shade*.95))
            uv.extend((0,t,.5,t,1,t))
            if k:
                fs.extend(((i-3,i,i+1,i-2),(i-2,i+1,i+2,i-1)))
            else:
                fs.extend(((0,1,2),(0,2,3)))
        vs.append(p+d)
        fs.extend(((i,i+1,i+3),(i+1,i+2,i+3)))
        tones.append(1.19)
        uv.extend((.5,1))
        self.add(vs,fs,color,tones,uv)

    def daisy(self,p,axis,r):
        x = axis.orthogonal().normalized()
        y = axis.cross(x).normalized()
        def ray(a):
            return x*cos(a)+y*sin(a)
        offset = rand(0,tau)
        for j in range(8):
            a = offset+tau*j/8
            v=ray(a)*r
            tip=p+axis*.2*r+v*.73
            b=ray(a+pi/2)*r*.228
            self.add([p,tip-b,p+v*.992+axis*r*.32-b*.64,p+v*1.03+axis*r*.32+b*.64,tip+b],
                     [(0,1,2,3,4)],"FFF9E5",(.60,.95,1.12,1.02,.89))
        self.add([p+axis*(.144*r)+ray(tau*j/6)*r*.29 for j in range(6)],
                 [(0,1,2,3,4,5)],"FFA51B",(1,1,.9,.77,.91,1))

    def save(self,group,name):
        o=smooth(solid(group,name,leafmat,(0,0,0),self.points,self.faces,0))
        colors=o.data.color_attributes.new(name="Larch",type="FLOAT_COLOR",domain="POINT")
        colors.data.foreach_set("color",self.tint)
        coords=o.data.attributes.new("Blade","FLOAT2","POINT")
        coords.data.foreach_set("vector",self.blades)
        return o


def tuft(plant,p,count,reach,height):
    for i in range(count):
        a=2.4*i+rand(-.25,.25)
        r=rand(.39,1.)
        d=radial(a)*r*reach+up*height*(1.09-r)*rand(.72,1.17)
        plant.leaf(p+radial(a)*.039,d,reach*rand(.104,.205),rng.choice(greens[:3]),
                   rand(.13,.29),oval,twist=rand(-.5,.5))


def daisies(group,plant,p,r,h,count):
    for i in range(count):
        a=i*2.4
        d=radial(a)*r*sqrt(i/count)
        flower=p+d+up*h*rand(.87,1.06)*(1-.42*i/count)
        v=(radial(a)*.8+Vector((0,-.72,1-.48*i/count))).normalized()
        tube(group,"雏菊梗",vine_green,[p,flower],.004,4)
        plant.daisy(flower,v,rand(.065,.097))


def hydrangea(plant,p,r,root,index,*,with_stem=True,skirt=0):
    # Each head has its own growing direction, pigment and random stream.
    # Darker, mature flowers droop over the skirt. Small pale buds open on top.
    seeds=Random(431+index)
    jitter=seeds.uniform
    colors=(("47449C","5A67C6","8895F2","B1C0FF","D7DCFF"),
            ("315C9B","307AC9","5AA7F4","94CAFF","CFE7FF"),
            ("5F50AB","7763C9","9D8CE8","B8ADFF","E3D8FF"))[index%3]
    axis=(p-root).normalized()
    head=(axis+up*.84+Vector((.07,-.65,.03))).normalized()
    side=head.cross(up).normalized()
    front=side.cross(head)
    stem=p-r*.47*head
    if with_stem:
        tube(garden if root.x>0 else border,"花梗",bark,[root,stem,p],[.008,.006,.004],5)
    for j in range(7):
        a=2.4*j+index
        # Broad, folded leaves with a raised central vein and waved margin.
        d=radial(a)
        cross=d.cross(up)
        o=root.lerp(stem,.52+j*.063)
        blade=d*r*jitter(1.28,1.76)+up*r*jitter(-.62,.26)
        w=r*jitter(.35,.57)
        vs,fs,factors=[],[],[]
        for k,b in enumerate((.015,.71,.93,.88,.54,.02)):
            t=k*.2
            m=o+blade*t+up*.58*r*sin(t*pi)
            for sign in (-1,0,1):
                vs.append(m+cross*sign*w*b+up*w*b*(.15 if not sign else -.15+sign*.07))
                factors.append((.45+.62*t)*(1.22 if not sign else .84))
            if k:
                for h in (3*k,3*k+1):
                    fs.append((h-3,h-2,h+1,h))
        coords=[v for k in range(6) for u in (0,.5,1) for v in (u,.02+.196*k)]
        plant.add(vs,fs,seeds.choice(("42794A","508345","699238","216955")),factors,coords)

    # A shaded inner head hides gaps between florets at grazing angles.
    # Tuck the bases of the florets into it rather than leaving them floating.
    points,faces,tones=[],[],[]
    for k,(z,width) in enumerate(((-.60,.12),(-.39,.68),(.03,.90),(.46,.765),(.741,.32),(.774,.014))):
        for j in range(12):
            a=tau*j/12
            points.append(p+r*(head*z+(side*cos(a)+front*sin(a))*width))
            tones.append(.39+.16*k)
            if k:
                i,b=k*12+j,k*12+(j+1)%12
                faces.append((i-12,i,b,b-12))
    plant.add(points,faces,colors[0],tones)

    # Short, overlapping florets on an uneven dome. Fold each rounded sepal
    # toward a pale outer edge, with a tiny recessed centre shared by four.
    for j in range(26+skirt):
        a=j*2.4+jitter(-.14,.14)
        z=1-1.49*j/26
        if j>=26:
            a=(j-26)*tau/skirt+index
            z=jitter(-.71,-.54)
        ray=side*cos(a)+front*sin(a)
        n=ray*sqrt(1-z*z)+head*z
        mid=p+(n-.14*head*z)*r*jitter(.897,.999)
        x=n.orthogonal().normalized()
        y=n.cross(x)
        turn=jitter(0,tau)
        size=r*jitter(.339,.421)*(.81 if j<3 else 1)
        shade=max(0,min(3,round(1.46+z*1.25+jitter(-.85,.55))))
        for k in range(4):
            angle=turn+k*pi/2+jitter(-.12,.12)
            d=(x*cos(angle)+y*sin(angle))*size*jitter(.914,1.074)
            w=(y*cos(angle)-x*sin(angle))*size*jitter(.415,.511)
            lift=n*size*jitter(.23,.47)
            points=[mid-.055*r*n,mid+.4*d-.734*w+lift*.42,mid+.69*d-w+lift*.84,
                    mid+.922*d-.79*w+lift,mid+1.012*d-.32*w+lift*.94,
                    mid+1.04*d+.289*w+lift*.862,mid+.872*d+.84*w+lift,
                    mid+.642*d+w+lift*.78,mid+.382*d+.678*w+lift*.48,
                    mid+.55*d+lift*.27]
            plant.add(points,[(9,i,(i+1)%9) for i in range(9)],
                      colors[shade+(seeds.random()<.21)],(.44,.78,.94,1.12,1.25,1.21,1.1,.91,.72,.59))
        points=[mid+n*size*.197]
        points.extend(mid+size*.161*(x*cos(tau*i/6)+y*sin(tau*i/6))-.033*r*n for i in range(6))
        plant.add(points,[(0,i+1,(i+1)%6+1) for i in range(6)],
                  "FFF0AD" if j<12 else "C3D9FF",(1,.68,.82,.64,.89,.66,.82))


def trail(plant,x,length,lean):
    # Arch over the wooden lip before the stem hangs free of the straps.
    p=Vector((x,by_box-.286,1.385))
    stem=[p+Vector((-.04,.186,-.094)),p+Vector((-.019,.09,.025))]
    phase=rand(0,tau)
    count=round(length/.058)+2
    for j in range(count):
        t=j/(count-1)
        start=p+Vector((.038*sin(phase+6*t)+lean*t,-.044*sin(pi*t),-length*t))
        stem.append(start)
        s=1 if j%2 else -1
        petiole=start+Vector((s*rand(.024,.043),-.042,.002-.017*t))
        tube(border,"叶柄",vine_green,[start,petiole],.004,4)
        size=(1-.55*t)*rand(.91,1.17)
        d=Vector((s*rand(.059,.105),-rand(.023,.103),-.115+.111*(1-t)**6))*size
        normal=Vector((s*rand(-.36,.52),-1,rand(.23,.93)))
        palette=("276552","408457","589961","8CB557","A7C960")
        plant.leaf(petiole,d,.062*size,palette[min(4,int(2.85*t)+rng.randrange(3))],
                   .124,heart,normal,s*rand(.16,.37))
    tube(border,"藤茎",vine_green,stem,[.009-.005*i/len(stem) for i in range(len(stem))],5)


# Front corner only. Straps go over the handrail and carry the weight from below.
bx,by_box=-7.16,-7.966
box(border,"花箱内胆",soil,(bx,by_box,1.091),(1.69,.405,.302))
for i in range(3):
    box(border,"花箱侧板",cedar[i],(bx,by_box, .982+.114*i),(1.78,.458,.107),.007)
box(border,"箱口",honey,(bx,by_box,1.274),(1.79,.473,.047))
box(border,"箱土",soil,(bx,by_box,1.298),(1.692,.408,.018))
for s in SIDES:
    x=bx+s*.719
    for y in (-8.208,-7.752):
        box(border,"抱箍",iron,(x,y,1.09),(.063,.026,.41))
    box(border,"钩头",iron,(x,-7.7,1.417),(.065,.164,.03))
    box(border,"钩背",iron,(x,-7.76,1.338),(.065,.033,.153))
    box(border,"托条",iron,(x,-7.983,.89),(.063,.475,.038))
    for z in (.982,1.21):
        profile(border,"黄铜钉",brass,(x,-8.225,z),arc(.017,0,tau,10)[:-1],.012,0)
plants=Spray()
for k in range(6):
    tuft(plants,Vector((bx-.713+.28*k,by_box,1.3)),13,.317,.43)
    tuft(plants,Vector((bx-.713+.28*k,by_box-.165,1.316)),8,.241,.18)
for i,(dx,dy,h,r) in enumerate([(-.633,.028,1.625,.194),(-.337,.064,1.776,.224),
                                (-.32,-.204,1.512,.167),(.016,-.115,1.669,.212),
                                (.211,.123,1.58,.143)]):
    hydrangea(plants,Vector((bx+dx,by_box+dy,h)),r,Vector((bx+dx*.85,by_box,1.297)),i)
daisies(border,plants,Vector((bx+.48,by_box,1.31)),.342,.518,20)
for x,h,lean in ((-.78,.441,-.073),(-.64,.284,.075),(.698,.673,.04),
                 (.53,.422,-.104),(.816,.316,.092)):
    trail(plants,bx+x,h,lean)
plants.save(border,"绣球 · 雏菊 · 银叶垂藤")


# Plaited hanging bowl on a three-cord sling under the first beam.
hx,hy=-7.46,-7.65
hook=main_z(hx)-.44
span(border,"吊篮铜钩",bronze,(hx,hy,hook+.395),(hx,hy,hook-.116),.044)
hp=(hx,hy,2.89)
turned(border,"藤篮",willow,hp,[(0,.087),(.10,.219),(.24,.285),(.33,.316),(.34,.261),(.22,.253)])
profile(border,"花泥",soil,(hx,hy,3.19),arc(.284,0,tau,22)[:-1],.035,0,True)
for i in range(7):
    z=.078+i*.04
    r=sqrt(z)*.38+.119
    turned(border,"藤篮编绳",rope,hp,[(z-.012,r-.009),(z,r),(z+.012,r-.008)],18)
for i in range(3):
    end=Vector(hp)+.316*radial(tau*i/3)+up*.303
    tube(border,"吊绳",rope,[(hx,hy,hook-.06),end,Vector(hp)],.015,6)
def frond(plant,root,a,reach,rise,fall,pairs):
    # A bowed rachis carries opposite pairs of leaflets. The outside
    # fronds turn down under gravity, the young shoots stay upright.
    ray=radial(a)
    across=up.cross(ray)
    lean=rand(-.147,.147)
    def path(t):
        along=.052+reach*(1-(1-t)**1.54)
        return root+ray*along+across*lean*t*t+up*(rise*t*(2-t)-fall*t*t*t)
    # Uniform parameter steps bunch the leaflets at the bend and leave a
    # bare drop. Measure the arc before distributing the paired leaflets.
    stem=[path(j/16) for j in range(17)]
    lengths=[0.]
    for p,q in zip(stem,stem[1:]):
        lengths.append(lengths[-1]+(p-q).length)
    def sample(t):
        distance=t*lengths[-1]
        k=next(i for i in range(1,len(stem)) if lengths[i]>=distance)
        return path((k-1+(distance-lengths[k-1])/(lengths[k]-lengths[k-1]))/16)
    tube(border,"蕨叶轴",vine_green,stem,[.008-.005*j/16 for j in range(17)],5)
    for j in range(pairs):
        t=.115+.855*j/(pairs-1)
        point=sample(t)
        tangent=(sample(t+.012)-sample(t-.012)).normalized()
        normal=tangent.cross(across).normalized()
        length=(.075+.148*reach)*(.76+.25*sin(1.29*pi*t))*(1-.33*t**4)
        for s in SIDES:
            spread=across*(s*(1-.24*t))
            d=(spread+tangent*(.44+.49*t)-normal*rand(.014,.18))*length
            palette=("287359","4D9042","68A83F","97BE4D")
            shade=min(3,int((t+.11)*2.5)+rng.randrange(2))
            plant.leaf(point,d,rand(.191,.241)*length,palette[shade],.135,
                       lance,normal,s*rand(.16,.374))
    plant.leaf(sample(.953),sample(1)-sample(.953)+.033*tangent,.016,"A2C452",.069,lance,normal)


tuft_basket=Spray()
for i in range(22):
    if i<13:
        reach,rise=rand(.464,.663),rand(.209,.38)
        fall=rise+rand(.113,.394)
    else:
        reach,rise=rand(.174,.43),rand(.36,.635)
        fall=rand(.041,.19)
    frond(tuft_basket,Vector(hp)+up*.29,i*2.4,reach,rise,fall,15 if i<13 else 8)
tuft_basket.save(border,"垂吊波士顿蕨")


# Keep the root collar broad: individual shoots spread across the soil
# and curve towards the light, with smaller, paler leaves at each tip.
p=planter(-3.02,-5.974,.303,.681)
plants=Spray()
for i in range(15):
    a=i*2.4
    ray=radial(a)
    side=up.cross(ray)
    radius=rand(.145,.228) if i<9 else rand(.025,.125)
    height=rand(.33,.539) if i<9 else rand(.54,.714)
    bend=rand(-.064,.064)
    def shoot(t):
        return p+ray*radius*(.43+.57*t*(2-t))+side*bend*t*t+up*(t*height-.018)
    tube(garden,"芳草分枝",vine_green,[shoot(t/4) for t in range(5)],[.012,.01,.008,.006,.003],5)
    for j in range(7):
        t=.14+j*.137
        for s in SIDES:
            size=rand(.91,1.08)*(1-.42*t*t)
            d=(radial(a+j*1.46)*s*.119+up*(.064+.095*t))*size
            palette=("285C48","42765B","609767","88AF69","B1C879")
            plants.leaf(shoot(t),d,.041*size,palette[int(3.1*t)+rng.randrange(2)],
                        .138,oval,twist=s*.292)
plants.save(garden,"海边香草")
p=planter(-2.374,-5.922,.245,.406,True)
plants=Spray()
tuft(plants,p,26,.309,.36)
daisies(garden,plants,p,.287,.39,22)
plants.save(garden,"雏菊")


# The olive grows outwards, away from the bench. Individual sprays follow
# the forked leader. The open centre shows the wind-bent trunk in silhouette.
p=planter(16.91,-6.072,.477,.861)
trunk = [p+Vector(d) for d in [(0,0,-.08),(.027,-.015,.18),(.22,.04,.42),
         (.149,.012,.66),(.265,.001,.846),(.498,.042,1.059),(.662,.055,1.45)]]
tube(garden,"海风橄榄",bark,trunk,[.131,.109,.09,.075,.068,.051,.01],12)
for i in range(5):
    tube(garden,"树根",bark,[trunk[1],p+.149*radial(i*1.25)+up*.052,
         p+.322*radial(i*1.25)-up*.019],[.069,.049,.013])
plants=Spray()
for i,(node,x,y,z) in enumerate([(3,-.295,-.03,1.391),(4,.183,-.24,1.60),(4,.19,.245,1.54),
                                  (5,.982,.015,1.41),(5,.57,-.025,1.993),(6,1.04,.125,1.746)]):
    start=trunk[node]
    tip=p+Vector((x,y,z))
    elbow=start.lerp(tip,.45)+Vector((rand(-.14,.14),rand(-.06,.06),-.098))
    tube(garden,"侧枝",bark,[start,elbow,tip],[.05,.037,.017],7)
    for j in range(7):
        shoot=tip+radial(j*2.4+i)*rand(.19,.405)+up*rand(-.042,.285)
        tube(garden,"梢枝",bark,[tip,shoot],[.019,.005],5)
        mid=tip.lerp(shoot,.65)
        for k in range(25):
            angle=k*2.4
            o=mid.lerp(shoot,rand(-.82,1.02))
            d=radial(angle)*rand(.09,.258)+up*rand(-.14,.23)
            plants.leaf(o,d,rand(.035,.061),rng.choice(silvers),.19)
plants.save(garden,"橄榄银叶")
p=planter(17.79,-6.127,.29,.409,True)
plants=Spray()
tuft(plants,p,28,.36,.519)
for i,(dx,dy,h,r) in enumerate([(-.159,-.119,.509,.183),(.032,.047,.682,.191),
                                (.191,-.12,.388,.165),(.235,.121,.586,.142)]):
    hydrangea(plants,p+Vector((dx,dy,h)),r,p,i+5)
plants.save(garden,"蓝绣球")

# Keep the climbing garden on the same leaf material and UV convention.
run_path(str(Path(__file__).with_name("cabin_garden.py")), init_globals=globals())
