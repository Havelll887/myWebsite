"""Print plates for a bilingual coastal sketchbook. System Python + Pillow."""
import json
import sys
from functools import lru_cache
from math import sin, cos, pi
from pathlib import Path
from random import Random
from PIL import Image, ImageDraw, ImageFont

english='--en' in sys.argv[2:]
W,H=768,1024
paper,ink,blue='#fff3d9','#102F39','#135965'
rust,gilt,foil,mist='#9D4028','#B47938','#F6CB80','#CEAC76'
atlas=Image.new('RGB',(3*W,3*H),paper)
fonts=Path('C:/Windows/Fonts')
book_fonts=Path(__file__).with_name('cabin_fonts')
wenkai_title='LXGWWenKai-Medium.ttf'
wenkai_body='LXGWWenKai-Regular.ttf'
label_font='georgia.ttf' if english else 'SourceHanSansSC-Regular.otf'

cover_lines = ('About Me','and the World I Build') if english else ('关于我，','和我创造的世界')
book_title = (' ' if english else '').join(cover_lines)

# Each spread opens with a scene from the author's work.
entries = (
    ('Full-stack developer','Hi, I’m Ao Yue',('I started out building web pages.',
        'These days, I can fit a whole city','inside one.'),'3D maps   /   BIM   /   3D reconstruction'),
    ('Web 3D   /   Digital twins','A City in the Browser',('My city runs in a browser.','Follow the river and you’ll see','a tram glide across the bridge.'),''),
    ('BIM   /   GIS','From a Map to a Window',('The map gets me to the building.',
        'The model takes me all the way','to window B-203.'),''),
    ('Video & handheld scans   /   3DGS','The World on Screen',('Film the cottage or scan it by hand.',
        'Either way, you can turn around','and see the bay again.'),''),
) if english else (
    ('从前端到全栈','你好，我是敖越',('最初，我在网页上排版。','后来，我在网页里铺路、架桥。'),'三维地图   /   建筑信息   /   空间重建'),
    ('Web3D   /   城市数字孪生','浏览器里的城市',('我把街巷搬进了浏览器。','沿河走，就能看见电车过桥。'),''),
    ('BIM   /   GIS','从地图到一扇窗',('在地图上找到这栋楼，','再点开一扇窗，读到它的编号。'),''),
    ('视频与手持扫描   /   3DGS','把现实带进屏幕',('录段视频，或绕着小屋扫一圈。','回到屏幕前，还能转身看海。'),''),
)


@lru_cache(None)
def face(name,size):
    local=book_fonts/name
    path=local if local.is_file() else fonts/name
    if not path.is_file():
        raise FileNotFoundError(f'Place {name} in {book_fonts} before typesetting the book.')
    return ImageFont.truetype(str(path),size)


def text(x,y,value,size,color=ink,font='georgia.ttf',anchor='lm',stroke=0,width=614):
    while face(font,size).getlength(value)>width:
        size-=1
    draw.text((x,y),value,fill=color,font=face(font,size),anchor=anchor,stroke_width=stroke)


def line(path,c,w=2):
    draw.line(path,fill=c,width=w,joint='curve')


def dot(x,y,r,c):
    draw.ellipse((x-r,y-r,x+r,y+r),c)


def tile(bg=paper):
    global canvas,draw
    canvas=Image.new('RGB',(W,H),bg)
    draw=ImageDraw.Draw(canvas)
    base=canvas.getpixel((0,0))
    rng=Random(72)
    for j in range(1150):
        x,y=rng.randrange(W),rng.randrange(H)
        delta=rng.choice((-14,-10,-6,9)) if bg==paper else rng.choice((-5,5))
        col=tuple(max(0,min(255,ch+delta)) for ch in base)
        line([(x,y),(x+rng.randrange(2,8),y+rng.randrange(-2,3))],col,1)


def pack(index):
    if index:
        tint=ImageDraw.Draw(canvas,'RGBA')
        for i in range(96):
            x=W-i-1 if index%2 else i
            tint.line((x,0,x,H),(85,39,8,round(62*(1-i/96)**4)))
        # Keep the thumb edge a little darker, like a stack of vellum.
        for i in range(8):
            tint.rectangle((i,i,W-1-i,H-1-i),outline=(137,77,26,25-i*3))
    atlas.paste(canvas,(W*(index%3),H*(index//3)))


def star(x,y,r,c):
    draw.polygon([(x+cos(i*pi/4)*(r if i%2==0 else r*.27),
                   y+sin(i*pi/4)*(r if i%2==0 else r*.27)) for i in range(8)],c)


def compass(x,y,r,c):
    for rr in (r,r*.8):
        draw.ellipse((x-rr,y-rr,x+rr,y+rr),outline=c,width=2)
    for i in range(16):
        a=i*pi/8
        line([(x+r*t*cos(a),y+r*t*sin(a)) for t in (.82,1.03)],c,2)
    star(x,y,r*1.26,c)
    dot(x,y,r*.16,paper)


def rim(c):
    draw.rounded_rectangle((36,36,W-36,H-36),22,outline=c,width=2)
    for x,s in ((54,1),(W-54,-1)):
        for y,t in ((54,1),(H-54,-1)):
            star(x,y,12,c)
            for a,b in ((s,0),(0,t)):
                line([(x+16*a,y+16*b),(x+93*a,y+93*b)],c)
                dot(x+98*a,y+98*b,2,c)


def engraving(i,cover=False):
    # A family of hand-drawn vignette plates. Each scene has a different
    # silhouette, like a print collected during one stop along the coast.
    layer=Image.new('RGB',(640,400),'#FFE5B8' if cover else paper)
    d=ImageDraw.Draw(layer)
    sea=['#B3D5C7','#92C5BD','#79B1AE','#82C3B8'][i]
    dusk=['#386A69','#276169','#1B5260','#234E59'][i]
    sunx=(440,192,453,350)[i]
    suny=164 if not cover else 135
    radius=62 if not cover else 94
    d.ellipse((sunx-radius,suny-radius,sunx+radius,suny+radius),'#F3A354')
    for k in range(16):
        a=pi*(k+.5)/16
        d.line([(sunx+cos(a)*r,suny-sin(a)*r) for r in (radius+10,radius+18+10*(k%2))],gilt,2)
    for j,col in enumerate(('#EDBF83','#B2BBB0','#70A09A')):
        path=[(x,170+j*14+11*sin(.037*x+2*j)+23*sin(.014*x+j)+4*sin(.084*x))
              for x in range(0,641,4)]
        d.polygon(path+[(640,230),(0,230)],col)
    d.rectangle((0,206,640,400),sea)
    rng=Random(593)
    for j in range(83):
        y=rng.randrange(211,382)
        x=rng.randrange(4,636)
        d.line((x,y,x+rng.randrange(9,57),y),rng.choice((paper,'#528D90','#DBE4C3')),2)
    for j in range(13):
        x=sunx+8*cos(j*7)
        r=50-2*j
        d.line((x-r,210+j*9,x+r,210+j*9),'#FFE199',4)
    for x,y,k in ((291,91,14),(333,62,18),(377,82,9)):
        d.line([(x-k,y-4),(x,y+2),(x+k,y-6)],ink,3)
    if i==1:
        for j in range(13):
            x=341+j*24
            h=rng.randrange(50,140)
            d.rectangle((x,210-h,x+20,212),rng.choice((blue,dusk,'#417677')))
            for z in range(215-h,199,13):
                for dx in (4,12):
                    d.rectangle((x+dx,z,x+dx+4,z+6),paper)
        d.rectangle((33,236,617,244),ink)
        for x in (129,318,507):
            d.arc((x-92,180,x+92,304),180,360,fill=ink,width=5)
            for u in range(-76,77,19):
                d.line((x+u,238,x+u,242-61*(1-(u/92)**2)**.5),ink,2)
        for x in (189,233,277):
            d.rounded_rectangle((x,214,x+42,235),5,rust)
            for dx in (5,17,29):
                d.rectangle((x+dx,218,x+dx+7,226),foil)
    if i==2:
        for x,h,w in ((115,128,115),(221,181,138),(369,111,102)):
            top=253-h
            d.polygon([(x,top),(x+w,top-26),(x+w,249),(x,267)],dusk)
            d.polygon([(x,top),(x-36,top-12),(x-36,252),(x,267)],'#598480')
            for j in range(0,h-30,27):
                d.line((x,top+j,x+w,top+j-26),paper,4)
                for k in range(9,w-12,21):
                    y=top+j-26*k/w+7
                    d.rectangle((x+k,y,x+k+12,y+12),foil if k==30 else '#ADDACD')
    if i==3 or cover:
        x=187
        d.polygon([(0,148),(69,191),(180,196),(272,231),(304,280),(0,266)],dusk)
        d.polygon([(x-27,219),(x-15,84),(x+15,84),(x+27,221)],'#FFF3D0',ink,3)
        for y in (112,164):
            d.polygon([(x-19,y),(x+19,y),(x+21,y+18),(x-21,y+18)],rust)
        d.rectangle((x-22,70,x+22,90),ink)
        d.rectangle((x-13,52,x+13,72),foil,ink,3)
        d.polygon([(x-23,53),(x,30),(x+23,53)],rust)
        d.line((x,15,x,35),ink,3)
        d.rectangle((84,172,147,206),paper)
        d.polygon([(69,174),(114,142),(162,174)],rust)
        for dx in (95,115,135):
            d.rectangle((dx,182,dx+8,195),ink)
    if i in (0,3):
        x,y=(406,271) if i==0 else (478,258)
        d.polygon([(x-38,y),(x+37,y),(x+26,y+12),(x-26,y+12)],ink)
        d.polygon([(x-32,y-5),(x-3,y-66),(x-3,y-5)],rust)
        d.polygon([(x+2,y-5),(x+2,y-86),(x+34,y-5)],paper)
    for j,c in enumerate((dusk,'#164752',ink)):
        d.polygon([(x,287+j*35+24*sin(x*.014+j)+7*cos(x*.025)-.00072*(x-320)**2)
                   for x in range(0,641,4)]+[(640,400),(0,400)],c)
    for x,y in ((29,199),(64,235),(557,217),(595,150),(620,226)):
        for h in (0,26,52):
            d.polygon([(x-23-h*.15,y+55+h),(x,y+h),(x+23+h*.15,y+55+h)],ink)
    mask=Image.new('L',(640,400),0)
    m=ImageDraw.Draw(mask)
    if cover:
        m.ellipse((37,2,603,397),255)
        target=(64,332)
    else:
        m.polygon([(x,50+.00090*(x-320)**2) for x in range(0,641,4)]+
                  [(x,355-.0008*(x-320)**2) for x in range(640,-1,-4)],255)
        if i==3:
            m.polygon([(149,93),(161,52),(187,12),(207,51),(218,93)],255)
        target=(64,570 if i==0 else 590)
    canvas.paste(layer,target,mask)
    if cover:
        for q in (2,11):
            draw.ellipse((101-q,334-q,667+q,729+q),outline=foil,width=3)


def cover():
    tile('#103D46')
    rim(foil)
    draw.rounded_rectangle((51,51,W-51,H-51),17,outline='#966738',width=2)
    for j in range(66,H-55,13):
        for x in (19,W-19):
            line([(x,j),(x,j+6)],'#A59564')
    for y in (82,937):
        star(384,y,13,foil)
        for s in (-1,1):
            line([(384+s*24,y),(384+s*107,y)],foil)
    title_font='GARA.TTF' if english else wenkai_title
    # Optically center the first line with the full-width comma hanging right.
    text(384 if english else 405,153,cover_lines[0],77 if english else 82,
         '#FFE1A4',title_font,'mm',1 if english else 0,570)
    text(384,246,cover_lines[1],65 if english else 80,'#FFE1A4',title_font,'mm',1 if english else 0,570)
    engraving(3,True)
    text(384,841,'Ao Yue' if english else '敖  越',58,foil,
         'georgiai.ttf' if english else wenkai_body,'mm')
    pack(0)


def story(i):
    tile()
    rim(mist)
    topic,title,lines,legend=entries[i]
    compass(111,119,33,gilt)
    text(166,120,book_title,35,blue,'georgiai.ttf' if english else wenkai_body,width=386)
    text(683,120,f'{i+1:02d}/04',34,rust,'georgiab.ttf','rm')
    line([(83,173),(685,173)],mist)
    text(85,244,topic,35,rust,label_font)
    text(76,348,title,100 if english else 106,ink,'GARABD.TTF' if english else wenkai_title,stroke=1 if english else 0)
    line([(88,421),(151,421)],gilt,5)
    star(165,421,7,gilt)
    for j,value in enumerate(lines):
        text(85,469+j*(54 if english else 65),value,39 if english else 41,
             ink,'georgia.ttf' if english else wenkai_body,width=605)
    engraving(i)
    if legend:
        text(384,940,legend,29,blue,label_font,'mm',width=565)
    else:
        for x,r in ((360,3),(384,7),(408,3)):
            star(x,953,r,gilt)
    pack(1+2*i)


def chart(i):
    tile()
    rim(mist)
    rng=Random(90+i)
    if i==0:
        for r,col in ((305,mist),(291,gilt),(264,'#E7C892')):
            draw.ellipse((384-r,482-r,384+r,482+r),outline=col,width=3)
        for j in range(72):
            a=j*pi/36
            line([(384+cos(a)*r,482+sin(a)*r) for r in (295,315 if j%3==0 else 302)],gilt)
        for j in range(9):
            line([(x,716+j*17+19*sin(x*.016+.58*j)) for x in range(82,689,4)],'#D4C3A0')
    elif i==1:
        for j in range(16):
            line([(x,85+j*53+17*sin(x/48+j*.28)) for x in range(61,711,6)],'#E8D4AD',3)
        for x in range(182,732,83):
            line([(x,60),(x-103,931)],'#D4C1A1',5)
        for j in range(6):
            path=[(x,103+j*138+13*sin(x/112+j)) for x in range(60,713,6)]
            line(path,'#CCAD82',13)
            line(path,paper,8)
        river=[(380+55*sin((512-y)/98),y) for y in range(57,957,5)]
        for width,col in ((213,'#A37B44'),(207,'#F9CF82'),(189,'#86C8BC'),(152,'#378A91')):
            draw.polygon([(x-width/2,y) for x,y in river]+[(x+width/2,y) for x,y in reversed(river)],col)
        for x,y in river[::3]:
            a=rng.randrange(-52,40)
            line([(x+a,y),(x+a+rng.randrange(11,34),y)],'#B2D8C2')
    elif i==2:
        for j in range(17):
            x=86+j*37
            line([(x,118),(x,855)],'#E2D9BC')
            line([(83,126+j*45),(675,126+j*45)],'#E2D9BC')
        for q in (0,11,50):
            draw.rectangle((100+q,208+q,666-q,721-q),outline='#518985',width=3)
        for x in (103,243,383,523,663):
            line([(x,181),(x,803)],'#B99568')
            draw.rectangle((x-5,764,x+5,774),blue)
        line([(86,769),(678,769)],gilt)
        for x in (162,304,447,587):
            draw.arc((x-42,652,x+42,736),180,270,fill=blue,width=2)
    else:
        # Sea chart contours and a walked capture path with small sight marks.
        for j in range(23):
            p=[(x,515+18*j+46*sin(x/96+.23*j)+9*sin(x/41)) for x in range(60,706,4)]
            line(p,'#8ABCB2' if j%3 else '#468B8A',2)
        for j in range(18):
            a=j*pi/9
            line([(405+271*cos(q),509+322*sin(q)) for q in (a,a+.115,a+.23)],gilt,4)
            if j%3==0:
                dot(405+271*cos(a),509+322*sin(a),10,rust)
                dot(405+271*cos(a),509+322*sin(a),5,paper)
    # Tiny compass rose at the foot, away from the moving cuts.
    if i!=3:
        dot(384,925,41,paper)
        compass(384,925,27,gilt)
        for s in (-1,1):
            line([(384+s*45,925),(384+s*137,925)],mist)
    pack(2+2*i)


cover()
for idx in range(4):
    story(idx)
    chart(idx)
atlas.save(sys.argv[1],optimize=True)
if '--notes' in sys.argv:
    separator=' ' if english else ''
    print(json.dumps([separator.join(lines) for _,_,lines,_ in entries],ensure_ascii=True))
