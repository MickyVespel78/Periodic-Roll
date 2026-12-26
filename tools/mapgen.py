#!/usr/bin/env python3
"""Builds the Free World map and writes models/map.bin (used by the game and by Blender).
Coordinates here are Z-up (Blender). The game reads (x, y, z) as (x, z, -y).   Run: python3 tools/mapgen.py"""
import math, random, json, struct, os
import numpy as np
TAU = math.tau
HERE = os.path.dirname(os.path.abspath(__file__))

def hx(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return np.array([(v/12.92 if v <= 0.04045 else ((v+0.055)/1.055)**2.4) for v in c])
def srgb(c): return np.where(c<=0.0031308, c*12.92, 1.055*np.power(np.clip(c,0,1),1/2.4)-0.055)
def sst(a, b, x):
    t = np.clip((np.asarray(x, float)-a)/(b-a), 0, 1); return t*t*(3-2*t)

# ---------------- layout ----------------
SEA = -3.0; HUB_R = 34.; ARENA_R = 60.; LAND_R = 505.; LAIR_D = 350.
EXT = 960.; CELL = 6.0; N = int(EXT*2/CELL)+1
def P(deg, d): a = math.radians(deg); return (math.cos(a)*d, math.sin(a)*d)
# id, angle, distance, island radius (0 = mainland)
LAIRS = [('meadow', 90, LAIR_D, 0), ('ember', 30, LAIR_D, 0), ('storm', -30, LAIR_D, 0), ('marsh', -90, LAIR_D, 0),
         ('frost', -150, LAIR_D, 0), ('rift', 150, LAIR_D, 0), ('tide', 0, 730., 125.), ('sun', 180, 730., 125.)]
LC = {i: P(a, d) for i, a, d, r in LAIRS}
CASTLE = P(120, 165); ZC = 14.0; GZ = math.atan2(-CASTLE[1], -CASTLE[0]) + math.pi/2
CAMPS = [P(a, 215) for a in (60, 0, -60, -120, 180)]
# small islands (for later bosses and finds): angle, distance, radius, height
ISLES = [(60, 700, 52, 9), (120, 735, 40, 6), (-60, 690, 62, 12), (-90, 790, 45, 7), (-120, 700, 50, 10), (35, 800, 30, 5), (145, 790, 34, 14)]
# themed islands: name, angle, distance, radius, hill height, flat centre radius, ground colour
THEMED = [('dojo',90,740,78,7,42,'#8fb45a'), ('eclipse',-30,770,80,6,46,'#3a3440'), ('skull',21,700,56,10,24,'#8d8a72'),
          ('jungle',162,735,66,11,26,'#2f7d33'), ('volcano',-148,785,60,4,0,'#3b2b30'), ('glacier',-163,760,46,8,18,'#e6f2fb'),
          ('worldtree',47,885,62,6,30,'#5aa04a'), ('wreck',-45,872,46,3,0,'#d8c48a'), ('prism',105,850,46,7,20,'#4a3a6a'),
          ('ruins',-105,680,50,5,28,'#a9a276'), ('jade',45,1075,82,6,56,'#4f8f6a'), ('bone',135,1040,84,6,56,'#cbbf9c'),
          ('obsidian',-135,1040,84,6,56,'#241a22'), ('maelstrom',-45,1085,80,6,54,'#35607a')]
SEA_RING = P(-75, 830)  # open water with a ring of pillars: a future sea boss
MILL = (LC['meadow'][0]-105, LC['meadow'][1]+18)
VOLC = P(30, LAIR_D+108)
FLAKE = (LC['frost'][0]-80, LC['frost'][1]+52)

def c2l(x, y):
    dx=x-CASTLE[0]; dy=y-CASTLE[1]; c,s=math.cos(-GZ), math.sin(-GZ); return dx*c-dy*s, dx*s+dy*c
def l2c(lx, ly):
    c,s=math.cos(GZ), math.sin(GZ); return CASTLE[0]+lx*c-ly*s, CASTLE[1]+lx*s+ly*c
def _curve(a, b, amp=10., n=16, phase=0.):
    ax,ay=a; bx,by=b; dx,dy=bx-ax,by-ay; L=math.hypot(dx,dy) or 1.; nx,ny=-dy/L,dx/L; pts=[]
    for i in range(n+1):
        t=i/n; o=amp*math.sin(math.pi*t)*math.sin(t*4.4+phase); pts.append((ax+dx*t+nx*o, ay+dy*t+ny*o))
    return np.array(pts)

PATHS=[]
for k,(i,a,d,r) in enumerate(LAIRS[:6]):
    PATHS.append(_curve(P(a,20), P(a, d-40), 16, 22, k*1.3))
_cd=math.hypot(*CASTLE); PATHS.append(_curve((CASTLE[0]/_cd*20, CASTLE[1]/_cd*20), l2c(0,-50), 5, 14, 2.0))
for j,(cx,cy) in enumerate(CAMPS):
    d=math.hypot(cx,cy); PATHS.append(_curve((cx/d*20, cy/d*20), (cx,cy), 16, 18, j*2.1))
# roads east and west to the island bridges
PATHS.append(_curve(P(0,215), P(0,452), 14, 18, .6)); PATHS.append(_curve(P(180,215), P(180,452), 14, 18, 2.6))
_SA=np.concatenate([p[:-1] for p in PATHS]); _SB=np.concatenate([p[1:] for p in PATHS])
def dpath(x, y):
    d=_SB-_SA; L=(d*d).sum(1)+1e-9; t=np.clip(((x-_SA[:,0])*d[:,0]+(y-_SA[:,1])*d[:,1])/L, 0, 1)
    return float(np.hypot(x-(_SA[:,0]+t*d[:,0]), y-(_SA[:,1]+t*d[:,1])).min())
def seg_dist(px,py,a,b):
    ax,ay=a; bx,by=b; dx=bx-ax; dy=by-ay; L=dx*dx+dy*dy+1e-9
    t=np.clip(((px-ax)*dx+(py-ay)*dy)/L, 0, 1); return np.hypot(px-(ax+t*dx), py-(ay+t*dy))
def poly_dist(px,py,pts):
    d=None
    for i in range(len(pts)-1):
        dd=seg_dist(px,py,pts[i],pts[i+1]); d=dd if d is None else np.minimum(d,dd)
    return d

_ex, _ey = P(30, 1); _tx, _ty = -_ey, _ex
LAVA=[_curve((VOLC[0]-_ex*24+_tx*14*s, VOLC[1]-_ey*24+_ty*14*s), (LC['ember'][0]+_ex*24+_tx*78*s, LC['ember'][1]+_ey*24+_ty*78*s), 8, 14, ph) for s,ph in ((1,.4),(-1,2.2))]
_mx,_my=LC['meadow']
STREAM=_curve((_mx+78, _my+130), (_mx+102, _my-52), 18, 24, 0.8)

def vnoise(x,y,sc,seed):
    px=x/sc; py=y/sc; ix=np.floor(px); iy=np.floor(py); fx=px-ix; fy=py-iy
    fx=fx*fx*(3-2*fx); fy=fy*fy*(3-2*fy)
    def h(a,b):
        v=np.sin(a*127.1+b*311.7+seed*74.7)*43758.5453; return v-np.floor(v)
    return (h(ix,iy)*(1-fx)+h(ix+1,iy)*fx)*(1-fy)+(h(ix,iy+1)*(1-fx)+h(ix+1,iy+1)*fx)*fy
def wob(x, y):
    return (np.sin(x*0.028+1.1)*np.cos(y*0.031-0.7)*0.55 + np.sin((x*0.8+y*0.6)*0.052+0.3)*0.3
            + np.sin(x*0.11-y*0.09+2.0)*0.12 + np.cos(x*0.21+y*0.17)*0.05)
def coast_r(x, y):
    a=np.arctan2(y,x); return LAND_R + 24*np.sin(a*5+1.3) + 17*np.sin(a*11+0.4) + 9*np.sin(a*23)
def land_mask(x, y):
    d=np.hypot(x,y); m=sst(12, -26, d-coast_r(x,y))
    for i,a,dist,r in LAIRS[6:]:
        cx,cy=LC[i]; dd=np.hypot(x-cx,y-cy) - (r + 9*np.sin(np.arctan2(y-cy,x-cx)*7+dist)*1.0)
        m=np.maximum(m, sst(12,-22,dd))
    for a,dist,r,h in ISLES:
        cx,cy=P(a,dist); dd=np.hypot(x-cx,y-cy) - (r + 6*np.sin(np.arctan2(y-cy,x-cx)*5+a))
        m=np.maximum(m, sst(9,-14,dd))
    for name,a,dist,r,hh,fr,gc in THEMED:
        cx,cy=P(a,dist); dd=np.hypot(x-cx,y-cy) - (r + 7*np.sin(np.arctan2(y-cy,x-cx)*5+a) + 4*np.sin(np.arctan2(y-cy,x-cx)*11))
        m=np.maximum(m, sst(9,-14,dd))
    return m
def flatk(x, y):
    k=sst(HUB_R+2, HUB_R+24, np.hypot(x,y))
    for i in LC: k=np.minimum(k, sst(ARENA_R+4, ARENA_R+30, np.hypot(x-LC[i][0],y-LC[i][1])))
    for (cx,cy) in CAMPS: k=np.minimum(k, sst(14, 28, np.hypot(x-cx,y-cy)))
    return k

def H(x, y):
    x=np.asarray(x,float); y=np.asarray(y,float)
    k=flatk(x,y); h=wob(x,y)*7.5*k
    def near(c, r=115.): return np.exp(-(np.hypot(x-c[0],y-c[1])/r)**3)
    h=h + wob(x*1.7+9,y*1.7-4)*3*near(LC['meadow'])*k + 12*np.exp(-(np.hypot(x-MILL[0],y-MILL[1])/22)**2)*k
    r=np.hypot(x-VOLC[0],y-VOLC[1])
    h=h + wob(x*2.1,y*2.3)*3*near(LC['ember'])*k + 66*np.clip(1-r/44,0,1)**1.25 - 32*np.clip(1-r/12,0,1)**0.6
    h=h + wob(x*1.9,y*1.7)*3.5*near(LC['storm'])*k
    for ang,dist,rad,hh in ((0.6,104,14,18),(2.1,110,11,14),(3.6,102,15,22),(5.2,112,10,13)):
        cx,cy=LC['storm'][0]+math.cos(ang)*dist, LC['storm'][1]+math.sin(ang)*dist
        h=np.maximum(h, hh*sst(rad+10, rad, np.hypot(x-cx,y-cy)))
    w=near(LC['marsh']); h=h*(1-0.5*w) - 2.6*w*k*(0.6+0.7*wob(x*2.6,y*2.9))
    h=h + wob(x*1.3,y*1.1+3)*7*near(LC['frost'])*k
    m=sst(36,24,np.hypot(x-FLAKE[0],y-FLAKE[1])); h=h*(1-m) - 1.6*m
    h=h + wob(x*2.6,y*2.2)*5*near(LC['rift'])*k
    for ang in (0.5,2.4,4.3):
        c=LC['rift']; a=(c[0]+math.cos(ang)*70, c[1]+math.sin(ang)*70); m2=(c[0]+math.cos(ang+0.22)*94, c[1]+math.sin(ang+0.22)*94); b=(c[0]+math.cos(ang+0.05)*124, c[1]+math.sin(ang+0.05)*124)
        h=h-7*np.exp(-(poly_dist(x,y,[a,m2,b])/3.6)**2)
    for p in LAVA: h=h-2.0*np.exp(-(poly_dist(x,y,p)/3.0)**2)
    h=h-2.0*np.exp(-(poly_dist(x,y,STREAM)/3.6)**2)
    h=h+2.6   # the land sits above the sea
    # mountain ridge along the north-west and south coasts
    d=np.hypot(x,y); a=np.arctan2(y,x)
    ridge=sst(52,10,np.abs(d-(coast_r(x,y)-62)))
    gaps=np.ones_like(d)
    for i,an,dist,rr in LAIRS:
        gaps=gaps*sst(0.14,0.3,np.abs(np.angle(np.exp(1j*(a-math.radians(an))))))
    r1=1-np.abs(vnoise(x,y,66.,1)*2-1)
    h=h+ridge*gaps*(6+34*r1*r1+9*vnoise(x,y,30.,2)+4*vnoise(x,y,13.,3))
    for ang,dist,r,hh in ISLES:
        cx,cy=P(ang,dist); dd=np.hypot(x-cx,y-cy); h=h+hh*np.clip(1-dd/r,0,1)*(0.6+0.8*vnoise(x,y,14.,7))
    for name,ang,dist,r,hh,fr,gc in THEMED:
        cx,cy=P(ang,dist); dd=np.hypot(x-cx,y-cy)
        h=h+hh*np.clip(1-dd/r,0,1)*(0.6+0.8*vnoise(x,y,15.,9))
        if fr: f=1-sst(fr,fr+16,dd); h=h*(1-f)+2.4*f
    lm=land_mask(x,y)
    h=h*lm + (-13.0 + 2.0*wob(x*0.5,y*0.5))*(1-lm)
    # castle hill and moat
    cs,sn=math.cos(-GZ),math.sin(-GZ); dx=x-CASTLE[0]; dy=y-CASTLE[1]
    c=np.maximum(np.abs(dx*cs-dy*sn), np.abs(dx*sn+dy*cs))
    t=1-sst(50,84,c); h=h*(1-t)+ZC*t
    h=h - 4.6*sst(39.4,41.6,c)*(1-sst(46.4,48.6,c))
    return h

# ---------------- the grid is the truth for heights (game and Blender use the same one) ----------------
_xs=np.linspace(-EXT,EXT,N); GX,GY=np.meshgrid(_xs,_xs)
GH=np.round(H(GX,GY)*50)/50
def Z(x,y):
    fx=min(max((x+EXT)/CELL,0),N-1.001); fy=min(max((y+EXT)/CELL,0),N-1.001); i=int(fx); j=int(fy); u=fx-i; v=fy-j
    a,b,c,d=GH[j,i],GH[j,i+1],GH[j+1,i+1],GH[j+1,i]
    return float(a+(b-a)*u+(c-b)*v) if u>=v else float(a+(c-d)*u+(d-a)*v)

def colours():
    X,Y,Hm=GX,GY,GH; n1=wob(X*2.3,Y*2.1); n2=wob(X*5.1+3,Y*4.7-1); m=vnoise(X,Y,23.,5)
    def mix(col,c,w): return col*(1-w[...,None]) + c*w[...,None]
    col=np.zeros(X.shape+(3,)); col[:]=hx('#76aa57')
    col=mix(col, hx('#5d8c47'), m*0.75)
    RC={'meadow':('#55aa3e','#8ccf55'),'ember':('#352729','#6b3628'),'storm':('#6f7889','#9ea8b8'),'marsh':('#43532f','#5e4a72'),
        'frost':('#eaf4fc','#b9d6ee'),'rift':('#251642','#4f2f8a'),'tide':('#2e8f86','#63c7b0'),'sun':('#e8c96a','#fff0b8')}
    for i in LC:
        w=np.exp(-(np.hypot(X-LC[i][0],Y-LC[i][1])/(112.))**4)
        mm=np.clip(0.5+0.8*n1,0,1)[...,None]; rc=hx(RC[i][0])*(1-mm)+hx(RC[i][1])*mm
        col=col*(1-w[...,None])+rc*w[...,None]
        if i=='ember': col=mix(col, hx('#d2541c'), np.clip(n2-0.5,0,1)*w*1.2)
    d=np.hypot(X,Y)
    col=mix(col, hx('#b9a982'), 1-sst(HUB_R-4,HUB_R+14,d)); col=mix(col, hx('#97907f'), (d<15).astype(float))
    cs,sn=math.cos(-GZ),math.sin(-GZ); dx=X-CASTLE[0]; dy=Y-CASTLE[1]; cc=np.maximum(np.abs(dx*cs-dy*sn), np.abs(dx*sn+dy*cs))
    col=mix(col, hx('#74a457'), 1-sst(58,70,cc)); col=mix(col, hx('#3f4a3a'), ((cc>39.8)&(cc<48.4)).astype(float)); col=mix(col, hx('#8c877e'), (cc<36).astype(float))
    gy,gx=np.gradient(Hm,CELL); slope=np.hypot(gx,gy)
    col=mix(col, hx('#74727a'), sst(0.6,1.1,slope)*0.9)
    col=mix(col, hx('#f2f6fb'), sst(30,40,Hm+5*n2))
    col=mix(col, hx('#e3d29a'), sst(SEA+3.6,SEA+1.6,Hm)*(np.exp(-(np.hypot(X-LC['marsh'][0],Y-LC['marsh'][1])/130)**4)<0.3))
    col=mix(col, hx('#56796a'), sst(SEA-.4,SEA-3.5,Hm)); col=mix(col, hx('#1d4a66'), sst(SEA-4,SEA-9,Hm))
    for name,a,dist,r,hh,fr,gc in THEMED:
        cx,cy=P(a,dist); w=(1-sst(r-12,r+2,np.hypot(X-cx,Y-cy)))*sst(SEA+1.4,SEA+3.2,Hm); mm=np.clip(0.5+0.8*n1,0,1)[...,None]
        col=mix(col, hx(gc), w); col=col*(1+0.22*(mm-0.5)*w[...,None])
    return np.clip(col*(1+0.07*n2[...,None]),0,1)

# ---------------- geometry kit ----------------
def rotz(V,a): c,s=math.cos(a),math.sin(a); return V@np.array([[c,s,0],[-s,c,0],[0,0,1]])
def roty(V,a): c,s=math.cos(a),math.sin(a); return V@np.array([[c,0,-s],[0,1,0],[s,0,c]])
def rotx(V,a): c,s=math.cos(a),math.sin(a); return V@np.array([[1,0,0],[0,c,s],[0,-s,c]])
_PC={}
def cyl(seg=8, r0=1., r1=1., rot=0.):
    key=('cyl',seg,r0,r1,rot)
    if key in _PC: return _PC[key]
    A=[TAU*i/seg+rot for i in range(seg)]
    V=[(math.cos(a)*r0, math.sin(a)*r0, 0.) for a in A]; F=[tuple(range(seg))[::-1]]
    if r1>0:
        V+=[(math.cos(a)*r1, math.sin(a)*r1, 1.) for a in A]
        F+=[(i,(i+1)%seg,seg+(i+1)%seg,seg+i) for i in range(seg)]; F.append(tuple(range(seg,2*seg)))
    else:
        V.append((0.,0.,1.)); F+=[(i,(i+1)%seg,seg) for i in range(seg)]
    _PC[key]=(np.array(V),F); return _PC[key]
def box():
    V=np.array([(-.5,-.5,0),(.5,-.5,0),(.5,.5,0),(-.5,.5,0),(-.5,-.5,1),(.5,-.5,1),(.5,.5,1),(-.5,.5,1)],float)
    return V,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
def gable():
    V=np.array([(-.5,-.5,0),(.5,-.5,0),(.5,.5,0),(-.5,.5,0),(0,-.5,1),(0,.5,1)],float)
    return V,[(0,3,2,1),(1,2,5,4),(3,0,4,5),(0,1,4),(2,3,5)]
_PHI=(1+5**.5)/2
_IV=[(-1,_PHI,0),(1,_PHI,0),(-1,-_PHI,0),(1,-_PHI,0),(0,-1,_PHI),(0,1,_PHI),(0,-1,-_PHI),(0,1,-_PHI),(_PHI,0,-1),(_PHI,0,1),(-_PHI,0,-1),(-_PHI,0,1)]
_IF=[(0,11,5),(0,5,1),(0,1,7),(0,7,10),(0,10,11),(1,5,9),(5,11,4),(11,10,2),(10,7,6),(7,1,8),(3,9,4),(3,4,2),(3,2,6),(3,6,8),(3,8,9),(4,9,5),(2,4,11),(6,2,10),(8,6,7),(9,8,1)]
def ico(sub=1, noise=0., seed=0):
    key=('ico',sub,noise,seed)
    if key in _PC: return _PC[key]
    V=[np.array(v,float)/np.linalg.norm(v) for v in _IV]; F=list(_IF)
    for _ in range(sub-1):
        mid={}; NF=[]
        def m(a,b):
            k=(min(a,b),max(a,b))
            if k not in mid:
                v=V[a]+V[b]; V.append(v/np.linalg.norm(v)); mid[k]=len(V)-1
            return mid[k]
        for a,b,c in F:
            ab,bc,ca=m(a,b),m(b,c),m(c,a); NF+=[(a,ab,ca),(b,bc,ab),(c,ca,bc),(ab,bc,ca)]
        F=NF
    V=np.array(V)
    if noise:
        r=random.Random(seed); V=V*(1+np.array([(r.random()-.5)*2*noise for _ in range(len(V))]))[:,None]
    _PC[key]=(V,F); return _PC[key]
def torus(R=1., r=.1, s1=24, s2=6):
    V=[]; F=[]
    for i in range(s1):
        a=TAU*i/s1
        for j in range(s2):
            b=TAU*j/s2; q=R+r*math.cos(b); V.append((q*math.cos(a), q*math.sin(a), r*math.sin(b)))
    for i in range(s1):
        for j in range(s2):
            a=i*s2+j; b=((i+1)%s1)*s2+j; c=((i+1)%s1)*s2+(j+1)%s2; d=i*s2+(j+1)%s2; F.append((a,b,c,d))
    return np.array(V),F

KIND={'vc':'lit','metal':'lit','water':'water','ice':'ice','em':'glow','em2':'glow','lava':'glow'}
GROUPS={}   # (group, kind) -> {'V':[],'C':[],'F':[],'n':0}
class MB:
    def __init__(s, coll, seed=1):
        s.coll=coll; s.rng=random.Random(seed); s.gt=None; s.store=GROUPS
    def group(s, ox=0., oy=0., oz=0., rz=0.): s.gt=(ox,oy,oz,rz)
    def ungroup(s): s.gt=None
    def add(s, kind, prim, col, pos=(0,0,0), sc=1., rz=0., rx=0., ry=0., jit=0.07):
        V,F=prim
        if np.isscalar(sc): sc=(sc,sc,sc)
        V=V*np.array(sc,float)
        if rx: V=rotx(V,rx)
        if ry: V=roty(V,ry)
        if rz: V=rotz(V,rz)
        V=V+np.array(pos,float)
        if s.gt:
            ox,oy,oz,g=s.gt
            if g: V=rotz(V,g)
            V=V+np.array([ox,oy,oz])
        s.addraw(kind,V,F,col,jit)
    def addraw(s, kind, V, F, col, jit=0.05):
        c=hx(col) if isinstance(col,str) else np.array(col,float)
        if jit: c=np.clip(c*(1+(s.rng.random()-.5)*2*jit), 0, 1)
        d=s.store.setdefault((s.coll,KIND[kind]), {'V':[],'C':[],'F':[],'n':0}); n=d['n']
        d['V'].append(np.asarray(V,float)); d['C'].append(np.tile(c,(len(V),1))); d['n']=n+len(V)
        for f in F:
            for k in range(1,len(f)-1): d['F'].append((n+f[0], n+f[k], n+f[k+1]))
    def flush(s): pass

def ribbon(pts, width, zoff, taper=False):
    V=[]; F=[]; n=len(pts)
    for i,(x,y) in enumerate(pts):
        a=pts[max(i-1,0)]; b=pts[min(i+1,n-1)]; dx,dy=b[0]-a[0], b[1]-a[1]; L=math.hypot(dx,dy) or 1; nx,ny=-dy/L, dx/L
        w=width*0.5*((0.25+0.75*math.sin(math.pi*(i/(n-1))*0.9+0.15)) if taper else 1.0); z=Z(x,y)+zoff
        V.append((x-nx*w, y-ny*w, z)); V.append((x+nx*w, y+ny*w, z))
    for i in range(n-1): F.append((2*i, 2*i+2, 2*i+3, 2*i+1))
    return np.array(V),F
def refine(p, step):
    out=[]
    for a,b in zip(p,p[1:]):
        n=max(1,int(np.linalg.norm(np.array(b)-np.array(a))/step))
        for i in range(n): out.append(np.array(a)+(np.array(b)-np.array(a))*i/n)
    out.append(np.array(p[-1])); return out

for f in (("map_props.py","map_world.py","map_isles.py") if __name__=="__main__" else ()):
    exec(compile(open(os.path.join(HERE,f)).read(), f, 'exec'), globals())

if __name__=='__main__':
    export(os.path.join(HERE,'..','models','map.bin'))
