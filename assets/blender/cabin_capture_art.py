"""Generate the GLB atlas and optional workflow review from our own miniature.
Run by cabin_capture.py using the host Python with NumPy, Pillow and CJK fonts.
"""
from functools import lru_cache
from math import cos, pi, sin
from pathlib import Path
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

folder = Path(sys.argv[1])
rng = np.random.default_rng(2408)
navy, panel, mint, pale, gold = '#12171E', '#1B232C', '#7CE6D8', '#F3F5F6', '#EAAA59'
atlas = Image.new('RGB', (2560,1024), navy)
d = ImageDraw.Draw(atlas)
motion = "--motion" in sys.argv
views = [Image.open(folder/f'angle{k}.png').convert('RGBA') for k in range(16 if motion else 4)]


@lru_cache(None)
def font(size):
    return ImageFont.truetype("msyhbd.ttc",size)


def text(x,y,caption,size,ink=pale,anchor="lm"):
    d.text((x,y),caption,font=font(size),fill=ink,anchor=anchor)


def line(points,color=mint,w=5):
    d.line(points,fill=color,width=w,joint="curve")


def dot(x,y,r,color):
    d.ellipse((x-r,y-r,x+r,y+r),fill=color)


def chair(index, x, y, w):
    pic = views[index].resize((w,w),Image.Resampling.LANCZOS)
    atlas.paste(pic,(x,y),pic)


def tile(rect, index):
    x,y,r,b = rect
    w,h = r-x,b-y
    for i in range(h):
        t = i/h
        tint = (58+int(79*t),115+int(62*t),149+int(32*t)) if t<.59 else (152,93,55)
        line([(x,y+i),(r,y+i)],tint,1)
    for i in range(4):
        yy = y+(.595+i*.11)*h
        line([(x,yy),(r,yy)],'#C18554',2)
    for u in (x+w*.13,r-w*.13):
        line([(u,y),(u,y+.59*h)],'#C89157',6)
    line([(x,y+.32*h),(r,y+.32*h)],'#DAB27E',5)
    # Clip portrait footage to the phone's own viewport.
    side = int(h*1.02)
    pic = views[index].resize((side,side),Image.Resampling.LANCZOS)
    offset = (side-w)//2
    pic = pic.crop((offset,0,offset+w,h))
    atlas.paste(pic,(x,y),pic)


bounds = (24,356,780,1215,1704)
titles = ("采集影像","求解位姿","优化高斯","自由查看")
results = ("多视角图像","相机位置与稀疏点云","3D 高斯场","新视角渲染")
muted = '#B6C9D5'
orange = '#FFB562'


def arrow(x, y, col=mint, length=51):
    line([(x-length/2,y),(x+length/2-7,y)],col,6)
    d.polygon([(x+length/2-20,y-14),(x+length/2+3,y),(x+length/2-20,y+14)],col)


def header():
    # A continuous ribbon, with each step aligned to the corresponding workspace.
    for j in range(3):
        x,y=63+19*j,55+9*(j%2)
        d.ellipse((x-17,y-7,x+17,y+7),fill=(mint,orange,pale)[j])
    text(144,56,"3DGS",55)
    text(324,58,"/  露台摇椅",37,muted)
    text(1681,57,"流程模拟",32,muted,"rm")
    for j,title in enumerate(titles):
        x,r = bounds[j],bounds[j+1]
        col = orange if j==2 else mint
        tint = ("#193238","#1A3F45","#4B3323","#1A4645")[j]
        left = [(x,115),(x+23,174),(x,233)] if j else [(x,115),(x,233)]
        right = [(r-8,233),(r+15,174),(r-8,115)] if j<3 else [(r,233),(r,115)]
        d.polygon(left+right,fill=tint)
        center = (x+r)//2+(10 if j else 0)
        text(center-112,171,f"0{j+1}",43,col,"mm")
        text(center+36,171,title,48,pale,"mm")
        text((x+r)//2,755,results[j],35,col if j==2 else pale,"mm")
    for x in bounds[1:-1]:
        line([(x,266),(x,417)],'#31414C',2)
        line([(x,552),(x,784)],'#31414C',2)
    arrow(bounds[1],487)


def inputs():
    for y,idx,caption in [(266,1,"现场视频"),(493,3,"手持扫描")]:
        tile((50,y,326,y+159),idx)
        d.rectangle((50,y+159,326,y+208),fill="#223341")
        if idx==1:
            d.polygon([(84,y+170),(84,y+197),(106,y+184)],mint)
        else:
            for k in range(4):
                line([(81+8*k,y+184-(k%3+1)*5),(81+8*k,y+184+(k%3+1)*5)],mint,4)
        text(132,y+182,caption,32)


def pose():
    # Cyan wireframe cameras and fine points deliberately differ from the broad splats.
    pic = np.asarray(views[0].resize((322,322),Image.Resampling.LANCZOS))
    yy,xx = np.nonzero(pic[:,:,3]>175)
    samples = np.random.default_rng(74)
    for k in samples.choice(len(xx),1850,replace=False):
        x,y=int(xx[k]),int(yy[k])
        color = tuple(int(i) for i in pic[y,x,:3])
        dot(407+x,324+y,samples.uniform(.85,2.15),color)
    for j in range(9):
        a=pi*(j-4)/6.25
        u,v=sin(a),-cos(a)
        x,y=568+153*u,489+190*v
        point=(x+17*u,y+17*v)
        if j:
            line([last,point],"#417E7D",3)
        last=point
        col = orange if j==6 else mint
        # The selected camera looks at the cushion.
        if j==6:
            for k in range(1,7):
                t=k/8
                dot(x*(1-t)+564*t,y*(1-t)+449*t,2.8,orange)
        corners=[(x-17*u-21*v,y-17*v+21*u),(x-33*u-12*v,y-33*v+12*u),
                 (x-33*u+21*v,y-33*v-21*u),(x-17*u+12*v,y-17*v-12*u)]
        line(corners+[corners[0]],col,3)
        for c in corners:
            line([point,c],col,3)
        dot(*point,5,col)


@lru_cache(None)
def gaussian_marks(count):
    """Illustrate anisotropic, alpha-blended footprints. No fitting or 3D reconstruction."""
    size = 410
    pic = np.asarray(views[0].resize((size,size),Image.Resampling.LANCZOS))
    points = np.argwhere(pic[:,:,3]>155)
    samples = np.random.default_rng(12)
    layer = np.empty((size,size,3),dtype=np.float32)
    layer[:] = bytes_to_rgb(navy)
    for y,x in points[samples.choice(len(points),count,replace=False)]:
        # Long axes vary in direction and size. We show the projected Gaussian,
        # without implying that its footprint is a sphere or a solid disc.
        angle = .34 + .006*(x-205) + samples.normal(0,.48)
        major = samples.uniform(3.7,9.1) * (860/count)**.37
        minor = major*samples.uniform(.23,.49)
        radius = int(major*2.8)
        a,b=max(0,x-radius),min(size,x+radius)
        c,e=max(0,y-radius),min(size,y+radius)
        yy,xx=np.ogrid[c-y:e-y,a-x:b-x]
        u = (xx*cos(angle)+yy*sin(angle))/major
        v = (-xx*sin(angle)+yy*cos(angle))/minor
        weight = (.88*np.exp(-.5*(u*u+v*v)))[:,:,None]
        dst = layer[c:e,a:b]
        dst += weight*(pic[y,x,:3].astype(np.float32)-dst)
    return Image.fromarray(layer.clip(0,255).astype(np.uint8))


def bytes_to_rgb(code):
    return tuple(bytes.fromhex(code[1:]))


def gaussians(count=2600):
    atlas.paste(gaussian_marks(count),(791,271))
    # The tile overlaps the join. Keep the arrow above every animation frame.
    arrow(bounds[2],487,orange)
    # Magnify a group of projected ellipses to explain their size and orientation.
    d.ellipse((914,483,960,530),outline=orange,width=3)
    line([(953,524),(1070,601)],orange,3)
    dot(1100,611,77,orange)
    dot(1100,611,73,"#191F27")
    yy,xx=np.mgrid[-69:70,-69:70]
    close=np.asarray(atlas.crop((1031,542,1170,681)),dtype=float)
    for x,y,a,r,w,col in [(-25,-24,-.46,21,7,"#FFE8B0"),(8,-7,-.67,36,10,"#FB9918"),
                          (-18,27,-.43,27,9,"#DB6233"),(29,21,-1.2,19,6,"#FFCF72")]:
        u = ((xx-x)*cos(a)+(yy-y)*sin(a))/r
        v = (-(xx-x)*sin(a)+(yy-y)*cos(a))/w
        rho = u*u+v*v
        wt=(np.exp(-rho*.5)*.94)[:,:,None]
        close += wt*(np.asarray(bytes_to_rgb(col))-close)
        close[abs(rho-1.8)<.15] = bytes_to_rgb(col)
    atlas.paste(Image.fromarray(close.astype(np.uint8)),(1031,542))


def orbit(index=0):
    d.ellipse((1260,582,1668,675),fill="#0B1116")
    chair(index,1220,234,474)
    d.arc((1244,524,1678,686),1,177,fill=mint,width=6)
    d.polygon([(1679,586),(1657,623),(1693,620)],mint)
    d.polygon([(1243,584),(1231,620),(1266,622)],mint)
    arrow(bounds[3],487)


def training():
    d.rounded_rectangle((26,815,1700,946),14,fill="#2A241F")
    text(67,878,"反复优化",39,orange)
    line([(262,839),(262,920)],"#7D5A38",3)
    for x,caption in [(457,"渲染已有视角"),(884,"与原图对比"),(1372,"更新高斯参数")]:
        text(x,867,caption,39,pale,"mm")
    arrow(674,868,orange,83)
    arrow(1110,868,orange,83)
    line([(1531,868),(1621,868),(1621,919),(304,919),(304,868)],orange,4)
    d.polygon([(292,877),(316,877),(304,857)],orange)


def monitor():
    header()
    inputs()
    pose()
    gaussians()
    orbit()
    training()


def handset():
    tile((1766,115,2030,471),1)
    text(1898,70,"现场视频",33,pale,"mm")
    line([(1782,505),(2016,505)],'#547779')
    line([(1782,505),(1924,505)],mint)
    dot(1924,505,9,mint)
    dot(1898,570,37,pale)
    d.polygon([(1885,550),(1918,570),(1885,590)],navy)
    d.rectangle((1750,652,2046,799),'#26343D')
    text(1897,720,"移动感知   /   概念车",26,"#D8D6C8","mm")


def inspector():
    """One of the input frames above a different, held-out Blender viewpoint."""
    text(2077,52,"视角对照",35)
    text(2524,51,"模拟",24,mint,"rm")
    line([(2076,92),(2526,92)],'#35444D',2)
    text(2078,137,"输入   /   采集帧",30,muted)
    tile((2077,171,2522,418),1)
    text(2078,475,"输出   /   新视角",30,mint)
    tile((2077,510,2522,767),0)
    for x,y,dx,dy in [(2092,523,1,1),(2507,523,-1,1),(2092,753,1,-1),(2507,753,-1,-1)]:
        line([(x+dx*20,y),(x,y),(x,y+dy*20)],mint,4)


def workflow_preview():
    """Sequence the same artwork for review only. The GLB embeds the full static board."""
    poster = atlas.crop((0,0,1728,972))
    frames, times = [], []

    def frame(step, caption, ms):
        image = atlas.crop((0,0,1728,972))
        draw = ImageDraw.Draw(image)
        if step<4:
            left = bounds[step]+30
            dim = image.crop((left,110,1728,803))
            image.paste(Image.blend(Image.new('RGB',dim.size,navy),dim,.14),(left,110))
        if caption:
            accent = orange if step==3 else mint
            draw.rectangle((0,808,1728,972),fill=navy)
            draw.line((36,815,1690,815),fill="#32404E",width=2)
            draw.text((866,884),caption,font=font(44),fill=pale,anchor="mm")
            draw.line((bounds[step-1]+20,237,bounds[step]-12,237),fill=accent,width=6)
        frames.append(image.resize((1152,648),Image.Resampling.LANCZOS))
        times.append(ms)

    frame(1,"绕着同一把摇椅，从不同角度采集画面",1800)
    frame(2,"匹配画面中的共同特征，估计相机位置和朝向",2000)
    for n,ms in [(240,950),(860,850),(2600,1000)]:
        gaussians(n)
        frame(3,"用稀疏点初始化高斯，逐步调整形状、颜色和透明度",ms)
    frame(3,None,2100)
    caption="移动虚拟相机，查看采集画面之外的新视角"
    # Re-rendered viewpoints of the proxy, not a warp of a single still.
    for index in [0,*range(4,len(views)),*range(len(views)-2,3,-1),0]:
        d.rectangle((1218,239,1703,718),fill=navy)
        orbit(index)
        frame(4,caption,580 if index in (0,len(views)-1) else 90)
    frames.append(poster.resize((1152,648),Image.Resampling.LANCZOS))
    times.append(2600)
    target=Path(__file__).resolve().parents[2]/"docs/dawn-bay/reviews/cabin-capture"
    target.mkdir(parents=True,exist_ok=True)
    frames[0].save(target/"flow.webp",save_all=True,append_images=frames[1:],duration=times,
                   loop=0,quality=90,method=4)


def wood():
    y,x = np.mgrid[0:512,0:512]*(2*pi/512)
    bend = y+.016*np.sin(x*2+y*3)+.021*np.cos(x+y*5)+.005*np.sin(x*3+y*16)
    bands = np.sin(29*bend+.9*np.cos(5*bend)+np.sin(11*bend))+np.cos(70*bend)*.48
    grain = 225+8*np.sin(bend*10)+13*bands-27*np.maximum(0,bands-.47)**2
    grain += rng.normal(0,3,x.shape)+rng.normal(0,3,(512,1))
    Image.fromarray(grain.clip(0,255).astype(np.uint8)).convert("RGB").save(folder/"ash.jpg",quality=88)


monitor()
handset()
inspector()
wood()
atlas.save(folder/'atlas.png',optimize=True)
if motion:
    workflow_preview()
