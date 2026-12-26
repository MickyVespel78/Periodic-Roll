# Props (trees, rocks, houses, camp bits). Run inside tools/mapgen.py's namespace.

def rock(B,x,y,z,s,col='#8a8f99',rz=None):
    r=B.rng; B.add('vc', ico(1,0.28,r.randrange(8)), col, (x,y,z+s*0.2), (s,s*r.uniform(.75,1.15),s*r.uniform(.55,.85)), rz=r.random()*TAU if rz is None else rz)
def oak(B,x,y,z,s):
    r=B.rng; B.add('vc', cyl(6,.42,.24), '#6b4a32', (x,y,z-.3), (s,s,3.6*s))
    g=r.choice(['#3f9a3a','#56b043','#77bd3f','#2f8a45'])
    for dx,dy,dz,rr in ((0,0,4.6,2.1),(1.1,.4,3.7,1.4),(-1.0,-.6,4.0,1.5),(.1,-.2,6.0,1.3)):
        B.add('vc', ico(1,0.18,r.randrange(8)), g, (x+dx*s,y+dy*s,z+dz*s), rr*s, rz=r.random()*TAU, jit=.12)
def pine(B,x,y,z,s,snow=False,leaf='#2f6b47'):
    B.add('vc', cyl(6,.34,.22), '#5b4030', (x,y,z-.3), (s,s,2.4*s)); rz=B.rng.random()*TAU
    for i,(rr,zz,hh) in enumerate(((2.3,1.6,3.0),(1.85,3.0,2.7),(1.35,4.4,2.4),(.85,5.7,2.0))):
        B.add('vc', cyl(7,1,0), leaf, (x,y,z+zz*s), (rr*s,rr*s,hh*s), rz=rz+i*.5, jit=.1)
        if snow: B.add('vc', cyl(7,1,0), '#eef6ff', (x,y,z+(zz+hh*.48)*s), (rr*s*.55,rr*s*.55,hh*s*.53), rz=rz+i*.5)
def crystal(B,x,y,z,s,col,n=5):
    r=B.rng; rock(B,x,y,z,s*0.8,'#4a4658')
    for i in range(n):
        a=r.random()*TAU; t=0 if i==0 else r.uniform(.25,.6); h=(3.4 if i==0 else r.uniform(1.4,2.6))*s; w=(.55 if i==0 else .36)*s
        px,py=x+math.cos(a)*t*s*1.4, y+math.sin(a)*t*s*1.4
        B.add('em', cyl(6,.75,1.0), col, (px,py,z), (w,w,h*.72), rz=a, ry=t*.8, jit=.1)
        top=(px+math.cos(a)*math.sin(t*.8)*h*.72, py+math.sin(a)*math.sin(t*.8)*h*.72, z+math.cos(t*.8)*h*.72)
        B.add('em', cyl(6,1,0), col, top, (w,w,h*.3), rz=a, ry=t*.8, jit=.1)
def lamp(B,x,y,z,col='#ffc766'):
    B.add('vc', cyl(6,.18,.12), '#3a3440', (x,y,z), (1,1,3.4)); B.add('vc', box(), '#3a3440', (x,y,z+3.9), (.9,.9,.18))
    B.add('em', ico(1), col, (x,y,z+3.55), .38, jit=0)
def house(B,x,y,z,rz,w=7.,d=6.,h=3.6,wall='#c8a97e',roof='#8a3f34'):
    B.group(x,y,z,rz)
    B.add('vc', box(), '#77706a', (0,0,-.6), (w+.5,d+.5,1.0))
    B.add('vc', box(), wall, (0,0,.3), (w,d,h))
    for sx in (-1,1):
        for sy in (-1,1): B.add('vc', box(), '#5a3d28', (sx*w/2,sy*d/2,.3), (.35,.35,h))
    B.add('vc', box(), '#5a3d28', (0,-d/2,h*.62), (w,.14,.22))
    B.add('vc', gable(), roof, (0,0,h+.3), (w+1.4,d+1.4,h*.85))
    B.add('vc', box(), '#4b2f1f', (0,-d/2-.06,.3), (1.5,.16,2.5))
    B.add('em', box(), '#ffd27a', (-w*.3,-d/2-.06,1.5), (1.1,.12,1.1), jit=0); B.add('em', box(), '#ffd27a', (w*.3,-d/2-.06,1.5), (1.1,.12,1.1), jit=0)
    B.add('vc', box(), '#6d665f', (w*.28,d*.2,h+.6), (.9,.9,h*.95))
    B.ungroup()
def tent(B,x,y,z,s,col,rz=0):
    B.add('vc', cyl(4,1,0,math.pi/4), col, (x,y,z), (3.0*s,3.0*s,3.4*s), rz=rz)
    B.add('vc', cyl(3,1,0), '#2b2126', (x+math.cos(rz-math.pi/2)*1.9*s, y+math.sin(rz-math.pi/2)*1.9*s, z), (.9*s,.45*s,1.7*s), rz=rz)
    B.add('vc', cyl(5,.08,.08), '#4a3322', (x,y,z+3.3*s), (s,s,.9*s))
def campfire(B,x,y,z,s=1.):
    for i in range(9):
        a=i*TAU/9; rock(B,x+math.cos(a)*1.6*s,y+math.sin(a)*1.6*s,z,.45*s,'#6f6b72')
    for i in range(4): B.add('vc', cyl(6,.22,.18), '#4b2f1c', (x-math.cos(i*TAU/4)*1.0*s,y-math.sin(i*TAU/4)*1.0*s,z+.15), (s,s,1.6*s), rz=i*TAU/4, ry=1.05)
    for i,(c,r_,h) in enumerate((('#ff4a14',.85,2.4),('#ff9a1f',.6,1.9),('#ffe27a',.35,1.3))):
        B.add('em2' if i==2 else 'em', cyl(5,1,0), c, (x,y,z+.25), (r_*s,r_*s,h*s), rz=i*.7, jit=0)
def crate(B,x,y,z,s=1.,rz=0):
    B.add('vc', box(), '#a9773f', (x,y,z), (1.3*s,1.3*s,1.3*s), rz=rz); B.add('vc', box(), '#6e4a26', (x,y,z+1.22*s), (1.4*s,1.4*s,.14*s), rz=rz)
def barrel(B,x,y,z,s=1.):
    B.add('vc', cyl(9,.6,.6), '#8a5a30', (x,y,z), (s,s,1.5*s))
    for q in (.2,1.15): B.add('metal', cyl(9,.64,.64), '#59616e', (x,y,z+q*s), (s,s,.16*s))
def fence(B,pts,col='#7a5434'):
    for i in range(len(pts)):
        x,y=pts[i]; z=Z(x,y); B.add('vc', box(), col, (x,y,z-.2), (.32,.32,1.7))
        if i+1<len(pts):
            x2,y2=pts[i+1]; z2=Z(x2,y2); L=math.hypot(x2-x,y2-y); a=math.atan2(y2-y,x2-x); pitch=math.atan2(z2-z,L)
            for q in (.6,1.15): B.add('vc', box(), col, ((x+x2)/2,(y+y2)/2,(z+z2)/2+q), (L/math.cos(pitch),.14,.18), rz=a, ry=-pitch)
def banner(B,x,y,z,col,h=7.,rz=0):
    B.add('vc', cyl(6,.14,.1), '#3b3540', (x,y,z), (1,1,h)); B.add('em', ico(1), '#ffd66b', (x,y,z+h+.15), .25, jit=0)
    B.add('vc', box(), col, (x+math.cos(rz)*.95,y+math.sin(rz)*.95,z+h-3.0), (1.8,.1,2.8), rz=rz)
