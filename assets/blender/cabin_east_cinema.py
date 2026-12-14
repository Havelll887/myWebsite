"""A shared double daybed faces the existing cinema screen. See cabin_east.py."""


oat = ('Linen','F4D69F')
lagoon = ('Linen','498B85')
rust = ('Linen','B45532')
shell = ('Linen','EDC079')


def bolster(w,d,h,r,col,trim):
    """Boxed upholstery with a rolled top and a slightly pinched central welt."""
    rings = []
    for inset,z in ((.59,-.49),(.17,-.44),(.02,-.29),(0,.11),(.055,.293),(.22,.435),(.63,.5)):
        k = r*inset
        rings.append([(x,y,z*h) for x,y in outline(w-2*k,d-2*k,r-k,6)])
    loft(col,rings,shade=[.53,.69,.84,.94,.98,1,1])
    tube(trim,rings[4],.006,5,True)


def wall():
    # Sweep a single padded U around the back of the mattress. The front ends dip
    # to knee level. Leave the middle entirely open, including below the pillows.
    rail = []
    for s in sides:
        run = []
        for i in range(15):
            t = i/14
            run.append((s*1.456,-1.053+1.586*t,s,0,.532+.408*t**1.66,
                        .188*(.72+.28*min(1,t*9))))
        for i in range(1,10):
            a = i*pi/18
            run.append((s*(1.196+.26*cos(a)),.533+.26*sin(a),s*cos(a),sin(a),
                        .94+.154*sin(a),.188))
        for i in range(1,12):
            run.append((s*(1.196-i*.104),.793,0,1,1.094,.188))
        rail.extend(run if s<0 else run[::-1])
    section = ((-.74,.0),(-.95,.08),(-1,.61),(-.97,.81),(-.8,.918),(-.46,.98),
               (0,1),(.47,.98),(.79,.923),(.969,.834),(1,.686),(1,.143),(.88,.04),(.63,0))
    rings = []
    for i,(x,y,nx,ny,top,r) in enumerate(rail):
        roll = .008*sin(i*1.77)
        ring=[]
        for width,t in section:
            k = width*(r+.011*sin(3*t+2*i)*t*t)
            ring.append((x+k*nx,y+k*ny,.085+(top-.085+roll)*t))
        rings.append(ring)
    # Round each arm into the padded end, continuing the very same rings and
    # normals around the nose rather than overlapping another piece of fabric.
    def tip(end):
        cx = 1.456 if end[0][0]>0 else -1.456
        return [[(cx+(x-cx)*cos(a),y-.138*sin(a),.31+(z-.31)*cos(a))
                 for x,y,z in end] for a in (.34,.73,1.12,1.48)]
    rings = tip(rings[0])[::-1]+rings+tip(rings[-1])
    loft(teal,[ring[::-1] for ring in rings])
    for j in (3,9):
        tube(sea,[p[j] for p in rings],.007,5)


def mattress_height(x,y):
    # A continuous bed-length pad. Shallow quilting outside two deeper resting hollows.
    dx,dy=abs(x)-1.25,abs(y+.312)-.833
    inset=.17-min(max(dx,dy),0)-sqrt(max(0,dx)**2+max(0,dy)**2)
    roll = max(0,1-inset/.178)
    depression = .084*exp(-((abs(x)-.8)**2/.139+y*y/.155))
    tuft = quilting(x,y)
    return .493-.097*roll**2-depression-tuft+.006*sin(13*x+4*y)*sin(9*y)


def quilting(x,y):
    # Stagger blind tufts across the wide seat, away from the rounded edge.
    row = round((y+.978)/.395)
    u = x-.222*(row%2)
    dx,dy = u-.444*round(u/.444),y+.978-.395*row
    if abs(x-dx)>1.16 or not 0<=row<4:
        return 0
    r2 = dx*dx+dy*dy
    return .024*exp(-r2/.0022)+.009*max(0,exp(-r2/.012)-.04)


def mattress():
    # A low upholstered base, then a single soft mattress with tucked and bound edges.
    with at((0,-.144,.1206)):
        bolster(3.198,2.302,.246,.255,deep,teal)
    with at((0,-.319,.264)):
        bolster(2.848,2.003,.241,.155,lagoon,teal)
    m,n = 64,46
    pts,shade,faces=[],[],[]
    for j in range(n+1):
        y=-1.315+2.006*j/n
        for i in range(m+1):
            u = 2*i/m-1
            r = max(0,abs(y+.312)-.833)
            x = u*(1.42-.17+sqrt(max(0,.17**2-r*r)))
            h = mattress_height(x,y)
            pts.append((x,y,h))
            shade.append(.78+.22*min(1,max(0,(h-.375)/.115))-6*quilting(x,y))
            if i and j:
                k=len(pts)-1
                faces.append((k-m-2,k-m-1,k,k-1))
    part(lagoon,pts,faces,True,shade)
    edge = pts[:m]+[pts[j*(m+1)+m] for j in range(n)]
    edge += [pts[n*(m+1)+m-i] for i in range(m)]+[pts[(n-j)*(m+1)] for j in range(n)]
    loft(lagoon,[[(x,y,.329) for x,y,z in edge],edge],cap=False)
    tube(line,[(x*1.001,(y+.312)*1.001-.312,.387) for x,y,z in edge],.006,4,True)
    for inset,col in ((.112,sea),(.126,line)):
        path = [(x,y-.312) for x,y in outline(2.84-2*inset,2.006-2*inset,.16,5)]
        # Subdivide straight runs so the cord rests on the seat instead of cutting across it.
        cord=[]
        for a,b in zip(path,path[1:]+path[:1]):
            steps = 1+int((abs(a[0]-b[0])+abs(a[1]-b[1]))/.08)
            for j in range(steps):
                x,y = a[0]+(b[0]-a[0])*j/steps,a[1]+(b[1]-a[1])*j/steps
                cord.append((x,y,mattress_height(x,y)+.002))
        tube(col,cord,.0035,4,True)


def knitted_throw():
    # A folded, striped throw clears the curved mattress edge and hangs in loose waves.
    rows = [(-.475,.006),(-.51,.008),(-.54,.01),(-.591,.017),(-.72,.01),(-.85,.012),
            (-1.01,.013),(-1.116,.015),(-1.18,.014),(-1.233,.018),(-1.282,.026),
            (-1.314,.032),(-1.334,.38),(-1.34,.30),(-1.348,.253),(-1.35,.232),
            (-1.351,.188),(-1.353,.17),(-1.353,.126)]
    def hem(u,k):
        y,dz = rows[k]
        t = k/(len(rows)-1)
        x = .702 + .10*t+.916*(u-.5)+.014*sin(u*7+t*6)
        wave = .022+.018*cos(7*pi*u+1.9*t)+.009*sin(16*pi*u+2*t)
        if k<12:
            y += max(0,1-k/11)*(.107*sin(u*3.1)-.03*u)
            return x,y,mattress_height(x,y)+dz+wave
        return x,y-wave,dz+.016*sin(u*14+t)
    n=38
    length=[0]
    for k in range(1,len(rows)):
        length.append(length[-1]+(Vector(hem(.5,k))-Vector(hem(.5,k-1))).length)
    for j in range(len(rows)-1):
        c={0:rust,2:saffron,7:shell,13:shell,14:rust,16:saffron}.get(j,oat)
        pts=[hem(i/n,k) for k in (j,j+1) for i in range(n+1)]
        uv=[(.916*i/n,-length[k]) for k in (j,j+1) for i in range(n+1)]
        part(('Twill',c[1]),pts,[(i,i+n+1,i+n+2,i+1) for i in range(n)],True,uv=uv)
    for i in (0,1,2,36,37,38):
        tube(cream if i in (0,38) else shell,[hem(i/n,k) for k in range(len(rows))],.006,4)
    for i in range(n+1):
        x,y,z=hem(i/n,len(rows)-1)
        tube(oat,[(x,y,z),(x,y-.006,z-.01),(x+.009*cos(i),y-.007,z-.061-.008*sin(i))],
             [.007,.003,.008],4)


def daybed():
    wall()
    mattress()
    # Three big feather backs, two corner pillows and loose linen/curry accents.
    for i in (-1,0,1):
        with at((i*.839,.514+.029*cos(i*3),.854+.016*i),i*.104,-.325,i*.052):
            pillow(lagoon if i==0 else sea,.988,.897,.451,line)
    for s in sides:
        with at((1.188*s,-.017,.811),-s*1.16,-.318,s*.095):
            pillow(cream,.8,.74,.36,shell,'border')
    with at((-.983,.258,.772),.3,-.36,-.19):
        pillow(spice,.625,.614,.39,saffron)
    with at((.918,.251,.708),-.28,-.41,.186):
        pillow(shell,.602,.528,.38,rust,True)
    with at((-.336,.099,.684),-.078,-.32,.126):
        pillow(cream,.616,.477,.337,teal,True)
    with at((.356,.118,.754),.235,-.36,-.188):
        pillow(rust,.563,.617,.336,saffron,'dawn')
    knitted_throw()
    with at((-.966,-.882,mattress_height(-.966,-.882)+.003),-.245):
        playbill()
    for s,name in ((1,'Left'),(-1,'Right')):
        anchor('EastSeat'+name,(s*.8,0,mattress_height(s*.8,0)))


def console_stand():
    # Tall, flared twin white fins and a recessed black core.
    with at((-2.079,-.011,.544),.27):
        disc(iron,(0,0,.012),.144,.023,28)
        box(('Glaze','141F30'),(0,0,.231),(.111,.298,.414),.038,.017)
        for j in range(14):
            box('313C48',(0,(j-6.5)*.017,.439),(.107,.009,.008),.004,.002,1)
        for s in sides:
            rows = []
            for z,offset,depth in ((.023,.071,.133),(.108,.059,.153),(.214,.055,.151),
                                   (.347,.068,.152),(.444,.092,.174),(.472,.103,.18)):
                rows.append([(s*offset+u,v,z) for u,v in outline(.017,2*depth,.008,2)])
            loft('F8F7F0',rows,shade=[.72,.89,.92,.99,1,1])
            # Recessed cooling fins between the shell and the centre piece.
            for j in range(11):
                box(iron,(s*.065,(j-5)*.023,.419),(.037,.009,.034))
            tube(('Glaze','88C8FF'),[(s*.048,-.149,.164),(s*.047,-.148,.214),
                                    (s*.06,-.149,.347),(s*.084,-.17,.444),
                                    (s*.093,-.175,.469)],.003,5)
        box(iron,(-.056,-.156,.117),(.011,.006,.15),.003,.001)
        for z,h in ((.088,.023),(.127,.011)):
            box(('Satin','657B91'),(.009,-.15,z),(.011,.004,h),.002)
            box('08131E',(.009,-.152,z),(.007,.002,h-.004))
        box(('Glaze','A7DFED'),(.009,-.15,.051),(.009,.004,.003))


def stick(p,r):
    with at(p):
        lathe(iron,(0,0,0),[(r*1.24,0),(r*1.18,.004),(r*.68,.006),(r*.63,.012)],14)
        lathe('405263',(0,0,0),[(r*.84,.01),(r,.012),(r,.017),(r*.82,.02)],16,cap=False)
        lathe('1A2635',(0,0,0),[(r*.82,.02),(r*.66,.018)],16,cap=False)
        disc('1A2635',(0,0,.017),r*.66,.002,16)
        tube(('Satin','637382'),[(r*.98*x,r*.98*y,.014) for x,y in circle(16)],.0009,4,True)


def handheld():
    # A tabletop Switch with two attached controllers and an original sunrise screen.
    with at((2.097,-.052,.544),-.24):
        box(ink,(0,.02,.011),(.294,.171,.021),.021)
        with at((0,-.034,.121),rx=radians(72)):
            box(iron,(0,0,0),(.306,.199,.038),.022,.005)
            glass = 'Glaze'
            box((glass,'479AA4'),(0,0,.022),(.268,.158,.007),.008)
            disc((glass,'FFCA5F'),(0,.017,.027),.04,.002,30)
            for k,c in enumerate(('2B6472','194052')):
                y,h=-.045-.02*k,.029+.001*k
                part((glass,c),[(-.132,-.078,h),(.132,-.078,h),(.132,y,h),
                        (.075,y+.071,h),(.023,y+.006,h),(-.083,y+.086,h),(-.132,y+.03,h)],
                     [(0,1,2,3,4,5,6)])
            # An original sunrise reflected in the water between the headlands.
            for j,w in enumerate((.039,.059,.034,.045,.022,.016)):
                y=-.019-.009*j
                box((glass,'F0B964'),(.017+.003*cos(j*3),y,.032),(w,.0024,.0008))
            for x,y in ((-.088,.044),(-.062,.058),(-.044,.044)):
                tube(ink,[(x-.008,y,.029),(x,y-.005,.029),(x+.008,y,.029)],.0012,4)
            for s,c in ((-1,'16BCD8'),(1,'FF5344')):
                x=s*.185
                box(c,(x,0,0),(.068,.2,.041),.026,.008,4)
                stick((x,-s*.038,.021),.019)
                box(iron,(x,.098,-.006),(.048,.012,.016),.005,.002)
                box(iron,(s*.173,-.077,.022),(.014,.014,.005),.005)
                if s>0:
                    box(iron,(s*.17,.078,.025),(.004,.015,.005))
                    tube(('Glaze','99DCD5'),[(.173+.007*a,-.077+.007*b,.025) for a,b in circle(12)],.001,4,True)
                for a,b in circle(4):
                    with at((x+.016*a,s*.038+.016*b,.024),atan2(b,a)):
                        disc('162031',(0,0,0),.0068,.007,10)
                        if s<0:
                            part('9EAEB4',[(.003,0,.004),(-.002,.003,.004),(-.002,-.003,.004)],[(0,1,2)])
                        else:
                            disc('D1DAD1',(0,0,.004),.0018,.0007,6)
                box(iron,(s*.17,.078,.025),(.015,.004,.005))


def player(light=True):
    # Two broad grips, sticks, rocker, trackpad and four face buttons.
    shell = 'F6F3EA' if light else '314759'
    box(ink,(0,.012,0),(.182,.089,.044),.038,.009,4)
    for s in sides:
        with at((s*.076,-.012,.003),s*.34,-.24):
            box(shell,(0,0,0),(.064,.149,.051),.029,.017,4)
        stick((s*.036,-.013,.022),.015)
        box(iron,(s*.068,.058,.005),(.044,.018,.038),.008,.003)
        box(('Satin','6D8296'),(s*.049,.041,.03),(.005,.014,.004),.002)
    box(('Glaze','35B4EE'),(0,.04,.024),(.097,.043,.009),.009)
    box(shell,(0,.044,.029),(.093,.041,.01),.009)
    for j in range(3):
        for i in range(5-j):
            disc('080F15',((i-2+j*.5)*.005,.012-.004*j,.0225),.00145,.001,6)
    disc(('Satin','68869A'),(0,-.014,.023),.008,.004,12)
    disc('132436',(0,-.014,.026),.005,.003,10)
    for j,(a,b) in enumerate(circle(4)):
        x,y=.069+.014*a,.025+.014*b
        disc(('Glaze','334758'),(x,y,.03),.0064,.01,10)
        disc(('E59272','95D3BF','F3C97D','71B3ED')[j],(x,y,.0354),.002,.0008,8)
    box(iron,(-.067,.026,.028),(.011,.039,.009))
    box(iron,(-.067,.026,.028),(.037,.011,.01))


def playbill():
    box(paper,(0,0,.004),(.16,.222,.008),.005)
    box('892E27',(0,0,.009),(.166,.226,.003),.006)
    box(ink,(0,.026,.011),(.136,.148,.001))
    disc(gold,(0,.035,.012),.045,.001,28)
    for s in sides:
        # Drawn-back curtains, a crescent sail, a five-line tide.
        part('C74E2D',[(s*.068,.101,.013),(s*.014,.101,.013),
                       (s*.058,-.017,.013),(s*.068,-.042,.013)],[(0,1,2,3)[::s]])
        tube(brass,[(s*.016,.1,.014),(s*.06,-.014,.014)],.0015,4)
    part(ivory,[(0,-.017,.015),(.033,-.017,.015),(0,.054,.015)],[(0,1,2)])
    for i in range(5):
        tube('68B7AC',[(j*.006,-.018-i*.006+.003*cos(j*.6+i),.015) for j in range(-9,10)],.0013,4)
    label('T I D E L I N E',(0,-.069,.011),.125,paper)
    label('A   M U S I C A L',(0,-.094,.011),.072,paper)


def console():
    box(dark,(0,0,.057),(4.693,.455,.114),.043)
    box(honey,(0,0,.125),(4.908,.541,.062),.058,.013)
    box(walnut,(0,.221,.314),(4.82,.054,.377))
    for x in (-2.389,-1.721,-.749,.749,1.721,2.389):
        box(cedar,(x,0,.318),(.051,.51,.357),.017)
    box(walnut,(0,0,.49),(4.903,.559,.055),.053,.01)
    box(honey,(0,0,.521),(4.932,.58,.045),.079,.012)
    box(brass,(0,-.279,.499),(4.765,.009,.009))
    for s in sides:
        with at((s*1.239,-.249,.312),rx=pi/2):
            box(cedar,(0,0,0),(.919,.3,.048),.017,.006)
            for k in range(23):
                with at(((k-11)*.039,0,.028),pi/2):
                    box(honey,(0,0,0),(.279,.025,.013),0,.003)
            box(brass,(-s*.342,0,.055),(.021,.202,.035),.009)
            for y in (-.086,.086):
                disc(bronze,(-s*.342,y,.039),.019,.011,10)
        with at((s*2.051,-.193,.307),rx=pi/2):
            box(iron,(0,0,0),(.538,.295,.078),.032,.01)
            for x,r in ((s*.087,.122),(-s*.157,.065)):
                disc(bronze,(x,0,.042),r,.014,24)
                disc('111E29',(x,0,.046),r*.916,.008,24)
                lathe('34404D',(x,0,.052),[(r*.855,0),(r*.775,.008),(r*.677,.003),
                                           (r*.32,-.001),(r*.26,.011)],24,cap=False)
                lathe(('Glaze','1A2530'),(x,0,.06),[(r*.308,0),(r*.216,.009),(r*.088,.012)],16)
                tube(brass,[(x+r*.909*u,r*.909*v,.052) for u,v in circle(24)],.0018,4,True)
            for a in sides:
                for b in sides:
                    disc(('Satin','728085'),(a*.238,b*.119,.04),.007,.005,8)
    with at((0,-.186,.242),rx=pi/2):
        box(iron,(0,0,0),(.81,.161,.128),.018,.009)
        for s in sides:
            disc(brass,(s*.318,0,.068),.052,.023)
            disc(iron,(s*.318,0,.082),.045,.012)
            box(ivory,(s*.318,.031,.089),(.003,.017,.002))
            for i in range(13):
                a=i*pi/12
                disc('BBC6B6',(s*.318+.064*cos(a),.064*sin(a),.065),.0025,.002,6)
        box(('Glaze','142932'),(0,0,.067),(.423,.071,.007))
        for k in range(19):
            box('80C8AF' if k%5 else gold,((k-9)*.019,0,.073),(.005,.017+.015*cos(k),.004))
    for s in sides:
        for j,color in enumerate((ink,red,paper)):
            box(color,(s*.556,-.026,.18+.046*j),(.231,.368,.039),.006)
            box(gold,(s*.634,-.212,.18+.046*j),(.011,.004,.032))


with at((15.79,-1.27,0),pi):
    daybed()

with at((15.81,2.605,0)):
    console()
    console_stand()
    handheld()
    for s in sides:
        with at((1.775*s,-.155,.544),-s*.24):
            box(walnut,(0,0,.021),(.198,.113,.042),.034)
            with at((0,-.018,.099),rx=.69):
                player(s<0)
