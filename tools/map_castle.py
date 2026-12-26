# The castle. Run inside tools/mapgen.py's namespace.
B=MB('Map_Castle',61); r=B.rng
B.group(CASTLE[0],CASTLE[1],ZC,GZ)
ST='#b4aea6'; ST2='#8f8a86'; DK='#4a4550'; ROOF='#34568f'; GOLD='#e8bb45'; WOOD='#6b4528'; RED='#a52a2e'; GLOW='#ffcf6e'

def merlons(x0,y0,x1,y1,z,depth=1.0):
    L=math.hypot(x1-x0,y1-y0); a=math.atan2(y1-y0,x1-x0); n=max(1,int(L/2.6))
    for i in range(n):
        t=(i+.5)/n; B.add('vc', box(), ST, (x0+(x1-x0)*t, y0+(y1-y0)*t, z), (1.3,depth,1.5), rz=a, jit=.09)
def wall(x0,y0,x1,y1,h=12.,th=3.2):
    L=math.hypot(x1-x0,y1-y0); a=math.atan2(y1-y0,x1-x0); cx,cy=(x0+x1)/2,(y0+y1)/2
    B.add('vc', box(), ST2, (cx,cy,-1.2), (L,th+1.0,2.6), rz=a)
    B.add('vc', box(), ST, (cx,cy,1.2), (L,th,h-1.2), rz=a)
    B.add('vc', box(), ST2, (cx,cy,h), (L,th+.7,.7), rz=a)
    nx,ny=-math.sin(a)*(th/2), math.cos(a)*(th/2)
    for s in (-1,1): merlons(x0+nx*s,y0+ny*s,x1+nx*s,y1+ny*s,h+.7,.75)
    # arrow slits and stone courses
    for i in range(int(L/6)):
        t=(i+.5)/int(L/6)
        for s in (-1,1): B.add('vc', box(), DK, (x0+(x1-x0)*t+nx*s*1.02, y0+(y1-y0)*t+ny*s*1.02, h*.55), (.45,.14,2.0), rz=a)
    for i in range(int(L*.9)):
        t=r.random(); s=r.choice((-1,1))
        B.add('vc', box(), r.choice([ST2,'#c3beb4','#a19b95']), (x0+(x1-x0)*t+nx*s*1.01, y0+(y1-y0)*t+ny*s*1.01, r.uniform(1.6,h-1.4)), (r.uniform(.9,1.9),.1,.55), rz=a)
def tower(x,y,rad,h,roofh,roof=ROOF,flag=True,windows=True,base=-1.5):
    B.add('vc', cyl(12,1.15,1.0), ST2, (x,y,base), (rad,rad,3.4-base))
    B.add('vc', cyl(12), ST, (x,y,3.2), (rad,rad,h-3.2))
    for q in (h*.45, h-1.8): B.add('vc', cyl(12), ST2, (x,y,q), (rad*1.07,rad*1.07,.6))
    B.add('vc', cyl(12,1.0,1.22), ST2, (x,y,h-1.2), (rad,rad,1.6)); B.add('vc', cyl(12), ST, (x,y,h+.4), (rad*1.24,rad*1.24,1.3))
    for k in range(12):
        a=k*TAU/12+TAU/24; B.add('vc', box(), ST, (x+math.cos(a)*rad*1.14, y+math.sin(a)*rad*1.14, h+1.7), (1.0,rad*.36,1.3), rz=a)
    B.add('vc', cyl(12), ST, (x,y,h+1.7), (rad*.86,rad*.86,2.6))
    B.add('vc', cyl(12,1,0), roof, (x,y,h+4.1), (rad*1.28,rad*1.28,roofh), jit=.04)
    B.add('metal', ico(1), GOLD, (x,y,h+4.1+roofh), .55)
    if flag:
        zt=h+4.1+roofh; B.add('vc', cyl(5,.1,.08), DK, (x,y,zt), (1,1,4.2))
        V=np.array([(0,0,4.1),(3.8,0,3.2),(0,0,2.3)],float)+np.array((x,y,zt)); c,s_=math.cos(GZ),math.sin(GZ)
        W=rotz(V,GZ)+np.array((CASTLE[0],CASTLE[1],ZC)); B.addraw('vc', W, [[0,1,2]], RED)
    if windows:
        for q in (h*.3,h*.62,h*.82):
            for k in range(4):
                a=k*TAU/4+.39+q
                B.add('em', box(), GLOW, (x+math.cos(a)*rad*.99, y+math.sin(a)*rad*.99, q), (.22,.75,1.6), rz=a, jit=.1)

# corner towers and curtain walls
for sx in (-1,1):
    for sy in (-1,1): tower(sx*33,sy*33,5.4,21,11)
wall(-28,33,28,33); wall(-33,-28,-33,28); wall(33,-28,33,28)
wall(-28,-33,-11,-33); wall(11,-33,28,-33)
# side turrets mid-wall
for x,y in ((-33,0),(33,0),(0,33)): tower(x,y,3.6,17,7,'#3f679f',False)

# gatehouse
for s in (-1,1): tower(s*9.5,-34,4.8,22,10,RED)
B.add('vc', box(), ST, (0,-33,9.5), (11,7,8.5)); B.add('vc', box(), ST2, (0,-33,18), (12,8,.8))
merlons(-5.5,-36.6,5.5,-36.6,18.8); merlons(-5.5,-29.4,5.5,-29.4,18.8)
for k in range(9):
    a=math.pi*k/8; B.add('vc', box(), '#d0c8ba', (math.cos(a)*5.0,-36.7,5.0+math.sin(a)*4.4), (1.9,.9,1.2), ry=-(a-math.pi/2))
for x in (-4.0,-2.4,-.8,.8,2.4,4.0): B.add('metal', box(), '#4b4f5a', (x,-35.8,6.4), (.28,.28,3.2)); B.add('metal', cyl(4,0.0001,1), '#4b4f5a', (x,-35.8,5.7), (.25,.25,.7))
for z in (7.2,8.8): B.add('metal', box(), '#4b4f5a', (0,-35.8,z), (8.6,.22,.24))
for s in (-1,1):
    B.add('vc', box(), WOOD, (s*5.0,-31.6,0), (.45,4.0,8.0))
    B.add('vc', box(), DK, (s*5.6,-37.6,5.6), (.25,.9,.25)); B.add('em2', cyl(5,1,0), '#ff9a2a', (s*5.6,-38.1,5.8), (.45,.45,1.3), jit=0)
    B.add('vc', box(), RED, (s*9.5,-39.25,8), (3.0,.15,7.5)); B.add('metal', ico(1), GOLD, (s*9.5,-39.45,12.5), (1.0,.2,1.0))
    B.add('vc', cyl(4,1,0,math.pi/4), RED, (s*9.5,-39.25,8), (2.1,.12,-2.0))
# drawbridge over the moat
for i in range(19):
    B.add('vc', box(), WOOD if i%2 else '#7d5331', (0,-36.3-i*.82,-.35), (8.6,.8,.55), jit=.12)
for s in (-1,1):
    B.add('vc', box(), '#4e321d', (s*4.3,-44,-.7), (.55,16.4,1.0))
    for q in range(6): B.add('vc', box(), '#4e321d', (s*4.3,-37.5-q*2.8,0), (.4,.4,1.6))
    B.add('vc', box(), '#4e321d', (s*4.3,-44.5,1.5), (.28,14.4,.28))
    p0=np.array((s*4.3,-36.2,10.5)); p1=np.array((s*4.3,-51.0,.6)); d=p1-p0; L=float(np.linalg.norm(d))
    for k in range(int(L/.8)):
        p=p0+d*(k/int(L/.8)); B.add('metal', torus(.36,.1,8,4), '#565b66', tuple(p), 1.0, rz=0, ry=math.pi/2 if k%2 else 0, rx=0 if k%2 else math.pi/2)
    for y in (-52,): 
        B.add('vc', box(), ST2, (s*5.6,y,-1), (2.0,2.0,5.0)); B.add('em2', ico(1), GLOW, (s*5.6,y,4.6), .7, jit=0)

# courtyard paving
B.add('vc', box(), '#7f7a73', (0,0,-.35), (62,62,.45), jit=0)
for i in range(520):
    x,y=r.uniform(-29,29), r.uniform(-29,29)
    B.add('vc', box(), r.choice(['#99938a','#878178','#a59f94']), (x,y,.05), (r.uniform(1.2,2.6),r.uniform(1.2,2.4),.12), rz=r.uniform(-.2,.2))
B.add('vc', box(), RED, (0,-17,.14), (6,28,.1)); 
for s in (-1,1): B.add('vc', box(), GOLD, (s*2.8,-17,.16), (.3,28,.1))

# keep
B.add('vc', box(), ST2, (0,13,0), (28,22,2.0))
for i in range(5): B.add('vc', box(), '#a8a29a', (0,1.6-i*.9,0), (10-i*0,1.0,2.0-i*.4))
B.add('vc', box(), ST, (0,13,2), (24,18,22)); B.add('vc', box(), ST2, (0,13,13), (25,19,.8)); B.add('vc', box(), ST2, (0,13,24), (26,20,1.0))
for x0,y0,x1,y1 in ((-12.6,3.6,12.6,3.6),(-12.6,22.4,12.6,22.4),(-12.6,3.6,-12.6,22.4),(12.6,3.6,12.6,22.4)): merlons(x0,y0,x1,y1,25)
B.add('vc', gable(), ROOF, (0,13,25), (17,14,9))
for sx in (-1,1):
    for yy in (4,22): tower(sx*12,yy,3.4,32,10,ROOF,True,True,0)
tower(0,19,6.2,46,17,'#2b4577')
# great door, windows, banners
B.add('vc', box(), '#3b2416', (0,3.9,2), (6,.5,7.4)); B.add('vc', cyl(14), '#3b2416', (0,4.15,9.4), (3,3,.5), rx=math.pi/2)
B.add('metal', torus(1,.08,24,4), GOLD, (0,3.55,9.4), (3.4,3.4,3.4), rx=math.pi/2)
for s in (-1,1):
    B.add('vc', box(), ST2, (s*3.8,3.5,2), (1.2,1.2,9)); B.add('em2', cyl(5,1,0), '#ff9a2a', (s*4.9,2.9,7), (.45,.45,1.4), jit=0)
    B.add('vc', box(), RED, (s*7.6,3.85,8), (3.0,.15,12)); B.add('metal', cyl(4,1,0), GOLD, (s*7.6,3.72,13.5), (1.2,.1,1.9)); B.add('metal', cyl(4,1,0), GOLD, (s*7.6,3.72,13.5), (1.2,.1,-1.9))
for x in (-9,-4.5,0,4.5,9):
    for z in (15.5,19.8):
        B.add('vc', box(), DK, (x,3.95,z-.3), (2.1,.25,3.2)); B.add('em', box(), GLOW, (x,3.82,z), (1.4,.15,2.3), jit=.15); B.add('vc', cyl(8), ST2, (x,3.9,z+2.9), (1.2,1.2,.3), rx=math.pi/2)
for s in (-1,1):
    for y in (8,13,18):
        for z in (6,15.5): B.add('em', box(), GLOW, (s*12.05,y,z), (.15,1.3,2.4), jit=.15)

# great hall (west), barracks and forge (east)
def hall(x,y,w,d,h,roof,wall_='#c9bfae'):
    B.add('vc', box(), ST2, (x,y,0), (w+.6,d+.6,1.0)); B.add('vc', box(), wall_, (x,y,1), (w,d,h))
    B.add('vc', gable(), roof, (x,y,h+1), (w+1.4,d+1.4,h*.75))
    for k in range(int(d/3.5)+1):
        yy=y-d/2+.3+k*(d-.6)/int(d/3.5)
        for s in (-1,1): B.add('vc', box(), WOOD, (x+s*w/2,yy,1), (.4,.4,h))
    for k in range(int(d/3.5)):
        yy=y-d/2+(k+.5)*d/int(d/3.5)
        for s in (-1,1): B.add('em', box(), GLOW, (x+s*(w/2+.06),yy,2.6), (.12,1.2,1.8), jit=.15)
    B.add('vc', box(), '#3b2416', (x,y-d/2-.08,1), (2.6,.18,3.6))
hall(-22.5,8,11,22,7,'#8a3b32'); hall(22.5,12,11,16,5.5,'#4f6a3e')
B.add('vc', box(), '#706a66', (25,-12,0), (7,6,4)); B.add('vc', gable(), '#3b3a44', (25,-12,4), (8.4,7.4,3)); B.add('vc', box(), '#5e5860', (27,-10,3), (1.8,1.8,7))
B.add('em2', box(), '#ff6a1a', (21.45,-12,.8), (.15,2.4,1.8), jit=0); B.add('metal', box(), '#3d424d', (18.5,-12,0), (1.0,2.0,1.2))
# fountain, training yard, garden
B.add('vc', torus(1,.14,24,6), ST2, (-14,-12,.5), (4.5,4.5,4.5)); B.add('water', cyl(20), '#3fa9d6', (-14,-12,.15), (4.3,4.3,.45), jit=0)
B.add('vc', cyl(8), ST, (-14,-12,0), (.9,.9,3.2)); B.add('vc', cyl(12,.5,1), ST2, (-14,-12,3.0), (2.0,2.0,.8)); B.add('em', cyl(6,1,0), '#9fe6ff', (-14,-12,3.8), (.5,.5,1.8), jit=0)
for x,y in ((12,-20),(17,-23),(12,-25)):
    B.add('vc', cyl(6,.2,.2), WOOD, (x,y,0), (1,1,2.6)); B.add('vc', box(), WOOD, (x,y,1.7), (2.0,.25,.25)); B.add('vc', cyl(9), '#c9a45a', (x,y,1.2), (.6,.6,1.3)); B.add('vc', ico(1), '#c9a45a', (x,y,3.05), .48)
for x,y in ((-27,-23),(-22,-27),(-27,-16)):
    B.add('vc', cyl(6,.4,.25), '#6b4a32', (x,y,0), (1,1,3)); B.add('vc', ico(1,.18,3), '#4f9a3f', (x,y,4.4), 2.3)
for x,y in ((24,-24),(26,-21),(22,-27),(-9,26),(9,27)): barrel(B,x,y,0,1.1)
for x,y in ((27,-26),(20,0),(21,-2),(-27,24),(-25,27)): crate(B,x,y,0,1.3,r.random())
for x in (-8,8):
    for y in (-26,-18,-10): lamp(B,x,y,0)
B.ungroup()
B.flush()

