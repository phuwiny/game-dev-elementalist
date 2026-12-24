"""Ember Woods keyframe studies. Golden Valley sky and Crimson Dusk forest."""
from pathlib import Path
from random import Random
from math import sin, pi, sqrt
import runpy
from PIL import Image, ImageDraw, ImageColor, ImageChops

previews = Path(__file__).resolve().parents[2] / 'art/previews/phase_c'
base = runpy.run_path(str(previews / '2026-11-29_w1_bg_revision/build_study.py'))
P = base['P']
src = base['ROOT'] / 'art/source'
names = ('far', 'mid', 'near')



def vista():
    im = Image.new('RGBA', (640,360))
    d = ImageDraw.Draw(im)
    rng = Random(731)
    r = rng.randint
    # Sky, peach light and a ragged belt of cirrus
    for x in range(640):
        dx = (x-132+320)%640-320
        for y in range(182):
            t = y + 9*sin(x*pi/160) + 4*sin(x*pi/64) + (2 if (x+y)%2 else -2)
            c = 4 if t < 22 else 8 if t < 62 else 9
            radius = sqrt(dx*dx+(y-94)**2)
            if y>48 + abs(dx)*.32 + 6*sin(x*.04): c = 9
            if radius < 39 + 2*((x+y)%2): c = 14
            if radius < 33: c = 5
            d.point((x,y),P[c])
    for _ in range(58):
        x,y = r(0,639),r(25,131)
        w = r(12,85)
        c = 9 if y < 82 or x < 170 else (14 if x<260 else 8)
        for x0 in (x,x-640):
            for j in range(4):
                a=x0+w*j//7
                d.line((a,y-j,a+w//(j+1),y-j),P[c])
    def mountain(knots,shade,light):
        base['ridge'](im,knots,shade,911,1)
        for (a,b),(x,y) in zip(knots,knots[1:]):
            if y>=b: continue
            for i in range(13):
                f=rng.random()
                u,v=int(a+(x-a)*f),int(b+(y-b)*f)+2
                h=r(4,20)
                d.polygon([(u,v),(u-h,v+h),(u-3,v+h//2),(u+3,v+2)],P[light])
    mountain([(0,108),(57,128),(80,114),(136,150),(212,114),(246,130),(281,109),(314,126),(373,91),(412,117),(508,97),(554,73),(606,116),(640,108)],8,9)
    mountain([(0,137),(65,149),(104,138),(195,176),(260,150),(302,168),(377,134),(450,111),(541,126),(603,119),(640,137)],4,8)
    # Three ascending aqueducts. Draw the underside per column to leave open arches.
    stone = 3
    def tower(x,y,w,h):
        d.rectangle((x,y,x+w,y+h),P[stone])
        d.rectangle((x+w-3,y+2,x+w,y+h),P[7])
        d.line((x,y,x,y+h),P[8])
        for i in range(0,w-1,3):
            d.rectangle((x+i,y-r(1,5),x+i+1,y),P[stone])
        for i in range(9,h-5,14):
            d.line((x+3,y+i,x+3,y+i+4),P[7],2)
    def span(x,y,n,w,h):
        for i in range(n):
            a=x+i*w
            for j in range(w):
                s=(j-w/2)/(w*.39)
                length=h if abs(s)>=1 else int(8+w*.55*(1-sqrt(1-s*s)))
                d.line((a+j,y,a+j,y+length),P[stone])
                if j in (2,3): d.line((a+j,y+4,a+j,y+length),P[7])
                if j==w-2: d.line((a+j,y+6,a+j,y+length),P[8])
            d.line((a,y-1,a+w,y-1),P[8])
            d.line((a+2,y+2,a+w-1,y+2),P[4])
            for k in range(3):
                u=a+r(1,w-4)
                d.rectangle((u,y-r(0,3),u+2,y),P[stone])
    span(217,171,5,26,57)
    span(322,137,3,23,61)
    tower(319,129,10,54)
    span(381,88,2,18,48)
    span(427,75,2,25,52)
    tower(410,58,19,69)
    tower(429,66,8,51)
    tower(472,63,9,65)
    tower(378,87,7,52)
    mountain([(0,172),(86,187),(180,207),(248,227),(307,203),(351,170),(391,124),(428,106),(488,120),(548,157),(604,150),(640,172)],3,8)
    # Broken banks of deciduous trees with fir silhouettes between them.
    def pine(x,y,h,c):
        for j in range(h):
            w=int(j*.16*(.5+(j%max(4,h//10))/max(4,h//10)))+r(0,1)
            d.line((x-w,y-h+j,x+w+r(0,1),y-h+j),P[c])
    for x in (75,159,191,205,249,263,507,529,601):
        pine(x,212,r(45,80),3)
    for row,colors in enumerate([(8,27,9),(7,8,27),(3,7,8),(2,3,7)]):
        for x in range(0,640,4):
            y=int(184+row*40+34*sin(2*pi*(x-90)/640)+9*sin(x*pi/80+row))+r(-7,7)
            if row==0: y+=int(22*sin(x*pi/320))
            if row==0: colors=(8,7,27)
            if row==1: y-=23
            if row==2: y-=18
            d.line((x,y,x,359),P[colors[0]],5)
            if x==0: d.line((639,y,639,359),P[colors[0]],3)
            for _ in range(26):
                u=x+r(-8,8)
                v=y+r(-5,10)+abs(u-x)//2
                c=colors[0 if v>y+4 else 1 if r(0,5) else 2]
                for offset in (0,-640,640):
                    d.ellipse((u+offset-2,v-2,u+offset+2,v+2),P[c])
            if x%12==0:
                base['foliage'](d,x,y+9,r(8,16),r(6,11),colors,345*x+row)
            if row in (1,3) and r(0,19)==0:
                pine(x,y+6,r(22,54),colors[0])
    for x,y,h in [(51,229,81),(92,240,56),(236,225,65),(398,210,52),(465,205,81),(486,207,55),(567,213,73)]:
        pine(x,y,h,7)
    for x in range(0,640,17):
        y=int(279+26*sin(x*pi/320-1))+r(-8,8)
        for off in (0,-640,640):
            base['foliage'](d,x+off,y,16,14,(7,11,8),x,False)
    return base['finish_join'](im)


def woods():
    mid,near = [Image.new('RGBA',(1280,360)) for _ in range(2)]
    sheet=Image.open(src/'2026-11-29_ember_trees/2026-11-29_ember_trees.png').convert('RGBA')
    def place(layer,img,x,y,w,h):
        part=img.resize((w,h),Image.Resampling.NEAREST)
        for shift in (-1280,0,1280):
            layer.alpha_composite(part,(x+shift,y))
    def obj(folder,name):
        return Image.open(src/f'2026-11-29_{folder}_assets/2026-11-29_{name}.png').convert('RGBA')
    for i,x,y,w,h in [(0,-92,82,213,227),(1,610,158,85,155),(2,485,116,176,185),(1,710,132,107,171),(0,848,100,187,214),(2,1063,167,143,142)]:
        w+=26
        part=sheet.crop([(4,10,187,166),(226,8,347,166),(400,26,565,166)][i])
        place(mid,part,x,y,w,h)
    for k,x,y,w in [('leaning_pier',64,221,53),('broken_arch',515,191,167),('column_stump',603,145,92),('column_stump',754,226,48),('leaning_pier',985,184,83),('broken_arch',1108,237,139)]:
        place(mid,obj('mid',k),x,y,w,315-y)
    for k,x,y,w in [('stump',-66,267,148),('fallen_root',236,279,185),('brambles',474,260,207),('fallen_root',709,277,186),('stump',934,259,123),('brambles',1093,283,146)]:
        place(near,obj('near',k),x,y,w,369-y)
    for x in (32,222,430,551,680,801,992,1120,1220):
        place(near,obj('mid','russet_shrub'),x,250+x%34,67,54)
    return [base['finish_join'](layer) for layer in (mid,near)]


def main():
    target = base['ASSETS'] / 'backgrounds/w1'
    layers = [vista(), *woods()]
    allowed = {ImageColor.getrgb(c) for c in P}
    # At 1280x720 the starting camera samples x=-640 times each layer's rate.
    for name, layer, shift in zip(names, layers, (64, 192, 384)):
        layer = base['finish_join'](ImageChops.offset(layer, -shift, 0))
        assert layer.size == (640 if name == 'far' else 1280, 360)
        assert all(a == 0 or (a == 255 and (r,g,b) in allowed)
                   for _, (r,g,b,a) in layer.getcolors())
        assert layer.crop((0,0,1,360)).tobytes() == layer.crop((layer.width-1,0,layer.width,360)).tobytes()
        if name == 'far':
            assert layer.getchannel('A').getextrema() == (255,255)
        else:
            assert not layer.crop((0,0,1280,81)).getbbox()
        layer.save(target / f'bg_w1_{name}.png')


if __name__ == '__main__':
    main()
