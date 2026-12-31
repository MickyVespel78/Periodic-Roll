# Island terrain. Every themed island gets its own fine grid and its own outline, so no two look alike.
# Run inside tools/mapgen.py's namespace, before anything is placed on the map.
# Local frame of an island: u points back toward camp (the side you land on), v is to its left.
PCELL = 2.0
DEEP = -13.6
BEACH, TOP = -1.2, 2.4

def _pts(n, r, rot=0.):
    return [(math.cos(TAU*i/n+rot)*r, math.sin(TAU*i/n+rot)*r) for i in range(n)]
def _star(n, ro, ri, rot=0.):
    return [(math.cos(math.pi*i/n+rot)*(ro if i%2==0 else ri), math.sin(math.pi*i/n+rot)*(ro if i%2==0 else ri)) for i in range(2*n)]

class Isle:
    def __init__(s, U, V, ground):
        s.U, s.V = U, V
        s.h = np.full(U.shape, DEEP)
        s.col = np.zeros(U.shape+(3,)); s.col[:] = hx('#e6d3a0')
        s.ground = ground; s.sand = '#e6d3a0'
    # signed distances (negative inside)
    def circle(s, cu, cv, r): return np.hypot(s.U-cu, s.V-cv) - r
    def box(s, cu, cv, hu, hv):
        du = np.abs(s.U-cu)-hu; dv = np.abs(s.V-cv)-hv
        return np.hypot(np.maximum(du,0), np.maximum(dv,0)) + np.minimum(np.maximum(du,dv), 0)
    def poly(s, pts, cu=0., cv=0.):
        U, V = s.U-cu, s.V-cv; d = np.full(U.shape, 1e9); inside = np.zeros(U.shape, bool); n = len(pts)
        for i in range(n):
            ax, ay = pts[i]; bx, by = pts[(i+1)%n]
            d = np.minimum(d, seg_dist(U, V, (ax,ay), (bx,by)))
            cross = (ay > V) != (by > V)
            xi = ax + (V-ay)*(bx-ax)/((by-ay) if by != ay else 1e-9)
            inside ^= cross & (U < xi)
        return np.where(inside, -d, d)
    def line(s, pts, w): return poly_dist(s.U, s.V, pts) - w
    # operations
    def land(s, d, top, w=1.2, col=None):
        k = sst(w, -w, d); up = top > s.h
        s.h = np.where(up, s.h + (top-s.h)*k, s.h)
        if col is not None: s.col = np.where(((k > 0.5) & up)[..., None], hx(col), s.col)
    def cut(s, d, floor=-7., w=1.2, col=None):
        k = sst(w, -w, d); down = s.h > floor
        s.h = np.where(down, s.h + (floor-s.h)*k, s.h)
        if col is not None: s.col = np.where(((k > 0.5) & down)[..., None], hx(col), s.col)
    def paint(s, d, col):
        s.col = np.where((d < 0)[..., None], hx(col), s.col)
    def ramp(s, a, b, hw, h0, h1, col=None):
        """a walkable slope from point a (height h0) to point b (height h1)"""
        ax, ay = a; bx, by = b; dx, dy = bx-ax, by-ay; L = math.hypot(dx, dy)
        t = ((s.U-ax)*dx + (s.V-ay)*dy)/(L*L); off = np.abs((s.U-ax)*dy - (s.V-ay)*dx)/L
        d = np.maximum(off-hw, (np.abs(t-0.5)-0.5)*L); k = sst(0.8, -0.8, d)
        s.h = s.h + (h0 + (h1-h0)*np.clip(t,0,1) - s.h)*k
        if col is not None: s.col = np.where((k > 0.5)[..., None], hx(col), s.col)
    def coast(s, d, inset=6., top=TOP):
        """beach, then a low cliff up to the flat you walk on"""
        s.land(d, BEACH, 5.0)
        s.land(d+inset, top, 1.2, s.ground)

# ---- the outlines ----
def sh_dojo(I):
    o = _pts(8, 80, math.pi/8); I.coast(I.poly(o))
    for sv in (-1, 1): I.cut(I.circle(24, sv*34, 11), -6.5)
    I.land(I.box(-10, 0, 30, 32), 5.6, 0.9, '#b9b1a0')
    I.land(I.box(-22, 0, 17, 19), 9.2, 0.9, '#a39a89')
    I.ramp((32, 0), (16, 0), 5.5, TOP, 5.6, '#c9bfa8'); I.ramp((4, 0), (-9, 0), 4.5, 5.6, 9.2, '#c9bfa8')
    I.paint(I.box(48, 0, 18, 3.5), '#c9bfa8')
def sh_eclipse(I):
    moon = np.maximum(I.circle(0, 0, 80), -I.circle(30, 0, 57))
    I.coast(moon, 5)
    I.land(np.maximum(I.circle(0, 0, 70), -I.circle(31, 0, 68)), 7.5, 0.9, '#2a2533')
    I.coast(I.circle(12, 0, 27), 4)
    I.land(I.box(-26, 0, 20, 5.5), TOP, 0.9, '#4a4355')
    I.land(I.box(56, 0, 24, 5.5), TOP, 0.9, '#4a4355')
def sh_skull(I):
    head = np.minimum(I.circle(-10, 0, 46), I.box(26, 0, 30, 27))
    I.coast(head, 5)
    for sv in (-1, 1): I.cut(I.circle(6, sv*19, 11.5), -7)
    I.cut(I.poly([(23, 5), (23, -5), (33, 0)]), -7, 0.8)
    for k in (-18, -9, 9, 18): I.cut(I.box(52, k, 7, 1.7), -5, 0.7)
    I.land(I.circle(-30, 0, 19), 8.0, 0.9, '#c9c1a2')
    I.ramp((-4, 0), (-17, 0), 6, TOP, 8.0, '#b3aa8c')
def sh_jungle(I):
    k = np.maximum(np.minimum(I.circle(0, -16, 54), I.circle(0, 22, 49)), -I.circle(52, 46, 22))
    I.coast(k, 6)
    I.cut(I.line([(-74, -4), (-34, 4), (-8, -2), (12, 18), (10, 40), (26, 78)], 4.6), -6.5, 1.4)
    I.land(I.poly(_pts(7, 21), -30, -28), 10.5, 0.9, '#3f8f3a')
    I.land(I.poly(_pts(6, 17, .4), -24, 34), 7.0, 0.9, '#48983e')
    I.ramp((2, -30), (-14, -28), 4.5, TOP, 10.5, '#8a7a55'); I.ramp((0, 36), (-11, 34), 4, TOP, 7.0, '#8a7a55')
    I.paint(I.line([(70, -8), (34, -10), (2, -30)], 3), '#a8976a')
def sh_volcano(I):
    I.coast(I.poly(_star(11, 68, 54, .1)), 5)
    for r, top, col in ((38, 7.0, '#3b2b30'), (29, 13.0, '#33242a'), (21, 19.0, '#2c1f25'), (14.5, 25.0, '#261b21')):
        I.land(I.poly(_pts(8, r, math.pi/8)), top, 0.9, col)
    I.cut(I.poly(_pts(8, 8, math.pi/8)), 21.0, 0.8, '#ff5a0f')
    for a in (1.0, 2.6, 4.0, 5.4):
        I.paint(I.line([(math.cos(a)*8, math.sin(a)*8), (math.cos(a+.18)*30, math.sin(a+.18)*30), (math.cos(a+.05)*60, math.sin(a+.05)*60)], 1.7), '#ff6a14')
def sh_glacier(I):
    I.sand = '#cfe6f6'; I.col[:] = hx(I.sand)
    I.coast(I.poly(_star(7, 56, 34, 0.0)), 4)
    I.land(I.poly(_pts(6, 24)), 7.0, 0.8, '#dceefa')
    I.land(I.poly(_pts(6, 12, .52)), 11.0, 0.8, '#c3e2f5')
    for a, d, r in ((.7, 66, 9), (1.9, 62, 7), (3.1, 68, 10), (4.3, 64, 8), (5.5, 66, 7)):
        I.land(I.poly(_pts(6, r, a), math.cos(a)*d, math.sin(a)*d), -0.6, 0.8, '#eef7ff')
    I.ramp((34, 0), (18, 0), 5, TOP, 7.0, '#cfe4f3')
def sh_worldtree(I):
    I.coast(I.poly(_star(5, 72, 34, 0.0)), 6)
    I.land(I.poly(_pts(10, 30, .3)), 5.4, 0.9, '#4f9a44')
    I.land(I.poly(_pts(10, 17, .1)), 8.6, 0.9, '#458a3c')
    I.ramp((42, 0), (26, 0), 5.5, TOP, 5.4, '#8a7a55')
    for k in range(5):
        a = TAU*k/5
        I.paint(I.line([(math.cos(a)*30, math.sin(a)*30), (math.cos(a)*66, math.sin(a)*66)], 2.2), '#6b5038')
def sh_wreck(I):
    bay = np.maximum(I.circle(0, 0, 54), -I.circle(26, 0, 41))
    I.coast(bay, 6)
    I.coast(I.box(30, 0, 28, 7), 3)
    I.land(I.circle(-34, 22, 11), 6.0, 2.4, '#dcc486'); I.land(I.circle(-34, -24, 9), 5.0, 2.4, '#dcc486')
def sh_prism(I):
    hexes = ((0, 0, 24, 8.4, '#5a478a'), (-32, 30, 23, 4.0, '#4a3a6a'), (-32, -30, 23, 5.8, '#52407a'), (31, 0, 22, TOP, '#4a3a6a'), (18, 40, 15, 3.6, '#64509a'), (18, -40, 15, 1.0, '#453564'))
    for cu, cv, r, top, col in hexes:
        I.land(I.poly(_pts(6, r+5), cu, cv), BEACH, 3.0)
    for cu, cv, r, top, col in hexes:
        I.land(I.poly(_pts(6, r), cu, cv), top, 0.8, col)
    I.ramp((32, 0), (16, 0), 5, TOP, 8.4, '#8a74c4')
    I.land(I.box(52, 0, 10, 5), TOP, 0.8, '#4a3a6a')
def sh_ruins(I):
    I.coast(np.maximum(I.box(0, 0, 54, 54), -I.box(0, 0, 33, 33)), 4)
    I.land(I.box(0, 0, 22, 22), 4.6, 0.9, '#b7af93')
    for a, b in (((36, 0), (20, 0)), ((-36, 0), (-20, 0)), ((0, 36), (0, 20)), ((0, -36), (0, -20))):
        I.ramp(a, b, 4.5, TOP, 4.6, '#c9c1a4')
def sh_jade(I):
    ring = np.maximum(I.poly(_pts(8, 86, math.pi/8)), -I.poly(_pts(8, 63, math.pi/8)))
    I.coast(ring, 4)
    I.coast(I.poly(_pts(8, 51, math.pi/8)), 3.5)
    I.land(I.poly(_pts(8, 41, math.pi/8)), 3.8, 0.7, '#3f6b55')
    for a in (0, math.pi/2, math.pi, -math.pi/2):
        c, s = math.cos(a), math.sin(a)
        I.land(I.line([(c*44, s*44), (c*68, s*68)], 5.5), TOP, 0.8, '#7fae90')
def sh_bone(I):
    oval = [(math.cos(TAU*i/22)*90*(1+.05*math.sin(i*2.7)), math.sin(TAU*i/22)*66*(1+.05*math.cos(i*3.1))) for i in range(22)]
    I.coast(I.poly(oval), 6)
    I.land(I.line([(-78, 0), (-52, 6), (-50, -2)], 8), 8.0, 2.2, '#b9a982')
    I.paint(I.circle(0, 0, 42), '#b7a986')
def sh_obsidian(I):
    I.coast(I.circle(0, 0, 84), 4)
    I.paint(I.circle(0, 0, 46), '#17111a')
    # a forest of six sided basalt columns round the fighting floor
    R = 6.4; rng = random.Random(77)
    for q in range(-9, 10):
        for p in range(-10, 11):
            cu = R*1.5*p; cv = R*math.sqrt(3)*(q + (p % 2)*0.5); d = math.hypot(cu, cv)
            top = TOP + 3 + rng.random()*11 + max(0, d-62)*0.12
            if 52 < d < 80 and not (cu > 0 and abs(cv) < 13) and rng.random() < 0.72:
                I.land(I.poly(_pts(6, R*0.96), cu, cv), top, 0.45, ('#1d1622', '#2a2032', '#120c16')[rng.randrange(3)])
def sh_maelstrom(I):
    rho = np.hypot(I.U, I.V); th = np.arctan2(I.V, I.U)
    phase = np.mod(th*3/TAU - rho/52.0, 1.0)
    arm = (np.abs(phase-0.3)-0.25) * (TAU*np.maximum(rho, 20)/3)
    spiral = np.maximum(arm, rho-88)
    I.coast(np.minimum(I.circle(0, 0, 42), spiral), 4)
    I.coast(I.box(62, 0, 26, 6), 2)
def sh_gears(I):
    rho = np.hypot(I.U, I.V); th = np.arctan2(I.V, I.U)
    tooth = sst(-0.25, 0.25, np.cos(th*14))           # fourteen cog teeth
    I.coast(rho - (116 + 18*tooth), 5)
    I.paint((rho-104), '#6f625a')
    I.paint(np.abs(rho-52)-7, '#8a7560')
    for k in range(3):                                # three canals split the city into its yards
        a = math.radians(30 + 120*k); c, s = math.cos(a), math.sin(a)
        I.cut(I.line([(c*44, s*44), (c*150, s*150)], 5.5), -7, 0.9)
    for k in range(3):                                # round fighting yards
        a = math.radians(90 + 120*k); c, s = math.cos(a), math.sin(a)
        I.paint(I.circle(c*78, s*78, 31), '#7d5a34'); I.paint(I.circle(c*78, s*78, 25), '#57463c')
    I.land(I.poly(_pts(12, 34)), 8.6, 0.8, '#8d6f4a')
    I.land(I.poly(_pts(12, 19, .26)), 11.0, 0.8, '#a9834f')
    for k in range(3):
        a = math.radians(90 + 120*k); c, s = math.cos(a), math.sin(a)
        I.ramp((c*48, s*48), (c*30, s*30), 6, TOP, 8.6, '#b08a55')
    I.ramp((48, 0), (30, 0), 6, TOP, 8.6, '#b08a55')

_SHAPES = {'dojo':(sh_dojo,'#8fb45a','#8a8072'), 'eclipse':(sh_eclipse,'#3a3440','#1f1a28'), 'skull':(sh_skull,'#b9b294','#8a8266'),
           'jungle':(sh_jungle,'#2f7d33','#6d5a3c'), 'volcano':(sh_volcano,'#4a3236','#2a1e22'), 'glacier':(sh_glacier,'#eef7ff','#8fc3e6'),
           'worldtree':(sh_worldtree,'#5aa04a','#6b5038'), 'wreck':(sh_wreck,'#e6d095','#b08f5c'), 'prism':(sh_prism,'#4a3a6a','#2e2350'),
           'ruins':(sh_ruins,'#a9a276','#857d62'), 'jade':(sh_jade,'#4f8f6a','#2f5c45'), 'bone':(sh_bone,'#cbbf9c','#8f7f5c'),
           'obsidian':(sh_obsidian,'#241a22','#0d0812'), 'maelstrom':(sh_maelstrom,'#35607a','#21404f'), 'gears':(sh_gears,'#7a6a5c','#5a3d2a')}

PATCHES = []
def build_patches():
    for name, a, dist, r, hh, fr, gc in THEMED:
        fn, ground, cliff = _SHAPES[name]
        cx, cy = P(a, dist); E = r + 30
        nx = int(2*E/PCELL)+1; x0, y0 = cx-E, cy-E
        X, Y = np.meshgrid(x0 + np.arange(nx)*PCELL, y0 + np.arange(nx)*PCELL)
        f = math.atan2(-cy, -cx); c, s = math.cos(f), math.sin(f)
        U = (X-cx)*c + (Y-cy)*s; V = -(X-cx)*s + (Y-cy)*c
        I = Isle(U, V, ground); fn(I)
        flat = I.h > SEA + 0.3
        h = I.h + np.where(flat, (vnoise(X, Y, 7., 31)-0.5)*0.16, 0)
        h[0,:] = h[-1,:] = DEEP; h[:,0] = h[:,-1] = DEEP
        col = np.where((h < 0.2)[..., None], hx(I.sand), I.col)
        col = np.where((h < SEA-0.4)[..., None], hx('#56796a'), col)
        col = np.where((h < SEA-5)[..., None], hx('#1d4a66'), col)
        col = np.clip(col*(0.9 + 0.2*vnoise(X, Y, 11., 5)[..., None]), 0, 1)
        PATCHES.append({'id': name, 'x0': x0, 'y0': y0, 'n': nx, 'h': np.round(h*50)/50, 'col': col, 'cliff': cliff, 'cx': cx, 'cy': cy, 'f': f, 'r': r})

def patch_z(x, y):
    for p in PATCHES:
        fx = (x-p['x0'])/PCELL; fy = (y-p['y0'])/PCELL; n = p['n']
        if 0 <= fx < n-1 and 0 <= fy < n-1:
            i = int(fx); j = int(fy); u = fx-i; v = fy-j; H_ = p['h']
            a, b, c, d = H_[j,i], H_[j,i+1], H_[j+1,i+1], H_[j+1,i]
            return float(a+(b-a)*u+(c-b)*v) if u >= v else float(a+(c-d)*u+(d-a)*v)
    return None
