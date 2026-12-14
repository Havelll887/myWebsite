"""Generate the GLB texture atlas from four renders of our own miniature.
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
navy, panel, mint, pale, gold = '#10202C', '#192E3B', '#64F6CF', '#FFF9E8', '#FFB35A'
atlas = Image.new('RGB', (2048,1024), navy)
d = ImageDraw.Draw(atlas)
views = [Image.open(folder/f'angle{k}.png').convert('RGBA') for k in range(4)]


@lru_cache(None)
def font(size):
    return ImageFont.truetype("msyhbd.ttc",size)


def text(x,y,caption,size,ink=pale,anchor="lm"):
    d.text((x,y),caption,font=font(size),fill=ink,anchor=anchor)


def line(points,color=mint,w=5):
    d.line(points,fill=color,width=w,joint="curve")


def dot(x,y,r,color):
    d.ellipse((x-r,y-r,x+r,y+r),fill=color)


def chair(index,x,y,w,mode="solid"):
    pic = views[index].resize((w,w),Image.Resampling.LANCZOS)
    if mode != "point":
        atlas.paste(pic,(x,y),pic)
    if mode == "solid":
        return
    # Sparse samples for pose estimation, soft elliptical marks at the reconstruction edge.
    a = np.asarray(pic)
    yy, xx = np.nonzero(a[:,:,3]>150)
    scatter = mode == "point"
    for j in rng.choice(len(xx), 4050 if scatter else 6000):
        u,v = int(xx[j]),int(yy[j])
        r = rng.uniform(1.2,3.1)
        hue = tuple(int(z) for z in a[v,u,:3])
        if scatter:
            dot(x+u,y+v,r,hue)
        else:
            off = rng.normal(0,16 if j%5 else 40,2)
            cx, cy = x+u+off[0], y+v+off[1]
            if 949 < cx < 1670 and 216 < cy < 810 and a[int(cy-y),int(cx-x),3] < 50:
                d.ellipse((cx-r*1.65,cy-r*.78,cx+r*1.65,cy+r*.78),fill=hue)


def tile(rect,index):
    x,y,r,b = rect
    d.rounded_rectangle(rect,13,'#477680')
    d.rectangle((x,y+.58*(b-y),r,b),'#A86740')
    for i in range(3):
        yy = y+(.64+i*.134)*(b-y)
        line([(x,yy),(r,yy)],'#CD9353',2)
    for u in (x+18,r-22):
        line([(u,y),(u,y+.58*(b-y))],'#C2966C',7)
    line([(x,y+.32*(b-y)),(r,y+.32*(b-y))],'#DBAD77',6)
    h = int((b-y)*1.04)
    chair(index,(x+r-h)//2,y-3,h)


def monitor():
    d.rounded_rectangle((32,29,101,94),14,mint)
    for i in range(3):
        dot(55+i*12,66+(i%2)*10,6,navy)
    text(126,58,"3DGS",55)
    text(312,59,"/   露台藤椅",39)
    text(1685,60,"模拟演示",31,mint,'rm')
    for x,r in [(27,407),(421,914),(928,1699)]:
        d.rounded_rectangle((x,121,r,841),18,panel)
    for x,n,caption in [(54,"01","采集"),(452,"02","相机位姿"),(962,"03","3DGS 重建")]:
        text(x,177,n,40,mint)
        text(x+70,177,caption,40)
    for x in (400,907):
        line([(x,472),(x+23,495),(x,518)],mint,8)
    for i,(top,idx,caption) in enumerate([(236,1,"现场视频"),(534,3,"手持扫描")]):
        tile((53,top,378,top+217),idx)
        d.rounded_rectangle((54,top+170,377,top+220),6,navy)
        if i:
            for k in range(4):
                line([(74+8*k,top+195-(k%3+1)*5),(74+8*k,top+195+(k%3+1)*5)],mint,4)
        else:
            d.polygon([(75,top+182),(98,top+195),(75,top+208)],fill=mint)
        text(116,top+193,caption,32)
    # Perspective frusta face the orbit centre. A single amber keyframe is selected.
    chair(0,455,303,428,'point')
    for j in range(12):
        a = pi*(j-5.5)/9.4
        x,y = 666+199*sin(a), 552-269*cos(a)
        u,v = sin(a), -cos(a)
        f = [(x+30*u,y+30*v),(x-23*v-19*u,y+23*u-19*v),
             (x-33*u,y-33*v),(x+23*v-19*u,y-23*u-19*v)]
        color = gold if j == 8 else mint
        line(f+[f[0],f[2]],color,4)
        dot(*f[0],6,color)
        if j:
            line([last,f[0]],'#6BADAA',2)
        last = f[0]
    for i in range(11):
        line([(953+i*70,796),(1102+i*42,609)],'#2F4954',2)
    for j in range(6):
        y = 617+j*j*7
        line([(955,y),(1673,y)],'#2F4954',2)
    d.ellipse((1042,638,1593,776),fill='#142430')
    chair(0,951,167,744,'splat')
    d.arc((1007,543,1646,792),7,170,fill=mint,width=6)
    d.polygon([(1641,676),(1626,709),(1656,714)],mint)
    d.rounded_rectangle((1390,142,1673,210),22,'#285051')
    d.arc((1415,160,1464,192),-27,291,fill=mint,width=4)
    d.polygon([(1461,168),(1463,152),(1446,163)],mint)
    text(1480,173,"自由查看",39,mint)
    d.polygon([(48,882),(48,936),(96,909)],pale)
    for i in range(10):
        x = 137+i*142
        tile((x,867,x+129,951),[2,3,0,1,0,3,2,3,1,0][i])
    d.rounded_rectangle((699,862,839,956),9,outline=mint,width=6)
    for x,y,i,j in [(1602,886,1,1),(1676,886,-1,1),(1676,935,-1,-1),(1602,935,1,-1)]:
        line([(x+i*21,y),(x,y),(x,y+j*16)],pale,5)


def handset():
    tile((1766,115,2030,471),0)
    text(1898,70,"现场视频",33,pale,"mm")
    line([(1782,505),(2016,505)],'#547779')
    line([(1782,505),(1924,505)],mint)
    dot(1924,505,9,mint)
    dot(1898,570,37,pale)
    d.polygon([(1885,550),(1918,570),(1885,590)],navy)
    d.rectangle((1750,652,2046,799),'#C99156')
    text(1897,720,"移动感知   /   概念车",28,"#392519","mm")


def wood():
    y,x = np.mgrid[0:512,0:512]*(2*pi/512)
    bend = y+.016*np.sin(x*2+y*3)+.021*np.cos(x+y*5)+.005*np.sin(x*3+y*16)
    bands = np.sin(29*bend+.9*np.cos(5*bend)+np.sin(11*bend))+np.cos(70*bend)*.48
    grain = 225+8*np.sin(bend*10)+13*bands-27*np.maximum(0,bands-.47)**2
    grain += rng.normal(0,3,x.shape)+rng.normal(0,3,(512,1))
    Image.fromarray(grain.clip(0,255).astype(np.uint8)).convert("RGB").save(folder/"ash.jpg",quality=88)


monitor()
handset()
wood()
atlas.save(folder/'atlas.png',optimize=True)
