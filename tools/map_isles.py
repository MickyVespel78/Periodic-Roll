# What stands on the themed islands. The land itself is in map_shapes.py.
# Run inside tools/mapgen.py's namespace after map_world.py.
def _ring(B, cx, cy, z, rad, col, n=10, h=9., stone='#6f6a66', cap=True):
    """a fighting ring kept clear for a boss: floor, glow circles and standing stones"""
    B.add('vc', cyl(48), stone, (cx,cy,z-.5), (rad,rad,.7), jit=0)
    for q in (0.97,0.62,0.24): B.add('em', torus(1,.3/(rad*q),64,4), col, (cx,cy,z+.26), (rad*q,rad*q,rad*q*.5), jit=0)
    for k in range(n):
        a=k*TAU/n+TAU/(2*n); x,y=cx+math.cos(a)*(rad+4), cy+math.sin(a)*(rad+4); zz=Z(x,y)
        B.add('vc', cyl(6,1.5,.9), stone, (x,y,zz-1.5), (1.5,1.5,2.4), rz=a)
        B.add('vc', cyl(6,.9,.55), stone, (x,y,zz+.8), (1,1,h), rz=a)
        B.add('vc', box(), stone, (x,y,zz+h+.7), (2.1,2.1,.7), rz=a)
        if cap: B.add('em2', ico(1), col, (x,y,zz+h+2.4), .9, jit=0)
        CIRC.append((x,y,1.8))

def _blade(B, x, y, z, s, col, tilt=0., face=0.):
    """a great sword standing point-down"""
    B.group(x,y,z,face)
    B.add('metal', box(), '#c9ced8', (0,0,1.2*s), (.9*s,.22*s,9*s), ry=tilt, jit=0)
    B.add('em', box(), col, (0,0,1.4*s), (.16*s,.3*s,8.4*s), ry=tilt, jit=0)
    B.add('metal', box(), '#d9a93a', (10.2*s*math.sin(tilt),0,10.2*s*math.cos(tilt)), (3.4*s,.6*s,.55*s), ry=tilt)
    B.add('vc', box(), '#2b1c14', (10.7*s*math.sin(tilt),0,10.7*s*math.cos(tilt)), (.55*s,.55*s,2.6*s), ry=tilt)
    B.ungroup()

def _roof(B, x, y, z, w, col, rz=0.):
    B.add('vc', cyl(4,1,.34,math.pi/4), col, (x,y,z), (w,w,w*.36), rz=rz)
    B.add('vc', box(), '#2a1c18', (x,y,z-.3), (w*1.42,w*1.42,.45), rz=rz)
    for k in range(4):
        a=rz+math.pi/4+k*math.pi/2
        B.add('vc', cyl(4,.28,0), col, (x+math.cos(a)*w*.99,y+math.sin(a)*w*.99,z-.1), (1,1,2.0), rz=a, ry=1.0)

def _lamp(B, x, y, col='#ffb05a'):
    z=Z(x,y); B.add('vc', cyl(6,.5,.35), '#8d897f', (x,y,z-.2), (1,1,2.4)); B.add('em2', ico(1), col, (x,y,z+2.7), .6, jit=0); B.add('vc', cyl(4,1,0,math.pi/4), '#5a554d', (x,y,z+3.2), (1.1,1.1,.6))

class Loc:
    """island-local coordinates: u toward camp, v to the left"""
    def __init__(s, p): s.cx, s.cy, s.f, s.r = p['cx'], p['cy'], p['f'], p['r']; s.c, s.s = math.cos(s.f), math.sin(s.f)
    def __call__(s, u, v=0.): return (s.cx+u*s.c-v*s.s, s.cy+u*s.s+v*s.c)
    def at(s, u, v=0.): x,y=s(u,v); return (x,y,Z(x,y))

def _sprinkle(L, name, n, rmax, lo, hi, solid=0., rmin=0., keep=None, spacing=7, zmin=None):
    pts=[p for p in scatter(n, L.cx, L.cy, rmax, pmin=0, r0=rmin, spacing=spacing, zmin=SEA+1.4 if zmin is None else zmin) if keep is None or keep((p[0]-L.cx)*L.c+(p[1]-L.cy)*L.s, -(p[0]-L.cx)*L.s+(p[1]-L.cy)*L.c)]
    plant(name, pts, lo, hi, solid)

def isle_dojo(B, L):
    cx,cy=L(-22); z=Z(cx,cy); f=L.f; w=9.
    for k in range(4):
        h=z+k*7.0; q=1-k*.19
        B.add('vc', box(), '#efe6d0', (cx,cy,h), (12*q,12*q,5), rz=f)
        for dx in (-1,1):
            for dy in (-1,1):
                px,py=L(-22+dx*6.1*q, dy*6.1*q); B.add('vc', cyl(6,.55,.55), '#a3352c', (px,py,h), (1,1,5.2))
        px,py=L(-22+6.1*q); B.add('em', box(), '#ffca6a', (px,py,h+1), (.2,3*q,3), rz=f, jit=0)
        _roof(B,cx,cy,h+5.2,w*q*1.12,'#2d4a63',f)
    B.add('metal', cyl(6,.3,.05), '#d9a93a', (cx,cy,z+31), (1,1,7)); B.add('em2', ico(1), '#ffd76a', (cx,cy,z+38.6), .8, jit=0)
    RECT.append((cx,cy,6.5,6.5,f)); BOSSAT['dojo']=L(46)
    for u,s in ((62,1.0),(34,.8)):   # torii gates on the way up
        for v in (-6,6):
            x,y=L(u,v*s); B.add('vc', cyl(8,.7,.6), '#b8342a', (x,y,Z(x,y)-.5), (1,1,11*s)); CIRC.append((x,y,.9))
        x,y=L(u); zz=Z(x,y); B.add('vc', box(), '#b8342a', (x,y,zz+9*s), (1.0,15*s,.9), rz=f); B.add('vc', box(), '#2a1c18', (x,y,zz+10.7*s), (1.3,18*s,1.0), rz=f)
    for v in (-9,9):
        for u in (52,42,26,12): _lamp(B,*L(u,v))
    for k in range(6):
        x,y=L(-4+(k%3)*5, 22+(k//3)*6); zz=Z(x,y)
        B.add('vc', cyl(8,.6,.5), '#8a6a42', (x,y,zz-.4), (1,1,4.4)); B.add('vc', box(), '#8a6a42', (x,y,zz+2.6), (2.6,.4,.4), rz=k); CIRC.append((x,y,.7))
    def outer(u,v): return not (-44<u<24 and abs(v)<36) and abs(v)>10 and math.hypot(u-24,abs(v)-34)>14
    for x,y,zz in scatter(60,L.cx,L.cy,72,pmin=0,spacing=8.5,zmin=SEA+4):
        u=(x-L.cx)*L.c+(y-L.cy)*L.s; v=-(x-L.cx)*L.s+(y-L.cy)*L.c
        if not outer(u,v): continue
        B.add('vc', cyl(6,.55,.25), '#5a3d32', (x,y,zz-.4), (1,1,4.4))
        for dx,dy,dz,rr in ((0,0,5.2,2.5),(1.5,.5,4.3,1.7),(-1.4,-.6,4.5,1.8),(.2,-.4,6.6,1.5)): B.add('vc', ico(1,.16,3), R.choice(['#ff9fc0','#ffc2d6','#f47ba8']), (x+dx,y+dy,zz+dz), rr, jit=.08)
        CIRC.append((x,y,.7))
    for sv in (-1,1):   # koi
        for k in range(7):
            x,y=L(24+math.cos(k*.9)*6, sv*34+math.sin(k*.9)*6); B.add('em2', ico(1), '#ff8a3a' if k%3 else '#ffffff', (x,y,SEA+.15), (.9,.45,.2), rz=k, jit=0)

def isle_eclipse(B, L):
    for q,col in ((22,'#ff8a1f'),(15,'#f2f6ff'),(8,'#2f8cff')):
        x,y=L(12); B.add('em', torus(1,.35/q,72,4), col, (x,y,Z(x,y)+.3), (q,q,q*.5), jit=0)
    x,y=L(-2); z=Z(x,y); B.add('vc', cyl(8,1,.8), '#2b2633', (x,y,z), (4.2,4.2,2.6)); _blade(B,x,y,z+2.2,1.25,'#3fa4ff',face=L.f); CIRC.append((x,y,4.4))
    BOSSAT['eclipse']=L(16)
    for deg,col,size in ((132,'#ff8a1f',8.5),(-132,'#f2f6ff',8.5),(180,'#2f8cff',12.)):   # the three suns of the sword story
        a=math.radians(deg); x,y=L(math.cos(a)*64, math.sin(a)*64); zz=Z(x,y); face=L.f+a
        B.add('vc', torus(1,.11,32,6), '#15121c', (x,y,zz+size+2), (size,size,size), rx=math.pi/2, rz=face+math.pi/2)
        B.add('em2', torus(1,.035,40,4), col, (x,y,zz+size+2), (size*.86,)*3, rx=math.pi/2, rz=face+math.pi/2, jit=0)
        B.add('vc', box(), '#2b2633', (x,y,zz-1), (size*1.1,2.6,3), rz=face+math.pi/2); CIRC.append((x,y,size*.5))
    for k,deg in enumerate(range(70,300,16)):
        a=math.radians(deg); x,y=L(math.cos(a)*68, math.sin(a)*68); zz=Z(x,y)
        if zz<SEA+2: continue
        h=R.uniform(8,17); B.add('vc', cyl(4,1.5,.35), '#141019', (x,y,zz-1), (1.3,1.3,h), rz=a+L.f); B.add('em', box(), ['#ff8a1f','#f2f6ff','#2f8cff'][k%3], (x,y,zz+h*.72), (1.3,1.3,.35), rz=a+L.f, jit=0); CIRC.append((x,y,1.8))
    for v in (-6.5,6.5):
        for u in (44,56,68): _lamp(B,*L(u,v),col='#9fc8ff')
    _sprinkle(L,'crycyan',14,78,.7,1.5,.8,rmin=40,keep=lambda u,v:abs(v)>12)

def isle_skull(B, L):
    bone,dark='#d9d0b4','#171018'; x0,y0=L(-31); z=Z(x0,y0)
    B.group(x0,y0,z,L.f-math.pi/2)
    B.add('vc', ico(2,.05,4), bone, (0,-2,11), (11,11,10))
    B.add('vc', box(), bone, (0,6,3), (13,7,7)); B.add('vc', box(), '#c4bb9f', (0,7,-.6), (11,7,2.2))
    for s in (-1,1):
        B.add('vc', ico(1), dark, (s*4.3,8.4,10), (3.2,2.1,3.0)); B.add('em2', ico(1), '#ff3b2f', (s*4.3,10,9.8), .9, jit=0)
        B.add('vc', cyl(6,2.0,.15), bone, (s*9.4,0,14.5), (1,1,12), ry=s*.75)
    B.add('vc', cyl(3,1.4,0), dark, (0,9.7,6), (1,.5,2.6))
    for i in range(6):
        x=-5+i*2; B.add('vc', cyl(4,.7,0,math.pi/4), '#efe8d4', (x,9.8,6.8), (1,.8,-3)); B.add('vc', cyl(4,.65,0,math.pi/4), '#efe8d4', (x+1,10.2,1.6), (1,.8,2.3))
    B.ungroup(); CIRC.append((x0,y0,11.5))
    for v in (-19,19):   # the eye pools glow
        x,y=L(6,v); B.add('em', torus(1,.04,48,4), '#ff3b2f', (x,y,SEA+.25), (10,10,5), jit=0); B.add('em2', ico(1), '#ff3b2f', (x,y,SEA+.1), (3.2,3.2,.7), jit=0)
    for v in (-23,-13.5,-4.5,4.5,13.5,23):   # front teeth
        x,y=L(51,v); zz=Z(x,y)
        if zz>SEA+1: B.add('vc', cyl(6,2.0,.2), '#efe8d4', (x,y,zz-.5), (1,1,7)); CIRC.append((x,y,1.8))
    BOSSAT['skull']=L(32)
    _sprinkle(L,'dead',34,54,.7,1.2,.5,keep=lambda u,v:not(16<u<52 and abs(v)<14))
    _sprinkle(L,'rock',26,56,.7,2.2,.8,keep=lambda u,v:not(16<u<52 and abs(v)<14))

def isle_jungle(B, L):
    cx,cy=L(-30,-28); z=Z(cx,cy)
    for k in range(5):
        s=24-k*4.2; B.add('vc', box(), '#8f8a6a' if k%2 else '#7d795c', (cx,cy,z-.8+k*3.4), (s,s,3.6), rz=L.f)
        B.add('vc', box(), '#57704a', (cx,cy,z+2.4+k*3.4), (s+.5,s+.5,.45), rz=L.f)
    B.add('vc', box(), '#6f6a52', (cx,cy,z+16.4), (5,5,4.4), rz=L.f); _roof(B,cx,cy,z+21,4.4,'#3f5f3a',L.f); B.add('em2', ico(1), '#7dffb0', (cx,cy,z+26.4), 1.4, jit=0)
    RECT.append((cx,cy,12,12,L.f))
    for u0,v0,u1,v1 in ((-6,-11,-11,9),(20,14,2,23)):   # rope bridges over the river
        a,b=L(u0,v0),L(u1,v1); DECKS.append((a[0],a[1],b[0],b[1],3.0,TOP+.35))
        d=math.atan2(b[1]-a[1],b[0]-a[0]); n=int(math.hypot(b[0]-a[0],b[1]-a[1])/1.6)
        for i in range(n+1):
            t=i/n; x,y=a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t
            B.add('vc', box(), '#8b6238' if i%2 else '#7b5430', (x,y,TOP), (1.4,6.4,.35), rz=d)
            if i%3==0:
                for s in (-1,1): B.add('vc', cyl(5,.3,.25), '#57391f', (x-math.sin(d)*s*3.2,y+math.cos(d)*s*3.2,TOP-.5), (1,1,2.6))
    x,y=L(-24,34); zz=Z(x,y); B.add('water', box(), '#8fe0ff', (*L(-9,34),zz*.5), (.7,7,zz+.5), rz=L.f, jit=.08)
    BOSSAT['jungle']=L(36,-6)
    def far(u,v): return math.hypot(u+30,v+28)>24 and math.hypot(u+24,v-34)>12 and not (16<u<58 and -28<v<16)
    for n,c in (('oak0',90),('oak2',90),('palm',70)): _sprinkle(L,n,c,68,1.0,1.7,.5,keep=far,spacing=5.5)
    _sprinkle(L,'grass',200,68,1.4,2.8,spacing=0,zmin=SEA+4)

def isle_volcano(B, L):
    cx,cy=L.cx,L.cy
    B.add('lava', cyl(8,1,1,math.pi/8), '#ff6a14', (cx,cy,22.4), (7.8,7.8,.6), rz=L.f, jit=0)
    for k in range(8):
        a=L.f+k*TAU/8; B.add('vc', cyl(4,1.8,0), '#3a2c31', (cx+math.cos(a)*11.5,cy+math.sin(a)*11.5,24.4), (1,1,R.uniform(3.5,8)), rz=a)
        B.add('em2', ico(1), '#ff8a1f', (cx+math.cos(a)*14,cy+math.sin(a)*14,26.2), .7, jit=0)
    SMOKE.append((cx,cy,24))
    for i in range(6): B.add('vc', ico(2,.22,i%8), ['#3a3236','#4d444a','#5f565c'][i%3], (cx+i*1.8, cy+math.sin(i)*3, 36+i*6), 2.6+i*.9)
    CIRC.append((cx,cy,14)); BOSSAT['volcano']=L(52)
    keep=lambda u,v:not(u>30 and abs(v)<20)
    _sprinkle(L,'spike',60,62,1,2.8,.7,rmin=42,keep=keep); _sprinkle(L,'rockdark',46,62,.7,2.4,.8,rmin=40,keep=keep); _sprinkle(L,'cryember',16,60,.8,1.8,.8,rmin=40,keep=keep)

def isle_glacier(B, L):
    for k in range(9):
        a=k*TAU/9; d=R.uniform(1.5,8); h=R.uniform(12,30) if k else 36
        x,y=L(math.cos(a)*d if k else 0, math.sin(a)*d if k else 0)
        B.add('ice', cyl(5,1,.05), R.choice(['#bfe6f8','#9fd4f0','#e6f6ff']), (x,y,Z(x,y)-2), (R.uniform(2.4,4.6),)*2+(h,), rz=a, ry=R.uniform(-.3,.3) if k else 0)
    x,y=L(0); B.add('em2', ico(1), '#7fd4ff', (x,y,49), 2.0, jit=0); CIRC.append((x,y,10))
    BOSSAT['glacier']=L(40)
    keep=lambda u,v:not(14<u<56 and abs(v)<20)
    _sprinkle(L,'snowpine',44,52,.8,1.4,.5,rmin=26,keep=keep,spacing=6); _sprinkle(L,'rockice',30,54,.7,2.2,.8,rmin=14,keep=keep); _sprinkle(L,'cryice',20,52,.8,1.9,.8,rmin=15,keep=keep)

def isle_worldtree(B, L):
    cx,cy=L.cx,L.cy; z=Z(cx,cy)
    B.add('vc', cyl(8,1,.55), '#5c4030', (cx,cy,z-1), (8.5,8.5,40))
    for k in range(5):
        a=L.f+TAU*k/5
        B.add('vc', cyl(5,3,.4), '#53382a', (cx+math.cos(a)*7,cy+math.sin(a)*7,z+2), (1,1,17), rz=a, ry=1.82)
        B.add('vc', cyl(5,2,.6), '#5c4030', (cx+math.cos(a)*3,cy+math.sin(a)*3,z+29), (1,1,20), rz=a, ry=.95)
        B.add('vc', ico(2,.12,k%8), ['#3f9a4a','#58b055','#2f8a52'][k%3], (cx+math.cos(a)*20,cy+math.sin(a)*20,z+43), (14,14,8), jit=.1)
    B.add('vc', ico(2,.12,2), '#4aa54e', (cx,cy,z+53), (20,20,12))
    for k in range(40):
        a=R.random()*TAU; d=R.uniform(12,32); B.add('em2', ico(1), R.choice(['#c9ff7a','#ffe27a','#7affd9']), (cx+math.cos(a)*d,cy+math.sin(a)*d,z+R.uniform(14,36)), .5, jit=0)
    CIRC.append((cx,cy,9.5)); BOSSAT['worldtree']=L(50)
    keep=lambda u,v:not(24<u<72 and abs(v)<16)
    _sprinkle(L,'grass',170,66,1,2.2,keep=keep,rmin=12,spacing=0); _sprinkle(L,'flowerw',40,60,.9,1.4,rmin=14,keep=keep); _sprinkle(L,'oak1',26,62,.7,1.1,.5,rmin=34,keep=keep,spacing=9)

def isle_wreck(B, L):
    hull,deck='#5a3b25','#7b5430'
    for u,v,a,ry,Ln in ((6,24,.5,-.2,19),(20,-24,-.4,.34,14)):
        x,y=L(u,v); zz=max(Z(x,y),SEA-.8); B.group(x,y,zz,L.f+a)
        B.add('vc', box(), hull, (0,0,-.8), (Ln,8,4), ry=ry)
        for i in range(int(Ln/2.4)):
            for s in (-1,1): B.add('vc', box(), deck, (-Ln/2+1.4+i*2.4, s*4.1, 1.8), (.5,.5,R.uniform(2.4,4.6)), ry=ry, rx=-s*.22)
        B.add('vc', cyl(6,.45,.3), '#3b2a1a', (1,0,1), (1,1,14), ry=.5+ry, rx=.2); B.add('vc', box(), '#d9d0ba', (4.8,0,7.6), (.2,6.4,4.8), ry=.5+ry, rx=.2)
        B.ungroup(); CIRC.append((x,y,Ln*.38))
    x,y=L(-38); zz=Z(x,y)
    B.add('vc', box(), '#6b4528', (x,y,zz), (4,3,2), rz=L.f); B.add('em', box(), '#ffd24a', (x,y,zz+2), (3.4,2.4,.5), rz=L.f, jit=0); CIRC.append((x,y,2.4))
    for k in range(20):
        x,y=L(R.uniform(-50,-20), R.uniform(-40,40)); zz=Z(x,y)
        if zz<SEA+1.2: continue
        B.add('vc', cyl(8,.9,.9), '#8a5a32', (x,y,zz-.2), (1,1,1.7)); B.add('metal', torus(1,.08,10,4), '#777f8a', (x,y,zz+.4), (.95,.95,.95))
    BOSSAT['wreck']=L(-28)
    _sprinkle(L,'palm',22,52,.8,1.2,.5,keep=lambda u,v:not(-44<u<-14 and abs(v)<14),spacing=8)

def isle_prism(B, L):
    cols=('#f4eaff','#e23ad0','#3ad6e2','#ffd24a','#5be37a','#ff6a1f')
    for (u,v,s),col in zip(((0,0,3.6),(-32,30,2.6),(-32,-30,2.6),(31,0,0),(18,40,1.8),(18,-40,1.8)),cols):
        if not s: continue
        x,y=L(u,v); crystal(B,x,y,Z(x,y)-.5,s,col); CIRC.append((x,y,s*1.1))
    for q,col in enumerate(('#e23ad0','#3ad6e2','#ffd24a')):
        x,y=L(0); B.add('em2', torus(1,.014,64,4), col, (x,y,34+q*3), (19-q*4.5,)*3, rx=.25*(q-1), ry=.2*q, jit=0)
    BOSSAT['prism']=L(34)
    keep=lambda u,v:not(18<u<62 and abs(v)<20)
    for n in ('crypink','cryviolet','crycyan'): _sprinkle(L,n,16,56,.8,1.7,.8,rmin=14,keep=keep,spacing=8)

def isle_ruins(B, L):
    stone='#c9c1a4'; z=Z(*L(0)); f=L.f
    for i in range(4):
        for s in (-1,1):
            x,y=L(-12+i*8, s*15); h=R.choice([4,7,11,11])
            B.add('vc', cyl(10,1,.86), stone, (x,y,z), (1.5,1.5,h)); CIRC.append((x,y,1.7))
            if h>10: B.add('vc', box(), '#b7af93', (x,y,z+h), (3.8,3.8,1.1), rz=f)
    for u in (-17,):
        for v in (-6,6):
            x,y=L(u,v); B.add('vc', box(), stone, (x,y,z), (2.8,2.8,13), rz=f); CIRC.append((x,y,1.8))
        x,y=L(u); B.add('vc', box(), '#b7af93', (x,y,z+13), (3.2,17,2.2), rz=f)
    x,y=L(0); B.add('vc', cyl(6,1.6,1.0), stone, (x,y,z), (1,1,3)); B.add('em2', ico(1), '#ffe9a0', (x,y,z+6), 1.3, jit=0); CIRC.append((x,y,1.8))
    for su in (-1,1):
        for sv in (-1,1):
            x,y=L(su*44,sv*44); zz=Z(x,y); B.add('vc', box(), stone, (x,y,zz-.5), (6,6,9), rz=f); B.add('vc', cyl(4,1,0,math.pi/4), '#7d795c', (x,y,zz+8.5), (6,6,5), rz=f); CIRC.append((x,y,3.6))
    BOSSAT['ruins']=L(44)
    keep=lambda u,v:not(30<u<56 and abs(v)<20) and max(abs(u),abs(v))>30
    _sprinkle(L,'grass',130,70,1,2,keep=keep,spacing=0,zmin=SEA+4); _sprinkle(L,'oak0',26,70,.8,1.2,.5,keep=keep,spacing=10)

def isle_jade(B, L):
    x,y=L.cx,L.cy; _ring(B,x,y,3.8,33,'#4affa0',8,11,'#3f6b55')
    for k in range(4):
        a=L.f+k*math.pi/2+math.pi/4; px,py=x+math.cos(a)*73, y+math.sin(a)*73; zz=Z(px,py)
        for j in range(3):
            q=1-j*.24; B.add('vc', box(), '#dfe8d8', (px,py,zz+j*5.6), (7*q,7*q,4), rz=a); _roof(B,px,py,zz+j*5.6+4.2,6*q,'#2f7d5c',a)
        B.add('em2', ico(1), '#4affa0', (px,py,zz+19), 1.2, jit=0); CIRC.append((px,py,4.6))
    BOSSAT['jade']=(x,y)
    _sprinkle(L,'pine',70,86,.9,1.4,.5,rmin=66,keep=lambda u,v:abs(v)>12 and abs(u)>12,spacing=7)

def isle_bone(B, L):
    x,y=L.cx,L.cy; _ring(B,x,y,TOP,38,'#ffd9a0',10,8,'#b7a986',cap=False)
    for k in range(8):   # a titan's ribs
        u=-36+k*10; h=16-abs(k-3.5)*1.7
        for s in (-1,1):
            px,py=L(u,s*52); a=L.f+s*math.pi/2
            B.add('vc', cyl(6,1.7,1.1), '#e8e0c8', (px,py,Z(px,py)-1), (1,1,h), rz=a, ry=-.14)
            tx,ty=L(u,s*(52-h*.13)); B.add('vc', cyl(6,1.1,0), '#efe8d4', (tx,ty,Z(px,py)+h-1.8), (1,1,h*.75), rz=a, ry=-.95); CIRC.append((px,py,1.9))
    px,py=L(-64); zz=Z(px,py); B.group(px,py,zz,L.f-math.pi/2)
    B.add('vc', ico(2,.05,4), '#e8e0c8', (0,0,6), (8,11,7)); B.add('vc', box(), '#d9d0b4', (0,11,1.6), (9,12,4))
    for s in (-1,1):
        B.add('em2', ico(1), '#ffb03a', (s*4.6,8,8.6), 1.3, jit=0); B.add('vc', cyl(6,1.8,0), '#d9d0b4', (s*6.6,-4,9), (1,1,13), ry=s*.6, rx=.5)
        for i in range(4): B.add('vc', cyl(4,.6,0), '#efe8d4', (s*3.8,9+i*2.4,1.8), (1,1,-2.6))
    B.ungroup(); CIRC.append((px,py,9))
    BOSSAT['bone']=(x,y)
    _sprinkle(L,'rocksand',60,84,.8,2.6,.8,rmin=48,keep=lambda u,v:not(u>30 and abs(v)<24)); _sprinkle(L,'dead',24,84,.8,1.2,.5,rmin=56,keep=lambda u,v:abs(v)>24,spacing=10)

def isle_obsidian(B, L):
    x,y=L.cx,L.cy; _ring(B,x,y,TOP,37,'#ff3b2f',6,13,'#17111a')
    for k in range(34):
        a=k*TAU/34; px,py=x+math.cos(a)*66, y+math.sin(a)*66; zz=Z(px,py)
        if zz>8 and k%2==0: B.add('em2', cyl(4,1,0), '#ff3b2f', (px,py,zz), (1.1,1.1,3.2), rz=a, jit=0)
    for k in range(6):
        a=L.f+k*TAU/6+TAU/12; px,py=x+math.cos(a)*46, y+math.sin(a)*46; B.add('lava', cyl(6), '#ff3a12', (px,py,Z(px,py)-.1), (4,4,.45), rz=a, jit=0); CIRC.append((px,py,3.6))
    BOSSAT['obsidian']=(x,y)

def isle_maelstrom(B, L):
    x,y=L.cx,L.cy; _ring(B,x,y,TOP,33,'#4ae0ff',6,10,'#3d5866')
    for q,(rad,hh) in enumerate(((70,6),(52,27),(34,40))): B.add('em2', torus(1,.006+.002*q,96,4), '#4ae0ff', (x,y,hh), (rad,rad,rad*.7), rx=.06*q, jit=0)
    BOSSAT['maelstrom']=(x,y)
    _sprinkle(L,'rockstone',70,86,.9,2.8,.8,rmin=44,keep=lambda u,v:not(u>30 and abs(v)<14)); _sprinkle(L,'crycyan',26,84,.9,1.9,.8,rmin=44,keep=lambda u,v:not(u>30 and abs(v)<14),spacing=8)

_BUILD={'dojo':isle_dojo,'eclipse':isle_eclipse,'skull':isle_skull,'jungle':isle_jungle,'volcano':isle_volcano,'glacier':isle_glacier,
        'worldtree':isle_worldtree,'wreck':isle_wreck,'prism':isle_prism,'ruins':isle_ruins,'jade':isle_jade,'bone':isle_bone,
        'obsidian':isle_obsidian,'maelstrom':isle_maelstrom}
for _i,_p in enumerate(PATCHES):
    _L=Loc(_p); name=_p['id']
    if name in _BUILD: _BUILD[name](MB('isle_'+name, 101+_i), _L)
    # a jetty and boat on the side that faces home
    _t=_L.r+28
    while _t>10 and Z(*_L(_t))<=SEA+1.0: _t-=2
    J=MB('jetties',151); f=_L.f
    for k in range(9):
        u=_t-7+k*2; x,y=_L(u)
        J.add('vc', box(), '#8b6238' if k%2 else '#7b5430', (x,y,SEA+1.4), (1.9,4,.4), rz=f, jit=.1)
        if k%3==0:
            for s in (-1,1):
                px,py=_L(u,s*2); J.add('vc', cyl(6,.4,.35), '#57391f', (px,py,SEA-4), (1,1,7))
    a,b=_L(_t-7),_L(_t+10); DECKS.append((a[0],a[1],b[0],b[1],2.0,SEA+1.8))
    bx,by=_L(_t+5,5)
    J.add('vc', box(), '#6b4528', (bx,by,SEA-.2), (6,2.6,1.1), rz=f); J.add('vc', box(), '#a57c4c', (bx,by,SEA+.8), (4.6,2,.2), rz=f)
