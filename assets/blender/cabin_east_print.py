"""Typeset the portfolio's original ink layers as one UV atlas (system Python + Pillow)."""
import sys
from random import Random
from math import sin,cos,pi
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

english = '--en' in sys.argv[2:]
W,H = 768,1024
fonts = Path('C:/Windows/Fonts')
paper,ink,blue,tea,gilt,rust = '#fff3d7','#162e42','#125865','#6e6148','#c58943','#b34927'
mist,brass = '#ccb68d','#edbf77'
atlas = Image.new('RGB',(3*W,3*H),paper)


def tile(bg=paper):
    global canvas,draw
    canvas = Image.new('RGB',(W,H),bg)
    draw = ImageDraw.Draw(canvas)
    # Laid paper with a few short fibres. Keep the flat areas compressible in
    # the two 3x3 atlases, and preserve the solid ink printed on top.
    rng = Random(19)
    base = canvas.getpixel((0,0))
    for j in range(1250):
        x,y = rng.randrange(W),rng.randrange(H)
        delta = rng.choice((-16,-11,-7,9)) if bg==paper or bg=='#fff2d5' else rng.choice((-5,5))
        col = tuple(max(0,min(255,ch+delta)) for ch in base)
        draw.line((x,y,x+rng.randrange(2,9),y+rng.randrange(-2,3)),col)


def pack(index):
    if index:
        # Inset shadows follow the gutter on either side of the binding.
        tint = ImageDraw.Draw(canvas,'RGBA')
        for i in range(63):
            x=W-i-1 if index%2 else i
            tint.line((x,0,x,H),(93,46,14,round(44*(1-i/63)**3)))
    atlas.paste(canvas,(W*(index%3),H*(index//3)))


def text(x,y,value,size,color=ink,font='simhei.ttf',anchor='lm',stroke=0):
    face = ImageFont.truetype(str(fonts/font),size)
    if anchor=='mm' and face.getlength(value)>W-106:
        raise ValueError(f'Line exceeds the printed area: {value}')
    draw.text((x,y),value,fill=color,font=face,anchor=anchor,stroke_width=stroke)


def rule(a,b,c=mist,w=2):
    draw.line([a,b],c,w)


def dot(x,y,r,c):
    draw.ellipse((x-r,y-r,x+r,y+r),c)


def frame(color):
    draw.rounded_rectangle((35,34,W-35,H-34),16,outline=color,width=2)
    for x,s in ((53,1),(W-53,-1)):
        for y,t in ((52,1),(H-52,-1)):
            draw.polygon([(x-7,y),(x,y-7),(x+7,y),(x,y+7)],gilt)
            rule((x+12*s,y),(x+52*s,y),color,2)
            rule((x,y+12*t),(x,y+52*t),color,2)


def cover():
    tile('#123e46')
    frame(brass)
    for j in range(60,H-55,14):
        for x in (19,W-19):
            rule((x,j),(x,j+7),'#7e967a',2)
    for j in range(23,W-22,14):
        for y in (18,H-18):
            rule((j,y),(j+7,y),'#7e967a',2)
    if english:
        text(384,110,'A O   Y U E     /     P O R T F O L I O',26,brass,'georgia.ttf','mm')
    else:
        text(384,110,'作   品   集',36,brass,'simsun.ttc','mm')
    # A gold sunrise, receding layers of coast and an etched street elevation.
    dot(384,397,175,'#164752')
    for k in range(39):
        a=k*pi/38
        rule((384+106*cos(a),397-106*sin(a)),(384+160*cos(a),397-160*sin(a)),gilt,2)
    dot(384,397,91,brass)
    for j in range(3):
        ys=[(x,410+j*41+32*sin(x*.012+j)+14*sin(.032*x+.87*j)) for x in range(102,668,5)]
        draw.polygon(ys+[(667,591),(102,591)],['#53877c','#235460','#123e46'][j])
        draw.line(ys,brass,3)
    for i in range(17):
        x=123+i*31
        y=542-int(33+41*(.5+.5*cos(i*7))+(74 if i in (6,9,10) else 0))
        draw.rectangle((x,y,x+24,557),'#123e46',brass,2)
        for yy in range(y+9,553,12):
            rule((x+7,yy),(x+16,yy),brass,2)
    rule((107,558),(661,558),brass,3)
    if english:
        text(384,686,'Ao Yue’s Field Notes',64,paper,'georgia.ttf','mm')
    else:
        text(384,686,'敖越的空间手记',78,paper,'simkai.ttf','mm')
    rule((259,815),(509,815),brass,2)
    pack(0)


# The printed portfolio uses aliases throughout.
entries = (
    ('Ao Yue · Full Stack','3D Maps   /   BIM   /   3D Reconstruction'),
    ('City Atlas','A neighborhood in 3D.'),
    ('BuildPilot','From a building to a window.'),
    ('SceneLift 3D','From a scan to a 3D model.'),
) if english else (
    ('敖越 · 全栈','三维地图   /   建筑信息   /   空间重建'),
    ('街区云图','把整片街区搬进地图。'),
    ('筑航云','从一栋楼看到一扇窗。'),
    ('拾境 3D','把实景变成三维模型。'),
)


def story(i):
    tile()
    frame(mist)
    title,caption = entries[i]
    text(82,101,'Field Notes' if english else '空间手记',32,tea,'georgia.ttf' if english else 'simkai.ttf')
    text(688,96,'0'+str(i)+'   /   03',28,rust,'georgiab.ttf','rm')
    rule((80,148),(686,148))
    # A warm copper sun on the water, shared with the cover.
    x,y=384,345
    draw.pieslice((x-51,y-51,x+51,y+51),180,360,fill=gilt)
    for k in range(11):
        a=pi*k/10
        rule((x+64*cos(a),y-64*sin(a)),(x+83*cos(a),y-83*sin(a)),gilt,4)
    for j,w in enumerate((113,76,42)):
        rule((x-w,y+7+j*13),(x+w,y+7+j*13),blue,4)
    if english:
        text(384,496,title,78 if i else 70,ink,'georgia.ttf','mm',stroke=1)
        text(384,638,caption,41 if i else 32,blue,'georgia.ttf','mm')
    else:
        text(384,496,title,94 if i else 90,ink,'simkai.ttf','mm',stroke=1)
        text(384,638,caption,43 if i else 34,blue,'simsun.ttc','mm',stroke=1)
    rule((80,837),(686,837))
    if i:
        draw.polygon([(81,912),(105,898),(105,926)],rust)
        text(125,913,'Back' if english else '上一页',29,rust,'georgia.ttf' if english else 'simhei.ttf')
    else:
        for x in (355,384,413):
            dot(x,909,6 if x==384 else 3,gilt)
    pack(1+2*i)


def map_page(i):
    tile('#fff2d5')
    frame(mist)
    # Draw the ground plans underneath their matching three-dimensional assemblies.
    if i==0:
        for j in range(15):
            arc=[(x,635+12*j+24*sin(x/85+j*.52)) for x in range(58,711,7)]
            draw.line(arc,'#E8C78B',2)
        for r,c in ((286,mist),(274,gilt),(237,mist)):
            draw.ellipse((384-r,489-r,384+r,489+r),outline=c,width=3)
    elif i==1:
        for j in range(-3,20):
            pts=[(x,80+j*46+20*sin(x/61+j*.18)+x*.17) for x in range(0,W+1,8)]
            draw.line(pts,'#e6cf9d',3)
        for x in range(36,748,83):
            rule((x+76,52),(x-68,855),'#d9bd89',4)
        for j in range(6):
            pts=[(x,175+j*116+.104*(x-350)) for x in range(70,710,6)]
            draw.line(pts,'#d1ae73',13)
            draw.line(pts,'#fff8e4',8)
        river=[(383+86*sin((512-y)/109),y) for y in range(-5,868,4)]
        for width,color in ((176,'#af8547'),(166,'#f5d796'),(151,'#68b4b4'),(132,'#287887')):
            left=[(x-width/2,y) for x,y in river]
            right=[(x+width/2,y) for x,y in reversed(river)]
            draw.polygon(left+right,color)
        for k,(x,y) in enumerate(river[8::5]):
            a=26*cos(k*21)
            rule((x+a-10,y),(x+a+17,y),'#84c9bf',2)
    elif i==2:
        for j in range(13):
            for k in range(13):
                x=384+(k-j)*35
                y=470+(j+k-12)*32
                if 42<x<721 and 65<y<855:
                    rule((x-17,y-16),(x+17,y+16),'#bad1be')
                    rule((x+17,y-16),(x-17,y+16),'#bad1be')
        for inset in range(0,52,18):
            draw.rectangle((98+inset,214+inset,673-inset,728-inset),outline=blue,width=2)
        rule((100,771),(671,771),rust,2)
        for x in (100,671):
            rule((x,758),(x,784),rust,3)
    else:
        for j in range(14):
            rule((80,100+56*j),(688,100+56*j),'#e8dabe')
        for x in range(80,690,56):
            rule((x,100),(x,828),'#e8dabe')
        for x in (116,652):
            for y in (146,797):
                rule((x,y),(x+(65 if x<384 else -65),y),blue,6)
                rule((x,y),(x,y+(65 if y<480 else -65)),blue,6)
    if i<3:
        text(616,916,'Next' if english else '下一页',30,rust,'georgia.ttf' if english else 'simhei.ttf','rm')
        draw.polygon([(666,916),(642,901),(642,931)],rust)
    pack(2+i*2)


cover()
for idx in range(len(entries)):
    story(idx)
    map_page(idx)
atlas.save(sys.argv[1],optimize=True)
