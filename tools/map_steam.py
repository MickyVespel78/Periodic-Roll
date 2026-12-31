# Gearhaven: the big steampunk island. Run inside tools/mapgen.py's namespace after map_isles.py.
BRASS,COPPER,IRON,DARK,GLOW,SOOT='#c9963f','#a35a33','#5b5a60','#33272a','#ffb347','#47413f'
_p=[q for q in PATCHES if q['id']=='gears'][0]; L=Loc(_p); B=MB('isle_gears',167)

def cog(x,y,z,r,teeth,col,upright=False,face=0.,spin=0.):
    """a toothed wheel. spin != 0 hands it to the game, which turns it"""
    if spin: SPINS.append([round(x,2),round(y,2),round(z,2),r,teeth,col,1 if upright else 0,round(face,3),spin]); return
    t=r*.16; rz=face; rx=math.pi/2 if upright else 0
    B.add('metal', torus(1,.11,40,6), col, (x,y,z), (r,r,r*1.3), rx=rx, rz=rz)
    for k in range(teeth):
        a=TAU*k/teeth; u,w=math.cos(a)*r*1.14, math.sin(a)*r*1.14
        if upright: B.add('metal', box(), col, (x+math.cos(rz)*u, y+math.sin(rz)*u, z+w-t*.5), (t,t,t), rz=rz, ry=-a)
        else: B.add('metal', box(), col, (x+u,y+w,z-t*.4), (t*1.3,t,t*.8), rz=a)
    for k in range(3):
        a=TAU*k/6
        if upright: B.add('metal', box(), col, (x,y,z-r*.06), (r*1.9,r*.09,r*.12), rz=rz, ry=a*2)
        else: B.add('metal', box(), col, (x,y,z-r*.05), (r*1.9,r*.12,r*.09), rz=a*2)
    B.add('metal', cyl(10), DARK, (x,y,z-r*.1), (r*.2,r*.2,r*.2))

def chimney(x,y,h,r=1.8):
    z=Z(x,y)
    B.add('vc', cyl(8,1,.95), '#7a4a3a', (x,y,z-1), (r*1.35,r*1.35,3.4))
    B.add('vc', cyl(10,1,.72), '#8a5340', (x,y,z+2), (r,r,h))
    for q in (.35,.7,1.0): B.add('metal', torus(1,.13,14,4), BRASS, (x,y,z+2+h*q), (r*(1-.28*q)*1.08,)*3)
    SMOKE.append((x,y,z+3+h)); CIRC.append((x,y,r*1.35))

def yard(u,v,m):
    return any(math.hypot(u-math.cos(math.radians(90+120*k))*78, v-math.sin(math.radians(90+120*k))*78)<m for k in range(3))

def house(u,v,w,d,h,rot):
    if yard(u,v,31): return
    x,y=L(u,v); z=Z(x,y); a=L.f+rot
    B.add('vc', box(), '#6a4a3c', (x,y,z-.6), (w,d,h+.6), rz=a)
    B.add('vc', box(), '#8d6448', (x,y,z+h), (w*.86,d*.86,h*.45), rz=a)
    B.add('vc', gable(), '#3d4a52', (x,y,z+h*1.45), (w,d,h*.6), rz=a)
    for s in (-1,1):
        for q in (-.28,.28):
            px=x+math.cos(a)*w*q-math.sin(a)*(d/2+.06)*s; py=y+math.sin(a)*w*q+math.cos(a)*(d/2+.06)*s
            B.add('em', box(), GLOW, (px,py,z+h*.45), (1.3,.14,1.6), rz=a, jit=0)
    B.add('metal', cyl(8,.6,.5), IRON, (x+math.cos(a)*w*.3,y+math.sin(a)*w*.3,z+h*1.5), (1,1,h*.7)); SMOKE.append((x+math.cos(a)*w*.3,y+math.sin(a)*w*.3,z+h*2.2))
    RECT.append((x,y,w/2,d/2,a))

def pipe(a,b,z,r=.8,col=COPPER):
    dx,dy=b[0]-a[0],b[1]-a[1]; ln=math.hypot(dx,dy); an=math.atan2(dy,dx)
    B.add('metal', cyl(8), col, (a[0],a[1],z), (r,r,ln), ry=math.pi/2, rz=an, jit=.03)
    n=int(ln//9)
    for i in range(n+1):
        t=i/max(1,n); x,y=a[0]+dx*t, a[1]+dy*t
        B.add('metal', torus(1,.22,12,4), BRASS, (x,y,z), (r*1.15,)*3, ry=math.pi/2, rz=an)
        B.add('metal', box(), IRON, (x,y,Z(x,y)-.5), (.5,.5,max(.6,z-Z(x,y)+.5)))

# ---- the clock tower in the middle
cx,cy=L(0); z=Z(cx,cy)
for k,(r,h,col) in enumerate(((10,9,'#7d5a44'),(8.4,12,'#8d6448'),(7,10,'#7d5a44'))):
    zz=z+sum((9,12,10)[:k])
    B.add('vc', cyl(8,1,.93,math.pi/8), col, (cx,cy,zz), (r,r,h), rz=L.f)
    B.add('metal', cyl(8,1,1,math.pi/8), BRASS, (cx,cy,zz+h-.8), (r*1.08,r*1.08,1.2), rz=L.f)
top=z+31
for k in range(4):
    a=L.f+k*math.pi/2; px,py=cx+math.cos(a)*7.1, cy+math.sin(a)*7.1
    B.add('em', cyl(20), '#fff1c4', (px,py,top-6), (3.8,3.8,.3), ry=math.pi/2, rz=a, jit=0)
    B.add('metal', torus(1,.1,28,4), BRASS, (px+math.cos(a)*.35,py+math.sin(a)*.35,top-6), (3.9,)*3, ry=math.pi/2, rz=a)
    for ln,tilt in ((2.9,0.5),(2.1,-1.9)): B.add('vc', box(), DARK, (px+math.cos(a)*.6,py+math.sin(a)*.6,top-6), (.2,.45,ln), rz=a, rx=tilt, jit=0)
B.add('vc', cyl(8,1,0,math.pi/8), '#2f5a58', (cx,cy,top), (9,9,15), rz=L.f)
B.add('metal', cyl(6,.3,.05), BRASS, (cx,cy,top+14), (1,1,8)); B.add('em2', ico(1), GLOW, (cx,cy,top+22.6), 1.3, jit=0)
CIRC.append((cx,cy,10.5))
cog(cx,cy,z+44,15,18,BRASS,spin=.18)
for s in (-1,1):
    px,py=L(0,s*11.5); cog(px,py,z+13,5.5,12,COPPER,upright=True,face=L.f,spin=s*.5)

# ---- gate at the landing
for v in (-9,9):
    x,y=L(108,v); zz=Z(x,y)
    B.add('vc', box(), '#6a4a3c', (x,y,zz-1), (5,5,17), rz=L.f); B.add('metal', box(), BRASS, (x,y,zz+16), (5.8,5.8,1.2), rz=L.f); B.add('em2', ico(1), GLOW, (x,y,zz+18.8), 1.2, jit=0)
    CIRC.append((x,y,3.4))
    px,py=L(108,v*1.78); cog(px,py,zz+8,6.5,14,BRASS,upright=True,face=L.f+math.pi/2,spin=.4 if v>0 else -.4)
x,y=L(108); zz=Z(x,y); B.add('metal', box(), IRON, (x,y,zz+13), (2.6,18,2.4), rz=L.f)
cog(x,y,zz+19,4.6,10,COPPER,upright=True,face=L.f+math.pi/2,spin=-.6)

# ---- fighting yards: furnace, tank farm, engine shed
for k,name in enumerate(('gear1','gear2','gear3')):
    a=math.radians(90+120*k); u,v=math.cos(a)*78, math.sin(a)*78
    x,y=L(u,v); z0=Z(x,y); BOSSAT[name]=(x,y)
    col=(GLOW,'#7fe8ff','#ff5a4a')[k]
    B.add('em', torus(1,.012,72,4), col, (x,y,z0+.28), (23,23,11), jit=0); B.add('em', torus(1,.03,48,4), col, (x,y,z0+.3), (9,9,4), jit=0)
    cog(x,y,z0+.22,14,16,'#7a5a30')
    for j in range(8):
        b=a+TAU*j/8+TAU/16; px,py=x+math.cos(b)*28, y+math.sin(b)*28
        if Z(px,py)<SEA+2 or j in (3,4): continue
        B.add('vc', box(), DARK, (px,py,Z(px,py)-.6), (2.4,2.4,1.6), rz=b); B.add('metal', cyl(8,.55,.45), IRON, (px,py,Z(px,py)+1), (1,1,6.5)); B.add('em2', ico(1), col, (px,py,Z(px,py)+8.2), .9, jit=0); CIRC.append((px,py,1.4))

# ---- houses, chimneys, tanks and pipes between the yards
for u,v,w,d,h,rot in ((74,30,13,10,7,.4),(92,54,10,9,6,.7),(70,-31,13,10,8,-.4),(93,-55,10,9,6,-.7),(96,28,9,8,5.5,.25),(97,-27,9,8,5.5,-.25),
                      (-92,30,14,11,8,-.3),(-91,-33,12,10,7,.35),(-72,50,11,9,6,-.6),(-70,-52,11,9,6,.6),(14,100,12,10,7,1.55),(-18,-99,12,10,7,1.6),(40,44,9,8,6,.8),(40,-45,9,8,6,-.8)):
    if Z(*L(u,v))>SEA+2.6: house(u,v,w,d,h,rot)
for u,v,h,r in ((-112,8,24,2.6),(-108,-12,18,2.0),(-100,22,15,1.8),(30,108,20,2.2),(26,-108,22,2.4),(-40,98,17,2.0),(-44,-96,19,2.1),(64,62,13,1.6),(62,-66,14,1.7),(-58,6,15,1.8)):
    if Z(*L(u,v))>SEA+2.6 and not yard(u,v,28): chimney(*L(u,v),h,r)
for u,v,r in ((-76,12,5.5),(-76,-14,4.5),(56,30,4),(-30,52,4.2),(-28,-55,4.6)):
    x,y=L(u,v)
    if Z(x,y)<SEA+2.6 or yard(u,v,29): continue
    zz=Z(x,y); B.add('metal', cyl(12), COPPER, (x,y,zz+1.4), (r,r,r*1.3)); B.add('metal', cyl(12,1,0), BRASS, (x,y,zz+1.4+r*1.3), (r*1.02,r*1.02,r*.6))
    for q in (.2,.55,.9): B.add('metal', torus(1,.05,24,4), IRON, (x,y,zz+1.4+r*1.3*q), (r*1.04,)*3)
    for j in range(4):
        b=j*TAU/4+.4; B.add('metal', box(), IRON, (x+math.cos(b)*r*.7,y+math.sin(b)*r*.7,zz-.5), (.7,.7,2.2))
    B.add('em', ico(1), GLOW, (x+math.cos(L.f)*r,y+math.sin(L.f)*r,zz+1.4+r*.7), .7, jit=0); CIRC.append((x,y,r*1.05))
for a,b,h,r in ((( -76,12),(-112,8),9,1.0),((-76,-14),(-108,-12),7,.8),((-30,52),(-40,98),8,.8),((-28,-55),(-44,-96),8,.9),((56,30),(64,62),7,.7),((-58,6),(-34,4),10.5,1.1)):
    pipe(L(*a),L(*b),h,r)

# ---- big half sunk cogs, lamps, crates
for u,v,r,face,s in ((-122,34,14,1.2,.12),(-118,-42,11,-1.0,-.16),(54,104,9,.6,.22),(52,-106,9,-.6,-.22)):
    x,y=L(u,v); cog(x,y,max(Z(x,y),SEA)+r*.35,r,int(r*1.6),COPPER if s>0 else BRASS,upright=True,face=L.f+face,spin=s)
for u in (96,82,64,50):
    for v in (-8.5,8.5): _lamp(B,*L(u,v),col=GLOW)
for k in range(30):
    a=k*TAU/30; x,y=L(math.cos(a)*47, math.sin(a)*47)
    if k%5==0 and Z(x,y)>SEA+2: _lamp(B,x,y,col=GLOW)
for k in range(70):
    a=R.random()*TAU; d=R.uniform(40,108); x,y=L(math.cos(a)*d, math.sin(a)*d)
    if Z(x,y)<SEA+2.6 or any(math.hypot(x-BOSSAT[n][0],y-BOSSAT[n][1])<32 for n in ('gear1','gear2','gear3')) or (math.cos(a)>.8 and abs(math.sin(a)*d)<16): continue
    if k%2: barrel(B,x,y,Z(x,y),R.uniform(1,1.5))
    else: crate(B,x,y,Z(x,y),R.uniform(1,1.8),R.random()*3)
    CIRC.append((x,y,1.1))

# ---- canal bridges
for k in range(3):
    a=math.radians(30+120*k); c,s=math.cos(a), math.sin(a)
    for d in (62,100):
        p0=L(c*d+s*11, s*d-c*11); p1=L(c*d-s*11, s*d+c*11); DECKS.append((p0[0],p0[1],p1[0],p1[1],3.6,TOP+.4))
        an=math.atan2(p1[1]-p0[1],p1[0]-p0[0]); mx,my=(p0[0]+p1[0])/2,(p0[1]+p1[1])/2; ln=math.hypot(p1[0]-p0[0],p1[1]-p0[1])
        B.add('metal', box(), '#6e6458', (mx,my,TOP-.2), (ln,7.4,.6), rz=an)
        for q in (-1,1):
            B.add('metal', box(), BRASS, (mx-math.sin(an)*q*3.7,my+math.cos(an)*q*3.7,TOP+1.7), (ln,.35,.35), rz=an)
            for i in range(6):
                t=i/5-.5; B.add('metal', box(), IRON, (mx+math.cos(an)*t*ln-math.sin(an)*q*3.7,my+math.sin(an)*t*ln+math.cos(an)*q*3.7,TOP), (.35,.35,1.9), rz=an)
    for d in (70,90,112):   # water glows in the canals
        x,y=L(c*d,s*d); B.add('em', box(), '#4ad9c8', (x,y,SEA+.12), (6,.5,.1), rz=L.f+a, jit=0)

# ---- an airship moored over the city
ax,ay=L(-44,62); az=54
B.add('vc', ico(3,0), '#8a3f34', (ax,ay,az), (20,8,8), rz=L.f+.5)
for q in (-10,0,10):
    x,y=ax+math.cos(L.f+.5)*q, ay+math.sin(L.f+.5)*q; rr=8*math.sqrt(max(0,1-(q/20)**2))
    B.add('metal', torus(1,.05,32,4), BRASS, (x,y,az), (rr*1.01,)*3, ry=math.pi/2, rz=L.f+.5)
B.add('vc', box(), '#6b4528', (ax,ay,az-13), (14,5,3.4), rz=L.f+.5); B.add('metal', box(), BRASS, (ax,ay,az-9.8), (14.6,5.6,.5), rz=L.f+.5)
for q in (-6,6):
    x,y=ax+math.cos(L.f+.5)*q, ay+math.sin(L.f+.5)*q; B.add('metal', cyl(6,.15,.15), IRON, (x,y,az-10), (1,1,3.4)); B.add('em', ico(1), GLOW, (x,y,az-13.6), .6, jit=0)
for k in range(3):
    a=k*TAU/3+math.pi/2; bx,by=ax-math.cos(L.f+.5)*19, ay-math.sin(L.f+.5)*19
    B.add('vc', box(), BRASS, (bx-math.sin(L.f+.5)*math.cos(a)*4.6, by+math.cos(L.f+.5)*math.cos(a)*4.6, az+math.sin(a)*4.6-3), (6,.4,6), rz=L.f+.5, rx=a-math.pi/2)
pipe(L(-58,6),L(-44,62),11,.3,IRON)
