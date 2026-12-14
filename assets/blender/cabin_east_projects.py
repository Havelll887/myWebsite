"""Four original tabletop scenes, in page coordinates. Called from cabin_east_study.py."""

zero=(0,0,0)


def reveal(t,begin,end,hold,finish):
    return ease(t,begin,end)*(1-ease(t,hold,finish))


def stage(t,p,offset=zero,angle=zero,scale=(1,1,1)):
    # Collapse each model under its page when inactive. Avoid singular matrices.
    visible=max(.0001,min(1,p*8))
    return (offset[0],offset[1],offset[2]-.039*(1-visible)),angle,tuple(visible*s for s in scale)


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
        skyline()
    with moving('EastDistrict',(.19,0,.061),city_pose):
        city()
    with moving('EastViaduct',(.185,0,.061),arch_pose):
        crossing()
    with at((.185,0,.089),-.28):
        with moving('EastTram',zero,tram_pose):
            for i in (-1,0,1):
                with at((i*.022,0,0)):
                    box('E46529',(0,0,.007),(.021,.018,.013),.003,0,1)
                    box(ivory,(0,0,.014),(.021,.017,.003),.002,0,1)
                    for x in (-.006,0,.006):
                        box(ink,(x,-.009,.008),(.005,.001,.006))


# 02. Three floors settle together, then one window and its model-tree key pop out.
def floor_pose(i):
    def pose(f):
        p=reveal(f,211+i*2,226+i*3,290+i,311+i)
        dz=(i+1)*.029*(1-ease(f,235,258))*p-i*.052*(1-p)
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
                    box(ivory,(-.045,.022,.081),(.075,.065,.032))
                    for j in (-1,0,1):
                        box('1D485D',(.048,.016+j*.032,.071),(.064,.028,.006))
                if i==0:
                    for x in (-.118,.118):
                        for y in (-.051,.011,.068):
                            lathe(leaf,(x,y,.006),[(.009,0),(.014,.022),(.003,.051)],7,False)
    with moving('EastWindow',(.0235,-.078,.084),selection_pose):
        with at((.0235,-.078,.084)):
            panel(True)
            tube('F2851E',[(.019,0,.012),(.054,0,.046),(.091,0,.046)],.0016,4)
            with at((.076,0,.067),rx=pi/2):
                box(ink,(0,0,0),(.083,.035,.004),.005,0,2)
                label('B-203',(0,0,.0025),.059,ivory)


# 03. The scanner travels around a little house. A contour rises with the
# walls, then the two halves of the red roof settle on the gables.
def scanner_pose(f):
    p=ease(f,314,333)
    scan=ease(f,334,392)
    return stage(f,p,(.011*scan,.108*(.5-scan),.008*p),
                 (-.28,.17-.16*scan,.49+.29*scan),(.86*p+.0001,)*3)


def sweep_pose(f):
    p=reveal(f,321,337,382,395)
    return stage(f,p,(0,0,.166*ease(f,329,387)),scale=(p+.001,p+.001,1))


def cottage_pose(f):
    p=ease(f,316,367)
    return stage(f,p,scale=(1,1,.001+.999*p))


def roof_pose(s):
    def pose(f):
        p=ease(f,355,383)
        return stage(f,p,(s*.013*(1-p),0,.013*(1-p)),(0,s*.58*p,0),(p+.001,)*3)
    return pose


with at((.078,-.053,.063)):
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

with at((.248,.023,.063),-.32):
    with moving('EastCottage',zero,cottage_pose):
        box('549589',(0,-.01,.005),(.198,.214,.009),.009)
        box('FFDB9A',(0,-.023,.013),(.15,.166,.008),.005)
        loft('FFF0C9',[[(x,y,z) for x,z in ((-.067,.017),(.067,.017),(.067,.101),
                                               (0,.144),(-.067,.101))] for y in (.061,-.061)],False)
        for s in sides:
            for j in (-1,1):
                with at((s*.067,j*.027,.06),s*pi/2):
                    box('D39352',zero,(.037,.004,.046))
                    box(ink,(0,-.003,0),(.03,.002,.039))
                    box(ivory,(0,-.005,0),(.003,.002,.039))
            box('F0AD67',(s*.044,-.062,.062),(.031,.005,.038))
            box('206982',(s*.044,-.065,.062),(.026,.003,.031))
            for w,h in ((.027,.003),(.003,.032)):
                box(ivory,(s*.044,-.067,.062),(w,.002,h))
            box('AF6135',(s*.055,-.085,.055),(.006,.006,.079))
            lathe('256E58',(s*.084,-.069,.009),[(.013,0),(.02,.032),(.001,.074)],9,False)
        box('206164',(0,-.064,.047),(.033,.006,.059))
        disc('EBCF9A',(.011,-.069,.045),.003,.004,6)
        with at((0,-.063,.11),rx=pi/2):
            disc('AD5B35',zero,.014,.005,16)
            disc(blue,(0,0,.003),.01,.004,16)
        with at((0,-.078,.095),rx=.19):
            box('327984',zero,(.144,.042,.008),.003)
        box('BC5D3A',(.042,.027,.128),(.022,.022,.054))
        box('FFD6AA',(.042,.027,.156),(.026,.026,.006))
        for i in range(3):
            box('D5945C',(0,-.083-i*.012,.019-i*.004),(.052,.02,.006))
    for s in sides:
        with moving('EastRoofWest' if s<0 else 'EastRoofEast',(0,0,.147),roof_pose(s)):
            with at((s*.046,0,.147)):
                box('C94226',zero,(.096,.155,.009),.002)
                for j in range(5):
                    box('ED6A36',(s*(j-2)*.02,0,.005),(.003,.155,.004))
    with moving('EastSweep',zero,sweep_pose):
        tube('39E5D0',[(x,y,.004) for x,y in outline(.217,.245,.031,6)],.002,6,True)
