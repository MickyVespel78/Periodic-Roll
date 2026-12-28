"""Shared parts for the 118-Atomix roster: palettes, limbs, faces, weapons, wings and effect points."""
from atomix_kit import *

METAL = dict(m=0.85, r=0.32); STEEL = dict(m=0.75, r=0.42); ROCK = dict(m=0.02, r=0.92)
SKIN = dict(m=0.05, r=0.7); GLOSS = dict(m=0.25, r=0.22)

def shade(h, k):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) for i in (0, 2, 4)]
    c = [x * k if k <= 1 else x + (255 - x) * (k - 1) for x in c]
    return '#' + ''.join('%02x' % max(0, min(255, int(x))) for x in c)

def palette(m, p):
    """p: skin, plate, trim, glow (+ optional eye, dark) and finish 'fin' for the main surfaces"""
    fin = p.get('fin', SKIN); pf = p.get('pf', STEEL)
    m.mat('skin', p['skin'], 'body', **fin)
    m.mat('skin2', shade(p['skin'], 0.72), 'body', **fin)
    m.mat('plate', p['plate'], 'armor', **pf)
    m.mat('trim', p['trim'], 'armor', **METAL)
    m.mat('dark', p.get('dark', shade(p['skin'], 0.35)), 'body', m=0.2, r=0.6)
    m.mat('bone', p.get('bone', '#e9e2cc'), 'body', m=0.02, r=0.6)
    m.glow('glow', p['glow'], 2.2)
    m.glow('glow2', p.get('glow2', shade(p['glow'], 1.15)), 2.4)
    m.glow('eye', p.get('eye', p['glow']), 2.8, 'eye')

def fx(m, kind, bone, p, color, size=0.3, n=26, spread=0.25, **kw):
    """an effect emitter the game draws as particles: flame spark mist smoke bubble drip mote bolt"""
    d = dict(k=kind, b=bone, p=[float(x) for x in p], c=color, s=size, n=n, r=spread); d.update(kw)
    m.extra.setdefault('fx', []).append(d)

# ---------- limbs ----------
def seg(m, a, b, r0, r1, mat, bone, mesh='Body', sides=6, bulge=1.12, roll=0.0):
    """one rigid faceted limb segment with a swelling near its top"""
    a, b = v(a), v(b); mid = lerp(a, b, 0.32)
    m.loft([a, mid, b], [r0, max(r0, r1) * bulge, r1], bone, mat, mesh, sides=sides, roll=roll)

def joint(m, p, r, mat, bone, mesh='Body'):
    m.rock(p, r, mat, bone, mesh, n=10, jit=0.02)

def limb(m, pts, radii, bones, mat, mesh='Body', joints='trim', sides=6, plates=None, out=None):
    """chain of rigid segments; plates adds a shell on the outer side of each segment"""
    for i, b in enumerate(bones):
        a, c = v(pts[i]), v(pts[i+1])
        seg(m, a, c, radii[i], radii[i+1], mat, b, mesh, sides)
        if joints and i: joint(m, a, radii[i] * 0.95, joints, b, mesh)
        if plates and out is not None:
            d = nz(c - a); o = v(out); o = nz(o - d * np.dot(o, d))
            m.plate(lerp(a, c, 0.46) + o * (max(radii[i], radii[i+1]) * 1.02), o, d, np.linalg.norm(c - a) * 0.82, max(radii[i], radii[i+1]) * 1.9, radii[i] * 0.3, plates, b, mesh + 'Plate', 'shield')

def claws(m, p, fwd, k, mat, bone, mesh='Claw', n=3, spread=0.5, drop=0.35):
    p = v(p); s, u, f = basis(fwd)
    for i in range(n):
        x = (i - (n - 1) / 2) * spread
        a = p + s * x * k * 1.3
        m.horn(a, a + f * k * 0.8 + u * k * 0.12, a + f * k * 1.25 - u * k * drop * 2, k * 0.26, mat, bone, mesh, sides=4, segs=4)

def eyes(m, c, dx, k, bone, mesh='Head', mat='eye', slant=0.35, fwd=Z):
    """a pair of angled glowing eyes"""
    c = v(c)
    for sx in (1, -1):
        e = c + X * sx * dx
        m.hull([e + v(sx*k*1.1, k*slant*1.2, -k*.25), e + v(-sx*k*.9, -k*slant*.4, k*.05), e + v(0, k*.55, k*.1),
                e + v(sx*k*.1, -k*.45, k*.08), e + v(0, 0, k*.55), e + v(0, 0, -k*.3)], mat, bone, mesh)

def chip(m, c, d, ln, r, mat, bone, mesh='Crystal'):
    m.crystal(c, d, ln, r, mat, bone, mesh, sides=5)

def cluster(m, c, up, n, ln, r, mat, bone, mesh='Crystal', spread=0.8):
    c = v(c); s, u, f = basis(up)
    chip(m, c, f, ln, r, mat, bone, mesh)
    for i in range(n - 1):
        a = i * 2.39996; rr = 0.35 + 0.65 * ((i + 1) / n)
        d = nz(f + (s * math.cos(a) + u * math.sin(a)) * spread * rr)
        chip(m, c + (s * math.cos(a) + u * math.sin(a)) * r * 1.2, d, ln * (0.75 - 0.3 * rr) * (1 + 0.25 * (i % 2)), r * 0.62, mat, bone, mesh)

def shards_orbit(m, bone, c, R, n, k, mat, mesh='Crystal', shape='shard', tilt=0.3):
    """floating pieces on a bone the game spins"""
    c = v(c)
    for i in range(n):
        a = TAU * i / n
        p = c + v(math.cos(a) * R, math.sin(a * 2) * R * tilt * 0.5, math.sin(a) * R)
        if shape == 'shard': m.hull([p + Y*k*1.7, p - Y*k*1.7, p + X*k*.6, p - X*k*.6, p + Z*k*.6, p - Z*k*.6], mat, bone, mesh)
        elif shape == 'cube': m.box(p, (k*.7, k*.7, k*.7), mat, bone, mesh, R=rot((1, 1, 0), a))
        elif shape == 'orb': m.rock(p, k, mat, bone, mesh, n=16, jit=0.02)
        elif shape == 'slab': m.box(p, (k*.9, k*1.2, k*.14), mat, bone, mesh, R=rot(Y, -a + math.pi/2))
        elif shape == 'bolt': m.hull([p + v(0, k*2, 0), p + v(k*.5, k*.2, 0), p + v(0, k*.2, k*.3), p + v(-k*.1, -k*2, 0), p + v(-k*.5, -k*.1, 0), p + v(0, -k*.1, -k*.3)], mat, bone, mesh)

def crown(m, c, R, k, mat, gem, bone, mesh='Crown', n=7):
    c = v(c)
    m.ring(c, Y, R, R * 0.14, mat, bone, mesh, seg=14, sides=5)
    for i in range(n):
        a = TAU * i / n + math.pi / 2
        d = v(math.cos(a), 0, math.sin(a)); front = max(0, math.sin(a))
        m.cone(c + d * R, c + d * R * 1.18 + Y * k * (1 + 0.9 * front), R * 0.2, mat, bone, mesh, 4)
        m.gem(c + d * R * 1.12 + Y * k * 0.22, R * 0.1, gem, bone, mesh, d=d)

# ---------- wings ----------
def wing_bones(m, side, root, span, parent, up=0.55, back=0.35, names=('W1', 'W2', 'W3')):
    s = 1 if side == 'L' else -1; r = v(root)
    p1 = r + v(s * span * 0.32, span * up * 0.45, -span * back * 0.2)
    p2 = p1 + v(s * span * 0.36, span * up * 0.12, -span * back * 0.25)
    p3 = p2 + v(s * span * 0.38, -span * up * 0.2, -span * back * 0.35)
    pts = [r, p1, p2, p3]; prev = parent
    for i, nm in enumerate(names):
        m.bone(nm + '_' + side, prev, pts[i], pts[i+1]); prev = nm + '_' + side
    return pts, [nm + '_' + side for nm in names]

def wings(m, kind, root_x, y, z, span, parent, mat='plate', mem='skin', trim='trim', mesh='Wing', up=0.55):
    """kind: membrane | feather | blade | energy | crystal | gas | panel"""
    for side, s in (('L', 1), ('R', -1)):
        pts, bn = wing_bones(m, side, (s * root_x, y, z), span, parent, up=up)
        r, p1, p2, p3 = [v(p) for p in pts]
        down = v(0, -1, -0.35)
        for a, b, bone, r0 in ((r, p1, bn[0], .07), (p1, p2, bn[1], .056), (p2, p3, bn[2], .042)):
            seg(m, a, b, span * r0, span * r0 * 0.7, trim if kind != 'gas' else 'glow', bone, mesh, 5)
        chain = [(r, p1, bn[0]), (p1, p2, bn[1]), (p2, p3, bn[2])]
        if kind in ('membrane', 'gas'):
            tips = [r + down * span * .42, lerp(r, p1, .9) + down * span * .5, p1 + down * span * .58, p2 + down * span * .55, lerp(p2, p3, .65) + down * span * .36, p3]
            base = [r, lerp(r, p1, .9), p1, p2, lerp(p2, p3, .65), p3]
            sks = [bn[0], bn[0], bn[1], bn[1], bn[2], bn[2]]
            mid = [lerp(b, t, .55) + v(0, 0, -span * .06) for b, t in zip(base, tips)]
            scal = [lerp(tips[i], tips[min(i+1, 5)], .5) - down * span * .09 for i in range(5)]
            rows = []; rsk = []
            for i in range(6):
                rows.append([base[i], mid[i], tips[i]]); rsk.append(sks[i])
                if i < 5: rows.append([lerp(base[i], base[i+1], .5), lerp(mid[i], mid[i+1], .5), scal[i]]); rsk.append(sks[i])
            m.sheet(rows, mem, rsk, mesh + 'Membrane')
            for i in (1, 2, 3, 4):
                seg(m, base[i], tips[i], span * .016, span * .006, trim if kind == 'membrane' else 'glow', sks[i], mesh, 4)
                m.cone(tips[i], tips[i] + down * span * .07, span * .014, 'bone' if kind == 'membrane' else 'glow2', sks[i], mesh, 4)
        else:
            for a, b, bone in chain:
                for j in range(4):
                    t = (j + .5) / 4; base = lerp(a, b, t)
                    u = (chain.index((a, b, bone)) if False else 0)
                    outer = (bone == bn[2])
                    d = nz(v(s * (0.25 + (0.55 if outer else 0) * t + (0.15 if bone == bn[1] else 0)), -1.0, -0.5))
                    ln = span * (0.3 + 0.2 * (bone != bn[0]) + (0.1 * t if outer else 0))
                    if kind == 'feather':
                        m.feather(base, d, Z, ln, span * .11, mat, bone, mesh + 'Feather', thick=span * .008)
                        m.feather(base + v(0, .02, .03), d, Z, ln * .5, span * .09, mem, bone, mesh + 'Feather', thick=span * .009)
                    elif kind == 'blade':
                        m.plate(base + d * ln * .5, Z, d, ln, span * .075, span * .022, mat, bone, mesh + 'Plate', 'blade')
                        m.plate(base + d * ln * .5 + v(0, 0, span * .02), Z, d, ln * .7, span * .022, span * .012, 'glow', bone, mesh + 'Plate', 'blade')
                    elif kind == 'energy':
                        m.plate(base + d * ln * .58, Z, d, ln * 1.05, span * .06, span * .014, 'glow' if j % 2 else 'glow2', bone, mesh + 'Plate', 'blade')
                    elif kind == 'crystal':
                        chip(m, base, d, ln * 1.05, span * .045, mem if j % 2 else mat, bone, mesh + 'Crystal')
                    elif kind == 'panel':
                        m.plate(base + d * ln * .45, Z, d, ln * .85, span * .1, span * .016, mat if j % 2 else mem, bone, mesh + 'Plate', 'hex')
                        m.gem(base + d * ln * .85 + v(0, 0, span * .02), span * .016, 'glow', bone, mesh)
            m.cone(p3, p3 + nz(p3 - p2) * span * .12, span * .03, trim, bn[2], mesh, 4)

# ---------- weapons (held in the creature's right hand) ----------
def weapon(m, kind, grip, bone, k=1.0, mesh='Weapon'):
    g = v(grip); d = nz(v(0, 0.86, 0.5))      # up and forward out of the fist
    s, u, f = basis(d)
    def along(t): return g + d * t * k
    if kind in ('hammer', 'maul'):
        seg(m, along(-.45), along(1.25), .055*k, .055*k, 'dark', bone, mesh, 6)
        R = np.column_stack([X, d, nz(np.cross(X, d))])
        m.box(along(1.42), (.46*k, .27*k, .3*k), 'plate', bone, mesh, R=R, bevel=.3)
        for sx in (1, -1):
            m.box(along(1.42) + X*sx*.49*k, (.06*k, .32*k, .35*k), 'trim', bone, mesh, R=R)
            m.gem(along(1.42) + X*sx*.57*k, .1*k, 'glow', bone, mesh, d=X*sx)
        m.ring(along(1.16), d, .09*k, .03*k, 'trim', bone, mesh, seg=10, sides=4)
        chip(m, along(1.68), d, .3*k, .09*k, 'glow', bone, mesh)
    elif kind in ('sword', 'glowsword', 'katana', 'greatsword'):
        ln = {'sword': 1.55, 'glowsword': 1.7, 'katana': 1.75, 'greatsword': 2.1}[kind]
        wd = {'sword': .13, 'glowsword': .12, 'katana': .075, 'greatsword': .2}[kind]
        curve = .22 if kind == 'katana' else 0.0
        seg(m, along(-.3), along(.08), .05*k, .05*k, 'dark', bone, mesh, 6)
        m.gem(along(-.36), .08*k, 'trim', bone, mesh, d=d)
        side = nz(np.cross(d, X))
        m.hull([along(.12) + X*s_*.22*k*(0.55 if kind == 'katana' else 1) + side*t*.05*k for s_ in (1, -1) for t in (1, -1)] + [along(.02), along(.22)], 'trim', bone, mesh)
        N = 6; prev = None
        for i in range(N):
            t0, t1 = i / N, (i + 1) / N
            def pt(t, e, th):
                return along(.16 + ln * t) + side * (curve * k * t * t) + side * e * wd * k * (1 - 0.35 * t) + X * th * .028 * k
            body = 'glow' if kind == 'glowsword' else 'bone' if kind == 'bone' else 'plate'
            m.hull([pt(t0, -1, 0), pt(t0, 0, 1), pt(t0, 1, 0), pt(t0, 0, -1), pt(t1, -1, 0), pt(t1, 0, 1), pt(t1, 1, 0), pt(t1, 0, -1)], body, bone, mesh)
            m.hull([pt(t0, -1.18, 0), pt(t0, -.8, .4), pt(t0, -.8, -.4), pt(t1, -1.18, 0), pt(t1, -.8, .4), pt(t1, -.8, -.4)], 'glow2', bone, mesh)
        tip = along(.16 + ln * 1.14) + side * curve * k * 1.3
        e = along(.16 + ln) + side * curve * k
        m.hull([tip, e + side*wd*k*.65, e - side*wd*k*.65, e + X*.02*k, e - X*.02*k], 'glow' if kind == 'glowsword' else 'plate', bone, mesh)
        m.gem(along(.12) + X*.0 + side*.06*k, .055*k, 'glow', bone, mesh)
    elif kind == 'staff':
        seg(m, along(-.9), along(1.35), .045*k, .05*k, 'dark', bone, mesh, 6)
        m.ring(along(1.6), Z, .24*k, .045*k, 'trim', bone, mesh, seg=14, sides=5)
        chip(m, along(1.48), d, .42*k, .1*k, 'glow', bone, mesh)
        for i in range(4):
            a = TAU*i/4 + .4; m.gem(along(1.6) + v(math.cos(a)*.34*k, math.sin(a)*.34*k, 0), .06*k, 'glow2', bone, mesh)
    elif kind == 'blade':       # forearm assassin blade
        side = nz(np.cross(d, X))
        m.hull([g + X*.03*k, g - X*.03*k, g + side*.11*k, g - side*.11*k, g + v(0, -.35, 1.35)*k], 'plate', bone, mesh)
        m.hull([g + side*.13*k, g + side*.1*k + X*.012*k, g + side*.1*k - X*.012*k, g + v(0, -.35, 1.38)*k], 'glow', bone, mesh)

def shield(m, at, bone, k=1.0, mesh='Shield'):
    c = v(at)
    O = [(0, .95), (.55, .72), (.62, .05), (.36, -.55), (0, -.9), (-.36, -.55), (-.62, .05), (-.55, .72)]
    m.hull([c + v(x, y, 0)*k for x, y in O] + [c + v(x*.8, y*.8, .14)*k for x, y in O] + [c + v(x*.75, y*.75, -.07)*k for x, y in O], 'plate', bone, mesh)
    for i in range(8):
        a, b = O[i], O[(i+1) % 8]
        seg(m, c + v(a[0], a[1], .08)*k, c + v(b[0], b[1], .08)*k, .045*k, .045*k, 'trim', bone, mesh, 4, bulge=1)
    m.gem(c + v(0, .08, .2)*k, (.17*k, .24*k, .08*k), 'glow', bone, mesh, d=Z)
    for dx, dy in ((0, .55), (0, -.4), (.32, .08), (-.32, .08)):
        m.cone(c + v(dx, dy, .12)*k, c + v(dx, dy, .3)*k, .06*k, 'trim', bone, mesh, 4)
