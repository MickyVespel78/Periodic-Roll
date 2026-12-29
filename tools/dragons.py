#!/usr/bin/env python3
"""Eight element dragons, each with its own body plan, built with the faceted creature kit -> models/dg_<element>.bin.
earth: armoured drake, water: coiled leviathan, fire: rearing wyrm king, ice: glacier dragon,
thunder: long sky serpent, light: six winged seraph, dark: wyvern, void: three headed hydra.
Game coordinates: Y up, +Z forward, +X is the dragon's left. Run: python3 tools/dragons.py [element ...]"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from atomix_kit import *

SPEC = {
 'earth':   dict(hide='#4d5a2e', hide2='#66713a', under='#2b2a18', belly='#b49a66', plate='#7c6a55', horn='#d8c9a0', mem='#6d5a38', glow='#8dff5a', claw='#eadfc0',
                 girth=1.22, neck=.82, tail=.9, wing=.82, leg=1.28, head='ram', spine='rock', tip='club', wings='bat'),
 'water':   dict(hide='#14688f', hide2='#1c86a8', under='#0b2f45', belly='#bdeee2', plate='#36c9c0', horn='#e6fff6', mem='#1fa7b8', glow='#7ff9ff', claw='#eafcff',
                 girth=.9, neck=1.2, tail=1.15, wing=.95, leg=.92, head='swept', spine='fin', tip='fluke', wings='fin'),
 'fire':    dict(hide='#8e1b10', hide2='#b02a14', under='#2a0806', belly='#e0902f', plate='#2c1210', horn='#20110f', mem='#c23a12', glow='#ff7a10', claw='#160b0b',
                 girth=1.06, neck=1.0, tail=1.0, wing=1.14, leg=1.05, head='swept', spine='blade', tip='arrow', wings='bat'),
 'ice':     dict(hide='#9fd0e8', hide2='#cfeefb', under='#3f7392', belly='#f2fbff', plate='#6fb6dd', horn='#eefcff', mem='#69aede', glow='#6fe6ff', claw='#2f5d80',
                 girth=1.02, neck=1.05, tail=1.0, wing=1.02, leg=1.0, head='antler', spine='crystal', tip='crystal', wings='bat'),
 'thunder': dict(hide='#2a3261', hide2='#3a4580', under='#141834', belly='#d8c874', plate='#e8b714', horn='#ffd21f', mem='#414c92', glow='#fff23a', claw='#ffe58a',
                 girth=.94, neck=1.08, tail=1.05, wing=1.18, leg=.98, head='zig', spine='bolt', tip='fork', wings='bat'),
 'light':   dict(hide='#efe4c4', hide2='#fff6dc', under='#a88a3c', belly='#fff9e8', plate='#eab63a', horn='#f0bd3c', mem='#fffaf0', glow='#ffe27a', claw='#c99a2a',
                 girth=.96, neck=1.14, tail=1.08, wing=1.06, leg=1.0, head='crown', spine='feather', tip='plume', wings='feather'),
 'dark':    dict(hide='#1a1422', hide2='#2a2036', under='#08060c', belly='#40324f', plate='#5b248c', horn='#8d7fa8', mem='#32184f', glow='#c43bff', claw='#cfc4e0',
                 girth=1.0, neck=1.06, tail=1.05, wing=1.22, leg=1.02, head='many', spine='blade', tip='scythe', wings='tatter'),
 'void':    dict(hide='#150a2c', hide2='#24114a', under='#05020d', belly='#35196a', plate='#4c2a92', horn='#6a3fc0', mem='#220f4c', glow='#ff35d0', claw='#ff9ae8',
                 girth=1.08, neck=1.16, tail=1.12, wing=1.12, leg=1.05, head='void', spine='crystal', tip='crystal', wings='tatter', wings2=True),
}


class Dragon:
    def __init__(s, key):
        s.key, s.P = key, SPEC[key]; P = s.P
        m = s.m = Model('dg_' + key, sum(map(ord, key))); s.R = m.R
        s.hide = m.mat('Hide', P['hide'], 'body', .35, .42); s.hide2 = m.mat('Hide2', P['hide2'], 'body', .4, .36); s.under = m.mat('Under', P['under'], 'body', .2, .6)
        s.belly = m.mat('Belly', P['belly'], 'belly', .35, .4); s.plate = m.mat('Plate', P['plate'], 'accent', .55, .32); s.horn = m.mat('Horn', P['horn'], 'horn', .45, .34)
        s.mem = m.mat('Membrane', P['mem'], 'fin', .15, .55, P['mem'], .06); s.claw = m.mat('Claw', P['claw'], 'horn', .55, .3)
        s.tooth = m.mat('Tooth', '#f4ecd6', 'horn', .1, .4); s.mouth = m.mat('Mouth', '#4a0d18', 'accent', 0, .5)
        s.glow = m.glow('Glow', P['glow'], 2.4); s.eye = m.glow('Eye', P['glow'], 3.0, 'eye')

    # ---------- armour ----------
    def scales(s, surf, u0, u1, n_u, n_a, size, col=None, col2=None, arc=(-.35, math.pi + .35), lift=.1, thick=.07):
        col, col2 = col or s.hide, col2 or s.hide2
        for i in range(n_u):
            u = u0 + (u1 - u0) * (i + .5) / n_u
            for k in range(n_a):
                a = arc[0] + (arc[1] - arc[0]) * (k + .5 * (i % 2)) / (n_a - .5)
                p, n, t, sk = surf(u, a); z = size(u)
                s.m.plate(p, n, -t, z * 1.45, z, thick, col if (i * 3 + k) % 5 else col2, sk, 'Body', 'blade', lift)

    def ventral(s, surf, u0, u1, n, wid, hot=False):
        for i in range(n):
            u = u0 + (u1 - u0) * (i + .5) / n
            p, nn, t, sk = surf(u, -math.pi / 2); w = wid(u)
            s.m.plate(p, nn, -t, w * .55, w * 1.5, .1, s.glow if hot and i % 2 else s.belly, sk, 'Body', 'shield', .06)

    def spine(s, surf, u0, u1, n, size, style=None):
        m = s.m; st = style or s.P['spine']
        for i in range(n):
            u = u0 + (u1 - u0) * (i + .5) / n; p, nn, t, sk = surf(u, math.pi / 2); z = size(u); b = -nz(t)
            if b[2] > 0: b = -b
            if st == 'blade':
                m.hull([p + b * -.28 * z, p + nn * .95 * z + b * .75 * z, p + nn * .3 * z + b * .62 * z, p + b * .55 * z, p + v(.09 * z, 0, 0), p - v(.09 * z, 0, 0)], s.plate, sk, 'Spine')
                m.cone(p + nn * .1 * z, p + nn * 1.15 * z + b * .9 * z, .09 * z, s.horn, sk, 'Spine', 4)
            elif st == 'fin':
                m.hull([p - b * .42 * z, p + nn * 1.5 * z + b * .35 * z, p + nn * .7 * z + b * .65 * z, p + b * .45 * z, p + v(.04, 0, 0), p - v(.04, 0, 0)], s.mem, sk, 'Spine')
                m.cone(p - b * .3 * z, p + nn * 1.65 * z + b * .45 * z, .08 * z, s.horn, sk, 'Spine', 4)
            elif st == 'crystal':
                m.crystal(p - nn * .1, nz(nn + b * .65), (1.55 if i % 2 else 1.0) * z, .26 * z, s.glow if i % 3 == 0 else s.plate, sk, 'Spine', 5)
                for q in (-1, 1): m.crystal(p + v(q * .28 * z, -.14, 0), nz(nn + b * .5 + v(q * .8, 0, 0)), .65 * z, .14 * z, s.plate, sk, 'Spine', 4)
            elif st == 'feather':
                for q in (-1, 0, 1):
                    d = nz(nn * .9 + b + v(q * .5, 0, 0))
                    m.feather(p, d, nn, (1.35 - abs(q) * .35) * z, .34 * z, s.glow if q == 0 and i % 2 else s.plate, sk, 'Spine', .05)
            elif st == 'mane':
                for q in (-1, 0, 1):
                    a_ = p + nn * .7 * z + b * .55 * z + v(q * .45 * z, 0, 0); c = p + nn * (.75 if q else 1.15) * z + b * 1.7 * z + v(q * .75 * z, 0, 0)
                    m.horn(p + v(q * .2 * z, -.1, 0), a_, c, .17 * z, s.glow if q == 0 and i % 2 else s.plate, sk, 'Spine', 4, 5)
            else:   # rock
                m.rock(p + nn * .14, v(.34, .3, .42) * z, s.plate, sk, 'Spine', 12, .28)
                m.cone(p + nn * .1, p + nn * .95 * z + b * .5 * z, .19 * z, s.horn, sk, 'Spine', 4)

    def muscle(s, c, r, bone):
        m = s.m; c = v(c); q = 1 if c[0] >= 0 else -1
        m.rock(c, v(r), s.hide, bone, 'Body', 22, .1)
        for i in range(6):
            p = c + v(q * r[0] * .82, r[1] * (.55 - i * .2), -i * .06)
            m.plate(p, (q, .35 - i * .12, 0), (0, -.45, -1), .95, .62, .11, s.hide2 if i % 2 else s.plate, bone, 'Body', 'blade', .12)

    # ---------- body parts ----------
    def torso(s, path, radii, skins, n_u=13, n_a=12, sc=.6, hot=False, belly=True):
        surf = s.m.loft(path, radii, lambda u: seg_skin(skins, u), s.under, 'Body', sides=12, per=3)
        r = lambda u: radii[min(int(u * (len(radii) - 1) + .5), len(radii) - 1)][0]
        s.scales(surf, .02, .98, n_u, n_a, lambda u: sc * (.55 + .32 * r(u)))
        if belly: s.ventral(surf, .06, .98, n_u - 2, lambda u: r(u) * .72, hot)
        return surf

    def neck(s, pre, parent, start, pts, r0=1.05, r1=.54, sc=1.0):
        """pts = [base of neck1, neck2, neck3, back of skull]"""
        m = s.m; n0, n1, n2, hd = [v(p) for p in pts]; a, b, c = pre + 'neck1', pre + 'neck2', pre + 'neck3'
        m.bone(a, parent, n0, n1); m.bone(b, a, n1, n2); m.bone(c, b, n2, hd)
        path = [v(start), n0, (n0 + n1) / 2 + v(0, 0, .18), n1, (n1 + n2) / 2, n2, (n2 + hd) / 2 + v(0, .1, 0), hd + v(0, 0, .25)]
        rad = [(r0 * g_, r0 * g_ * 1.12) for g_ in (1.0, .86)] + [(lerp(r0 * .74, r1, i / 5),) * 2 for i in range(6)]
        surf = m.loft(path, rad, lambda u: seg_skin([parent, a, a, b, b, c, c], u), s.under, 'Body', sides=10, per=3)
        s.scales(surf, .04, .97, 15, 9, lambda u: lerp(r0 * .5, r1 * .66, u) * sc)
        s.ventral(surf, .05, .95, 13, lambda u: lerp(r0 * .68, r1 * .8, u))
        return surf

    def tail(s, pts, r0, r1=.09, n_u=22, hot=False, parent='body', sc=1.0):
        m = s.m; T = [v(p) for p in pts]; n = len(T) - 1
        for i in range(n): m.bone('tail%d' % (i + 1), parent if i == 0 else 'tail%d' % i, T[i], T[i + 1])
        path = [T[0] + nz(T[0] - T[1]) * .5] + T
        rad = [(r0, r0 * 1.04)] + [(r1 + (r0 - r1) * (1 - i / n) ** 1.15,) * 2 for i in range(n + 1)]
        skins = [parent] + ['tail%d' % (i + 1) for i in range(n)]
        surf = m.loft(path, rad, lambda u: seg_skin(skins, u), s.under, 'Body', sides=10, per=3)
        size = lambda u: max(.15, r0 * .55 * (1 - u * .82)) * sc
        s.scales(surf, .04, .97, n_u, 8, size, thick=.05)
        s.ventral(surf, .05, .92, int(n_u * .8), lambda u: max(.13, r0 * .66 * (1 - u * .85)), hot)
        return surf

    def head(s, pre, hd, k, style, fwd=(0, -.16, 1), snout=1.12, width=1.05):
        m = s.m; R = s.R; horn, plate, glow = s.horn, s.plate, s.glow
        M = dict(skin=s.hide, plate=plate, horn=horn, eye=s.eye, mouth=s.mouth, tooth=s.tooth)
        hb, jb = pre + 'head', pre + 'jaw'
        Th = m.beast_head(pre + 'neck3', v(hd), fwd, k, M, head=hb, jaw=jb, mesh='Head', horns='ram' if style == 'ram' else ('swept' if style in ('swept', 'many', 'crown') else 'none'), snout=snout, width=width)
        u_ = k / 2.15
        for q in (-1, 1):
            for i in range(4):   # jaw frill spikes
                a = Th(q * .45, -.1 - i * .07, .05 + i * .14); m.cone(a, a + v(q * .55, -.25 - i * .1, -.95 + i * .1) * u_, .13 * u_, horn if i % 2 else plate, hb, 'Head', 4)
            for i in range(3):
                m.plate(Th(q * .47, .2 - i * .14, .26), (q, .25, 0), (0, .1, -1), .85 * u_, .46 * u_, .09, s.hide2, hb, 'Head', 'blade', .12)
            o = v(Th(q * .28, .4, .1)); A = lambda *p: o + v(*p) * u_
            if style == 'antler':
                a = A(q * .55, 1.15, -.85); b = a + v(q * .4, 1.05, -.7) * u_
                m.horn(o, A(q * .15, .9, -.2), a, .2 * u_, horn, hb, 'Head', 5, 5, ridge=.1); m.horn(a, a + v(q * .1, .7, -.1) * u_, b, .12 * u_, horn, hb, 'Head', 5, 4)
                for base, tp, r in ((a, a + v(q * 1.0, .6, .1) * u_, .1), (A(q * .3, .8, -.45), A(q * 1.1, 1.0, -.15), .09), (b, b + v(q * .25, .75, .15) * u_, .08)):
                    m.crystal(base, tp - base, float(np.linalg.norm(tp - base)), r, glow, hb, 'Head', 4)
            elif style == 'zig':
                pts = [o, A(q * .5, .55, -.35), A(q * .28, .92, -1.15), A(q * .85, 1.45, -1.5), A(q * .62, 1.85, -2.45)]
                for i, (a, b) in enumerate(zip(pts, pts[1:])): m.loft([a, b], [(.22 - i * .045) * u_, (.18 - i * .045) * u_], hb, glow if i % 2 else horn, 'Head', sides=4)
                m.horn(A(q * .55, .7, -.75), A(q * 1.3, 1.0, -.7), A(q * 1.5, 1.9, -1.1), .11 * u_, horn, hb, 'Head', 4, 4)
            elif style == 'crown':
                for j, (dx, hh) in enumerate(((.05, 1.75), (.35, 1.3), (.66, .95))):
                    m.crystal(o + v(q * dx, -.06 * j, -j * .18) * u_, (q * (.18 + j * .22), 1, -.62 - j * .1), hh * u_, .15 * u_, horn if j else glow, hb, 'Head', 5)
            elif style == 'many':
                m.horn(o, A(q * .35, 1.15, -.55), A(q * .28, 2.2, -.35), .2 * u_, horn, hb, 'Head', 5, 6, ridge=.14)
                m.horn(A(q * .2, -.25, -.1), A(q * 1.2, .25, -.9), A(q * 1.55, .75, -2.0), .17 * u_, horn, hb, 'Head', 5, 5)
            elif style == 'void':
                m.horn(o, A(q * 1.25, .7, -.4), A(q * .6, 2.3, .65), .22 * u_, horn, hb, 'Head', 5, 7, ridge=.15)
                m.gem(A(q * .52, 2.62, .8), v(.14, .3, .14) * u_, glow, hb, 'Head')
            elif style == 'ram':
                m.horn(A(q * .1, .05, .35), A(q * .7, 1.0, .25), A(q * .8, 1.55, -.7), .24 * u_, horn, hb, 'Head', 6, 7, ridge=.14)
                m.horn(A(q * .55, -.1, -.1), A(q * 1.5, .0, -.3), A(q * 1.65, -.55, .7), .18 * u_, horn, hb, 'Head', 5, 6, ridge=.12)
        return Th

    def leg(s, nm, par, hip, knee, ank, toe, u):
        m = s.m; hide, horn, claw = s.hide, s.horn, s.claw; hip, knee, ank, toe = v(hip), v(knee), v(ank), v(toe)
        q = 1 if hip[0] >= 0 else -1; b1, b2, b3 = nm + '1', nm + '2', nm + '3'
        m.bone(b1, par, hip, knee); m.bone(b2, b1, knee, ank); m.bone(b3, b2, ank, toe)
        up = m.loft([hip, lerp(hip, knee, .45), knee], [(.74 * u, .9 * u), (.62 * u, .76 * u), (.36 * u, .4 * u)], b1, s.under, 'Legs', sides=9, per=3)
        s.scales(up, .05, .95, 6, 9, lambda t_: (.62 - .22 * t_) * u, arc=(0, TAU * .94), thick=.05)
        m.rock(knee, .4 * u, hide, (b2, b1, .5), 'Legs', 14, .12)
        low = m.loft([knee, lerp(knee, ank, .5), ank], [.36 * u, .29 * u, .24 * u], b2, hide, 'Legs', sides=8, per=3)
        s.scales(low, .1, .95, 5, 7, lambda t_: .36 * u, s.plate, s.hide2, arc=(0, TAU * .9), thick=.045)
        m.cone(knee + v(q * .1, .05, -.1), knee + v(q * .55, .5, -.95) * u, .19 * u, horn, b1, 'Legs', 4)
        m.loft([ank, lerp(ank, toe, .6), toe], [.24 * u, .3 * u, .34 * u], b3, hide, 'Legs', sides=7)
        m.rock(toe + v(0, 0, .12), v(.52, .28, .6) * u, hide, b3, 'Legs', 18, .1)
        for d in (v(q * .1, 0, 1), v(q * .72, 0, .72), v(-q * .6, 0, .78), v(q * .15, 0, -1)):
            d = nz(d); ln = (1.15 if d[2] > 0 else .7) * u
            a = toe + d * .2 * u; b = toe + d * ln * .72 + v(0, .06, 0); c = toe + d * ln + v(0, -.14, 0)
            m.loft([a, b, c], [.22 * u, .17 * u, .14 * u], b3, s.under, 'Legs', sides=6)
            m.horn(c, c + d * .34 * u + v(0, .16, 0), c + d * .5 * u + v(0, -.2, 0), .12 * u, claw, b3, 'Legs', 4, 4)

    # ---------- wings ----------
    def wing_arm(s, q, tag, S, E, W, par, sc):
        m = s.m; b1, b2, b3, b4 = tag + '1', tag + '2', tag + '3', tag + '4'
        m.bone(b1, par, S, E); m.bone(b2, b1, E, W); m.bone(b3, b2, W, W + v(q * 2, 0, -1)); m.bone(b4, b2, W, W + v(q * 1, -1, -2))
        for a, b, r0, r1, bn in ((S, E, .5, .34, b1), (E, W, .34, .22, b2)):
            m.loft([a, lerp(a, b, .4) + v(0, .2, .1), b], [r0 * sc, r0 * .85 * sc, r1 * sc], bn, s.hide, 'Wing', sides=7)
            m.plate(lerp(a, b, .45) + v(0, .4 * sc, .1), (0, 1, .3), (b - a), np.linalg.norm(b - a) * .66, .66 * sc, .14, s.plate, bn, 'Wing', 'shield')
        m.rock(E, .38 * sc, s.hide2, (b2, b1, .5), 'Wing', 12, .15); m.rock(W, .3 * sc, s.hide2, (b3, b2, .5), 'Wing', 12, .15)
        m.horn(W, W + v(q * .3, .9, .9) * sc, W + v(q * .9, .7, 1.5) * sc, .19 * sc, s.claw, b3, 'Wing', 5, 5)
        m.horn(E, E + v(0, .9, .1) * sc, E + v(q * .1, 1.2, -.5) * sc, .15 * sc, s.horn, b2, 'Wing', 4, 4)
        return b1, b2, b3, b4

    def bat_wing(s, q, tag, S, par, sc, E=None, W=None, tips=None, A=None, tatter=False, veins=None):
        m = s.m; S = v(S); E = S + v(q * 3.3, 2.6, -.9) * sc if E is None else v(E); W = S + v(q * 6.9, 3.2, -.6) * sc if W is None else v(W)
        b1, b2, b3, b4 = s.wing_arm(q, tag, S, E, W, par, sc)
        tips = [W + v(q * 6.0, .8, -2.1) * sc, W + v(q * 4.6, -2.3, -4.6) * sc, W + v(q * 1.7, -3.7, -5.5) * sc, W + v(-q * 1.6, -4.5, -5.0) * sc] if tips is None else [v(t) for t in tips]
        fb = [b3] + [b4] * (len(tips) - 1); fingers = []
        for i, t in enumerate(tips):
            mid = lerp(W, t, .5) + v(0, .75 - i * .08, .3) * sc
            path = [W, mid, t]; fingers.append(path)
            m.loft(path, [.21 * sc, .13 * sc, .04], fb[i], s.hide2, 'Wing', sides=5, per=3)
            m.horn(t, t + nz(t - mid) * .5, t + nz(t - mid) * .8 + v(0, -.35, 0), .09 * sc, s.claw, fb[i], 'Wing', 4, 3)
        A = v(q * .9, S[1] - 1.15, S[2] - 3.3) if A is None else v(A)
        spars = [(p[0], p[1], p[2], fb[i]) for i, p in enumerate(fingers)]
        spars.append((E, lerp(E, A, .5) + v(q * .3, -.1, 0), A, b2))
        def curve(sp, t):
            a, b, c = sp[0], sp[1], sp[2]
            return a * (1 - t) ** 2 + (2 * b - (a + c) / 2) * 2 * t * (1 - t) + c * t * t
        N = 7
        for s0, s1 in zip(spars, spars[1:]):
            rows = []
            for j, f in enumerate((0, .25, .5, .75, 1)):
                pull = math.sin(math.pi * f) * (.34 if tatter else .2); row = []
                for n in range(N):
                    t = n / (N - 1); p = lerp(curve(s0, t), curve(s1, t), f); hub = lerp(s0[0], s1[0], f)
                    p = lerp(p, hub, pull * t ** 2) + v(0, -.32 * math.sin(math.pi * f) * t, 0)
                    if tatter and n == N - 1 and j % 2: p = lerp(p, hub, .22)
                    row.append(p)
                rows.append(row)
            m.sheet(rows, s.mem, [s0[3], s0[3], s0[3], s1[3], s1[3]], 'Membrane')
            if tatter:
                for f in (.3, .7):
                    p = lerp(curve(s0, .88), curve(s1, .88), f); m.cone(p, p + nz(p - W) * 1.1 * sc, .12 * sc, s.under, s0[3], 'Wing', 4)
            a = curve(s0, .45); b = lerp(curve(s0, .72), curve(s1, .72), .5)
            m.loft([s0[0], a, b], [.07 * sc, .05 * sc, .015], s0[3], veins or s.hide2, 'Wing', sides=4)
        m.sheet([[S, lerp(S, E, .5), E], [lerp(S, A, .5), lerp(lerp(S, A, .5), lerp(E, A, .4), .5), lerp(E, A, .4)], [A, A, lerp(E, A, .8)]], s.mem, [b1, b1, b2], 'Membrane')

    def feather_wing(s, q, tag, S, par, sc, E, W, hand=(1.2, .15, -.1), droop=.55):
        m = s.m; S, E, W = v(S), v(E), v(W); b1, b2, b3, b4 = s.wing_arm(q, tag, S, E, W, par, sc)
        def quills(a, b, n, L, d0, d1, bn, col, width, lift=0.0, thick=.07):
            for i in range(n):
                t = (i + .5) / n; p = lerp(a, b, t) + v(0, lift, .02 * i); d = nz(lerp(nz(d0), nz(d1), t))
                m.feather(p, d, v(0, 1, .55), L(t) * sc, width * sc, col, bn, 'Wing', thick)
        back = v(q * .05, -droop, -1); side = v(q * 1, .12, -.25); End = W + v(q * hand[0], hand[1], hand[2]) * sc; dia = v(q * .35, -.45, -1)
        quills(S, E, 8, lambda t: 3.7 + t, back, back, b1, s.mem, .95)
        quills(E, W, 9, lambda t: 4.7 + t * .8, back, dia, b2, s.mem, .95)
        quills(W, End, 9, lambda t: 5.3 - t * .4, dia, side, b3, s.mem, .85)
        quills(S, E, 7, lambda t: 2.2, back, back, b1, s.plate, .8, .22, .09)
        quills(E, W, 8, lambda t: 2.5, back, dia, b2, s.plate, .8, .22, .09)
        quills(W, End, 7, lambda t: 2.6 - t * .6, dia, side, b3, s.glow, .42, .42, .09)

    def shard_wing(s, q, tag, S, par, sc):
        """wings grown out of ice: long crystal blades instead of skin"""
        m = s.m; S = v(S); E = S + v(q * 3.0, 2.8, -.8) * sc; W = S + v(q * 6.2, 3.7, -.5) * sc
        b1, b2, b3, b4 = s.wing_arm(q, tag, S, E, W, par, sc)
        def blades(a, b, n, L, d0, d1, bn):
            for i in range(n):
                t = (i + .5) / n; p = lerp(a, b, t); d = nz(lerp(nz(d0), nz(d1), t))
                m.crystal(p, d, L(t) * sc * (1.0 if i % 2 else .78), .34 * sc, s.glow if i % 4 == 1 else (s.mem if i % 2 else s.plate), bn, 'Wing', 4)
        blades(S, E, 6, lambda t: 2.6 + t, v(0, -.6, -1), v(q * .1, -.6, -1), b1)
        blades(E, W, 7, lambda t: 3.8 + t * 1.2, v(q * .1, -.55, -1), v(q * .5, -.45, -1), b2)
        blades(W, W + v(q * 1.6, .3, -.2) * sc, 7, lambda t: 5.4 - t * .6, v(q * .55, -.45, -1), v(q * 1, .2, -.2), b3)
        for d, l in ((v(q, .9, -.3), 3.4), (v(q * .5, 1, -.6), 2.6)): m.crystal(W, d, l * sc, .3 * sc, s.glow, b3, 'Wing', 5)

    # ---------- tail tips ----------
    def tip(s, e, t6, st):
        m = s.m; R = s.R; mem, plate, glow, horn = s.mem, s.plate, s.glow, s.horn
        if st == 'arrow':
            m.hull([e + v(0, 0, .2), e + v(1.05, 0, -.7), e + v(0, 0, -2.6), e + v(-1.05, 0, -.7), e + v(0, .28, -.8), e + v(0, -.28, -.8)], plate, t6, 'Tip')
            for q in (-1, 1): m.cone(e + v(q * .6, 0, -.7), e + v(q * 1.5, .1, .35), .2, horn, t6, 'Tip', 4)
        elif st == 'club':
            m.rock(e + v(0, .1, -.6), 1.05, plate, t6, 'Tip', 22, .2)
            for i in range(10):
                d = nz(v(R.uniform(-1, 1), R.uniform(-.6, 1), R.uniform(-1, .5))); m.cone(e + v(0, .1, -.6) + d * .75, e + v(0, .1, -.6) + d * 2.0, .26, horn, t6, 'Tip', 5)
        elif st == 'fluke':
            for q in (-1, 1):
                a = e + v(q * 2.6, .15, -1.5); b = e + v(q * .5, 0, -1.2)
                m.sheet([[e + v(0, 0, .5), e + v(q * 1.3, .1, -.4), a], [e, e + v(q * .9, .05, -1.0), lerp(a, b, .5) + v(0, 0, .2)], [e + v(0, 0, -.4), b, b]], mem, [t6] * 3, 'Membrane')
                m.loft([e, e + v(q * 1.5, .15, -.5), a], [.18, .11, .02], t6, plate, 'Tip', sides=5, per=3)
        elif st == 'crystal':
            for j, (dx, dy, dz) in enumerate(((0, .1, -1), (.55, .45, -.65), (-.55, .45, -.65), (0, .85, -.45), (.4, -.2, -.6), (-.4, -.2, -.6))):
                m.crystal(e, (dx, dy, dz), 2.6 if j == 0 else 1.6, .34 if j == 0 else .22, glow if j % 2 == 0 else plate, t6, 'Tip', 6)
        elif st == 'fork':
            for q in (-1, 1):
                pts = [e, e + v(q * .8, .2, -.8), e + v(q * .4, .35, -1.5), e + v(q * 1.35, .55, -2.6)]
                for i, (a, b) in enumerate(zip(pts, pts[1:])): m.loft([a, b], [.26 - i * .07, .2 - i * .07], t6, glow, 'Tip', sides=4)
        elif st == 'plume':
            for i in range(11):
                a = (i - 5) * .2; m.feather(e, (math.sin(a), .25 + .12 * math.cos(a * 2), -math.cos(a)), Y, 3.5 - abs(i - 5) * .28, .6, glow if i % 3 == 1 else (plate if i % 3 else mem), t6, 'Tip', .05)
        else:   # scythe
            m.hull([e + v(0, -.2, .3), e + v(0, .35, -.9), e + v(0, 1.8, -2.1), e + v(0, 3.0, -1.3), e + v(0, 1.55, -1.3), e + v(.12, .1, -.6), e + v(-.12, .1, -.6)], plate, t6, 'Tip')
            m.loft([e + v(0, .3, -.95), e + v(0, 1.75, -2.2), e + v(0, 3.05, -1.3)], [.07, .08, .02], t6, glow, 'Tip', sides=4)



# ---------------------------------------------------------------- body plans
def earth(s):
    m, R = s.m, s.R
    m.bone('root', None, (0, 0, 0)); m.bone('body', 'root', (0, 3.7, -1.0)); m.bone('chest', 'body', (0, 4.6, 1.0))
    t = s.torso([(0, 3.1, -3.0), (0, 3.3, -2.0), (0, 3.6, -.7), (0, 4.5, .7), (0, 5.0, 1.8), (0, 4.7, 2.9)],
                [(.9, .9), (1.5, 1.4), (1.7, 1.6), (2.45, 2.3), (2.25, 2.1), (1.25, 1.35)], ['body', 'body', 'body', 'chest', 'chest'], sc=.5)
    nk = s.neck('', 'chest', (0, 4.6, 2.3), [(0, 4.7, 3.0), (0, 4.95, 3.8), (0, 5.15, 4.5), (0, 5.15, 5.1)], 1.4, .9)
    tl = s.tail([(0, 3.2, -2.6), (0, 2.8, -4.4), (0, 2.3, -6.0), (0, 1.9, -7.4), (0, 1.7, -8.7), (0, 1.7, -9.8), (0, 1.9, -10.7)], 1.35, .3, 20)
    s.spine(nk, .1, .9, 6, lambda u: 1.3 - .3 * u); s.spine(t, .05, .9, 8, lambda u: 1.5 + .7 * math.sin(math.pi * u)); s.spine(tl, .08, .86, 10, lambda u: max(.35, 1.25 - u))
    Th = s.head('', (0, 5.15, 5.1), 2.6, 'ram', snout=1.0, width=1.25)
    for q in (-1, 1):
        m.horn(Th(q * .28, -.3, .9), Th(q * .7, -.55, 1.45), Th(q * .55, .25, 1.75), .24, s.horn, 'jaw', 'Head', 5, 6)   # tusks
        s.muscle((q * 2.0, 4.9, 1.4), (1.05, 1.45, 1.6), 'chest'); s.muscle((q * 1.4, 3.4, -1.9), (.7, 1.0, 1.25), 'body')
        s.leg('f' + ('l' if q > 0 else 'r'), 'chest', (q * 2.3, 4.6, 1.5), (q * 3.5, 2.75, 1.1), (q * 3.3, 1.25, 2.3), (q * 3.4, .4, 2.9), 1.65)
        s.leg('b' + ('l' if q > 0 else 'r'), 'body', (q * 1.5, 3.2, -2.0), (q * 2.3, 2.1, -1.2), (q * 2.2, 1.0, -2.4), (q * 2.25, .34, -1.8), 1.05)
        for i in range(5):   # shoulder boulders with crystals
            p = v(q * R.uniform(1.7, 2.7), R.uniform(5.9, 6.7), R.uniform(.2, 2.2)); m.rock(p, R.uniform(.6, .95), s.plate if i % 2 else s.under, 'chest', 'Armor', 11, .3)
            if i % 2 == 0: m.crystal(p, (q * R.uniform(.3, .9), 1, R.uniform(-.5, .2)), R.uniform(1.6, 2.8), .34, s.glow, 'chest', 'Armor', 6)
    for i in range(16):   # back slabs
        c = v(0, 6.6, .8) if i < 9 else v(0, 5.0, -1.4)
        p = c + v(R.uniform(-1.3, 1.3), R.uniform(-.4, .2), R.uniform(-1.1, 1.1)); m.rock(p, R.uniform(.5, .9), s.plate if i % 3 else s.under, 'chest' if i < 9 else 'body', 'Armor', 11, .3)
    s.tip(v(0, 1.9, -10.7), 'tail6', 'club')

def water(s):
    m, R = s.m, s.R
    m.bone('root', None, (0, 0, 0)); m.bone('body', 'root', (0, 1.5, -1.2)); m.bone('chest', 'body', (0, 3.4, 1.0))
    t = s.torso([(0, 1.2, -2.4), (0, 1.35, -1.0), (0, 2.1, .4), (0, 3.5, 1.35), (0, 5.0, 1.55)],
                [(1.15, 1.15), (1.3, 1.3), (1.25, 1.25), (1.15, 1.15), (.95, 1.0)], ['body', 'body', 'chest', 'chest'], n_u=15, sc=.55)
    nk = s.neck('', 'chest', (0, 4.2, 1.5), [(0, 5.0, 1.55), (0, 6.8, 1.2), (0, 8.4, 1.75), (0, 9.3, 2.9)], 1.0, .56)
    tl = s.tail([(0, 1.2, -2.2), (2.0, 1.05, -3.5), (4.1, .95, -2.1), (4.6, .85, .7), (3.0, .75, 3.1), (0, .7, 4.1), (-3.1, .65, 3.2), (-4.8, .6, .4), (-4.0, .6, -2.7), (-2.0, .8, -4.8), (-.2, 1.9, -6.3)], 1.2, .16, 46)
    sail = []
    for surf, a, b, n in ((t, .1, .98, 8), (nk, .04, .92, 10)):
        for i in range(n):
            u = a + (b - a) * i / n; p, nn, tg, sk = surf(u, math.pi / 2); p2, n2, tg2, sk2 = surf(a + (b - a) * (i + 1) / n, math.pi / 2)
            h = 1.5 if i % 2 == 0 else .9; back = -nz(tg) * .7
            m.sheet([[p - nn * .1, p + nn * h + back], [p2 - n2 * .1, p2 + n2 * .7 - nz(tg2) * .5]], s.mem, [sk if isinstance(sk, str) else sk[0], sk2 if isinstance(sk2, str) else sk2[0]], 'Membrane')
            m.horn(p, p + nn * h * .6, p + nn * (h + .25) + back * 1.2, .13, s.horn, sk, 'Spine', 4, 4)
    s.spine(tl, .05, .85, 22, lambda u: max(.35, 1.1 - u * .8))
    Th = s.head('', (0, 9.3, 2.9), 2.3, 'swept')
    for q in (-1, 1):
        base = v(Th(q * .44, .14, .05)); tips = [base + v(q * x, y, z) for x, y, z in ((1.6, 1.5, -1.3), (2.1, .5, -1.7), (1.95, -.45, -1.6), (1.3, -1.2, -1.15))]
        for tp in tips: m.loft([base, tp], [.11, .02], 'head', s.horn, 'Head', sides=4)
        for a, b in zip(tips, tips[1:]): m.sheet([[base, base], [a, lerp(a, b, .5) * .9 + base * .1], [base, b]], s.mem, ['head'] * 3, 'Head')
        w0 = v(Th(q * .22, .0, 1.3)); m.horn(w0, w0 + v(q * 2.6, .3, .1), w0 + v(q * 3.0, -2.4, -2.6), .09, s.glow, 'head', 'Head', 4, 10)
        # two great flipper fins on the chest
        nm = 'f' + ('l' if q > 0 else 'r'); hip, knee, ank, toe = v(q * .9, 4.0, 1.5), v(q * 2.6, 3.4, 2.0), v(q * 3.9, 2.5, 1.9), v(q * 4.9, 1.5, 1.4)
        m.bone(nm + '1', 'chest', hip, knee); m.bone(nm + '2', nm + '1', knee, ank); m.bone(nm + '3', nm + '2', ank, toe)
        for a, b, r0, r1, bn in ((hip, knee, .55, .38, nm + '1'), (knee, ank, .38, .26, nm + '2'), (ank, toe, .26, .05, nm + '3')):
            m.loft([a, b], [r0, r1], bn, s.hide, 'Legs', sides=8)
        for k, (a, bn) in enumerate(((knee, nm + '1'), (ank, nm + '2'), (toe, nm + '3'))):
            end = a + v(q * (.3 + k * .5), -1.0 - k * .1, -2.8 + k * .2)
            m.loft([a, end], [.14, .03], bn, s.plate, 'Legs', sides=4)
        fan = [(hip, nm + '1', hip + v(q * .2, -.6, -1.6)), (knee, nm + '1', knee + v(q * .3, -1.0, -2.8)), (ank, nm + '2', ank + v(q * .8, -1.1, -2.6)), (toe, nm + '3', toe + v(q * 1.3, -1.2, -2.4))]
        for (a, ba, ea), (b, bb, eb) in zip(fan, fan[1:]):
            m.sheet([[a, lerp(a, ea, .5), ea], [b, lerp(b, eb, .5), eb]], s.mem, [ba, bb], 'Membrane')
        for i in range(3): m.plate(lerp(hip, knee, .25 + i * .3) + v(0, .45, 0), (0, 1, .2), (q, -.3, 0), .95, .6, .12, s.hide2, nm + '1', 'Legs', 'blade', .1)
    s.tip(v(-.2, 1.9, -6.3), 'tail10', 'fluke')

def fire(s):
    m, R = s.m, s.R
    m.bone('root', None, (0, 0, 0)); m.bone('body', 'root', (0, 3.9, -1.0)); m.bone('chest', 'body', (0, 5.7, .5))
    t = s.torso([(0, 3.0, -2.4), (0, 3.5, -1.5), (0, 4.35, -.6), (0, 5.7, .3), (0, 6.8, .95), (0, 7.15, 1.5)],
                [(.85, .85), (1.4, 1.4), (1.25, 1.3), (1.85, 1.9), (1.4, 1.55), (.85, .95)], ['body', 'body', 'body', 'chest', 'chest'], sc=.56, hot=True)
    nk = s.neck('', 'chest', (0, 6.5, .9), [(0, 7.0, 1.4), (0, 8.55, 1.75), (0, 9.6, 2.5), (0, 10.0, 3.5)], 1.05, .56)
    tl = s.tail([(0, 3.1, -2.1), (0, 2.1, -3.7), (.3, 1.2, -5.4), (1.0, .8, -7.0), (2.1, .7, -8.3), (3.5, .9, -9.0), (4.9, 1.5, -9.1)], 1.05, .14, 24, hot=True)
    s.spine(nk, .06, .9, 9, lambda u: 1.0 - .35 * u); s.spine(t, .05, .9, 8, lambda u: 1.15 + .3 * math.sin(math.pi * u)); s.spine(tl, .08, .86, 12, lambda u: max(.3, 1.05 - u * .75))
    Th = s.head('', (0, 10.0, 3.5), 2.45, 'swept', fwd=(0, -.22, 1))
    for q in (-1, 1):
        o = v(Th(q * .3, .42, -.05)); m.horn(o, o + v(q * .7, 1.5, -.5), o + v(q * .45, 2.6, -1.9), .25, s.horn, 'head', 'Head', 6, 7, ridge=.13)
        s.muscle((q * 1.5, 6.0, .5), (.75, 1.05, 1.15), 'chest'); s.muscle((q * 1.15, 3.6, -1.25), (.8, 1.15, 1.35), 'body')
        s.leg('f' + ('l' if q > 0 else 'r'), 'chest', (q * 1.75, 5.8, .9), (q * 2.9, 4.6, 1.0), (q * 2.6, 4.15, 2.5), (q * 2.65, 3.75, 3.25), .82)
        s.leg('b' + ('l' if q > 0 else 'r'), 'body', (q * 1.35, 3.7, -1.2), (q * 2.3, 2.7, .25), (q * 2.3, 1.05, -1.15), (q * 2.35, .34, -.3), 1.4)
        S = v(q * 1.15, 7.0, .1)
        s.bat_wing(q, 'wl' if q > 0 else 'wr', S, 'chest', 1.3, E=S + v(q * 3.6, 4.0, -.8), W=S + v(q * 8.2, 5.4, -.4),
                   tips=[S + v(q * 16.0, 7.2, -2.4), S + v(q * 15.0, 1.6, -4.2), S + v(q * 11.2, -1.6, -5.0), S + v(q * 6.6, -3.2, -4.8)], A=(q * 1.0, 4.4, -2.4), veins=s.glow)
        for i in range(8):
            u = .1 + i * .11; p, n, tg, sk = t(u, -.05 if q > 0 else math.pi + .05)
            m.hull([p + n * .14 + v(0, .42, -.1), p + n * .17 + v(0, .05, .12), p + n * .14 + v(0, -.45, .3), p + n * .12 + v(0, -.05, -.12), p], s.glow, sk, 'Armor')
    s.tip(v(4.9, 1.5, -9.1), 'tail6', 'arrow')

def ice(s):
    m, R = s.m, s.R
    m.bone('root', None, (0, 0, 0)); m.bone('body', 'root', (0, 3.9, -.6)); m.bone('chest', 'body', (0, 4.2, 1.3))
    t = s.torso([(0, 3.6, -3.0), (0, 3.75, -1.9), (0, 3.8, -.5), (0, 4.2, .9), (0, 4.6, 2.2), (0, 4.95, 2.9)],
                [(.9, .9), (1.55, 1.5), (1.45, 1.45), (1.95, 2.0), (1.45, 1.6), (.9, 1.0)], ['body', 'body', 'body', 'chest', 'chest'], sc=.56)
    nk = s.neck('', 'chest', (0, 4.6, 2.4), [(0, 4.95, 2.8), (0, 6.1, 3.6), (0, 6.9, 4.5), (0, 7.1, 5.3)], 1.15, .6)
    tl = s.tail([(0, 3.7, -2.5), (0, 3.0, -4.4), (0, 2.2, -6.2), (0, 1.7, -8.0), (0, 1.5, -9.6), (0, 1.6, -11.0), (0, 1.9, -12.2)], 1.1, .14, 24)
    s.spine(nk, .06, .9, 8, lambda u: 1.0 - .3 * u); s.spine(tl, .08, .86, 12, lambda u: max(.35, 1.1 - u * .8))
    Th = s.head('', (0, 7.1, 5.3), 2.3, 'antler')
    for i in range(9):   # icicle beard
        x = (i - 4) * .07; c = Th(x, -.42, 1.05 - abs(i - 4) * .12); m.crystal(c, (x, -1, -.25), 1.4 - abs(i - 4) * .2, .12, s.plate if i % 2 else s.glow, 'jaw', 'Head', 4)
    for i, (z, h, bn) in enumerate(((1.9, 3.2, 'chest'), (.9, 4.6, 'chest'), (-.1, 3.6, 'chest'), (-1.1, 3.0, 'body'), (-2.0, 2.0, 'body'))):   # glacier on the back
        base = v(0, 5.3 if z > -.5 else 4.7, z)
        m.crystal(base, (0, 1, -.45), h, .62, s.plate if i % 2 else s.mem, bn, 'Armor', 6)
        for q in (-1, 1):
            m.crystal(base + v(q * .65, -.2, -.25), (q * .55, 1, -.55), h * .66, .4, s.glow if i == 1 else s.plate, bn, 'Armor', 5)
            m.crystal(base + v(q * 1.15, -.7, .1), (q * 1.0, .7, -.55), h * .4, .26, s.mem, bn, 'Armor', 5)
    for q in (-1, 1):
        s.muscle((q * 1.55, 4.6, 1.3), (.85, 1.15, 1.25), 'chest'); s.muscle((q * 1.3, 4.0, -1.75), (.72, 1.05, 1.3), 'body')
        for hind, nm in ((False, 'f'), (True, 'b')):
            nm += 'l' if q > 0 else 'r'
            if hind: pts = ((q * 1.35, 3.7, -1.8), (q * 2.2, 2.45, -.75), (q * 2.2, 1.15, -2.3), (q * 2.25, .34, -1.6))
            else: pts = ((q * 1.55, 3.9, 1.55), (q * 2.4, 2.3, 1.15), (q * 2.35, 1.05, 1.9), (q * 2.4, .36, 2.35))
            s.leg(nm, 'body' if hind else 'chest', *pts, 1.25)
            for i in range(4):
                a = TAU * i / 4 + .5; p = v(pts[2]) + v(math.cos(a) * .3, .1, math.sin(a) * .3); m.crystal(p, (math.cos(a) * .6, .8, math.sin(a) * .6 - .3), 1.1, .2, s.plate if i % 2 else s.glow, nm + '2', 'Armor', 4)
        s.shard_wing(q, 'wl' if q > 0 else 'wr', (q * 1.2, 5.6, 1.1), 'chest', 1.15)
    s.tip(v(0, 1.9, -12.2), 'tail6', 'crystal')

def thunder(s):
    m, R = s.m, s.R
    m.bone('root', None, (0, 0, 0)); m.bone('body', 'root', (0, 4.8, -1.0)); m.bone('chest', 'body', (0, 5.3, 1.2))
    t = s.torso([(0, 4.9, -2.8), (0, 4.6, -1.3), (0, 4.8, .3), (0, 5.5, 1.6), (0, 6.0, 2.5)],
                [(1.0, 1.0), (1.15, 1.15), (1.15, 1.15), (1.15, 1.15), (.9, .95)], ['body', 'body', 'chest', 'chest'], n_u=15, sc=.55)
    nk = s.neck('', 'chest', (0, 5.6, 2.0), [(0, 6.0, 2.6), (0, 7.3, 3.2), (0, 8.1, 4.2), (0, 8.3, 5.3)], .9, .58)
    T = [(0, 4.9, -2.6)]
    for i in range(1, 11):
        f = i / 10; T.append((2.6 * math.sin(f * math.pi * 2.3), 4.9 + 1.7 * math.sin(f * math.pi * 2.0) - f * .5, -2.6 - 13.5 * f + 1.2 * math.sin(f * math.pi)))
    tl = s.tail(T, 1.05, .14, 40)
    s.spine(nk, .04, .95, 9, lambda u: 1.1); s.spine(t, .05, .95, 9, lambda u: 1.05); s.spine(tl, .04, .9, 26, lambda u: max(.35, 1.0 - u * .7))
    Th = s.head('', (0, 8.3, 5.3), 2.35, 'zig', fwd=(0, -.12, 1), snout=1.2)
    for q in (-1, 1):
        w0 = v(Th(q * .22, .02, 1.35)); m.horn(w0, w0 + v(q * 3.2, .6, .4), w0 + v(q * 3.6, -1.0, -4.2), .11, s.glow, 'head', 'Head', 4, 12)
        for i in range(7):   # mane round the jaw
            o = v(Th(q * .42, .34 - i * .13, -.05)); m.horn(o, o + v(q * .9, .5 - i * .16, -1.0), o + v(q * .7, .7 - i * .3, -2.6 + i * .1), .2, s.glow if i % 3 == 1 else s.plate, 'head', 'Head', 4, 5)
        for i in range(4):
            o = v(Th(q * .12, -.42, .75 - i * .17)); m.horn(o, o + v(q * .1, -.8, -.2), o + v(q * .2, -1.1, -1.1), .11, s.plate, 'jaw', 'Head', 4, 4)
        s.leg('f' + ('l' if q > 0 else 'r'), 'chest', (q * .9, 5.0, 1.5), (q * 2.2, 3.9, 1.0), (q * 2.3, 3.2, 2.3), (q * 2.4, 2.9, 3.0), .72)
        s.leg('b' + ('l' if q > 0 else 'r'), 'body', (q * .9, 4.6, -2.0), (q * 2.1, 3.5, -1.6), (q * 2.2, 2.6, -2.8), (q * 2.3, 2.2, -2.2), .72)
        for base, bn in ((v(q * 1.1, 5.6, 1.6), 'chest'), (v(q * 1.1, 4.9, -1.9), 'body')):   # lightning streamers
            pts = [base, base + v(q * 1.0, .9, -.5), base + v(q * .7, .9, -1.6), base + v(q * 1.8, 2.0, -2.2), base + v(q * 1.5, 2.1, -3.5)]
            for i, (a, b) in enumerate(zip(pts, pts[1:])): m.loft([a, b], [.22 - i * .045, .18 - i * .045], bn, s.glow, 'Armor', sides=4)
    m.gem(Th(0, -.85, 1.55), (.5, .5, .5), s.glow, 'head', 'Head'); m.ring(Th(0, -.85, 1.55), (0, 1, .3), .85, .07, s.plate, 'head', 'Head', 20, 5)
    s.tip(v(T[-1]), 'tail10', 'fork')

def light(s):
    m, R = s.m, s.R
    m.bone('root', None, (0, 0, 0)); m.bone('body', 'root', (0, 4.7, -.8)); m.bone('chest', 'body', (0, 5.3, 1.0))
    t = s.torso([(0, 4.5, -2.8), (0, 4.7, -1.7), (0, 4.7, -.5), (0, 5.2, .8), (0, 5.7, 1.9), (0, 6.0, 2.4)],
                [(.65, .7), (1.05, 1.1), (.95, 1.0), (1.35, 1.5), (1.05, 1.2), (.65, .75)], ['body', 'body', 'body', 'chest', 'chest'], sc=.56)
    nk = s.neck('', 'chest', (0, 5.6, 1.9), [(0, 6.0, 2.3), (0, 7.8, 2.8), (0, 9.4, 2.95), (0, 10.3, 3.7)], .8, .42)
    tl = s.tail([(0, 4.6, -2.4), (0, 3.8, -4.2), (0, 2.9, -5.9), (0, 2.5, -7.6), (0, 2.6, -9.2), (0, 3.1, -10.6), (0, 3.9, -11.8)], .75, .1, 26)
    s.spine(nk, .06, .9, 11, lambda u: .85 - .3 * u); s.spine(t, .05, .9, 8, lambda u: .9); s.spine(tl, .08, .86, 14, lambda u: max(.3, .9 - u * .6))
    Th = s.head('', (0, 10.3, 3.7), 1.95, 'crown', fwd=(0, -.2, 1), width=.95)
    m.gem(Th(0, .5, .42), (.14, .34, .14), s.glow, 'head', 'Head')
    for ring_r, n, sz in ((2.1, 24, .34), (1.55, 16, .22)):   # double halo
        for i in range(n):
            a = TAU * i / n; c = v(0, 11.6 + math.sin(a) * ring_r, 2.6); c[0] = math.cos(a) * ring_r
            m.gem(c, (.09, sz, .06), s.glow, 'head', 'Head', v(math.cos(a), math.sin(a), 0))
    for q in (-1, 1):
        s.muscle((q * 1.05, 5.5, .9), (.5, .8, .95), 'chest'); s.muscle((q * .85, 4.8, -1.6), (.45, .75, 1.0), 'body')
        s.leg('f' + ('l' if q > 0 else 'r'), 'chest', (q * 1.1, 4.9, 1.2), (q * 1.6, 2.9, .9), (q * 1.55, 1.2, 1.55), (q * 1.6, .34, 2.05), .78)
        s.leg('b' + ('l' if q > 0 else 'r'), 'body', (q * 1.0, 4.4, -1.7), (q * 1.55, 2.9, -.7), (q * 1.55, 1.35, -2.25), (q * 1.6, .34, -1.6), .82)
        side = 'l' if q > 0 else 'r'
        s.feather_wing(q, 'w' + side, (q * .9, 6.5, 1.0), 'chest', 1.25, (q * 4.2, 9.8, .2), (q * 7.6, 12.2, .0), hand=(1.6, .7, -.2))
        s.feather_wing(q, 'v' + side, (q * .85, 5.9, -.2), 'chest', .95, (q * 4.6, 6.8, -1.0), (q * 8.2, 6.6, -1.4), hand=(1.6, -.1, -.3))
        s.feather_wing(q, 'x' + side, (q * .75, 5.0, -1.3), 'body', .72, (q * 3.4, 3.8, -2.4), (q * 5.6, 2.4, -3.0), hand=(1.3, -.7, -.6), droop=.8)
        m.ring((q * 1.45, 5.5, .9), (q, .2, 0), .55, .08, s.plate, 'chest', 'Armor', 20, 5); m.gem((q * 1.58, 5.5, .9), (.16, .32, .32), s.glow, 'chest', 'Armor')
    s.tip(v(0, 3.9, -11.8), 'tail6', 'plume')

def dark(s):
    m, R = s.m, s.R
    m.bone('root', None, (0, 0, 0)); m.bone('body', 'root', (0, 4.9, -1.2)); m.bone('chest', 'body', (0, 5.6, .7))
    t = s.torso([(0, 4.5, -2.8), (0, 4.75, -1.8), (0, 5.05, -.6), (0, 5.6, .7), (0, 6.1, 1.8), (0, 6.2, 2.5)],
                [(.8, .8), (1.25, 1.3), (1.15, 1.2), (1.7, 1.75), (1.3, 1.4), (.8, .9)], ['body', 'body', 'body', 'chest', 'chest'], sc=.56)
    nk = s.neck('', 'chest', (0, 5.9, 1.9), [(0, 6.2, 2.5), (0, 7.3, 3.5), (0, 7.5, 4.8), (0, 6.9, 5.8)], 1.0, .56)
    tl = s.tail([(0, 4.5, -2.4), (0, 3.9, -4.3), (0, 3.5, -6.2), (0, 3.4, -8.0), (0, 3.7, -9.6), (0, 4.4, -10.9), (0, 5.5, -11.8)], 1.0, .14, 26)
    s.spine(nk, .06, .9, 9, lambda u: 1.0 - .3 * u); s.spine(t, .05, .9, 9, lambda u: 1.25 + .35 * math.sin(math.pi * u)); s.spine(tl, .08, .86, 14, lambda u: max(.3, 1.0 - u * .7))
    Th = s.head('', (0, 6.9, 5.8), 2.4, 'many', fwd=(0, -.1, 1))
    for q in (-1, 1):
        s.muscle((q * 1.4, 5.9, 1.0), (.85, 1.15, 1.2), 'chest'); s.muscle((q * 1.05, 4.6, -1.3), (.75, 1.2, 1.35), 'body')
        s.leg('b' + ('l' if q > 0 else 'r'), 'body', (q * 1.25, 4.6, -1.2), (q * 2.25, 2.9, .2), (q * 2.2, 1.35, -1.45), (q * 2.3, .34, -.5), 1.35)
        S = v(q * 1.3, 6.3, 1.3)
        s.bat_wing(q, 'wl' if q > 0 else 'wr', S, 'chest', 1.3, E=(q * 5.0, 6.0, .4), W=(q * 4.7, .75, 3.0),
                   tips=[(q * 11.5, 10.5, .4), (q * 11.0, 7.0, -3.4), (q * 8.4, 4.4, -5.4)], A=(q * 1.0, 4.4, -2.2), tatter=True, veins=s.glow)
        for d, l in (((q * .5, -.1, 1), 1.0), ((q * .9, -.1, .5), .8), ((q * .1, -.1, 1), .85)):   # knuckle claws on the ground
            d = nz(v(d)); w = v(q * 4.7, .75, 3.0); m.horn(w, w + d * l + v(0, .2, 0), w + d * l * 1.6 + v(0, -.7, 0), .22, s.claw, 'wl2' if q > 0 else 'wr2', 'Wing', 5, 5)
    for i in range(14):
        u = .05 + i * .065; p, n, tg, sk = t(u, -1.15 if i % 2 else math.pi + 1.15)
        m.cone(p, p + v(R.uniform(-.3, .3), -1.1 - R.random() * .8, -.8), .2, s.plate if i % 3 else s.glow, sk, 'Armor', 4)
    s.tip(v(0, 5.5, -11.8), 'tail6', 'scythe')

def void(s):
    m, R = s.m, s.R
    m.bone('root', None, (0, 0, 0)); m.bone('body', 'root', (0, 3.9, -.8)); m.bone('chest', 'body', (0, 4.3, 1.2))
    t = s.torso([(0, 3.5, -3.0), (0, 3.7, -1.9), (0, 3.7, -.6), (0, 4.2, .8), (0, 4.7, 2.0), (0, 4.9, 2.7)],
                [(.95, .95), (1.6, 1.55), (1.55, 1.55), (2.2, 2.05), (1.95, 1.7), (1.15, 1.05)], ['body', 'body', 'body', 'chest', 'chest'], sc=.54)
    nk = s.neck('', 'chest', (0, 4.7, 2.0), [(0, 5.2, 2.5), (0, 7.0, 2.8), (0, 8.7, 3.2), (0, 9.6, 4.2)], 1.0, .52)
    s.spine(nk, .06, .9, 9, lambda u: .9 - .3 * u)
    s.head('', (0, 9.6, 4.2), 2.15, 'void', fwd=(0, -.2, 1))
    for q, pre in ((1, 'a'), (-1, 'b')):
        n2 = s.neck(pre, 'chest', (q * .8, 4.3, 1.9), [(q * 1.5, 4.8, 2.4), (q * 3.2, 5.9, 2.9), (q * 4.4, 6.9, 3.9), (q * 4.6, 7.0, 5.2)], .88, .46)
        s.spine(n2, .08, .9, 8, lambda u: .75 - .25 * u)
        s.head(pre, (q * 4.6, 7.0, 5.2), 1.75, 'many' if q > 0 else 'zig', fwd=(q * .1, -.14, 1))
    tl = s.tail([(0, 3.6, -2.5), (0, 2.9, -4.5), (0, 2.1, -6.4), (0, 1.6, -8.3), (0, 1.5, -10.0), (0, 1.8, -11.5), (0, 2.4, -12.7)], 1.2, .16, 24)
    s.spine(t, .05, .9, 8, lambda u: 1.1 + .3 * math.sin(math.pi * u)); s.spine(tl, .08, .86, 12, lambda u: max(.35, 1.1 - u * .8))
    for q in (-1, 1):
        s.muscle((q * 1.75, 4.6, 1.2), (.9, 1.2, 1.35), 'chest'); s.muscle((q * 1.35, 3.9, -1.75), (.75, 1.1, 1.35), 'body')
        s.leg('f' + ('l' if q > 0 else 'r'), 'chest', (q * 1.9, 3.9, 1.5), (q * 2.9, 2.3, 1.0), (q * 2.8, 1.05, 1.9), (q * 2.9, .36, 2.4), 1.3)
        s.leg('b' + ('l' if q > 0 else 'r'), 'body', (q * 1.45, 3.6, -1.8), (q * 2.35, 2.4, -.8), (q * 2.3, 1.1, -2.3), (q * 2.35, .34, -1.6), 1.15)
        s.bat_wing(q, 'wl' if q > 0 else 'wr', (q * 1.4, 5.6, -.2), 'chest', .92, tatter=True, veins=s.glow)
    for c, rr, bn in ((v(0, 6.0, -.2), 3.0, 'chest'), (v(0, 3.6, -4.6), 1.9, 'tail1')):   # broken rings in orbit
        for i in range(16):
            if i % 5 == 4: continue
            a = TAU * i / 16; p = c + v(math.cos(a) * rr, math.sin(a) * rr, 0); d = v(-math.sin(a), math.cos(a), 0)
            m.crystal(p - d * .25, d, .8, .15, s.glow if i % 2 else s.plate, bn, 'Armor', 4)
    for i in range(20):
        p = v(R.choice([-1, 1]) * R.uniform(3.2, 6.5), R.uniform(2.5, 11), R.uniform(-6, 2))
        m.crystal(p, (R.uniform(-.3, .3), 1, R.uniform(-.3, .3)), R.uniform(.5, 1.3), R.uniform(.14, .34), s.glow if i % 3 == 0 else s.plate, 'chest', 'Armor', 4)
    m.gem((0, 4.5, 3.75), (.55, .8, .38), s.glow, 'chest', 'Armor', Z)
    s.tip(v(0, 2.4, -12.7), 'tail6', 'crystal')

PLANS = dict(earth=earth, water=water, fire=fire, ice=ice, thunder=thunder, light=light, dark=dark, void=void)

def build(key):
    s = Dragon(key); PLANS[key](s); s.m.export()

if __name__ == '__main__':
    for k in (sys.argv[1:] or SPEC): build(k)
