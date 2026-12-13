"""Tidebell: original 32 px field sprites and HUD, drawn from primitives at native resolution.
Run from the project root. Only the sprite coordinates are shared with the earlier art sets.
"""
import json
from math import cos, sin, pi, hypot
from random import Random
from PIL import Image, ImageDraw, ImageOps

xy = json.load(open("assets/atlas.json", encoding='utf-8'))
rand = Random(1021)
atlas = Image.new("RGBA", (512, 32 * ((len(xy)+15+11)//16)))
drawn = set()
colors = {
    'mint':'265653 479775 7dcba2 a5e4b4 c9f3d1 ecfff4',
    'rose':'742d4b b94860 e7646e ff9091 ffb2a8 ffd4bf',
    'blue':'33315b 514d94 7877bf 9da1e6 bfc9fd e3eaff',
    'iron':'3a3a5a 636482 9099ae aeb7cd d4d9eb fafcff',
    'wine':'4d2b51 87375e b64263 dc6581 f48fa0 ffc7c8',
    'lilac':'492766 75469e 9969c4 b697e5 d6b2fa f2dffd',
    'jade':'095157 158183 41b6a3 72deba a0efd7 d2fcee',
    'gold':'703f2f b7763e e8a756 f8c578 ffe198 fff4c1',
    'umber':'48263a 774439 ac6850 cf9062 edba7e ffdaa2',
    'sun':'8b5519 c48622 e3b72c ffda54 fff597 fffff6',
    'night':'1f1a39 33305c 48487c 616194 858abf a4aed6',
    'sky':'25285a 315297 487bc7 6cabea 9fd7ff ddf9ff',
    'hair':'411f2c 773e2b 9d5b36 c5854e edac68 ffdc97',
    'skin':'5d3447 985253 c87960 f6af80 ffd1a1 ffebc5',
    'bone':'4a4056 726b83 ada7bd cccccd e9e4dc fffff9',
    'leaf':'284538 468138 6cb34f 93dd62 bbf08d eafdc9',
    'red':'651d3f 982442 ce3743 ec5050 ff7b6a ffb1a2',
}
C = {n:['#'+h for h in s.split()] for n,s in colors.items()}
ink = '#251c35'
white = '#ffffff'
iron, sun, skin, hair, slate = [C[n] for n in ['iron','sun','skin','hair','night']]

def reset(color=None):
    global im, d
    im = Image.new("RGBA",(32,32),color)
    d = ImageDraw.Draw(im)
def dot(x,y,c):
    d.point((x,y),fill=c)
def line(c,*pairs,w=1):
    d.line(pairs,fill=c,width=w)
def box(x,y,r,b,c,edge=None):
    d.rectangle((x,y,r,b),fill=c,outline=edge)
def oval(x,y,r,b,c,edge=None):
    d.ellipse((x,y,r,b),fill=c,outline=edge)
def poly(c,*pairs,edge=None):
    d.polygon(pairs,fill=c,outline=edge)
def bead(x,y,rx,ry,p):
    oval(x-rx,y-ry,x+rx,y+ry,p[1],p[0])
    oval(x-rx+1,y-ry+1,x+rx-1,y+ry-2,p[2])
    if rx>2 and ry>2:
        oval(x-rx+1,y-ry+1,x+rx-2,y+ry-3,p[3])
        oval(x-rx+2,y-ry+1,x+1,y,p[4])
        line(p[5],x-rx+2,y-ry+3,x-rx+3,y-ry+2)
def save(key,flip=False):
    if key not in xy:
        i=len(xy)
        xy[key]=[i%16*32,i//16*32]
    atlas.paste(ImageOps.mirror(im) if flip else im,tuple(xy[key]))
    drawn.add(key)
def plus(x,y,c):
    line(c,x,y-1,x,y+1)
    line(c,x-1,y,x+1,y)

# Irregular paving that wraps at both edges, with a one-pixel chamfer.
def pavers():
    points=[(8*x+rand.randint(1,6),8*y+rand.randint(1,6),rand.randrange(65,82)) for y in range(4) for x in range(4)]
    def closest(x,y):
        def dist(p):
            dx,dy=(x-p[0]+16)%32-16,(y-p[1]+16)%32-16
            return dx*dx+dy*dy+sin(x*pi/4)*dy/2
        return min(points,key=dist)
    reset()
    for y in range(32):
        for x in range(32):
            k=closest(x,y)
            v=k[-1]+rand.randrange(-4,5)
            if closest(x+1,y)!=k or closest(x,y+1)!=k:v=42
            elif closest(x-1,y)!=k or closest(x,y-1)!=k:v+=16
            dot(x,y,(v,v,v+3))
pavers()
im.save('assets/paving.png')
for z in range(5):
    for n in range(8):save(f'floor{z}{n}')

masonry=[
    '593731 7b4935 965942 ab7151 d0956c e3af80',
    '305161 426474 587f88 7199a2 99bec5 bad7d3',
    '53332f 784635 965840 b77548 d49468 e2ac75',
    '453d5f 6a577a 857297 9d8bb0 b9a2ca e4c6f2',
    '333555 49486d 65648d 8685b3 a6a4d5 c3c4eb',
    '414064 65649a 8584ba a29ed8 bdbded d4d3ff'
]
def bricks(idx,crack=False):
    p=['#'+c for c in masonry[idx].split()]
    reset(p[0])
    for row,(y,height) in enumerate([(0,7),(7,9),(16,7),(23,9)]):
        for x0 in ([-5,11,27] if row%2==0 else [0,16]):
            x=x0
            bottom=y+height-2
            box(x,y,x+14,bottom,p[1])
            box(x+1,y,x+13,bottom-1,p[2])
            box(x+1,y+1,x+13,bottom-2,p[3])
            line(p[4],x+1,y,x+13,y)
            line(p[4],x,y+1,x,bottom-1)
            line(p[2],x+2,y+2,x+11,y+2,x+11,bottom-1)
            line(p[4],x+3,y+3,x+9,y+3,x+9,bottom-2)
            if height==9:
                line(p[1],x+4,y+2,x+4,y+5,x+7,y+5,x+7,y+3)
                dot(x+5,y+3,p[5])
            dot(x+1,y+1,p[5])
            dot(x+14,bottom,p[0])
    if crack:
        line(p[5],16,0,11,9,20,13,9,22,16,25,13,31,w=3)
        line(ink,15,0,10,9,19,13,8,22,15,25,12,31,w=2)
        line(ink,17,15,24,18,26,16)
bricks(5)
save('rim')
for z in range(5):
    bricks(z)
    for n in range(7):save(f'wall{z}{n}')
    bricks(z,True)
    save(f'wall{z}7')

# Double doors with curled brass inlays and a central diamond.
for key,name in zip('YBRK=',['gold','blue','rose','mint','lilac']):
    p=C[name]
    reset(p[0])
    for x in [0,16]:
        box(x,0,x+15,31,p[1])
        box(x+1,1,x+14,29,p[3])
        box(x+2,2,x+13,28,p[2])
        line(p[4],x+1,29,x+1,1,x+14,1)
        for side in range(2):
            def route(offset,color):
                pts=[(x+14,14),(x+8,14),(x+8,6),(x+11,6),(x+11,10),(x+4,10),(x+4,4),(x+14,4)]
                d.line([(a,31-b-offset if side else b+offset) for a,b in pts],color)
            route(1,p[1]);route(0,p[5])
        line(p[5],x+2,14,x+5,15,x+2,17)
        if x==0: im.paste(ImageOps.mirror(im.crop((0,0,16,32))),(0,0))
    for r,col in [(6,p[0]),(5,p[4]),(3,p[1]),(2,p[5])]:
        poly(col,16,15-r,16+r,15,16,15+r,16-r,15)
    if key=='=':
        for x in (3,10,20,27):box(x,0,x+2,31,iron[4],iron[1])
    save(key)
for key in '<>':
    reset()
    box(1,2,30,30,'#23232a',ink)
    for j in range(6):
        if key=='>':
            y=3+j*5;x=11-j*2
            box(x,y,30,y+3,'#929298','#65656e')
            line('#e6e6e3',x+1,y,29,y)
            line('#bfbfbb',x+1,y+1,29,y+1)
        else:
            x=2+j*5;y=12-j*2
            box(x,y,x+3,29,'#696975','#454553')
            line('#a9a9ae',x,y,x,27)
    save(key)

for key,name in zip('ybrk',['gold','blue','rose','jade']):
    p=C[name]
    reset()
    line(p[0],10,22,28,4,w=6)
    line(p[2],10,21,28,3,w=4)
    line(p[5],10,20,27,3,w=2)
    for x,y in [(25,4),(21,8)]:
        line(p[0],x,y,x+4,y+4,w=5)
        line(p[3],x,y,x+4,y+4,w=3)
        line(p[5],x-1,y+1,x+2,y+4)
    bead(9,22,8,8,p)
    oval(5,18,11,24,p[1]);oval(6,19,11,24,p[0])
    oval(6,19,10,23,'#4b4749')
    line(p[5],9,27,13,25)
    save(key)
for key,name in [('a','rose'),('d','blue')]:
    reset()
    p=C[name]
    poly(p[0],16,2,24,10,24,22,16,30,8,22,8,10)
    poly(p[2],16,3,23,10,23,21,16,28,9,21,9,10)
    poly(p[4],16,4,16,10,13,13,10,10)
    poly(p[1],21,11,23,10,23,21,20,20)
    poly(p[5],10,11,13,13,13,20,10,21)
    poly(p[3],16,8,20,12,20,20,16,24,13,20,13,12)
    poly(p[4],16,9,18,12,18,19,15,22,14,20,14,12)
    line(p[5],11,22,15,26)
    line(p[1],17,27,20,22)
    plus(12,10,white)
    save(key)
for key,name in [('h','red'),('H','blue')]:
    reset()
    p=C[name]
    oval(7,15,25,30,iron[3],iron[1])
    box(12,4,20,18,iron[4],iron[1])
    box(13,5,19,18,'#d7d6ea')
    box(15,5,17,17,'#9997b1')
    box(13,1,19,5,hair[3],hair[0])
    line(hair[5],14,2,16,2)
    box(11,5,21,7,iron[4],iron[1])
    line(white,12,5,20,5)
    line(white,13,8,13,16,9,20)
    line(iron[5],19,8,19,16,23,20)
    oval(8,18,24,29,p[1],iron[5])
    oval(9,20,22,27,p[3])
    oval(10,18,22,22,p[4])
    line(p[5],12,18,19,18)
    line(white,11,21,11,24)
    dot(12,25,white)
    save(key)

def blade(x=0,y=0):
    line(hair[0],3,29,12,20,w=5)
    line(hair[3],3,29,12,20,w=3)
    poly(iron[1],8,20,24,3,30,1,28,8,12,24)
    poly(iron[4],10,20,25,4,29,2,27,7,12,23)
    line(white,10,20,27,3,w=2)
    line('#939bda',12,22,26,8,w=2)
    line(sun[0],5,17,15,27,w=5)
    line(sun[3],5,17,15,27,w=3)
    line(sun[5],6,16,16,26)
    bead(10,22,3,3,C['rose']);bead(3,28,2,2,sun)
reset();blade();save('w')
reset()
for pad,c in enumerate([slate[0],iron[5],iron[3],C['blue'][0],C['blue'][2]]):
    poly(c,2+pad,4+pad,16,1+pad,29-pad,4+pad,29-pad,14,26-pad,22,16,30-pad,6+pad,22,2+pad,14)
poly(C['blue'][3],16,5,25,9,24,17,16,25)
poly(C['blue'][4],6,8,15,6,15,14,8,17)
poly(iron[1],16,7,19,12,23,14,18,16,16,23,13,16,9,14,13,12)
bead(16,14,4,4,iron)
save('t')
reset()
for r,c in enumerate([hair[0],hair[4],hair[2],hair[3]]):
    oval(2+r,2+r,30-r,30-r,c)
line(hair[5],6,9,10,5,19,4)
box(11,11,21,21,hair[5],hair[1]);box(13,13,19,19,hair[0],hair[2])
line(hair[5],14,23,22,22)
save('g')
reset()
for pad,c in [(0,ink),(1,white),(3,'#dd545c')]:
    oval(1+pad,4+pad,16,20-pad,c)
    oval(15,4+pad,30-pad,20-pad,c)
    poly(c,2+pad,15,16,28-pad,29-pad,15)
line('#ff9699',6,13,7,10,10,9,w=2);save('hp')
reset()
line(hair[0],4,29,20,12,w=5);line(hair[3],4,29,20,12,w=3)
poly(iron[1],6,2,15,2,26,10,29,17,28,24,20,14)
poly(iron[4],8,3,15,3,25,11,28,18,23,13)
line(white,12,4,15,4,24,11)
save('p')
reset()
poly(hair[3],12,3,25,3,23,18,24,26,19,28,16,26,5,29,2,25,4,22,11,18,edge=hair[0])
box(10,3,26,7,hair[4],hair[1]);box(14,12,23,14,hair[2]);box(13,15,23,17,hair[2])
box(16,12,20,16,sun[3],sun[0]);line(hair[5],5,23,10,20)
line(hair[1],3,26,10,26,17,23,24,24,w=2)
save('j')
reset()
bead(16,6,4,4,sun);bead(16,25,4,4,sun)
bead(16,15,9,10,C['gold'])
box(7,15,25,22,C['gold'][3])
line(sun[5],10,11,9,20,w=2)
box(4,21,28,24,sun[3],sun[0]);line(sun[5],5,22,26,22)
save('!')
reset()
poly(hair[4],9,4,28,4,22,26,3,26,edge=hair[1])
box(8,2,29,6,hair[5],hair[0]);box(2,23,23,28,hair[5],hair[1])
for y in range(10,22,3):line(hair[2],12-(y-10)//3,y,21-(y-10)//3,y)
bead(21,20,5,5,C['red']);save('s')
reset()
bead(16,14,14,10,C['red'])
box(2,14,30,27,hair[2],hair[0])
for x in [4,24]:box(x,7,x+3,26,sun[3],hair[0])
box(1,14,31,18,sun[3],hair[0]);box(12,14,19,21,sun[4],sun[1])
line(sun[0],15,16,15,19,w=2);save('*')
reset()
line(sun[4],4,4,8,10,16,16,23,10,27,4,w=2)
bead(16,20,8,9,sun);bead(16,20,6,7,C['jade']);plus(14,18,white);save('c')
reset()
for i in range(12):
    a=i*pi/6
    bead(int(16+11*cos(a)),int(16+11*sin(a)),3,3,C['jade'] if i%2 else C['blue'])
plus(16,16,white);save('?')
reset()
for r,c in [(0,C['red'][3]),(4,sun[3]),(6,sun[5])]:
    poly(c,16,2+r*2,20,12+r,24-r,8+r*2,27-r,22,20,29,10,29,4+r,23,8+r,12+r,10+r,17+r)
save('fire')

# Label-free status bar icons, visually separated by shape as well as colour.
reset()
for x,y,r in [(1,12,10),(22,12,30),(9,4,22)]:
    box(x,y,r,28,'#e2eaf6',slate[0])
    box(x+1,y+1,r-1,y+3,iron[2])
    box(x+3,y+6,x+5,y+10,slate[2])
    if r-x>10:box(r-5,y+6,r-3,y+10,slate[2])
box(13,21,18,28,slate[1]);save('floor')
reset()
poly(iron[3],2,15,13,2,30,8,19,28,2,22,edge=ink)
poly('#ffdeae',2,17,13,7,28,11,18,26,2,21,edge=hair[0])
poly(C['red'][2],2,15,14,2,30,7,18,21,edge=hair[0])
line(sun[4],4,15,14,4,27,8,17,19,4,15)
plus(16,12,sun[4]);line(sun[4],15,9,19,11,16,14)
line(hair[1],5,20,16,24,23,16)
save('book')
reset()
for dx in [0,pi]:
    for i in range(4):
        x=15+(1 if not dx else -1)*(13-i)
        y=4+5*i
        poly(white,15,13+i, x,y, x-2 if not dx else x+2,y+5,15,22,edge=iron[3])
bead(15,17,5,6,C['sky']);plus(14,15,white);save('fly')
reset()
box(10,4,22,12,sun[2],hair[0]);box(12,6,20,10,slate[1])
box(2,10,30,28,C['gold'][3],hair[0])
box(3,11,29,18,sun[3],hair[1])
box(12,16,20,22,iron[4],iron[1]);box(15,18,17,20,ink)
for x in [5,25]:line(hair[1],x,12,x,26)
save('bag')
reset()
for r in range(3):
    poly(iron[4],3,22-4*r,13,12-4*r,29,17-4*r,18,29-4*r,edge=ink)
for y in (10,13,16):line(slate[3],11,y,19,y+3)
save('log')
for name,color in [('save','wine'),('load','jade')]:
    reset()
    bead(16,16,14,14,C[color])
    poly(white,14,7,18,7,18,15,23,15,16,22,9,15,14,15)
    line(white,9,24,23,24,w=2)
    if name=='load':im=ImageOps.flip(im)
    save(name)
reset()
for i in range(8):
    a=i*pi/4
    x,y=round(15+11*cos(a)),round(15+11*sin(a))
    box(x-2,y-2,x+3,y+3,iron[3],iron[1])
bead(16,16,11,11,iron)
oval(11,11,20,20,slate[1],iron[5]);save('gear')
reset()
poly(sun[4],2,13,13,3,13,9,20,9,27,13,29,19,25,25,17,27,21,22,22,17,18,15,13,15,13,21,edge=sun[1])
line(sun[5],5,12,12,6);save('undo')
reset()
bead(16,16,14,14,C['sky']);line(white,10,11,13,8,18,8,21,11,21,14,16,18,16,20,w=3)
box(15,23,17,25,white);save('help')

def legs(p,pose,orient=0):
    for i,x in enumerate([10,21]):
        dy=-2 if pose==i+1 else 0
        box(x-3,21,x+2,28+dy,p[1],p[0])
        oval(x-4+orient,26+dy,x+3+orient,30+dy,p[0],ink)
        box(x-3+orient,27+dy,x+2+orient,28+dy,p[2])
        line(p[4],x-2+orient,26+dy,x+1+orient,26+dy)
        box(x-3,22,x+2,24+dy,p[2],p[0])
def citizen(typ, facing=0, step=0):
    reset()
    hero=typ<0
    p=C['blue' if hero else ['umber','iron','red','lilac','sky','mint','jade','gold','night','wine'][typ]]
    accent=C['red'] if hero else sun
    h=hair if hero else C[['hair','bone','umber','night','iron','hair','jade','night','bone','hair'][typ]]
    profile=facing in (1,3)
    back=facing==2
    legs(slate,step,1 if profile else 0)
    if hero:
        poly(C['wine'][1],7,12,22,12,29,27,20,25,16,28,4,27,edge=ink)
        line(C['wine'][3],9,16,6,25,12,24)
    box(8,13,23,23,p[1],p[0])
    for x in (5,26):
        y=18-int((x<16 and step==1) or (x>16 and step==2))
        bead(x,y+3,3,4,skin)
        box(x-3,y-3,x+3,y+1,p[2],p[0])
        bead(x,y-3,4,4,p)
        line(p[5],x-2,y-4,x+1,y-5)
    if hero:
        poly(p[2],8,14,23,14,21,21,15,23,10,21,edge=p[0])
        poly(p[4],9,14,21,14,20,18,16,21,12,19)
        line(white,10,16,16,19,21,16)
        line(hair[1],10,23,21,23,w=2)
        box(14,22,17,24,sun[4],sun[1])
        if not back:
            poly(accent[2],9,13,17,17,23,13,edge=accent[0])
            line(accent[4],9,14,15,16)
            # Hilt at the hip
            line(sun[0],4,23,10,25,w=3);line(sun[4],4,23,10,25)
            line(iron[3],6,25,3,29,w=2)
        else:
            poly(C['wine'][2],7,14,24,14,26,26,18,25,13,27,6,26,edge=C['wine'][0])
            line(C['wine'][4],11,16,9,24)
            plus(16,21,sun[3])
    else:
        poly(p[2],9,13,22,13,25,27,6,27,edge=p[0])
        poly(p[3],10,15,18,17,18,25,9,25)
        box(9,20,22,21,hair[1]);box(14,19,17,22,sun[3],sun[0])
        line(p[5],9,26,22,26)
        if typ in (1,5,7,8,9):
            line(hair[0],3,11,3,30,w=3);line(hair[3],3,11,3,30)
            bead(3,10,3,3,sun if typ!=9 else C['rose'])
    cx=17 if profile else 15
    oval(cx-8,0,cx+8,14,h[1],h[0])
    oval(cx-7,1,cx+6,12,h[2])
    if not back:
        oval(cx-6,3,cx+6,14,skin[3],skin[0])
        oval(cx-5,5,cx+5,13,skin[4])
        for x in ([cx+3] if profile else [cx-3,cx+3]):
            line(h[0],x-1,7,x+1,7)
            box(x-1,8,x+1,10,white)
            line(ink,x,8,x,10,w=2)
            dot(x,8,white)
        line(skin[2],cx,12,cx+1,12)
        if profile:
            box(cx+6,9,cx+7,10,skin[4])
            oval(cx-8,3,cx-1,11,h[2])
            oval(cx-3,8,cx-1,11,skin[4],skin[2])
        if typ in (1,8):
            poly(iron[4],9,10,12,12,15,11,19,12,22,10,19,16,15,19,11,16,edge=iron[2])
            line(white,11,12,14,16)
            line(white,18,12,17,16)
    else:
        line(h[3],9,6,10,10,14,13)
        line(h[3],19,8,21,10,20,12)
    if hero or typ in (0,1,2,4,5,8,9):
        poly(h[2],cx-8,6,cx-6,2,cx-3,1,cx,0,cx+5,2,cx+8,5,cx+5,7,cx+3,5,cx,7,cx-1,5,cx-5,8,cx-5,5,cx-7,7)
        line(h[3],cx-6,5,cx-4,3,cx,2,cx+4,3)
        line(h[4],cx-4,4,cx-2,3)
        dot(cx+2,3,h[4])
        if hero:
            line(p[1],cx-8,5,cx-4,4)
            line(p[5],cx-8,4,cx-5,3)
            poly(iron[5],cx-7,5,cx-11,1,cx-10,6,cx-7,8,edge=iron[1])
            dot(cx-9,4,white)
    if typ in (3,6,7,9):
        poly(p[3],7,6,9,2,15,0,22,3,23,6,edge=p[0])
        box(5,5,25,7,p[4],p[0]);bead(15,6,2,2,sun)
    if typ==2:line(C['red'][3],8,6,22,6,w=2)
    if typ==4:bead(15,4,3,2,C['sky'])
    if typ==0:
        box(6,4,25,6,hair[4],hair[1]);box(9,1,21,4,hair[3],hair[1])
    if typ==9:
        bead(25,21,5,6,C['gold']);box(22,15,28,17,sun[4],hair[1])
        plus(25,21,sun[5])
for face in range(4):
    for step in range(3):
        citizen(-1,face,step)
        save(f'hero{face}{step}',flip=face==3)
for i in range(10):
    citizen(i);save('n'+str(i) if i<9 else 'vendor')

def slime(p,z,j,pose):
    mid=16
    top=8+pose*2
    left=5-pose
    right=26+pose
    lower=25
    oval(left,top,right,lower,p[2],p[0])
    oval(left+1,top+1,right-1,lower-1,p[3])
    oval(left+2,top+1,right-3,lower-3,p[4])
    line(p[5],left+4,top+4,left+7,top+2,left+10,top+2)
    line(p[1],left+5,lower-1,mid+6,lower-1)
    for x in [13,20]:
        oval(x-3,top+4,x+2,top+10,white,p[3])
        box(x,top+6,x+1,top+8,p[0])
        dot(x,top+6,white)
    if j:line(p[1],14,top+11,16,top+12,18,top+11)
    if z==1:
        poly(C['mint'][3],15,top+1,10,top-4,13,top-4,16,top,19,top-5,22,top-4,edge=C['mint'][0])
    if z==2:
        box(7,top+2,24,top+4,iron[3],iron[0])
        for x in (9,15,21):dot(x,top+3,white)
    if z==3:
        for x in [8,22]:poly(p[3],x-1,top+4,x,top-3,x+4,top+2,edge=p[1])
    if z==4:
        poly(sun[3],9,top-3,13,top,16,top-5,19,top,22,top-3,21,top+2,10,top+2,edge=sun[0])
        dot(16,top,sun[5])

def bat(p,pose,moth=False):
    for side in [-1,1]:
        def wing(*points):
            return [(15+(1 if side==1 else 0)+side*x,y) for x,y in points]
        points=[(2,14),(6,12),(10,4+pose*6),(14,10+pose*6),(15,20+pose*7),(11,17+pose*7),(8,20+pose*5),(5,17+pose*5),(2,19)]
        if moth:points=[(2,15),(8,5+pose*5),(14,4+pose*5),(15,13+pose*3),(11,17),(14,22+pose*3),(10,26+pose*2),(4,22)]
        d.polygon(wing(*points),fill=p[2],outline=p[0])
        d.line(wing((3,15),(8,12+pose*4),(10,7+pose*6),(13,12+pose*6)),fill=p[4],width=2)
        d.line(wing((10,8+pose*6),(11,16+pose*6)),fill=p[1])
        d.line(wing((7,13+pose*5),(8,18+pose*5)),fill=p[4])
        if moth:d.ellipse((16+side*10-2,10+pose*4,16+side*10+2,14+pose*4),sun[4])
    bead(15,16,5,7,p)
    for x in (11,19):poly(p[3],x-1,14,x,8,x+3,13,edge=p[0])
    box(12,14,18,17,p[1])
    for x in (13,17):box(x,15,x+1,16,'#fff6bc');dot(x+1,16,'#dd3745')
    for x in (13,17):line(white,x,18,x,19)

def skeleton(p,z,pose):
    bone=C['bone']
    for x in [11,20]:
        line(bone[1],x,21,x-1,26,x,29,w=5)
        line(bone[4],x,22,x-1,26,x,28,w=3)
        oval(x-3,27,x+3,30,bone[4],bone[0])
    oval(9,18,22,24,bone[3],bone[0])
    oval(10,11,21,21,ink)
    line(bone[4],16,12,16,21,w=2)
    for y in [14,17,20]:
        line(bone[3],9,y-1,11,y,20,y,22,y-1,w=2)
        line(bone[5],12,y,19,y)
    for x,dx in [(8,-3),(23,3)]:
        line(bone[1],x,14,x+dx,19,x+dx,23-pose*2,w=5)
        line(bone[4],x,14,x+dx,19,x+dx,22-pose*2,w=3)
        bead(x,14,3,3,bone);bead(x+dx,23-pose*2,2,3,bone)
    oval(8,1,22,11,bone[4],bone[0])
    box(11,8,19,12,bone[4],bone[0])
    oval(10,2,20,8,bone[5])
    for x in (11,17):oval(x,5,x+3,8,ink)
    dot(15,9,ink)
    for x in [13,15,17]:line(bone[1],x,11,x,12)
    if z:
        box(8,2,22,4,p[3],p[0]);bead(15,3,2,2,sun)
        if z>1:bead(25,19,6,7,p);plus(25,18,sun[4])
    if z>=2:
        line(iron[3],3,6,4,23,w=3)
        line(sun[3],1,20,7,20,w=2)

def eye(p,pose):
    for x in range(5,29,7):
        line(p[1],x,15,x-2,24+pose,x+2,29-pose,w=3)
        line(p[4],x,16,x-2,24+pose,x+2,29-pose)
    bead(16,14,13,11,p)
    oval(6,8+pose*2,26,20-pose,iron[5],p[0])
    bead(16,14,6,6-pose,C['rose'])
    oval(14,10+pose,18,18-pose,ink)
    plus(14,12,white)
def ghost(p,pose):
    oval(6,3,25,21,p[2],p[0])
    oval(7,4,23,20,p[4])
    poly(p[3],6,14,2,25,7,23,8,28-pose,14,24,17,29,21,23,27,26,25,15)
    oval(9,8,22,17,p[0])
    for x in (11,18):box(x,11,x+2,14,white)
    for x in [4,27]:bead(x,16+pose*3,3,4,p)
def wolf(p,pose):
    for x in (6,24):
        bead(x,23-pose*2,5,6,p)
        for u in range(3):line(iron[5],x-2+u*2,26-pose*2,x-2+u*2,28-pose*2)
        poly(p[3],x-3,11,x-2,1,x+5,10,edge=p[0])
    bead(15,15,12,10,p)
    oval(9,15,22,24,p[5],p[1])
    oval(12,15,18,18,ink)
    line(ink,15,18,15,21)
    for x,dx in [(8,4),(22,-4)]:
        line(p[0],x,10,x+dx,13,w=3)
        dot(x,11,sun[4])
        line(white,x+dx,21,x+dx,24)

def heavy(p,pose,boss=False,wing=False):
    for s in (-1,1):
        x=15+5*s
        bead(x,25,4,5,p)
        box(x-4,27,x+4,30,p[2],p[0])
        line(p[4],x-3,28,x+3,28)
        if wing:
            poly(p[1],x,14,x+9*s,0,x+10*s,22,x+5*s,19,x,22,edge=p[0])
            line(p[4],x+8*s,4,x+3*s,14,x+8*s,18)
    bead(15,17,9,9,p)
    for y in (17,20,23):
        line(p[1],9,y-2,15,y,21,y-2,w=2)
        line(p[4],10,y-3,15,y-1,20,y-3)
    for s in (-1,1):
        x=15+10*s
        bead(x,18,4,6,p)
        bead(x,22-pose*2,4,4,p)
        bead(x,13,5,4,p)
        line(p[5],x-3,15,x+3,15)
    bead(15,8,8,7,p)
    box(8,7,22,10,p[0])
    for x in (11,17):
        box(x,8,x+2,9,sun[4]);dot(x,8,white)
    box(14,5,16,12,p[2]);line(p[5],14,5,14,11)
    if boss:
        for x,dx in [(9,-5),(21,5)]:
            poly(sun[3],x,9,x+dx,5,x+dx,0,x,4,x-dx,5,edge=sun[0])
        bead(15,4,3,3,C['red'])
        bead(15,19,3,4,sun)
        plus(15,18,white)

def mage(p,pose,boss):
    poly(p[2],5,29,10,9,22,9,29,28,23,26,19,30,13,27,edge=p[0])
    poly(p[3],11,14,16,14,14,26,8,26)
    for x in (7,24):bead(x,17+pose,5,6,p)
    line(p[1],17,11,17,27,w=3);line(sun[3],16,14,16,27)
    bead(16,8,9,8,p)
    oval(9,6,23,14,p[0])
    for x in (12,19):line(sun[5],x,9,x+1,10,w=2)
    line(sun[2],9,14,16,17,23,14)
    bead(16,17,2,2,sun)
    if boss:
        poly(sun[3],8,0,12,4,16,0,20,4,24,0,23,7,9,7,edge=sun[1])
        oval(14,3,18,7,C['rose'][3],p[0])
    else:
        poly(p[2],4,7,10,4,16,0,22,1,22,5,28,7,edge=p[0])
        line(p[5],8,6,19,4)
    line(hair[0],4,6+pose,4,29,w=3);line(hair[3],4,6+pose,4,29)
    bead(4,6+pose,4,4,sun);bead(4,6+pose,2,2,C['red'])

schemes=[
    'mint rose blue iron jade blue red umber sun lilac iron mint red gold lilac',
    'blue sun jade sky leaf jade lilac blue red sky mint lilac jade sky jade',
    'iron umber red red gold red sun hair red umber umber sun blue red iron',
    'lilac iron blue lilac rose lilac jade lilac mint bone lilac blue lilac lilac blue',
    'gold sky iron gold lilac sun blue red blue jade night iron gold jade red wine'
]
def monster(k,pose):
    z=int(k[1])
    j="0123456789xuvzqZ".index(k[2])
    p=C[schemes[z].split()[j]]
    reset()
    if j<=1:slime(p,z,j,pose)
    if j in (2,8):bat(p,pose,j==8)
    if j==3:skeleton(p,z,pose)
    if j==4:eye(p,pose)
    if j==5:heavy(p,pose)
    if j==6:ghost(p,pose)
    if j==7:wolf(p,pose)
    if j==9:mage(p,pose,False)
    if j==10:
        heavy(p,pose)
        for x in (5,24):box(x-3,14,x+3,22,p[2],p[0]);line(p[4],x-2,15,x+1,15)
        box(9,3,21,6,p[1]);line(p[4],10,4,21,4)
    if j==11:
        heavy(p,pose,True)
        bead(24,20,6,7,p);plus(24,20,sun[5])
    if j==12:heavy(p,pose,True,True)
    if j==13:mage(p,pose,True)
    if j==14:
        ghost(p,pose)
        for x in (6,25):
            line(sun[3],x,7,x-2,13,x,20)
            bead(x,10+pose*4,3,3,sun)
        bead(15,4,3,4,p)
    if j==15:
        heavy(p,pose,True,True)
        bead(16,18,6,6,C['gold']);bead(16,18,5,5,C['jade'])
        line(white,16,14,16,18,19,20,w=2)
        for x in [3,27]:plus(x,8+pose*4,sun[4])
    save(k)
foes=['e'+k for k in json.load(open("data/world.json",encoding='utf-8'))['foes']]
for k in foes:monster(k,0)
assert set(xy)==drawn, set(xy)-drawn
atlas.save('assets/stone.png')
x,y=xy['hero00']
atlas.crop((x,y,x+32,y+32)).save('assets/stone.ico',sizes=[(32,32)])
for k in foes:monster(k,1)
atlas.crop((0,0,512,160)).save('assets/stone-motion.png')
with open('assets/stone.json','w',newline='\n') as f:
    json.dump(xy,f,indent=1)
