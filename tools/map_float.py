# Floating islands and the updrafts that carry you up to them. Run inside tools/mapgen.py's namespace.
def vent(B, x, y, z, to, col='#7fe8ff'):
    """an updraft pad: step on it and it throws you to `to` = (x, y, z)"""
    B.add('vc', cyl(10), '#5b6472', (x,y,z-.6), (3.4,3.4,1.0), jit=0)
    B.add('em', torus(1,.14,28,4), col, (x,y,z+.5), (2.6,2.6,1.4), jit=0)
    B.add('em', torus(1,.1,20,4), col, (x,y,z+.55), (1.4,1.4,1.0), jit=0)
    for k in range(5):
        a=k*TAU/5; B.add('em2', ico(1), col, (x+math.cos(a)*1.7,y+math.sin(a)*1.7,z+2.0+k*1.3), .28, jit=0)
    VENTS.append((x,y,z+.4,to[0],to[1],to[2]))

def floatisle(B, x, y, top, r, leaf='#5fae4e', rockc='#6d5f52', glow='#7fe8ff', trees=True, fall=True):
    depth=r*1.25
    B.add('vc', cyl(11,.1,1.0), rockc, (x,y,top-depth-1.0), (r*.98,r*.98,depth), jit=.12)
    B.add('vc', cyl(11,.3,1.0), '#57493f', (x+r*.25,y-r*.15,top-depth*1.35), (r*.45,r*.45,depth*.75), jit=.14)
    B.add('vc', cyl(20,.94,1.0), leaf, (x,y,top-1.2), (r,r,1.2), jit=.03)
    for k in range(int(r*.7)):
        a=R.random()*TAU; d=R.uniform(.82,.98)*r
        B.add('vc', ico(1,.22,k%8), rockc, (x+math.cos(a)*d,y+math.sin(a)*d,top-R.uniform(1.4,3.6)), R.uniform(1.0,2.6), jit=.14)
    for k in range(5):   # crystals hanging underneath
        a=k*TAU/5+R.random(); d=R.uniform(.3,.6)*r; zz=top-depth*(.55+.25*R.random())
        B.add('em2', cyl(4,0,1), glow, (x+math.cos(a)*d,y+math.sin(a)*d,zz-3.4), (.8,.8,3.6), jit=0)
    if trees:
        for k in range(int(r/3.2)):
            a=k*TAU/max(1,int(r/3.2))+.5; d=R.uniform(.55,.82)*r
            px,py=x+math.cos(a)*d,y+math.sin(a)*d
            (oak if k%3 else pine)(B,px,py,top-.2,R.uniform(.8,1.25))
    if fall:
        a=math.atan2(-y,-x)+.9; px,py=x+math.cos(a)*(r*.99),y+math.sin(a)*(r*.99)
        B.add('water', box(), '#8fe0ff', (px,py,top-depth*.62), (.5,2.2,depth*1.2), rz=a, jit=.08)
        B.add('water', cyl(16), '#8fe0ff', (x+math.cos(a)*r*.62,y+math.sin(a)*r*.62,top-.25), (r*.2,r*.2,.34), jit=0)

def _pt(deg, d, z): x,y=P(deg,d); return (x,y,z)
def _edge(a, b, inset):
    """a point on island a near its rim, on the side facing island b"""
    ax,ay,at,ar=a; dx,dy=b[0]-ax,b[1]-ay; L=math.hypot(dx,dy) or 1
    return (ax+dx/L*(ar-inset), ay+dy/L*(ar-inset), at)

def build_floats():
    B=MB('floats', 191)
    def add(x,y,top,r,**k): floatisle(B,x,y,top,r,**k); FLOATS.append((x,y,top,r)); return (x,y,top,r)
    # the sky road out of camp: three steps up to the Sky Citadel
    a=add(*P(48,86), Z(0,0)+28, 15)
    b=add(*P(66,152), Z(0,0)+52, 20, leaf='#74b95a')
    c=add(*P(55,232), Z(0,0)+80, 36, leaf='#8fbf6a', rockc='#8a8378', glow='#ffd76a', trees=False)
    vx,vy=P(30,44); vent(B,vx,vy,Z(vx,vy),_edge(a,(vx,vy),4))
    vent(B,*_edge(a,b,3.4),_edge(b,a,5))
    vent(B,*_edge(b,c,3.4),_edge(c,b,7),col='#ffd76a')
    vent(B,*_edge(c,a,5),(*P(36,40),Z(*P(36,40))))
    x,y,top,r=c   # the citadel: a ring of broken columns round a golden heart
    for k in range(14):
        an=k*TAU/14; px,py=x+math.cos(an)*25,y+math.sin(an)*25; h=R.choice([4,7,12,12])
        B.add('vc', cyl(8,1,.85), '#e8dfc4', (px,py,top-.3), (1.3,1.3,h))
        if h>10: B.add('em2', ico(1), '#ffd76a', (px,py,top+h+1.4), .8, jit=0)
    for q in (18,11,5): B.add('em', torus(1,.3/q,64,4), '#ffd76a', (x,y,top+.22), (q,q,q*.5), jit=0)
    crystal(B,x,y,top+1,2.6,'#ffe9a0')
    # one island hovering on the way to each far land, each in its colours
    for deg,d,h,r,leaf,glow in ((113,238,34,19,'#6fb0d8','#aef0ff'),(-8,236,38,18,'#8a93a8','#fff23a'),
                                 (-128,238,36,19,'#d8eef8','#8fd8ff'),(172,240,42,21,'#4a2f6e','#d06aff'),
                                 (-68,238,32,17,'#4a5a48','#7dff9a'),(8,240,40,18,'#7a3a2a','#ff8a3a')):
        x,y=P(deg,d); gx,gy=P(deg,d-46); top=Z(x,y)+h
        i=add(x,y,top,r,leaf=leaf,glow=glow)
        vent(B,gx,gy,Z(gx,gy),_edge(i,(gx,gy),5),col=glow)
        vent(B,x+math.cos(math.radians(deg))*(r-4),y+math.sin(math.radians(deg))*(r-4),top,(*P(deg+4,d+40),Z(*P(deg+4,d+40))),col=glow)
        crystal(B,x,y,top,1.6,glow)

build_floats()
# the new little islands get palms, rocks and something glowing to sail out to
_GL=['#7fe8ff','#ffd76a','#ff8ad0','#8dff8a','#c99aff']
for _k,(_a,_d,_rad,_h) in enumerate(ISLES[7:]):
    _cx,_cy=P(_a,_d); _B=MB('islets', 211+_k)
    plant('palm' if _k%2 else 'pine', scatter(9,_cx,_cy,_rad-6,pmin=1,spacing=7), .8,1.3,.5)
    plant('rockstone', scatter(12,_cx,_cy,_rad-3,pmin=1), .6,1.8,.8)
    plant('grass', scatter(40,_cx,_cy,_rad-4,pmin=1), 1,2)
    if Z(_cx,_cy)>SEA+1:
        crystal(_B,_cx,_cy,Z(_cx,_cy)-.4,1.8,_GL[_k%5]); CIRC.append((_cx,_cy,2.2))
