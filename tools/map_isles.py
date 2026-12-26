# The fourteen themed islands. Run inside tools/mapgen.py's namespace after map_world.py.
def _ring(B, cx, cy, z, rad, col, n=10, h=9., stone='#6f6a66', cap=True):
    """a fighting ring kept clear for a later boss: floor, glow circles and standing stones"""
    B.add('vc', cyl(48), stone, (cx,cy,z-.5), (rad,rad,.7), jit=0)
    for q in (0.97,0.62,0.24): B.add('em', torus(1,.3/(rad*q),64,4), col, (cx,cy,z+.26), (rad*q,rad*q,rad*q*.5), jit=0)
    for k in range(n):
        a=k*TAU/n+TAU/(2*n); x,y=cx+math.cos(a)*(rad+5), cy+math.sin(a)*(rad+5); zz=Z(x,y)
        B.add('vc', cyl(5,1.5,.7), stone, (x,y,zz-1.5), (1.4,1.2,h+R.uniform(-2,3)), rz=a, ry=R.uniform(-.08,.08))
        if cap: B.add('em2', ico(1), col, (x,y,zz+h+2.2), .9, jit=0)
        CIRC.append((x,y,2.0))

def _blade(B, x, y, z, s, col, tilt=0., face=0.):
    """a great sword standing point-down"""
    B.group(x,y,z,face)
    B.add('metal', box(), '#c9ced8', (0,0,1.2*s), (.9*s,.22*s,9*s), ry=tilt, jit=0)
    B.add('em', box(), col, (0,0,1.4*s), (.16*s,.3*s,8.4*s), ry=tilt, jit=0)
    B.add('metal', box(), '#d9a93a', (10.2*s*math.sin(tilt),0,10.2*s*math.cos(tilt)), (3.4*s,.6*s,.55*s), ry=tilt)
    B.add('vc', box(), '#2b1c14', (10.7*s*math.sin(tilt),0,10.7*s*math.cos(tilt)), (.55*s,.55*s,2.6*s), ry=tilt)
    B.ungroup()

def _roof(B, x, y, z, w, col):
    B.add('vc', cyl(4,1,.34,math.pi/4), col, (x,y,z), (w,w,w*.36))
    B.add('vc', box(), '#2a1c18', (x,y,z-.3), (w*1.42,w*1.42,.45))
    for dx,dy in ((1,1),(1,-1),(-1,1),(-1,-1)):
        B.add('vc', cyl(4,.28,0), col, (x+dx*w*.7,y+dy*w*.7,z-.1), (1,1,2.0), rz=math.atan2(dy,dx), ry=1.0)

def isle_dojo(B, cx, cy, z, r):
    B.add('vc', box(), '#9a9488', (cx,cy,z-1), (30,30,2.2)); B.add('vc', box(), '#7e786e', (cx,cy-16.5,z-1), (10,4,1.6))
    y0=cy+5; w=9.
    for k in range(3):
        h=z+1.2+k*7.2; s=1-k*.22
        B.add('vc', box(), '#efe6d0', (cx,y0,h), (13*s,11*s,5))
        for dx in (-1,1):
            for dy in (-1,1): B.add('vc', cyl(6,.55,.55), '#a3352c', (cx+dx*6.6*s,y0+dy*5.6*s,h), (1,1,5.2))
        B.add('em', box(), '#ffca6a', (cx,y0-5.55*s,h+1), (3*s,.15,3), jit=0)
        _roof(B,cx,y0,h+5.4,w*s*1.12,'#2d4a63')
    B.add('metal', cyl(6,.3,.05), '#d9a93a', (cx,y0,z+25), (1,1,6))
    for x in (-5,5): B.add('vc', cyl(8,.7,.6), '#b8342a', (cx+x,cy-24,Z(cx+x,cy-24)-.5), (1,1,11)); CIRC.append((cx+x,cy-24,.9))
    B.add('vc', box(), '#b8342a', (cx,cy-24,z+9), (13,.9,.9)); B.add('vc', box(), '#2a1c18', (cx,cy-24,z+10.6), (16,1.3,1.1))
    RECT.append((cx,y0,7,6,0))
    for k in range(6):   # training posts
        x,y=cx-22+(k%3)*4.5, cy-4+(k//3)*6; zz=Z(x,y)
        B.add('vc', cyl(8,.6,.5), '#8a6a42', (x,y,zz-.4), (1,1,4.4)); B.add('vc', box(), '#8a6a42', (x,y,zz+2.6), (2.6,.4,.4), rz=k); CIRC.append((x,y,.7))
    for x,y,zz in scatter(34,cx,cy,r-6,pmin=2,spacing=8):
        if math.hypot(x-cx,y-cy)<28: continue
        B.add('vc', cyl(6,.5,.25), '#5a3d32', (x,y,zz-.4), (1,1,4.2))
        for dx,dy,dz,rr in ((0,0,5,2.4),(1.4,.5,4.2,1.6),(-1.3,-.6,4.4,1.7)): B.add('vc', ico(1,.16,3), R.choice(['#ff9fc0','#ffc2d6','#f47ba8']), (x+dx,y+dy,zz+dz), rr, jit=.08)
        CIRC.append((x,y,.7))
    for dx in (-13,13): B.add('em2', ico(1), '#ffb05a', (cx+dx,cy-13,z+3), .8, jit=0); B.add('vc', cyl(6,.5,.35), '#8d897f', (cx+dx,cy-13,z), (1,1,2.3))

def isle_eclipse(B, cx, cy, z, r):
    B.add('vc', cyl(40), '#1c1822', (cx,cy,z-.6), (30,30,.9), jit=0)
    for q,col in ((28,'#ff8a1f'),(20,'#f2f6ff'),(12,'#2f8cff')): B.add('em', torus(1,.35/q,72,4), col, (cx,cy,z+.36), (q,q,q*.5), jit=0)
    face=math.atan2(-cy,-cx)
    B.add('vc', cyl(8,1,.8), '#2b2633', (cx,cy,z), (4.2,4.2,2.6)); _blade(B,cx,cy,z+2.2,1.15,'#3fa4ff',face=face); CIRC.append((cx,cy,4.4))
    for k,(col,size) in enumerate((('#ff8a1f',8.),('#f2f6ff',8.),('#2f8cff',11.))):   # the three suns of the sword story
        a=face+math.pi+(k-1)*.75 if k<2 else face+math.pi; d=34 if k<2 else 40
        x,y=cx+math.cos(a)*d, cy+math.sin(a)*d; zz=Z(x,y)
        B.add('vc', torus(1,.11,32,6), '#15121c', (x,y,zz+size+2), (size,size,size), rx=math.pi/2, rz=a+math.pi/2)
        B.add('em2', torus(1,.035,40,4), col, (x,y,zz+size+2), (size*.86,)*3, rx=math.pi/2, rz=a+math.pi/2, jit=0)
        B.add('vc', box(), '#2b2633', (x,y,zz-1), (size*1.1,2.6,3), rz=a+math.pi/2); CIRC.append((x,y,size*.5))
    for k in range(12):
        a=k*TAU/12; x,y=cx+math.cos(a)*52, cy+math.sin(a)*52; zz=Z(x,y)
        if zz<SEA+.8: continue
        h=R.uniform(9,19); B.add('vc', cyl(4,1.5,.5), '#141019', (x,y,zz-1), (1.3,1.3,h), rz=a); B.add('em', box(), ['#ff8a1f','#f2f6ff','#2f8cff'][k%3], (x-math.cos(a)*1.25,y-math.sin(a)*1.25,zz+h*.25), (.2,.4,h*.3), rz=a, jit=0); CIRC.append((x,y,1.8))

def isle_skull(B, cx, cy, z, r):
    bone,dark='#d9d0b4','#171018'; f=math.atan2(-cy,-cx)
    B.group(cx,cy,z,f-math.pi/2)
    B.add('vc', ico(2,.05,4), bone, (0,-2,13), (13,13,11.5))
    B.add('vc', box(), bone, (0,7,4), (15,8,8)); B.add('vc', box(), '#c4bb9f', (0,8,-.6), (13,8,2.6))
    for s in (-1,1):
        B.add('vc', ico(1), dark, (s*5,9.6,11.6), (3.7,2.4,3.4)); B.add('em2', ico(1), '#ff3b2f', (s*5,11.4,11.4), 1.0, jit=0)
        B.add('vc', cyl(6,2.2,.2), bone, (s*11,0,17), (1,1,12), ry=s*.75)
    B.add('vc', cyl(3,1.6,0), dark, (0,11.2,7), (1,.5,3))
    for i in range(7):
        x=-6+i*2; B.add('vc', cyl(4,.8,0,math.pi/4), '#efe8d4', (x,11.2,8), (1,.8,-3.4)); B.add('vc', cyl(4,.75,0,math.pi/4), '#efe8d4', (x+1,11.6,1.8), (1,.8,2.6))
    B.ungroup(); CIRC.append((cx,cy,14))
    plant('dead', scatter(30,cx,cy,r-5,pmin=2,spacing=8), .7,1.2,.5); plant('rock', scatter(20,cx,cy,r-4,pmin=2), .7,2.2,.8)

def isle_jungle(B, cx, cy, z, r):
    for k in range(5):
        s=30-k*5.2; B.add('vc', box(), '#8f8a6a' if k%2 else '#7d795c', (cx,cy,z-.8+k*3.6), (s,s,3.8))
        B.add('vc', box(), '#57704a', (cx,cy,z+2.6+k*3.6), (s+.5,s+.5,.45))
    B.add('vc', box(), '#6f6a52', (cx,cy,z+17.6), (6,6,5)); _roof(B,cx,cy,z+22.6,5,'#3f5f3a'); B.add('em2', ico(1), '#7dffb0', (cx,cy,z+28.5), 1.4, jit=0)
    for k in range(9): B.add('vc', box(), '#a7a283', (cx,cy-16.4+k*1.5,z-.6+k*2.0), (6,1.7,1.0))
    RECT.append((cx,cy,15,15,0))
    for n,c in (('oak0',60),('oak2',60),('palm',50)): plant(n, [p for p in scatter(c,cx,cy,r-3,pmin=1,spacing=5.5) if max(abs(p[0]-cx),abs(p[1]-cy))>19], 1.0,1.7,.5)
    plant('grass', scatter(120,cx,cy,r-2,pmin=1), 1.4,2.8)

def isle_volcano(B, cx, cy, z, r):
    B.add('vc', cyl(11,1,.3), '#2d2227', (cx,cy,z-3), (26,26,29)); B.add('lava', cyl(11), '#ff5a0f', (cx,cy,z+25.2), (7.2,7.2,1), jit=0)
    for k in range(11):
        a=k*TAU/11; B.add('vc', cyl(4,2,0), '#3a2c31', (cx+math.cos(a)*7.6,cy+math.sin(a)*7.6,z+24), (1,1,R.uniform(3,7)), rz=a)
    for k in range(4):
        a=k*TAU/4+.6
        for j in range(9):
            t=j/8; d=7.6+t*19; hh=z+25.6-t*28; aa=a+t*.3
            for col,w,up in (('#ff5a0f',2.3,0),('#ffb02a',.9,.25)):
                B.add('lava', box(), col, (cx+math.cos(aa)*(d+up),cy+math.sin(aa)*(d+up),hh+up), (5.6,w*(1-t*.5),.7), rz=aa, ry=.97, jit=0)
    for i in range(6): B.add('vc', ico(2,.22,i%8), ['#3a3236','#4d444a','#5f565c'][i%3], (cx+i*1.8, cy+math.sin(i)*3, z+34+i*5.5), 2.6+i*.8)
    CIRC.append((cx,cy,27))
    plant('spike', scatter(40,cx,cy,r-4,pmin=2,r0=29), 1,2.6,.7); plant('rockdark', scatter(30,cx,cy,r-3,pmin=2,r0=28), .7,2.4,.8); plant('cryember', scatter(10,cx,cy,r-5,pmin=2,r0=30), .8,1.6,.8)

def isle_glacier(B, cx, cy, z, r):
    for k in range(11):
        a=k*TAU/11; d=R.uniform(3,12); h=R.uniform(12,30)
        B.add('ice', cyl(5,1,.05), R.choice(['#bfe6f8','#9fd4f0','#e6f6ff']), (cx+math.cos(a)*d,cy+math.sin(a)*d,z-2), (R.uniform(2.4,4.6),)*2+(h,), rz=a, ry=R.uniform(-.3,.3))
    B.add('em2', ico(1), '#7fd4ff', (cx,cy,z+31), 2.0, jit=0); CIRC.append((cx,cy,13))
    plant('snowpine', scatter(46,cx,cy,r-3,pmin=2,r0=20,spacing=6), .8,1.3,.5); plant('rockice', scatter(30,cx,cy,r-2,pmin=2,r0=17), .7,2.2,.8); plant('cryice', scatter(14,cx,cy,r-6,pmin=2,r0=18), .8,1.8,.8)

def isle_worldtree(B, cx, cy, z, r):
    B.add('vc', cyl(10,1,.55), '#5c4030', (cx,cy,z-1), (9,9,38))
    for k in range(7):
        a=k*TAU/7
        B.add('vc', cyl(5,3,.4), '#53382a', (cx+math.cos(a)*7,cy+math.sin(a)*7,z+2), (1,1,16), rz=a, ry=1.85)
        B.add('vc', cyl(5,2,.6), '#5c4030', (cx+math.cos(a)*3,cy+math.sin(a)*3,z+28), (1,1,19), rz=a, ry=.95)
        B.add('vc', ico(2,.16,k%8), ['#3f9a4a','#58b055','#2f8a52'][k%3], (cx+math.cos(a)*19,cy+math.sin(a)*19,z+42), (13,13,8), jit=.1)
    B.add('vc', ico(2,.14,2), '#4aa54e', (cx,cy,z+51), (19,19,12))
    for k in range(34):
        a=R.random()*TAU; d=R.uniform(12,30); B.add('em2', ico(1), R.choice(['#c9ff7a','#ffe27a','#7affd9']), (cx+math.cos(a)*d,cy+math.sin(a)*d,z+R.uniform(14,36)), .5, jit=0)
    CIRC.append((cx,cy,10))
    plant('grass', scatter(110,cx,cy,r-2,pmin=2,r0=14), 1,2.2); plant('flowerw', scatter(26,cx,cy,r-6,pmin=2,r0=14), .9,1.4); plant('oak1', scatter(14,cx,cy,r-4,pmin=2,r0=34,spacing=10), .7,1.0,.5)

def isle_wreck(B, cx, cy, z, r):
    hull,deck='#5a3b25','#7b5430'
    for x,y,a,ry,L in ((cx-7,cy+3,.5,-.22,17),(cx+12,cy-9,-.3,.38,12)):
        zz=Z(x,y); B.group(x,y,zz,a)
        B.add('vc', box(), hull, (0,0,-.8), (L,8,4), ry=ry)
        for i in range(int(L/2.4)):
            for s in (-1,1): B.add('vc', box(), deck, (-L/2+1.4+i*2.4, s*4.1, 1.8), (.5,.5,R.uniform(2.4,4.6)), ry=ry, rx=-s*.22)
        B.add('vc', cyl(6,.45,.3), '#3b2a1a', (1,0,1), (1,1,13), ry=.5+ry, rx=.2); B.add('vc', box(), '#d9d0ba', (4.5,0,7), (.2,6,4.5), ry=.5+ry, rx=.2)
        B.ungroup(); CIRC.append((x,y,L*.38))
    for k in range(16):
        x,y=cx+R.uniform(-24,24), cy+R.uniform(-24,24); zz=Z(x,y)
        if zz<SEA+.6: continue
        B.add('vc', cyl(8,.9,.9), '#8a5a32', (x,y,zz-.2), (1,1,1.7)); B.add('metal', torus(1,.08,10,4), '#777f8a', (x,y,zz+.4), (.95,.95,.95))
    x,y=cx+4,cy+14; zz=Z(x,y); B.add('vc', box(), '#6b4528', (x,y,zz), (4,2.6,1.8)); B.add('em', box(), '#ffd24a', (x,y,zz+1.8), (3.4,2.0,.5), jit=0)
    plant('palm', scatter(12,cx,cy,r-6,pmin=2,spacing=10), .8,1.1,.5)

def isle_prism(B, cx, cy, z, r):
    for k,col in enumerate(('#e23ad0','#8a4dff','#3ad6e2','#ffd24a','#5be37a','#ff6a1f')):
        a=k*TAU/6; crystal(B,cx+math.cos(a)*11,cy+math.sin(a)*11,Z(cx,cy)-.5,2.2,col); CIRC.append((cx+math.cos(a)*11,cy+math.sin(a)*11,2.6))
    crystal(B,cx,cy,z-.5,4.6,'#f4eaff'); CIRC.append((cx,cy,5))
    for q in range(3): B.add('em2', torus(1,.014,64,4), ['#e23ad0','#3ad6e2','#ffd24a'][q], (cx,cy,z+24+q*3), (17-q*4,)*3, rx=.25*(q-1), ry=.2*q, jit=0)
    for n in ('crypink','cryviolet','crycyan'): plant(n, scatter(9,cx,cy,r-4,pmin=2,r0=20,spacing=7), .8,1.8,.8)
    plant('rockpurple', scatter(26,cx,cy,r-2,pmin=2,r0=18), .7,2,.8)

def isle_ruins(B, cx, cy, z, r):
    stone='#c9c1a4'
    B.add('vc', box(), '#aaa387', (cx,cy,z-.7), (34,26,1.2))
    for i in range(6):
        for s in (-1,1):
            x,y=cx-15+i*6, cy+s*11; h=R.choice([3.5,6,11,11])
            B.add('vc', cyl(10,1,.86), stone, (x,y,z), (1.4,1.4,h)); CIRC.append((x,y,1.6))
            if h>10: B.add('vc', box(), '#b7af93', (x,y,z+h), (3.6,3.6,1.1))
    for x in (-19,19):
        for s in (-1,1): B.add('vc', box(), stone, (cx+x,cy+s*4.5,z), (2.6,2.6,12)); CIRC.append((cx+x,cy+s*4.5,1.7))
        B.add('vc', box(), '#b7af93', (cx+x,cy,z+12), (3,13,2))
    for k in range(10):
        x,y=cx+R.uniform(-20,20), cy+R.uniform(-18,18); B.add('vc', cyl(10), stone, (x,y,Z(x,y)+.5), (1.1,1.1,R.uniform(2,6)), ry=math.pi/2, rz=R.random()*3)
    B.add('em2', ico(1), '#ffe9a0', (cx,cy,z+6), 1.2, jit=0); B.add('vc', cyl(6,1.4,.8), stone, (cx,cy,z), (1,1,3))
    plant('grass', scatter(90,cx,cy,r-2,pmin=2), 1,2); plant('oak0', scatter(12,cx,cy,r-3,pmin=2,r0=28,spacing=10), .8,1.1,.5)

def isle_jade(B, cx, cy, z, r):
    _ring(B,cx,cy,z,40,'#4affa0',12,11,'#3f6b55')
    for k in range(4):
        a=k*TAU/4+TAU/8; crystal(B,cx+math.cos(a)*62,cy+math.sin(a)*62,Z(cx+math.cos(a)*62,cy+math.sin(a)*62)-.5,2.8,'#3fe08a')
    plant('pine', scatter(50,cx,cy,r-3,pmin=2,r0=54,spacing=7), .9,1.5,.5)
def isle_bone(B, cx, cy, z, r):
    _ring(B,cx,cy,z,40,'#ffd9a0',10,9,'#b7a986',cap=False)
    for k in range(8):   # a titan's ribs
        x=cx-28+k*8; h=14-abs(k-3.5)*1.6
        for s in (-1,1):
            y=cy+s*52; B.add('vc', cyl(6,1.5,1.0), '#e8e0c8', (x,y,Z(x,y)-1), (1,1,h), rx=s*.16); B.add('vc', cyl(6,1.0,0), '#efe8d4', (x,y-s*(h*.16),Z(x,y)+h-1.6), (1,1,h*.7), rx=s*.95); CIRC.append((x,y,1.7))
    plant('rocksand', scatter(46,cx,cy,r-3,pmin=2,r0=50), .8,2.6,.8); plant('dead', scatter(16,cx,cy,r-5,pmin=2,r0=58,spacing=10), .8,1.2,.5)
def isle_obsidian(B, cx, cy, z, r):
    _ring(B,cx,cy,z,40,'#ff3b2f',10,13,'#17111a')
    for k in range(20):
        a=k*TAU/20; x,y=cx+math.cos(a)*61, cy+math.sin(a)*61
        B.add('vc', cyl(4,1,0), '#120c16', (x,y,Z(x,y)-2), (R.uniform(2.4,4),)*2+(R.uniform(10,28),), rz=a, ry=R.uniform(.05,.35)); CIRC.append((x,y,2.6))
    for k in range(5):
        a=k*TAU/5; B.add('lava', cyl(10), '#ff3a12', (cx+math.cos(a)*51,cy+math.sin(a)*51,Z(cx+math.cos(a)*51,cy+math.sin(a)*51)-.1), (4.5,3.4,.5), rz=a, jit=0)
def isle_maelstrom(B, cx, cy, z, r):
    _ring(B,cx,cy,z,38,'#4ae0ff',8,10,'#3d5866')
    for q,(rad,hh) in enumerate(((66,5),(50,24),(34,38))): B.add('em2', torus(1,.006+.002*q,96,4), '#4ae0ff', (cx,cy,z+hh), (rad,rad,rad*.7), rx=.06*q, jit=0)
    plant('rockstone', scatter(50,cx,cy,r-3,pmin=2,r0=47), .9,2.8,.8); plant('crycyan', scatter(16,cx,cy,r-5,pmin=2,r0=47,spacing=8), .9,1.8,.8)

_BUILD={'dojo':isle_dojo,'eclipse':isle_eclipse,'skull':isle_skull,'jungle':isle_jungle,'volcano':isle_volcano,'glacier':isle_glacier,
        'worldtree':isle_worldtree,'wreck':isle_wreck,'prism':isle_prism,'ruins':isle_ruins,'jade':isle_jade,'bone':isle_bone,
        'obsidian':isle_obsidian,'maelstrom':isle_maelstrom}
for _i,(name,a,d,rad,hh,fr,gc) in enumerate(THEMED):
    _cx,_cy=P(a,d)
    _BUILD[name](MB('isle_'+name, 101+_i), _cx, _cy, Z(_cx,_cy), rad)
    # a small jetty and boat on the side that faces home, where players will land later
    _f=math.atan2(-_cy,-_cx); _t=rad-18
    while Z(_cx+math.cos(_f)*_t, _cy+math.sin(_f)*_t)>SEA+1.0 and _t<rad+30: _t+=2
    J=MB('jetties',151); _x0,_y0=_cx+math.cos(_f)*(_t-7), _cy+math.sin(_f)*(_t-7)
    for k in range(9):
        x,y=_x0+math.cos(_f)*k*2, _y0+math.sin(_f)*k*2
        J.add('vc', box(), '#8b6238' if k%2 else '#7b5430', (x,y,SEA+1.4), (1.9,4,.4), rz=_f, jit=.1)
        if k%3==0:
            for s in (-1,1): J.add('vc', cyl(6,.4,.35), '#57391f', (x-math.sin(_f)*s*2,y+math.cos(_f)*s*2,SEA-4), (1,1,7))
    DECKS.append((_x0,_y0,_x0+math.cos(_f)*17,_y0+math.sin(_f)*17,2.0,SEA+1.8))
    bx,by=_x0+math.cos(_f)*12-math.sin(_f)*5, _y0+math.sin(_f)*12+math.cos(_f)*5
    J.add('vc', box(), '#6b4528', (bx,by,SEA-.2), (6,2.6,1.1), rz=_f); J.add('vc', box(), '#a57c4c', (bx,by,SEA+.8), (4.6,2,.2), rz=_f)
