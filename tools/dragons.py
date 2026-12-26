#!/usr/bin/env python3
"""Eight element dragons, built with the faceted creature kit -> models/dg_<element>.bin.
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

def build(key, P):
    m = Model('dg_' + key, sum(map(ord, key))); R = m.R
    g, nk, tl, ws, lg = P['girth'], P['neck'], P['tail'], P['wing'], P['leg']
    hide = m.mat('Hide', P['hide'], 'body', .35, .42); hide2 = m.mat('Hide2', P['hide2'], 'body', .4, .36); under = m.mat('Under', P['under'], 'body', .2, .6)
    belly = m.mat('Belly', P['belly'], 'belly', .35, .4); plate = m.mat('Plate', P['plate'], 'accent', .55, .32); horn = m.mat('Horn', P['horn'], 'horn', .45, .34)
    mem = m.mat('Membrane', P['mem'], 'fin', .15, .55, P['mem'], .06); claw = m.mat('Claw', P['claw'], 'horn', .55, .3)
    tooth = m.mat('Tooth', '#f4ecd6', 'horn', .1, .4); mouth = m.mat('Mouth', '#4a0d18', 'accent', 0, .5)
    glow = m.glow('Glow', P['glow'], 2.4); eye = m.glow('Eye', P['glow'], 3.0, 'eye')
    hot = key == 'fire'

    # ---------- skeleton ----------
    m.bone('root', None, (0, 0, 0)); m.bone('body', 'root', (0, 3.9, -.6)); m.bone('chest', 'body', (0, 4.15, 1.4))
    n0 = v(0, 4.75, 2.7); n1 = n0 + v(0, 1.45, .75) * nk; n2 = n1 + v(0, 1.25, .75) * nk; hd = n2 + v(0, .65, .95) * nk
    m.bone('neck1', 'chest', n0); m.bone('neck2', 'neck1', n1); m.bone('neck3', 'neck2', n2)
    T = [v(0, 3.7, -2.5)]
    for dy, dz in ((-.6, -2.0), (-.75, -2.0), (-.6, -1.9), (-.3, -1.8), (.05, -1.6), (.3, -1.3)):
        T.append(T[-1] + v(0, dy, dz * tl))
    for i in range(6): m.bone('tail%d' % (i + 1), 'body' if i == 0 else 'tail%d' % i, T[i], T[i + 1])

    # ---------- scales: rows of pointed plates laid over a loft ----------
    def scales(surf, u0, u1, n_u, n_a, size, col, col2, arc=(-.35, math.pi + .35), lift=.1, thick=.07):
        for i in range(n_u):
            u = u0 + (u1 - u0) * (i + .5) / n_u
            for k in range(n_a):
                a = arc[0] + (arc[1] - arc[0]) * (k + .5 * (i % 2)) / (n_a - .5)
                p, n, t, sk = surf(u, a); s_ = size(u)
                m.plate(p, n, -t, s_ * 1.45, s_, thick, col if (i * 3 + k) % 5 else col2, sk, 'Body', 'blade', lift)
    def ventral(surf, u0, u1, n, wid):
        for i in range(n):
            u = u0 + (u1 - u0) * (i + .5) / n
            p, nn, t, sk = surf(u, -math.pi / 2); w = wid(u)
            m.plate(p, nn, -t, w * .55, w * 1.5, .1, glow if hot and i % 2 else belly, sk, 'Body', 'shield', .06)

    # ---------- torso ----------
    def tsk(u):
        return seg_skin(['body', 'body', 'body', 'chest', 'chest'], u)
    torso = m.loft([(0, 3.65, -3.0), (0, 3.75, -1.9), (0, 3.7, -.5), (0, 4.0, .9), (0, 4.4, 2.2), (0, 4.75, 2.9)],
                   [(.85 * g, .9 * g), (1.45 * g, 1.42 * g), (1.3 * g, 1.34 * g), (1.72 * g, 1.82 * g), (1.3 * g, 1.45 * g), (.8 * g, .9 * g)],
                   tsk, under, 'Body', sides=12, per=3)
    scales(torso, .02, .98, 13, 12, lambda u: (.56 + .2 * math.sin(math.pi * u)) * g, hide, hide2)
    ventral(torso, .06, .98, 11, lambda u: (.75 + .45 * math.sin(math.pi * u)) * g)
    # shoulder and hip muscle mounds
    for q in (-1, 1):
        for c, r, bn in (((q * 1.35 * g, 4.55, 1.35), (.72, 1.0, 1.15), 'chest'), ((q * 1.18 * g, 4.2, -1.75), (.66, .95, 1.2), 'body')):
            m.rock(c, v(r) * g, hide, bn, 'Body', 22, .1)
            for i in range(6):
                p = v(c) + v(q * r[0] * g * .82, r[1] * g * (.55 - i * .2), -i * .06)
                m.plate(p, (q, .35 - i * .12, 0), (0, -.45, -1), .95 * g, .62 * g, .11, hide2 if i % 2 else plate, bn, 'Body', 'blade', .12)

    # ---------- neck ----------
    path = [(0, 4.5, 2.5), tuple(n0), tuple((n0 + n1) / 2 + v(0, 0, .22)), tuple(n1), tuple((n1 + n2) / 2), tuple(n2), tuple((n2 + hd) / 2 + v(0, .1, 0)), tuple(hd + v(0, 0, .25))]
    neck = m.loft(path, [(1.05 * g, 1.2 * g), (.88 * g, 1.0 * g), (.72 * g, .8 * g), (.62 * g, .68 * g), (.55 * g, .6 * g), (.52 * g, .55 * g), (.52, .55), (.55, .58)],
                  lambda u: seg_skin(['chest', 'neck1', 'neck1', 'neck2', 'neck2', 'neck3', 'neck3'], u), under, 'Body', sides=10, per=3)
    scales(neck, .04, .97, 15, 9, lambda u: (.52 - .2 * u) * g, hide, hide2, thick=.055)
    ventral(neck, .05, .95, 14, lambda u: (.7 - .3 * u) * g)

    # ---------- tail ----------
    tp = [tuple(T[0] + v(0, .02, .55))] + [tuple(x) for x in T]
    tr = [(1.0 * g, 1.05 * g), (.86 * g, .9 * g), (.68 * g, .7 * g), (.52 * g, .54 * g), (.38, .4), (.27, .29), (.17, .18), (.09, .09)]
    tail = m.loft(tp, tr, lambda u: seg_skin(['body', 'tail1', 'tail2', 'tail3', 'tail4', 'tail5', 'tail6'], u), under, 'Body', sides=9, per=3)
    scales(tail, .05, .97, 22, 8, lambda u: max(.16, .56 * g * (1 - u * .85)), hide, hide2, thick=.05)
    ventral(tail, .06, .9, 17, lambda u: max(.14, .68 * g * (1 - u * .85)))

    # ---------- spine row ----------
    def spine(surf, u0, u1, n, size):
        for i in range(n):
            u = u0 + (u1 - u0) * (i + .5) / n; p, nn, t, sk = surf(u, math.pi / 2); s = size(u); b = -nz(t)
            if b[2] > 0: b = -b
            st = P['spine']
            if st == 'blade':
                m.hull([p + b * -.28 * s, p + nn * .95 * s + b * .75 * s, p + nn * .3 * s + b * .62 * s, p + b * .55 * s, p + v(.09 * s, 0, 0), p - v(.09 * s, 0, 0)], plate, sk, 'Spine')
                m.cone(p + nn * .1 * s, p + nn * 1.15 * s + b * .9 * s, .09 * s, horn, sk, 'Spine', 4)
            elif st == 'fin':
                m.hull([p - b * .42 * s, p + nn * 1.5 * s + b * .35 * s, p + nn * .7 * s + b * .65 * s, p + b * .45 * s, p + v(.04, 0, 0), p - v(.04, 0, 0)], mem, sk, 'Spine')
                m.cone(p - b * .3 * s, p + nn * 1.65 * s + b * .45 * s, .08 * s, horn, sk, 'Spine', 4)
            elif st == 'crystal':
                m.crystal(p - nn * .1, nz(nn + b * .65), (1.55 if i % 2 else 1.0) * s, .26 * s, glow if i % 3 == 0 else plate, sk, 'Spine', 5)
                for q in (-1, 1): m.crystal(p + v(q * .28 * s, -.14, 0), nz(nn + b * .5 + v(q * .8, 0, 0)), .65 * s, .14 * s, plate, sk, 'Spine', 4)
            elif st == 'bolt':
                a_ = p + nn * .55 * s + b * .15 * s; c = p + nn * .75 * s + b * .55 * s
                m.horn(p, a_, a_ + b * .2 * s, .14 * s, plate, sk, 'Spine', 4, 3); m.cone(a_, c + nn * .65 * s + b * .25 * s, .11 * s, glow if i % 2 else horn, sk, 'Spine', 4)
            elif st == 'feather':
                for q in (-1, 0, 1):
                    d = nz(nn * .9 + b + v(q * .5, 0, 0))
                    m.feather(p, d, nn, (1.35 - abs(q) * .35) * s, .34 * s, glow if q == 0 and i % 2 else plate, sk, 'Spine', .05)
            else:   # rock
                m.rock(p + nn * .14, v(.34, .3, .42) * s, plate, sk, 'Spine', 12, .28)
                m.cone(p + nn * .1, p + nn * .95 * s + b * .5 * s, .19 * s, horn, sk, 'Spine', 4)
    spine(neck, .06, .9, 9, lambda u: .9 - .35 * u)
    spine(torso, .05, .9, 8, lambda u: 1.0 + .2 * math.sin(math.pi * u))
    spine(tail, .08, .86, 12, lambda u: max(.3, 1.0 - u * .75))

    # ---------- head ----------
    M = dict(skin=hide, plate=plate, horn=horn, eye=eye, mouth=mouth, tooth=tooth)
    k = 2.15; hn = P['head']
    Th = m.beast_head('neck3', hd, (0, -.16, 1), k, M, head='head', jaw='jaw', mesh='Head',
                      horns='ram' if hn == 'ram' else ('swept' if hn in ('swept', 'many', 'crown') else 'none'), snout=1.12, width=1.05)
    for q in (-1, 1):
        for i in range(4):   # jaw frill spikes
            a = Th(q * .45, -.1 - i * .07, .05 + i * .14); m.cone(a, a + v(q * .55, -.25 - i * .1, -.95 + i * .1), .13, horn if i % 2 else plate, 'head', 'Head', 4)
        for i in range(3):
            m.plate(Th(q * .47, .2 - i * .14, .26), (q, .25, 0), (0, .1, -1), .85, .46, .09, hide2, 'head', 'Head', 'blade', .12)
        o = v(Th(q * .28, .4, .1))
        if hn == 'antler':
            a = o + v(q * .55, 1.15, -.85); b = a + v(q * .4, 1.05, -.7)
            m.horn(o, o + v(q * .15, .9, -.2), a, .2, horn, 'head', 'Head', 5, 5, ridge=.1); m.horn(a, a + v(q * .1, .7, -.1), b, .12, horn, 'head', 'Head', 5, 4)
            for base, tip_, r in ((a, a + v(q * 1.0, .6, .1), .1), (o + v(q * .3, .8, -.45), o + v(q * 1.1, 1.0, -.15), .09), (b, b + v(q * .25, .75, .15), .08)):
                m.crystal(base, tip_ - base, float(np.linalg.norm(tip_ - base)), r, glow, 'head', 'Head', 4)
        elif hn == 'zig':
            pts = [o, o + v(q * .5, .55, -.35), o + v(q * .28, .92, -1.15), o + v(q * .85, 1.45, -1.5), o + v(q * .62, 1.85, -2.45)]
            for i, (a, b) in enumerate(zip(pts, pts[1:])): m.loft([a, b], [.22 - i * .045, .18 - i * .045], 'head', glow if i % 2 else horn, 'Head', sides=4)
        elif hn == 'crown':
            for j, (dx, hh) in enumerate(((.05, 1.75), (.35, 1.3), (.66, .95))):
                m.crystal(o + v(q * dx, -.06 * j, -j * .18), (q * (.18 + j * .22), 1, -.62 - j * .1), hh, .15, horn if j else glow, 'head', 'Head', 5)
        elif hn == 'many':
            m.horn(o, o + v(q * .35, 1.15, -.55), o + v(q * .28, 2.2, -.35), .2, horn, 'head', 'Head', 5, 6, ridge=.14)
            m.horn(o + v(q * .2, -.25, -.1), o + v(q * 1.2, .25, -.9), o + v(q * 1.55, .75, -2.0), .17, horn, 'head', 'Head', 5, 5)
        elif hn == 'void':
            m.horn(o, o + v(q * 1.25, .7, -.4), o + v(q * .6, 2.3, .65), .22, horn, 'head', 'Head', 5, 7, ridge=.15)
            m.gem(o + v(q * .52, 2.62, .8), (.14, .3, .14), glow, 'head', 'Head')
        elif hn == 'ram':
            m.horn(o + v(q * .1, .05, .35), o + v(q * .5, .85, .25), o + v(q * .55, 1.3, -.45), .17, horn, 'head', 'Head', 5, 5)
    if hn == 'crown':
        m.gem(Th(0, .5, .42), (.14, .34, .14), glow, 'head', 'Head')
        for i in range(18):   # halo of light
            a = TAU * i / 18; c = v(hd) + v(math.cos(a) * 1.85, 1.3 + math.sin(a) * 1.85, -1.0)
            m.gem(c, (.1, .34, .06), glow, 'head', 'Head', v(math.cos(a), math.sin(a), 0))
    if key == 'water':
        for q in (-1, 1):   # ear fans and long whiskers
            base = v(Th(q * .44, .14, .05))
            tips = [base + v(q * x, y, z) for x, y, z in ((1.25, 1.3, -1.1), (1.55, .45, -1.45), (1.45, -.35, -1.35), (1.0, -.95, -1.0))]
            for t_ in tips: m.loft([base, t_], [.09, .02], 'head', horn, 'Head', sides=4)
            for a, b in zip(tips, tips[1:]): m.sheet([[base, base], [a, lerp(a, b, .5) * .9 + base * .1], [base, b]], mem, ['head'] * 3, 'Head')
            w0 = v(Th(q * .22, .0, 1.3)); m.horn(w0, w0 + v(q * 1.9, .2, -.2), w0 + v(q * 2.1, -1.5, -2.0), .07, glow, 'head', 'Head', 4, 8)
    if key == 'ice':
        for i in range(7):
            x = (i - 3) * .07; c = Th(x, -.42, 1.0 - abs(i - 3) * .12); m.crystal(c, (x, -1, -.25), .75 - abs(i - 3) * .1, .09, plate, 'jaw', 'Head', 4)

    # ---------- legs ----------
    for nm, q, hind in (('fl', 1, False), ('fr', -1, False), ('bl', 1, True), ('br', -1, True)):
        b1, b2, b3 = nm + '1', nm + '2', nm + '3'; par = 'body' if hind else 'chest'
        if hind: hip, knee, ank, toe = v(q * 1.25 * g, 3.7, -1.8), v(q * 2.0 * g, 2.45, -.75), v(q * 2.0 * g, 1.15, -2.3), v(q * 2.05 * g, .34, -1.6)
        else:    hip, knee, ank, toe = v(q * 1.35 * g, 3.8, 1.55), v(q * 2.1 * g, 2.25, 1.15), v(q * 2.05 * g, 1.0, 1.85), v(q * 2.1 * g, .34, 2.3)
        m.bone(b1, par, hip, knee); m.bone(b2, b1, knee, ank); m.bone(b3, b2, ank, toe)
        u = (1.12 if hind else .92) * lg
        up = m.loft([hip, lerp(hip, knee, .45), knee], [(.72 * u, .9 * u), (.62 * u, .76 * u), (.36 * u, .4 * u)], b1, under, 'Legs', sides=9, per=3)
        scales(up, .05, .95, 6, 9, lambda t_: (.62 - .22 * t_) * lg, hide, hide2, arc=(0, TAU * .94), thick=.05)
        m.rock(knee, .4 * lg, hide, (b2, b1, .5), 'Legs', 14, .12)
        low = m.loft([knee, lerp(knee, ank, .5), ank], [.36 * lg, .29 * lg, .24 * lg], b2, hide, 'Legs', sides=8, per=3)
        scales(low, .1, .95, 5, 7, lambda t_: .36 * lg, plate if not hind else hide2, hide2, arc=(0, TAU * .9), thick=.045)
        m.cone(knee + v(q * .1, .05, -.1), knee + v(q * .55, .5, -.95) * lg, .19 * lg, horn, b1, 'Legs', 4)
        m.loft([ank, lerp(ank, toe, .6), toe], [.24 * lg, .3 * lg, .34 * lg], b3, hide, 'Legs', sides=7)
        m.rock(toe + v(0, 0, .12), v(.52, .28, .6) * lg, hide, b3, 'Legs', 18, .1)
        for d in (v(q * .1, 0, 1), v(q * .72, 0, .72), v(-q * .6, 0, .78), v(q * .15, 0, -1)):
            d = nz(d); ln = (1.15 if d[2] > 0 else .7) * lg
            a = toe + d * .2 * lg; b = toe + d * ln * .72 + v(0, .06, 0); c = toe + d * ln + v(0, -.14, 0)
            m.loft([a, b, c], [.22 * lg, .17 * lg, .14 * lg], b3, under, 'Legs', sides=6)
            m.horn(c, c + d * .34 * lg + v(0, .16, 0), c + d * .5 * lg + v(0, -.2, 0), .12 * lg, claw, b3, 'Legs', 4, 4)

    # ---------- wings ----------
    kind = P['wings']
    def wing(q, tag, S, sc, par):
        S = v(q * S[0] * g, S[1], S[2])
        E = S + v(q * 3.3, 2.6, -.9) * sc; W = S + v(q * 6.9, 3.2, -.6) * sc
        b1, b2, b3, b4 = tag + '1', tag + '2', tag + '3', tag + '4'
        m.bone(b1, par, S, E); m.bone(b2, b1, E, W); m.bone(b3, b2, W, W + v(q * 2, 0, -1)); m.bone(b4, b2, W, W + v(q * 1, -1, -2))
        for a, b, r0, r1, bn in ((S, E, .5, .34, b1), (E, W, .34, .22, b2)):
            m.loft([a, lerp(a, b, .4) + v(0, .2, .1), b], [r0 * sc, r0 * .85 * sc, r1 * sc], bn, hide, 'Wing', sides=7)
            m.plate(lerp(a, b, .45) + v(0, .4 * sc, .1), (0, 1, .3), (b - a), np.linalg.norm(b - a) * .66, .66 * sc, .14, plate, bn, 'Wing', 'shield')
        m.rock(E, .38 * sc, hide2, (b2, b1, .5), 'Wing', 12, .15); m.rock(W, .3 * sc, hide2, (b3, b2, .5), 'Wing', 12, .15)
        m.horn(W, W + v(q * .3, .9, .9) * sc, W + v(q * .9, .7, 1.5) * sc, .19 * sc, claw, b3, 'Wing', 5, 5)
        m.horn(E, E + v(0, .9, .1) * sc, E + v(q * .1, 1.2, -.5) * sc, .15 * sc, horn, b2, 'Wing', 4, 4)
        if kind == 'feather':
            def quills(a, b, n, L, d0, d1, bn, col, width, lift=0.0, thick=.07):
                for i in range(n):
                    t = (i + .5) / n; p = lerp(a, b, t) + v(0, lift, .02 * i); d = nz(lerp(nz(d0), nz(d1), t))
                    m.feather(p, d, v(0, 1, .55), L(t) * sc, width * sc, col, bn, 'Wing', thick)
            back = v(q * .05, -.55, -1); side = v(q * 1, .12, -.25)
            quills(S, E, 8, lambda t: 3.7 + t, back, back, b1, mem, .95)
            quills(E, W, 9, lambda t: 4.7 + t * .8, back, v(q * .35, -.45, -1), b2, mem, .95)
            quills(W, W + v(q * 1.2, .15, -.1) * sc, 9, lambda t: 5.3 - t * .4, v(q * .35, -.45, -1), side, b3, mem, .85)
            quills(S, E, 7, lambda t: 2.2, back, back, b1, plate, .8, .22, .09)
            quills(E, W, 8, lambda t: 2.5, back, v(q * .35, -.45, -1), b2, plate, .8, .22, .09)
            quills(W, W + v(q * 1.2, .15, -.1) * sc, 7, lambda t: 2.6 - t * .6, v(q * .35, -.4, -1), side, b3, glow, .42, .42, .09)
            return
        tips = [W + v(q * 6.0, .8, -2.1) * sc, W + v(q * 4.6, -2.3, -4.6) * sc, W + v(q * 1.7, -3.7, -5.5) * sc, W + v(-q * 1.6, -4.5, -5.0) * sc]
        fb = [b3, b4, b4, b4]
        fingers = []
        for i, t in enumerate(tips):
            mid = lerp(W, t, .5) + v(0, .75 - i * .08, .3) * sc
            path = [W, mid, t]; fingers.append(path)
            m.loft(path, [.21 * sc, .13 * sc, .04], fb[i], hide2 if kind != 'fin' else plate, 'Wing', sides=5, per=3)
            m.horn(t, t + nz(t - mid) * .5, t + nz(t - mid) * .8 + v(0, -.35, 0), .09 * sc, claw, fb[i], 'Wing', 4, 3)
        A = v(q * .9 * g, S[1] - 1.15, S[2] - 3.3)     # where the trailing membrane meets the flank
        spars = [(p[0], p[1], p[2], fb[i]) for i, p in enumerate(fingers)]
        spars.append((E, lerp(E, A, .5) + v(q * .3, -.1, 0), A, b2))
        def curve(sp, t):
            a, b, c = sp[0], sp[1], sp[2]
            return a * (1 - t) ** 2 + (2 * b - (a + c) / 2) * 2 * t * (1 - t) + c * t * t
        N = 7
        for s0, s1 in zip(spars, spars[1:]):
            rows = []
            for j, f in enumerate((0, .25, .5, .75, 1)):
                pull = math.sin(math.pi * f) * (.2 if kind != 'tatter' else .34)
                row = []
                for n in range(N):
                    t = n / (N - 1); p = lerp(curve(s0, t), curve(s1, t), f)
                    hub = lerp(s0[0], s1[0], f)
                    p = lerp(p, hub, pull * t ** 2) + v(0, -.32 * math.sin(math.pi * f) * t, 0)
                    if kind == 'tatter' and n == N - 1 and j % 2: p = lerp(p, hub, .22)
                    row.append(p)
                rows.append(row)
            m.sheet(rows, mem, [s0[3], s0[3], s0[3], s1[3], s1[3]], 'Membrane')
            if kind == 'tatter':
                for f in (.3, .7):
                    p = lerp(curve(s0, .88), curve(s1, .88), f); m.cone(p, p + nz(p - W) * 1.1 * sc, .12 * sc, under, s0[3], 'Wing', 4)
            # veins across each panel
            a = curve(s0, .45); b = lerp(curve(s0, .72), curve(s1, .72), .5)
            m.loft([s0[0], a, b], [.07 * sc, .05 * sc, .015], s0[3], glow if key in ('fire', 'thunder', 'void', 'water') else hide2, 'Wing', sides=4)
        m.sheet([[S, lerp(S, E, .5), E], [lerp(S, A, .5), lerp(lerp(S, A, .5), lerp(E, A, .4), .5), lerp(E, A, .4)], [A, A, lerp(E, A, .8)]], mem, [b1, b1, b2], 'Membrane')
    wing(1, 'wl', (1.1, 5.35, 1.2), ws, 'chest'); wing(-1, 'wr', (1.1, 5.35, 1.2), ws, 'chest')
    if P.get('wings2'):
        wing(1, 'vl', (.9, 4.9, -1.2), ws * .56, 'body'); wing(-1, 'vr', (.9, 4.9, -1.2), ws * .56, 'body')

    # ---------- tail tip ----------
    e = T[6]; t6 = 'tail6'; st = P['tip']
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

    # ---------- element dressing ----------
    if key == 'earth':
        for bn, c, n in (('chest', v(0, 5.75, 1.3), 10), ('body', v(0, 5.0, -1.2), 9)):
            for i in range(n):
                p = c + v(R.uniform(-1.5, 1.5), R.uniform(-.35, .3), R.uniform(-1.0, 1.0)); m.rock(p, R.uniform(.38, .72), plate if i % 3 else under, bn, 'Armor', 11, .3)
                if i % 3 == 0: m.crystal(p + v(0, .3, 0), (R.uniform(-.6, .6), 1, R.uniform(-.5, .3)), R.uniform(.9, 1.7), .22, glow, bn, 'Armor', 6)
    if key == 'fire':
        for q in (-1, 1):
            for i in range(8):
                u = .1 + i * .11; p, n, t, sk = torso(u, -.05 if q > 0 else math.pi + .05)
                m.hull([p + n * .12 + v(0, .42, -.1), p + n * .15 + v(0, .05, .12), p + n * .12 + v(0, -.45, .3), p + n * .1 + v(0, -.05, -.12), p], glow, sk, 'Armor')
    if key == 'ice':
        for q in (-1, 1):
            for i in range(6):
                c = v(q * 1.45 * g, 5.1 - i * .12, 2.0 - i * .55); m.crystal(c, (q * (1 + R.random() * .3), 1.0 - i * .08, -.5), 1.9 - i * .15, .3, glow if i % 2 else plate, 'chest' if i < 4 else 'body', 'Armor', 5)
    if key == 'thunder':
        for q in (-1, 1):
            for base, bn in ((v(q * 1.7 * g, 5.0, 1.4), 'chest'), (v(q * 1.55 * g, 4.6, -1.7), 'body')):
                pts = [base, base + v(q * .85, .8, -.35), base + v(q * .65, .7, -1.15), base + v(q * 1.55, 1.75, -1.6)]
                for i, (a, b) in enumerate(zip(pts, pts[1:])): m.loft([a, b], [.2 - i * .05, .15 - i * .05], bn, glow, 'Armor', sides=4)
    if key == 'light':
        for q in (-1, 1):
            m.ring((q * 1.75 * g, 4.55, 1.35), (q, .2, 0), .62, .08, plate, 'chest', 'Armor', 20, 5); m.gem((q * 1.9 * g, 4.55, 1.35), (.16, .34, .34), glow, 'chest', 'Armor')
    if key == 'dark':
        for i in range(14):
            u = .05 + i * .065; p, n, t, sk = torso(u, -1.15 if i % 2 else math.pi + 1.15)
            m.cone(p, p + v(R.uniform(-.3, .3), -1.1 - R.random() * .8, -.8), .2, plate if i % 3 else glow, sk, 'Armor', 4)
    if key == 'void':
        for c, rr, bn in ((v(0, 5.9, 3.6), 1.95, 'neck1'), (v(0, 3.7, -4.3), 1.75, 'tail1')):
            for i in range(14):
                a = TAU * i / 14; p = c + v(math.cos(a) * rr, math.sin(a) * rr, 0); d = v(-math.sin(a), math.cos(a), 0)
                m.crystal(p - d * .2, d, .62, .14, glow if i % 2 else plate, bn, 'Armor', 4)
        for i in range(18):
            p = v(R.choice([-1, 1]) * R.uniform(2.8, 6), R.uniform(5.5, 10), R.uniform(-5, 3))
            m.crystal(p, (R.uniform(-.3, .3), 1, R.uniform(-.3, .3)), R.uniform(.5, 1.3), R.uniform(.14, .34), glow if i % 4 == 0 else plate, 'chest', 'Armor', 4)
        m.gem((0, 4.35, 3.55), (.42, .62, .3), glow, 'chest', 'Armor', Z)
    m.export()

if __name__ == '__main__':
    for k in (sys.argv[1:] or SPEC): build(k, SPEC[k])
