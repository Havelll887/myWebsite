"""Ray, a travelling surveyor. Blender 4.2+, run in a fresh background job.
Dimensions in metres. Shape coordinates are right/up/forward, facing +Z.
A patch is a rectangular quad cage with its own two-dimensional paint chart.
"""
import sys
from pathlib import Path
from math import pi, sin, cos, exp, sqrt, copysign
from mathutils import Vector, Matrix

sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from ray_bake import Workshop

studio = Workshop()
tau = 2*pi
sides = [-1,1]
iron='33323a'; dark='242029'; steel='797480'; copper='a86938'
brass='dd9956'; shine='ffce82'; boot='285356'; leather='693f32'
teal='527270'; ink='31222a'; ochre='bf641d'; yellow='f3a632'
cream='fff0b9'; lining='b66829'; glowing='ffb02e'
X=(1,0,0);Y=(0,1,0);Z=(0,0,1)
def rot(axis,a):
    return Matrix.Rotation(a,3,axis)

bone='Spine'
origin = Vector((0,0,0))
axes = Matrix.Identity(3)
def frame(name,base=(0,0,0),orientation=None):
    global bone,origin,axes
    bone=name
    origin=Vector(base)
    axes=orientation if orientation is not None else Matrix.Identity(3)

def radial(a,r,h):
    return Vector((r*sin(a),h,r*cos(a)))

def patch(label,col,rows,kind='metal',loop=True,reverse=False,close=False,detail=1):
    rows=[[origin+axes@Vector(p) for p in row] for row in rows]
    if reverse:
        rows=[list(reversed(row)) for row in rows]
    studio.add(label,bone,col,kind,rows,loop,close,detail)

def revolve(label,col,profile,point=(0,0,0),normal=Y,n=24,kind='metal',detail=1):
    q=Vector(Y).rotation_difference(Vector(normal).normalized())
    patch(label,col,[[Vector(point)+q@radial(tau*i/n,r,h) for i in range(n)]
            for r,h in profile],kind,detail=detail)

def ferrule(col,point,r,h,normal=Y,n=16,kind='metal',label='Ferrule'):
    k=min(h*.18,r*.14)
    t=h/2
    revolve(label,col,[(.00015,-t),(r-k,-t),(r,-t+k),(r,t-k),(r-k,t),(.00015,t)],point,normal,n,kind)

def oval(col,p,scale,n=12,lat=7,kind='metal',label='Stud',turn=None):
    rows=[]
    for j in range(lat+1):
        a=(j/lat-.5)*3.138
        row=[]
        for i in range(n):
            d=radial(tau*i/n,cos(a),sin(a))
            d=Vector((d.x*scale[0],d.y*scale[1],d.z*scale[2]))
            row.append(Vector(p)+(turn@d if turn else d))
        rows.append(row)
    patch(label,col,rows,kind)

def cord(col,points,r,kind='metal',n=6,loop=False,label='Welt'):
    path=[Vector(p) for p in points]
    ref=None
    rows=[]
    for j,p in enumerate(path):
        a=path[j-1] if loop or j else p
        b=path[(j+1)%len(path)] if loop or j+1<len(path) else p
        t=(b-a).normalized()
        if ref is None:
            ref=t.orthogonal().normalized()
        ref=(ref-t*ref.dot(t)).normalized()
        bit=ref.cross(t)
        rad=r[j] if isinstance(r,list) else r
        rows.append([p+rad*(ref*sin(tau*i/n)+bit*cos(tau*i/n)) for i in range(n)])
    patch(label,col,rows,kind,close=loop)

def band(col,ctr,r,w,normal=Y,n=32,kind='metal'):
    q=Vector(Y).rotation_difference(Vector(normal).normalized())
    cord(col,[Vector(ctr)+q@radial(tau*i/n,r,0) for i in range(n)],w,kind,7,True,'Rolled edge')

def post(col,a,b,r,kind='metal',n=10):
    cord(col,[a,b],r,kind,n,False,'Rod')

def form(x,k):
    return copysign(abs(x)**k,x)

# Helmet. The asymmetric peak rises above the eyes and falls at the ears.
# Each radial station controls the lip, crown, gauge and tilt independently.
head=(0,1.128,0)
frame('Head',head,rot('X',-.282))
def brim(a,t,lift=0):
    dip=exp(-((a-1.8)/.23)**2)*.012+exp(-((a-4.13)/.15)**2)*.011
    r=.288+.351*t+.007*t*(cos(3*a+.5)+.66*sin(5*a))
    h=.244-.159*t-.102*t*t
    h+=t*t*(.075*max(0,cos(a))**3+.028*sin(a+.23)-.018*cos(a*2)-dip)
    return radial(a,r,h+lift)
angles=[i*tau/96 for i in range(96)]
levels=[0,.045,.115,.175,.246,.345,.455,.568,.676,.762,.846,.922,.981,1]
patch('Storm brim',teal,[[brim(a,t) for a in angles] for t in levels],'enamel',reverse=True,detail=2)
patch('Bronzed underside','70503a',[[brim(a,t,-.021) for a in angles] for t in levels],'inside')
for t,d,c,r in [(1,-.009,brass,.015),(.985,.007,shine,.0036),(.946,.004,leather,.0026),(.69,-.024,copper,.003),(.13,.003,copper,.005),(.11,-.02,dark,.012)]:
    cord(c,[brim(a,t,d) for a in angles],r,'metal',8,True)
for i in range(8):
    a=tau*(i+.61)/8
    for off,c in [(0,'473c36'),(.008,'829083')]:
        cord(c,[brim(a+off,t,.0008) for t in levels],.0017,n=4)
    cord('493333',[brim(a,t,-.022) for t in levels],.0025,n=5)
    if i%2: continue
    # Curved folded straps follow the shell. End curls continue inside the lip.
    rows=[]
    straps=[(.491,.004),(.498,.013),(.52,.018),(.73,.018),(.951,.018),(1.009,.016),(1.041,.009),(1.044,-.014),(1.021,-.031),(.949,-.033),(.923,-.027)]
    for t,l in straps:
        rows.append([brim(a+u*.091*(1.21-.23*t),t,l-.005*abs(u)**5) for u in [-1,-.93,-.7,0,.7,.93,1]])
    patch('Brim clasp',brass,rows,'bronze',False,True)
    for s in sides:
        cord(copper,[row[0 if s<0 else -1] for row in rows],.004)
    p=brim(a,.62,.021)
    axis=radial(a,.65,.74)
    ferrule(leather,p,.033,.015,axis,20)
    ferrule(brass,p+axis*.012,.025,.019,axis,8)
    ferrule(shine,p+axis*.023,.012,.003,axis,8)
    for off in [-.058,.058]:
        oval(copper,brim(a+off,.899,.019),(.005,.005,.005),8,4)

# A stamped sunrise between the left clasp and the front panel seam.
# Lay out the motif in metres on the sloping shell, not on a flat plaque.
def crest(u,v,d):
    # Allow for the shallow viewing angle of the visor from the front.
    t=.595-v/.232
    a=-.666+1.07*u/(.288+.351*t)
    along=brim(a,t+.001)-brim(a,t-.001)
    across=brim(a+.001,t)-brim(a-.001,t)
    return brim(a,t)+along.cross(across).normalized()*d

sun=[]
for k in range(19):
    a=(k/18-.5)*3.12
    u=.042*sin(a)
    sun.append([crest(u,-.004+.042*cos(a)*j/7,.008+.002*cos(a)*sin(pi*j/7)) for j in range(8)])
patch('Sunrise relief',brass,list(zip(*sun)),'bronze',False)
rim=[(.042*cos(a*pi/24),-.004+.042*sin(a*pi/24)) for a in range(25)]
rim.extend((.042*(j/8-1),-.004) for j in range(1,16))
patch('Sunrise bevel',brass,[[crest(u*f,v*f,d) for u,v in rim]
      for f,d in [(1.035,-.001),(1.035,.005),(1,.0082)]],'bronze')
for j in range(7):
    a=(j+.5)*pi/7
    cord(brass,[crest(r*cos(a),-.004+r*sin(a),.004) for r in [.053,.056,.069,.073]],
         [.002,.0044,.0044,.0016],n=8,label='Sunbeam')
for v,w in [(-.018,.079),(-.036,.067)]:
    cord(brass,[crest(w*j/16,v+.0045*sin(j*pi/12+.45),.004) for j in range(-16,17)],
         [.0018]+[.0048]*31+[.0018],n=8,label='Tide')

revolve('Inner band',dark,[(.17,.154),(.279,.171),(.298,.191),(.307,.215),(.307,.236),(.291,.258)],n=64)
revolve('Crown',teal,[(.304,.236),(.31,.246),(.306,.259),(.285,.319),(.273,.341),(.254,.351)],n=64,kind='enamel',detail=2)
for r,h,w,c in [(.309,.245,.009,copper),(.307,.256,.004,shine),(.279,.335,.011,copper),(.276,.342,.005,shine),(.264,.351,.009,brass)]:
    band(c,(0,h,0),r,w,n=64)
for i in range(12):
    a=(i+.61)*tau/12
    ferrule(copper,radial(a,.297,.296),.015,.009,radial(a,1,.27),12)
    oval(brass,radial(a,.302,.298),(.011,.011,.011),8,5)
    if i%3==0:
        cord(dark,[radial(a-.105,.31,.25),radial(a-.105,.279,.335)],.003)
# A transparent, slightly flattened bell with broad curved cage ribs.
revolve('Bell glass','b6d9db',[(.256*cos(i*pi/40),.343+.216*sin(i*pi/40)) for i in range(21)],n=56,kind='glass')
for i in range(6):
    a=i*pi/3+.18
    arc=[]
    for j in range(21):
        t=j*pi/40
        arc.append([radial(a,.257*cos(t),.346+.219*sin(t))+radial(a+pi/2,u*.016,0)+radial(a,.008*cos(t),.008*sin(t))*(1-u**4) for u in [-1,-.83,0,.83,1]])
    patch('Dome ribs',brass,arc,'bronze',False)
    for k in [0,-1]:cord(copper,[row[k] for row in arc],.004,n=5)
ferrule(copper,(0,.576,0),.045,.018,n=24)
ferrule(brass,(0,.587,0),.033,.013,n=20)
revolve('Lamp base',copper,[(.105,.295),(.216,.322),(.204,.355),(.182,.361),(.145,.368)],n=40)
oval('ffcf79',(0,.352,0),(.142,.126,.142),28,12,'lamp','Lamp')

# The face is one continuous hollow-lipped shell around a recessed oval.
frame('Head',head)
def socket(a,x,y,d,shift=0,k=.86):
    return (x*form(sin(a),k),y*form(cos(a),k)+shift,d-.029*(x/.2)**2*sin(a)**2)
def mask(label,c,profiles,kind):
    patch(label,c,[[socket(tau*i/56,*p) for i in range(56)] for p in profiles],kind,reverse=True)
mask('Cast head','605354',[(.002,.002,-.261),(.099,.087,-.247),(.179,.161,-.2),(.241,.202,-.135),(.28,.233,-.04),(.284,.239,.04),(.271,.235,.103),(.248,.22,.158),(.22,.195,.21),(.205,.179,.238,.009),(.197,.174,.237,.011),(.189,.165,.215,.013)],'inside')
mask('Visor seal','34262a',[(.201,.177,.237,.011),(.192,.17,.242,.012),(.188,.167,.237,.013),(.183,.162,.221,.014)],'metal')
mask('Face','231c24',[(.19,.17,.226,.013),(.17,.154,.24,.014),(.149,.137,.252,.014),(.124,.116,.259,.015),(.094,.086,.263,.015),(.048,.049,.263,.015),(.001,.001,.263,.015)],'face')
for s in sides:
    for i in range(3):
        a=s*(1.94+i*.47)
        oval(brass,socket(a,.219,.19,.229,.003),(.005,.005,.005),8,4)
    ear=Vector((s*.264,-.05,.031))
    axis=(s,.018,.17)
    for i,(r,w,c) in enumerate([(.105,.054,dark),(.098,.041,copper),(.091,.03,brass),(.073,.018,leather),(.062,.014,'77452c'),(.039,.008,'56362c')]):
        ferrule(c,ear+Vector(axis)*[0,.019,.039,.055,.062,.067][i],r,w,axis,28)
    band(copper,ear+Vector(axis)*.071,.046,.006,axis)
    frame('Eye'+('L' if s>0 else 'R'),(s*.094,1.155,.255),rot('Y',s*.29))
    oval('b36425',(0,0,-.005),(.037,.085,.012),24,12,'metal','Iris frame')
    oval('ffb43d',(0,0,.0006),(.031,.076,.011),22,14,'eye','Optic')
    frame('Head',head)


frame('Spine')
revolve('Chassis',iron,[(.02,.429),(.135,.445),(.17,.495),(.165,.644),(.187,.789),(.127,.867),(.112,.976)],n=28)
for h in [.475,.499,.544,.602,.876]:
    band(steel,(0,h,0),.162 if h<.7 else .123,.011)
for s in sides:
    cord(copper,[(s*.097,.707,.125),(s*.052,.6,.157),(s*.053,.472,.157)],.008)
    ferrule(brass,(s*.042,.531,.165),.015,.012,Z,8)
# Raincoat cut on the bias. Folds radiate from two shoulder darts, underarm
# gussets tuck in, front edges fall away and the trailing panel hangs lower.
frame('Cape')
def cloth(a,t,s,d=0):
    cut=.018+.17*t**2.1
    b=cut+(pi-cut-.087*t**3)*a
    def pleat(x,w,k):
        return exp(-((b-x-k*t)/w)**2)
    fold=(.012*pleat(.32,.18,.12)-.009*pleat(.57,.135,.08)
          +.012*pleat(.86,.25,.1)-.015*pleat(1.34,.19,-.05)
          +.009*pleat(1.67,.24,-.16)-.012*pleat(1.91,.2,.01)
          +.013*pleat(2.13,.25,.1)-.012*pleat(2.56,.18,-.03)
          +.009*pleat(2.82,.197,.04))
    shoulder=sin(pi*t)**.9
    r=.16+.185*t+.007*shoulder+fold*(.55+.65*t)+d
    x=s*r*sin(b)*(1-.152*shoulder*sin(b)**4-.063*t*sin(b)**6)
    z=(r+.034*t)*cos(b)-.019*t*t
    y=.873-.464*t+t*t*(.019*cos(b)-.008*cos(4*b)+.006*sin(5*b))
    return Vector((x,y,z))

for s in sides:
    def panel(t,d=0):
        return [cloth(i/56,t,s,d) for i in range(57)]
    ts=[0,.056,.094,.155,.221,.29,.365,.442,.515,.59,.666,.73,.787,.836,.886,.932,.961,.984,1]
    patch('Oilskin',yellow,[panel(t) for t in ts],'fabric',False,s>0,detail=3)
    patch('Cape lining',lining,[panel(t,-.009) for t in ts],'lining',False,s<0)
    cord(ochre,panel(1,-.004),.0055,'fabric')
    for a in [0,1]:
        cord(ochre,[cloth(a,t,s,-.004) for t in ts],.005,'fabric')
        cord('ffd275',[cloth(.012 if not a else .988,t,s,.001) for t in ts],.0018,'fabric',4)
    # Paired ivory, reflective piping follows the true drape.
    for lo,hi in [(.829,.844),(.865,.895)]:
        patch('Selvedge',cream,[panel(t,.0026) for t in (lo,hi)],'fabric',False,s>0)

# Folded storm collar, hollow at the top with a rolled turnover at the jaw.
frame('Spine')
for s in sides:
    def lapel(a,t):
        b=.038+3.107*a
        r=.228+.026*t-.018*sin(pi*t)+.007*cos(3*b+2*t)
        y=.799+.119*t+.042*cos(b)-.012*sin(2*b+t)
        return radial(b*s,r,y)
    for inner in [False,True]:
        rows=[]
        for j in range(11):
            row=[]
            for i in range(37):
                p=lapel(i/36,j/10)
                row.append(Vector((p.x*.926,p.y,p.z*.926)) if inner else p)
            rows.append(row)
        patch('Turnover',ochre if inner else 'ec9827',rows,'fabric',False,(s<0)!=inner,detail=2)
    for t,col in [(1,'ffc553'),(0,'aa5519')]:
        cord(col,[lapel(i/36,t) for i in range(37)],.008,'fabric')
    cord(ochre,[lapel(0,i/10) for i in range(11)],.007,'fabric')
    ferrule(leather,(s*.047,.89,.239),.039,.028,Z,22)
    band(brass,(s*.047,.89,.256),.029,.006,Z,18)
ferrule('876340',(0,.89,.266),.019,.118,X,14)
cord(brass,[(0,.907,.224),(0,.912,.259),(0,.91,.283),(0,.888,.295),(0,.858,.291),(0,.848,.268),(0,.848,.253),(0,.88,.231)],.018,n=9,loop=True)
band('99572e',(0,.808,.275),.056,.016,Z,28)
band(brass,(0,.81,.284),.055,.011,Z,28)
# Articulated arms. Shoulder socket and attached sleeve share one transform.
for s in sides:
    name='Arm'+('L' if s>0 else 'R')
    frame(name,(s*.211,.799,.009),rot('Z',s*.729))
    oval('e9972a',(0,.003,0),(.081,.074,.081),22,10,'fabric','Shoulder')
    def cuff(a,t,d=0):
        r=.073+.052*t+.015*sin(t*pi)+.006*sin(a*5+.3+2*t)*sin(t*pi)+.006*exp(-((t-.28-.05*cos(a*3))/.067)**2)+d
        return radial(a,r,.062-.321*t+.004*t*sin(2*a)+.003*t*s*sin(a))
    def sleeve(t,d=0):
        return [cuff(i*tau/36,t,d) for i in range(36)]
    ts=[0,.105,.21,.275,.327,.402,.47,.53,.598,.676,.758,.815,.884,.923,.975,1]
    patch('Bell sleeve',yellow,[sleeve(t) for t in ts],'fabric',reverse=True,detail=2)
    patch('Sleeve lining',lining,[sleeve(t,-.011) for t in ts],'lining')
    cord(ochre,sleeve(1,-.005),.006,'fabric',6,True)
    for lo,hi in [(.792,.81),(.845,.881)]:
        patch('Sleeve tape',cream,[sleeve(t,.0015) for t in (lo,hi)],'fabric',reverse=True)
    revolve('Forearm',steel,[(.041,-.396),(.051,-.352),(.051,-.3),(.056,-.295),(.064,-.214),(.043,-.159)],n=16)
    for h,r,c in [(-.217,.078,iron),(-.268,.062,dark),(-.31,.055,copper),(-.339,.053,iron),(-.361,.051,brass)]:
        ferrule(c,(0,h,0),r,.023,label='Cuff piston')
    oval(iron,(0,-.389,.014),(.054,.068,.073),16,8,label='Palm')
    ferrule(copper,(.05*s,-.395,.019),.028,.017,(s,0,0),12,label='Palm')
    ferrule(steel,(.06*s,-.395,.019),.017,.009,(s,0,0),8,label='Palm')
    for j in range(3):
        z=.013+(j-1)*.043
        path=[(.016*s,-.421,z),(.012*s,-.466,z),(-.008*s,-.495+.012*abs(j-1),z+.006),(-.029*s,-.508+.01*abs(j-1),z+.009)]
        for i in range(3):
            p=Vector(path[i]); q=Vector(path[i+1])
            ferrule(steel if i==0 else iron,(p+q)*.5,.021-i*.002,(q-p).length,q-p,9,label='Phalanx')
            oval('463434',p,(.021,.019,.02),8,4,label='Knuckle')
    cord(steel,[(-.018*s,-.377,.069),(-.045*s,-.41,.096),(-.054*s,-.446,.08)],.024,n=10,label='Thumb')
    oval(dark,(-.054*s,-.444,.08),(.023,.023,.02),10,5,label='Thumb')

# Stepped piston knees, boot uppers, curved rubber lasts and segmented soles.
for s in sides:
    suffix='L' if s>0 else 'R'
    frame('Hip'+suffix,(.163*s,.478,0))
    ferrule(iron,(0,-.151,0),.048,.327,n=16)
    for h in [-.083,-.151,-.184,-.217,-.25,-.282]:
        ferrule(steel,(0,h,0),.062,.019,n=16)
    oval(dark,(0,-.115,0),(.077,.078,.076),16,8)
    for w,r,c in [(0,.055,copper),(.011,.045,steel),(.022,.018,brass)]:
        ferrule(c,(s*(.071+w),-.115,0),r,.016,X,14)
    frame('Boot'+suffix,(.163*s,.16,0),rot('Y',s*.204))
    def shoePoint(a,section):
        y,w,z,depth,k=section
        toe=form(cos(a),k)
        x=w*form(sin(a),k)*(1+.075*toe-.09*exp(-((toe+.19)/.4)**2))
        return Vector((x,y-.16,z+depth*toe))
    def last(sections):
        return [[shoePoint(i*tau/40,section) for i in range(40)] for section in sections]

    # Split the six tread bars into pads with channels. All pads touch y=0.
    sole=last([(.021,.119,.06,.179,.62),(.028,.131,.06,.19,.65),(.065,.132,.06,.19,.65),(.076,.128,.06,.187,.66)])
    patch('Tread','493334',sole,'inside')
    for j in range(6):
        z=-.09+j*.06
        radius=.111 if j in [0,5] else .125
        for lane in [-1,0,1]:
            rows=[]
            for h,w,d in [(0,.001,.001),(0,radius-.007,.023),(.006,radius,.026),(.034,radius,.026)]:
                row=[]
                for i in [0,1,4,7,9,10,11,13,16,19,20,21,24,27,29,30,31,33,36,39]:
                    a=i*tau/40
                    p=shoePoint(a,(h,w,z,d,.34))
                    # Keep the outer contour of the original heel and forefoot.
                    # Only the inward edges are inset for the two channels.
                    if lane*sin(a)<1e-6 or w==.001:
                        p.x=lane*.68*radius+.30*w*form(sin(a),.34)
                    elif abs(p.x)<.68*radius:
                        p.x=lane*.68*radius+.2*p.x
                    row.append(p)
                rows.append(row)
            patch('Lug',dark,rows,'inside')
    welt=last([(.064,.131,.06,.19,.65),(.069,.136,.06,.194,.65),(.082,.136,.06,.194,.65),(.088,.123,.06,.186,.66)])
    patch('Welt','ab693c',welt,'lining')
    cord('cf9357',last([(.083,.133,.06,.191,.65)])[0],.0022,'lining',6,True)

    # Additional stations along the original last carry diagonal flex creases.
    sections=[(.082,.126,.060,.189,.65),(.093,.126,.061,.188,.67),(.105,.126,.062,.186,.69),
              (.124,.124,.062,.184,.73),(.138,.122,.061,.181,.77),(.146,.120,.060,.177,.80),
              (.153,.118,.058,.173,.82),(.161,.116,.055,.167,.83),(.168,.112,.049,.158,.85),
              (.174,.109,.041,.149,.87),(.180,.106,.033,.139,.89),(.185,.102,.022,.125,.90),
              (.190,.099,.011,.112,.90),(.200,.097,.008,.106,.93),(.212,.095,.005,.101,.95),
              (.223,.093,.002,.099,.98),(.233,.092,0,.098,1),(.269,.094,0,.094,1)]
    def upper(a,i):
        j=min(int(i),len(sections)-2)
        p=shoePoint(a,sections[j]).lerp(shoePoint(a,sections[j+1]),i-j)
        u=i+1.15*cos(2*a)+.42*s*sin(3*a)
        fold=.003*sin((u-6)*1.64)*exp(-((u-9)/4.3)**2)*sin(a)**2
        return p+radial(a,fold,0)
    def skin(a,i,d):
        n=(upper(a+.005,i)-upper(a-.005,i)).cross(upper(a,i+.01)-upper(a,i-.01)).normalized()
        return upper(a,i)+n*d
    def stitch(path,count):
        for k in range(count):
            cord('bd925f',[path((k+t)/count) for t in [.08,.36,.72]],.00115,'lining',4,label='Topstitch')
    patch('Sabatons',boot,[[upper(a*tau/48,i) for a in range(48)] for i in range(len(sections))],
          'enamel',detail=3)

    # Reinforced toe with a curved seam and separate saddle stitches.
    cap=[j*1.44/18 for j in range(-18,19)]
    def toeCap(a,t,d):
        return skin(a,.78+t*(5.4-3.45*(a/1.44)**2),d)
    patch('Sabatons','254e50',[[toeCap(a,t,d) for a in cap] for t,d in
          [(0,.0004),(.07,.003),(.35,.0035),(.66,.0035),(.93,.003),(1,.0005)]],'enamel',False)
    cord('173838',[toeCap(a,1,.002) for a in cap],.0019,'lining')
    stitch(lambda u:toeCap((u-.5)*2.82,.86,.004),24)
    stitch(lambda u:skin((u-.5)*4.3,1.44,.0044),35)

    # Raised leather facings and three pairs of rolled brass eyelets.
    eyeRows=[8.05,10.85,14.15]
    for side in sides:
        line=[7.15,7.52,8.25,9,10,10.6,11,12,13,13.7,14.5,15.7]
        cols=[.315,.36,.54,.72,.82,.86]
        patch('Sabatons','204346',[[skin(side*a,i,.002 if a in (cols[0],cols[-1]) else .005)
              for a in cols] for i in line],'enamel',False,side<0)
        cord('173534',[skin(side*.32,i,.003) for i in line],.002,'lining')
        stitch(lambda u:skin(side*.76,7.6+7.65*u,.0057),10)
        cord('1c4042',[skin(side*1.56,i,.002) for i in range(1,17)],.0025,'lining')
        for i in eyeRows:
            p=skin(side*.535,i,.006)
            normal=(p-upper(side*.535,i)).normalized()
            ferrule(brass,p,.012,.005,normal,12,label='Eyelet')
            band(shine,p+normal*.0025,.009,.0027,normal,14)
            ferrule(leather,p+normal*.003,.006,.002,normal,10,'lining','Eyelet lining')

    # Alternate the overpass at each crossing and tuck the ends into the rings.
    def lace(i,j,side,lift):
        start=skin(side*.535,i,.010)
        end=skin(-side*.535,j,.010)
        mid=skin(0,(i+j)/2,.013)
        normal=(mid-upper(0,(i+j)/2)).normalized()
        bow=mid-(start+end)*.5
        path=[]
        for k in range(17):
            t=k/16
            path.append(start.lerp(end,t)+bow*(4*t*(1-t))+normal*(lift*sin(pi*t)**3))
        cord('774534',path,.0056,'lining',8,label='Leather lace')
    lace(eyeRows[0],eyeRows[0],1,0)
    for j in range(2):
        for side in sides:
            lace(eyeRows[j],eyeRows[j+1],side,.013 if side==(-1)**j else 0)

    # Twin padded rolls gathered at the buckle with the original cuff height.
    rolls=[]
    for r,h in [(.093,.063),(.108,.069),(.116,.078),(.117,.088),(.112,.099),(.105,.101),
                (.109,.104),(.118,.112),(.120,.124),(.116,.136),(.108,.141),(.091,.142),
                (.082,.134),(.081,.104),(.081,.064)]:
        row=[]
        for i in range(48):
            a=i*tau/48
            f=exp(-((h-.102)/.028)**2)
            wave=.004*sin(3*a+.46*s)+.0027*cos(5*a+1.9*s)
            row.append(radial(a,r+f*(.002*cos(5*a+31*h)-.003*sin(2*a+s)),h+f*wave))
        rolls.append(row)
    patch('Gaiter',boot,rolls,'enamel',detail=2)
    cord('16383b',rolls[5],.0019,'lining',5,True)
    band('183b3c',(0,.139,0),.087,.007,kind='lining')
    axis=Vector((s*.71,0,.71))
    for i,(r,c) in enumerate([(.041,leather),(.032,brass),(.022,copper),(.013,shine)]):
        ferrule(c,axis*(.112+i*.008)+Vector((0,.089,0)),r,.014,axis,12)
# Oilcloth map case with leather straps and enamel sun inlay.
frame('Spine',(0,.707,-.303))
ferrule('51433a',(0,0,0),.119,.557,X,40,'inside')
for s in sides:
    for x,r,c,w in [(.257,.125,copper,.041),(.279,.12,brass,.012),(.286,.104,dark,.009),(.293,.08,steel,.005),(.299,.021,copper,.014)]:
        ferrule(c,(x*s,0,0),r,w,X,32)
    for i in range(8):
        a=i*tau/8
        p=(.295*s,.093*sin(a),.093*cos(a))
        ferrule(brass,p,.006,.008,X,8)
    band(copper,(.296*s,0,0),.067,.004,X,28)
    ferrule(leather,(s*.166,0,0),.126,.047,X,36,'lining')
    for dx in [-.021,.021]:
        band('bf7e43',(s*(.166+dx),0,0),.126,.002,X)
    cord(leather,[(.166*s,0,.11),(.163*s,-.119,.012),(.169*s,-.195,-.008)],.019,n=8)
    cord(brass,[(.166*s+x,y,-.128) for x,y in [(-.031,-.028),(.031,-.028),(.031,.028),(-.031,.028)]],.006,n=7,loop=True)
    post(brass,(.166*s,-.001,-.128),(.19*s,.003,-.133),.004)
    band(brass,(s*.258,.052,-.113),.029,.007,X,18)
    ferrule('ae3920',(s*.258,.055,-.136),.019,.054,X)
def badge(x,y):
    return Vector((x,y,-sqrt(.124**2-y*y)))
for y,w in [(-.033,.098),(-.055,.061),(-.074,.032)]:
    post(brass,badge(-w,y),badge(w,y),.004)
patch('Dawn',brass,[[badge(.052*cos(a),-.01+.052*sin(a)*t/5) for a in [i*pi/20 for i in range(21)]] for t in range(6)],'bronze',False)
for i in range(7):
    a=pi*(i+.5)/7
    cord(brass,[badge(r*cos(a),r*sin(a)-.01) for r in (.065,.078,.094)],.004)
studio.finish()
