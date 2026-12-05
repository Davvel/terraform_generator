"""Generate individual game sprites and their atlas from the approved starter art."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import json, math, random

root = Path(__file__).resolve().parents[1]
out = root / 'assets/tiles'
ids = json.loads((out/'ids.json').read_text())
size = 128
overlays = {63,64,*range(67,101)}
joins = {'STRAIGHT':'WE','CORNER':'WS','T_JUNCTION':'WES','CROSSROADS':'NWES',
         'CROSS':'NWES','END':'W','OPENING':'WE','GATE':'WE'}
ends = {'N':(64,-3),'E':(131,64),'S':(64,131),'W':(-3,64)}

def texture(name):
    return Image.open(root/f'tools/tile-source/{name}.webp').convert('RGB').resize((size,size),Image.Resampling.LANCZOS)

grass,straight,corner,ripe_bush = map(texture,('grass','straight','corner','berries'))
bush=ripe_bush.copy()
ripe_overlay=Image.new('RGBA',(size,size))
for y in range(size):
    for x in range(size):
        red,green,blue=ripe_bush.getpixel((x,y))
        if red>green*1.25 and red>blue*1.1 and red>45:
            bush.putpixel((x,y),(max(25,green),max(51,int(red*.66)),max(19,blue//2)))
            ripe_overlay.putpixel((x,y),(red,green,blue,255))


def oval(d,x,y,rx,ry,c,edge=None,w=1):
    d.ellipse((x-rx,y-ry,x+rx,y+ry),c,edge,w)

def tint(color,amount):
    return tuple(max(0,min(255,c+amount)) for c in color)

def surface(color,r):
    im=Image.new('RGB',(size,size),color)
    d=ImageDraw.Draw(im)
    for _ in range(1250):
        x,y=r.randrange(size),r.randrange(size)
        oval(d,x,y,r.randint(0,2),r.randint(0,1),tint(color,r.randint(-19,19)))
    return im

def water(r):
    im=surface((49,112,111),r)
    d=ImageDraw.Draw(im)
    for _ in range(45):
        x,y=r.randrange(size),r.randrange(size)
        d.arc((x,y,x+r.randint(10,25),y+5),14,155,'#66a29a')
    return im

def mask_join(exits,width):
    im=Image.new('L',(size,size))
    d=ImageDraw.Draw(im)
    oval(d,64,64,width//2,width//2,255)
    for side in exits: d.line(((64,64),ends[side]),255,width)
    return im

def trail(im,exits,width,color,r):
    im.paste('#737d42',(0,0),mask_join(exits,width+6))
    im.paste(surface(color,r),(0,0),mask_join(exits,width))

def crown(d,r,x,y,rad):
    oval(d,x+4,y+5,rad,rad*.86,'#314a26')
    oval(d,x,y,rad,rad*.87,'#346224','#22421f',2)
    for _ in range(48):
        a=r.random()*math.tau
        dist=math.sqrt(r.random())*rad*.82
        xx=x+math.cos(a)*dist
        yy=y+math.sin(a)*dist*.8
        k=r.uniform(2,max(3,rad*.25))
        c=tint((79,132,40),r.randint(-30,32))
        oval(d,xx,yy,k,k*.8,c)
        d.arc((xx-k,yy-k,xx+k,yy+k),190,285,tint(c,32))

def berries(d,r,x,y,n,spread,green=False,s=4):
    pts=[]
    for i in range(n):
        rad=spread*math.sqrt(i/max(n,1))
        pts.append((x+math.cos(i*2.4)*rad+r.uniform(-1,1),y+math.sin(i*2.4)*rad*.73))
    for xx,yy in sorted(pts,key=lambda p:p[1]):
        oval(d,xx,yy,s,s*.88,'#78982f' if green else '#b81736','#445821' if green else '#6e1228')
        oval(d,xx-1,yy-1,s*.45,s*.33,'#c4d96b' if green else '#f46675')

def rocks(d,r,n,range_,scale=1):
    for _ in range(n):
        x,y=64+r.randint(-range_,range_),64+r.randint(-range_,range_)
        v=r.randint(4,8)*scale
        pts=[(x+math.cos(a*math.tau/6)*v*r.uniform(.8,1.1),y+math.sin(a*math.tau/6)*v*.78) for a in range(6)]
        d.polygon(pts,r.choice(['#868675','#a5a08c','#b6ad92']), '#5a6050')
        d.line(pts[3:6],'#d2c9ac')

def platform(d,key):
    safe=key.startswith('SAFE')
    stone='STONE' in key or key=='SAFE_PLATFORM'
    oval(d,68,69,32,31,'#334226')
    oval(d,64,64,31,31,'#77786e' if stone else '#805337','#393e31',2)
    oval(d,64,64,26,26,'#aaa58e' if stone else '#bd8d55','#d7c49c',2)
    for dy in [-15,-7,7,15]:
        dx=math.sqrt(24**2-dy**2)
        d.line((64-dx,64+dy,64+dx,64+dy),'#807f72' if stone else '#7e5330')
    if safe:
        oval(d,64,64,28,28,None,'#b7d4ca',2)
        d.polygon([(64,51),(77,64),(64,77),(51,64)],'#5d7e76','#dae7d7')
    else:
        d.polygon([(64,48),(77,62),(71,62),(71,77),(57,77),(57,62),(51,62)],'#ebd4a0','#73664c')

    if key in ('START_PLATFORM','SAFE_PLATFORM'):
        for x,y in [(47,47),(81,47),(47,81),(81,81)]:oval(d,x,y,2,2,'#efe0ad')

def art(k,i):
    r=random.Random(i*8159)
    im=Image.new('RGBA',(size,size)) if i in overlays else grass.copy()
    d=ImageDraw.Draw(im)
    fixed={'GRASS_PLAIN':grass,'PATH_STRAIGHT':straight,'PATH_CORNER':corner,'BERRY_BUSH':bush,'BUSH_BERRIES_RIPE_MOST':ripe_overlay}
    if k in fixed: return fixed[k].copy()
    if k=='GRASS_FLOWERS':
        for _ in range(35):
            x,y=r.randint(7,121),r.randint(7,121)
            oval(d,x,y,2,2,r.choice(['#e4e6b5','#d7a4be','#e9c66c']))
    elif k in ('GRASS_WORN','DIRT_CLEARING'):
        mask=Image.new('L',(size,size))
        oval(ImageDraw.Draw(mask),64,64,48,38,195 if k=='GRASS_WORN' else 255)
        im.paste(surface((166,131,75),r),(0,0),mask.filter(ImageFilter.GaussianBlur(2)))
    elif k.startswith(('PATH_','ROAD_')):
        kind=k.split('_',1)[1]
        if kind=='TO_PATH':
            trail(im,'WE',43,(194,173,128),r)
            m=Image.new('L',(size,size));ImageDraw.Draw(m).polygon([(50,43),(128,47),(128,81),(50,85)],255)
            im.paste(surface((218,165,94),r),(0,0),m)
        else:
            road=k.startswith('ROAD')
            trail(im,joins[kind],43 if road else 34,(194,173,128) if road else (218,165,94),r)
    elif k.startswith(('FENCE_','HEDGE_')):
        kind=k.split('_',1)[1]
        for side in joins[kind]:
            x,y=ends[side]
            start=.20 if kind in ('OPENING','GATE') else 0
            x0,y0=64+(x-64)*start,64+(y-64)*start
            if k.startswith('FENCE'):
                d.line((x0+2,y0+3,x+2,y+3),'#684829',8)
                d.line((x0,y0,x,y),'#ac7f4b',5)
                for j in range(1 if start else 0,7):
                    xx=x0+(x-x0)*j/6; yy=y0+(y-y0)*j/6
                    d.rounded_rectangle((xx-2,yy-5,xx+2,yy+5),1,'#e1ba7a','#745637')
            else:
                for j in range(8): crown(d,r,x0+(x-x0)*j/7,y0+(y-y0)*j/7,8)
        if kind=='GATE': d.line((55,64,72,49),'#c89b5b',5)
    elif k=='LAKE_WATER': return water(r)
    elif k=='POOL_SMALL' or k.startswith('LAKE_SHORE_'):
        m=Image.new('L',(size,size)); md=ImageDraw.Draw(m)
        if k.endswith('STRAIGHT'): md.polygon([(0,64),(24,62),(54,66),(86,62),(128,64),(128,128),(0,128)],255)
        elif k.endswith('OUTER_CORNER'):
            md.rectangle((64,0,128,128),255); md.rectangle((0,64,128,128),255)
            md.pieslice((44,44,84,84),180,270,255)
        elif k.endswith('INNER_CORNER'): md.polygon([(64,128),(68,101),(78,84),(103,68),(128,64),(128,128)],255)
        else: oval(md,64,64,45,38,255)
        im.paste('#b8a771',(0,0),m.filter(ImageFilter.MaxFilter(9)))
        im.paste(water(r),(0,0),m)
    elif k.startswith('BRIDGE_'):
        approach='APPROACH' in k
        if approach:
            trail(im,'W',34,(218,165,94),r)
            im.paste(water(r).crop((64,0,128,128)),(64,0))
        else: im.paste(water(r))
        stone='STONE' in k
        spans=[(0,46),(82,128)] if 'BROKEN' in k else [(53 if approach else 0,128)]
        for a,b in spans:
            d.rectangle((a,44,b,84),'#54483a')
            for x in range(a,b,8):
                d.rectangle((x,49,min(x+6,b),79),tint((163,155,132) if stone else (173,122,72),r.randint(-17,17)))
                d.line((x,49,min(x+6,b),49),'#d0b894')
            for y in (46,82): d.line((a,y,b,y),'#c0bba9' if stone else '#8b5937',3)
    elif k=='TREE_SINGLE': crown(d,r,63,59,39)
    elif k=='TREE_CLUSTER':
        for x,y,rad in [(36,41,23),(79,37,25),(91,76,23),(46,84,29)]: crown(d,r,x,y,rad)
    elif k in ('BOULDER_CLUSTER','RESOURCE_PILE','STONES_SCATTERED'):
        rocks(d,r,6 if k=='BOULDER_CLUSTER' else 11,24 if k=='BOULDER_CLUSTER' else 17,2 if k=='BOULDER_CLUSTER' else 1)
    elif k=='FALLEN_LOG':
        d.rounded_rectangle((21,49,103,78),10,'#724d2d','#4d3726',3)
        for y in range(53,76,4): d.line((32,y,94,y+r.randint(-3,3)),'#9b7041',2)
        oval(d,98,63,8,13,'#c5985e','#6d492e',2); oval(d,98,63,4,8,None,'#866039')
    elif k in ('CABIN_WOOD','SUPPLY_SHED','CAMP_TENT'):
        w,h={'CABIN_WOOD':(39,30),'SUPPLY_SHED':(26,22),'CAMP_TENT':(30,24)}[k]
        tent=k=='CAMP_TENT'
        d.rectangle((69-w,69-h,69+w,69+h),'#374728')
        d.rectangle((64-w,64-h,64+w,64+h),'#697451' if tent else '#7d5031','#493b2d',2)
        d.polygon([(64-w,64-h),(64,60-h),(64,64+h),(64-w,64+h)],'#c4b887' if tent else '#ac7849')
        for y in range(65-h,64+h,5): d.line((65-w,y,63+w,y),'#797150' if tent else '#714d34')
        d.line((64,60-h,64,64+h),'#d7c098',3)
        d.rectangle((56,63+h,72,71+h),'#3c3024','#ba9e72')
        if not tent: d.rectangle((76,68-h,86,80-h),'#5f574a','#c7b796',2)
    elif k=='WELL_STONE':
        oval(d,67,68,26,26,'#35502b');oval(d,64,64,25,25,'#aba78c','#736b59',3)
        oval(d,64,64,16,16,'#24494a','#e0d9b6',3)
        for j in range(12):
            a=j*math.tau/12
            d.line((64+18*math.cos(a),64+18*math.sin(a),64+24*math.cos(a),64+24*math.sin(a)),'#777260',2)
    elif 'PLATFORM' in k and i not in overlays: platform(d,k)
    elif k.startswith('CLEARING_'):
        kind=k.removeprefix('CLEARING_')
        colors={'GRASS_WIDE':(107,142,56),'DIRT_WIDE':(166,131,75),'FARMYARD':(144,125,70),'STONE_COURTYARD':(153,154,127),
                'FOREST_POCKET':(102,131,58),'LAKESIDE':(160,150,111),'DRONE_PAD':(113,148,65),
                'EDGE_STRAIGHT':(107,142,56),'EDGE_CORNER':(107,142,56),'PATH_ENTRY':(107,142,56)}
        floor=surface(colors[kind],r)
        if kind=='EDGE_STRAIGHT': im.paste(floor.crop((0,0,128,65)),(0,0))
        elif kind=='EDGE_CORNER': im.paste(floor.crop((0,0,65,65)),(0,0))
        else:
            im=floor; d=ImageDraw.Draw(im)
            if kind=='FOREST_POCKET':
                for x,y in [(15,19),(25,12),(104,110),(116,98)]: crown(d,r,x,y,11)
            if kind=='DRONE_PAD':
                oval(d,64,64,28,28,None,'#e4dca6',3)
                for x in [57,71]: d.line((x,54,x,74),'#eee6ba',3)
                d.line((57,64,71,64),'#eee6ba',3)
            if kind=='PATH_ENTRY': d.polygon([(0,47),(29,47),(83,27),(83,101),(29,81),(0,81)],'#d6ab66')
            if kind=='STONE_COURTYARD':
                for y in range(0,128,16):
                    d.line((0,y,128,y),'#777a67')
                    for x in range((y%32)//2,128,23): d.line((x,y,x,y+16),'#777a67')
            if kind=='FARMYARD':
                for y in [55,73]: d.line((0,y,128,y+7),'#877544',3)
    elif k in ('START_POSITION_MARKER','START_PLAYER_COLOUR','SAFE_PLATFORM_GLOW','SAFE_PLATFORM_OCCUPIED','DRONE_PICKUP_MARKER'):
        c={'START_POSITION_MARKER':'#f4d28f','START_PLAYER_COLOUR':'#65b9f1','SAFE_PLATFORM_GLOW':'#befc89','SAFE_PLATFORM_OCCUPIED':'#edb75f','DRONE_PICKUP_MARKER':'#f6ead1'}[k]
        oval(d,64,64,27,27,None,c,3)
        if 'MARKER' in k:
            d.line((53,64,75,64),c,3);d.line((64,53,64,75),c,3)
        if k=='SAFE_PLATFORM_OCCUPIED': d.rectangle((57,62,71,73),c);d.arc((58,54,70,67),180,360,c,2)
        if k=='SAFE_PLATFORM_GLOW': oval(d,64,64,31,31,None,(182,253,118,90),3)
    elif k.startswith('BERRIES_'):
        if 'TRAIL' in k:
            for x in range(40,90,7): berries(d,r,x,64+r.randint(-8,8),1,0,s=3)
        else:
            n,spread={'FEW':(5,9),'MORE':(14,17),'MOST':(32,23)}[k.rsplit('_',1)[1]]
            if n>5: oval(d,65,67,spread,spread*.62,(29,22,18,95))
            berries(d,r,64,64,n,spread)
    elif k.startswith('BUSH_BERRIES_'):
        count={'GREEN':12,'FEW':6,'MORE':15,'MOST':27}[k.rsplit('_',1)[1]]
        for x,y in [(49,55),(69,70),(82,48)]: berries(d,r,x,y,count//3,8,'GREEN' in k,3)
    elif k.startswith('BASKET_'):
        oval(d,64,64,18,14,'#805e3b','#d3a56a',3)
        for j in [3,6,9]: oval(d,64,64,18-j,14-j,None,'#b38858')
        if k=='BASKET_FULL': berries(d,r,64,64,14,12,s=3)
        d.arc((53,50,75,72),180,350,'#e1bc80',3)
    elif k.startswith('HOLE_'):
        rx,ry=(24,18) if k=='HOLE_02' else (21,14)
        oval(d,64,64,rx,ry,'#9b7147','#6c4a2d',2)
        oval(d,64,64,rx-5,ry-4,'#a97a4e' if k=='HOLE_FILLED' else '#30251b')
        for j in range(14):
            a=r.random()*math.tau
            oval(d,64+math.cos(a)*(rx-2),64+math.sin(a)*(ry-2),r.randint(1,3),1,'#c09664')
        if k=='HOLE_02':d.line((49,61,64,65,71,61),'#67482c',2)
    elif k.startswith('LOOSE_DIRT'):
        rx=14 if k.endswith('FEW') else 23
        oval(d,64,64,rx,rx*.57,'#9b7549','#6e5233')
        for j in range(rx*3):
            a=r.random()*math.tau;f=r.random()
            oval(d,64+math.cos(a)*rx*f,64+math.sin(a)*rx*.53*f,1,1,r.choice(['#c79a65','#715533']))
    elif k in ('SPADE_PICKUP','HOE_PICKUP'):
        d.line((43,80,81,44),'#745238',6);d.line((44,78,79,44),'#cead73',3)
        if k=='SPADE_PICKUP':d.polygon([(38,76),(48,86),(37,96),(30,94),(28,87)],'#aab3af','#565f5c')
        else:d.line((33,71,49,88),'#b2b9ae',5)
        d.arc((74,34,90,50),202,438,'#b28851',4)
    elif k=='WHEELBARROW_EMPTY':
        d.line((43,77,32,89),'#9e7447',4);d.line((48,82,40,95),'#9e7447',4)
        oval(d,84,52,9,7,'#4e4b40','#292b26',2)
        d.polygon([(42,73),(55,48),(83,51),(86,63),(60,84)],'#7b9b8a','#3e6356',3)
        d.polygon([(47,71),(57,53),(79,55),(78,63),(59,79)],'#466855')
    elif k.startswith('WHEELBARROW_BERRIES_'):
        berries(d,r,63,64,{'FEW':5,'MORE':13,'MOST':23}[k.rsplit('_',1)[1]],13,s=3)
    elif k in ('PUDDLE_SMALL','MUD_PATCH'):
        oval(d,64,64,22,12,'#708e83' if k=='PUDDLE_SMALL' else '#826344','#9c8866',2)
        if k=='PUDDLE_SMALL':d.arc((50,57,79,71),200,327,'#bfcbad',2)
    elif k=='WHEEL_RUTS':
        for y in (55,73): d.line((15,y,108,y+4),'#957746',4)
    elif k in ('BRANCH_FALLEN','STICKS_FEW','STICKS_BUNDLE'):
        n={'BRANCH_FALLEN':1,'STICKS_FEW':3,'STICKS_BUNDLE':7}[k]
        for j in range(n):
            x=37+r.randint(0,16); y=58+j*3+r.randint(-3,3)
            d.line((x,y,93-r.randint(0,13),y-13), '#725034',5)
            d.line((x,y-1,90,y-14),'#b08956')
        if n==1: d.line((59,53,73,71),'#725034',4)
        if n==7: d.arc((54,48,73,80),20,318,'#dcba7b',3)
    elif k=='LEAVES_SCATTERED':
        for _ in range(15):
            x,y=r.randint(42,86),r.randint(44,84)
            d.polygon([(x-3,y+1),(x,y-4),(x+4,y-2),(x+2,y+3)],r.choice(['#b7793c','#cb9748','#8e6531']))
    elif k.startswith('TRAP_'):
        oval(d,64,64,17,14,None,'#9a9990',3)
        d.rectangle((60,60,68,68),'#a18456','#523e2f')
        for x in [53,58,63,68,73]:
            for y,sgn in ([(54,1),(74,-1)] if k=='TRAP_OPEN' else [(62,1),(66,-1)]):
                d.polygon([(x-2,y),(x+2,y),(x,y+5*sgn)],'#c4c6b8','#686b62')
    else: raise ValueError(f'No artwork for {k}')
    return im

def main():
    atlas=Image.new('RGBA',(1280,1280))
    entries=[]
    for i,key in enumerate(ids,1):
        sprite=art(key,i).convert('RGBA')
        x,y=((i-1)%10)*size,((i-1)//10)*size
        file=f'{key}.webp'
        sprite.save(out/file,lossless=True)
        atlas.paste(sprite,(x,y))
        entries.append({'id':key,'kind':'overlay' if i in overlays else 'base',
                        'slot':i,'rect':[x,y,size,size],'file':file})
    atlas.save(out/'atlas.webp',lossless=True)
    (out/'catalog.json').write_text(json.dumps({'version':1,'tileSize':size,'assets':entries},indent=2)+'\n')

if __name__=='__main__': main()
