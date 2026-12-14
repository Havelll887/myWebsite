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
        s.lathe(graphite,(0,0,0),[(r,0),(r,r*.18),(r*.87,r*.23),(r*.87,r*.31)])
        s.cyl(black,(0,0,r*.62),r*.94,r*.68,24)
        s.cyl(gold,(0,0,r*.3),r*.96,r*.055,24)
        s.cyl(ivory,(0,0,r*.997),r*.953,r*.117,24,bevel=.035*r)
        s.cyl(sea,(0,0,r*1.055),r*.78,r*.048,24)
        s.box(mint,(0,-.945*r,.658*r),(.52*r,.033*r,.083*r))
        for i in BOTH:
            s.box("2C5265",(r*.475*i,-.804*r,r*.603),(r*.188,r*.048,r*.49),rot=(0,0,.532*i))


def plant(s, p):
    with s.at(p):
        s.lathe("1C5656",(0,0,0),[(.081,0),(.109,.018),(.132,.127),(.118,.182),
                  (.123,.185),(.123,.201),(.109,.203)],28)
        s.cyl("512D20",(0,0,.20),.111,.008)
        s.cyl(gold,(0,0,.018),.104,.014,24)
        for k in range(20):
            with s.at((0,0,.20),(0,0,k*2.4)):
                length, z = .131+.074*sin(k*4), .092+.143*cos(k*5)
                stem = [(0,0,0),(.049,0,.114),(.109,0,.154+z*.48),(length,0,z)]
                s.wire("597038",stem,.003,5)
                for u,v,(x,y,h) in [(1,1,stem[2]),(-1,-1,stem[3])]:
                    with s.at((x,y,h),(.36*u,.36+sin(k+u)*.63,v*.61)):
                        w = .046
                        pts = [(0,0,0),(.042,-w,.012),(.091,-.031,0),(.137,0,-.041),
                               (.091,.031,0),(.042,w,.012),(.061,0,.025)]
                        faces = [(i,(i+1)%6,6) for i in range(6)]
                        s.add(("497831","779236","326039","92A534")[k%4],pts,faces+[f[::-1] for f in faces])


def scanner(s):
    b = s.box
    with s.at((-.927,-.069,0),(0,0,.13)):
        b(graphite,(0,0,.027),(.193,.19,.054),.022,2)
        b(gold,(0,0,.054),(.16,.16,.011),.005)
        b(mint,(0,-.095,.026),(.045,.004,.009))
        s.lathe(ink,(0,0,0),[(.067,.055),(.071,.071),(.046,.102),(.037,.207),(.052,.268),(.083,.292)])
        for k in range(5):
            s.cyl(graphite,(0,0,.099+.015*k),.047-.001*k,.006)
        s.cyl(gold,(0,0,.081),.059,.013)
        b(amber,(0,-.039,.214),(.042,.023,.043),.009,2)
        b(sea,(0,0,.31),(.22,.163,.079),.026,2)
        b(ivory,(0,-.008,.355),(.251,.16,.119),.044,3)
        b(ink,(0,-.089,.354),(.196,.024,.082),.011,2)
        for i in BOTH:
            optics(s,(i*.057,-.102,.356),.032)
        b(mint,(0,-.091,.303),(.036,.006,.006))
        lidar(s,(0,0,.414),.073)
    with s.at((-.704,-.144,0),(0,0,.096)):
        b(walnut,(0,.006,.018),(.158,.128,.036),.01)
        b(gold,(0,.037,.1),(.087,.019,.159),.007)
        with s.at((0,0,.16),(-.18,0,0)):
            b(gold,(0,0,0),(.14,.02,.279),.009,3)
            b(black,(0,-.008,0),(.136,.015,.275),.006,2)
            s.display("Video",(0,-.016,0),.125,.258,(1765,27,2032,626))
            b(ink,(0,-.017,.12),(.046,.004,.009),.002)
        b(gold,(0,-.041,.037),(.134,.013,.033),.004)


def lamp(s):
    with s.at((-1.107,.267,0)):
        s.lathe(deep,(0,0,0),[(.095,0),(.101,.008),(.094,.029),(.054,.043),(.045,.057)])
        s.cyl(gold,(0,0,.013),.101,.005,28)
        s.cyl(gold,(0,0,.36),.011,.648)
        s.cyl(sea,(0,0,.128),.021,.14)
        s.wire(gold,[(0,.104*(cos(i*pi/18)-1),.68+.104*sin(i*pi/18)) for i in range(19)],.012,12)
        with s.at((0,-.208,.68),(.05,-.13,0)):
            s.cyl(gold,(0,0,-.004),.044,.049,24,bevel=.007)
            s.lathe("0B5B4F",(0,0,0),[(.172,-.152),(.167,-.113),(.152,-.083),(.118,-.047),
                                       (.086,-.027),(.059,-.02),(.034,-.018)],32)
            s.cyl(gold,(0,0,-.149),.175,.013,32)
            s.cyl(light,(0,0,-.157),.165,.007,32)
            s.lathe(light,(0,0,0),[(.017,-.202),(.039,-.187),(.048,-.16)])
            s.cyl(gold,(.107,0,-.221),.002,.13,8)
            s.cyl(gold,(.107,0,-.286),.009,.023,10)


def coffee(s, loc):
    with s.at(loc):
        s.cyl(walnut,(0,0,.006),.119,.012,28)
        s.lathe(ivory,(0,0,0),[(.08,.013),(.11,.02),(.114,.028),(.076,.025)],32)
        s.lathe("F9E2AF",(0,0,0),[(.037,.026),(.052,.046),(.064,.094),
                  (.067,.137),(.061,.137),(.059,.12)],32)
        s.cyl("492418",(0,0,.124),.061,.003,32)
        ring(s,gold,(0,0,.136),.065,.002,24)
        s.wire("FFF2D2",[(.055+.047*sin(i*pi/12),0,.087+.032*cos(i*pi/12))
                          for i in range(13)],.008,9)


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
    b("503227",(.023,-.219,.003),(.854,.383,.006),.003)
    b("9F5835",(.023,-.219,.008),(.845,.374,.005),.002)
    with s.at((-.067,-.209,.011)):
        b(edge,(0,0,.013),(.49,.184,.026),.01)
        b(graphite,(0,0,.027),(.468,.175,.011),.005)
        for j in range(5):
            for i in range(14):
                if not j and 2<i<10:
                    continue
                c = sea if i in (0,13) else ivory
                b(amber if i==0 and j==4 else c, ((i-6.5)*.033,(j-2)*.033,.039),(.029,.029,.018),.002)
        b(ivory,(-.016,-.066,.039),(.224,.029,.017),.004)
    b(ivory,(.311,-.214,.046),(.092,.144,.069),.034,4)
    b(sea,(.311,-.187,.079),(.01,.037,.009),.004)
    with s.at((-.702,-.334,0),(0,0,-.11)):
        b("733523",(0,0,.018),(.318,.182,.036),.008)
        b(ivory,(0,0,.02),(.31,.188,.022),.004)
        b("F5E7BF",(0,0,.039),(.299,.182,.005))
        for j in range(8):
            s.cyl(gold,(-.15,.077-.021*j,.03),.015,.005,8,(pi/2,0,0))
        s.rod(deep,(-.077,-.059,.047),(.111,.035,.047),.008)
        s.rod(gold,(.07,.014,.047),(.12,.039,.047),.009)
    for k,(col,a) in enumerate([("904229",-.11),("2F5F5C",.03),("CCA059",-.08)]):
        with s.at((.926,.207,.064*k),(0,0,a)):
            b(col,(0,0,.032),(.379,.268,.063),.006)
            b("EFCE94",(0,-.005,.032),(.359,.273,.043),.003)
    coffee(s,(.809,-.143,0))
    plant(s,(.91,.206,.19))
    lamp(s)
    scanner(s)


def track(s, i):
    # The five road wheels and exposed returns echo the old studio.py rover.
    with s.at((.263*i,0,0)):
        s.box(ink,(0,0,.137),(.138,.745,.253),.068,3)
        for k in range(5):
            y = (k-2)*.132
            z = .122+.024*(abs(k-2)==2)
            for col, x, r, depth in [(graphite,.064,.069,.037), (gold,.084,.054,.01),
                                      (deep,.092,.042,.014), (ivory,.103,.014,.01)]:
                s.cyl(col,(i*x,y,z),r,depth,16,SIDE)
        for j in range(10):
            for z in (.012,.26):
                s.box(graphite,(0,(j-4.5)*.057,z),(.153,.041,.024))
        for j in BOTH:
            for k in range(-2,3):
                a = k*pi/6
                s.box(graphite,(0,j*(.25+.122*cos(a)),.136+.122*sin(a)),(.153,.023,.044),
                      rot=(j*a,0,0))


def rover(s):
    b = s.box
    for i in BOTH:
        track(s,i)
    b(graphite,(0,0,.183),(.449,.674,.184),.044,2)
    b("C27028",(0,.005,.294),(.499,.685,.153),.041,3)
    b("2B5757",(0,.016,.355),(.476,.636,.081),.031,3)
    b(deep,(0,-.344,.22),(.426,.083,.116),.025,2)
    b(mint,(0,-.387,.23),(.117,.009,.006),.004)
    for i in BOTH:
        b(graphite,(.253*i,0,.293),(.164,.672,.039),.012)
        b(light,(.253*i,-.34,.295),(.106,.013,.022),.005)
        b(graphite,(i*.236,.127,.35),(.036,.312,.071),.012)
        for j in range(5):
            b(black,(i*.256,.015+.052*j,.354),(.006,.025,.046))
        for j in BOTH:
            s.cyl(gold,(i*.174,j*.234,.4),.016,.013,10)
    # Rotating stereo head on the forward pivot. No arm or implied field mission.
    s.cyl(graphite,(0,-.156,.419),.094,.056,24,bevel=.009)
    s.cyl(gold,(0,-.156,.45),.08,.017,24)
    with s.at((0,-.161,.55),(0,0,.24)):
        b(sea,(0,.018,-.054),(.156,.117,.108),.027,2)
        b("D4AB68",(0,0,0),(.392,.188,.178),.037,3)
        b(ink,(0,-.087,0),(.352,.054,.143),.024,3)
        for i in BOTH:
            optics(s,(i*.118,-.119,.002),.047)
            s.cyl(gold,(i*.195,0,.004),.046,.023,20,SIDE)
            s.cyl(deep,(i*.211,0,.004),.029,.013,16,SIDE)
        b(mint,(0,-.118,0),(.034,.005,.009),.002)
        b(sea,(0,.006,.09),(.208,.116,.012),.005)
    s.cyl(deep,(0,.152,.495),.083,.21,20)
    s.cyl(sea,(0,.152,.535),.1,.099,20,bevel=.01)
    lidar(s,(0,.152,.591),.114)
    s.cyl(graphite,(-.156,.236,.43),.029,.067,12)
    s.rod(ink,(-.156,.236,.447),(-.187,.301,.728),.009)
    s.cyl(amber,(-.187,.301,.718),.014,.039,10)
    s.wire("C4552A",[(.069,.127,.533),(.114,.119,.502),(.119,.08,.411),(.114,.011,.393)],.01)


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
    b(deep,(0,.37,.083),(.865,.053,.114),.009)
    b(gold,(0,-.428,-.03),(.312,.011,.047),.004)
    s.display("Dock",(0,-.435,-.03),.297,.039,(1754,701,2041,739))
    with s.at((0,-.018,.054),(0,0,.356),scale=.71):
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
                empty("HandheldSource",group,(offset-.927,-.069,height+.355),source="handheld")
                empty("VideoSource",group,(offset-.704,-.144,height+.16),source="video")
                empty("CaptureSubject",group,(offset+.045,.165,height+.566),subjectId="TerraceChairA",
                      sources="video,handheld",stages="capture,poses,3dgs,orbit",simulated=True)
            else:
                docking_bay(s)
                empty("RobotDockOrigin",group,(offset,-.018,height+.054),concept=True).rotation_euler.z = .356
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
            chair_views(folder)
            subprocess.run([args.python,str(HERE/"cabin_capture_art.py"),temp],check=True)
            build(folder)
    if args.render or args.review_only:
        preview(MODEL)


if __name__ == "__main__":
    main()
