"""Four-legged beasts, dragons, dinosaurs, birds and serpents."""
from roster_kit import *

def beast_face(m, kind, hp, k, o, fwd=(0, -.12, 1)):
    """heads for four-legged animals; bone 'Head' (parent 'Neck') and 'Jaw' are made here"""
    side, up, f = basis(fwd); h = v(hp)
    T = lambda x, y, z: h + side*x*k + up*y*k + f*z*k
    both = lambda pts: [T(*p) for p in pts] + [T(-p[0], p[1], p[2]) for p in pts]
    m.bone('Head', 'Neck', h, T(0, 0, 1.0)); m.bone('Jaw', 'Head', T(0, -.14, .22), T(0, -.3, .9))
    Q = dict(wolf=(1.0, .2, .12, 'ear'), fox=(1.05, .15, .08, 'bigear'), lion=(.72, .27, .2, 'round'), panther=(.74, .24, .17, 'ear'),
             bull=(.86, .28, .2, 'side'), rhino=(1.05, .28, .2, 'ear'), bear=(.8, .26, .17, 'round'), turtle=(.7, .24, .2, 'none'), deer=(.95, .15, .09, 'leaf'), beast=(.84, .28, .17, 'horn'))[kind]
    ln, wd, mz, ear = Q
    m.hull(both([(wd*1.2,.2,-.05),(wd*1.35,-.08,0),(wd,-.18,.3),(wd*.7,.3,.12),(wd*.8,.22,.38),(.0,.36,0),(wd*.8,.1,-.26),(wd*.6,-.2,-.16)]), 'skin', 'Head', 'Head')
    m.hull(both([(wd*.8,.12,.34),(wd*.8,-.1,.34),(mz,.05,ln),(mz,-.1,ln),(mz*.6,.12,ln*.96),(.0,.19,.4)]), 'skin', 'Head', 'Head')
    m.gem(T(0, .06, ln + .02), (mz*.55*k, mz*.42*k, .07*k), 'dark', 'Head', 'Head', d=f)
    m.hull([T(0,.33,.12), T(.09,.2,.42), T(-.09,.2,.42), T(0,.12,ln*.9), T(0,.3,-.14)], 'plate', 'Head', 'HeadPlate')
    for s in (1, -1):
        m.hull([T(s*wd*.95,.19,.22), T(s*wd*.5,.11,.46), T(s*wd*.78,.09,.4), T(s*wd*.82,.17,.36), T(s*wd*1.08,.14,.24)], 'eye', 'Head', 'Head')
        m.hull([T(s*wd*.35,.19,.45), T(s*wd*1.12,.32,.14), T(s*wd*1.14,.23,.18), T(s*wd*.4,.14,.48), T(s*wd*.7,.3,.28)], 'plate', 'Head', 'HeadPlate')
        m.plate(T(s*wd*1.18, -.06, .06), side*s + f*.25, -f + up*.1, .38*k, .24*k, .05*k, 'plate', 'Head', 'HeadPlate', 'point')
        if ear in ('ear', 'bigear'):
            e = 1.45 if ear == 'bigear' else 1.0
            m.hull([T(s*wd*.55,.26,.02), T(s*wd*1.25,.2,-.04), T(s*wd*.9,.24,-.18), T(s*wd*1.3,.26+.4*e,-.2)], 'skin', 'Head', 'Ear')
            m.hull([T(s*wd*.7,.27,.02), T(s*wd*1.12,.23,-.02), T(s*wd*1.2,.24+.3*e,-.15), T(s*wd*.95,.26,-.04)], o.get('earin', 'trim'), 'Head', 'Ear')
        elif ear == 'round': m.rock(T(s*wd*1.05, .34, -.12), .11*k, 'skin', 'Head', 'Ear', n=12, jit=.03)
        elif ear == 'leaf': m.plate(T(s*wd*1.8, .26, -.12), up + f*.3, side*s + up*.35, .42*k, .18*k, .04*k, 'skin', 'Head', 'Ear', 'diamond')
        elif ear == 'side': m.cone(T(s*wd*1.1,.08,-.14), T(s*wd*2.1,.0,-.28), .09*k, 'skin', 'Head', 'Ear', 4)
        for x, z in ((mz*.75, ln*.9), (wd*.62, ln*.62)):
            m.cone(T(s*x,-.08,z), T(s*x,-.2,z+.02), .032*k, 'bone', 'Head', 'Teeth', 4)
    m.hull(both([(wd*.75,-.14,.22),(wd*.6,-.3,.2),(mz*.85,-.18,ln*.9),(mz*.6,-.3,ln*.84),(.0,-.33,.4)]), 'skin2', 'Jaw', 'Jaw')
    m.hull(both([(wd*.5,-.16,.3),(mz*.6,-.165,ln*.82),(wd*.4,-.22,.3)]), 'glow', 'Jaw', 'Mouth')
    for s in (1, -1): m.cone(T(s*mz*.7,-.2,ln*.8), T(s*mz*.7,-.06,ln*.82), .026*k, 'bone', 'Jaw', 'Teeth', 4)
    hm = o.get('hornmat', 'trim')
    if kind == 'turtle':   # hooked beak and a heavy brow plate
        m.cone(T(0, .05, ln*.96), T(0, -.16, ln*1.2), .14*k, 'trim', 'Head', 'Beak', 5)
        m.hull(both([(wd*1.2, .24, .1), (wd*.9, .36, -.1), (.1, .42, .2), (wd*.7, .24, .42)]), 'plate', 'Head', 'HeadPlate')
    if kind == 'bull':
        for s in (1, -1): m.horn(T(s*.22,.25,.02), T(s*.85,.3,.05), T(s*.82,.74,.4), .13*k, hm, 'Head', 'Horn', sides=7, segs=8, ridge=.08)
        m.ring(T(0, -.1, ln + .06), side, .1*k, .022*k, 'trim', 'Head', 'NoseRing', seg=10, sides=4)
    if kind == 'rhino':
        m.horn(T(0,.14,ln*.86), T(0,.46,ln*1.12), T(0,.9,ln*.98), .15*k, o.get('hornmat', 'glow'), 'Head', 'Horn', sides=6, segs=6)
        m.horn(T(0,.24,ln*.55), T(0,.42,ln*.66), T(0,.56,ln*.6), .09*k, 'trim', 'Head', 'Horn', sides=5, segs=4)
    if kind == 'deer':
        for s in (1, -1):
            a, b, c = T(s*.12,.3,-.02), T(s*.4,.85,-.16), T(s*.78,1.15,-.1)
            m.horn(a, b, c, .075*k, hm, 'Head', 'Antler', sides=5, segs=6)
            for t, d in ((.35, (.1,.45,.3)), (.62, (.02,.5,.1)), (.85, (.22,.34,-.2))):
                p = a*(1-t)**2 + b*2*t*(1-t) + c*t*t
                m.horn(p, p + (side*s*d[0] + up*d[1]*.6 + f*d[2]*.3)*k*.6, p + (side*s*d[0]*1.6 + up*d[1] + f*d[2])*k*.6, .045*k, hm, 'Head', 'Antler', sides=4, segs=3)
                m.gem(p + (side*s*d[0]*1.6 + up*d[1] + f*d[2])*k*.6, .04*k, 'glow', 'Head', 'Antler')
    if kind == 'beast' or o.get('horns'):
        for s in (1, -1): m.horn(T(s*.2,.26,-.04), T(s*.55,.6,-.3), T(s*.5,.74,-.78), .1*k, hm, 'Head', 'Horn', ridge=.14, segs=7)
    if o.get('mane'):
        mm = o['mane']
        for ring, (rr, z, ln_) in enumerate(((.36, -.12, .42), (.44, -.3, .56), (.42, -.5, .48))):
            n = 12 + ring
            for i in range(n):
                a = TAU*(i + .5*(ring % 2))/n
                if math.sin(a) < -.75: continue
                d = side*math.cos(a) + up*math.sin(a)
                m.plate(T(0,0,z) + d*rr*k, d - f*.1, d*.6 - f, ln_*k*1.2, .2*k, .06*k, mm if (i + ring) % 3 else 'trim', 'Head' if ring == 0 else 'Neck', 'Mane', 'blade', lift=.03*k)
    return T

def quad(m, o):
    H = o.get('height', 1.45); ln = o.get('len', 1.0); g = o.get('girth', 1.0); cw = o.get('chest', 1.0); lt = o.get('legt', 1.0)
    zf, zb = .62*ln, -.72*ln
    m.bone('Root', None, (0, H + .12, zb)); m.bone('Body', 'Root', (0, H + .14, zb*.35), (0, H + .2, zf*.4))
    m.bone('Chest', 'Body', (0, H + .2, zf*.45), (0, H + .3, zf + .2))
    path = [(0, H + .08, zb - .28), (0, H + .14, zb), (0, H + .08, zb*.35), (0, H + .14, zf*.35), (0, H + .22, zf), (0, H + .26, zf + .34)]
    rad = [(.16*g, .18*g), (.38*g, .4*g), (.31*g, .34*g), (.42*g*cw, .46*g*cw), (.5*g*cw, .52*g*cw), (.24*g, .26*g)]
    surf = m.loft(path, rad, ['Root', 'Root', 'Body', 'Chest', 'Chest', 'Chest'], 'skin', 'Torso', sides=8, power=2.4, belly='skin2', per=2)
    # neck
    na = o.get('neckang', .7); nl = o.get('neck', .7)
    n0 = v(0, H + .34, zf + .14); hp = n0 + v(0, math.sin(na)*nl, math.cos(na)*nl)
    m.bone('Neck', 'Chest', n0, hp)
    seg(m, n0 - v(0, .12, .06), hp, .3*g*cw, .19*g, 'skin', 'Neck', 'NeckPiece', 8)
    T = beast_face(m, o['head'], hp, o.get('hk', 1.0), o, fwd=(0, o.get('look', -.14), 1))
    # legs
    for side, s in (('L', 1), ('R', -1)):
        for front in (True, False):
            P = 'F' if front else 'B'
            if front: a, b, c, d = v(s*.34*g*cw, H + .06, zf), v(s*.42*g*cw, H*.54, zf - .1), v(s*.43*g*cw, .2, zf + .04), v(s*.43*g*cw, .08, zf + .3)
            else: a, b, c, d = v(s*.3*g, H + .04, zb), v(s*.4*g, H*.58, zb + .24), v(s*.41*g, .27, zb - .18), v(s*.41*g, .08, zb + .14)
            nU, nL, nF = P + 'U_' + side, P + 'L_' + side, P + 'F_' + side
            m.bone(nU, 'Chest' if front else 'Root', a, b); m.bone(nL, nU, b, c); m.bone(nF, nL, c, d)
            m.rock(lerp(a, b, .18) + v(s*.05, 0, 0), v(.17, .34, .28 if front else .34)*g*(cw if front else 1), 'skin', nU, 'Haunch', n=20, jit=.04)
            seg(m, a, b, .2*g*lt, .14*g*lt, 'skin', nU, 'Leg'); seg(m, b, c, .14*g*lt, .1*g*lt, 'skin', nL, 'Leg'); joint(m, b, .13*g*lt, 'trim' if o.get('metaljoints') else 'skin', nL, 'Leg')
            seg(m, c, d, .11*g*lt, .12*g*lt, 'skin2', nF, 'Leg'); joint(m, c, .1*g*lt, 'skin', nF, 'Leg')
            paw = o.get('paw', 'claw')
            if paw == 'hoof': m.box(d + v(0, .02, .0), (.13*g*lt, .1, .14*g*lt), 'trim', nF, 'Foot', bevel=.3, taper=.75)
            else:
                m.box(d + v(0, 0, .02), (.15*g*lt, .085, .17*g*lt), 'skin2', nF, 'Foot', bevel=.45)
                claws(m, d + v(0, -.01, .15*g*lt), (0, -.15, 1), .13*g*lt, o.get('clawmat', 'bone'), nF, 'Claw', 3, .7, .3)
            if o.get('legplates'):
                m.plate(lerp(a, b, .4) + v(s*.22*g, 0, 0), (s, 0, .1), nz(b - a), .62*g, .34*g, .07, 'plate', nU, 'LegPlate', 'shield')
                m.plate(lerp(b, c, .5) + v(s*.12*g, 0, .04), (s*.6, 0, 1), nz(c - b), .5*g, .2*g, .05, 'plate', nL, 'LegPlate', 'shield')
    # tail
    kind = o.get('tail', 'thin')
    if kind != 'none':
        tp = {'bushy': (-.05, .28, 6), 'thin': (.1, .3, 6), 'tuft': (.0, .3, 6), 'stub': (.0, .14, 3), 'spiky': (-.04, .3, 6), 'crystal': (.02, .3, 6), 'blade': (.02, .32, 6)}[kind]
        rise, step, n = tp; prev = 'Root'; p = v(0, H + .18, zb - .2); pts = [p]
        for i in range(n):
            q = p + v(0, rise*(i - 1.5)*.45, -step*ln); nm = 'Tail%d' % (i + 1); m.bone(nm, prev, p, q)
            r0 = (.13 if kind != 'bushy' else .1 + .14*math.sin((i + .3)/n*math.pi))*g*(1 - i*.09 if kind != 'bushy' else 1)
            r1 = (.13 if kind != 'bushy' else .1 + .14*math.sin((i + 1.1)/n*math.pi))*g*(1 - (i + 1)*.09 if kind != 'bushy' else 1)
            seg(m, p, q, max(r0, .04), max(r1, .03), 'skin', nm, 'Tail', 6)
            if kind == 'bushy' and i > 1:
                for a_ in range(5):
                    a = TAU*a_/5 + i; d = v(math.cos(a), math.sin(a), 0)
                    m.plate(lerp(p, q, .5) + d*r0*.9, d, (0, 0, -1), .34, .15, .035, 'plate' if i == n - 1 else 'skin', nm, 'TailPlate', 'point', lift=.04)
            if kind == 'spiky': m.cone(q + v(0, .06, 0), q + v(0, .32 - i*.03, -.14), .06, 'glow', nm, 'TailSpine', 4)
            p, prev = q, nm; pts.append(p)
        if kind == 'tuft':
            for i in range(7):
                a = i*2.4; m.cone(p, p + v(math.cos(a)*.14, math.sin(a)*.14, -.42), .09, o.get('mane', 'plate'), prev, 'Tail', 4)
        if kind == 'crystal': cluster(m, p, (0, .2, -1), 5, .55, .09, 'glow', prev, 'TailCrystal', .8)
        if kind == 'blade': m.plate(p + v(0, 0, -.25), (1, 0, 0), (0, .1, -1), .75, .34, .06, 'glow', prev, 'TailPlate', 'blade')
        if kind == 'bushy': m.cone(p, p + v(0, .1, -.4), .1, 'glow', prev, 'Tail', 5)
    # back decoration, following the torso surface
    def along(n, fn):
        for i in range(n):
            u = .12 + .76*i/max(1, n - 1); pos, nrm, tg, sk = surf(u, math.pi/2); fn(i, u, pos, nrm, tg, sk)
    dec = o.get('back')
    if dec == 'spikes': along(9, lambda i, u, p, n_, t, sk: m.horn(p - v(0, .03, 0), p + v(0, .24, -.04), p + v(0, .34 + .18*math.sin(u*3), -.3), .08*g, 'trim', sk, 'Spine', sides=4, segs=3))
    if dec == 'crystals': along(6, lambda i, u, p, n_, t, sk: cluster(m, p - v(0, .05, 0), (0, 1, -.45), 4, .46*g + .16*math.sin(u*3), .1*g, 'glow', sk, 'SpineCrystal', .65))
    if dec == 'plates': along(7, lambda i, u, p, n_, t, sk: m.plate(p + v(0, .03, 0), (0, 1, 0), (0, .12, -1), .46*g, .66*g, .09, 'plate', sk, 'BackPlate', 'point', lift=.05))
    if dec == 'bristle': along(12, lambda i, u, p, n_, t, sk: m.cone(p - v(0, .02, 0), p + v(0, .26, -.22), .07, 'plate', sk, 'Spine', 4))
    if o.get('marks'):
        for i in range(5):
            u = .16 + .14*i
            for ang in (.12, math.pi - .12):
                for j in range(3):
                    pos, nrm, tg, sk = surf(u + j*.028, ang + (j*.3 if ang < 1 else -j*.3))
                    m.plate(pos, nrm, (0, -1, -.5), .2, .045, .012, 'glow', sk, 'MarkPlate', 'diamond')
    if o.get('armor'):
        for i, u in enumerate((.18, .34, .52, .7, .84)):
            for ang in (.45, math.pi - .45, math.pi/2):
                pos, nrm, tg, sk = surf(u, ang)
                m.plate(pos, nrm, (0, -.2, -1), .52*g, .48*g, .07, 'trim' if (i == 2 and ang == math.pi/2) else 'plate', sk, 'ArmorPlate', 'shield')
    if o.get('gem'):
        pos, nrm, tg, sk = surf(.84, -.02 + math.pi/2*0)
        m.gem((0, H + .12, zf + .5), (.13, .16, .08), 'glow', 'Chest', 'Core', d=Z)
    if o.get('shell'):
        cz = (zf + zb)/2; rz = (zf - zb)*.66; dome = []
        for a in range(10):
            for e, rr in ((0.0, 1.0), (.5, .86), (.95, .52)):
                an = TAU*a/10; dome.append(v(math.cos(an)*g*.86*rr, H + .26 + math.sin(e)*.66, cz + math.sin(an)*rz*rr))
        dome.append(v(0, H + .93, cz)); m.hull(dome, 'skin2', 'Body', 'Shell')
        for i, p3 in enumerate(dome[:-1]):
            if i % 3 == 1: m.gem(p3*1.0 + v(0, .03, 0), .085, 'glow' if i % 6 == 1 else 'trim', 'Body', 'ShellPlate')
            if i % 3 == 0: m.cone(p3, p3 + v(p3[0]*.2, -.04, (p3[2] - cz)*.14), .09, 'plate', 'Body', 'ShellRim', 4)
        for ring, lift in ((1.0, .5), (1.62, .26)):     # raised scutes on the dome
            for i in range(6 if ring == 1.0 else 1):
                an = TAU*i/6; c = v(math.cos(an)*g*.5*(ring == 1.0), H + .26 + (.56 if ring == 1.0 else .66), cz + math.sin(an)*rz*.5*(ring == 1.0))
                n = v(c[0]*.55, 1, (c[2] - cz)*.35)
                m.plate(c, n, (0, -.05, -1), .46, .46, .1, 'plate', 'Body', 'ShellPlate', 'hex')
    if o.get('wings'):
        wings(m, o['wings'], .3*g*cw, H + .46, zf*.55, o.get('span', 2.6), 'Chest', mat='plate', mem=o.get('wingmem', 'skin2'), up=o.get('wup', .55))
    return dict(surf=surf, H=H, T=T, zf=zf, zb=zb)

def dragon(m, o):
    """long-necked winged dragon"""
    H = o.get('height', 1.35); g = o.get('girth', 1.0)
    m.bone('Root', None, (0, H + .1, -.6)); m.bone('Body', 'Root', (0, H + .14, -.25), (0, H + .24, .25)); m.bone('Chest', 'Body', (0, H + .24, .3), (0, H + .5, .8))
    surf = m.loft([(0, H + .05, -.9), (0, H + .12, -.6), (0, H + .08, -.15), (0, H + .24, .4), (0, H + .44, .76)],
                  [(.2*g, .2*g), (.4*g, .4*g), (.34*g, .36*g), (.5*g, .54*g), (.26*g, .3*g)], ['Root', 'Root', 'Body', 'Chest', 'Chest'], 'skin', 'Torso', sides=8, power=2.3, belly='plate', per=2)
    neck = [v(0, H + .44, .7), v(0, H + .92, 1.0), v(0, H + 1.34, .98), v(0, H + 1.66, 1.14)]; prev = 'Chest'
    for i in range(3):
        nm = 'Neck%d' % (i + 1); m.bone(nm, prev, neck[i], neck[i+1]); prev = nm
        seg(m, neck[i] - (neck[i+1] - neck[i])*.08, neck[i+1], (.27 - i*.045)*g, (.22 - i*.04)*g, 'skin', nm, 'NeckPiece', 8)
        for t in (.22, .7):
            p = lerp(neck[i], neck[i+1], t); d = nz(neck[i+1] - neck[i]); n_ = nz(np.cross(d, X))
            if n_[2] < 0: n_ = -n_
            m.plate(p + n_*(.24 - i*.04)*g, n_, -d, .3, .34*g, .05, 'plate', nm, 'NeckPlate', 'shield')
            m.cone(p - n_*(.2 - i*.03)*g, p - n_*.42 - d*.22, .08*g, 'trim', nm, 'Spine', 4)
    hk = o.get('hk', .62)
    m.beast_head(prev, neck[3] + v(0, .02, -.1), (0, -.16, 1), hk, dict(skin='skin', plate='plate', horn='trim', eye='eye', mouth='glow', tooth='bone'), horns=o.get('horns', 'swept'), tongue=o.get('tongue', False), width=1.05)
    if o.get('crown'): crown(m, neck[3] + v(0, .3, .02), .2, .18, 'trim', 'glow', 'Head', n=7)
    if o.get('ehorns'):
        for s in (1, -1): m.horn(neck[3] + v(s*.14, .24, 0), neck[3] + v(s*.5, .8, -.2), neck[3] + v(s*.34, 1.2, .25), .09, 'glow', 'Head', 'Horn', segs=8, ridge=.2)
    for side, s in (('L', 1), ('R', -1)):
        for front in (True, False):
            P = 'F' if front else 'B'
            if front: a, b, c, d = v(s*.36*g, H + .12, .45), v(s*.52*g, H*.56, .34), v(s*.55*g, .18, .56), v(s*.55*g, .08, .84)
            else: a, b, c, d = v(s*.34*g, H + .04, -.6), v(s*.56*g, H*.62, -.24), v(s*.55*g, .3, -.78), v(s*.55*g, .08, -.4)
            nU, nL, nF = P + 'U_' + side, P + 'L_' + side, P + 'F_' + side
            m.bone(nU, 'Chest' if front else 'Root', a, b); m.bone(nL, nU, b, c); m.bone(nF, nL, c, d)
            m.rock(lerp(a, b, .2) + v(s*.04, 0, 0), v(.17, .3, .28 if front else .36)*g, 'skin', nU, 'Haunch', n=20, jit=.04)
            seg(m, a, b, .2*g, .14*g, 'skin', nU, 'Leg'); seg(m, b, c, .13*g, .09*g, 'skin', nL, 'Leg'); seg(m, c, d, .1*g, .12*g, 'skin2', nF, 'Leg')
            joint(m, b, .14*g, 'plate', nL, 'Leg'); claws(m, d + v(0, 0, .04), (0, -.1, 1), .17*g, 'trim', nF, 'Claw', 3, .8, .35)
            m.box(d, (.13*g, .085, .14*g), 'skin2', nF, 'Foot', bevel=.4)
            m.plate(lerp(a, b, .42) + v(s*.21*g, 0, 0), (s, .1, .1), nz(b - a), .55*g, .34*g, .06, 'plate', nU, 'LegPlate', 'shield')
    prev = 'Root'; p = v(0, H + .06, -.84)
    for i in range(8):
        q = p + v(math.sin(i*.55)*.16, -.17 + (.1 if i > 4 else 0)*(i - 4), -.36); nm = 'Tail%d' % (i + 1); m.bone(nm, prev, p, q)
        seg(m, p, q, max(.04, (.24 - i*.027)*g), max(.03, (.2 - i*.025)*g), 'skin', nm, 'Tail', 7)
        m.cone(p + v(0, (.2 - i*.02)*g, -.05), p + v(0, (.42 - i*.035)*g, -.3), .065*g, 'trim', nm, 'Spine', 4)
        p, prev = q, nm
    if o.get('tailtip', 'blade') == 'blade': m.plate(p + v(0, 0, -.22), X, (0, 0, -1), .66, .48, .06, 'glow', prev, 'TailPlate', 'blade')
    else: cluster(m, p, (0, .2, -1), 5, .6, .1, 'glow', prev, 'TailCrystal', .8)
    for i in range(6):
        u = .14 + .13*i; pos, nrm, tg, sk = surf(u, math.pi/2)
        if o.get('back') == 'crystals': cluster(m, pos - v(0, .05, 0), (0, 1, -.5), 4, .5, .1, 'glow', sk, 'SpineCrystal', .6)
        else: m.cone(pos - v(0, .04, 0), pos + v(0, .34, -.24), .09*g, 'trim', sk, 'Spine', 4)
        if o.get('scales', True):
            for ang in (.35, math.pi - .35):
                p2, n2, t2, sk2 = surf(u, ang); m.plate(p2, n2, (0, -.3, -1), .36*g, .3*g, .04, 'plate', sk2, 'ArmorPlate', 'point', lift=.03)
    if o.get('core', True): m.gem((0, H + .28, .9), (.12, .16, .07), 'glow', 'Chest', 'Core', d=Z)
    wings(m, o.get('wings', 'membrane'), .28*g, H + .6, .34, o.get('span', 3.0), 'Chest', mat='plate', mem=o.get('wingmem', 'skin2'), up=o.get('wup', .65))

def raptor(m, o):
    """two-legged dinosaur"""
    H = o.get('height', 1.6); g = o.get('girth', 1.0)
    m.bone('Root', None, (0, H, -.1)); m.bone('Body', 'Root', (0, H + .05, .0), (0, H + .2, .4)); m.bone('Chest', 'Body', (0, H + .2, .45), (0, H + .4, .85))
    surf = m.loft([(0, H - .04, -.55), (0, H + .04, -.2), (0, H + .14, .3), (0, H + .34, .76), (0, H + .5, 1.0)],
                  [(.24*g, .28*g), (.44*g, .5*g), (.46*g, .5*g), (.34*g, .38*g), (.22*g, .24*g)], ['Root', 'Root', 'Body', 'Chest', 'Chest'], 'skin', 'Torso', sides=8, power=2.3, belly='skin2', per=2)
    n0, hp = v(0, H + .46, .94), v(0, H + .96, 1.34); m.bone('Neck', 'Chest', n0, hp); seg(m, n0 - v(0, .1, .1), hp, .27*g, .22*g, 'skin', 'Neck', 'NeckPiece', 8)
    m.beast_head('Neck', hp + v(0, .02, -.12), (0, -.1, 1), o.get('hk', .78), dict(skin='skin', plate='plate', horn='trim', eye='eye', mouth='glow', tooth='bone'), horns=o.get('horns'), tongue=False, width=1.15, snout=.92)
    for side, s in (('L', 1), ('R', -1)):
        a, b, c, d = v(s*.34*g, H, -.14), v(s*.48*g, H*.58, .26), v(s*.48*g, .34, -.18), v(s*.49*g, .1, .22)
        m.bone('Thigh_' + side, 'Root', a, b); m.bone('Shin_' + side, 'Thigh_' + side, b, c); m.bone('Foot_' + side, 'Shin_' + side, c, d)
        m.rock(lerp(a, b, .25), v(.2, .42, .34)*g, 'skin', 'Thigh_' + side, 'Haunch', n=22, jit=.04)
        seg(m, a, b, .24*g, .15*g, 'skin', 'Thigh_' + side, 'Leg'); seg(m, b, c, .14*g, .09*g, 'skin', 'Shin_' + side, 'Leg'); seg(m, c, d, .11*g, .13*g, 'skin2', 'Foot_' + side, 'Leg')
        joint(m, b, .15*g, 'trim', 'Shin_' + side, 'Leg'); claws(m, d + v(0, 0, .06), (0, -.05, 1), .24*g, 'trim', 'Foot_' + side, 'Claw', 3, .75, .25)
        m.plate(lerp(a, b, .4) + v(s*.24*g, 0, 0), (s, 0, .1), nz(b - a), .72*g, .42*g, .07, 'plate', 'Thigh_' + side, 'LegPlate', 'shield')
        S, E, W = v(s*.34*g, H + .24, .72), v(s*.48*g, H - .12, .78), v(s*.44*g, H - .2, 1.12)
        m.bone('ArmU_' + side, 'Chest', S, E); m.bone('ArmL_' + side, 'ArmU_' + side, E, W)
        seg(m, S, E, .1, .07, 'skin', 'ArmU_' + side, 'Arm'); seg(m, E, W, .07, .055, 'skin', 'ArmL_' + side, 'Arm'); claws(m, W, (0, -.35, 1), .14, 'trim', 'ArmL_' + side, 'Claw', 3, .6, .4)
    prev = 'Root'; p = v(0, H - .02, -.5)
    for i in range(7):
        q = p + v(0, -.02 - .015*i, -.38); nm = 'Tail%d' % (i + 1); m.bone(nm, prev, p, q)
        seg(m, p, q, max(.05, (.3 - i*.038)*g), max(.035, (.26 - i*.036)*g), 'skin', nm, 'Tail', 7)
        m.plate(lerp(p, q, .5) + v(0, (.3 - i*.035)*g, 0), (0, 1, 0), (0, .2, -1), .3, (.36 - i*.04)*g, .05, 'plate', nm, 'TailPlate', 'point')
        p, prev = q, nm
    cluster(m, p, (0, .3, -1), 4, .45, .08, 'glow', prev, 'TailCrystal', .7)
    for i in range(7):
        u = .08 + .14*i; pos, nrm, tg, sk = surf(u, math.pi/2)
        if o.get('back') == 'spikes': m.horn(pos - v(0, .04, 0), pos + v(0, .34, -.08), pos + v(0, .5 + .14*math.sin(u*3), -.4), .1*g, 'glow', sk, 'Spine', sides=4, segs=4)
        else: m.plate(pos + v(0, .02, 0), (0, 1, 0), (0, .25, -1), .42, .5*g, .09, 'plate', sk, 'BackPlate', 'point', lift=.06)
        for ang in (.25, math.pi - .25):
            p2, n2, t2, sk2 = surf(u, ang); m.plate(p2, n2, (0, -.3, -1), .34*g, .3*g, .045, 'plate', sk2, 'ArmorPlate', 'shield')

def bird(m, o):
    H = o.get('height', 1.5); g = o.get('girth', 1.0); kind = o.get('kind', 'flame'); skel = kind == 'skeletal'; mech = kind == 'mech'; owl = kind == 'owl'
    m.bone('Root', None, (0, H, -.1)); m.bone('Body', 'Root', (0, H + .05, 0), (0, H + .4, .25)); m.bone('Chest', 'Body', (0, H + .35, .2), (0, H + .6, .45))
    if skel:
        for i in range(6):
            t = i/5; p = v(0, H + t*.6 - .05, -.3 + t*.7); m.rock(p, .08, 'bone', 'Body' if i < 3 else 'Chest', 'Spine', n=10, jit=.05)
            if 0 < i < 5:
                for s in (1, -1): m.loft([p, p + v(s*.34, -.06, .06), p + v(s*.28, -.36, .16), p + v(s*.05, -.46, .2)], [.042, .036, .028, .018], 'Body' if i < 3 else 'Chest', 'bone', 'Ribs', sides=4, per=3)
        m.gem((0, H + .12, .2), (.14, .18, .14), 'glow', 'Body', 'Core')
    else:
        surf = m.loft([(0, H - .1, -.46), (0, H + .02, -.2), (0, H + .24, .12), (0, H + .5, .34), (0, H + .66, .44)],
                      [(.14*g, .16*g), (.34*g, .38*g), (.42*g, .46*g), (.3*g, .32*g), (.15*g, .16*g)], ['Root', 'Root', 'Body', 'Chest', 'Chest'], 'skin', 'Torso', sides=8, power=2.2, per=2)
        for i, u in enumerate((.3, .45, .6, .74)):
            for j, ang in enumerate((-math.pi/2, -math.pi/2 + .7, -math.pi/2 - .7, -.1, math.pi + .1)):
                pos, nrm, tg, sk = surf(u, ang)
                m.plate(pos, nrm, (0, -1, -.35), .34*g, .24*g, .035, 'plate' if (i + j) % 2 else 'trim' if i == 0 else 'skin2', sk, 'BreastPlate', 'point', lift=.03)
        if mech or o.get('core', True): m.gem((0, H + .34, .58), (.12, .16, .08), 'glow', 'Chest', 'Core', d=Z)
    hp = v(0, H + (1.02 if not owl else .94), .66 if not owl else .46)
    m.bone('Neck', 'Chest', (0, H + .58, .42), hp)
    if skel:
        for i in range(4): m.rock(lerp(v(0, H + .6, .42), hp, i/3.5), .075, 'bone', 'Neck', 'Spine', n=10, jit=.05)
    else: seg(m, (0, H + .52, .36), hp, .2*g, .15*g, 'skin', 'Neck', 'NeckPiece', 8)
    m.bone('Head', 'Neck', hp, hp + v(0, 0, .5)); c = hp + v(0, .08, .05)
    k = o.get('hk', 1.0)*(1.35 if owl else 1.0); P = lambda pts: [c + v(p)*k for p in pts]
    both = lambda pts: P(pts) + P([(-x, y, z) for x, y, z in pts])
    hm = 'bone' if skel else 'skin'
    m.hull(both([(.18,.08,.14),(.2,-.1,.08),(.13,.22,-.04),(.16,.04,-.22),(.1,-.16,-.1),(0,.24,.06),(.1,.14,.24)]), hm, 'Head', 'Head')
    bm = 'bone' if skel else o.get('beak', 'trim')
    m.bone('Jaw', 'Head', c + v(0, -.09, .16)*k, c + v(0, -.16, .5)*k)
    if owl:
        m.hull(P([(-.07,.02,.24),(.07,.02,.24),(0,.08,.26),(0,-.18,.36),(0,-.02,.36)]), bm, 'Head', 'Beak')
        m.hull(P([(-.06,-.1,.22),(.06,-.1,.22),(0,-.2,.3),(0,-.12,.18)]), bm, 'Jaw', 'Beak')
        for s in (1, -1):
            m.ring(c + v(s*.11, .05, .23)*k, (s*.3, 0, 1), .105*k, .022*k, 'trim', 'Head', 'Disc', seg=12, sides=4)
            m.gem(c + v(s*.11, .05, .24)*k, (.072*k, .072*k, .04*k), 'eye', 'Head', 'Eye', d=Z)
            m.gem(c + v(s*.11, .05, .285)*k, .026*k, 'dark', 'Head', 'Eye', d=Z)
            m.cone(c + v(s*.14, .18, .02)*k, c + v(s*.3, .46, -.12)*k, .07*k, 'plate', 'Head', 'Tuft', 4)
    else:
        m.hull(P([(-.11,.08,.2),(.11,.08,.2),(0,.14,.34),(0,.06,.62),(0,-.12,.66),(-.06,-.06,.26),(.06,-.06,.26)]), bm, 'Head', 'Beak')
        m.hull(P([(-.08,-.09,.18),(.08,-.09,.18),(0,-.1,.54),(0,-.17,.26)]), bm, 'Jaw', 'Beak')
        for s in (1, -1):
            if skel: m.gem(c + v(s*.14, .06, .14)*k, .07*k, 'dark', 'Head', 'Socket')
            m.hull(P([(s*.175,.11,.1),(s*.17,.04,.21),(s*.21,.06,.13),(s*.16,.02,.1)]), 'eye', 'Head', 'Eye')
            m.hull(P([(s*.13,.15,.24),(s*.24,.18,-.02),(s*.2,.11,.08),(s*.12,.12,.26)]), 'plate' if not skel else 'bone', 'Head', 'Brow')
    crest = o.get('crest')
    if crest:
        for i in range(5):
            x = (i - 2)*.07
            m.feather(c + v(x, .18, -.06)*k, (x*1.5, .75 - abs(x), -.9), (0, 1, .6), (.62 - abs(x)*1.6)*k, .1*k, 'glow' if i % 2 == 0 else 'plate', 'Head', 'Plume', thick=.014)
    if o.get('crown'): crown(m, c + v(0, .24, -.02)*k, .15*k, .15*k, 'trim', 'glow', 'Head', n=5)
    # legs
    for side, s in (('L', 1), ('R', -1)):
        a, b, cc, d = v(s*.24*g, H - .02, -.06), v(s*.32*g, H*.56, .2), v(s*.32*g, .28, -.06), v(s*.33*g, .08, .14)
        m.bone('Thigh_' + side, 'Root', a, b); m.bone('Shin_' + side, 'Thigh_' + side, b, cc); m.bone('Foot_' + side, 'Shin_' + side, cc, d)
        if not skel: m.rock(lerp(a, b, .4), v(.14, .3, .2)*g, 'skin', 'Thigh_' + side, 'Haunch', n=16, jit=.05)
        seg(m, a, b, .1 if skel else .14, .08, 'bone' if skel else 'skin2', 'Thigh_' + side, 'Leg'); seg(m, b, cc, .07, .05, bm, 'Shin_' + side, 'Leg'); seg(m, cc, d, .055, .06, bm, 'Foot_' + side, 'Leg')
        claws(m, d + v(0, 0, .02), (0, -.05, 1), .19, 'trim', 'Foot_' + side, 'Claw', 3, .9, .2)
        m.horn(d + v(0, .02, -.02), d + v(0, .02, -.18), d + v(0, -.07, -.26), .045, 'trim', 'Foot_' + side, 'Claw', sides=4, segs=3)
    # wings
    span = o.get('span', 2.7)
    wk = {'flame': 'feather', 'mech': 'blade', 'owl': 'panel', 'skeletal': 'feather', 'phoenix': 'energy'}[kind]
    wings(m, wk, .26*g, H + .46, .12, span, 'Chest', mat='plate', mem='skin2', trim='bone' if skel else 'trim', up=.5)
    if o.get('wingfire'):
        for side, s in (('L', 1), ('R', -1)):
            for i, bn in enumerate(('W1', 'W2', 'W3')):
                h_ = m.bones[m.ix[bn + '_' + side]]['h']; t_ = m.bones[m.ix[bn + '_' + side]]['t']
                fx(m, 'flame', bn + '_' + side, lerp(h_, t_, .5) + v(0, -.3, -.2), o['wingfire'], .26, 16, .34)
    if mech:
        for s in (1, -1):
            m.ring((s*.5, H + .36, -.26), Z, .17, .06, 'trim', 'Chest', 'Engine', seg=12, sides=5)
            m.gem((s*.5, H + .36, -.26), (.11, .11, .2), 'glow', 'Chest', 'Engine', d=Z)
            fx(m, 'flame', 'Chest', (s*.5, H + .36, -.5), o.get('jet', '#ff4a3a'), .22, 18, .06, v=[0, .1, -1.6])
    # tail: a fan, or long plumes for the phoenixes
    m.bone('Tail1', 'Root', (0, H - .08, -.4), (0, H - .2, -.95)); m.bone('Tail2', 'Tail1', (0, H - .2, -.95), (0, H - .36, -1.6)); m.bone('Tail3', 'Tail2', (0, H - .36, -1.6), (0, H - .46, -2.25))
    if o.get('plumes'):
        for i in range(5):
            x = (i - 2)*.16
            for j, (bn, y, z, ln) in enumerate((('Tail1', -.1, -.45, .72), ('Tail2', -.22, -.98, .8), ('Tail3', -.38, -1.62, .82 - abs(i - 2)*.14))):
                m.feather((x*(1 + j*.7), H + y, z), (x*.8, -.2, -1), (0, 1, 0), ln, .15 - abs(x)*.14, 'glow' if j == 2 else 'plate' if (i + j) % 2 else 'trim', bn, 'Plume', thick=.02, notch=.06 if j == 2 else 0)
    else:
        for i in range(7):
            x = (i - 3)*.13
            m.feather((x*.3, H - .08, -.42), (x*1.2, -.28, -1), (0, 1, 0), .92 - abs(x)*.5, .15, 'bone' if skel else 'plate', 'Tail1', 'Plume', thick=.018)

def serpent(m, o):
    """coiled snake: Root sits where the neck leaves the coil, so a strike never swings the coil"""
    g = o.get('girth', 1.0)
    coil = []
    for i in range(0, 13):
        a = math.pi/2 - i*.62; r = 1.05 - i*.012
        coil.append(v(math.cos(a)*r*1.0, .24 + (.26 if i < 3 else 0)*(3 - i)/3, math.sin(a)*r*.9 - .1))
    base = v(0, .62, .62)
    m.bone('Root', None, base)
    prev = 'Root'; p = base
    for i, q in enumerate([coil[1], coil[3], coil[5], coil[7], coil[9], coil[11], coil[12] + v(.5, -.08, .2)]):
        nm = 'Coil%d' % (i + 1); m.bone(nm, prev, p, q); prev = nm; p = q
    pts = [base] + coil[1:] + [coil[12] + v(.5, -.08, .2)]
    rad = [(.27 - i*.017)*g for i in range(len(pts))]; rad[-1] = .03
    bones = ['Coil%d' % (min(6, max(0, (i - 1)//2)) + 1) for i in range(len(pts))]; bones[0] = 'Root'
    surf = m.loft(pts, rad, bones, 'skin', 'Body', sides=9, power=2.2, belly='plate', per=3)
    neck = [base, v(0, 1.12, .48), v(0, 1.66, .34), v(0, 2.14, .46), v(0, 2.44, .74)]
    prev = 'Root'
    for i in range(4):
        nm = 'Neck%d' % (i + 1); m.bone(nm, prev, neck[i], neck[i+1]); prev = nm
    nsurf = m.loft(neck, [.27*g, .26*g, .23*g, .2*g, .18*g], lambda u: seg_skin(['Neck1', 'Neck2', 'Neck3', 'Neck4'], u), 'skin', 'Neck', sides=9, belly='plate', per=4, up=(0, 0, -1))
    m.beast_head(prev, neck[4] + v(0, .04, -.14), (0, -.18, 1), o.get('hk', .6), dict(skin='skin', plate='skin2', horn='trim', eye='eye', mouth='glow', tooth='bone'), horns=o.get('horns'), tongue=True, width=1.2, snout=.8)
    for i in range(30):
        u = i/30*.92 + .02
        pos, nrm, tg, sk = surf(u, math.pi/2)
        if o.get('back') == 'crystals':
            if i % 2 == 0: cluster(m, pos, nrm, 3, .34*(1 - u*.6), .07*(1 - u*.5), 'glow', sk, 'SpineCrystal', .5)
        else: m.cone(pos - nrm*.03, pos + nrm*.2*(1 - u*.6) + tg*.1, .06*(1 - u*.5), 'trim', sk, 'Spine', 4)
        for j, ang in enumerate((.6, math.pi - .6)):
            p2, n2, t2, sk2 = surf(u, ang)
            m.plate(p2, n2, t2, .24*(1 - u*.5), .2*(1 - u*.5), .025, o.get('scale2', 'plate') if i % 3 == 0 else 'skin2', sk2, 'ArmorPlate', 'diamond')
    for i in range(9):
        for ang in (math.pi/2, .7, math.pi - .7):
            p2, n2, t2, sk2 = nsurf((i + .5)/10, ang)
            m.plate(p2, n2, -t2, .24, .2, .03, 'skin2' if ang != math.pi/2 else 'trim', sk2, 'ArmorPlate', 'diamond', lift=.02)
    if o.get('hood'):
        for side, s in (('L', 1), ('R', -1)):
            rows = [[v(s*.16, 2.3, .52), v(s*.5, 2.34, .46), v(s*.56, 2.36, .44)], [v(s*.2, 1.95, .34), v(s*.74, 1.98, .3), v(s*.86, 1.96, .28)], [v(s*.2, 1.6, .26), v(s*.62, 1.56, .28), v(s*.7, 1.52, .28)], [v(s*.14, 1.2, .38), v(s*.3, 1.14, .42), v(s*.34, 1.1, .42)]]
            m.sheet(rows, 'skin2', ['Neck4', 'Neck3', 'Neck2', 'Neck1'], 'HoodMembrane')
            for i, bn in enumerate(('Neck4', 'Neck3', 'Neck2')): seg(m, rows[i][0], rows[i][2], .03, .015, 'trim', bn, 'Hood', 4); m.gem(rows[i][1] + v(0, -.08, .06), .06, 'glow', bn, 'Hood')
