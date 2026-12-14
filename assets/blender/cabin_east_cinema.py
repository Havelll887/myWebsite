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
    # Inner side to top to outer side. Orient the sweep along the front-to-back path.
    loft(teal,[ring[::-1] for ring in rings])
    for j in (3,9):
        tube(sea,[p[j] for p in rings],.007,5)
    for s in sides:
        with at((s*1.456,-1.053,.307)):
            lathe(teal,(0,0,0),[(.093,-.222),(.132,-.181),(.139,.084),(.129,.162),
                                 (.092,.207),(.04,.22)],18)


def mattress_height(x,y):
    # A continuous bed-length pad. Shallow quilting outside two deeper resting hollows.
    inset=min(1.42-abs(x),1.315+y,.691-y)
    roll = max(0,1-inset/.178)
    depression = .084*exp(-((abs(x)-.8)**2/.139+y*y/.155))
    tuft = .019*max(0,cos(x*4*pi))**4*max(0,cos((y+.42)*3*pi))**4
    return .493-.097*roll**2-depression-tuft+.006*sin(13*x+4*y)*sin(9*y)


def mattress():
    # A low upholstered base, then a single soft mattress with tucked and bound edges.
    with at((0,-.144,.1206)):
        bolster(3.198,2.302,.246,.255,deep,teal)
    with at((0,-.319,.264)):
        bolster(2.848,2.003,.241,.155,lagoon,teal)
    m,n = 54,35
    pts,shade,faces=[],[],[]
    for j in range(n+1):
        y=-1.315+2.006*j/n
        for i in range(m+1):
            u = 2*i/m-1
            r = max(0,abs(y+.312)-.833)
            x = u*(1.42-.17+sqrt(max(0,.17**2-r*r)))
            h = mattress_height(x,y)
            pts.append((x,y,h))
            shade.append(.78+.22*min(1,max(0,(h-.375)/.115)))
            if i and j:
                k=len(pts)-1
                faces.append((k-m-2,k-m-1,k,k-1))
    part(lagoon,pts,faces,True,shade)
    edge = pts[:m]+[pts[j*(m+1)+m] for j in range(n)]
    edge += [pts[n*(m+1)+m-i] for i in range(m)]+[pts[(n-j)*(m+1)] for j in range(n)]
    loft(lagoon,[[(x,y,.329) for x,y,z in edge],edge],cap=False)
    with at((0,-.312,.388)):
        welt(line,2.833,2,.0,.17,.007)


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
    for j in range(len(rows)-1):
        c={0:rust,2:saffron,7:shell,13:shell,14:rust,16:saffron}.get(j,oat)
        pts=[hem(i/n,k) for k in (j,j+1) for i in range(n+1)]
        part(c,pts,[(i,i+n+1,i+n+2,i+1) for i in range(n)],True)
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
            pillow(cream,.8,.74,.36,shell)
    with at((-.983,.258,.772),.3,-.36,-.19):
        pillow(spice,.625,.614,.39,saffron)
    with at((.918,.251,.708),-.28,-.41,.186):
        pillow(shell,.602,.528,.38,rust,True)
    with at((-.336,.099,.684),-.078,-.32,.126):
        pillow(cream,.616,.477,.337,teal,True)
    with at((.356,.118,.754),.235,-.36,-.188):
        pillow(rust,.563,.617,.336,saffron)
    knitted_throw()
    with at((-.966,-.882,mattress_height(-.966,-.882)+.012),-.245):
        playbill()
    for s,name in ((1,'Left'),(-1,'Right')):
        anchor('EastSeat'+name,(s*.8,0,mattress_height(s*.8,0)))


def console_stand():
    # Tall, flared twin white fins and a recessed black core.
    with at((-2.079,-.011,.544),.27):
        disc(iron,(0,0,.012),.144,.023,28)
        box('101B29',(0,0,.231),(.111,.298,.414),.038,.017)
        for s in sides:
            rows = []
            for z,offset,depth in ((.023,.071,.133),(.108,.059,.153),(.214,.055,.151),
                                   (.347,.068,.152),(.444,.092,.174),(.472,.103,.18)):
                rows.append([(s*offset+u,v,z) for u,v in outline(.017,2*depth,.008,2)])
            loft('F8F7F0',rows)
            tube('50ABFA',[(s*.043,-.145,.164),(s*.045,-.155,.33),(s*.073,-.173,.424)],.004,5)
        box(iron,(-.056,-.156,.117),(.011,.006,.15))
        box('71B6EC',(.016,-.152,.082),(.012,.006,.02))


def handheld():
    # A tabletop Switch with two attached controllers and an original sunrise screen.
    with at((2.097,-.052,.544),-.24):
        box(ink,(0,.02,.011),(.294,.171,.021),.021)
        with at((0,-.034,.121),rx=radians(72)):
            box(iron,(0,0,0),(.306,.199,.038),.022,.005)
            box('479AA4',(0,0,.022),(.268,.158,.007),.008)
            disc('FFCA5F',(0,.017,.027),.04,.002,22)
            for k,c in enumerate(('2B6472','194052')):
                y,h=-.045-.02*k,.029+.001*k
                part(c,[(-.132,-.078,h),(.132,-.078,h),(.132,y,h),
                        (.075,y+.071,h),(.023,y+.006,h),(-.083,y+.086,h),(-.132,y+.03,h)],
                     [(0,1,2,3,4,5,6)])
            for s,c in ((-1,'16BCD8'),(1,'FF5344')):
                x=s*.185
                box(c,(x,0,0),(.068,.2,.041),.026,.008,4)
                disc(iron,(x,-s*.038,.026),.022,.012,14)
                disc('2D3842',(x,-s*.038,.036),.019,.009,14)
                for a,b in circle(4):
                    disc('162031',(x+.016*a,s*.038+.016*b,.024),.0068,.007,8)
                box(iron,(s*.17,.078,.025),(.015,.004,.005))


def player(light=True):
    # Two broad grips, sticks, rocker, trackpad and four face buttons.
    shell = 'F6F3EA' if light else '314759'
    box(ink,(0,.012,0),(.182,.089,.044),.038,.009,4)
    for s in sides:
        with at((s*.076,-.012,.003),s*.34,-.24):
            box(shell,(0,0,0),(.064,.149,.051),.029,.017,4)
        disc(iron,(s*.036,-.013,.025),.016,.013,12)
        disc('415064',(s*.036,-.013,.036),.013,.009,12)
    box('2696D6',(0,.04,.024),(.097,.043,.009),.009)
    box(shell,(0,.044,.029),(.093,.041,.01),.009)
    for a,b in circle(4):
        disc('374558',(.066+.015*a,.026+.015*b,.029),.006,.009,8)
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
                box(honey,((k-11)*.039,0,.028),(.025,.279,.013))
            box(brass,(-s*.342,0,.055),(.021,.202,.035),.009)
        with at((s*2.051,-.193,.307),rx=pi/2):
            box(iron,(0,0,0),(.538,.295,.078),.032,.01)
            for x,r in ((s*.087,.122),(-s*.157,.065)):
                disc(bronze,(x,0,.042),r,.014,24)
                disc('111E29',(x,0,.051),r*.905,.014,24)
                lathe('384451',(x,0,.058),[(r*.795,0),(r*.425,-.013),(r*.3,.008)],20)
                disc(iron,(x,0,.068),r*.34,.009,18)
    with at((0,-.186,.242),rx=pi/2):
        box(iron,(0,0,0),(.81,.161,.128),.018,.009)
        for s in sides:
            disc(brass,(s*.318,0,.068),.052,.023)
            disc(iron,(s*.318,0,.082),.045,.012)
        box('142932',(0,0,.067),(.423,.071,.007))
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
