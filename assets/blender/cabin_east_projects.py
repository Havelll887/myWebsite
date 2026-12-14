"""Three original tabletop scenes, in page coordinates. Called from cabin_east_study.py."""
from random import Random

zero=(0,0,0)


def reveal(t,begin,end,hold,finish):
    return ease(t,begin,end)*(1-ease(t,hold,finish))


def stage(t,p,offset=zero,angle=zero,scale=(1,1,1)):
    # Collapse each model under its page when inactive. Avoid singular matrices.
    visible=max(.0001,min(1,p*8))
    return (offset[0],offset[1],offset[2]-.039*(1-visible)),angle,tuple(visible*s for s in scale)


def city_pose(f):
    p=reveal(f,29,64,92,106)
    return stage(f,p,scale=(1,1,.005+.995*p))


def fold_pose(f):
    p=reveal(f,22,48,92,107)
    return stage(f,p,angle=((1-p)*pi*.5,0,0))


def arch_pose(f):
    p=reveal(f,41,69,92,105)
    return stage(f,p,scale=(1,1,.005+.995*p))


def tram_pose(f):
    p=reveal(f,57,65,92,98)
    return stage(f,p,((ease(f,61,92)-.5)*.127,0,0),scale=(p+.001,p+.001,p+.001))


# 01. The silhouettes fold off the printed contours. A tram crosses the estuary.
with at((0,0,.011)):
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
        p=reveal(f,135+i*5,150+i*5,195+i,211)
        dz=(i+1)*.029*(1-ease(f,159,175))
        return stage(f,p,(0,0,dz),scale=(.02+.98*p,.02+.98*p,.02+.98*p))
    return pose


def selection_pose(f):
    p=reveal(f,170,190,194,201)
    return stage(f,p,(0,-.063*p,.016*p),scale=(p+.001,1,p+.001))


def panel(selected=False):
    frame='F7A42E' if selected else 'F4D39B'
    box('EE6A18' if selected else '22687B',(0,0,0),(.044,.004,.038))
    for s in sides:
        box(frame,(s*.021,-.002,0),(.003,.004,.039))
        box(frame,(0,-.002,s*.018),(.044,.004,.003))
    box(frame,(0,-.003,0),(.002,.004,.036))


with at((.192,.026,.069),-.254):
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


# 03. Two coloured scans of a beacon arrive in different coordinate frames.
# Each point stays rigid within its own scan during registration.
def alignment(s):
    def pose(f):
        p=reveal(f,242+(s+1)*6,267+(s+1)*6,309,310)
        loose=1-ease(f,277,301)
        return stage(f,p,(s*.054*loose,-s*.032*loose,0),
                     (0,0,s*.32*loose),scale=(1,1,.001+.999*p))
    return pose


def scanner(f):
    p=reveal(f,241,246,283,300)
    return stage(f,p,(0,0,.214*ease(f,245,292)),scale=(p+.001,p+.001,1))


def point(c,x,y,z,r):
    pts=[(x+r,y,z),(x,y+r,z),(x-r,y,z),(x,y-r,z),(x,y,z+r),(x,y,z-r)]
    faces=[(i,(i+1)%4,4) for i in range(4)]+[((i+1)%4,i,5) for i in range(4)]
    part(c,pts,faces,True)


with at((.193,.018,.067)):
    rng=Random(90)
    for s in sides:
        with moving('EastScanA' if s<0 else 'EastScanB',zero,alignment(s)):
            for j in range(24):
                z=j*.009
                radius=(.064-j*.0019 if j<15 else
                        .061 if j in (15,16) else .032 if j<21 else .049-(j-21)*.018)
                n=round(9+radius*83)
                for k in range(n):
                    angle=(k/n+.5*(j%2)/n)*pi
                    c=rng.choice(('008FA9','60D9D8','238EB8') if s<0 else ('F39829','FFCB56','D76421'))
                    point(c,s*radius*sin(angle),radius*cos(angle),z,.0042)
            for i in range(41):
                a=pi*i/40
                point(gold if s>0 else blue,s*.076*sin(a),.076*cos(a),.002,.0035)
    with moving('EastSweep',zero,scanner):
        tube('71E6D9',[(.143*x,.101*y,.002) for x,y in circle(48)],.0016,5,True)
    with moving('EastBeacon',zero,lambda f: stage(f,ease(f,295,308))):
        disc('FFE88A',(0,0,.165),.023,.039,16)
        disc(gold,(0,0,.223),.003,.042,8)
        part(red,[(0,0,.244),(.032,0,.234),(0,0,.226)],[(0,1,2)])
