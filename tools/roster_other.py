"""Crawlers, liquids, spirits, fliers and the cosmic oddities."""
from roster_kit import *

def crawler(m, o):
    """spider / beetle / robot insect / crab"""
    kind = o.get('kind', 'spider'); H = o.get('height', 1.0 if kind == 'spider' else .8); g = o.get('girth', 1.0)
    m.bone('Root', None, (0, H, 0)); m.bone('Body', 'Root', (0, H, .05), (0, H, .6)); m.bone('Abdomen', 'Root', (0, H + .05, -.25), (0, H + .25, -1.3))
    m.bone('Head', 'Body', (0, H, .5), (0, H, 1.0))
    if kind == 'spider':
        m.rock((0, H, .1), v(.44, .32, .5)*g, 'skin', 'Body', 'Torso', n=22, jit=.05)
        m.rock((0, H + .26, -.92), v(.6, .52, .74)*g, 'skin', 'Abdomen', 'Torso', n=30, jit=.06)
        for i in range(5):
            a = i/4*2.0 - 1.0
            m.plate((0, H + .26 + math.cos(a)*.52*g, -.92 + math.sin(a)*.72*g), (0, math.cos(a), math.sin(a)*.8), (0, 0, -1), .4, .52*g*(1 - abs(a)*.3), .08, 'plate', 'Abdomen', 'BackPlate', 'point')
        m.gem((0, H + .8*g, -.92), (.16, .1, .22), 'glow', 'Abdomen', 'Core')
        for s in (1, -1):
            for i in range(3): m.gem((s*.52*g, H + .3, -.6 - i*.3), (.05, .1, .08), 'glow', 'Abdomen', 'Core')
        m.ring((0, H + .2, -.42), (0, .2, 1), .34*g, .045, 'trim', 'Abdomen', 'Ring', seg=14, sides=4)
    elif kind in ('beetle', 'insect'):
        m.rock((0, H + .02, .22), v(.44, .34, .36)*g, 'skin', 'Body', 'Torso', n=20, jit=.04)
        m.rock((0, H - .02, -.62), v(.54, .34, .72)*g, 'dark', 'Abdomen', 'Torso', n=24, jit=.04)
        if kind == 'beetle':
            for s in (1, -1):
                for i, (z, w, h) in enumerate(((-.2, .42, .34), (-.62, .5, .42), (-1.04, .38, .32))):
                    m.plate((s*.28*g, H + h*g, z), (s*.5, 1, 0), (0, -.05, -1), .62, w*g, .14, 'plate', 'Abdomen', 'ShellPlate', 'hex')
                    m.gem((s*.3*g, H + h*g + .16, z), (.1, .09, .14), 'glow' if i % 2 == 0 else 'glow2', 'Abdomen', 'ShellPlate')
            m.plate((0, H + .34*g, .2), (0, 1, .3), (0, 0, -1), .55, .72*g, .12, 'plate', 'Body', 'ShellPlate', 'shield')
        else:
            for i in range(4): m.ring((0, H - .02, -.3 - i*.3), Z, (.46 - i*.05)*g, .06, 'plate', 'Abdomen', 'Ring', seg=14, sides=4)
            m.gem((0, H - .02, -1.42), (.16, .16, .24), 'glow', 'Abdomen', 'Core', d=Z)
            for s in (1, -1):
                for j, (nm, d, ln) in enumerate((('W1', (s*1.0, .55, -.5), 1.9), ('W2', (s*.9, .25, -.95), 1.5))):
                    bn = nm + '_' + ('L' if s > 0 else 'R'); r = v(s*.2, H + .36, .12 - j*.16); d = nz(v(d))
                    m.bone(bn, 'Body', r, r + d*ln)
                    side = nz(np.cross(d, Y))
                    rows = [[r, r + d*.05], [r + d*ln*.4 + side*.3, r + d*ln*.4 - side*.3], [r + d*ln*.85 + side*.24, r + d*ln*.85 - side*.24], [r + d*ln, r + d*ln*1.001]]
                    m.sheet(rows, 'mem', [bn]*4, 'WingMembrane')
                    for off in (.3, -.3, 0): seg(m, r, r + d*ln*.85 + side*off*.8, .022, .008, 'glow', bn, 'Wing', 4)
    elif kind == 'crab':
        m.rock((0, H, -.1), v(.92, .34, .66)*g, 'skin', 'Body', 'Torso', n=30, jit=.06)
        for i, x in enumerate((-.56, -.28, 0, .28, .56)):
            m.plate((x*g, H + .34 - abs(x)*.12, -.1), (x*.5, 1, 0), (0, .05, -1), .66, .4, .11, 'plate', 'Body', 'ShellPlate', 'shield')
            m.cone((x*1.3*g, H + .24, -.6 + abs(x)*.2), (x*1.6*g, H + .56, -.86 + abs(x)*.3), .09, 'trim', 'Body', 'ShellSpine', 4)
        m.gem((0, H + .5, -.1), (.16, .09, .16), 'glow', 'Body', 'Core')
    # head, eyes and fangs
    if kind != 'crab':
        m.rock((0, H, .68), v(.3, .25, .26)*g*o.get('hk', 1.0), 'skin2' if kind == 'spider' else 'skin', 'Head', 'Head', n=18, jit=.04)
    hz = .68 if kind != 'crab' else .5
    if kind == 'spider':
        for x, y, r in ((.1, .1, .08), (.22, .05, .055), (.07, .2, .04), (.19, .17, .032)):
            for s in (1, -1): m.gem((s*x, H + y, hz + .25 - x*.2), r, 'eye', 'Head', 'Eyes', d=Z)
    elif kind == 'crab':
        for s in (1, -1):
            seg(m, (s*.22, H + .2, .42), (s*.3, H + .62, .6), .06, .04, 'skin2', 'Head', 'Stalk', 5); m.gem((s*.3, H + .68, .61), (.09, .11, .09), 'eye', 'Head', 'Eyes')
    else: eyes(m, (0, H + .06, hz + .25), .15, .09, 'Head')
    for side, s in (('L', 1), ('R', -1)):
        m.bone('Fang_' + side, 'Head', (s*.12, H - .1, hz + .18), (s*.12, H - .5, hz + .34))
        if kind == 'beetle': m.horn((s*.14, H - .06, hz + .2), (s*.46, H - .02, hz + .62), (s*.08, H - .02, hz + .86), .08, 'trim', 'Fang_' + side, 'Fang', sides=5, segs=6)
        elif kind != 'crab': m.horn((s*.12, H - .1, hz + .2), (s*.22, H - .34, hz + .42), (s*.04, H - .52, hz + .3), .075, 'glow', 'Fang_' + side, 'Fang', sides=5, segs=5)
    if kind == 'beetle': m.horn((0, H + .18, .82), (0, H + .66, 1.3), (0, H + 1.0, 1.02), .12, 'plate', 'Head', 'Horn', sides=6, segs=7, ridge=.08)
    if kind == 'insect':
        for s in (1, -1): m.horn((s*.1, H + .2, .82), (s*.3, H + .86, 1.0), (s*.56, H + .92, 1.36), .034, 'trim', 'Head', 'Antenna', sides=4, segs=6); m.gem((s*.56, H + .92, 1.36), .06, 'glow', 'Head', 'Antenna')
    # legs
    n = 4 if kind in ('spider', 'crab') else 3
    for side, s in (('L', 1), ('R', -1)):
        for i in range(n):
            t = i/(n - 1)
            if kind == 'crab': t = .25 + .75*t
            a = v(s*(.34 if kind != 'crab' else .7)*g, H, .42 - t*.7); spread = 1.0 if kind == 'spider' else .7
            dz = (1.0 - 2.0*t)*(.95 if kind != 'crab' else .7)
            b = a + v(s*.6*spread, o.get('knee', .62 if kind == 'spider' else .36), dz*.5)
            c = v(s*(1.36 if kind == 'spider' else 1.1 if kind != 'crab' else 1.45)*g, .03, a[2] + dz)
            U, L = 'Leg%dU_%s' % (i + 1, side), 'Leg%dL_%s' % (i + 1, side)
            m.bone(U, 'Root', a, b); m.bone(L, U, b, c)
            seg(m, a, b, .1, .08, 'skin2', U, 'Leg', 6); joint(m, b, .11, 'trim', L, 'Leg')
            mid = lerp(b, c, .55) + v(s*.12, .06, 0)
            seg(m, b, mid, .085, .07, 'skin', L, 'Leg', 6); seg(m, mid, c, .07, .008, o.get('tipmat', 'plate'), L, 'Leg', 6)
            m.plate(lerp(a, b, .55) + v(0, .09, 0), (0, 1, 0), nz(b - a), .5, .2, .04, 'plate', U, 'LegPlate', 'diamond')
            if o.get('legglow'): m.ring(mid, c - b, .09, .022, 'glow', L, 'LegRing', seg=10, sides=4)
    if kind == 'crab':
        for side, s in (('L', 1), ('R', -1)):
            S, E, W = v(s*.66, H + .02, .42), v(s*1.3, H + .34, .78), v(s*1.12, H + .3, 1.36)
            m.bone('ArmU_' + side, 'Body', S, E); m.bone('ArmL_' + side, 'ArmU_' + side, E, W)
            seg(m, S, E, .14, .12, 'skin2', 'ArmU_' + side, 'Arm'); seg(m, E, W, .13, .14, 'skin', 'ArmL_' + side, 'Arm'); joint(m, E, .15, 'trim', 'ArmL_' + side, 'Arm')
            k = 1.15 if s < 0 else .95
            m.rock(W + v(0, 0, .14), v(.28, .22, .36)*k, 'plate', 'ArmL_' + side, 'Claw', n=20, jit=.06)
            m.horn(W + v(s*.1, .02, .34)*k, W + v(s*.3, .06, .86)*k, W + v(-s*.06, .02, 1.02)*k, .14*k, 'skin', 'ArmL_' + side, 'Claw', sides=5, segs=6)
            m.bone('Pinch_' + side, 'ArmL_' + side, W + v(-s*.14, 0, .3)*k, W + v(-s*.14, 0, .9)*k)
            m.horn(W + v(-s*.14, -.02, .3)*k, W + v(-s*.34, -.02, .76)*k, W + v(-s*.06, 0, .96)*k, .11*k, 'trim', 'Pinch_' + side, 'Claw', sides=5, segs=6)
            for i in range(3): m.cone(W + v(s*(.1 - i*.04), .03, .52 + i*.14)*k, W + v(-s*(.04 + i*.02), .0, .54 + i*.15)*k, .035*k, 'glow', 'ArmL_' + side, 'Claw', 4)

def tentacled(m, o):
    H = o.get('height', 1.7); n = o.get('n', 7); g = o.get('girth', 1.0); kind = o.get('kind', 'deep')
    m.bone('Root', None, (0, H, 0)); m.bone('Body', 'Root', (0, H + .1, 0), (0, H + .7, 0)); m.bone('Head', 'Body', (0, H + .5, .05), (0, H + 1.0, .3))
    if kind == 'deep':
        m.loft([(0, H - .08, 0), (0, H + .3, 0), (0, H + .8, -.05), (0, H + 1.25, -.2), (0, H + 1.55, -.42)], [.5*g, .72*g, .66*g, .4*g, .06], ['Body', 'Body', 'Head', 'Head', 'Head'], 'skin', 'Head', sides=10, per=2)
        for i in range(7):
            a = TAU*i/7
            m.plate((math.sin(a)*.62*g, H + .72, math.cos(a)*.58*g - .06), (math.sin(a), .45, math.cos(a)), (0, -1, 0), .62, .3, .06, 'plate', 'Head', 'HeadPlate', 'point')
            m.gem((math.sin(a)*.72*g, H + .4, math.cos(a)*.7*g), .07, 'glow', 'Body', 'Core')
        cluster(m, (0, H + 1.4, -.3), (0, 1, -.6), 5, .5, .09, 'glow', 'Head', 'HeadCrystal', .7)
    else:
        m.rock((0, H + .42, 0), v(.5, .62, .46)*g, 'skin', 'Body', 'Head', n=22, jit=.08)
        for s in (1, -1):
            m.horn((s*.24, H + .82, 0), (s*.8, H + 1.4, -.2), (s*.5, H + 1.86, .2), .13, 'trim', 'Head', 'Horn', segs=8, ridge=.1)
            m.plate((s*.36, H + .72, .24), (s*.6, .3, 1), (s*.5, -.2, -1), .7, .32, .07, 'trim', 'Head', 'HeadPlate', 'blade')
        m.gem((0, H + .12, .4), (.13, .17, .09), 'glow', 'Body', 'Core', d=Z)
    eyes(m, (0, H + .5, .68*g), .22, .15, 'Head', slant=.5)
    if kind == 'alien': eyes(m, (0, H + .78, .55*g), .1, .08, 'Head')
    for i in range(n):
        a = TAU*(i + .5)/n; d = v(math.sin(a), 0, math.cos(a)); p = v(d[0]*.32*g, H, d[2]*.32*g); prev = 'Body'
        pts = [p]; q = p
        for j, (r, y) in enumerate(((.34, -.5), (.4, -.52), (.42, -.4), (.4, -.14), (.3, .16))):
            q = q + d*r + v(0, y*(H/1.7), 0); q[1] = max(.06, q[1]); pts.append(q)
        for j in range(5):
            nm = 'T%d_%d' % (i + 1, j + 1); m.bone(nm, prev, pts[j], pts[j+1]); prev = nm
            r0, r1 = .15*g*(1 - j*.17), .15*g*(1 - (j + 1)*.17) + .012
            if kind == 'alien':
                seg(m, pts[j], pts[j+1], r0*.8, r1*.7, 'skin2', nm, 'Tentacle', 4, bulge=1.3); m.cone(pts[j+1], pts[j+1] + d*.18 + v(0, .1, 0), r1*.8, 'trim', nm, 'Spine', 4)
            else:
                seg(m, pts[j], pts[j+1], r0, r1, 'skin', nm, 'Tentacle', 7)
                m.gem(lerp(pts[j], pts[j+1], .5) + d*r0*.9 + v(0, .04, 0), r0*.3, 'glow', nm, 'Sucker', d=d)
        if kind == 'alien': chip(m, pts[5], nz(pts[5] - pts[4]), .34, .06, 'glow', 'T%d_5' % (i + 1), 'Tip')

def blob(m, o):
    """liquid creatures: rings bound to Base/Mid/Top so they squash and stretch"""
    g = o.get('girth', 1.0); ht = o.get('tall', 1.0); kind = o.get('kind', 'slime')
    m.bone('Root', None, (0, .05, 0)); m.bone('Mid', 'Root', (0, .7*ht, 0), (0, 1.3*ht, 0)); m.bone('Top', 'Mid', (0, 1.35*ht, .04), (0, 1.9*ht, .08)); m.bone('Head', 'Top', (0, 1.5*ht, .08), (0, 1.5*ht, .7))
    def sk(u): return 'Root' if u < .5 else ('Root', 'Mid', .5) if u < 1.5 else 'Mid' if u < 2.5 else ('Mid', 'Top', .5) if u < 3.5 else 'Top'
    lift = o.get('lift', 0.0)
    if kind == 'droplet':
        path = [(0, lift + .05, 0), (0, lift + .35, 0), (0, lift + .9, 0), (0, lift + 1.45, 0), (0, lift + 1.95, -.08), (0, lift + 2.4, -.28)]
        rad = [.35*g, .72*g, .86*g, .6*g, .26*g, .02]
    else:
        path = [(0, .02, 0), (0, .2, 0), (0, .66*ht, 0), (0, 1.15*ht, .02), (0, 1.55*ht, .05), (0, 1.88*ht, .03), (0, 2.02*ht, .0)]
        rad = [1.12*g, .96*g, .74*g, .66*g, .56*g, .34*g, .04]
    surf = m.loft(path, rad, sk, 'skin', 'Body', sides=14, per=3)
    R = m.R
    if kind == 'slime':
        for i in range(11):
            a = i*2.39996; r = (.9 + R.random()*.35)*g
            m.rock((math.sin(a)*r, .1, math.cos(a)*r), v(.2, .11, .2)*(.6 + R.random()), 'skin', 'Root', 'Puddle', n=12, jit=.08)
        for i in range(9):
            pos, nrm, t, _ = surf(.3 + R.random()*.45, R.random()*TAU)
            m.gem(pos + nrm*.03, .05 + R.random()*.07, 'glow2', sk(int(pos[1]*1.6)), 'Bubble', d=nrm)
    ey = (1.55*ht if kind != 'droplet' else lift + 1.15)
    ez = (.62*g if kind != 'droplet' else .8*g)
    eyes(m, (0, ey, ez), .2*g, .13*g, 'Head')
    m.gem((0, ey - .28, ez + .02), (.2*g, .045, .05), 'glow', 'Head', 'Mouth')
    m.gem((0, ey - .72*ht, ez + .1 if kind != 'droplet' else ez - .02), (.14, .18, .1), 'glow', 'Mid', 'Core', d=Z)
    for side, s in (('L', 1), ('R', -1)):
        a = v(s*.55*g, 1.12*ht + lift, .1); b = v(s*1.12*g, .9*ht + lift, .32); c = v(s*1.26*g, .52*ht + lift, .66)
        m.bone('ArmU_' + side, 'Mid', a, b); m.bone('ArmL_' + side, 'ArmU_' + side, b, c)
        seg(m, a, b, .24*g, .13*g, 'skin', 'ArmU_' + side, 'Arm', 10); seg(m, b, c, .14*g, .1*g, 'skin', 'ArmL_' + side, 'Arm', 10)
        m.rock(c, .2*g, 'skin', 'ArmL_' + side, 'Fist', n=18, jit=.08)
        for i in range(3): m.rock(c + v(s*.02*i, -.24 - i*.2, .02), .07 - i*.016, 'skin', 'ArmL_' + side, 'Drip', n=10, jit=.05)
    if o.get('spikes'):
        for i in range(8):
            pos, nrm, t, _ = surf(.45 + (i % 3)*.14, i*2.39996)
            if nrm[2] > .6: continue
            cluster(m, pos - nrm*.06, nrm, 3, .34, .07, 'plate', sk(int(pos[1]*1.6)), 'SpineCrystal', .5)

def spirit(m, o):
    """floating wisps and ghosts"""
    kind = o.get('kind', 'ghost'); k = o.get('k', 1.0)
    m.bone('Root', None, (0, 1.5, 0)); m.bone('Body', 'Root', (0, 1.55, 0), (0, 2.1, 0)); m.bone('Head', 'Body', (0, 2.2, .02), (0, 2.4, .6))
    face = o.get('face', 'core')
    if face == 'core':
        m.rock((0, 1.95, 0), .62*k, 'skin', 'Body', 'Core', n=44, jit=.035)
        for i, n_ in enumerate(((1, .45, .25), (-.35, 1, .45), (.2, .15, 1))): m.ring((0, 1.95, 0), n_, (.82 + i*.1)*k, .022, 'trim' if i < 2 else 'glow', 'Body', 'Ring', seg=28, sides=4)
        eyes(m, (0, 2.02, .63*k), .21, .15, 'Head')
        m.gem((0, 1.74, .62*k), (.12, .035, .04), 'glow2', 'Head', 'Mouth')
    else:
        m.loft([(0, 1.0, -.06), (0, 1.5, 0), (0, 2.0, .02), (0, 2.35, 0)], [.3*k, .44*k, .56*k, .28*k], ['Root', 'Body', 'Body', 'Body'], 'skin', 'Body', sides=10, per=3, caps=False)
        m.rock((0, 2.62, .04), v(.34, .38, .33)*k, 'skin', 'Head', 'Head', n=26, jit=.04)
        m.hull([v(x*k, 2.62 + y, z*k) for x, y, z in ((.22, .12, .3), (-.22, .12, .3), (.18, -.2, .3), (-.18, -.2, .3), (0, -.26, .34), (0, .02, .38), (0, .2, .28), (0, 0, .2))], 'dark', 'Head', 'Face')
        eyes(m, (0, 2.64, .38*k), .11, .09, 'Head', slant=.55)
        if o.get('hood', True):
            for i in range(11):
                a = -.5 + i/10*(math.pi + 1.0)
                m.plate((math.cos(a)*.38*k, 2.62 + math.sin(a)*.42*k, .12), (math.cos(a), math.sin(a), .2), (math.cos(a)*.3, .2, -1), .5, .2, .045, 'skin2', 'Head', 'HoodPlate', 'point')
        m.gem((0, 1.85, .54*k), (.13, .17, .1), 'glow', 'Body', 'Core', d=Z)
        for i in range(12):   # ragged hem
            a = TAU*i/12
            m.sheet([[v(math.sin(a - .28)*.42*k, 1.45, math.cos(a - .28)*.42*k), v(math.sin(a + .28)*.42*k, 1.45, math.cos(a + .28)*.42*k)],
                     [v(math.sin(a)*(.5 + .12*(i % 2))*k, .72 - .2*(i % 3), math.cos(a)*(.5 + .12*(i % 2))*k - .1), v(math.sin(a)*(.51 + .12*(i % 2))*k, .72 - .2*(i % 3), math.cos(a)*(.51 + .12*(i % 2))*k - .1)]], 'mem', ['Body', 'Root'], 'HemMembrane')
    for side, s in (('L', 1), ('R', -1)):
        a, b, c = v(s*.62*k, 2.02, .06), v(s*1.02*k, 1.72, .26), v(s*1.14*k, 1.5, .62)
        m.bone('ArmU_' + side, 'Body', a, b); m.bone('ArmL_' + side, 'ArmU_' + side, b, c); m.bone('Hand_' + side, 'ArmL_' + side, c, c + v(0, -.2, .2))
        if o.get('arms', True):
            if face != 'core': seg(m, a, b, .15*k, .1*k, 'skin', 'ArmU_' + side, 'Arm', 7); seg(m, b, c, .11*k, .09*k, 'skin2', 'ArmL_' + side, 'Arm', 7); m.ring(lerp(b, c, .8), c - b, .12*k, .025, 'trim', 'ArmL_' + side, 'Arm', seg=10, sides=4)
            m.gem(c + v(0, -.06, .06), (.12*k, .14*k, .1*k), 'glow', 'Hand_' + side, 'Hand')
            claws(m, c + v(0, -.14, .12), (0, -.45, .9), .22*k, 'glow2', 'Hand_' + side)
    prev = 'Root'; p = v(0, 1.3, -.02)
    for i in range(6):
        q = p + v(math.sin(i*.9)*.14, -.22 + (i*.015), -.1 - i*.045); q[1] = max(.1, q[1]); nm = 'Tail%d' % (i + 1); m.bone(nm, prev, p, q)
        seg(m, p, q, max(.03, (.3 - i*.048)*k), max(.015, (.26 - i*.048)*k), 'skin2' if i % 2 else 'skin', nm, 'Tail', 8)
        p, prev = q, nm
    if o.get('orbit', 'orb'):
        m.bone('Orbit1', 'Root', (0, 1.9, 0), (0, 2.4, 0))
        shards_orbit(m, 'Orbit1', (0, 1.9, 0), 1.35*k, o.get('nshard', 6), o.get('sk', .09), o.get('smat', 'glow'), 'Crystal', o.get('orbit', 'orb'))

def fairy(m, o):
    """small winged creatures: fairy or butterfly"""
    bf = o.get('kind') == 'butterfly'
    m.bone('Root', None, (0, 1.5, 0)); m.bone('Body', 'Root', (0, 1.55, 0), (0, 2.05, .03)); m.bone('Head', 'Body', (0, 2.14, .04), (0, 2.3, .6))
    m.loft([(0, 1.45, 0), (0, 1.75, .02), (0, 2.0, .05), (0, 2.16, .04)], [.13, .15, .24, .1], 'Body', 'skin', 'Torso', sides=8, per=2)
    m.gem((0, 1.92, .25), (.08, .11, .06), 'glow', 'Body', 'Core', d=Z)
    for i in range(7):
        a = TAU*i/7; m.plate((math.sin(a)*.2, 1.42, math.cos(a)*.2), (math.sin(a), .25, math.cos(a)), (math.sin(a)*.4, -1, math.cos(a)*.4), .58, .24, .025, 'trim' if i % 2 else 'plate', 'Root', 'SkirtPlate', 'point')
    c = v(0, 2.42, .06)
    m.rock(c, v(.24, .25, .23), 'skin', 'Head', 'Head', n=24, jit=.03)
    eyes(m, c + v(0, .0, .22), .1, .085, 'Head')
    for s in (1, -1):
        m.cone(c + v(s*.2, .04, 0), c + v(s*.52, .3, -.14), .07, 'skin2', 'Head', 'Ear', 4)
        m.horn(c + v(s*.08, .22, .08), c + v(s*.2, .66, .2), c + v(s*.46, .72, .02), .022, 'trim', 'Head', 'Antenna', sides=4, segs=6); m.gem(c + v(s*.46, .72, .02), .055, 'glow', 'Head', 'Antenna')
    if not bf: cluster(m, c + v(0, .18, -.08), (0, 1, -.5), 5, .38, .06, 'glow', 'Head', 'HeadCrystal', .7)
    for side, s in (('L', 1), ('R', -1)):
        a, b, d = v(s*.24, 2.02, .03), v(s*.45, 1.74, .08), v(s*.52, 1.5, .24)
        m.bone('ArmU_' + side, 'Body', a, b); m.bone('ArmL_' + side, 'ArmU_' + side, b, d)
        seg(m, a, b, .065, .045, 'skin', 'ArmU_' + side, 'Arm'); seg(m, b, d, .048, .036, 'skin2', 'ArmL_' + side, 'Arm'); m.gem(d, .065, 'glow', 'ArmL_' + side, 'Hand')
        h, kn, f = v(s*.1, 1.45, 0), v(s*.15, 1.02, .12), v(s*.16, .62, -.02)
        m.bone('Thigh_' + side, 'Root', h, kn); m.bone('Shin_' + side, 'Thigh_' + side, kn, f)
        seg(m, h, kn, .085, .055, 'skin', 'Thigh_' + side, 'Leg'); seg(m, kn, f, .055, .025, 'skin2', 'Shin_' + side, 'Leg')
        r = v(s*.1, 1.96, -.18)
        lobes = (('W1', (s*1.55, .95, -.3), 2.05 if bf else 1.7, .62 if bf else .34), ('W2', (s*1.1, -.62, -.3), 1.4 if bf else 1.25, .52 if bf else .24))
        for j, (nm, d_, ln, wd) in enumerate(lobes):
            bn = nm + '_' + side; d_ = nz(v(d_)); m.bone(bn, 'Body', r, r + d_*ln); sd = nz(np.cross(d_, Z))
            if sd[1] < 0: sd = -sd
            O = [(0, .02, -.02), (.3, .6, -.62), (.68, 1.0, -.92), (.95, .72, -.62), (1.0, .2, -.22), (1.0, .001, -.001)]
            rows = [[r + d_*ln*x + sd*wd*a_, r + d_*ln*x, r + d_*ln*x + sd*wd*b_] for x, a_, b_ in O]
            m.sheet(rows, 'mem' if j == 0 else 'mem2', [bn]*len(rows), 'WingMembrane')
            for i in range(len(rows) - 1):
                for col in (0, 2): seg(m, rows[i][col], rows[i+1][col], .02, .02, 'trim', bn, 'WingFrame', 4, bulge=1)
            for col in (.55, -.5, 0):
                e = rows[2][0 if col > 0 else 2]; seg(m, r, lerp(rows[2][1], e, abs(col)*1.3), .016, .006, 'glow', bn, 'WingVein', 4)
            m.gem(rows[2][1] + sd*wd*.34 + v(0, 0, .02), (.12, .12, .03), 'glow2', bn, 'WingGem', d=Z)

def balloon(m, o):
    """Helium: a round golden floater with a knot and ribbon tail, ringed by bubbles"""
    m.bone('Root', None, (0, 1.3, 0)); m.bone('Body', 'Root', (0, 1.6, 0), (0, 2.6, 0)); m.bone('Head', 'Body', (0, 2.2, .1), (0, 2.2, .9))
    m.loft([(0, 1.12, 0), (0, 1.36, 0), (0, 1.8, 0), (0, 2.36, 0), (0, 2.82, 0), (0, 3.04, 0)], [.12, .44, .84, .9, .56, .06], 'Body', 'skin', 'Body', sides=16, per=4)
    eyes(m, (0, 2.34, .9), .28, .17, 'Head', slant=.1)
    for s in (1, -1): m.gem((s*.5, 2.08, .74), (.13, .07, .05), 'glow2', 'Head', 'Cheek', d=v(s*.5, 0, 1))
    m.gem((0, 2.02, .88), (.13, .05, .05), 'dark', 'Head', 'Mouth')
    m.ring((0, 2.2, 0), (0, 1, .12), .93, .03, 'trim', 'Body', 'Band', seg=32, sides=5)
    crown(m, (0, 3.02, 0), .24, .16, 'trim', 'glow', 'Body', n=6)
    m.cone((0, 1.14, 0), (0, .94, 0), .14, 'trim', 'Root', 'Knot', 8)
    for side, s in (('L', 1), ('R', -1)):
        a, b = v(s*.82, 1.95, .06), v(s*1.2, 1.7, .3); m.bone('ArmU_' + side, 'Body', a, b)
        seg(m, a, b, .1, .06, 'skin2', 'ArmU_' + side, 'Arm'); m.rock(b, .14, 'skin', 'ArmU_' + side, 'Hand', n=16, jit=.03)
    prev = 'Root'; p = v(0, .96, 0)
    for i in range(4):
        q = p + v(math.sin(i*2.1)*.16, -.22, -.02); nm = 'Tail%d' % (i + 1); m.bone(nm, prev, p, q); seg(m, p, q, .025, .025, 'trim', nm, 'Tail', 5, bulge=1); p, prev = q, nm
    m.gem(p, (.1, .13, .1), 'glow', prev, 'Tail')
    m.bone('Orbit1', 'Root', (0, 2.2, 0), (0, 2.7, 0)); shards_orbit(m, 'Orbit1', (0, 2.2, 0), 1.45, 7, .11, 'glow2', 'Crystal', 'orb', tilt=.7)

def vortex(m, o):
    """Fermium: stacked spinning rings around a core, with shard arms"""
    m.bone('Root', None, (0, 1.4, 0)); m.bone('Head', 'Root', (0, 2.35, 0), (0, 2.35, .6))
    m.rock((0, 2.45, 0), .42, 'skin', 'Head', 'Head', n=28, jit=.05); eyes(m, (0, 2.5, .43), .15, .11, 'Head')
    for i in range(6):
        y = .25 + i*.33; R = .22 + i*.16; bn = 'Orbit%d' % (i + 1); m.bone(bn, 'Root', (0, y, 0), (0, y + .3, 0))
        for j in range(3):
            a0 = TAU*j/3 + i*.7; pts = [v(math.cos(a0 + t*1.5)*R, y + t*.16, math.sin(a0 + t*1.5)*R) for t in (0, .25, .5, .75, 1)]
            m.loft(pts, [.015, .055, .07, .045, .008], bn, 'glow' if (i + j) % 3 == 0 else 'skin' if j else 'trim', 'Swirl', sides=5, per=3)
        shards_orbit(m, bn, (0, y + .08, 0), R*1.18, 3, .045, 'glow2', 'Crystal', 'cube')
    m.gem((0, 1.55, 0), (.3, .42, .3), 'glow', 'Root', 'Core')
    for side, s in (('L', 1), ('R', -1)):
        a, b = v(s*.6, 2.2, 0), v(s*1.3, 1.9, .3); m.bone('ArmU_' + side, 'Root', a, b); m.bone('ArmL_' + side, 'ArmU_' + side, b, b + v(0, -.4, .4))
        for i in range(3): m.hull([a + (b - a)*(i/3) + v(0, .1, 0), a + (b - a)*(i/3 + .28), a + (b - a)*(i/3) - v(0, .1, 0), a + (b - a)*(i/3) + v(0, 0, .09), a + (b - a)*(i/3) - v(0, 0, .09)], 'plate', 'ArmU_' + side, 'Arm')
        cluster(m, b, (s*.3, -.5, .8), 4, .55, .09, 'glow', 'ArmL_' + side, 'Crystal', .5)

def astrolabe(m, o):
    """Copernicium: a silver star-charting guardian inside turning armillary rings"""
    m.bone('Root', None, (0, 1.2, 0)); m.bone('Body', 'Root', (0, 1.7, 0), (0, 2.3, 0)); m.bone('Head', 'Body', (0, 2.62, 0), (0, 2.7, .6))
    m.rock((0, 1.95, 0), .5, 'skin', 'Body', 'Core', n=44, jit=.02)
    for i in range(3): m.ring((0, 1.95, 0), ((1, 0, 0), (0, 0, 1), (0, 1, 0))[i], .52, .022, 'trim', 'Body', 'Seam', seg=28, sides=4)
    m.gem((0, 1.95, .5), (.14, .14, .08), 'glow', 'Body', 'Core', d=Z)
    c = v(0, 2.82, 0); m.hull([c + v(x, y, z) for x, y, z in ((0, .34, 0), (0, -.22, .08), (.22, 0, 0), (-.22, 0, 0), (0, .02, .24), (0, .02, -.2))], 'plate', 'Head', 'Head'); eyes(m, c + v(0, .03, .2), .08, .06, 'Head')
    for i, (R, n_, mat) in enumerate(((.95, (.2, 1, .3), 'trim'), (1.18, (1, .3, .2), 'plate'), (1.42, (.3, .2, 1), 'trim'))):
        bn = 'Orbit%d' % (i + 1); m.bone(bn, 'Root', (0, 1.95, 0), (0, 2.5, 0))
        m.ring((0, 1.95, 0), n_, R, .045, mat, bn, 'Ring', seg=36, sides=5)
        s_, u_, f_ = basis(n_)
        for j in range(12):
            a = TAU*j/12; q = v(0, 1.95, 0) + (s_*math.cos(a) + u_*math.sin(a))*R
            m.gem(q, .07 if j % 3 == 0 else .035, 'glow' if j % 3 == 0 else 'glow2', bn, 'Ring', d=f_)
    for side, s in (('L', 1), ('R', -1)):
        a, b, d = v(s*.5, 2.2, 0), v(s*.96, 1.9, .2), v(s*1.0, 1.5, .5)
        m.bone('ArmU_' + side, 'Body', a, b); m.bone('ArmL_' + side, 'ArmU_' + side, b, d)
        seg(m, a, b, .11, .08, 'plate', 'ArmU_' + side, 'Arm'); seg(m, b, d, .09, .07, 'skin', 'ArmL_' + side, 'Arm'); joint(m, b, .1, 'trim', 'ArmL_' + side, 'Arm'); chip(m, d, (0, -.5, 1), .5, .1, 'glow', 'ArmL_' + side)
    m.cone((0, 1.42, 0), (0, .5, 0), .28, 'trim', 'Root', 'Keel', 6)
    m.ring((0, 1.15, 0), Y, .34, .04, 'plate', 'Root', 'Ring', seg=18, sides=4)

def entity(m, o):
    """Oganesson: a faceted titan-spirit around a prism heart with rainbow halo rings"""
    for i, col in enumerate(('#ff4d5e', '#ffa31a', '#ffe93b', '#41e874', '#31c8ff', '#9a6bff')): m.glow('r%d' % i, col, 2.4)
    m.bone('Root', None, (0, 1.5, 0)); m.bone('Body', 'Root', (0, 1.8, 0), (0, 2.6, 0)); m.bone('Head', 'Body', (0, 2.95, 0), (0, 3.0, .6))
    for s in (1, -1):
        m.hull([v(s*x, y, z) for x, y, z in ((.22, 2.7, .1), (.86, 2.55, 0), (.5, 2.0, .3), (.2, 1.75, .2), (.3, 2.5, -.3), (.76, 2.4, -.2))], 'plate', 'Body', 'Torso')
        m.hull([v(s*x, y, z) for x, y, z in ((.08, 1.55, .12), (.36, 1.72, 0), (.16, 1.1, .06), (.06, 1.3, -.14), (.3, 1.4, -.08))], 'skin', 'Root', 'Hips')
    for i in range(6):
        a = TAU*i/6; m.hull([v(0, 2.2, .46), v(math.cos(a)*.3, 2.2 + math.sin(a)*.3, .2), v(math.cos(a + 1.05)*.3, 2.2 + math.sin(a + 1.05)*.3, .2), v(0, 2.2, .1)], 'r%d' % i, 'Body', 'Core')
    c = v(0, 3.18, 0); m.hull([c + v(x, y, z) for x, y, z in ((0, .42, 0), (0, -.3, .1), (.27, .02, 0), (-.27, .02, 0), (0, .02, .3), (0, .02, -.24))], 'skin', 'Head', 'Head'); eyes(m, c + v(0, .03, .27), .11, .09, 'Head', slant=.5)
    m.cone((0, 1.2, 0), (0, .2, 0), .2, 'skin', 'Root', 'Keel', 6)
    for side, s in (('L', 1), ('R', -1)):
        a, b, d, h = v(s*1.0, 2.45, 0), v(s*1.45, 1.95, .1), v(s*1.55, 1.3, .42), v(s*1.58, .98, .55)
        m.bone('ArmU_' + side, 'Body', a, b); m.bone('ArmL_' + side, 'ArmU_' + side, b, d); m.bone('Hand_' + side, 'ArmL_' + side, d, h)
        m.rock(a, .28, 'plate', 'ArmU_' + side, 'Shoulder', n=16, jit=.05); seg(m, lerp(a, b, .25), b, .13, .09, 'skin', 'ArmU_' + side, 'Arm'); seg(m, b, d, .16, .1, 'plate', 'ArmL_' + side, 'Arm'); joint(m, b, .1, 'trim', 'ArmL_' + side, 'Arm')
        m.rock(h, .2, 'skin', 'Hand_' + side, 'Fist', n=16, jit=.06); claws(m, h + v(0, -.1, .1), (0, -.55, .8), .28, 'glow2', 'Hand_' + side)
    for i, (R, n_) in enumerate(((1.25, (.15, .35, 1)), (1.55, (.5, 1, .2)), (1.85, (-.6, .8, .4)))):
        bn = 'Orbit%d' % (i + 1); m.bone(bn, 'Root', (0, 2.2, -.2), (0, 2.7, -.2))
        s_, u_, f_ = basis(n_)
        for j in range(36):
            a0, a1 = TAU*j/36, TAU*(j + .86)/36
            p = lambda a, rr: v(0, 2.2, -.2) + (s_*math.cos(a) + u_*math.sin(a))*rr
            m.hull([p(a0, R - .045), p(a0, R + .045), p(a1, R - .045), p(a1, R + .045), p(a0, R) + f_*.035, p(a1, R) - f_*.035], 'r%d' % ((j//6 + i*2) % 6), bn, 'Ring')
