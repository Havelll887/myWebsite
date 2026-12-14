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
                y-height*sin(a),z+.082*min(1,(1-drift)*3)+height*cos(a)+.019*sin(10*t)*drift**2)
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
    for j in range(3):
        with at(((j-1)*1.46,.007,.454)):
            cushion(sea,1.471,.978,.26,line,sink=.03)
        with at((-1.448+j*1.344,.232,.833+.014*j),.019*cos(j*4),-.235,.03*sin(3*j)):
            pillow(teal,1.436,.745,.386,sea)
    with at((-1.721,-.017,.793),-.16,-.21,-.13):
        pillow(spice,.726,.649,.377,saffron)
    with at((-1.334,-.186,.733),-.125,-.3,.175):
        pillow(cream,.524,.48,.294,teal)
    with at((1.006,.01,.813),-.1,-.26,.14):
        pillow(spice,.666,.623,.355,saffron)
    with at((1.665,-.098,.834),-.83,-.22,-.15):
        pillow(cream,.656,.661,.373,teal,True)
    anchor('EastSeatGarden',(-.55,-.108,.5695))

# Reserve 8 cm inside the east footprint for the throw and free-hanging fringe.
east_depth = .92
with at((18.35-east_depth/2,7.35,0),-pi/2,depth_scale=east_depth):
    drawers(3.594,4)
    for j in range(3):
        with at(((j-1)*1.198,.007,.454)):
            cushion(sea,1.204,.978,.26,line,sink=.03)
    for j in range(3):
        with at((-1.715+j*1.391,.234,.855-.01*j),.017*sin(j*2),-.236,.02*cos(j*3)):
            pillow(teal,1.441,.746,.383,sea)
    with at((1.32,.005,.824),.18,-.23,.139):
        pillow(spice,.674,.679,.368,saffron)
    with at((.964,-.194,.755),.05,-.28,-.23):
        pillow(cream,.55,.489,.287,teal,True)
    with at((.34,.0,0)):
        throw()
    anchor('EastSeatWindow',(-.858,-.16/east_depth,.573))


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
    # A dotted walking route winds from the harbour steps to the lighthouse.
    route = [(.111,-.185),(.15,-.115),(.244,-.063),(.262,.008),(.309,.047)]
    for start,end in zip(route,route[1:]):
        a,b = Vector(start),Vector(end)
        for t in (.18,.37,.56,.75):
            tube(gold,[(*a.lerp(b,t+q),.067) for q in (0,.11)],.0015,4)
    for x,y in route:
        disc(red,(x,y,.067),.007,.004,10)
        disc(ivory,(x,y,.0695),.004,.001,8)



def skyline():
    # Transverse folds on the far bank of the printed map.
    for x,w,h,col in ((.086,.066,.075,'39736C'),(.225,.086,.108,'26586A'),(.315,.056,.066,'629581')):
        with at((x,.184,.061)):
            pts = [(w*cos(i*pi/8),h*sin(i*pi/8)) for i in range(9)]
            loft(col,[[(u,d,v) for u,v in pts] for d in (.001,-.001)],False)


def city():
    # White structural frames and teal glass. The stepped blocks rise out of the plan.
    for i,(x,y,w,h) in enumerate(((.061,.145,.038,.099),(.109,.153,.035,.075),
        (.26,.127,.043,.151),(.313,.106,.051,.216),(.333,.037,.03,.092),
        (.28,.05,.031,.103),(.058,-.061,.028,.073),(.32,-.147,.036,.078))):
        with at((x,y,.061),.14*sin(i)):
            box(ivory,(0,0,h/2),(w,w*.79,h))
            glass = ('255673','487B82','298A91')[i%3]
            for t in range(3):
                x0 = (t-1)*w*.285
                box(glass,(x0,-w*.396,h*.51),(w*.215,.001,h-.009))
                box('275163',(-w*.502,x0*.77,h*.51),(.001,w*.167,h-.009))
            for level in range(1,int(h/.023)):
                box(paper,(0,-w*.406,.022*level),(w,.002,.002))
            with at((0,0,h+.004),rx=.17 if i==3 else 0):
                box(gold if i==3 else ivory,(0,0,0),(w+.005,w*.82,.006))
            box(ink,(0,.001,h+.01),(w*.52,w*.53,.006))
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
                               (.309,-.103),(.336,-.14),(.111,-.094),(.091,-.154),(.087,-.059))):
        lathe(leaf if i%2 else '206462',(x,y,.06),[(.008,0),(.016,.023),(.002,.054+.008*(i%3))],7,False)


def crossing():
    # Slender twin arches span the estuary.
    with at((.185,0,.066),-.28):
        box('E4A564',(0,0,.019),(.189,.031,.007))
        for s in sides:
            box(ink,(s*.067,0,.009),(.011,.028,.02))
            tube(ivory,[(.083*cos(j*pi/12),s*.013,.021+.054*sin(j*pi/12))
                        for j in range(13)],.0035,4)
            for j in (-2,-1,0,1,2):
                tube(gold,[(j*.023,s*.013,.021),(j*.023,s*.013,.075-.0024*j*j)],.0011,4)
    folded_sail(.187,-.142,.065,.079)
    folded_sail(.195,.119,.065,.052)


def paper_stack(s):
    # The two boards meet on a common hinge with a clearance for the relief.
    box('164449',(.20*s,0,.0135 if s<0 else .0095),(.397,.521,.019),.014,.004)
    box('216062',(.2*s,0,.019),(.398,.52,.009),.01,.003)
    for t in sides:
        box('D79F4C',(s*.377,t*.241,.014),(.041,.043,.025),.009,.002)
    box('D1A067',(s*.197,0,.038),(.365,.49,.036),.009,.002)
    for j,col in enumerate((paper,'D4B579',ivory,'DCB980',paper)):
        with at((.197*s,0,.034+.006*j),s*(j-2)*.003):
            box(col,(0,0,0),(.362+.001*j,.494,.004),.007,0,1)
    for y in (-.223,.223):
        box(gold,(.199*s,y,.0604),(.312,.002,.001))
    box(gold,(.355*s,0,.0604),(.002,.447,.001))
    pts = [(s*x,y,z) for x,z in ((.001,.053),(.009,.06),(.017,.061),(.027,.0625),
                                   (.038,.061),(.046,.0605)) for y in (-.246,.246)]
    part(ivory,pts,[tuple((k,k+2,k+3,k+1)[::s]) for k in range(0,10,2)],True)


def sun_print(color,scale):
    disc(color,(0,0,.0004),.043*scale,.001,30)
    for k in range(11):
        a = pi*k/10
        tube(color,[(r*scale*cos(a),r*scale*sin(a),.001) for r in (.054,.072 if k%2 else .082)],.0018,4)
    for j,col in enumerate(('79B2A1','318884',ink)):
        points = []
        for i in range(25):
            x = (i-12)*.011
            y = -.004-.015*j+.007*sin(.41*i+j*1.47)
            points += [(x*scale,(y-.022)*scale,.0016+.0005*j),(x*scale,y*scale,.0016+.0005*j)]
        part(col,points,[(k,k+2,k+3,k+1) for k in range(0,48,2)])


def atlas():
    font_path = Path('C:/Windows/Fonts/simhei.ttf')
    if '--font' in args:
        font_path = Path(args[args.index('--font')+1])
    font = bpy.data.fonts.load(str(font_path))
    gilt = 'EDBA67'
    paper_stack(1)
    tube('244C50',[(0,-.25,.032),(0,.25,.032)],.027,12)
    part('207570',[(-.014,-.214,.023),(-.011,-.346,.002),(.003,-.328,.002),
                   (.018,-.346,.002),(.014,-.214,.023)],[(0,1,2,3,4)])
    harbour()
    with moving('EastLeaf',(0,0,.066),'leaf',1,35):
        paper_stack(-1)
        with at((-.199,0,.003),ry=pi):
            for y in (-.224,.224):
                box(gilt,(0,y,0),(.325,.002,.001))
            for x in (-.162,.162):
                box(gilt,(x,0,0),(.002,.448,.001))
            with at((0,.087,0)):
                sun_print(gilt,.942)
            label('敖越的空间手记',(0,-.052,.0008),.261,ivory,font)
            label('A O   Y U E    /    F I E L D   N O T E S',(0,-.124,.001),.241,gilt)
        # Based on the public introduction in src/views/bay/copy.ts. No dates or employers.
        with at((-.196,0,.0613)):
            with at((0,.163,0)):
                sun_print(gold,.56)
            label('敖越',(0,.079,0),.114,ink,font)
            label('Web 3D · 全栈开发',(0,.022,0),.221,'1F5D5B',font)
            box(gold,(0,-.013,0),(.251,.0016,.001))
            for i,(number,title,width) in enumerate((('01','三维地图',.119),
                    ('02','BIM / GIS',.135),('03','手持扫描',.119),('04','3DGS 重建',.151))):
                y=-.051-.044*i
                label(number,(-.105,y,0),.033,'A94A28')
                label(title,(-.059+width/2,y,0),width,ink,font)
    with moving('EastRidge',(0,.184,.066),'fold',37,50):
        skyline()
    with moving('EastCity',(0,0,.061),'lift',42,67):
        city()
    with moving('EastBridge',(0,0,.066),'lift',53,73):
        crossing()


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
