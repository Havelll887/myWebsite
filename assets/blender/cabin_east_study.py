"""A built-in reading bench and an open, hand-cut harbour atlas. See cabin_east.py."""


def drawers(length,count,corner=False):
    box(dark,(0,.02,.053),(length-.084,.82,.106),.032)
    box(walnut,(0,.025,.193),(length,.89,.252),.027,.01)
    box(edge,(0,.016,.076),(length-.012,.922,.023),.034,.006)
    box(honey,(0,.012,.321),(length,.949,.044),.041,.01)
    box(dark,(0,.015,.344),(length-.055,.897,.012))
    w = (length-.085-(1 if corner else 0))/count
    for i in range(count):
        x = -length/2+.0425+(i+.5)*w
        with at((x,-.431,.194),rx=pi/2):
            box(cedar,(0,0,0),(w-.016,.216,.027),.009,.003,1)
            box(edge,(0,0,.013),(w-.073,.172,.008))
            box(walnut,(0,0,.017),(w-.086,.159,.007))
            box(honey,(0,0,.021),(w-.101,.145,.008))
            # A hooded half-moon drawer pull and two rivets.
            for s in sides:
                disc(brass,(s*.074,.0,.031),.008,.012,7)
            arcs = []
            for r,z in ((.066,.026),(.062,.035),(.05,.054),(.031,.063)):
                arcs.append([(r*cos(i*pi/10),-.009+.73*r*sin(i*pi/10),z) for i in range(11)])
            faces = [(k,k+1,k+12,k+11) for k in range(33) if k%11!=10]
            part(brass,sum(arcs,[]),faces,True)
            tube(bronze,[arcs[-1][0],arcs[-1][-1]],.004)
            tube(brass,arcs[-1],.004)


def throw():
    # The top folds travel around the padded bullnose and hang free of the drawers.
    rows = [(.242,.544,0),(.181,.516,0),(.073,.52,0),(-.037,.516,0),(-.223,.517,0),
            (-.34,.516,.04),(-.425,.509,.35),(-.472,.487,.78),(-.493,.448,1.3),
            (-.49,.40,pi/2),(-.498,.344,pi/2),(-.502,.271,pi/2),(-.507,.181,pi/2),
            (-.507,.168,pi/2),(-.508,.145,pi/2),(-.509,.131,pi/2)]
    N = 32
    def fold(t,j):
        y,z,a = rows[j]
        drift = j/len(rows)
        height = (.010*sin(9*pi*t+drift*3)+.005*sin(16*pi*t-drift)
                  +.013*sin(5*pi*t+drift)+.029)
        return ((t-.5)*(.72+.08*drift)+.035*sin(5*drift)+.013*sin(t*7),
                y-height*sin(a),z+height*cos(a)+.019*sin(10*t)*drift**2)
    for j in range(len(rows)-1):
        color = {2:saffron,10:line,12:spice,14:saffron}.get(j,cream)
        points = [fold(i/N,k) for k in (j,j+1) for i in range(N+1)]
        part(color,points,[(i,i+N+1,i+N+2,i+1) for i in range(N)],True)
    for i in (0,1,15,16,30,31,32):
        tube(cream if i%2==0 else saffron,[fold(i/N,j) for j in range(len(rows))],.005,5)
    for i in range(N+1):
        x,y,z = fold(i/N,len(rows)-1)
        tube(cream,[(x,y,z),(x-.004,y,z-.02),(x+.01*sin(i),y-.012,z-.065-.011*sin(2*i))],
             [.008,.004,.008],5)


# Positive local Y is always towards the glass. Butt-join the two runs at v=-9.15.
with at((16.15,9.65,0)):
    drawers(4.394,4,True)
    for j in range(4):
        with at(((j-1.5)*1.097,.011,.426)):
            pad(sea,1.095,.951,.168,.095,line)
    for j in range(3):
        with at((-1.453+j*1.344,.336,.706),rx=radians(77)):
            pad(teal,1.345,.484,.218,.092,sea)
    with at((-1.792,.045,.741),-.16,.21,-.145):
        pillow(spice,.626,.566,.29,saffron)
    with at((1.006,.085,.72),-.1,.26,.14):
        pillow(spice,.596,.539,.29,saffron)
    with at((1.665,-.068,.766),-.83,.22,-.15):
        pillow(cream,.575,.599,.293,teal,True)
    anchor('EastSeatGarden',(-.61,-.08,.51))

# Reserve 8 cm inside the east footprint for the throw and free-hanging fringe.
east_depth = .92
with at((18.35-east_depth/2,7.35,0),-pi/2,depth_scale=east_depth):
    drawers(3.594,4)
    for j in range(3):
        with at(((j-1)*1.198,.011,.426)):
            pad(sea,1.194,.951,.168,.095,line)
    for j in range(3):
        with at((-1.703+j*1.399,.335,.706),rx=radians(77)):
            pad(teal,1.395,.484,.218,.092,sea)
    with at((1.343,.064,.75),.18,.23,.167):
        pillow(spice,.577,.562,.296,saffron)
    with at((.994,-.113,.686),.05,.28,-.23):
        pillow(cream,.518,.452,.235,teal,True)
    with at((.34,.0,0)):
        throw()
    anchor('EastSeatWindow',(-.649,-.12/east_depth,.51))


def table():
    for s in sides:
        with at((s*.652,0,.193)):
            box(walnut,(0,0,0),(.135,.896,.36),.059,.016)
            box(honey,(0,0,.163),(.231,.982,.079),.077,.016)
            box(cedar,(0,0,-.156),(.219,.964,.074),.057,.012)
            box(brass,(0,0,-.104),(.143,.9,.014),.068)
    box(walnut,(0,0,.145),(1.24,.516,.067),.062,.013)
    box(cedar,(0,0,.365),(1.644,1.053,.097),.183,.022,6)
    box(brass,(0,0,.397),(1.724,1.132,.017),.219,0,6)
    box(walnut,(0,0,.421),(1.811,1.217,.054),.229,.019,7)
    box(honey,(0,0,.451),(1.85,1.25,.058),.24,.016,8)
    welt(walnut,1.738,1.138,.478,.192,.0054)
    welt(edge,1.707,1.107,.48,.185,.0035)


def teacup():
    lathe(ink,(0,0,0),[(.081,0),(.118,.017),(.12,.023)],28)
    lathe(ivory,(0,0,0),[(.12,.024),(.105,.0245),(.06,.016)],28,cap=False)
    tube(brass,[(.117*x,.117*y,.024) for x,y in circle(30)],.0028,5,True)
    lathe(blue,(0,0,0),[(.037,.018),(.041,.028),(.069,.068),(.075,.112)],24,cap=False)
    lathe(ivory,(0,0,0),[(.075,.112),(.069,.111),(.067,.097)],24,cap=False)
    disc('874323',(0,0,.098),.067,.002,24)
    for z,r in ((.111,.075),(.096,.073),(.039,.05)):
        tube(brass,[(r*x,r*y,z) for x,y in circle(24)],.002,5,True)
    tube(blue,[(-.064-.045*sin(i*pi/11),0,.072+.026*cos(i*pi/11)) for i in range(12)],.009,7)


def folded_sail(x,y,z,size):
    with at((x,y,z),-.13):
        tube(ink,[(0,0,0),(0,0,size)],.0016,4)
        box(ink,(0,0,.004),(size*.96,.014,.008),.005,0,2)
        for s in sides:
            tri = [(s*.003,0,.015),(s*size*.46,0,.015),(s*.003,0,size*(.94 if s>0 else .73))]
            part(ivory if s>0 else red,tri,[(0,1,2)])


def harbour():
    # Surface of the right page. The shoreline, hills and cut-outs are all real geometry.
    def shore(t):
        return .185+.047*sin(t*23)+.012*sin(t*31)
    for edge_offset,depth,col in ((0,.004,'CD9C59'),(-.007,.005,'76B3A3'),(-.015,.006,'267F89')):
        points = []
        for j in range(33):
            y = (j-16)*.0131
            w = .052+.013*sin(y*29)+edge_offset
            points += [(shore(y)+s*w,y,.059+depth) for s in sides]
        part(col,points,[(i,i+1,i+3,i+2) for i in range(0,64,2)])
    for x,y,w,h,col in ((.086,.168,.061,.074,'39736C'),(.266,.176,.082,.10,'26586A'),
                         (.328,.149,.047,.066,'629581')):
        with at((x,y,.061)):
            pts = [(w*cos(i*pi/8),0,h*sin(i*pi/8)) for i in range(9)]
            loft(col,[[(u,d,v) for u,_,v in pts] for d in (.006,-.006)],False)
    # Tiny striped keeper's light and a gold reflector.
    with at((.311,.072,.061)):
        for i in range(5):
            lathe(ivory if i%2==0 else red,(0,0,.028*i),
                  [(.026-.002*i,0),(.024-.002*i,.028)],10,False)
        for r,z,h,col in ((.032,.14,.008,ink),(.02,.16,.033,'FFB333'),(.029,.18,.007,ink)):
            disc(col,(0,0,z),r,h,12)
        for x,y in circle(6):
            box(ink,(x*.021,y*.021,.16),(.003,.003,.038))
        lathe(red,(0,0,.183),[(.028,0),(.004,.02)],12,False)
        disc(brass,(0,0,.211),.002,.023,6)
        part(red,[(0,0,.218),(.033,0,.213),(0,0,.206)],[(0,1,2)])
    for i,(x,y) in enumerate(((.074,.093),(.102,.061),(.06,.006),(.297,-.052),
                              (.335,-.08),(.279,-.101),(.072,-.125))):
        with at((x,y,.061),.18*cos(i)):
            h = .029+.012*(i%3)
            box(ivory if i%2==0 else paper,(0,0,h*.5),(.034,.032,h))
            for s in sides:
                with at((0,.01*s,h+.008),rx=-s*.708):
                    box(red if i%3 else ink,(0,0,0),(.041,.029,.004))
                box(blue,(s*.009,-.0165,h-.012),(.007,.001,.011))
    for i,(x,y) in enumerate(((.052,.065),(.107,.128),(.35,.04),(.293,.011),
                               (.309,-.103),(.336,-.14),(.111,-.094),(.091,-.154),(.053,-.083))):
        lathe(leaf if i%2 else '206462',(x,y,.06),[(.008,0),(.016,.023),(.002,.054+.008*(i%3))],7,False)
    # Slender twin arches span the estuary.
    with at((.185,0,.066),-.28):
        box(edge,(0,0,.019),(.189,.031,.007))
        for s in sides:
            box(ink,(s*.067,0,.009),(.011,.028,.02))
            tube(ivory,[(.083*cos(j*pi/12),s*.013,.021+.054*sin(j*pi/12))
                        for j in range(13)],.0035,4)
            for j in (-2,-1,0,1,2):
                tube(brass,[(j*.023,s*.013,.021),(j*.023,s*.013,.075-.0024*j*j)],.0011,4)
    folded_sail(.187,-.142,.065,.079)
    folded_sail(.195,.119,.065,.052)
    # A dotted walking route winds from the harbour steps to the lighthouse.
    route = [(.111,-.185),(.15,-.115),(.244,-.063),(.262,.008),(.309,.047)]
    for start,end in zip(route,route[1:]):
        a,b = Vector(start),Vector(end)
        for t in (.18,.37,.56,.75):
            tube(gold,[(*a.lerp(b,t+q),.067) for q in (0,.11)],.0015,4)
    for x,y in route:
        disc(red,(x,y,.067),.007,.004,10)
        disc(ivory,(x,y,.0695),.004,.001,8)


def atlas():
    box(ink,(0,0,.011),(.794,.52,.022),.018,.004)
    for s in sides:
        # Two embossed boards, four gilt corners, fanned blocks and a lifted gutter.
        box('216062',(.2*s,0,.014),(.398,.521,.013),.014,.004)
        for t in sides:
            box(brass,(s*.377,t*.241,.018),(.041,.043,.011),.009,.002)
        box('D1A067',(s*.197,0,.038),(.361,.49,.036),.009,.002)
        for j,col in enumerate((paper,'D4B579',ivory,'DCB980',paper)):
            with at((.197*s,0,.034+.006*j),s*(j-2)*.003):
                box(col,(0,0,0),(.362+.001*j,.494,.004),.007,0,1)
        for y in (-.223,.223):
            box(gold,(.199*s,y,.0604),(.312,.002,.001))
        box(gold,(.355*s,0,.0604),(.002,.447,.001))
    # Curl the paper at the spine, binding and bookmark.
    for s in sides:
        points = [(s*x,y,z) for x,z in ((.0,.047),(.009,.056),(.017,.061),(.027,.0625),
                                        (.038,.061),(.046,.0605)) for y in (-.246,.246)]
        part(ivory,points,[tuple((k,k+2,k+3,k+1)[::s]) for k in range(0,10,2)],True)
    part('207570',[(-.014,-.214,.023),(-.011,-.346,.002),(.003,-.328,.002),
                   (.018,-.346,.002),(.014,-.214,.023)],[(0,1,2,3,4)])
    with at((-.195,.0,.061)):
        # A small woodcut of dawn over a headland. No biography or placeholder copy.
        label('D A W N   B A Y',(0,-.061,.001),.245,ink)
        label('F I E L D    N O T E S',(0,-.106,.001),.155,'95532D')
        disc(gold,(0,.086,.0006),.053,.001,40)
        for k in range(11):
            a = pi*k/10
            tube(gold,[(r*cos(a),.086+r*sin(a),.001) for r in (.062,.077 if k%2 else .086)],.0018,4)
        for j,col in enumerate(('79B2A1','318884',ink)):
            points = []
            for i in range(25):
                x = (i-12)*.011
                y = .08-.018*j+.01*sin(.41*i+j*1.47)
                points += [(x,y-.027,.0016+.0005*j),(x,y,.0016+.0005*j)]
            part(col,points,[(k,k+2,k+3,k+1) for k in range(0,48,2)])
        tube(gold,[(-.117,-.151,.001),(.117,-.151,.001)],.001,4)
        with at((0,-.151,.002),pi/4):
            box(ink,(0,0,0),(.017,.017,.001))
    harbour()


with at((15.445,6.875,0)):
    table()
    with at((-.568,.086,.48),.23):
        teacup()
    with at((.605,-.115,.48),-.265):
        tube(ink,[(0,-.111,.009),(0,.103,.009)],.009,9)
        tube(brass,[(0,.1,.009),(0,.129,.009)],[.009,.001])
        for y in (-.106,-.041,.095):
            tube(brass,[(0,y,.009),(0,y+.005,.009)],.0096,9)
        box(brass,(0,-.082,.018),(.005,.047,.002))
    with at((0,0,.48),.10):
        atlas()
        anchor('EastBook', (0,0,.063))
