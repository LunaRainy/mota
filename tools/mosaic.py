"""Pack 40 px game cells from the supplied 845 x 601 reference and the game's own animation frames.
The gameplay HUD, cost overlays and grid are rendered live. No fullscreen image is used.
Run from the project root with the reference path as the only argument. The packed atlas
is checked in so ordinary builds do not need the source image or Pillow.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps, ImageEnhance
import sys, json, colorsys

src = Image.open(sys.argv[1]).convert('RGBA')
if src.size != (845, 601):
    raise ValueError('Expected 845x601 layout')
folder = Path('assets')
base = json.loads((folder / 'stone.json').read_text())
sheet, motion = [Image.open(folder / name).convert('RGBA') for name in ('stone.png','stone-motion.png')]
cells = {}
N = 40

def sample(x, y):
    return src.crop((x, y, x + N, y + N))

def square(col, row):
    return sample(254 + col * 40, 36 + row * 40)

def isolate(tile, box=(0,0,40,40), mask=None):
    out = Image.new('RGBA', (N,N))
    for x in range(box[0], box[2]):
        for y in range(box[1], box[3]):
            if mask and mask(x,y):
                continue
            r,g,b,a = tile.getpixel((x,y))
            if max(r,g,b)-min(r,g,b)>10 or max(r,g,b)>117 or max(r,g,b)<31:
                out.putpixel((x,y),(r,g,b,a))
    return out

def colorize(tile, hue, sat=1., grey=False):
    out = tile.copy()
    for x in range(N):
        for y in range(N):
            r,g,b,a = tile.getpixel((x,y))
            h,s,v = colorsys.rgb_to_hsv(r/255,g/255,b/255)
            if a and (s > .085 or (grey and s>.028)):
                c = colorsys.hsv_to_rgb(hue/360,min(1,s*sat),v)
                out.putpixel((x,y),tuple(round(i*255) for i in c)+(a,))
    return out

# Center within the unoccupied lower landing. Four antialiased corner pixels
# have a slight tint where the adjoining masonry meets the flagstones.
flagstones = sample(495,437)
assert sum(max(p[:3])-min(p[:3])>3 for p in flagstones.getdata()) <= 4
floor = ImageOps.grayscale(flagstones).convert('RGBA')
floor.save(folder/'cobble.png')
cells['paving'] = floor
cells['rim'] = square(2,0)
for z,h in enumerate((None,191,17,275,226)):
    tile = square(2,2)
    cells['brick'+str(z)] = tile if h is None else colorize(tile,h,[1,.62,1.18,.54,.52][z])
for k,x,y in [('>',1,1),('<',6,11),('Y',4,3),('h',1,3),('H',2,11),
              ('y',3,10),('b',3,7),('a',3,4),('d',1,7)]:
    cells[k] = isolate(square(x,y))
for k,original,hue in [('B','Y',225),('R','Y',354),('K','Y',157),('r','y',354),('k','y',157)]:
    cells[k] = colorize(cells[original],hue,1.52)

# Layer masks keep the combat text out of the sprites, even when damage is disabled.
for key,col,row,box,cut in [
        ('0',4,1,(6,10,35,35),18),('1',5,1,(6,10,35,35),18),
        ('2',9,6,(7,3,36,35),27),('3',3,3,(2,1,38,39),26),
        ('4',9,5,(3,11,37,34),27),('x',7,6,(1,1,39,39),26),
        ('9',10,10,(3,3,39,39),27),('8',2,9,(1,2,39,39),27)]:
    unit = isolate(square(col,row),box,lambda x,y:(x<cut and y>=27) or (key in ("2","x","9","8","3","4") and y<=4 and (x<11 or x>=30)) or (key=="2" and y<9 and x<14))
    # Fill the covered edges with the corresponding pixels on the other side.
    for x in range(20):
        for y in range(28,40):
            if not unit.getpixel((x,y))[3]:
                unit.putpixel((x,y),unit.getpixel((39-x,y)))
    brush=ImageDraw.Draw(unit)
    if key in ('3','8'):
        for x in (13,24):
            brush.rectangle((x,26,x+2,36),fill='#898787')
            brush.line((x+1,26,x+1,34),fill='#f1e9dd',width=2)
            brush.rectangle((x-1,35,x+3,37),fill='#d6cfcc')
    if key in ('4','x'):
        brush.ellipse((14, 13 if key=='4' else 4, 25, 22 if key=='4' else 14),fill='#575167')
        brush.ellipse((16, 14 if key=='4' else 6, 23, 21 if key=='4' else 13),fill='#c3c2e0')
        brush.rectangle((19, 15 if key=='4' else 7,20,20 if key=='4' else 12),fill='#df3852')
    cells['e0'+key] = unit

for z in range(1,5):
    for key,hues in {'0':[213,218,273,42],'1':[47,21,217,193],'2':[197,12,229,270],
                     '4':[150,22,351,259],'x':[155,22,292,196],'3':[209,18,270,51]}.items():
        cells['e'+str(z)+key] = colorize(cells['e0'+key],hues[z-1],1.6,True)

# Four directions and three walking frames, with a matching tunic and hair.
boy = isolate(sample(535,75),(8,0,33,40))
for direction in range(4):
    for step in range(3):
        hero = boy.copy()
        draw = ImageDraw.Draw(hero)
        if direction in (0,2):
            if direction==0:
                draw.rectangle((14,10,25,14),fill='#ecc198')
                for x in (16,22):
                    draw.rectangle((x,10,x+1,12),fill='#644432')
                    draw.point((x,10),fill='#fff4d1')
                draw.line((19,14,21,14),fill='#bc745c')
                draw.rectangle((14,18,16,26),fill='#ece9f8')
                draw.rectangle((23,18,25,26),fill='#ece9f8')
                draw.line((18,18,22,18),fill='#f1c392',width=2)
                draw.line((20,21,20,26),fill='#cb952a',width=2)
            else:
                draw.rectangle((12,8,27,14),fill='#925632')
                draw.rectangle((14,13,25,15),fill='#704329')
                for x in (13,17,23,26):
                    draw.line((x,7,x-1,13),fill='#af7249',width=2)
                draw.rectangle((13,19,26,26),fill='#9796cd')
                draw.line((16,19,16,25),fill='#b6b6e5',width=2)
            for x in (11,26):
                draw.rectangle((x,22,x+2,29),fill='#cbcff3')
                draw.rectangle((x,29,x+2,31),fill='#edbe98')
        if step:
            legs = hero.crop((12,32,29,40))
            draw.rectangle((11,32,29,39),fill=(0,0,0,0))
            for i in (0,1):
                leg=legs.crop((8*i,0,8*i+8,8))
                hero.paste(leg,(12+i*8+(i*2-1)*2,32-(3 if step-1==i else 0)),leg)
        if direction==1:
            hero=ImageOps.mirror(hero)
        cells[f'hero{direction}{step}'] = hero

for i,key in enumerate(['floor','star','hp','sword','shield','g','scroll']):
    cells[key] = isolate(sample(93,[61,104,148,192,236,280,324][i]-20),(3,2,37,38))
for i,key in enumerate(['book','fly','bag','save','load','gear']):
    cells[key]=isolate(sample([100,147,195][i%3], [412,459][i//3]))
cells['fly']=ImageEnhance.Brightness(cells['fly']).enhance(1.55)

# Blend original sprites into the same palette and retain their two-frame motion.
for key,(x,y) in base.items():
    if key in cells or key.startswith(('wall','floor')):
        continue
    for suffix,layer in [('',sheet),('~',motion)] if key.startswith('e') else [('',sheet)]:
        tile=layer.crop((x,y,x+32,y+32)).resize((40,40),Image.Resampling.BILINEAR)
        tile=ImageEnhance.Color(tile).enhance(.78)
        tile=ImageEnhance.Contrast(tile).enhance(.84)
        cells[key+suffix]=ImageEnhance.Brightness(tile).enhance(1.1)
coords={}
atlas=Image.new('RGBA',(16*N,((len(cells)+15)//16)*N))
for i,(name,tile) in enumerate(cells.items()):
    xy=(i%16*N,i//16*N)
    coords[name]=xy
    atlas.paste(tile,xy)
atlas.save(folder/'mosaic.png',optimize=True)
(folder / 'mosaic.json').write_text(json.dumps(coords,indent=2)+'\n')
