"""Two-legged bodies: knights, golems, titans, robots, skeletons, kings, apes."""
from roster_kit import *

def biped(m, o):
    b = o.get('bulk', 1.0); lg = o.get('legs', 1.0); am = o.get('arms', 1.0); th = o.get('thick', 1.0)
    torso = o.get('torso', 'plate'); head = o.get('head', 'helm'); sh = o.get('shoulders', 'pauldron')
    robe = torso == 'robe'; bones_only = torso == 'ribs'
    hh = 1.5 * lg; sy = hh + 1.12; ny = hh + 1.36; hp = v(0, hh + 1.52, o.get('headfwd', 0.04))
    sx = 0.62 * b + 0.06
    m.bone('Root', None, (0, hh, 0)); m.bone('Body', 'Root', (0, hh + .1, 0), (0, hh + .6, 0))
    m.bone('Chest', 'Body', (0, hh + .66, 0), (0, ny, 0)); m.bone('Neck', 'Chest', (0, ny, 0), hp)
    m.bone('Head', 'Neck', hp, hp + v(0, .1, .6))
    limbmat = 'bone' if bones_only else o.get('limbmat', 'skin'); jm = o.get('jointmat', 'trim')
    hands = {}
    for side, s in (('L', 1), ('R', -1)):
        S = v(s * sx, sy, 0); E = v(s * (sx + .2 * am), sy - .68 * am, -.04); W = v(s * (sx + .26 * am), sy - 1.3 * am, .14)
        H = W + v(s * .02, -.22, .06); hands[side] = H
        m.bone('ArmU_' + side, 'Chest', S, E); m.bone('ArmL_' + side, 'ArmU_' + side, E, W); m.bone('Hand_' + side, 'ArmL_' + side, W, H)
        t = th * (0.35 if bones_only else 1)
        fk = o.get('forearm', 1.0)
        limb(m, [S, E, W], [.2*t*b**.5, .15*t*b**.5, .14*t*fk*b**.5], ['ArmU_' + side, 'ArmL_' + side], limbmat, joints=jm, plates=None if bones_only or torso in ('rock', 'robe') else 'plate', out=(s, 0, .5))
        if not bones_only and torso not in ('rock', 'robe'):
            seg(m, lerp(E, W, .3), lerp(E, W, .95), .19*t*fk*b**.5, .16*t*fk*b**.5, 'plate', 'ArmL_' + side, 'ArmPlate', 8)
            m.ring(lerp(E, W, .92), W - E, .165*t*fk*b**.5, .028, 'trim', 'ArmL_' + side, 'ArmPlate', seg=10, sides=4)
        fist = o.get('fist', 1.0) * (0.6 if bones_only else 1) * b**.4
        if o.get('rockfist') or torso == 'rock':
            m.rock(H, .27*fist, o.get('fistmat', 'skin'), 'Hand_' + side, 'Fist', n=16, jit=.16)
            for i in (-1, 0, 1): m.gem(H + v(i*.13*fist, .02, .24*fist), .055*fist, 'glow', 'Hand_' + side, 'Fist')
        else:
            m.box(H, (.14*fist, .17*fist, .15*fist), o.get('fistmat', 'plate' if not bones_only else 'bone'), 'Hand_' + side, 'Fist', bevel=.35)
            for i in (-1, 0, 1):
                seg(m, H + v(i*.085*fist, -.08*fist, .14*fist), H + v(i*.09*fist, -.27*fist, .16*fist), .04*fist, .025*fist, 'dark' if not bones_only else 'bone', 'Hand_' + side, 'Fist', 4)
        if o.get('clawhands'): claws(m, H + v(0, -.15, .1), (0, -.5, .8), .2, 'glow', 'Hand_' + side)
    for side, s in (('L', 1), ('R', -1)):
        H = v(s * .29 * b, hh, 0); K = v(s * .36 * b, hh * .53, .08); A = v(s * .39 * b, .24, -.04); T = v(s * .41 * b, .08, .34)
        m.bone('Thigh_' + side, 'Root', H, K); m.bone('Shin_' + side, 'Thigh_' + side, K, A); m.bone('Foot_' + side, 'Shin_' + side, A, T)
        if robe: continue
        t = th * (0.38 if bones_only else 1) * b**.5
        limb(m, [H, K, A], [.25*t, .17*t, .14*t], ['Thigh_' + side, 'Shin_' + side], limbmat, joints=jm, plates=None if bones_only or torso == 'rock' else 'plate', out=(s*.2, 0, 1))
        if not bones_only and torso != 'rock':
            seg(m, lerp(K, A, .18), lerp(K, A, .96), .2*t, .17*t, 'plate', 'Shin_' + side, 'LegPlate', 8)
            m.cone(K + v(0, -.02, .16*t), K + v(0, .2, .34*t), .11*t, 'trim', 'Shin_' + side, 'LegPlate', 4)
        fm = 'bone' if bones_only else o.get('fistmat', 'plate') if torso != 'rock' else 'skin2'
        m.box(A + v(0, -.14, .1), (.19*t/th**.3, .11, .3), fm, 'Foot_' + side, 'Foot', bevel=.35)
        m.box(A + v(0, -.19, .36), (.16*t/th**.3, .065, .1), 'trim', 'Foot_' + side, 'Foot', bevel=.3)

    # ----- torso -----
    cy = hh + .9
    if torso in ('plate', 'mech'):
        m.hull([(x*b, y + hh, z) for x, y, z in [(.62,1.22,.1),(-.62,1.22,.1),(.46,.72,.34),(-.46,.72,.34),(.5,1.15,.36),(-.5,1.15,.36),(.56,1.18,-.28),(-.56,1.18,-.28),(.36,.62,-.22),(-.36,.62,-.22),(0,1.36,0),(0,.98,.48)]], 'plate', 'Chest', 'Torso')
        m.hull([(x*b, y + hh, z) for x, y, z in [(.32,.7,.18),(-.32,.7,.18),(.28,.16,.2),(-.28,.16,.2),(.28,.68,-.18),(-.28,.68,-.18),(.24,.14,-.16),(-.24,.14,-.16)]], 'dark' if torso == 'mech' else 'skin', 'Body', 'Torso')
        m.hull([(x*b, y + hh, z) for x, y, z in [(.38,.2,.24),(-.38,.2,.24),(.42,-.12,.16),(-.42,-.12,.16),(.34,.18,-.2),(-.34,.18,-.2),(0,-.3,.12),(0,-.2,-.14)]], 'plate', 'Root', 'Hips')
        for i in range(3):
            m.plate((0, hh + .58 - i*.17, .215), (0, 0, 1), (0, -1, 0), .2, (.5 - i*.06)*b, .05, 'trim' if i == 0 else 'plate', 'Body', 'AbPlate', 'shield')
        for s in (1, -1):
            m.plate((s*.27*b, hh + 1.0, .4), (s*.18, .1, 1), (s*.4, -1, 0), .46, .36*b, .07, 'plate', 'Chest', 'ChestPlate', 'shield')
            m.plate((s*.26*b, hh - .06, .22), (s*.3, 0, 1), (0, -1, 0), .46, .3*b, .05, 'trim', 'Root', 'HipPlate', 'point')
            m.plate((s*.44*b, hh - .02, 0), (s, 0, 0), (0, -1, 0), .48, .34, .06, 'plate', 'Root', 'HipPlate', 'point')
        core = o.get('core', True)
        if core:
            m.gem((0, hh + .98, .5), (.13, .17, .08), 'glow', 'Chest', 'Core', d=Z)
            m.ring((0, hh + .98, .48), Z, .19, .035, 'trim', 'Chest', 'Core', seg=12, sides=4)
        if torso == 'mech':
            for s in (1, -1):
                seg(m, (s*.2*b, hh + .2, -.22), (s*.44*b, hh + .9, -.3), .06, .06, 'trim', 'Body', 'Pipes', 6)
                m.box((s*.28*b, hh + 1.0, -.42), (.14, .3, .12), 'dark', 'Chest', 'Pack')
                m.gem((s*.28*b, hh + 1.0, -.56), (.07, .18, .04), 'glow', 'Chest', 'Pack', d=Z)
    elif torso == 'rock':
        R = m.R
        m.rock((0, hh + 1.02, 0), (.7*b, .5, .46), 'skin', 'Chest', 'Torso', n=26, jit=.14)
        m.rock((0, hh + .5, .02), (.42*b, .3, .32), 'skin2', 'Body', 'Torso', n=16, jit=.14)
        m.rock((0, hh + .06, 0), (.46*b, .28, .34), 'skin', 'Root', 'Hips', n=16, jit=.14)
        for s in (1, -1):
            m.rock((s*.34*b, hh + 1.12, .26), (.3*b, .26, .22), 'plate', 'Chest', 'TorsoPlate', n=14, jit=.16)
            for bn, A0, B0, r in (('ArmU_', (s*sx, sy, 0), (s*(sx+.2*am), sy-.68*am, -.04), .2), ('ArmL_', (s*(sx+.2*am), sy-.68*am, -.04), (s*(sx+.26*am), sy-1.3*am, .14), .25), ('Thigh_', (s*.29*b, hh, 0), (s*.36*b, hh*.53, .08), .25), ('Shin_', (s*.36*b, hh*.53, .08), (s*.39*b, .24, -.04), .23)):
                m.rock(lerp(v(A0), v(B0), .55) + v(s*.06, 0, .03), r*th, 'plate' if bn in ('ArmL_', 'Shin_') else 'skin2', bn + ('L' if s > 0 else 'R'), 'LimbRock', n=12, jit=.2)
        m.gem((0, hh + .9, .48), (.16, .2, .1), 'glow', 'Chest', 'Core', d=Z)
        for i in range(7):   # glowing cracks
            a = i * 2.4; p = v(math.cos(a)*.34*b*(.5+R.random()*.5), hh + 1.0 + math.sin(a)*.3, .43)
            q = p + v(R.uniform(-.22, .22), R.uniform(-.22, .22), -.02)
            seg(m, p, q, .022, .008, 'glow', 'Chest', 'Cracks', 4)
    elif torso == 'ribs':
        for i, (y, bn) in enumerate(((.08, 'Root'), (.34, 'Body'), (.56, 'Body'), (.8, 'Chest'), (1.02, 'Chest'), (1.24, 'Chest'))):
            m.rock((0, hh + y, -.14), .085, 'bone', bn, 'Spine', n=10, jit=.05)
        for i, y in enumerate((.72, .88, 1.04, 1.19)):
            w = (.4 + .07*i)*b
            for s in (1, -1):
                m.loft([(0, hh + y + .03, -.17), (s*w, hh + y, -.06), (s*w*.92, hh + y - .09, .2), (s*.07, hh + y - .12, .3)], [.05, .042, .036, .025], 'Chest', 'bone', 'Ribs', sides=5, per=3)
        seg(m, (0, hh + .55, .29), (0, hh + 1.14, .31), .05, .07, 'bone', 'Chest', 'Ribs', 5)
        m.hull([(x*b, y + hh, z) for x, y, z in [(.34,.16,0),(-.34,.16,0),(.24,-.14,.06),(-.24,-.14,.06),(0,-.08,-.18),(0,.1,.16)]], 'bone', 'Root', 'Hips')
        for s in (1, -1): seg(m, (0, hh + 1.22, 0), (s*sx, sy, 0), .05, .06, 'bone', 'Chest', 'Ribs', 5)
        m.gem((0, hh + .9, .04), (.15, .22, .13), 'glow', 'Chest', 'Core')
    elif torso == 'robe':
        m.loft([(0, hh - 1.3*lg + .02, 0), (0, hh - .5, 0), (0, hh + .2, 0)], [.82*b, .5*b, .3*b], 'Root', 'skin', 'Robe', sides=10, caps=False)
        m.loft([(0, hh + .15, 0), (0, hh + .75, .02), (0, hh + 1.25, 0)], [(.3*b, .24), (.5*b, .32), (.4*b, .24)], ['Body', 'Chest', 'Chest'], 'skin', 'Torso', sides=10)
        for i in range(10):
            a = TAU*i/10; d = v(math.sin(a), 0, math.cos(a))
            m.plate(d*.76*b + v(0, hh - 1.3*lg + .26, 0), d + v(0, .35, 0), (0, -1, 0), .34, .34*b, .03, 'trim', 'Root', 'RobePlate', 'point')
        m.ring((0, hh + .18, 0), Y, .32*b, .055, 'trim', 'Root', 'Belt', seg=14, sides=5)
        m.plate((0, hh - .2, .5*b), (0, .3, 1), (0, -1, 0), .9, .26, .04, 'plate', 'Root', 'Tabard', 'point')
        m.gem((0, hh + .95, .36), (.11, .15, .07), 'glow', 'Chest', 'Core', d=Z)
        m.ring((0, hh + 1.24, 0), (0, 1, .25), .24, .07, 'trim', 'Chest', 'Collar', seg=14, sides=5)
    if o.get('belly'):
        m.gem((0, hh + .42, .24), (.12, .12, .08), 'glow', 'Body', 'Core', d=Z)

    # ----- shoulders -----
    for side, s in (('L', 1), ('R', -1)):
        S = v(s * (sx + .02), sy + .08, 0); bn = 'ArmU_' + side; k = o.get('shk', 1.0) * b**.5
        if sh == 'pauldron':
            m.rock(S, (.32*k, .23*k, .3*k), 'plate', bn, 'Shoulder', n=18, jit=.03)
            for j, (dy, w) in enumerate(((-.02, .46), (-.2, .4))):
                m.plate(S + v(s*(.24*k - j*.02), dy, 0), (s, .55 - .25*j, 0), (s*.3, -1, 0), w*k, .52*k, .06, 'trim' if j else 'plate', bn, 'ShoulderPlate', 'shield')
            m.cone(S + v(s*.16, .12, 0), S + v(s*.46*k, .42*k, 0), .1*k, 'trim', bn, 'Shoulder', 4)
            m.gem(S + v(s*.3*k, .02, .2*k), .065*k, 'glow', bn, 'Shoulder', d=Z)
        elif sh == 'spike':
            m.rock(S, .25*k, 'plate', bn, 'Shoulder', n=14, jit=.06)
            for dz, ln, dy in ((0, .62, .75), (.2, .44, .45), (-.2, .46, .5)):
                m.cone(S + v(0, .06, dz*k), S + v(s*ln*k*.7, ln*k*dy + .1, dz*k*1.8), .11*k, 'trim', bn, 'ShoulderSpine', 4)
        elif sh == 'rock':
            m.rock(S + v(s*.06, .06, 0), (.42*k, .34*k, .38*k), 'skin', bn, 'Shoulder', n=20, jit=.2)
            m.rock(S + v(s*.2, .3, -.04), .18*k, 'plate', bn, 'Shoulder', n=10, jit=.2)
        elif sh == 'crystal':
            m.rock(S, .26*k, 'skin', bn, 'Shoulder', n=12, jit=.1)
            cluster(m, S + v(s*.04, .1, 0), (s*.6, 1, -.1), 5, .72*k, .11*k, 'glow', bn, 'ShoulderCrystal', .6)
        elif sh == 'orb':
            m.rock(S, .24*k, 'plate', bn, 'Shoulder', n=16, jit=.02)
            m.ring(S, (s, .4, 0), .27*k, .04, 'trim', bn, 'Shoulder', seg=12, sides=4)

    headparts(m, head, hp, o)
    H = hands['R']
    if o.get('weapon'):
        m.bone('Weapon', 'Hand_R', H, H + v(0, 1, .6))
        weapon(m, o['weapon'], H, 'Weapon', o.get('wk', 1.0))
        if o.get('dual'):
            m.bone('Weapon_L', 'Hand_L', hands['L'], hands['L'] + v(0, 1, .6)); weapon(m, o['weapon'], hands['L'], 'Weapon_L', o.get('wk', 1.0))
    if o.get('shield'):
        m.bone('Shield', 'ArmL_L', hands['L'], hands['L'] + v(0, 0, .5))
        shield(m, hands['L'] + v(.18, .18, .26), 'Shield', o['shield'])
    if o.get('cape'):
        top = hh + 1.24
        m.bone('Cape1', 'Chest', (0, top, -.36), (0, hh + .4, -.6)); m.bone('Cape2', 'Cape1', (0, hh + .4, -.6), (0, .2, -.95))
        rows = []; sks = []
        for i, (y, z, w, bn) in enumerate(((top, -.36, .52, 'Chest'), (hh + .85, -.48, .62, 'Cape1'), (hh + .4, -.6, .72, 'Cape1'), (hh*.55, -.72, .82, 'Cape2'), (.3, -.92, .96, 'Cape2'))):
            rows.append([v(x*w*b, y - (0.12 if i == 4 and j % 2 else 0), z - .09*(j % 2)) for j, x in enumerate((-1, -.66, -.33, 0, .33, .66, 1))]); sks.append(bn)
        m.mat('cape', o['cape'], 'body', m=0.15, r=0.55)
        m.sheet(rows, 'cape', sks, 'CapeMembrane')
        for s in (1, -1): m.gem((s*.44*b, top + .04, -.24), .09, 'trim', 'Chest', 'Clasp')
    if o.get('wings'):
        wings(m, o['wings'], .2, hh + 1.05, -.36, o.get('span', 2.3), 'Chest', mat='plate', mem='trim', up=o.get('wup', .7))
    if o.get('tail'):
        prev = 'Root'; p = v(0, hh - .05, -.2)
        for i in range(5):
            q = p + v(0, -.16 + i*.1, -.38); nm = 'Tail%d' % (i + 1); m.bone(nm, prev, p, q)
            seg(m, p, q, .15 - i*.022, .13 - i*.022, o.get('limbmat', 'skin'), nm, 'Tail', 6); joint(m, p, .13 - i*.02, 'trim', nm, 'Tail'); p, prev = q, nm
        m.gem(p, .14, 'glow', prev, 'Tail')
    return dict(hh=hh, sx=sx, sy=sy, hp=hp, hands=hands)

def headparts(m, kind, hp, o):
    k = o.get('hk', 1.0); c = v(hp) + v(0, .26*k, .02)
    seg(m, v(hp) - v(0, .2, 0), c, .15, .13, 'dark' if kind != 'skull' else 'bone', 'Neck', 'NeckPiece', 8)
    def H(pts): return [c + v(p)*k for p in pts]
    def both(pts): return H(pts) + H([(-x, y, z) for x, y, z in pts])
    if kind in ('helm', 'greathelm'):
        m.hull(both([(.26,.1,.22),(.3,-.2,.18),(.18,-.3,.24),(.24,.24,.06),(.28,.04,-.26),(.2,-.22,-.24),(0,.36,0),(0,-.3,.34),(0,.08,.36)]), 'plate', 'Head', 'Helm')
        for s in (1, -1):
            m.hull(H([(s*.03,.06,.37),(s*.25,.11,.25),(s*.25,.04,.26),(s*.04,-.01,.37),(s*.12,.05,.3)]), 'eye', 'Head', 'Visor')
            m.plate(c + v(s*.29, -.02, 0)*k, (s, 0, .1), (-.0, .3, -1), .42*k, .2*k, .04, 'trim', 'Head', 'HelmPlate', 'blade')
        m.hull(H([(0,.44,.1),(0,.3,.34),(.04,.3,0),(-.04,.3,0),(0,.62,-.3),(0,.24,-.32)]), 'trim', 'Head', 'Crest')
        if kind == 'greathelm':
            for s in (1, -1): m.horn(c + v(s*.24, .12, 0)*k, c + v(s*.66, .26, -.02)*k, c + v(s*.6, .74, .14)*k, .1*k, 'bone', 'Head', 'Horn', ridge=.1)
    elif kind == 'visor':
        m.box(c, (.27*k, .24*k, .26*k), 'plate', 'Head', 'Helm', bevel=.45)
        m.box(c + v(0, .03, .25)*k, (.23*k, .055*k, .045*k), 'glow', 'Head', 'Visor')
        m.box(c + v(0, -.17, .17)*k, (.17*k, .08*k, .12*k), 'dark', 'Head', 'Chin')
        for s in (1, -1):
            m.ring(c + v(s*.29, 0, 0)*k, X, .11*k, .035*k, 'trim', 'Head', 'Ear', seg=10, sides=4)
            m.cone(c + v(s*.3, .05, -.02)*k, c + v(s*.38, .56, -.2)*k, .045*k, 'trim', 'Head', 'Antenna', 4)
            m.gem(c + v(s*.38, .58, -.21)*k, .04*k, 'glow', 'Head', 'Antenna')
    elif kind == 'assassin':
        m.hull(both([(.22,.12,.2),(.24,-.1,.2),(.1,-.3,.28),(.2,.28,-.02),(.22,0,-.24),(0,.36,.02),(0,-.14,.4)]), 'plate', 'Head', 'Helm')
        m.hull(H([(-.22,.07,.25),(.22,.07,.25),(0,.02,.38),(0,.1,.33),(0,-.02,.3)]), 'eye', 'Head', 'Visor')
        for s in (1, -1): m.plate(c + v(s*.2, .2, -.18)*k, (s, .4, 0), (s*.2, .5, -1), .6*k, .18*k, .035, 'trim', 'Head', 'HelmPlate', 'blade')
    elif kind == 'skull':
        m.hull(both([(.22,.18,.18),(.26,.02,.1),(.2,-.12,.24),(.14,.34,-.02),(.22,.1,-.24),(.12,-.14,-.14),(0,.4,.02),(.1,.2,.28)]), 'bone', 'Head', 'Skull')
        m.hull(both([(.12,-.1,.26),(.06,-.2,.3),(.16,-.12,.12)]), 'bone', 'Head', 'Skull')
        for s in (1, -1):
            m.gem(c + v(s*.11, .05, .24)*k, (.085*k, .075*k, .05*k), 'dark', 'Head', 'Socket', d=Z)
            m.gem(c + v(s*.11, .05, .285)*k, .042*k, 'eye', 'Head', 'Socket', d=Z)
        m.bone('Jaw', 'Head', c + v(0, -.12, 0)*k, c + v(0, -.28, .3)*k)
        m.hull(both([(.17,-.19,.06),(.14,-.3,.14),(.09,-.24,.28),(.05,-.34,.27),(.0,-.25,.3)]), 'bone', 'Jaw', 'Jaw')
        for i in range(-3, 4): m.cone(c + v(i*.038, -.17, .27)*k, c + v(i*.038, -.245, .28)*k, .017*k, 'bone', 'Head', 'Teeth', 4)
    elif kind == 'crystal':
        m.hull(H([(0,.46,0),(0,-.3,.06),(.3,.04,0),(-.3,.04,0),(0,.02,.32),(0,.02,-.28),(.16,.24,.16),(-.16,.24,.16)]), o.get('headmat', 'plate'), 'Head', 'Helm')
        eyes(m, c + v(0, .03, .27)*k, .11*k, .06*k, 'Head')
        cluster(m, c + v(0, .28, -.05)*k, (0, 1, -.35), 3, .46*k, .07*k, 'glow', 'Head', 'HeadCrystal')
    elif kind == 'rock':
        m.rock(c, (.29*k, .26*k, .27*k), 'skin', 'Head', 'Helm', n=18, jit=.14)
        m.rock(c + v(0, .1, .2)*k, (.3*k, .09*k, .1*k), 'plate', 'Head', 'Brow', n=12, jit=.1)
        eyes(m, c + v(0, -.01, .27)*k, .12*k, .065*k, 'Head')
        m.rock(c + v(0, -.2, .12)*k, (.21*k, .1*k, .16*k), 'skin2', 'Head', 'Chin', n=10, jit=.12)
    elif kind in ('king', 'face', 'scholar'):
        skin = 'skin' if kind != 'king' else 'trim'
        m.hull(both([(.19,.16,.17),(.21,-.04,.19),(.12,-.24,.2),(.16,.3,-.02),(.2,.02,-.2),(0,.32,.08),(0,-.28,.26),(0,.06,.3)]), skin, 'Head', 'Face')
        m.hull(H([(0,.06,.29),(0,-.07,.38),(.045,-.08,.28),(-.045,-.08,.28)]), 'skin2', 'Head', 'Nose')
        for s in (1, -1):
            m.hull(H([(s*.04,.05,.3),(s*.16,.09,.26),(s*.15,.035,.27),(s*.06,.02,.3)]), 'eye', 'Head', 'Eye')
            m.hull(H([(s*.02,.09,.31),(s*.19,.17,.25),(s*.19,.12,.25),(s*.03,.065,.3)]), 'dark', 'Head', 'Brow')
        if o.get('beard', True):
            for i, x in enumerate((-.13, -.065, 0, .065, .13)):
                m.cone(c + v(x, -.14, .2)*k, c + v(x*1.3, -.62 + abs(x), .24)*k, .075*k, o.get('beardmat', 'bone'), 'Head', 'Beard', 5)
        if kind == 'scholar':
            for s in (1, -1): m.ring(c + v(s*.1, .045, .32)*k, Z, .07*k, .012*k, 'trim', 'Head', 'Glasses', seg=10, sides=4)
    elif kind == 'hood':
        m.hull(both([(.34,.2,.2),(.36,-.24,.14),(.24,.4,-.1),(.3,-.1,-.3),(0,.5,.08),(0,.36,-.36),(0,-.3,-.32)]), 'skin2', 'Head', 'Hood')
        m.hull(both([(.22,.14,.23),(.2,-.2,.21),(0,.3,.24),(0,-.24,.25),(0,0,.1)]), 'dark', 'Head', 'Face')
        eyes(m, c + v(0, .0, .25)*k, .1*k, .065*k, 'Head')
        for i in range(9):
            a = math.pi*(i/8)*1.25 - .4; d = v(math.cos(a)*.3, math.sin(a)*.34, .2)
            m.cone(c + d*k, c + d*k*1.06 + v(0, 0, .08), .04*k, 'trim', 'Head', 'HoodTrim', 4)
    elif kind == 'wizard':
        headparts(m, 'face', hp, o)
        m.ring(c + v(0, .22, -.02)*k, Y, .36*k, .055*k, 'trim', 'Head', 'Hat', seg=14, sides=4)
        m.loft([c + v(0,.2,-.02)*k, c + v(0,.56,-.06)*k, c + v(.04,.88,-.2)*k, c + v(.12,1.04,-.46)*k], [.3*k, .17*k, .09*k, .015*k], 'Head', 'skin2', 'Hat', sides=8, per=2)
        m.gem(c + v(0, .34, .27)*k, .065*k, 'glow', 'Head', 'Hat', d=Z)
    elif kind in ('ape', 'bear'):
        m.rock(c, (.32*k, .28*k, .28*k), 'skin', 'Head', 'Helm', n=20, jit=.05)
        m.hull(both([(.2,-.02,.22),(.17,-.24,.24),(.11,-.04,.46),(.1,-.19,.46),(0,.02,.42)]), 'skin2', 'Head', 'Muzzle')
        m.gem(c + v(0, -.04, .47)*k, (.075*k, .05*k, .05*k), 'dark', 'Head', 'Nose', d=Z)
        eyes(m, c + v(0, .08, .27)*k, .115*k, .058*k, 'Head')
        m.hull(both([(.3,.15,.22),(.27,.22,.18),(.02,.13,.31),(.02,.2,.28)]), 'plate', 'Head', 'Brow')
        for s in (1, -1):
            if kind == 'bear': m.rock(c + v(s*.24, .25, -.04)*k, .11*k, 'skin', 'Head', 'Ear', n=12, jit=.04)
            else:
                m.ring(c + v(s*.34, .02, -.02)*k, X, .09*k, .045*k, 'skin2', 'Head', 'Ear', seg=10, sides=4)
        m.bone('Jaw', 'Head', c + v(0, -.14, .06)*k, c + v(0, -.3, .4)*k)
        m.hull(both([(.15,-.22,.14),(.1,-.24,.4),(.09,-.34,.34),(0,-.36,.16)]), 'skin2', 'Jaw', 'Jaw')
        for s in (1, -1):
            m.cone(c + v(s*.08, -.17, .43)*k, c + v(s*.085, -.31, .45)*k, .028*k, 'bone', 'Head', 'Teeth', 4)
            m.cone(c + v(s*.065, -.25, .39)*k, c + v(s*.07, -.12, .41)*k, .022*k, 'bone', 'Jaw', 'Teeth', 4)
    elif kind == 'demon':
        m.beast_head('Neck', c + v(0, -.04, -.18), (0, -.12, 1), .42*k, dict(skin='skin', plate='plate', horn='trim', eye='eye', mouth='glow', tooth='bone'), horns=None, tongue=False, snout=.6, width=1.15)
        for s in (1, -1):
            m.horn(c + v(s*.18, .14, -.04)*k, c + v(s*.62, .36, -.1)*k, c + v(s*.5, .86, .2)*k, .12*k, 'trim', 'Head', 'Horn', ridge=.14, segs=8)
    if o.get('crown'):
        top = .3 if kind not in ('helm', 'greathelm', 'visor') else .36
        crown(m, c + v(0, top, -.02)*k, .22*k, .16*k, o['crown'], 'glow', 'Head', n=o.get('crownn', 7))
    if o.get('halo'):
        m.bone('Orbit2', 'Head', c + v(0, .62, -.1)*k, c + v(0, 1.0, -.1)*k)
        m.ring(c + v(0, .62, -.1)*k, (0, 1, .25), .4*k, .035*k, 'glow', 'Orbit2', 'Halo', seg=22, sides=5)
