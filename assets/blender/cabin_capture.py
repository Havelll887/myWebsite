"""Standalone scan + robot exhibits. Build in a fresh Blender 4.2 background process.
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P assets/blender/cabin_capture.py -- --render
"""
import argparse
from math import cos, pi, sin, tau
from pathlib import Path
import subprocess
import sys
import tempfile

import bpy

if not bpy.app.background or bpy.data.filepath:
    raise RuntimeError("Requires a new background Blender process with --factory-startup")
HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE))
from cabin_capture_mesh import Shapes, empty, material
from cabin_capture_review import ROOT, chair_views, preview

MODEL = ROOT / "public/models/cabin-capture.glb"
FLOOR = .33
FRONT = (pi/2, 0, 0)
SIDE = (0, pi/2, 0)
BOTH = (-1,1)
ash, edge, walnut = "Wood:E59B59", "Wood:C47742", "Wood:874322"
sea, deep, ink = "236563", "183A40", "14252D"
graphite, black, gold = "Metal:354451", "101C29", "Metal:D5984C"
alloy, ceramic = "Metal:B2BBC0", "DADBD5"
ivory, amber, mint, light = "FFF0CF", "F78B2B", "Mint:65FFDB", "Amber:FFDE89"


def ring(s, col, p, r, thick, n=32):
    x,y,z = p
    s.wire(col,[(x+r*cos(i*tau/n),y+r*sin(i*tau/n),z) for i in range(n+1)],thick,6)


def writing_table(s, h):
    # Long joiner's top with a tambour cupboard, a trestle and a tucked-in stool.
    b = s.box
    b(walnut,(0,0,h-.063),(2.39,.877,.046),.018,3)
    for j in range(4):
        tone = (ash,"Wood:D58C4D","Wood:DE9553",ash)[j]
        b(tone,(0,(j-1.5)*.231,h-.026),(2.438,.2305,.052),.006,2)
    b(edge,(0,-.465,h-.027),(2.436,.027,.055),.013,3)
    b(gold,(0,-.476,h-.047),(2.392,.003,.003))
    b(walnut,(0,.331,h-.16),(2.2,.063,.162),.007)
    b(edge,(-.323,-.321,h-.11),(1.59,.057,.071),.007)
    # Splayed end frame with a low cross rail and small brass ferrules.
    for i in BOTH:
        with s.at((-1.093,.319*i,.39),(.102*i,-.09,0)):
            b(walnut,(0,0,0),(.08,.074,.767),.009,2)
            b(gold,(0,0,-.353),(.081,.075,.068),.005)
    b(walnut,(-1.113,0,.184),(.063,.694,.056),.006)
    b(edge,(-.29,.343,.224),(1.625,.046,.083),.008)
    b(walnut,(.813,0,.402),(.658,.816,.663),.048,3)
    b(ink,(.813,.004,.041),(.563,.699,.082),.012)
    b(edge,(.813,0,.101),(.676,.827,.06),.024,2)
    b(edge,(.813,-.406,.421),(.618,.034,.553),.013)
    for k in range(25):
        b(ash if k%3 else "Wood:D38E58",(.813+(k-12)*.0243,-.427,.419),
          (.019,.022,.541),.008)
    b(walnut,(.813,-.442,.42),(.009,.013,.56))
    for i in BOTH:
        b(gold,(.813+.028*i,-.447,.5),(.013,.024,.132),.005)
    with s.at((-.1,-.492,0)):
        for k in range(4):
            with s.at(rot=(0,0,pi*(.25+.5*k))):
                s.rod(walnut,(.207,0,.047),(.152,0,.443),.023,10)
                s.cyl(gold,(.207,0,.027),.025,.054,10)
        ring(s,gold,(0,0,.167),.192,.009,24)
        s.cyl(edge,(0,0,.416),.236,.047,36,bevel=.009)
        s.lathe(deep,(0,0,0),[(.221,.431),(.248,.443),(.258,.472),(.245,.501),(.21,.516)],40)
        ring(s,"578981",(0,0,.489),.251,.004,36)


def trolley(s, h):
    b = s.box
    for i in BOTH:
        for j in BOTH:
            x,y = .562*i,.366*j
            s.cyl(ink,(x,y,.056),.056,.045,16,FRONT,.008)
            s.cyl(gold,(x,y-.026,.056),.023,.007,12,FRONT)
            b(deep,(x,y,.35),(.052,.057,.477),.009)
            b(gold,(x,y,.117),(.056,.063,.055),.006)
        b(deep,(i*.564,0,.345),(.039,.763,.284),.01)
        for j in range(6):
            b("2F6260",(i*.583,.096*j-.24,.346),(.011,.034,.228))
    for z in (.17,h-.081):
        b(deep,(0,0,z),(1.186,.798,.079),.018,2)
        b(gold,(0,0,z+.034),(1.19,.802,.008),.004)
    b(ash,(0,0,h-.028),(1.252,.865,.056),.021,3)
    b(ink,(0,.366,.35),(1.124,.037,.304))
    # The transport case lives on the lower deck of the rolling cart.
    with s.at((-.136,-.049,.21)):
        b("84432C",(0,0,.146),(.704,.559,.288),.043,3)
        for z in (.047,.211):
            b("402E28",(0,0,z),(.714,.564,.042),.013,2)
        for i in BOTH:
            b(gold,(i*.21,-.285,.21),(.053,.015,.082),.006)
            b(ink,(i*.21,-.295,.21),(.037,.009,.024),.004)
        s.wire(ink,[(-.11,-.28,.159),(-.11,-.328,.159),(.11,-.328,.159),(.11,-.28,.159)],.014)
    for k in range(3):
        x = .278+k*.094
        b(("345D60","B88454","223944")[k],(x,-.022,.354),(.088,.488,.279),.005)
        for z in (.261,.424):
            b("DBB583",(x,-.267,z),(.068,.004,.011))
    s.wire(gold,[(-.593,.262,h-.081),(-.716,.262,h+.036),(-.716,-.262,h+.036),
                 (-.593,-.262,h-.081)],.017,10)
    s.rod(walnut,(-.716,.171,h+.036),(-.716,-.171,h+.036),.024,12)


def optics(s, p, r):
    with s.at(p):
        for col, k, z, h in [(graphite,1,0,.25),(gold,.84,.145,.072),
                              (black,.737,.2,.081),("124868",.51,.26,.075),("091C2B",.336,.291,.09)]:
            s.cyl(col,(0,-z*r,0),r*k,r*h,20,FRONT)
        s.cyl("A4FAFF",(-r*.195,-.344*r,r*.234),r*.124,.06*r,10,FRONT)


def lidar(s, p, r):
    with s.at(p):
        s.cyl(graphite,(0,0,r*.12),r*1.04,r*.24,24,bevel=.004)
        s.cyl(alloy,(0,0,r*.247),r,.004,24)
        s.cyl("0B1620",(0,0,r*.653),r*.952,r*.757,32)
        for i in range(12):
            with s.at(rot=(0,0,tau*i/12)):
                s.box("1D3444",(0,-r*.943,r*.645),(r*.231,.003,r*.482))
        s.cyl("C9751D",(0,0,r*1.046),r,.007,24)
        s.cyl(graphite,(0,0,r*1.195),r,r*.229,24,bevel=.004)
        s.cyl("525E61",(0,0,r*1.314),r*.711,.003,24)


def scanner(s):
    b = s.box
    with s.at((-.922,-.064,0),(0,0,.454)):
        b(graphite,(0,0,.023),(.173,.187,.046),.013,2)
        b(alloy,(0,0,.046),(.145,.164,.008),.003)
        b(mint,(0,-.095,.023),(.029,.003,.004))
        # Angled elastomer grip, short lanyard, thumb switch and a monocoque optical head.
        with s.at((0,.011,.148),(.226,0,0)):
            b(ink,(0,0,0),(.068,.086,.212),.024,3)
            b("343B3F",(0,.018,-.071),(.074,.086,.052),.011)
            for k in range(8):
                b(graphite,(0,0,-.036+.011*k),(.07,.09,.004),.001)
            b("C97825",(0,-.045,.067),(.032,.019,.039),.008,2)
        s.wire(ink,[(.019,.068,.1),(.068,.087,.116),(.102,.049,.052),
                     (.089,.008,.065),(.047,.056,.095)],.004)
        b(graphite,(0,-.019,.255),(.14,.168,.058),.015,2)
        b(ceramic,(0,-.022,.318),(.154,.191,.124),.023,3)
        b("384148",(0,-.021,.38),(.154,.184,.027),.009,2)
        for i in BOTH:
            for k in range(7):
                b(ink,(i*.077,.053-k*.013,.33),(.002,.006,.057))
            b(alloy,(i*.062,-.024,.429),(.012,.041,.094),.004)
            s.cyl(graphite,(i*.071,-.025,.454),.011,.008,10,SIDE)
        b(ink,(-.021,-.119,.32),(.076,.018,.107),.008,2)
        optics(s,(-.021,-.133,.34),.024)
        b("213C51",(-.021,-.129,.294),(.051,.005,.018))
        b(graphite,(.043,-.118,.319),(.021,.007,.092))
        b(mint,(.043,-.122,.309),(.004,.002,.039))
        lidar(s,(0,-.024,.392),.053)
        b(alloy,(0,-.025,.477),(.131,.041,.009),.004)
    with s.at((-.704,-.144,0),(0,0,.096)):
        b(graphite,(0,.006,.011),(.163,.129,.022),.008)
        b(graphite,(0,.037,.1),(.07,.012,.159),.005)
        with s.at((0,0,.16),(-.18,0,0)):
            b(alloy,(0,0,0),(.14,.02,.279),.009,3)
            b(black,(0,-.008,0),(.136,.015,.275),.006,2)
            s.display("Video",(0,-.016,0),.125,.258,(1765,27,2032,626))
            b(ink,(0,-.017,.12),(.046,.004,.009),.002)
        b(ink,(0,-.041,.032),(.135,.013,.022),.004)


def lamp(s):
    # Clamp-mounted task light, balanced steel parallelogram and a warm linear diffuser.
    b = s.box
    with s.at((-1.133,.391,0)):
        b(graphite,(0,0,-.015),(.086,.103,.109),.007)
        s.cyl(graphite,(0,0,.079),.029,.103,16)
        points = [(0,0,.121),(-.047,-.019,.495),(.165,-.145,.773)]
        for p,q in zip(points,points[1:]):
            for i in BOTH:
                s.rod(graphite,(p[0]+i*.012,*p[1:]),(q[0]+i*.012,*q[1:]),.008,8)
        for x,y,z in points:
            s.cyl(ink,(x,y,z),.027,.049,16,FRONT)
            s.cyl(gold,(x,y-.027,z),.013,.006,12,FRONT)
        with s.at((.225,-.164,.75),(-.28,0,.055)):
            b(graphite,(0,0,0),(.447,.088,.035),.01,2)
            b(light,(0,-.012,-.018),(.412,.057,.005),.002)
            b(alloy,(0,.016,.017),(.403,.009,.004))


def side_monitor(s):
    # Independent portrait inspector on a rear swing arm. Its image uses the same chair.
    b = s.box
    b(graphite,(.736,.36,.08),(.104,.118,.16),.007)
    s.cyl(graphite,(.74,.36,.277),.019,.421,16)
    s.rod(graphite,(.739,.36,.392),(.973,.135,.392),.022)
    s.wire(black,[(.741,.357,.09),(.767,.353,.312),(.839,.184,.308),(.969,.136,.354)],.006)
    with s.at((.947,.088,.501),(0,0,-.397)):
        b(graphite,(0,0,0),(.413,.04,.661),.011,2)
        b(ink,(0,-.019,0),(.4,.009,.648),.004)
        s.display("Inspector",(0,-.024,0),.387,.623,(2052,7,2548,807))
        b(mint,(.155,-.024,-.32),(.017,.002,.003))


def tumbler(s, loc):
    with s.at(loc):
        s.cyl(walnut,(0,0,.004),.097,.008,28)
        s.lathe(deep,(0,0,0),[(.055,.008),(.062,.014),(.064,.16),(.061,.169)],32)
        s.cyl(alloy,(0,0,.171),.063,.01,32)
        s.cyl(ink,(0,0,.181),.064,.017,32,bevel=.004)
        s.box(graphite,(0,-.01,.193),(.026,.068,.009),.004)


def console(s):
    b = s.box
    # Floating shelf hides the power supply and leaves space for two sketchbooks.
    b(edge,(.05,.189,.083),(1.364,.279,.031),.01,2)
    for i in BOTH:
        b(walnut,(.05+i*.555,.203,.037),(.045,.234,.074),.006)
        b(deep,(.05+i*.321,.183,.028),(.311,.196,.047),.009)
        b("ECD6A5",(.05+i*.321,.084,.028),(.296,.006,.025))
    with s.at((.045,.204,.098)):
        b(graphite,(0,0,.014),(.41,.225,.027),.012,2)
        b(graphite,(0,.063,.193),(.136,.075,.37),.016,2)
        b(gold,(0,.063,.051),(.137,.077,.009),.004)
        b(deep,(0,.042,.41),(.819,.086,.302),.038,2)
        b(graphite,(0,0,.462),(1.324,.056,.764),.024,3)
        b(ink,(0,-.027,.462),(1.308,.022,.753),.009,2)
        b(mint,(.6,-.039,.101),(.022,.003,.003))
        s.display("Monitor",(0,-.039,.468),1.283,.722,(1,1,1727,971))
        for i in BOTH:
            for k in range(7):
                b(black,(i*(.18+.021*k),.086,.422),(.009,.004,.099))
        s.wire(ink,[(-.15,.072,.344),(-.142,.106,.14),(-.139,.132,.037),(-.217,.142,.009)],.009)
    b("131F26",(.023,-.219,.003),(.854,.383,.006),.003)
    b("364449",(.023,-.219,.008),(.845,.374,.005),.002)
    with s.at((-.067,-.209,.011)):
        b(graphite,(0,0,.013),(.49,.184,.026),.01)
        b(graphite,(0,0,.027),(.468,.175,.011),.005)
        for j in range(5):
            for i in range(14):
                if not j and 2<i<10:
                    continue
                c = "697578" if i in (0,13) else "374449"
                b(amber if i==0 and j==4 else c, ((i-6.5)*.033,(j-2)*.033,.039),(.029,.029,.018),.002)
        b("697578",(-.016,-.066,.039),(.224,.029,.017),.004)
    b("C6C8C1",(.311,-.214,.046),(.092,.144,.069),.034,4)
    b(sea,(.311,-.187,.079),(.01,.037,.009),.004)
    with s.at((-.702,-.334,0),(0,0,-.11)):
        b("733523",(0,0,.018),(.318,.182,.036),.008)
        b(ivory,(0,0,.02),(.31,.188,.022),.004)
        b("F5E7BF",(0,0,.039),(.299,.182,.005))
        for j in range(8):
            s.cyl(gold,(-.15,.077-.021*j,.03),.015,.005,8,(pi/2,0,0))
        s.rod(deep,(-.077,-.059,.047),(.111,.035,.047),.008)
        s.rod(gold,(.07,.014,.047),(.12,.039,.047),.009)
    tumbler(s,(.931,-.264,0))
    side_monitor(s)
    lamp(s)
    scanner(s)


def wheel(s, sign, axle):
    # Independent hub drive, rubber shoulder, steel retaining ring and six recessed bolts.
    with s.at((sign*.211,axle*.166,.117)):
        s.lathe("161D22",(0,0,0),[(.085,-.049),(.108,-.044),(.111,-.038),(.111,.038),
                  (.108,.044),(.085,.049)],24,SIDE)
        for j in range(20):
            a = j*tau/20
            with s.at(rot=(0,a,0)):
                s.box("252C30",(0,0,.112),(.095,.024,.01),rot=(0,0,.17*(-1)**j))
        for material,x,r,h in [(alloy,.048,.074,.006),(graphite,.051,.063,.009),
                               (ink,.055,.047,.008),(alloy,.061,.027,.014),(graphite,.069,.018,.004)]:
            s.cyl(material,(sign*x,0,0),r,h,20,SIDE)
        for j in range(6):
            s.cyl(alloy,(sign*.058,.051*sin(j*pi/3),.051*cos(j*pi/3)),.005,.008,6,SIDE)


def rover(s):
    b = s.box
    b(graphite,(0,0,.136),(.326,.491,.122),.018,2)
    b(ink,(0,0,.19),(.321,.522,.039),.008)
    b("405057",(0,0,.225),(.319,.47,.048),.008)
    # Exposed decks and vibration isolators carry a separate compute module and lidar.
    for i in BOTH:
        for j in BOTH:
            wheel(s,i,j)
            s.cyl(black,(i*.132,j*.214,.262),.016,.042,12)
            s.cyl(alloy,(i*.132,j*.214,.286),.015,.018,10)
            s.cyl(alloy,(i*.17,j*.166,.115),.042,.094,12,SIDE)
        b("B76321",(i*.16,0,.155),(.016,.11,.082),.004)
        for j in range(5):
            b(black,(i*.169,.016*(j-2),.16),(.004,.008,.056))
        s.wire("Metal:B77832",[(i*.158,-.227,.231),(i*.183,-.227,.28),
              (i*.183,.211,.28),(i*.158,.211,.23)],.008,8)
    b(alloy,(0,0,.275),(.336,.487,.014),.006)
    b(graphite,(0,0,.284),(.324,.475,.005),.002)
    for i in BOTH:
        for k in range(7):
            b(black,(i*.129,.052*(k-3),.287),(.039,.014,.002))
    b("22353C",(0,.022,.322),(.194,.286,.064),.009)
    for j in range(13):
        b(graphite,(.013*j-.078,-.038,.36),(.006,.134,.017),.002)
    b(alloy,(0,.114,.364),(.181,.132,.02),.008)
    lidar(s,(0,.114,.375),.072)
    s.wire("C66321",[(.1,.096,.314),(.135,.042,.338),(.114,-.081,.341),
                       (.08,-.106,.314),(.073,-.158,.32)],.006,10)
    s.wire(black,[(-.095,.038,.315),(-.129,-.014,.323),(-.098,-.121,.311),
                  (-.093,-.146,.32)],.006)
    # A single optical bar across the leading edge, deliberately separate from the bumper.
    for i in BOTH:
        b(alloy,(i*.108,-.189,.304),(.015,.049,.043),.004)
        b("202429",(i*.108,-.189,.327),(.027,.05,.027),.003)
        s.cyl(black,(i*.103,.191,.316),.012,.057,10)
        s.rod(ink,(i*.103,.191,.333),(i*.118,.217,.457),.007,10)
    b(alloy,(0,-.189,.342),(.268,.066,.064),.009,2)
    b("0F1922",(0,-.225,.342),(.253,.018,.057),.006)
    optics(s,(-.074,-.235,.342),.022)
    b("274858",(.028,-.235,.342),(.096,.004,.026),.001)
    for i in range(5):
        b(mint if i==0 else ink,(.014+i*.018,-.238,.342),(.009,.002,.016))
    b(graphite,(0,-.253,.156),(.369,.056,.07),.013,2)
    b(black,(0,-.284,.154),(.297,.014,.042),.004)
    for i in BOTH:
        b("CA7826",(i*.163,-.278,.153),(.021,.012,.047),.005)
        s.cyl(alloy,(i*.116,-.293,.154),.006,.005,8,FRONT)
    b(mint,(0,-.292,.152),(.054,.003,.005))
    for k in range(9):
        b(ink,((k-4)*.023,-.236,.225),(.011,.005,.027))


def docking_bay(s):
    # Recessed pads, short guide strips and a flush etched label on a low service cart.
    b = s.box
    b(walnut,(0,0,.019),(1.092,.805,.038),.016,2)
    b(ink,(0,0,.041),(1.057,.769,.024),.011,2)
    for i in BOTH:
        x = .486*i
        b(graphite,(x,.04,.071),(.056,.631,.041),.008)
        b(gold,(x,.04,.092),(.013,.606,.003))
        b(mint,(x,-.222,.093),(.015,.056,.004))
        for k in range(8):
            b("375154",(.345*i,.086*(k-3.5),.054),(.146,.004,.002))
        b(gold,(x,-.328,.054),(.032,.008,.002))
    b(deep,(0,.371,.083),(.865,.026,.114),.009)
    b(graphite,(0,-.428,-.03),(.312,.011,.047),.004)
    s.display("Dock",(0,-.435,-.03),.297,.039,(1754,701,2041,739))
    with s.at((0,-.019,.054),(0,0,-.48)):
        rover(s)


def build(folder):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    material.cache_clear()
    root = empty("CabinCapture", subjectId="TerraceChairA", simulated=True)
    for key, x, z, angle, height, approach, prompt in (
        ("scan", -2.32,2.64,.08,.814,(-1.04,.94),2.53),
        ("robot",.28,2.64,-.34,.608,(.04,.78),2.444)
    ):
        group = empty(key.title(),root,(x,-z,FLOOR),bayHit=key)
        group.rotation_euler.z = pi-angle
        empty(key.title()+"Approach",root,(approach[0],-approach[1],FLOOR))
        empty(key.title()+"Prompt",root,(x,-z,prompt))
        s = Shapes()
        scan = key == "scan"
        offset = -.354 if scan else .113
        with s.at((offset,0,0)):
            if scan:
                writing_table(s,height)
            else:
                trolley(s,height)
        with s.at((offset,0,height)):
            if scan:
                console(s)
                empty("HandheldSource",group,(offset-.922,-.064,height+.326),source="handheld")
                empty("VideoSource",group,(offset-.704,-.144,height+.16),source="video")
                empty("CaptureSubject",group,(offset+.045,.165,height+.566),subjectId="TerraceChairA",
                      sources="video,handheld",stages="capture,poses,3dgs,orbit",simulated=True)
            else:
                docking_bay(s)
                empty("RobotDockOrigin",group,(offset,-.019,height+.054),concept=True).rotation_euler.z = -.48
        s.finish(group,folder)
    bpy.ops.export_scene.gltf(filepath=str(MODEL),export_format='GLB',export_extras=True,
                              export_yup=True,export_cameras=False,export_lights=False,
                              export_vertex_color="ACTIVE",export_animations=False)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--render",action="store_true")
    parser.add_argument("--review-only",action="store_true")
    parser.add_argument("--python",default="python")
    args = parser.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
    if not args.review_only:
        with tempfile.TemporaryDirectory(dir=HERE,prefix="cabin_capture_") as temp:
            folder = Path(temp)
            chair_views(folder, motion=args.render)
            bpy.ops.wm.read_factory_settings(use_empty=True)
            art = [args.python,str(HERE/"cabin_capture_art.py"),temp]
            if args.render:
                art.append("--motion")
            subprocess.run(art,check=True)
            build(folder)
    if args.render or args.review_only:
        preview(MODEL)


if __name__ == "__main__":
    main()
