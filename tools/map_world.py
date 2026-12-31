# Everything placed on the map. Run inside tools/mapgen.py's namespace.
INST={}     # prototype name -> list of (x,y,z,scale,rot)
PROTOS={}   # prototype name -> MB groups
CIRC=[]     # colliders: (x, y, r)
RECT=[]     # colliders: (x, y, half_w, half_d, angle)
FLOATS=[]   # floating islands: (x, y, top height, radius)
VENTS=[]    # updraft pads: (x, y, z, to_x, to_y, to_z)
DECKS=[]    # walkable bridges: (x0, y0, x1, y1, half_width, z)
BOSSAT={}   # island name -> (x, y) where its boss stands
SPINS=[]    # turning cogs, drawn by the game
SMOKE=[]    # chimney mouths: (x, y, z)

def proto(name, fn):
    B=MB(name, hash_(name)); B.store={}; fn(B); PROTOS[name]=B.store
def hash_(s): return sum(ord(c)*(i+7) for i,c in enumerate(s))
def put(name, x, y, z, s=1., rz=0.): INST.setdefault(name,[]).append((x,y,z,s,rz))

for i,(g,) in enumerate((('#3f9a3a',),('#63ad45',),('#2f8a45',))):
    def _oak(B,g=g):
        B.add('vc', cyl(6,.42,.24), '#6b4a32', (0,0,-.3), (1,1,3.6))
        for dx,dy,dz,rr in ((0,0,4.6,2.1),(1.1,.4,3.7,1.4),(-1.0,-.6,4.0,1.5),(.1,-.2,6.0,1.3)):
            B.add('vc', ico(1,0.18,int(dz*3)%8), g, (dx,dy,dz), rr, rz=dz, jit=.1)
    proto('oak%d'%i, _oak)
proto('pine', lambda B: pine(B,0,0,0,1.))
proto('snowpine', lambda B: pine(B,0,0,0,1.,snow=True,leaf='#2c5a5e'))
for n,c in (('rock','#8a8f99'),('rockdark','#2c2430'),('rockstone','#737b8c'),('rockice','#aebfd2'),('rocksand','#c9b07a'),('rockpurple','#2e2048')):
    proto(n, lambda B,c=c: rock(B,0,0,0,1.,c,rz=0))
for n,c in (('crypink','#e23ad0'),('cryviolet','#8a4dff'),('crycyan','#3ad6e2'),('crygold','#ffd24a'),('cryice','#9fdcff'),('cryember','#ff6a1f'),('crygreen','#5be37a')):
    proto(n, lambda B,c=c: crystal(B,0,0,0,1.,c))
def _dead(B, col='#1f1718'):
    B.add('vc', cyl(5,.6,.22), col, (0,0,-.4), (1,1,5))
    for k in range(3):
        a=k*2.1; B.add('vc', cyl(4,.2,.03), col, (0,0,2.2+k*.8), (1,1,2.2), rz=a, ry=1.0)
proto('dead', _dead)
def _spike(B): B.add('vc', cyl(5,1,0), '#171018', (0,0,-.5), (1,1,3))
proto('spike', _spike)
def _spire(B):
    B.add('vc', cyl(6,1,.45), '#596173', (0,0,-.8), (1.4,1.4,8)); B.add('vc', cyl(6,.55,0), '#8791a5', (0,0,7.2), (1.4,1.4,3))
proto('spire', _spire)
def _willow(B):
    B.add('vc', cyl(6,.75,.3), '#3e3129', (0,0,-.8), (1,1,7))
    B.add('vc', ico(1,.2,3), '#4a6a3a', (0,0,7.4), (3.4,3.4,1.5))
    for k in range(8):
        a=k*TAU/8; B.add('vc', cyl(4,.16,0), '#6f8a52', (math.cos(a)*2.4,math.sin(a)*2.4,6.8), (1,1,-3))
proto('willow', _willow)
for n,c in (('shroomp','#c24ad9'),('shroomc','#4ad9c2')):
    def _m(B,c=c):
        B.add('vc', cyl(7,.3,.22), '#d9cfc0', (0,0,0), (1,1,1.8)); B.add('vc', cyl(9,1,0), c, (0,0,1.7), (1.25,1.25,1.0)); B.add('em', ico(1), '#f4e9ff', (.45,0,2.25), .16, jit=0)
    proto(n, _m)
def _palm(B):
    x=0.
    for i in range(5):
        B.add('vc', cyl(6,.42-i*.04,.36-i*.04), '#8a6a42', (x,0,i*1.5-.2), (1,1,1.65), ry=.12+i*.02); x+=math.sin(.12+i*.02)*1.5
    for k in range(7):
        a=k*TAU/7
        for j,(d,zz,w) in enumerate(((1.1,8.0,1.1),(2.6,7.6,.9),(3.9,6.7,.5))):
            B.add('vc', box(), ['#3f9a3a','#4fae44'][k%2], (x+math.cos(a)*d, math.sin(a)*d, zz), (1.7,w,.14), rz=a, ry=.15+j*.3)
    for k in range(3): B.add('vc', ico(1), '#6b4a2a', (x+math.cos(k*2.1)*.5, math.sin(k*2.1)*.5, 7.3), .42)
proto('palm', _palm)
def _tuft(B):
    for k in range(3): B.add('vc', cyl(3,.2,0), ['#5f9e3f','#72ae4a','#4f8c3a'][k], (math.cos(k*2.1)*.4,math.sin(k*2.1)*.4,-.1), (1,1,.9+k*.15), ry=(k-1)*.25, rz=k)
proto('grass', _tuft)
for n,c in (('flowerp','#ff6f91'),('flowery','#ffe14a'),('flowerw','#ffffff')):
    def _f(B,c=c):
        for k in range(4):
            px,py=math.cos(k*1.7)*(0.5+k*.3), math.sin(k*1.7)*(0.5+k*.3)
            B.add('vc', cyl(4,.05,.05), '#4f8a35', (px,py,0), (1,1,.7)); B.add('vc', ico(1), c, (px,py,.8), .22)
    proto(n, _f)

R=random.Random(99)
def free(x,y,pmin=7,zmin=SEA+1.2,zmax=999):
    if math.hypot(x,y)<HUB_R+8: return False
    lx,ly=c2l(x,y)
    if max(abs(lx),abs(ly))<62: return False
    if any(math.hypot(x-LC[i][0],y-LC[i][1])<ARENA_R+4 for i in LC): return False
    if any(math.hypot(x-ax,y-ay)<19 for ax,ay in CAMPS): return False
    if dpath(x,y)<pmin: return False
    z=Z(x,y); return zmin<z<zmax
def scatter(n, cx, cy, r1, pmin=7, zmin=SEA+1.2, zmax=999, spacing=0., r0=0., tries=25):
    out=[]; cells={}
    for _ in range(n*tries):
        if len(out)>=n: break
        a=R.random()*TAU; r=math.sqrt(R.random()*(r1*r1-r0*r0)+r0*r0); x=cx+math.cos(a)*r; y=cy+math.sin(a)*r
        if abs(x)>EXT-10 or abs(y)>EXT-10 or not free(x,y,pmin,zmin,zmax): continue
        if spacing:
            k=(int(x//spacing),int(y//spacing))
            if any((x-px)**2+(y-py)**2<spacing**2 for dx in (-1,0,1) for dy in (-1,0,1) for px,py in cells.get((k[0]+dx,k[1]+dy),())): continue
            cells.setdefault(k,[]).append((x,y))
        out.append((x,y,Z(x,y)))
    return out
def plant(name, pts, lo, hi, solid=0.):
    for x,y,z in pts:
        s=R.uniform(lo,hi); put(name,x,y,z,s,R.random()*TAU)
        if solid: CIRC.append((x,y,solid*s))

def arena(B, i, stone, glow, floor):
    cx,cy=LC[i]; z0=Z(cx,cy); ang=math.atan2(cy,cx); home=ang+math.pi
    B.add('vc', cyl(56), floor, (cx,cy,z0-.45), (42,42,.6), jit=0)
    for rr in (40.5,27,11): B.add('em', torus(1,.3/rr,72,4), glow, (cx,cy,z0+.2), (rr,rr,rr*.5), jit=0)
    for k in range(8):
        a=k*TAU/8; B.add('em', box(), glow, (cx+math.cos(a)*19,cy+math.sin(a)*19,z0+.12), (14,.4,.1), rz=a, jit=0)
    for k in range(22):
        a=k*TAU/22
        if abs((a-home+math.pi)%TAU-math.pi)<0.3: continue
        x,y=cx+math.cos(a)*55, cy+math.sin(a)*55; z=Z(x,y); h=R.uniform(8,13)
        B.add('vc', cyl(5,1.3,.85), stone, (x,y,z-1), (1.5,1.2,h), rz=a, ry=R.uniform(-.07,.07))
        B.add('vc', box(), stone, (x,y,z+h-1.2), (2.8,3.0,1.1), rz=a)
        B.add('em', box(), glow, (x-math.cos(a)*1.5,y-math.sin(a)*1.5,z+h*.3), (.2,.55,h*.36), rz=a, jit=0)
        CIRC.append((x,y,1.9))
    for s in (-1,1):
        a=home+s*0.27; x,y=cx+math.cos(a)*58, cy+math.sin(a)*58; z=Z(x,y)
        B.add('vc', box(), stone, (x,y,z-1), (3,3,16), rz=a); B.add('em2', ico(1), glow, (x,y,z+17), 1.6, jit=0); CIRC.append((x,y,2.1))

# ---- town, camps, castle
B=MB('hub',11); r=B.rng
def build_hub():
    g={'B':B,'r':r}
    src=open(os.path.join(HERE,'map_hub.py')).read(); exec(src, dict(globals(), **g))
build_hub()
CB=MB('camps',23)
exec(open(os.path.join(HERE,'map_camps.py')).read(), dict(globals(), C=CB, r=CB.rng))
_ns=dict(globals())
exec(open(os.path.join(HERE,'map_castle.py')).read().replace("MB('Map_Castle',61)","MB('castle',61)"), _ns)
M=MB('castle',5); M.group(CASTLE[0],CASTLE[1],ZC,GZ)
for x,y,sx,sy in ((0,-44,97,8),(0,44,97,8),(-44,0,8,80),(44,0,8,80)): M.add('water', box(), '#2f86a8', (x,y,-2.9), (sx,sy,.7), jit=0)
# solid castle walls (the gate stays open)
for lx,ly,hw,hd in ((0,33,33,2.4),(-33,0,2.4,33),(33,0,2.4,33),(-19.5,-33,9,2.4),(19.5,-33,9,2.4),(0,13,13,10),(-22.5,8,6,12),(22.5,12,6,9),(25,-12,4,3.5)):
    x,y=l2c(lx,ly); RECT.append((x,y,hw,hd,GZ))
for lx,ly,rr in ((-33,-33,6),(33,-33,6),(-33,33,6),(33,33,6),(-9.5,-34,4.6),(9.5,-34,4.6),(-14,-12,4.8)):
    x,y=l2c(lx,ly); CIRC.append((x,y,rr))
# moat: only the drawbridge crosses it
a0=l2c(0,-34); a1=l2c(0,-53); DECKS.append((a0[0],a0[1],a1[0],a1[1],4.3,ZC+.15))
for p in PATHS:
    V,F=ribbon(refine(p,2.6),4.8,.22); MB('roads',71).addraw('vc',V,F,'#c3a873',jit=0)

# ---- the eight lairs
def lair_meadow():
    B=MB('meadow',31); cx,cy=LC['meadow']; arena(B,'meadow','#8d9187','#c8a85a','#8aa56a')
    for n,c in (('oak0',120),('oak1',90),('oak2',80),('pine',60)): plant(n, scatter(c,cx,cy,150,spacing=6.5), .8,1.35,.5)
    plant('rock', scatter(90,cx,cy,140), .5,2.2,.8)
    for n in ('flowerp','flowery','flowerw'): plant(n, scatter(60,cx,cy,120,pmin=5), .8,1.2)
    mx,my=MILL; mz=Z(mx,my); face=math.atan2(cy-my,cx-mx)
    B.add('vc', cyl(8,1,.66), '#d8ccb4', (mx,my,mz-1), (6,6,19)); B.add('vc', cyl(8,1,0), '#8a3f34', (mx,my,mz+18), (5,5,6)); CIRC.append((mx,my,6.3))
    hub_=(mx+math.cos(face)*5.4, my+math.sin(face)*5.4, mz+15.5)
    for k in range(4):
        a=k*TAU/4+.4
        for V0,col in ((box()[0]*np.array((.35,.3,13)),'#5a3d28'), (box()[0]*np.array((2.4,.12,9.5))+np.array((1.3,0,3.2)),'#efe6d0')):
            B.addraw('vc', rotz(roty(V0,a),face+math.pi/2)+np.array(hub_), box()[1], col)
def lair_ember():
    B=MB('ember',37); cx,cy=LC['ember']; arena(B,'ember','#3b2b30','#ff6a1f','#4a3236')
    plant('dead', scatter(150,cx,cy,150,spacing=7), .7,1.4,.5); plant('spike', scatter(120,cx,cy,150,pmin=6), .8,2.8,.7); plant('rockdark', scatter(90,cx,cy,140), .6,2.4,.8)
    for x,y,z in scatter(20,cx,cy,135,pmin=11,spacing=20):
        s=R.uniform(3,7); B.add('lava', cyl(11), '#ff5a0f', (x,y,z-.2), (s,s*R.uniform(.6,.9),.42), rz=R.random()*TAU, jit=0); CIRC.append((x,y,s*.75))
    vx,vy=VOLC
    for p in LAVA:
        V,F=ribbon(refine(p,3),4.4,.5,taper=True); B.addraw('lava',V,F,'#ff5b12',jit=0)
        V,F=ribbon(refine(p,3),1.6,.7,taper=True); B.addraw('lava',V,F,'#ffb02a',jit=0)
    B.add('lava', cyl(16), '#ff6a14', (vx,vy,Z(vx,vy)+1.5), (10,10,.8), jit=0)
    for k in range(24):
        a=k*TAU/24; x,y=vx+math.cos(a)*13, vy+math.sin(a)*13; put('rockdark',x,y,Z(x,y),R.uniform(1.8,3.2),a)
    CIRC.append((vx,vy,16))
    for i in range(9): B.add('vc', ico(2,.22,i%8), ['#3a3236','#4d444a','#5f565c'][i%3], (vx+math.sin(i*1.3)*4+i*1.6, vy+math.cos(i*1.1)*4+i*.7, Z(vx,vy)+34+i*6.5), 3.6+i*.9)
def lair_storm():
    B=MB('storm',41); cx,cy=LC['storm']; arena(B,'storm','#5f6778','#ffe14a','#7c8392')
    plant('spire', scatter(95,cx,cy,150,pmin=8,spacing=9), .8,2.0,1.3); plant('rockstone', scatter(150,cx,cy,145), .6,2.6,.8)
    for ang,dist in ((0.6,104),(2.1,110),(3.6,102),(5.2,112)):
        x,y=cx+math.cos(ang)*dist, cy+math.sin(ang)*dist; z=Z(x,y)
        B.add('metal', cyl(6,.4,.14), '#b9c1d0', (x,y,z), (1,1,14)); B.add('em2', ico(1), '#fff07a', (x,y,z+14.6), 1.0, jit=0)
        for q in (6,9,12): B.add('metal', torus(1,.08,14,4), '#d9a93a', (x,y,z+q), (1.6-q*.05,1.6-q*.05,1.4))
    for k in range(20):
        a=R.random()*TAU; d=R.uniform(30,130); x,y=cx+math.cos(a)*d, cy+math.sin(a)*d; zz=R.uniform(60,76)
        for q in range(4): B.add('vc', ico(2,.18,(k+q)%8), '#565d72', (x+q*4.5-7,y+R.uniform(-3,3),zz+R.uniform(-1,1.5)), (R.uniform(5,8),R.uniform(4,6),R.uniform(2,3.2)))
def lair_marsh():
    B=MB('marsh',43); cx,cy=LC['marsh']; arena(B,'marsh','#4f5a48','#b06bff','#55603f')
    plant('willow', scatter(120,cx,cy,140,zmin=SEA-.4,spacing=8), .8,1.3,.7)
    plant('shroomp', scatter(60,cx,cy,130,zmin=SEA), .5,1.7); plant('shroomc', scatter(50,cx,cy,130,zmin=SEA), .5,1.6)
    plant('grass', scatter(260,cx,cy,130,pmin=4,zmin=SEA-1), 1.4,2.6)
    for k in range(70):
        a=R.random()*TAU; d=R.uniform(30,120); x,y=cx+math.cos(a)*d, cy+math.sin(a)*d
        B.add('em2', ico(1), R.choice(['#c9ff7a','#b98bff','#7affd9']), (x,y,max(Z(x,y),SEA)+R.uniform(2,7)), .22, jit=0)
def lair_frost():
    B=MB('frost',47); cx,cy=LC['frost']; arena(B,'frost','#8fa9c2','#7fd4ff','#cfe3f2')
    fx,fy=FLAKE
    plant('snowpine', [p for p in scatter(260,cx,cy,150,spacing=6.2) if math.hypot(p[0]-fx,p[1]-fy)>32], .8,1.45,.5)
    plant('rockice', scatter(70,cx,cy,145,pmin=6), .8,2.4,.8); plant('cryice', scatter(34,cx,cy,130,pmin=8,spacing=12), .8,2.0,.8)
    B.add('ice', cyl(28), '#a9dcf4', (fx,fy,Z(fx,fy)+.1), (27,27,.4), jit=0)
    for x,y,z in scatter(3,cx,cy,115,pmin=10,spacing=18):
        a=math.atan2(cy-y,cx-x); B.add('vc', ico(2,.03,1), '#e8f4ff', (x,y,z), (4.4,4.4,3.6)); B.add('vc', cyl(10), '#1d2b44', (x+math.cos(a)*4.2,y+math.sin(a)*4.2,z+.7), (1.25,1.25,.3), rz=a, ry=math.pi/2); CIRC.append((x,y,4.6))
def lair_rift():
    B=MB('rift',53); cx,cy=LC['rift']; arena(B,'rift','#3c2760','#ff4ad9','#35215a')
    for n in ('crypink','cryviolet','crycyan'): plant(n, scatter(28,cx,cy,145,pmin=8,spacing=9), .8,2.3,.9)
    plant('rockpurple', scatter(110,cx,cy,140,pmin=5), .6,2.2,.8); plant('spike', scatter(55,cx,cy,135,pmin=7), 1,3,.7)
    for k in range(17):
        a=k*TAU/17+R.uniform(-.1,.1); d=R.uniform(70,140); x,y=cx+math.cos(a)*d, cy+math.sin(a)*d; zz=R.uniform(24,56); s=R.uniform(3,9)
        B.add('vc', cyl(8,1,0), '#2b1c4b', (x,y,zz), (s,s,-s*1.5), rz=R.random()*TAU); B.add('vc', cyl(8), '#4a3486', (x,y,zz-.1), (s*1.04,s*1.04,s*.18))
        put('cryviolet' if k%2 else 'crypink', x,y,zz+s*.12, s*.22, k)
    for ang in (1.4,3.4,5.4):
        x,y=cx+math.cos(ang)*92, cy+math.sin(ang)*92; z=Z(x,y); face=math.atan2(cy-y,cx-x)
        B.add('vc', torus(1,.13,28,6), '#3b2a5e', (x,y,z+9), (8,8,8), ry=math.pi/2, rz=face)
        B.add('em2', torus(1,.045,28,4), '#ff5ae0', (x,y,z+9), (7,7,7), ry=math.pi/2, rz=face, jit=0)
        B.add('em', cyl(24), '#5a18a8', (x,y,z+9), (6.6,6.6,.12), ry=math.pi/2, rz=face, jit=0); CIRC.append((x,y,4))
def lair_tide():
    B=MB('tide',59); cx,cy=LC['tide']; arena(B,'tide','#4f8f94','#4ae0ff','#8fd0c0')
    plant('palm', scatter(46,cx,cy,128,spacing=9), .8,1.25,.5); plant('rocksand', scatter(40,cx,cy,126), .6,2.2,.8); plant('crycyan', scatter(14,cx,cy,118,spacing=12), .8,1.8,.8)
    for k in range(9):   # giant shells and coral
        x,y=cx+math.cos(k*.7+1)*(80+k*3), cy+math.sin(k*.7+1)*(80+k*3)
        if Z(x,y)<SEA+.6 or math.hypot(x-cx,y-cy)<ARENA_R+5: continue
        for j in range(6): B.add('vc', cyl(5,.5,.1), ['#ff7a8a','#ffb14a','#c86bff'][k%3], (x,y,Z(x,y)-.4), (1,1,R.uniform(2,5)), rz=j*1.1, ry=R.uniform(.2,.9))
def lair_sun():
    B=MB('sun',61); cx,cy=LC['sun']; arena(B,'sun','#efe2b8','#ffd24a','#e8d08a')
    plant('crygold', scatter(30,cx,cy,126,pmin=8,spacing=11), .9,2.1,.9); plant('rocksand', scatter(50,cx,cy,126), .6,2.0,.8); plant('flowery', scatter(60,cx,cy,120,pmin=5), .9,1.3); plant('palm', scatter(16,cx,cy,126,spacing=12), .8,1.1,.5)
    for k in range(10):   # white temple columns
        a=k*TAU/10+.2; x,y=cx+math.cos(a)*84, cy+math.sin(a)*84; z=Z(x,y)
        if z<SEA+.6: continue
        B.add('vc', cyl(10), '#f4ecd0', (x,y,z-1), (2,2,R.uniform(9,17))); B.add('vc', box(), '#e8d9a0', (x,y,z-.4), (5.4,5.4,1.2)); CIRC.append((x,y,2.4))
    for q in range(3): B.add('em2', torus(1,.012,64,4), '#fff0a0', (cx,cy,44+q*6), (30-q*7,30-q*7,30-q*7), jit=0)
for f in (lair_meadow,lair_ember,lair_storm,lair_marsh,lair_frost,lair_rift,lair_tide,lair_sun): f()

# ---- bridges to the two island lairs
def bridge(x0,y0,x1,y1,hw=4.2):
    B=MB('bridges',67); L=math.hypot(x1-x0,y1-y0); a=math.atan2(y1-y0,x1-x0); zt=max(Z(x0,y0),Z(x1,y1),SEA+2.2)
    DECKS.append((x0,y0,x1,y1,hw,zt)); n=int(L/1.9)
    for i in range(n):
        t=(i+.5)/n; B.add('vc', box(), '#8b6238' if i%2 else '#7b5430', (x0+(x1-x0)*t, y0+(y1-y0)*t, zt-.5), (L/n*.94,hw*2+.6,.5), rz=a, jit=.1)
    nx,ny=-math.sin(a), math.cos(a)
    for i in range(int(L/14)+1):
        t=i/max(1,int(L/14))
        for s in (-1,1):
            x,y=x0+(x1-x0)*t+nx*s*(hw+.2), y0+(y1-y0)*t+ny*s*(hw+.2)
            B.add('vc', cyl(6,.6,.5), '#6e6a70', (x,y,-14), (1.3,1.3,zt+14)); B.add('vc', box(), '#57391f', (x,y,zt), (.5,.5,2.2))
            if i%3==0: B.add('em', ico(1), '#ffd98a', (x,y,zt+2.6), .45, jit=0)
    for s in (-1,1): B.add('vc', box(), '#57391f', ((x0+x1)/2+nx*s*(hw+.2), (y0+y1)/2+ny*s*(hw+.2), zt+1.5), (L,.3,.3), rz=a)
for sx in (1,-1):
    # walk out from each coast until the sea, then span to the island
    xa=sx*360
    while Z(xa+sx*4,0)>SEA+1.6 and abs(xa)<600: xa+=sx*3
    xb=sx*730
    while Z(xb-sx*4,0)>SEA+1.6 and abs(xb)>450: xb-=sx*3
    bridge(xa-sx*6,0,xb+sx*6,0)
    V,F=ribbon(refine([(xb,0),(sx*(730-58),0)],3),4.8,.22); MB('roads',71).addraw('vc',V,F,'#d8c48a',jit=0)

# ---- small islands, the sea-boss ring, a pier and ships
SI=MB('isles',73)
for k,(a,d,rad,h) in enumerate(ISLES):
    cx,cy=P(a,d)
    plant('palm', scatter(int(rad/4),cx,cy,rad,pmin=2,spacing=7), .7,1.2,.5); plant('rock', scatter(int(rad/5),cx,cy,rad,pmin=2), .8,2.4,.8); plant('grass', scatter(int(rad),cx,cy,rad,pmin=2), 1,2)
    z=Z(cx,cy)
    if k%3==0: SI.add('vc', cyl(6,1,.6), '#cfc6b0', (cx,cy,z-1), (3.4,3.4,22)); SI.add('em2', ico(1), '#fff0a0', (cx,cy,z+23), 2.2, jit=0); SI.add('vc', cyl(6,1,0), '#a5473a', (cx,cy,z+25.5), (4,4,4)); CIRC.append((cx,cy,3.8))
    elif k%3==1: crystal(SI,cx,cy,z,2.6,'#5be37a')
    else:
        for q in range(7): SI.add('vc', box(), '#8d897f', (cx+math.cos(q*.9)*9, cy+math.sin(q*.9)*9, Z(cx+math.cos(q*.9)*9, cy+math.sin(q*.9)*9)-1), (2.2,2.2,R.uniform(4,10)), rz=q)
sx_,sy_=SEA_RING
for k in range(12):
    a=k*TAU/12; x,y=sx_+math.cos(a)*48, sy_+math.sin(a)*48
    SI.add('vc', cyl(5,1.3,.7), '#3d5866', (x,y,-15), (3,3,R.uniform(24,34)), rz=a, ry=R.uniform(-.12,.12)); SI.add('em2', ico(1), '#4ae0ff', (x,y,SEA+7), 1.1, jit=0)
SI.add('em', torus(1,.006,96,4), '#4ae0ff', (sx_,sy_,SEA+.35), (40,40,10), jit=0)
def ship(x,y,a,sail):
    SI.group(x,y,SEA,a)
    SI.add('vc', box(), '#6b4528', (0,0,-.6), (20,6.4,2.8)); SI.add('vc', gable(), '#6b4528', (11.6,0,.6), (4,6.4,1.6), rz=math.pi/2)
    SI.add('vc', box(), '#57391f', (-7.5,0,2.2), (6,6.6,2.2)); SI.add('vc', box(), '#8b6238', (2,0,2.1), (13,6.8,.3))
    for mx,h in ((4,19),(-3,15)):
        SI.add('vc', cyl(6,.35,.2), '#3b2a1a', (mx,0,2), (1,1,h)); SI.add('vc', box(), sail, (mx+.5,0,h*.42), (.25,9,h*.48)); SI.add('vc', box(), '#3b2a1a', (mx+.4,0,h*.92), (.3,10,.3))
    SI.add('em', ico(1), '#ffcf6e', (-10.4,0,5.2), .5, jit=0); SI.ungroup()
ship(*P(14,600), 2.2, '#efe6d0'); ship(*P(-42,610), 0.4, '#c9483a'); ship(*P(100,640), 3.4, '#efe6d0'); ship(*P(205,600), 5.0, '#3f5f8a')

# ---- countryside filler
for n,c,lo,hi,solid in (('oak0',220,.8,1.3,.5),('oak1',180,.8,1.3,.5),('pine',150,.8,1.3,.5),('rock',180,.5,2.0,.8),('grass',2400,.8,1.5,0),('flowerw',60,.8,1.1,0),('flowery',50,.8,1.1,0),('palm',60,.7,1.0,.5)):
    if n=='grass': plant(n, scatter(c,0,0,330,pmin=4.5), lo,hi)
    elif n=='palm': plant(n, scatter(c,0,0,540,zmax=SEA+3.0,r0=430,spacing=12), lo,hi,solid)
    else:
        pts=[p for p in scatter(c,0,0,490,spacing=9,zmin=SEA+2.4) if all(math.hypot(p[0]-LC[i][0],p[1]-LC[i][1])>135 for i in LC)]
        plant(n, pts, lo,hi,solid)

# ---------------- write it out ----------------
def export(path):
    blob=bytearray()
    def push(arr):
        while len(blob)%4: blob.append(0)
        off=len(blob); blob.extend(arr.tobytes()); return off
    def mesh(d):
        V=np.vstack(d['V']); C=np.vstack(d['C']); F=np.array(d['F'],np.uint32)
        o=V.min(0); sc=max(float((V.max(0)-o).max()),1e-6)/65535.
        q=np.round((V-o)/sc).astype(np.uint16); col=np.round(srgb(C)*255).astype(np.uint8)
        wide=len(V)>65535
        return {'o':[round(float(v),4) for v in o],'s':sc,'n':len(V),'v':push(q),'c':push(col),'t':len(F),'i':push(F.astype(np.uint32 if wide else np.uint16)),'w':4 if wide else 2}
    H16=np.round(GH*50).astype(np.int16); col=np.round(srgb(colours())*255).astype(np.uint8)
    patches=[{'id':q['id'],'x0':round(float(q['x0']),2),'y0':round(float(q['y0']),2),'n':q['n'],'cell':PCELL,'cliff':q['cliff'],
              'h':push(np.round(q['h']*50).astype(np.int16)),'col':push(np.round(srgb(q['col'])*255).astype(np.uint8))} for q in PATCHES]
    head={'v':3,'patches':patches,'n':N,'cell':CELL,'ext':EXT,'sea':SEA,'h':push(H16),'col':push(col),'meshes':[],'protos':{},'inst':{}}
    for (grp,kind),d in GROUPS.items(): head['meshes'].append(dict(mesh(d), g=grp, k=kind))
    for name,store in PROTOS.items():
        if name in INST: head['protos'][name]=[dict(mesh(d), k=kind) for (_,kind),d in store.items()]
    for name,l in INST.items():
        a=np.array([(x,y,z,s,rz%TAU) for x,y,z,s,rz in l],np.float32); head['inst'][name]={'n':len(l),'o':push(a)}
    rnd=lambda l:[[round(float(v),2) for v in t] for t in l]
    head.update(circ=rnd(CIRC), rect=rnd(RECT), decks=rnd(DECKS),
        lairs={i:[round(LC[i][0],2), round(LC[i][1],2), round(Z(*LC[i]),2)] for i in LC}, arena=ARENA_R, hub=HUB_R,
        paths=[rnd(p) for p in PATHS], camps=rnd(CAMPS), castle=rnd([CASTLE])[0], isles=rnd([(*P(a,d),r) for a,d,r,h in ISLES]+[(*P(t[1],t[2]),t[3]) for t in THEMED]), named={t[0]:[round(float(v),2) for v in (*P(t[1],t[2]),t[3],*BOSSAT.get(t[0],P(t[1],t[2])))] for t in THEMED}, spins=SPINS, spots={k:[round(float(v[0]),2),round(float(v[1]),2)] for k,v in BOSSAT.items()}, smoke=rnd(SMOKE), searing=rnd([SEA_RING])[0], floats=rnd(FLOATS), vents=rnd(VENTS))
    js=json.dumps(head,separators=(',',':')).encode()
    while (len(js)+4)%4: js+=b' '
    os.makedirs(os.path.dirname(path),exist_ok=True)
    open(path,'wb').write(struct.pack('<I',len(js))+js+bytes(blob))
    tris=sum(m['t'] for m in head['meshes'])
    inst_tris=sum(sum(m['t'] for m in head['protos'][n])*head['inst'][n]['n'] for n in head['protos'])
    print('map.bin %.2f MB, unique tris %d, instanced tris %d, instances %d, grid %d' % ((len(js)+len(blob))/1e6, tris, inst_tris, sum(v['n'] for v in head['inst'].values()), N))
