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
                disc(bronze,(s*.074,0,.029),.012,.008,10)
                disc(brass,(s*.074,0,.034),.008,.005,10)
                box(iron,(s*.074,0,.037),(.009,.002,.001))
            box(bronze,(0,.001,.026),(.132,.029,.002),.011)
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
    length=[0]
    for a,b in zip(rows,rows[1:]):
        length.append(length[-1]+sqrt((a[0]-b[0])**2+(a[1]-b[1])**2))
    for j in range(len(rows)-1):
        color = {2:saffron,10:line,12:spice,14:saffron}.get(j,cream)
        points = [fold(i/N,k) for k in (j,j+1) for i in range(N+1)]
        uv=[(.78*i/N,-length[k]) for k in (j,j+1) for i in range(N+1)]
        part(('Twill',color[1]),points,[(i,i+N+1,i+N+2,i+1) for i in range(N)],True,uv=uv)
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
        pillow(spice,.726,.649,.377,saffron,'dawn')
    with at((-1.334,-.186,.733),-.125,-.3,.175):
        pillow(cream,.524,.48,.294,teal,'border')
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
        pillow(spice,.674,.679,.368,saffron,'dawn')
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
    # Thin brass fillet and walnut lozenges clear of the open boards.
    welt(brass,1.722,1.122,.48,.189,.0021)
    for s in sides:
        for t in sides:
            with at((s*.753,t*.45,.4804),s*t*.68):
                for a,r,col in ((0,.034,walnut),(0,.023,brass),(-.044,.007,walnut),(.044,.007,walnut)):
                    z=.0004 if col==brass else 0
                    part(col,[(a+r,0,z),(a,r*.47,z),(a-r,0,z),(a,-r*.47,z)],[(0,1,2,3)])


def teacup():
    celadon=('Glaze','24878B')
    china=('Glaze','FFEDCA')
    lathe(('Glaze',ink),(0,0,0),[(.081,0),(.118,.017),(.12,.023)],28)
    lathe(china,(0,0,0),[(.12,.024),(.105,.0245),(.06,.016)],28,cap=False)
    tube(brass,[(.117*x,.117*y,.024) for x,y in circle(30)],.0028,5,True)
    lathe(celadon,(0,0,0),[(.037,.023),(.04,.028),(.043,.034),(.061,.053),(.069,.068),(.075,.112)],32,cap=False)
    lathe(china,(0,0,0),[(.075,.112),(.069,.111),(.067,.097)],24,cap=False)
    lathe(('Glaze','6F311A'),(0,0,.098),[(.067,0),(.067,.003),(.065,.001),(.062,0)],32,cap=False)
    disc(('Glaze','964B24'),(0,0,.097),.062,.002,32)
    for i in range(9):
        a=1.35+.13*i
        disc(('Glaze','D5964A'),(.057*cos(a),.057*sin(a),.0984),.0017+.0008*sin(9*i),.0005,7)
    for i in range(20):
        a=TAU*i/20
        with at((.072*cos(a),.072*sin(a),.081),a,ry=.129):
            part(china,[(0,.006,0),(0,0,.009),(0,-.006,0),(0,0,-.009)],[(0,1,2,3)])
    for z,r in ((.111,.075),(.096,.073),(.039,.05)):
        tube(brass,[(r*x,r*y,z) for x,y in circle(24)],.002,5,True)
    tube(celadon,[(-.064-.045*sin(i*pi/11),0,.072+.026*cos(i*pi/11)) for i in range(12)],.009,7)


def folded_sail(x,y,z,size):
    with at((x,y,z),-.13):
        tube(ink,[(0,0,0),(0,0,size)],.0016,4)
        box(ink,(0,0,.004),(size*.96,.014,.008),.005,0,2)
        for s in sides:
            tri = [(s*.003,0,.015),(s*size*.46,0,.015),(s*.003,0,size*(.94 if s>0 else .73))]
            part(ivory if s>0 else red,tri,[(0,1,2)])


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


def writing_pad():
    # A recessed leather centre, bound in saddle brown. The dawn tooling on
    # the empty half disappears under the left board when the book opens.
    box(('Linen','713D29'),(0,0,.006),(1.162,.806,.012),.067,.004,6)
    box(('Linen','174547'),(0,0,.012),(1.144,.788,.008),.06,.003,6)
    welt(brass,1.119,.763,.016,.049,.0021)
    welt('87A589',1.10,.744,.016,.042,.001)
    for s in sides:
        for t in sides:
            with at((s*.534,t*.34,.017),pi/4):
                box(brass,(0,0,0),(.021,.021,.003),.002)
                box(ink,(0,0,.0018),(.012,.012,.001))
    with at((-.265,0,.017)):
        for r in (.196,.18):
            tube('926A3B',[(r*x,r*y,0) for x,y in circle(64)],.0013,5,True)
        for r in (.068,.077):
            tube(brass,[(r*cos(i*pi/24),r*sin(i*pi/24),0) for i in range(25)],.002,5)
        for i in range(11):
            a=pi*(i+.5)/11
            tube(brass,[(r*cos(a),r*sin(a),0) for r in (.09,.115 if i%2 else .14)],.0019,5)
        for i,w in enumerate((.145,.103,.061)):
            tube(brass,[(w*j/16,-.018-.029*i+.005*sin(.48*j+i),0) for j in range(-16,17)],.0025,6)


def paper_stack(s):
    # The two boards meet on a common hinge with a clearance for the relief.
    box('164449',(.20*s,0,.0135 if s<0 else .0095),(.397,.521,.019),.014,.004)
    box('216062',(.2*s,0,.019),(.398,.52,.009),.01,.003)
    for t in sides:
        box('D79F4C',(s*.377,t*.241,.014),(.041,.043,.025),.009,.002)
        disc('FFE7A5',(s*.389,t*.253,.0265),.0036,.002,10)
        box('F5CD82',(s*.19,t*.2602,.016),(.338,.001,.0016))
        # Rolled gold edges with a teal cabochon on the outer binding.
        box('F2BB68',(s*.398,t*.208,.014),(.004,.079,.018),.001)
        box('F2BB68',(s*.344,t*.26,.014),(.081,.004,.018),.001)
        if s<0:
            disc('F9CB74',(-.373,t*.235,.001),.012,.004,16)
            disc('21867D',(-.373,t*.235,-.001),.007,.004,12)
    box('D1A067',(s*.197,0,.038),(.365,.49,.036),.009,.002)
    for j,col in enumerate((paper,'E0BE87',ivory,'EBC992',paper)):
        with at((.197*s,0,.034+.006*j),s*(j-2)*.003):
            box(col,(0,0,0),(.362+.001*j,.494,.004),.007,0,1)
            box('FFF1D1',(0,0,.002),(.36+.001*j,.495,.001),.007,0,1)


def atlas():
    # Divider joints and curved printed surfaces are built after the opaque boards.
    sheets.append(atlas_frame())
    paper_stack(1)
    tube('244C50',[(0,-.25,.032),(0,.25,.032)],.027,12)
    part('BA4222',[(-.018,-.214,.024),(-.02,-.309,.003),(-.022,-.356,-.01),
                   (0,-.339,-.0053),(.022,-.356,-.01),(.02,-.309,.003),(.018,-.214,.024)],
         [(0,1,5,6),(1,2,3,4,5)])
    for s in sides:
        tube('FFD786',[(s*.016,-.259,.015),(s*.017,-.309,.004),(s*.019,-.352,-.008)],.0012,5)
        for j in range(3):
            with at((0,s*(.233+.005*j),.032),rx=pi/2):
                disc(brass if j==1 else bronze,(0,0,0),.0274,.003,14)
    with moving('EastLeaf',(0,0,.071),lambda f: ((0,0,0),(0,pi*(1-ease(f,0,32)),0),(1,1,1))):
        paper_stack(-1)
    run_path(str(source.with_name('cabin_east_projects.py')),init_globals=globals())


with at((15.445,6.875,0)):
    table()
    with at((-.738,.105,.48),.23):
        teacup()
    with at((.687,-.115,.48),-.265):
        tube(ink,[(0,-.111,.009),(0,.103,.009)],.009,9)
        tube(brass,[(0,.1,.009),(0,.129,.009)],[.009,.001])
        for y in (-.106,-.041,.095):
            tube(brass,[(0,y,.009),(0,y+.005,.009)],.0096,9)
        box(brass,(0,-.082,.018),(.005,.047,.002))
    with at((0,0,.48),.10):
        writing_pad()
    with at((0,0,.496),.10,scale=1.3):
        atlas()
        anchor('EastBook', (0,0,.063))
