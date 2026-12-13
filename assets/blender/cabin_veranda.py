"""Fixed terrace joinery and textile shades. Run from cabin_detail.py."""
from random import Random

screens = collection("通风 · 木百叶与窗边帷幔", 3, walls)
shade = collection("临海深檐 · 帆布遮阳", 3, lid)
boxes = collection("栏外花槽 · 海滨植物", 4, walls)
linen = material("帆布 · 暖白", "FFF0CE", .88)
hem = material("包边 · 沙色", "D4B689", .85)
for mat in (linen,hem):
    mat["surface"] = "Stone"
reed = material("百叶 · 柚木", "AC7146")
sapwood = material("百叶 · 端木", "CB925D")
deep = material("花槽 · 釉面青灰", "34595B")
deep["surface"] = "Stone"
rng = Random(122)


def textile(c, name, mat, grid, thickness=.006):
    """Two-sided folded fabric with closed selvedges for front-face rendering."""
    m,n = len(grid),len(grid[0])
    base = [Vector(v) for row in grid for v in row]
    normal = (base[1]-base[0]).cross(base[n]-base[0]).normalized()
    pts = base+[p-normal*thickness for p in base]
    sz = m*n
    faces = []
    for i in range(m-1):
        for j in range(n-1):
            k = i*n+j
            faces.extend(((k,k+1,k+1+n,k+n),(sz+k+n,sz+k+1+n,sz+k+1,sz+k)))
    ring = [*range(n),*range(2*n-1,sz,n),*range(sz-2,sz-n-1,-1),*range(sz-2*n,0,-n)]
    for a,b in zip(ring,ring[1:]+ring[:1]):
        faces.append((a,sz+a,sz+b,b))
    return solid(c,name,mat,(0,0,0),pts,faces,0)


# The four shallow, scalloped linen panels are attached BELOW the west rafters.
# The valance hangs on the outside, clear of the pendant drops and the view.
for bay in range(4):
    start = post_rows[bay*2+2]+.088
    stop = post_rows[bay*2]-.088
    def edge(t, x):
        z = seat_z-.066+(x-eave_x-.19)*deck_pitch - (.149+.018*sin(6*pi*t))*4*t*(1-t)
        return (x,start+t*(stop-start),z)
    for suffix,mat,a,b in (("底布",linen,-8.06,-6.14),("包边",hem,-8.105,-8.06)):
        textile(shade,"檐下帆布 · "+suffix,mat,
                [[edge(j/20,x) for x in (a,b)] for j in range(21)],.012)
    def valance(t,h):
        sag = 4*t*(1-t)
        x = eave_x-.168-.086*sin(h*pi)*sag
        z = seat_z-.16-h*(.18+.285*sag)-.044*sin(h*pi)
        return x,start+t*(stop-start),z
    for mat,levels in ((linen,(.0,.36,.69,.935)),(hem,(.935,1))):
        textile(shade,"遮阳帆布垂边",mat,[[valance(j/18,h) for j in range(19)] for h in levels],.012)
    box(shade,"卷帘木轴",sapwood,(eave_x-.15,(start+stop)/2,seat_z-.128),(.098,stop-start+.12,.089))
    for t,y in enumerate((start,stop)):
        span(shade,"帆布压条",reed,edge(t,-8.10),edge(t,-6.11),.064)
        box(shade,"帆布吊扣",brass,(-8.115,y,seat_z-.094),(.084,.046,.096))


def curtain(x,y,sign,bottom,top,west=False):
    # A gathered waist, fuller hem and uneven vertical folds, tied to the post.
    sections = [(0,.51),(.13,.36),(.335,.176),(.36,.17),(.50,.417),(.76,.76),(1,1.03)]
    def point(h,w,j):
        t = j/24
        depth = (.018+.085*w)*sin(10*pi*t+.48*h)+.059*sin(h*pi)
        u = sign*(.024+t*w)
        z = bottom+(top-bottom)*h+.032*sin(t*5*pi)*(1-h)**8
        return (x-depth,y+u,z) if west else (x+u,y+depth,z)
    textile(screens,"束起的亚麻帘",linen,[[point(h,w,j) for j in range(25)] for h,w in sections])
    t = sign*.11
    z = bottom+.347*(top-bottom)
    box(screens,"织带",hem,(x-.056,y+t,z) if west else (x+t,y+.056,z),
        (.122,.214,.115) if west else (.214,.122,.115),.025)
    if west:
        box(screens,"檐下挂杆",reed,(x,y+sign*.53,top),(.054,1.12,.061))
    else:
        box(screens,"窗帘挂杆",reed,(x+sign*.53,y,top),(1.12,.054,.061))


for y in (post_rows[0],post_rows[-2]):
    curtain(eave_x+.051,y-.10,-1,F+.108,seat_z-.27,True)
for s in SIDES:
    curtain(CENTER+s*(portal_half-.30),fy+.164,-s,F+.045,3.45)
curtain(DIVIDE+.22,fy+.166,1,F+.057,3.18)
curtain(ex-1.34,fy+.166,-1,F+.057,3.18)


def louvres(a,b,y,z,top,angle):
    n = round((b-a)/.135)
    for i in range(n):
        x = a+(i+.5)*(b-a)/n
        h = top(x)-z
        box(screens,"柚木遮阳片",reed if i%3 else sapwood,(x,y,z+h/2),
            (.066,.132,h),.006,(0,0,angle))
    span(screens,"百叶下框",trim,(a,y,z),(b,y,z),.080,.144)
    span(screens,"百叶上框",trim,(a,y,top(a)),(b,y,top(b)),.080,.144)


# Screen the short returns to the land, away from the long sunset view.
louvres(-8.01,-5.21,10.315,1.465,lambda x: main_z(x)-.376,-.46)
louvres(-3.42,-2.24,fy-.185,F+.116,lambda _:4.475,.49)
louvres(10.19,11.50,fy-.185,F+.116,lambda _:4.475,-.49)
louvres(17.44,18.63,fy-.185,F+.116,lambda _:3.20,-.49)
for a,b,s in ((-5.28,-4.33,-1),(9.39,10.23,1)):
    for j in range(7):
        y = a+(b-a)*(j+.5)/7
        box(screens,"转角百叶",reed,(wx-.177,y,2.084),(.128,.051,3.275),.005,(0,0,s*.51))

# The outside band ties the deck together above the exposed, braced timber feet.
for z in (-.076,.021,.118):
    box(rail_trim,"西露台封板",trim,(-8.344,1.3,z),(.079,18.394,.083),.004)
box(rail_trim,"西露台滴水边",honey,(-8.38,1.3,.206),(.07,18.39,.065),.005)

# Shallow troughs on the OUTSIDE of the balustrade and under the fixed windows.
leaves = [material("滨海草 "+c,c) for c in ("356152","588354","729655","99AC61","A3B967")]
bloom = material("银白花序","FFF3CE")
for mat in (*leaves,bloom):
    mat["surface"] = "Stone"


def planter(x,y,z,w,turn=False,hanging=True):
    def pos(u,v,h):
        return (x+v,y+u,z+h) if turn else (x+u,y+v,z+h)
    def member(name,mat,h,l,d,t):
        box(boxes,name,mat,pos(0,0,h),(d,l,t) if turn else (l,d,t),.014)
    member("陶土花槽",deep,-.126,w,.31,.252)
    member("花槽木沿",sapwood,-.028,w+.02,.336,.05)
    member("土层",gap,-.004,w-.057,.279,.021)
    if hanging:
        for sign in SIDES:
            u = sign*w*.335
            span(boxes,"栏外挂架",iron,pos(u,.17,-.264),pos(u,.17,.308),.041)
            span(boxes,"挂架底托",iron,pos(u,.18,-.264),pos(u,-.146,-.264),.042)
            span(boxes,"挂架卡扣",iron,pos(u,.16,.303),pos(u,.26,.303),.036)
    # Fold each blade along its midrib. The tips arch outward over the lip.
    vs,fs,slots = [],[],[]
    for i in range(round(w*7)):
        u = (i+.5)/round(w*7)*w-.5*w
        v = rng.uniform(-.076,.076)
        scale = rng.uniform(.7,1.2)
        for j in range(6):
            a = rng.uniform(0,pi*2)
            r = rng.uniform(.095,.32)*scale
            h = rng.uniform(.165,.409)*scale
            b = rng.uniform(.027,.063)
            def leaf(t,s,height):
                return pos(u+r*t*cos(a)-s*sin(a),v+r*t*sin(a)+s*cos(a),height)
            k = len(vs)
            vs.extend([leaf(0,0,-.015),leaf(.41,-b,.72*h),leaf(.48,0,.92*h),leaf(.41,b,.72*h),leaf(1,0,h-.48*r)])
            slot = rng.randrange(len(leaves))
            for tri in ((0,1,2),(0,2,3),(1,4,2),(2,4,3)):
                face = tuple(k+t for t in tri)
                fs.extend((face,face[::-1]))
                slots.extend((slot,slot))
        if rng.random() < .57:
            h = rng.uniform(.295,.517)*scale
            span(boxes,"花茎",leaves[2],pos(u,v,0),pos(u+.058,v,h),.012,r=0)
            k = len(vs)
            vs.extend([pos(u+.058,v,h-.052),pos(u+.058,v,h+.101)])
            for j in range(5):
                vs.append(pos(u+.058+.044*cos(j*2*pi/5),v+.044*sin(j*2*pi/5),h))
                p,q = k+2+j,k+2+(j+1)%5
                fs.extend(((k,p,q),(k+1,q,p)) if turn else ((k,q,p),(k+1,p,q)))
                slots.extend((len(leaves),len(leaves)))
    mesh = solid(boxes,"滨海草与花穗",leaves[0],(0,0,0),vs,fs,0).data
    for mat in [*leaves[1:],bloom]:
        mesh.materials.append(mat)
    mesh.polygons.foreach_set("material_index",slots)


for y in (9.30,5.30,-4.70,-6.70):
    planter(-8.39,y,1.06,1.78,True)
for x in (-7.08,-4.876):
    planter(x,-7.925,1.06,1.92)
for x,w in ((-2.31,1.88),(10.31,1.92),(17.41,2.08)):
    planter(x,-5.72,F+.324,w,hanging=False)
    box(boxes,"窗下花槽底座",trim,(x,-5.714,F+.057),(w-.095,.292,.114))
