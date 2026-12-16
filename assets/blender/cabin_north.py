"""Garden elevation. The clear strip between the two beds is the outward-opening door."""
rng = Random(8051)
rand = rng.uniform


def hydrangeas(x,y,h):
    root = V((x,y,ground_z(x)-.025))
    for k in range(8):
        d = radial(2.4*k)*rand(.2,.595)*h
        p = root+d+up*rand(.67,.95)*h
        foot = root+d*.47
        twig([root,foot+up*.13,p],.016,.008)
        flora["flower_head"](border,foot,p-foot,rand(.174,.276)*h,rng.randrange(3))
        shoot(border,foot+up*.14,up,k*2.4,h,ivy)


def perennial(p,h,kind):
    for k in range(6):
        d = radial(k*2.395)
        stem = d*rand(.063,.342)+up*h*rand(.58,1.08)
        q = p+stem
        twig([p,q],.009,.005)
        shoot(border,p+stem*.32,up+d*.25,k*2.395,.49,sage)
        if kind=="Salvia":
            tip = q+stem*.47
            twig([q,tip],.005,.002)
            for j in range(7):
                n = radial(j*2.4)+up*.83
                blossom(border,q.lerp(tip,j/7),n,.083-j*.0057,kind)
        else:
            blossom(border,q,up+north+d*.73,rand(.06,.094),kind)


hydros = [(-7.84,11.40,1.03),(-6.73,11.69,.82),(-4.98,11.08,.99),(-3.64,11.34,.82),(-.69,11.14,.63),
          (1.18,11.25,1.17),(2.07,11.47,1.24),(2.96,11.98,.83),(5.37,11.06,.97),(6.34,11.56,.854),(8.97,11.32,1.29),(9.87,11.43,1.129),(10.58,11.87,.844),
          (15.24,11.28,.63),(17.93,11.13,.95),(18.65,11.6,.95)]

for x,y,h in hydros:
    hydrangeas(x,y,h)
for x0,x1 in ((-8.83,10.62),(14.86,19.18)):
    for j in range(round(3.4*(x1-x0))):
        x = x0+j*.29
        h = .8+.29*sin(x*1.54)+.12*sin(x*2.75)
        width = 1.68+.418*sin(x*1.61-1)+.309*cos(x*.652)
        for i in range(3):
            xx = x+rand(-.156,.156)
            y = 10.798+width*((i+rand(.1,.64))/2.79)
            p = V((xx,y,ground_z(xx)-.039))
            if i==0 or (j%5==2 and i==1):
                flora["grass_blades"](border,p,rand(.62,1.02)*(1+.18*cos(xx*2.13)),rand(.23,.46),sin(xx*2.31)>.1)
            else:
                flora["grass_blades"](border,p,.536 if i==1 else .36,.35,False)
                if i==1:
                    perennial(p,.56*h+.15,"Salvia" if cos(x*1.41)<.67 else "Daisy")
                elif sin(xx*1.41)>0:
                    perennial(p,.374,"Daisy" if j%3 else "Cream")
fol.flush(border,"后庭 · 绣球与野花","Border")


def roof_height(x,wing=False):
    return (4.54-.14*(x-DIVIDE)) if wing else main_z(x)


def wall_vine(x0,x1,pal,kind,wing=False,side=False):
    h = roof_height(x1,wing)
    e = roof_layout(1,not wing)[5]+.135
    if side:
        span(border,'外墙牵引索',bronze,(x0,10.704,.12),(x1,10.704,h-.195),.025)
    else:
        # Two offset timber fans at the rear wall. They finish just under the eaves.
        for sign in (-1,0,1):
            span(border,'扇形木花架',oak,(x0+.226*sign,10.627,.084),(x1+sign*1.073,10.627,h-.97),.069,.047)
        for j in range(8):
            t = (1+j)/9
            c = (1-t)*x0+t*x1
            d = .404+.89*t
            span(border,'花架横撑',bronze,(c-d,10.648,(h-.97)*t+.11),(c+d,10.648,(h-.97)*t+.11),.028)
    g = []
    for j in range(17):
        t = j/16
        x = x0+(x1-x0)*t+sin(t*13.39+x0)*(.126 if side else .201)
        g.append(V((x,10.787+.074*cos(t*16+x0),ground_z(x0)+(h-.412-ground_z(x0))*t)))
    g.extend([V((x1,e+.125,h-.236)),V((x1,e+.156,h+.078)),V((x1,e+.09,h+.348)),V((x1,10.743,h+.441))])
    a = path(g,3)
    garland(a,1.25 if not side else 1.04,pal,kind,north,1.24)
    for i in range(5 if side else 11):
        t = .106+.72*i/(5 if side else 11)
        p = along(a,t)
        sg = 1 if i%2==0 else -1
        if x1>18:
            sg = -1 if i%2 else .41
        if x1<0:
            sg = 1 if i%2 else -.5
        u = rand(.34,.71) if side else rand(.69,1.85)
        v = min(rand(.45,1.87),h-p.z-.2)
        q = p+V((sg*u,.094,v))
        if not side:
            q.x = min(10.97,max(.98,q.x))
        if side:
            q.z = min(q.z,roof_height(q.x,wing)-.31)
        vine = path([p,p.lerp(q,.35)+V((sg*u*.126,.08,-.193)),p.lerp(q,.79)+up*.108,q],4)
        garland(vine,rand(.83,1.174),pal,kind)
        if i%2 and not side:
            root = along(vine,.52)
            q = root+V((sg*rand(.28,.84),.113,-rand(.36,.909)))
            q.x = min(10.92,max(.96,q.x))
            garland(path([root,(root+q)*.5+up*.138,q]),.78,sage,"Jasmine")
    return a[-1]


def roof_vine(p,xy,sz,pal,mode,wing=False,branches=5):
    pts = [p]
    for i,(x,y) in enumerate(xy):
        pts.append(V((x,y,roof_height(x,wing)+.258+.185*(1-i/len(xy))*sz+rand(.0,.108))))
    line = path(pts,6)
    for v in line[1:]:
        v.z = max(v.z,roof_height(v.x,wing)+.252)
    garland(line,sz,pal,mode,up)
    for j in range(branches):
        t = (j+rand(.19,.823))/branches*.947
        s = along(line,t)
        f = (along(line,t+.028)-along(line,t-.028)).normalized()
        lateral = up.cross(f).normalized()*((-1)**j)
        bend = rand(.39,1.58)*sz*(1-.5*t)
        q = s+lateral*bend+f*rand(.139,.906)

        def adjust(v):
            if wing:
                if v.y<8.9:
                    v.x = max(v.x,17.028)
                v.x = min(v.x,19.22)
            elif v.y<8.95:
                if p.x<0:
                    v.x = min(v.x,-3.103)
                else:
                    v.x = max(v.x,2.515)
            v.y = min(11.02,v.y)
            v.x = max(-8.87,min(19.22 if wing else 11.84,v.x))
            v.z = roof_height(v.x,wing)+rand(.293,.48)
            return v
        q = adjust(q)
        seg = path([s,adjust(s.lerp(q,.42)+f*rand(-.32,.3)),q,adjust(q+f*rand(.265,.66)+lateral*.05)],5)
        garland(seg,sz*rand(.566,.941),rng.choice([pal,pal,sage]),mode if j%3 else "Jasmine",up)
    return line


def cap(line,ct,amp,kind,wing=False):
    for j in range(ct):
        t = (j+rand(.06,.923))/ct
        p = along(line,t)
        x = p.x+rand(-.203,.26)
        z = roof_height(x,wing)
        f = V((x,11.32,z+.09))
        q = f+V((rand(-.334,.277),.16,-rand(.24,amp)))
        seg = path([p,V((x,11.036,z+.431)),f,q],4)
        garland(seg,rand(.62,.97),rng.choice([ivy,greens,sage]),kind,north)
        if (j%3!=1) and kind=="Clematis":
            plume(q,rand(.323,.736),.06)
            if j%3==0:
                plume(along(seg,.82),rand(.214,.449),-.09)


def patch(line,count,spread,kind):
    # Larger clusters at the eaves break up the silhouette between trailing shoots.
    for i in range(count):
        p = along(line,rand(.031,.8))
        c = p+radial(i*2.392)*rand(.028,spread)+up*rand(.115,.26)
        c.z = max(c.z,roof_height(c.x,c.x>12)+.32)
        twig([p,c],.017,.008)
        shoot(canopy,c,up,i*2.4,1.16,ivy,kind)
        for j in range(4):
            d = radial(j*2.4)
            v = d*rand(.199,.355)+up*rand(.09,.274)
            twig([c,c+v],.009,.004)
            blossom(canopy,c+v,up+d*.88,rand(.106,.177),kind)


# West canopy of wisteria and clematis flows back along the existing veranda; gentler shoots die out below the top skylight.
wp = wall_vine(-8.176,-8.172,ivy,"Clematis",side=True)
west_eave = roof_vine(wp,[(-7.68,10.397),(-6.45,10.417),(-5.39,10.12),(-4.2,10.527),(-3.511,10.3),(-2.07,10.53),(-1.44,10.117)],1.51,ivy,"Clematis",branches=12)
cap(west_eave,16,1.29,"Clematis")
patch(west_eave,19,.444,"Clematis")
coast = roof_vine(wp,[(-8.387,9.67),(-7.937,8.391),(-8.35,7.33),(-7.975,5.854),(-8.584,4.609),(-8.182,3.37),(-7.697,3.044)],1.18,greens,"Jasmine",branches=12)
west_spray = roof_vine(along(west_eave,.225),[(-6.7,9.448),(-5.615,8.66),(-5.067,7.155),(-4.264,6.709),(-4.08,5.582),(-3.563,5.19)],1.34,sage,"Clematis",branches=10)
roof_vine(along(coast,.18),[(-7.117,8.296),(-6.983,7.165),(-6.24,6.466),(-6.213,5.4),(-5.826,4.889),(-6.084,4.455)],1.08,ivy,"Jasmine",branches=4)
patch(west_spray,9,.364,"Clematis")
patch(coast,9,.323,"Jasmine")
roof_vine(along(west_eave,.661),[(-3.73,9.02),(-3.63,8.23),(-4.069,7.856)],.798,greens,"Jasmine",branches=2)
# Tall wood-backed climber sweeps over the ridge to the southward slope.
cp = wall_vine(2.298,1.914,greens,"Jasmine")
clematis = roof_vine(cp,[(1.24,10.56),(.51,10.023),(-.774,10.32),(-1.727,10.207),(-2.249,9.84)],1.22,greens,"Jasmine",branches=7)
cap(clematis,9,1.02,"Jasmine")
patch(clematis,7,.25,"Jasmine")
roof_vine(cp,[(2.471,10.14),(2.888,9.386),(2.651,8.02),(3.33,7.19),(3.054,6.276)],.822,sage,"Jasmine",branches=5)
fol.flush(canopy,"后檐 · 紫藤和铁线莲","WestVines")

# Climbing apricot roses and white flowers over the continuous blank wall. Keep ridge breathing space.
rp = wall_vine(9.56,9.98,ivy,"Rose")
rose_eave = roof_vine(rp,[(9.51,10.37),(8.309,10.687),(7.453,10.152),(6.591,10.539),(5.986,10.47),(5.346,10.617)],1.454,greens,"Rose",branches=10)
cap(rose_eave,12,1.49,"Rose")
patch(rose_eave,16,.465,"Rose")
rose_tip = roof_vine(rp,[(10.618,10.474),(11.149,10.07),(11.335,9.47),(11.026,8.26),(11.493,7.596),(11.676,6.108),(11.15,5.10)],1.17,ivy,"Jasmine",branches=10)
rose_spray = roof_vine(along(rose_eave,.344),[(8.457,9.791),(7.806,8.748),(8.259,7.636),(7.626,6.97),(7.795,6.109),(7.258,5.32)],1.14,sage,"Rose",branches=9)
long_rose = roof_vine(along(rose_tip,.238),[(10.09,9.201),(9.351,7.77),(9.438,6.325),(9.966,5.12),(9.273,4.274),(9.436,3.19),(8.901,2.532)],1.19,greens,"Jasmine",branches=11)
roof_vine(along(rose_spray,.233),[(7.092,9.008),(6.539,8.31),(5.625,8.264),(5.004,7.898)],.967,ivy,"Rose",branches=3)
patch(rose_tip,9,.344,"Jasmine")
patch(rose_spray,9,.348,"Rose")
patch(long_rose,10,.393,"Jasmine")
fol.flush(canopy,"后檐 · 杏色蔷薇","RoseVines")

# Study corner: a low return of jasmine wrapping onto the glazing frame, east of the entrance.
ep = wall_vine(18.743,18.819,sage,"Jasmine",True,True)
study_eave = roof_vine(ep,[(18.105,10.515),(17.037,10.24),(16.118,10.471),(15.122,10.196),(14.498,10.07)],1.144,greens,"Jasmine",True,7)
cap(study_eave,9,.585,"Jasmine",True)
patch(study_eave,9,.28,"Jasmine")
study_side = roof_vine(ep,[(18.733,9.715),(18.12,8.46),(18.189,7.106),(17.68,6.25),(18.523,5.626),(18.368,4.167)],1.13,sage,"Clematis",True,8)
patch(study_side,6,.253,"Jasmine")
fol.flush(canopy,"书房 · 白花藤","StudyVines")
