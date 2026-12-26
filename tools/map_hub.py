# The town. Run inside tools/mapgen.py's namespace (B is the mesh builder).
G0=Z(0,0)
B.group(0,0,G0,0)
# plaza with obelisk and sigil
B.add('vc', cyl(32), '#a49b88', (0,0,Z(0,0)-.45), (15,15,.6))
B.add('vc', torus(1,.035,40,5), '#6e665a', (0,0,.18), (13,13,8))
B.add('vc', cyl(8), '#6f6a78', (0,0,.1), (3.4,3.4,.8)); B.add('vc', cyl(8), '#8d8798', (0,0,.9), (2.4,2.4,.6))
B.add('vc', cyl(4,1,.55,math.pi/4), '#4b4660', (0,0,1.5), (1.5,1.5,10)); B.add('em2', cyl(4,1,0,math.pi/4), '#7fe8ff', (0,0,11.5), (.85,.85,1.8), jit=0)
for k in range(4):
    a=k*TAU/4; B.add('em', box(), '#66d9ff', (math.cos(a)*1.0,math.sin(a)*1.0,4.0), (.1,.35,4.2), rz=a, jit=0)
for k in range(8):
    a=k*TAU/8+TAU/16; lamp(B, math.cos(a)*17, math.sin(a)*17, 0)
B.ungroup()
# buildings around the plaza, gaps left for the roads
roads=[math.atan2(p[3][1],p[3][0]) for p in PATHS]
def gap(a): return min(abs((a-q+math.pi)%TAU-math.pi) for q in roads)
angs=[a for a in (i*TAU/72 for i in range(72)) if gap(a)>0.19]
chosen=[]
for a in angs:
    if all(abs((a-b+math.pi)%TAU-math.pi)>0.36 for b in chosen): chosen.append(a)
kinds=['tavern','house','stall','house','smith','stall','house','tent','house','stall','house','tent','house','house']
walls=['#c8a97e','#d6c2a0','#b58c68','#cdb58f']; roofs=['#8a3f34','#3f5f8a','#4f6e3a','#7a4a7e','#9a6a2e']
for i,a in enumerate(chosen):
    k=kinds[i%len(kinds)]; rz=a-math.pi/2
    x,y=math.cos(a)*29, math.sin(a)*29; z=Z(x,y)
    if k in ('tavern','house','smith','tent'): CIRC.append((x*1.05,y*1.05,4.6 if k!='tent' else 2.6))
    else: CIRC.append((math.cos(a)*25,math.sin(a)*25,2.4))
    if k=='tavern':
        house(B,x*1.05,y*1.05,z,rz,11,8,5.2,'#d9c39a','#7c2f2a'); banner(B,math.cos(a+.17)*24,math.sin(a+.17)*24,z,'#c23b35',6,rz)
    elif k=='house': house(B,x,y,z,rz,r.uniform(6,7.4),r.uniform(5,6),r.uniform(3.2,4.0),r.choice(walls),r.choice(roofs))
    elif k=='smith':
        house(B,x*1.06,y*1.06,z,rz,7,6,3.4,'#8d8580','#3b3a44'); fx,fy=math.cos(a)*23, math.sin(a)*23
        B.add('vc', box(), '#5b5560', (fx,fy,0), (2.4,1.8,1.4), rz=rz); B.add('em2', box(), '#ff7a1f', (fx,fy,1.38), (1.5,1.0,.12), rz=rz, jit=0)
        B.add('metal', box(), '#424854', (fx+math.cos(rz)*3,fy+math.sin(rz)*3,.0), (1.6,.6,.9), rz=rz)
    elif k=='tent': tent(B,x,y,z,1.3,r.choice(['#c9563f','#4a78b8','#c9a13f']),rz)
    else:
        x,y=math.cos(a)*25, math.sin(a)*25; z=Z(x,y); B.group(x,y,z,rz)
        B.add('vc', box(), '#8b6138', (0,0,0), (5,2.0,1.25))
        for sx in (-2.3,2.3):
            for sy in (-.9,.9): B.add('vc', cyl(5,.12,.12), '#5a3d28', (sx,sy,0), (1,1,3.3))
        aw=r.choice(['#d8483c','#2f8fbf','#e0a52c','#6a9e3f'])
        for j in range(6): B.add('vc', box(), aw if j%2==0 else '#f1e6cd', (-2.5+j+.0,-.1,3.3), (1.0,2.9,.18), rx=.2)
        for j in range(9): B.add('em' if j%3==0 else 'vc', ico(1), r.choice(['#ff5d5d','#ffcf4a','#7ae06a','#b476ff','#59d0ff']), (-2+j*.5,r.uniform(-.5,.5),1.45), .23)
        B.ungroup()
B.group(0,0,G0,0)
# well, fire, clutter
B.add('vc', torus(1.5,.45,14,6), '#8c8794', (-11,9,.55), (1,1,1.6))
for sx in (-1.5,1.5): B.add('vc', box(), '#5a3d28', (-11+sx,9,0), (.3,.3,3.6))
B.add('vc', gable(), '#8a3f34', (-11,9,3.6), (4.2,2.6,1.4)); B.add('water', cyl(14), '#2f86a8', (-11,9,.3), (1.3,1.3,.2), jit=0)
campfire(B,11,-9,0,1.2)
for i in range(3):
    a=i*2.1+.4; B.add('vc', cyl(7,.45,.45), '#6b4a30', (11+math.cos(a)*3.6-math.sin(a)*1.5, -9+math.sin(a)*3.6+math.cos(a)*1.5, .45), (1,1,3), rz=a+math.pi/2, ry=math.pi/2)
B.ungroup()
CIRC.extend([(0,0,3.6),(-11,9,2.1),(11,-9,1.8)])
for i in range(26):
    a=r.choice(angs); d=r.uniform(20,23.5); x,y=math.cos(a)*d, math.sin(a)*d
    if dpath(x,y)<4: continue
    if i%2: crate(B,x,y,Z(x,y),r.uniform(.7,1.0),r.random())
    else: barrel(B,x,y,Z(x,y),r.uniform(.8,1.0))
# signposts where each road leaves town
for p in PATHS[:7]:
    x,y=p[2]; a=math.atan2(y,x); x,y=math.cos(a)*40-math.sin(a)*6, math.sin(a)*40+math.cos(a)*6; z=Z(x,y)
    B.add('vc', cyl(6,.22,.18), '#5a3d28', (x,y,z), (1,1,3.6)); B.add('vc', box(), '#b98e54', (x,y,z+2.7), (3.0,.25,.9), rz=a+math.pi/2)
# ring fence and trees
ring=[]
for i in range(150):
    a=i*TAU/150
    if gap(a)<0.13:
        if len(ring)>1: fence(B,ring)
        ring=[]; continue
    ring.append((math.cos(a)*40, math.sin(a)*40))
if len(ring)>1: fence(B,ring)

