"""Two shell chairs face the existing cinema screen. See cabin_east.py."""


def armchair():
    # The bentwood shell follows the backrest. Keep the rear as finished as the front.
    lathe(iron,(0,0,0),[(.375,0),(.382,.025),(.355,.051),(.135,.102)],32)
    disc(brass,(0,0,.036),.373,.009,32)
    disc(iron,(0,0,.143),.137,.11)
    disc(bronze,(0,0,.184),.151,.041)
    box(walnut,(0,0,.233),(1.012,1.007,.106),.238,.036,6)
    with at((0,.356,.724),rx=radians(78)):
        box(cedar,(0,0,-.11),(.997,1.01,.086),.212,.021,6)
        welt(brass,.94,.95,-.154,.188,.005)
        box(walnut,(0,-.006,-.155),(.822,.849,.021),.163,.008,5)
        box(cedar,(0,-.006,-.168),(.785,.807,.013),.15,.005,5)
        pad(deep,.98,1.021,.203,.209,sea)
        with at((0,-.023,.092)):
            pad(teal,.813,.881,.176,.163,line)
        with at((0,.269,.168)):
            pad(sea,.674,.269,.12,.101,teal)
        for s in sides:
            disc(teal,(s*.174,-.04,.179),.023,.013,12)
    with at((0,-.091,.367),rx=radians(-4)):
        pad(sea,.89,.89,.207,.131,line)
    for s in sides:
        with at((s*.47,-.012,.423),rx=radians(6)):
            box(cedar,(0,.011,-.028),(.151,.949,.317),.073,.035,5)
            box(walnut,(0,0,.118),(.165,.986,.072),.079,.022,5)
            with at((0,-.032,.191)):
                pad(teal,.179,.921,.127,.079,sea)
            with at((s*.077,-.333,-.036),ry=s*pi/2):
                disc(bronze,(0,0,0),.041,.01,18)
                disc(brass,(0,0,.007),.032,.009,18)
                disc(walnut,(0,0,.012),.017,.003,16)
    with at((0,.16,.568),rx=radians(65)):
        pad(spice,.718,.242,.146,.104,saffron)
        for s in sides:
            box(saffron,(s*.25,0,.070),(.013,.178,.003))


def player():
    # Winged outline, two dials and a four-point rocker. No manufacturer graphics.
    box('EAD5A1',(0,0,.033),(.181,.084,.033),.037,.009,4)
    box(ink,(0,.002,.044),(.14,.071,.019),.031,.006,3)
    for s in sides:
        with at((s*.076,-.013,.026),s*.317,.32):
            box('204D57',(0,0,0),(.049,.12,.036),.023,.011,4)
            box(blue,(0,.006,.016),(.046,.099,.012),.021,.004,3)
        disc(iron,(s*.028,-.012,.055),.015,.007,14)
        disc(brass,(s*.028,-.012,.06),.01,.006,14)
        for j in sides:
            disc('DE6B35' if j>0 else paper,(.06+.011*j,.015,.054),.007,.007,9)
        box(paper,(-.057,.015,.055),(.01,.024,.006) if s>0 else (.027,.009,.006))
    disc(gold,(0,.024,.056),.006,.006,12)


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


for x,side in ((14.99,'Left'),(16.59,'Right')):
    with at((x,-1.27,0),pi):
        armchair()
        anchor('EastSeat'+side,(0,0,.465))

with at((15.79,-1.29,0),pi):
    box(walnut,(0,0,.282),(.343,.397,.564),.066,.016)
    box(brass,(0,0,.535),(.379,.409,.022),.069)
    box(honey,(0,0,.57),(.437,.441,.052),.073,.014)
    with at((-.055,.038,.596),.149):
        playbill()
    with at((.062,-.094,.596),-.26):
        player()

with at((15.81,2.605,0)):
    console()
