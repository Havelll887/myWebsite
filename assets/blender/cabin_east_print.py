"""Typeset the portfolio's original ink layers as one UV atlas (system Python + Pillow)."""
import sys
from math import sin,cos,pi
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

W,H = 768,1024
fonts = Path('C:/Windows/Fonts')
paper,ink,blue,tea,gilt,rust = '#fff3d7','#162e42','#125865','#6e6148','#c58943','#b34927'
mist,brass = '#ccb68d','#edbf77'
atlas = Image.new('RGB',(4*W,2*H),paper)


def tile(bg=paper):
    global canvas,draw
    canvas = Image.new('RGB',(W,H),bg)
    draw = ImageDraw.Draw(canvas)


def pack(index):
    atlas.paste(canvas,(W*(index%4),H*(index//4)))


def text(x,y,value,size,color=ink,font='simhei.ttf',anchor='lm',stroke=0):
    face = ImageFont.truetype(str(fonts/font),size)
    draw.text((x,y),value,fill=color,font=face,anchor=anchor,stroke_width=stroke)


def rule(a,b,c=mist,w=2):
    draw.line([a,b],c,w)


def dot(x,y,r,c):
    draw.ellipse((x-r,y-r,x+r,y+r),c)


def frame(color):
    draw.rounded_rectangle((35,34,W-35,H-34),16,outline=color,width=2)
    for x in (48,W-48):
        for y in (47,H-47):
            draw.polygon([(x-6,y),(x,y-6),(x+6,y),(x,y+6)],color)


def cover():
    tile('#123e46')
    frame(brass)
    text(384,110,'A O   Y U E     /     P O R T F O L I O',26,brass,'georgia.ttf','mm')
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
    text(384,686,'敖越的空间手记',78,paper,'simkai.ttf','mm')
    text(384,803,'三维地图   /   建筑信息   /   空间重建',30,brass,anchor='mm')
    text(384,913,'I     ·     II     ·     III',34,brass,'georgia.ttf','mm')
    pack(0)


# Project facts from src/views/bay/copy.ts. No invented metrics or client data.
entries = (
    ('城市地图','江西省社区警务平台','同一张地图，怎样让多个项目共用？',
     ('我用 Cesium 呈现城市街区。','主导微前端改造时，我把地图交互','从业务页面中拆出来，做成团队','能在其他项目中复用的组件。'),'CESIUM   /   WEB 3D'),
    ('建筑信息','慧航云','模型合并后，还能选中一扇窗吗？',
     ('我开发了 Web 3D SDK 和服务端接口。','即使建筑构件已合并绘制，点一扇窗，','依然能在模型树中找到对应的构件，','查看这扇窗的属性。'),'BIM   /   GIS'),
    ('空间重建','R3D Core','分两次扫到的模型，怎么拼在一起？',
     ('我在 Jetson 上接入 ROS 2 雷达数据，','参与相机与雷达标定。在我负责的','桌面工具里，可以把分次采集的模型','放进同一坐标系，对齐后再编辑。'),'ROS 2   /   POINT CLOUD')
)


def story(i):
    tile()
    frame(mist)
    topic,title,question,body,tech = entries[i]
    text(82,101,'敖越  /  作品手记',28,tea)
    text(688,96,'0'+str(i+1)+'   /   03',28,rust,'georgiab.ttf','rm')
    rule((80,148),(686,148))
    text(82,208,topic,36,rust,'simkai.ttf')
    if i==2:
        text(76,301,title,81,ink,'georgiab.ttf')
    else:
        text(74,301,title,65 if not i else 86,ink,'simkai.ttf',stroke=1)
    rule((82,384),(161,384),rust,7)
    text(80,463,question,34,blue,stroke=1)
    for j,line in enumerate(body):
        text(82,555+60*j,line,34,ink,'simsun.ttc',stroke=1)
    rule((80,837),(686,837))
    text(684,912,tech,24,tea,'georgia.ttf','rm')
    if i:
        draw.polygon([(81,912),(105,898),(105,926)],rust)
        text(125,913,'上一页',29,rust)
    else:
        text(82,914,'敖越',44,blue,'STXINGKA.TTF')
    pack(1+2*i)


def map_page(i):
    tile('#fff2d5')
    frame(mist)
    # Draw the ground plans underneath their matching three-dimensional assemblies.
    if i==0:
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
    elif i==1:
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
        draw.rounded_rectangle((45,45,723,852),28,'#15394a')
        for x in range(81,720,38):
            rule((x,76),(x,830),'#245060',2)
        for y in range(76,831,38):
            rule((71,y),(697,y),'#245060',2)
        for r in (72,131,190,249,303):
            draw.ellipse((384-r,468-r,384+r,468+r),outline='#52848a',width=2)
        for x,c,t in ((135,'#5ddcd9','A'),(636,'#ffb15d','B')):
            dot(x,768,27,c)
            text(x,768,t,35,ink,'georgiab.ttf','mm')
    if i<2:
        text(616,916,'下一页',30,rust,anchor='rm')
        draw.polygon([(666,916),(642,901),(642,931)],rust)
    else:
        text(675,916,'配准示意',28,tea,anchor='rm')
    pack(2+i*2)


cover()
for idx in range(3):
    story(idx)
    map_page(idx)
atlas.save(sys.argv[1],optimize=True)
