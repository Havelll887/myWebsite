"""Four original tabletop scenes, in page coordinates. Called from cabin_east_study.py."""

zero=(0,0,0)


def reveal(t,begin,end,hold,finish):
    return ease(t,begin,end)*(1-ease(t,hold,finish))


def stage(t,p,offset=zero,angle=zero,scale=(1,1,1)):
    # Collapse each model under its page when inactive. Avoid singular matrices.
    visible=max(.0001,min(1,p*8))
    return (offset[0],offset[1],offset[2]-.039*(1-visible)),angle,tuple(visible*s for s in scale)


# Each cut-out has its own front fold. A thin highlight on the top contour
# keeps the pieces legible under the flat, overhead light of the web reader.
def ridge(col,y,points,bottom=0,edge=None):
    verts=[]
    for j,(x,z) in enumerate(points):
        verts.extend(((x,y,bottom),(x,y,z)))
    part(col,verts,[(i,i+2,i+3,i+1) for i in range(0,len(verts)-2,2)],
         shade=[k for _ in points for k in (.69,1)])
    if edge:
        tube(edge,[(x,y-.0006,z) for x,z in points],.00087,4)


def pine(x,y,z,h):
    with at((x,y,z)):
        box('81563B',(0,0,h*.21),(.004,.003,h*.42))
        for j in range(3):
            w=h*(.283-.046*j)
            top=h*(.62+.19*j)
            for s,c in ((-1,'4F9181'),(1,'185655')):
                part(c,[(0,0,top),(s*w,.001,top-h*.41),(0,-.007,top-h*.46)],[(0,1,2)],
                     shade=[1,.87,.74])


def sprig(x,y,z,k,mirror):
    with at((x,y,z),rz=mirror*.16,ry=mirror*.4,scale=k):
        tube('4B7764',[(0,0,0),(.002,-.006,.043),(0,-.011,.072)],.0012,4)
        for j in range(5):
            v=.01+j*.011
            dx=(-1)**j*(.026-.002*j)
            stem=(0,-v*.15,v)
            a=(dx,-v*.15-.012,v+.021)
            b=(dx*.52,-v*.15-.009,v+.009)
            part('7AAB79',[stem,a,b,(dx*.42,-v*.15-.003,v+.02)],[(0,2,1,3)])
            part('247C68',[stem,b,a,(dx*.73,-v*.15-.007,v)],[(0,2,3,1)])
        with at((0,-.012,.07),rx=1.04):
            for a,b in circle(6):
                part('FFF1C6',[(0,0,0),(.011*a-.005*b,.011*b+.005*a,.003),
                              (.015*a,.015*b,.002),(.011*a+.005*b,.011*b-.005*a,.003)],
                     [(0,1,2,3)])
            disc('ED8C27',(0,0,.003),.005,.003,8)


def headland(width,height):
    for j,(y,col) in enumerate(((0,'8BB2A5'),(-.015,'487E7B'),(-.028,'295F64'))):
        hill=[]
        for i in range(21):
            t=i/20
            h=.61+.22*sin(8*t+j*1.33)+.095*cos(22*t+.8*j)+.045*sin(i*1.7)-j*.164
            hill.append((width*(t-.5),height*max(.05,h)*(.3+.7*sin(pi*t)**.43)))
        ridge(col,y,hill,edge='FBE0A2' if j==0 else None)


def dawn(x,y,z,r):
    # The disk sits behind all the contour cuts. Two V-folds support it.
    for s in sides:
        part('D3A164',[(x+s*.009,y,0),(x+s*.009,y,z),(x+s*.017,y-.009,0)],[(0,1,2)])
    with at((x,y,z),rx=1.40):
        disc('F4AB45',zero,r,.002,32)
        for i in range(13):
            a=i*pi/12
            tube('E3A446',[(u*r*cos(a),u*r*sin(a),0) for u in (1,1.23 if i%2 else 1.37)],.0014,4)
        for i in range(4):
            k=.17*i
            w=.96*sqrt(1-k*k)*r
            box('FFE5AC',(0,-k*r,.0015),(2*w,.002,.001))


def backdrop(begin,end,hold,finish):
    def pose(f):
        p=reveal(f,begin,end,hold,finish)
        return stage(f,p,angle=(1.48*(1-p),0,0))
    return pose


# The sea stacks, daisies and rear screen fold on separate paper hinges.
with at((.195,.146,.075)):
    with moving('EastDawn',zero,backdrop(9,31,80,98)):
        dawn(-.093,.018,.079,.042)
        headland(.30,.09)
        for x,y,h in ((-.138,-.048,.092),(-.103,-.061,.06),(.115,-.051,.10),(.139,-.036,.067)):
            pine(x,y,0,h)
with at((.19,-.095,.075)):
    with moving('EastGarland',zero,backdrop(12,33,80,97)):
        for s in sides:
            for j,k in enumerate((.54,.82,1.05)):
                sprig(s*(.065+.026*j),.025*j,0,k,s)


# 00. The little bookbinder stands up as the board lifts. Her elbow is the
# second pivot, so the waving sleeve follows the body as it folds away.
def oval(c,p,rx,ry,rz,n=10,bands=6):
    x,y,z=p
    loft(c,[[(x+rx*u*cos(a),y+ry*v*cos(a),z+rz*sin(a)) for u,v in circle(n)]
            for a in [(j/bands-.5)*3.06 for j in range(bands+1)]])


def portrait(f,waving=False):
    p=reveal(f,6,29,80,100)
    tilt=-(1-p)*.96
    base=Euler((tilt,0,0)).to_matrix()
    pivot=Vector(elbow if waving else zero)
    offset=base @ (pivot*p)-pivot
    wave=0
    if waving:
        wave=.37*sin((f-27)*pi/10)*reveal(f,24,34,63,76)
    return stage(f,p,offset,(tilt,wave,0),(p+.0001,)*3)


hair,lock,skin='36222A','533037','FFC192'
dress='18777C'
elbow=(.064,-.012,.112)
with at((.19,-.005,.075),-.075):
    with moving('EastWoman',zero,portrait):
        lathe('C7833C',(0,0,0),[(.081,0),(.085,.003),(.083,.008)],32)
        disc('89B7A0',(0,0,.009),.082,.004,32)
        tube('FDE6A2',[(.075*x,.075*y,.011) for x,y in circle(40)],.0012,4,True)
        for j in range(5):
            a=-pi/2+.19*(j-2)
            disc(ivory,(.063*cos(a),.063*sin(a),.0114),.0027 if j==2 else .0015,.0008,8)
        for s in sides:
            x=s*.018
            oval('653635',(x,-.008,.02),.015,.021,.011)
            oval('A16046',(x,-.022,.026),.012,.003,.003,8,4)
            disc(ivory,(x,0,.044),.01,.042,10)
            disc(gold,(x,0,.035),.0103,.004,10)
        # A flared teal skirt, sailor collar and tiny brass buttons.
        lathe(dress,zero,[(.046,.061),(.048,.065),(.028,.103),(.033,.128),(.018,.137)],16)
        disc('FFC15B',(0,0,.068),.0467,.003,16)
        for s in sides:
            with at((s*.011,-.025,.131),ry=-s*.31):
                oval(ivory,zero,.012,.006,.013)
        for z in (.104,.115):
            oval(gold,(0,-.031,z),.003,.003,.003,6,4)
        # Long hair falls behind the shoulders, with both tips visible at reading angle.
        oval(hair,(0,.032,.128),.061,.034,.076,14,8)
        for s in sides:
            tube(hair,[(s*.044,.012,.187),(s*.055,.012,.148),(s*.053,.023,.105),
                       (s*.076,.017,.082),(s*.084,.018,.091)],[.013,.023,.018,.01,.001],9)
        with at((0,-.009,.181),rx=-.59,ry=-.07):
            oval(hair,(0,.014,.009),.069,.059,.063,18,11)
            oval(skin,(0,-.009,-.003),.058,.051,.051,18,12)
            for s in sides:
                x=s*.022
                oval('381E25',(x,-.056,-.003),.0068,.0038,.0095,10)
                oval('FFF9EE',(x-.001,-.0596,.001),.0024,.0016,.0024,6,4)
                oval('FFD294',(x+.002,-.059,-.008),.0012,.001,.0012,6,4)
                tube(hair,[(x-s*.004,-.054,.013),(x,-.054,.015),(x+s*.005,-.052,.014)],
                     [.0006,.0012,.0007],5)
                oval('F28268',(s*.035,-.047,-.013),.007,.0027,.0038,8,4)
                tube(lock,[(s*.061,-.019,.026),(s*.059,-.032,-.011),
                           (s*.052,-.037,-.029),(s*.056,-.034,-.062),
                           (s*.042,-.03,-.091)],[.009,.012,.011,.009,.001],8)
            tube('872F2C',[(.008*j/2,-.058+.0007*abs(j),-.019+.001*j*j)
                           for j in range(-2,3)],.0014,6)
            for x,y,z,w,d,h,ry in ((-.022,-.037,.037,.047,.018,.019,-.52),
                                    (.037,-.036,.032,.033,.016,.016,.72)):
                with at((x,y,z),ry=ry):
                    oval(lock,zero,w,d,h,12,7)
                    tube('75423A',[(w*t,-d*sqrt(1-t*t),.001) for t in (-.71,-.5,-.26,0,.25)],
                         [.0003,.001,.0015,.0009,.0002],4)
            # Five-petalled hairpin.
            for x,z in circle(5):
                oval('FFF4C5',(.046+x*.008,-.057,.029+z*.008),.005,.004,.005,7,4)
            oval(gold,(.046,-.061,.029),.005,.004,.005,8,4)
        for s in sides:
            tube(ivory,[(s*.023,.001,.123),(s*.042,-.008,.116),
                        elbow if s>0 else (-.051,-.021,.098)],[.013,.016,.013],10)
        with at((-.03,-.042,.096),rz=-.24,ry=-.25):
            box('BD472B',zero,(.042,.012,.05),.003,.001)
            box(paper,(.002,0,.001),(.038,.009,.049))
            box(gold,(0,-.006,.009),(.024,.002,.003))
            box(gold,(0,-.006,.004),(.014,.002,.001))
        tube(ivory,[(-.051,-.02,.098),(-.046,-.041,.086),(-.032,-.05,.089)],.012,9)
        oval(skin,(-.026,-.052,.091),.011,.009,.011)

    with moving('EastWave',elbow,lambda f: portrait(f,True)):
        with at(elbow):
            tube(ivory,[(0,0,-.005),(.013,-.011,.009),(.02,-.022,.038)],[.011,.014,.011],9)
            oval(dress,(.02,-.022,.036),.012,.012,.005)
            oval(skin,(.023,-.026,.052),.012,.01,.016)
            oval(skin,(.013,-.03,.05),.006,.006,.008)


def city_pose(f):
    p=reveal(f,103,126,188,208)
    return stage(f,p,scale=(1,1,.005+.995*p))


def fold_pose(f):
    p=reveal(f,103,120,188,208)
    return stage(f,p,angle=((1-p)*pi*.5,0,0))


def arch_pose(f):
    p=reveal(f,107,130,188,208)
    return stage(f,p,scale=(1,1,.005+.995*p))


def tram_pose(f):
    p=reveal(f,125,134,188,199)
    return stage(f,p,((ease(f,130,181)-.5)*.127,0,0),scale=(p+.001,p+.001,p+.001))


# 01. The silhouettes fold off the printed contours. A tram crosses the estuary.
with at((0,0,.009)):
    with moving('EastBanks',(0,.184,.061),fold_pose):
        with at((.19,.184,.061)):
            dawn(-.016,.017,.088,.045)
            headland(.304,.081)
    with moving('EastDistrict',(.19,0,.061),city_pose):
        city()
        for x,y,h in ((.09,-.026,.042),(.127,-.09,.045),(.265,-.147,.055)):
            pine(x,y,.061,h)
    with moving('EastViaduct',(.185,0,.061),arch_pose):
        crossing()
    with at((.185,0,.089),-.28):
        with moving('EastTram',zero,tram_pose):
            for i in (-1,0,1):
                with at((i*.022,0,0)):
                    box('E46529',(0,0,.007),(.021,.018,.013),.003,0,1)
                    box(ivory,(0,0,.014),(.021,.017,.003),.002,0,1)
                    for s in sides:
                        with at((s*.006,-.009,.002),rx=pi/2):
                            disc(ink,zero,.0025,.002,7)
                    for x in (-.006,0,.006):
                        box(ink,(x,-.009,.008),(.005,.001,.006))


# 02. Three floors settle together, then one window and its model-tree key pop out.
def floor_pose(i):
    def pose(f):
        p=reveal(f,211+i*2,226+i*3,290+i,311+i)
        dz=(i+1)*.021*(1-ease(f,235,258))*p-i*.052*(1-p)
        return stage(f,p,(0,0,dz),scale=(.02+.98*p,.02+.98*p,.02+.98*p))
    return pose


def selection_pose(f):
    p=reveal(f,246,279,290,304)
    return stage(f,p,(0,-.063*p,.016*p),scale=(p+.001,1,p+.001))


def panel(selected=False):
    frame='F7A42E' if selected else 'F4D39B'
    box('EE6A18' if selected else '22687B',(0,0,0),(.044,.004,.038))
    for s in sides:
        box(frame,(s*.021,-.002,0),(.003,.004,.039))
        box(frame,(0,-.002,s*.018),(.044,.004,.003))
    box(frame,(0,-.003,0),(.002,.004,.036))
    box(frame,(0,-.003,.006),(.044,.002,.002))
    for x in (-.014,.006):
        part('F8C767' if selected else '549099',[(x,-.0021,-.013),(x+.007,-.0021,-.013),
             (x+.012,-.0021,.004),(x+.005,-.0021,.004)],[(0,1,2,3)])


with at((.192,.026,.066),-.254):
    for i in range(3):
        with at((0,0,.052*i)):
            with moving('EastFloor'+str(i+1),zero,floor_pose(i)):
                box('F9E3B6',(0,0,.005),(.221,.179,.01),.006,0,1)
                box('9C5B33',(0,0,.011),(.202,.165,.003))
                for s in sides:
                    for j in (-1,0,1):
                        with at((s*.093,j*.049,.032),s*pi/2):
                            panel()
                    for t in sides:
                        box('E9B970',(s*.098,t*.078,.03),(.009,.01,.046))
                for j in range(4):
                    with at(((j-1.5)*.047,-.078,.032)):
                        panel()
                box(blue,(0,.078,.031),(.196,.004,.041))
                if i==2:
                    box(ivory,(0,0,.058),(.224,.179,.012),.007,0,1)
                    box('4D8881',(0,.016,.066),(.192,.128,.005))
                    # A glazed stairwell and a cutaway plan on the roof.
                    for side in sides:
                        with at((-.044,.018+side*.019,.078),rx=-side*.47):
                            box('286579',zero,(.086,.043,.004))
                            for k in range(5):
                                box(paper,((k-2)*.019,0,.002),(.002,.043,.002))
                        box('D49555',(side*.102,.002,.071),(.008,.16,.015))
                        for k in range(5):
                            box('80A861',(side*.102,.03*k-.055,.081),(.011,.026,.009),.003)
                    for k in range(6):
                        box(blue,((k-2.5)*.035,-.073,.066),(.003,.003,.021))
                    box(ivory,(0,-.073,.077),(.182,.003,.003))
                    box('D4955A',(.048,.016,.07),(.085,.126,.005))
                    for j in range(9):
                        box('F7CE91',(.048,-.039+j*.013,.073),(.083,.012,.001))
                    for x in (.006,.09):
                        box(ivory,(x,.016,.082),(.004,.13,.02))
                    for y in (-.046,.078):
                        box(ivory,(.048,y,.082),(.084,.004,.02))
                    box(ivory,(.035,.01,.082),(.058,.004,.02))
                    box('2B696E',(.047,.064,.08),(.064,.019,.013),.004)
                    box('296268',(.047,.071,.088),(.064,.005,.016),.002)
                    disc(paper,(.045,.036,.08),.013,.009,12)
                    disc(leaf,(.076,.025,.084),.007,.018,7)
                    for j in range(6):
                        box('93603B',(.031,-.037+j*.007,.077+.002*j),(.036,.006,.004))
                    for j in range(3):
                        box('3D8890',(.088,-.031+j*.036,.082),(.005,.027,.011))
                if i==0:
                    for j in range(4):
                        box('D4B48B',(0,-.094-j*.009,.010-j*.002),(.09,.01,.005))
                    for x in (-.118,.118):
                        for y in (-.051,.011,.068):
                            pine(x,y,.006,.061+.01*sin(y*21))
                for j in (-1,1):
                    box('97502B',(j*.073,-.086,.013),(.039,.014,.008))
                    box('779452',(j*.073,-.086,.018),(.036,.012,.007))
    with moving('EastWindow',(.0235,-.078,.084),selection_pose):
        with at((.0235,-.078,.084)):
            panel(True)
            tube('F2851E',[(.019,0,.012),(.054,0,.046),(.091,0,.046)],.0016,4)
            with at((.06,0,.067),rx=1.10):
                box(ink,(0,0,0),(.083,.035,.004),.005,0,2)
                label('B-203',(0,0,.0025),.059,ivory)


# 03. The scanner travels around a little house. A contour rises with the
# walls, then the two halves of the red roof settle on the gables.
def scanner_pose(f):
    p=ease(f,314,333)
    scan=ease(f,334,392)
    return stage(f,p,(.011*scan,.108*(.5-scan),.008*p),
                 (-.28,.17-.16*scan,.49+.29*scan),(.77*p+.0001,)*3)


def sweep_pose(f):
    p=reveal(f,321,337,382,395)
    return stage(f,p,(0,0,.219*ease(f,329,387)),scale=(p+.001,p+.001,1))


def cottage_pose(f):
    p=ease(f,316,367)
    return stage(f,p,scale=(1,1,.001+.999*p))


def roof_pose(s):
    def pose(f):
        p=ease(f,355,383)
        return stage(f,p,(s*.013*(1-p),0,.013*(1-p)),(0,s*.58*p,0),(p+.001,)*3)
    return pose


with at((.074,-.018,.064)):
    with moving('EastScanner',zero,scanner_pose):
        box(ink,(0,.01,.01),(.067,.064,.018),.008,.002)
        box('778D92',(0,.01,.02),(.058,.055,.005),.006)
        box('55FEDF',(0,-.022,.011),(.031,.002,.004))
        with at((0,.004,.062),rx=.135):
            box('29313B',zero,(.033,.041,.086),.01,.003)
            for i in range(6):
                box('42515B',(0,0,.008*i-.025),(.035,.042,.003),.009)
            box(red,(0,-.019,.027),(.018,.014,.022),.005)
        box(ink,(0,0,.103),(.089,.06,.021),.009,.003)
        box('F4F1DC',(0,-.005,.137),(.124,.071,.064),.013,.005,3)
        box('31414A',(0,-.041,.137),(.11,.01,.044),.005,.002)
        for x in (-.033,0,.033):
            with at((x,-.048,.137),rx=pi/2):
                disc('76959D',zero,.016,.005,14)
                disc(ink,(0,0,.003),.014,.005,14)
                disc('1B6D91',(0,0,.006),.01,.002,12)
                disc('65EDE1',(-.003,.002,.008),.004,.002,10)
        box(ink,(0,-.005,.17),(.067,.045,.006),.006)
        box('62DAC2',(0,-.018,.174),(.044,.004,.002))

def filmstrip():
    # Three successive views from a walk along the shore. The moving boat
    # and the changing headland tie the printed frames to the paper island.
    with at((.112,-.163,.066),-.13,rx=.10):
        box('183849',zero,(.182,.061,.002),.003)
        for s in sides:
            for j in range(20):
                x=(j-9.5)*.009
                part(paper,[(x+dx,.026*s+dy,.0012) for dx,dy in
                            ((-.002,-.0017),(.002,-.0017),(.002,.0017),(-.002,.0017))],[(0,1,2,3)])
        for i in (-1,0,1):
            with at((.058*i,0,.0015)):
                box(('8EBEBB','F4BE7E','D88C5B')[i+1],zero,(.054,.042,.0006))
                disc('FFF1BE',(.010-.005*i,.011-.005*i,.0005),.006,.0002,12)
                part('256164',[(-.027,-.007,.001),(-.027,.006,.001),
                     (-.017-i*.008,.012,.001),(.013,-.007,.001)],[(0,1,2,3)])
                box('327382',(0,-.013,.001),(.054,.016,.0003))
                x=.007+i*.008
                part(ivory,[(x,-.012,.0016),(x,.006,.0016),(x+.009,-.012,.0016)],[(0,1,2)])
                box(ink,(x,-.013,.0018),(.022,.002,.0004))


def tower(x,y):
    # A tapered, striped light with an open lantern gallery and folded cap.
    with at((x,y,.019)):
        for z,h,r,c in ((0,.04,.026,ivory),(.04,.021,.023,red),(.061,.04,.021,ivory),
                        (.101,.019,.018,red),(.12,.021,.016,ivory)):
            lathe(c,zero,[(r,z),(r-.083*h,z+h)],12,False)
        for z in (.029,.085,.127):
            box('1C5262',(0,-(.025-z*.08),z),(.007,.003,.012))
        lathe(ink,zero,[(.016,.139),(.027,.145),(.027,.149)],16,False)
        disc('FFE086',(0,0,.162),.014,.028,10)
        tube('995633',[(.026*u,.026*v,.162) for u,v in circle(14)],.0012,4,True)
        for u,v in circle(8):
            box(ink,(.026*u,.026*v,.155),(.0016,.0016,.014))
            box(ink,(.014*u,.014*v,.162),(.0016,.0016,.026))
        lathe(red,zero,[(.021,.175),(.022,.178),(.003,.194)],12,False)
        disc(gold,(0,0,.198),.002,.014,6)


def island():
    # Stacked irregular cuts show the cream core and the strata of the shore.
    shape=[(.096*u*(1+.07*sin(5*j)),.115*v*(1+.06*cos(j*3))) for j,(u,v) in enumerate(circle(24))]
    for k,(scale,col) in enumerate(((1.06,'206476'),(1,'E5AE65'),(.952,ivory),(.93,'6B975C'))):
        loft(col,[[(x*scale,y*scale,z+.004*k) for x,y in shape] for z in (0,.0042)],False)
    tower(.047,.045)
    for x,y,h in ((-.066,.045,.074),(-.045,.067,.091),(.076,-.025,.068),(.061,-.056,.045)):
        pine(x,y,.015,h)
    # Folded porch, clapboard walls, bargeboards, a round attic light and
    # two window boxes. All details share the same paper miniature draw call.
    with at((-.006,-.021,.016)):
        loft('FFEAC4',[[(x,y,z) for x,z in ((-.046,0),(.046,0),(.046,.065),
                        (0,.096),(-.046,.065))] for y in (.034,-.034)],False)
        for j in range(7):
            box('EDC48E',(0,-.0345,.008*j+.005),(.092,.001,.00095))
        for s in sides:
            for x,y,a in ((s*.029,-.035,0),(s*.046,0,s*pi/2)):
                with at((x,y,.036),a):
                    box('0E5360',zero,(.021,.003,.027))
                    box('FFBA53',(0,-.002,0),(.016,.002,.022))
                    box(ivory,(0,-.003,0),(.002,.001,.024))
                    box(ivory,(0,-.003,0),(.017,.001,.002))
                    for k in sides:
                        box(blue,(k*.014,-.001,0),(.005,.002,.027))
                    box(red,(0,-.004,-.015),(.025,.006,.004))
                    for i in (-1,0,1):
                        disc(leaf,(i*.007,-.005,-.012),.003,.004,5)
            box('B27546',(s*.039,-.052,.031),(.003,.003,.057))
            with at((s*.024,-.039,.084),ry=s*.59):
                box(ivory,zero,(.064,.004,.005))
        box(blue,(0,-.036,.021),(.019,.004,.042))
        box('0A454A',(0,-.038,.027),(.013,.002,.014))
        with at((0,-.035,.073),rx=pi/2):
            disc('C55D38',zero,.01,.004,12)
            disc(blue,(0,0,.002),.007,.003,12)
            box(paper,(0,0,.004),(.002,.014,.001))
            box(paper,(0,0,.004),(.014,.002,.001))
        with at((0,-.045,.057),rx=.26):
            box('246778',zero,(.092,.024,.003))
            for j in range(6):
                box('48938B',((j-2.5)*.015,0,.002),(.004,.024,.001))
        box('A75632',(-.026,.012,.085),(.012,.012,.034))
        box('FAD496',(-.026,.012,.103),(.016,.016,.005))
        for i in range(6):
            box('CA8E52',(0,-.047-i*.014,.004-.002*i),(.034,.013,.005))
            if i%2==1:
                for s in sides:
                    disc('935535',(s*.019,-.047-i*.014,.007-.002*i),.0026,.018,6)


def breakers():
    for j in range(3):
        x0=.242+j*.019
        contour=[(x0+t*.055,.011+.021*(.5+.5*sin(8*t+j*1.8))*(1-t*t))
                 for t in [i/10 for i in range(-10,11)]]
        ridge(('2C777C','60B7AF','226B76')[j],-.121-.021*j,contour,edge=ivory)
    folded_sail(.301,-.093,.003,.049)


with moving('EastFilm',(.112,-.206,.063),backdrop(318,347,405,425)):
    filmstrip()
with at((.189,.156,.063)):
    with moving('EastFarCape',zero,backdrop(319,348,405,425)):
        dawn(-.083,.018,.082,.043)
        headland(.299,.094)
with at((0,0,.064)):
    with moving('EastFoam',(.23,-.17,0),backdrop(326,359,405,425)):
        breakers()

with at((.233,.018,.064),-.17):
    with moving('EastCottage',zero,cottage_pose):
        island()
    for s in sides:
        hinge=(-.006,-.021,.114)
        with moving('EastRoofWest' if s<0 else 'EastRoofEast',hinge,roof_pose(s)):
            with at((hinge[0]+s*.031,hinge[1],hinge[2])):
                box('A53922',zero,(.064,.084,.003))
                for j in range(5):
                    box('D85027' if j%2 else 'E36132',(s*(j-2)*.012,0,.002),
                        (.012,.083,.002))
                for j in range(7):
                    box('F58E4D',(0,(j-3)*.012,.003),(.064,.0014,.0012))
                for t in sides:
                    box('FFF0C3',(0,.042*t,.001),(.065,.002,.005))
                box('F49C58',(s*.03,0,.002),(.003,.085,.005))
    with moving('EastSweep',zero,sweep_pose):
        tube('4EDFC6',[(.105*x,.12*y,.005) for x,y in circle(38)],.0017,5,True)
