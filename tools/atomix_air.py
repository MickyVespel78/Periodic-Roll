"""Winged Atomix: qilin, tortoise, eagle, rooster, vulture, bat."""
from atomix_kit import *
from atomix_land import limb, claws

def wing(m, sx, root, joints, parent, bonemat, cover, flight, tip=None, n=(9, 8, 8), length=(1.0, 1.0, 1.0), width=.55, back=(0, -.12, -1), torn=0.0, armor=None, spread=1.0):
    """bird wing: three arm bones, long flight feathers below two rows of coverts.
    joints = shoulder, elbow, wrist, tip. flight / cover: material names or f(seg, i)"""
    S = 'L' if sx > 0 else 'R'; J = [v(p) for p in joints]; names = ['W%d_%s' % (i, S) for i in (1, 2, 3)]; par = parent
    for i, nm in enumerate(names): m.bone(nm, par, J[i], J[i+1]); par = nm
    R = m.R
    for seg, nm in enumerate(names):
        a, b = J[seg], J[seg+1]; prev = names[seg-1] if seg else None
        m.loft([a, lerp(a, b, .5), b], [.2 - seg*.04, .17 - seg*.035, .13 - seg*.03], [(nm, prev, .5) if prev else nm, nm, nm], bonemat, 'Wing', sides=6)
        if armor: m.plate(lerp(a, b, .5) + v(0, .2 - seg*.04, 0), Y, nz(b - a), np.linalg.norm(b - a) * .7, .36, .09, armor, nm, 'Wing', 'shield')
        cnt = n[seg]
        for i in range(cnt):
            f = (i + .5) / cnt; base = lerp(a, b, f); g = (seg + f) / 3.0     # 0 shoulder .. 1 tip
            bk = nz(v(back)); out = v(sx, 0, 0)
            d = nz(bk * (1 - g ** 1.5 * spread) + out * g ** 1.5 * spread + v(0, -.04, 0))
            sk = nm if f < .8 or seg == 2 else (nm, names[seg+1], (f - .8) * 2.5)
            ln = length[seg] * (1.35 + 1.7 * math.sin(min(1, g * .92) * math.pi * .62)) * (1 - .12 * (i % 2))
            if torn and R.random() < torn: ln *= R.uniform(.25, .6)
            col = flight(seg, i) if callable(flight) else flight
            if not (torn and R.random() < torn * .45):
                m.feather(base + v(0, -.02 - .006 * i, -.04), d, Y, ln, width, col, sk, 'Feather', .035)
                if tip and not torn: m.feather(base + d * ln * .8 + v(0, .01, 0), d, Y, ln * .34, width * .5, tip, sk, 'Feather', .03)
            for row, (scale, lift) in enumerate(((.55, .07), (.3, .13))):
                cm = cover(seg, i, row) if callable(cover) else cover
                m.feather(base + v(0, lift + .004 * i, .06 - .02 * row), d, Y, ln * scale, width * (1.0 - .12 * row), cm, sk, 'Feather', .035)
    return names

def bird_leg(m, sx, parent, hip, knee, ank, toe, thigh, shin, claw, r=(.45, .2, .12), joint=None, spur=False, armor=None):
    S = 'L' if sx > 0 else 'R'; t, s_, f = 'Thigh_' + S, 'Shin_' + S, 'Foot_' + S
    hip, knee, ank, toe = v(hip), v(knee), v(ank), v(toe)
    m.bone(t, parent, hip, knee); m.bone(s_, t, knee, ank); m.bone(f, s_, ank, toe)
    m.loft([hip, lerp(hip, knee, .5), knee], [r[0], r[0] * .85, r[1] * 1.2], t, thigh, 'Legs', sides=7)
    limb(m, [s_], [knee, ank], [r[1], r[2]], shin, joint=None, armor=armor)
    m.rock(knee, r[1] * 1.15, joint or shin, (s_, t, .5), 'Legs', 9, .08); m.rock(ank, r[2] * 1.5, joint or shin, (f, s_, .5), 'Legs', 9, .08)
    for d in (v(0, 0, 1), v(.62 * sx, 0, .75), v(-.62 * sx, 0, .75), v(0, 0, -1)):
        d = nz(d); ln = .62 if d[2] > 0 else .42; base = toe + d * ln + v(0, -toe[1] + .12, 0)
        m.loft([ank, lerp(ank, base, .7) + v(0, .1, 0), base], [r[2], r[2] * .85, r[2] * .7], f, shin, 'Legs', sides=5)
        m.horn(base, base + d * .24 + v(0, .1, 0), base + d * .38 + v(0, -.12, 0), r[2] * .85, claw, f, 'Claws', 4, 4)
    if spur: m.horn(ank + v(0, .3, -.1), ank + v(0, .35, -.55), ank + v(0, .7, -.75), .08, claw, s_, 'Claws', 4, 4)

# ------------------------------------------------------------------ bald eagle with the flag on its wings (americium)
def eagle():
    m = Model('eagle', 23); R = m.R
    brown = m.mat('BronzeFeather', '#43280f', 'body', .4, .45); brown2 = m.mat('UmberFeather', '#66421d', 'body', .4, .42); dk = m.mat('Under', '#22150a', 'body', .3, .55)
    white = m.mat('WhiteFeather', '#f4f4f2', 'mane', .1, .5); shade = m.mat('PearlShade', '#cfd4de', 'mane', .15, .45)
    gold = m.mat('Gold', '#f0ae18', 'horn', .75, .28); gold2 = m.mat('DeepGold', '#c4800a', 'horn', .8, .3); claw = m.mat('Talon', '#15100c', 'horn', .6, .25)
    red = m.mat('FlagRed', '#c4182c', 'belly', .25, .4, '#c4182c', .12); blue = m.mat('FlagBlue', '#17327a', 'belly', .3, .4, '#17327a', .15); stud = m.mat('FlagWhite', '#ffffff', 'belly', .1, .35, '#ffffff', .3)
    striped = m.mat('FlagPale', '#f2f2f6', 'belly', .15, .4)
    charge = m.glow('Charge', '#5fe0ff', 2.0); eye = m.glow('Eye', '#ffd21a', 3, 'eye'); pupil = m.mat('Pupil', '#06040a', 'accent', 0, .2)
    m.bone('Root', None, (0, 0, 0)); m.bone('Body1', 'Root', (0, 2.2, -.5), (0, 2.6, .3)); m.bone('Body2', 'Body1', (0, 2.7, .3), (0, 3.2, 1.0))
    m.bone('Neck', 'Body2', (0, 3.25, 1.05), (0, 3.95, 1.55))
    path = [(0, 1.9, -1.55), (0, 2.12, -.8), (0, 2.55, .1), (0, 3.02, .8), (0, 3.4, 1.15)]
    surf = m.loft(path, [(.26, .24), (.66, .68), (.94, 1.06), (.72, .82), (.42, .46)], lambda u: seg_skin(['Body1', 'Body1', 'Body2', 'Body2'], u), dk, sides=12, per=4)
    for i in range(11):                       # overlapping contour feathers, small on the chest, long on the back
        u = .05 + i * .085
        for k in range(13):
            a = TAU * (k + (i % 2) * .5) / 13
            p, n, t, sk = surf(u, a); s_ = .3 + .26 * math.sin(math.pi * min(1, u))
            m.plate(p, n, -t, s_ * 1.55, s_ * .8, .045, brown if (i * 3 + k) % 4 else brown2, sk, 'Body', 'blade', .08)
    # head and neck in white, with a ragged collar falling over the chest
    nsurf = m.loft([(0, 3.1, .9), (0, 3.55, 1.34), (0, 3.95, 1.6), (0, 4.14, 1.72)], [(.56, .62), (.37, .4), (.32, .33), (.3, .31)], ['Body2', 'Neck', 'Neck', 'Neck'], white, 'Head', sides=10, per=3)
    for row in range(4):
        for i in range(13):
            a = TAU * (i + row * .5) / 13; p, n, t, sk = nsurf(.74 - row * .2, a)
            m.plate(p, n, -t - Y * .15, .46 + row * .08, .19, .038, white if (i + row) % 3 else shade, sk, 'Head', 'blade', .07)
    for i in range(16):
        a = TAU * i / 16; d = v(math.sin(a), math.cos(a), 0); p, n, t, sk = nsurf(.14, a)
        ln = R.uniform(.62, .95) * (1.2 if math.cos(a) < 0 else .8)
        m.feather(p, (d[0] * .5, -.75 + d[1] * .25, -.55), n, ln, .22, white if i % 3 else shade, 'Neck', 'Feather', .028)
    m.bone('Head', 'Neck', (0, 4.02, 1.68), (0, 4.05, 2.5)); m.bone('Jaw', 'Head', (0, 3.9, 1.98), (0, 3.74, 2.6))
    both = lambda pts: pts + [(-x, y, z) for x, y, z in pts]
    m.hull(both([(.3, 4.34, 1.62), (.4, 4.0, 1.56), (.28, 3.8, 1.76), (.35, 4.24, 2.12), (.26, 3.95, 2.34), (.13, 4.38, 2.24), (0, 4.48, 1.82)]), white, 'Head', 'Head')
    for i in range(9):
        x = (i - 4) * .085; m.feather((x, 4.36 - abs(x) * .42, 1.82), (x * .7, .2 - (i % 2) * .08, -1), Y, 1.05 - abs(x) * 1.3, .17, white, 'Head', 'Head', .028)
    # heavy hooked beak: cere, upper mandible with a ridge, lower mandible
    m.hull(both([(.21, 4.3, 2.18), (.19, 3.96, 2.3), (.15, 4.24, 2.52), (.13, 3.98, 2.56), (0, 4.4, 2.3), (0, 4.34, 2.55)]), gold2, 'Head', 'Horn')
    m.loft([(0, 4.17, 2.45), (0, 4.19, 2.78), (0, 4.07, 3.05), (0, 3.8, 3.14), (0, 3.6, 3.03)], [(.17, .22), (.14, .2), (.1, .16), (.055, .08), (.006, .006)], 'Head', gold, 'Horn', sides=6, per=3)
    m.hull(both([(.19, 3.95, 2.26), (.1, 3.92, 2.78), (.02, 3.92, 2.9), (.14, 3.77, 2.3), (.03, 3.79, 2.78)]), gold, 'Jaw', 'Horn')
    m.hull(both([(.12, 3.93, 2.2), (.03, 3.93, 2.7), (.1, 3.86, 2.2)]), claw, 'Jaw', 'Horn')
    for sx in (-1, 1):
        m.gem((sx*.33, 4.19, 2.14), (.06, .1, .11), eye, 'Head', 'Head', v(sx, 0, .35))
        m.gem((sx*.385, 4.19, 2.17), (.028, .05, .03), pupil, 'Head', 'Head', v(sx, 0, .35))
        m.hull([(sx*.2, 4.47, 1.9), (sx*.5, 4.28, 1.95), (sx*.42, 4.26, 2.42), (sx*.2, 4.36, 2.44), (sx*.4, 4.38, 1.62)], white, 'Head', 'Head')   # fierce brow
        m.hull([(sx*.43, 4.29, 2.02), (sx*.49, 4.27, 2.1), (sx*.41, 4.27, 2.38), (sx*.38, 4.31, 2.2)], claw, 'Head', 'Head')
    # wings: shoulder field in blue with white studs, red and white stripes, dark primaries
    for sx in (1, -1):
        joints = [(sx*.64, 3.08, .7), (sx*2.15, 3.95, .4), (sx*3.75, 4.3, .75), (sx*5.05, 4.75, .42)]
        names = wing(m, sx, None or joints[0], joints, 'Body2', brown,
             cover=lambda s, i, row: (blue if s == 0 else (red if i % 2 == 0 else striped) if s == 1 else (brown2 if (i + row) % 2 else brown)),
             flight=lambda s, i: (dk if s == 2 else (red if i % 2 == 0 else striped) if s == 1 else brown2), n=(10, 11, 11), length=(1.22, 1.36, 1.3), width=.68, back=(0, -.55, -1))
        for i in range(6):       # separated finger feathers at the wing tip
            base = v(joints[3]) + v(-sx * .1 * i, -.05 - .03 * i, -.05 * i); d = nz(v(sx * (1 - i * .09), .22 - i * .1, -i * .19))
            m.feather(base, d, v(0, 1, .5), 2.0 - i * .1, .28, dk, names[2], 'Feather', .045)
        for a_, b_, nm in zip(joints, joints[1:], names):
            a_, b_ = v(a_) + v(0, .19, .1), v(b_) + v(0, .17, .1); m.loft([a_, b_], [.042, .034], nm, charge, 'Feather', sides=4)
        for k in range(12):      # the star field, as small cut studs
            col, row = k % 4, k // 4
            p = lerp(v(joints[0]), v(joints[1]), .18 + col * .2 + (row % 2) * .08) + v(0, .26, -.2 - .25 * row)
            m.gem(p, (.07, .045, .07), stud, names[0], 'Feather')
        for i in range(7):       # scapulars hide the wing root
            m.feather((sx*(.45 + i*.09), 3.42 - i*.06, .85 - i*.17), (sx*.45, -.08, -1), (sx*.3, 1, 0), 1.25 - i*.04, .42, brown if i % 2 else brown2, 'Body2', 'Feather', .05)
        bird_leg(m, sx, 'Body1', (sx*.5, 2.0, -.3), (sx*.68, 1.42, .35), (sx*.66, .66, .12), (sx*.66, .14, .3), brown, gold, claw, (.5, .2, .14))
        for i in range(9):       # feathered trousers
            a = TAU * i / 9; p = v(sx*.66, 1.62, .18) + v(math.cos(a)*.3, 0, math.sin(a)*.3)
            m.feather(p, (math.cos(a)*.18, -1, math.sin(a)*.18 - .1), (math.cos(a), 0, math.sin(a)), R.uniform(.55, .82), .26, brown if i % 2 else brown2, 'Thigh_' + ('L' if sx > 0 else 'R'), 'Feather', .03)
    m.bone('TailB', 'Body1', (0, 2.0, -1.25), (0, 1.6, -3.0))
    for i in range(13):
        a = (i - 6) * .135; m.feather((math.sin(a) * .28, 2.02 - .009 * i, -1.3), (math.sin(a), -.18, -math.cos(a)), Y, 2.6 - .1 * abs(i - 6), .44, white if i % 4 else shade, 'TailB', 'Feather', .045)
    for i in range(7):
        a = (i - 3) * .2; m.feather((math.sin(a) * .22, 2.2, -1.1), (math.sin(a), -.1, -math.cos(a)), Y, 1.25, .36, brown if i % 2 else brown2, 'TailB', 'Feather', .045)
    m.export()

# ------------------------------------------------------------------ French rooster: beret and baguette (francium)
def rooster():
    m = Model('rooster', 29); R = m.R
    cream = m.mat('CreamFeather', '#f0e3c4', 'body', .05, .6); tan = m.mat('TanFeather', '#d9b678', 'body', .15, .5); dk = m.mat('Under', '#8a6a38', 'body', .1, .65)
    gold = m.mat('Gold', '#eda51c', 'mane', .7, .3); amber = m.mat('Amber', '#c8690f', 'mane', .55, .34); red = m.mat('CombRed', '#d0101f', 'accent', .15, .38, '#d0101f', .14)
    face = m.mat('FaceRed', '#a80d1a', 'accent', .1, .55)
    blue = m.mat('SickleBlue', '#1d46b0', 'fin', .75, .22); teal = m.mat('SickleTeal', '#0f6f8c', 'fin', .75, .22); ink = m.mat('SickleInk', '#111c4e', 'fin', .7, .26)
    beret = m.mat('BeretFelt', '#141b3a', 'accent', 0, .85); band = m.mat('BeretBand', '#05070f', 'accent', .1, .6)
    bb = m.mat('CockBlue', '#1747c9', 'accent', .2, .4); bw = m.mat('CockWhite', '#f4f6fb', 'accent', .1, .4); br = m.mat('CockRed', '#d51a2b', 'accent', .2, .4)
    crust = m.mat('Crust', '#b9722a', 'horn', 0, .55); crust2 = m.mat('CrustLight', '#d89a47', 'horn', 0, .5); crumb = m.mat('Crumb', '#f7e3ad', 'horn', 0, .7)
    beak = m.mat('Beak', '#f2b418', 'horn', .55, .3); leg = m.mat('LegGold', '#e59a12', 'horn', .5, .38); claw = m.mat('Claw', '#3a2410', 'horn', .4, .35)
    spark = m.glow('Francium', '#ff5fd0', 2.2); eye = m.glow('Eye', '#ff9a1a', 3, 'eye'); pupil = m.mat('Pupil', '#06040a', 'accent', 0, .2)
    m.bone('Root', None, (0, 0, 0)); m.bone('Body1', 'Root', (0, 2.2, -.6), (0, 2.35, .2)); m.bone('Body2', 'Body1', (0, 2.45, .2), (0, 2.95, .9))
    m.bone('Neck1', 'Body2', (0, 2.98, .9), (0, 3.68, 1.2)); m.bone('Neck2', 'Neck1', (0, 3.68, 1.2), (0, 4.3, 1.36))
    surf = m.loft([(0, 2.65, -1.35), (0, 2.18, -.72), (0, 2.25, .18), (0, 2.72, .8), (0, 3.1, 1.0)], [(.32, .4), (.82, .86), (1.08, 1.18), (.86, 1.0), (.46, .52)],
                  lambda u: seg_skin(['Body1', 'Body1', 'Body2', 'Body2'], u), dk, sides=12, per=4)
    for i in range(11):
        u = .05 + i * .085
        for k in range(13):
            a = TAU * (k + (i % 2) * .5) / 13
            p, n, t, sk = surf(u, a); s_ = .3 + .3 * math.sin(math.pi * min(1, u))
            low = math.sin(a) < -.2
            m.plate(p, n, -t - Y * .12, s_ * 1.5, s_ * .8, .045, (tan if low else cream) if (i + k) % 5 else tan, sk, 'Body', 'blade', .07)
    nsurf = m.loft([(0, 2.95, .82), (0, 3.55, 1.15), (0, 4.05, 1.3), (0, 4.42, 1.4)], [(.58, .62), (.38, .42), (.3, .33), (.3, .32)], ['Body2', 'Neck1', 'Neck2', 'Neck2'], gold, 'Head', sides=10, per=3)
    for row in range(4):       # long golden hackles draping over the shoulders
        for i in range(14):
            a = TAU * (i + row * .5) / 14; p, n, t, sk = nsurf(.82 - row * .2, a)
            back = .5 - .5 * math.sin(a)
            d = nz(-t + n * .28 + v(0, -.35, -.2 - .3 * back))
            m.feather(p, d, n, (.55 + row * .2) * (1 + .25 * back), .17, gold if (i + row) % 3 else amber, sk, 'Feather', .026)
    for sx in (-1, 1):         # saddle feathers over the hips
        for i in range(8):
            m.feather((sx*(.42 + .05*math.sin(i)), 3.0 - i*.02, -.25 - i*.12), (sx*.55, -.55 - i*.03, -1), (sx, .5, 0), 1.35 - i*.05, .2, gold if i % 2 else amber, 'Body1', 'Feather', .03)
    # head
    m.bone('Head', 'Neck2', (0, 4.38, 1.4), (0, 4.42, 2.25)); m.bone('Jaw', 'Head', (0, 4.27, 1.72), (0, 4.08, 2.32))
    both = lambda pts: pts + [(-x, y, z) for x, y, z in pts]
    m.hull(both([(.28, 4.74, 1.34), (.36, 4.38, 1.28), (.26, 4.17, 1.5), (.3, 4.66, 1.9), (.22, 4.32, 2.04), (.1, 4.8, 1.86), (0, 4.86, 1.5)]), gold, 'Head', 'Head')
    for sx in (-1, 1):
        m.hull([(sx*.3, 4.7, 1.68), (sx*.36, 4.52, 1.62), (sx*.3, 4.28, 1.9), (sx*.29, 4.4, 2.05), (sx*.27, 4.66, 1.98), (sx*.2, 4.5, 1.8)], face, 'Head', 'Head')
        m.gem((sx*.34, 4.54, 1.88), (.055, .095, .1), eye, 'Head', 'Head', v(sx, 0, .3))
        m.gem((sx*.39, 4.54, 1.9), (.026, .048, .028), pupil, 'Head', 'Head', v(sx, 0, .3))
        m.hull([(sx*.2, 4.76, 1.7), (sx*.43, 4.63, 1.76), (sx*.34, 4.6, 2.12), (sx*.18, 4.7, 2.1), (sx*.34, 4.7, 1.6)], face, 'Head', 'Head')
        m.hull([(sx*.05, 4.2, 1.96), (sx*.2, 4.08, 1.9), (sx*.17, 3.58, 1.86), (sx*.07, 3.5, 2.02), (sx*.03, 3.8, 2.16), (sx*.1, 4.02, 1.72)], red, 'Jaw', 'Head')   # wattles
    m.loft([(0, 4.52, 2.0), (0, 4.54, 2.32), (0, 4.43, 2.6), (0, 4.2, 2.7)], [(.2, .2), (.13, .15), (.07, .08), (.006, .006)], 'Head', beak, 'Horn', sides=6, per=3)
    m.hull(both([(.16, 4.33, 1.98), (.04, 4.31, 2.46), (.11, 4.17, 1.98), (.02, 4.21, 2.4)]), beak, 'Jaw', 'Horn')
    # comb: a thick ridge with rounded points, standing in front of the beret
    m.hull([(sx*.09, y, z) for sx in (-1, 1) for y, z in ((4.72, 2.16), (4.72, 1.4), (4.98, 2.1), (4.98, 1.45))], red, 'Head', 'Head')
    for z, h, ln in ((2.1, .34, .02), (1.88, .56, .1), (1.64, .62, .2)):
        m.hull([(sx*.075, 4.9, z + d) for sx in (-1, 1) for d in (.13, -.13)] + [(sx*.045, 4.9 + h, z - ln + d) for sx in (-1, 1) for d in (.07, -.07)] + [(0, 4.97 + h, z - ln)], red, 'Head', 'Head')
    # the beret, tipped to one side, with a stalk and a tricolour cockade
    M3 = rot(Z, .3) @ rot(X, -.22); c0 = v(-.08, 4.76, 1.34)
    Bp = lambda rr, y, n=14, ph=0: [c0 + M3 @ v(math.cos(TAU*i/n + ph) * rr, y, math.sin(TAU*i/n + ph) * rr) for i in range(n)]
    m.hull(Bp(.4, -.04) + Bp(.44, .09), band, 'Head', 'Head')
    m.hull(Bp(.5, .08) + Bp(.64, .17, ph=.22) + Bp(.5, .31) + Bp(.22, .39), beret, 'Head', 'Head')
    m.cone(c0 + M3 @ v(0, .37, 0), c0 + M3 @ v(.04, .58, -.03), .055, beret, 'Head', 'Head', 5)
    cp = c0 + M3 @ v(-.56, .17, .3); cn = nz(M3 @ v(-.8, .2, .55))
    for rr, mm, k in ((.13, bb, 0), (.088, bw, .022), (.045, br, .044)): m.gem(cp + cn * k, (rr, rr, .03), mm, 'Head', 'Head', cn)
    # wings: a folded left wing, and a right "arm" that holds the baguette up like a sword
    for sx, S in ((1, 'L'), (-1, 'R')):
        w, w2 = 'Wing_' + S, 'Wing2_' + S
        root = v(sx*.9, 2.82, .62)
        elbow = root + (v(sx*.42, -.5, -.55) if S == 'L' else v(sx*.55, -.5, -.18))
        hand = elbow + (v(sx*.02, -.22, -.8) if S == 'L' else v(-sx*.12, .06, .82))
        m.bone(w, 'Body2', root, elbow); m.bone(w2, w, elbow, hand)
        m.loft([root, lerp(root, elbow, .5) + v(sx*.08, 0, 0), elbow], [.3, .25, .18], w, tan, 'Wing', sides=7)
        m.loft([elbow, hand], [.18, .11], w2, tan, 'Wing', sides=6)
        for i in range(6):                      # shoulder coverts
            f = i / 6; p = lerp(root, elbow, f) + v(sx*.18, .12, 0)
            m.feather(p, (sx*.12, -.5 - .2*f, -1), (sx, .25, 0), .95 + .2*f, .36, cream if i % 2 else tan, w, 'Feather', .045)
        for i in range(8):                      # primaries, blue tipped
            f = i / 8; p = lerp(elbow, hand, f) + v(sx*.14, -.03 - .01*i, 0)
            d = nz(v(sx*.1, -.35 - .25*f, -1)) if S == 'L' else nz(v(sx*.22, -1, -.5 + .25*f))
            ln = (1.5 - .35*f) if S == 'L' else (1.05 - .25*f)
            m.feather(p, d, (sx, .2, 0), ln, .25, cream, w2, 'Feather', .035)
            m.feather(p + d*ln*.62 + v(sx*.025, 0, 0), d, (sx, .2, 0), ln*.5, .2, blue if i % 2 else ink, w2, 'Feather', .035)
        if S == 'R':
            g = hand + v(-.04, .08, .08); d = nz(v(-.1, .8, .6))
            m.bone('Baguette', w2, g, g + d*2.6)
            bsurf = m.loft([g - d*.75, g - d*.52, g + d*.2, g + d*1.5, g + d*2.5, g + d*2.82], [.05, .2, .26, .25, .19, .04], 'Baguette', crust, 'Bread', sides=8, per=1)
            sd, uu, f = basis(d)
            face_ = nz(v(-.55, -.1, 1) - d * np.dot(v(-.55, -.1, 1), d))
            for k in range(5):
                c = g + d*(.42 + k*.42) + face_*(.228 if k < 4 else .19); cut = nz(d + np.cross(face_, d)*.8)
                m.plate(c, face_, cut, .27, .105, .022, crumb, 'Baguette', 'Bread', 'hex')
            for k in range(4):                  # feather fingers wrapped round the loaf
                a = -.9 + k*.62; off = face_*math.cos(a)*.27 + np.cross(d, face_)*math.sin(a)*.27
                p = g + d*(-.2 + k*.13) - np.cross(d, face_)*.24
                m.loft([p, g + d*(-.14 + k*.13) + face_*.31, g + d*(-.06 + k*.13) + np.cross(d, face_)*.27], [.085, .07, .03], w2, tan, 'Wing', sides=5, per=3)
    for sx in (-1, 1):
        S = 'L' if sx > 0 else 'R'
        bird_leg(m, sx, 'Body1', (sx*.52, 1.88, -.12), (sx*.7, 1.34, .34), (sx*.66, .66, .06), (sx*.66, .14, .22), tan, leg, claw, (.52, .2, .15), spur=True)
        for i in range(10):
            a = TAU * i / 10; p = v(sx*.68, 1.6, .18) + v(math.cos(a)*.3, 0, math.sin(a)*.3)
            m.feather(p, (math.cos(a)*.2, -1, math.sin(a)*.2 - .1), (math.cos(a), 0, math.sin(a)), R.uniform(.5, .72), .26, cream if i % 2 else tan, 'Thigh_' + S, 'Feather', .03)
    # tail: tall arching sickles with glowing veins that break off into francium sparks
    m.bone('T1', 'Body1', (0, 2.65, -1.25), (0, 3.7, -1.9)); m.bone('T2', 'T1', (0, 3.7, -1.9), (0, 4.0, -2.9)); m.bone('T3', 'T2', (0, 4.0, -2.9), (0, 3.0, -3.8))
    cols = [blue, ink, teal]; sks = lambda u: seg_skin(['T1', 'T2', 'T3', 'T3'], u)
    for k in range(11):
        x = (k - 5) * .11; h = 1.0 - abs(k - 5) * .07 - (k % 2) * .08; c = cols[k % 3]
        ctrl = [v(x, 2.6, -1.15), v(x*1.5, 2.6 + 1.75*h, -1.7), v(x*2.3, 2.6 + 2.3*h, -2.75), v(x*3.0, 2.4 + 1.5*h, -3.75), v(x*3.3, 1.55 + .7*h, -4.1)]
        m.loft(ctrl, [(.1, .025), (.23, .032), (.22, .032), (.14, .024), (.006, .006)], sks, c, 'Feather', sides=6, per=4)
        m.loft([p + v(0, .04, 0) for p in ctrl[:4]], [.015, .022, .018, .008], sks, spark if k % 2 == 0 else gold, 'Feather', sides=4, per=3)
        if k % 2 == 0:
            m.gem(ctrl[4] + v(x*.4, -.3, -.12), (.06, .1, .06), spark, 'T3', 'Feather'); m.gem(ctrl[4] + v(x*1.2, -.66, -.22), (.035, .06, .035), spark, 'T3', 'Feather')
    for i in range(9):
        a = (i - 4) * .24; m.feather((math.sin(a)*.3, 2.55, -1.2), (math.sin(a), .25 + .05*(i % 2), -math.cos(a)), Y, 1.35, .3, cols[i % 3], 'T1', 'Feather', .035)
    m.export()

# ------------------------------------------------------------------ rotting lantern vulture (nihonium, moscovium, tennessine)
def vulture():
    m = Model('vulture', 31); R = m.R
    black = m.mat('RotFeather', '#14151a', 'body', .35, .5); ash = m.mat('AshFeather', '#2e2b33', 'body', .3, .55); skin = m.mat('DeadSkin', '#6d5f70', 'mane', .15, .62); flesh = m.mat('RawFlesh', '#5a1620', 'accent', .2, .4)
    bone = m.mat('Bone', '#cfc4a4', 'horn', .15, .5); beak = m.mat('Beak', '#4d4434', 'horn', .45, .35); rot_ = m.mat('Rot', '#2f3a14', 'fin', .1, .7)
    bile = m.glow('Bile', '#9dff2a', 2.4); eye = m.glow('Eye', '#d8ff1a', 3, 'eye'); hollow = m.mat('Socket', '#040605', 'body', 0, .9); ruff = m.mat('Ruff', '#8f897a', 'belly', .1, .7)
    m.bone('Root', None, (0, 0, 0)); m.bone('Body1', 'Root', (0, 2.1, -.6), (0, 2.45, .15)); m.bone('Body2', 'Body1', (0, 2.55, .15), (0, 3.0, .7))
    m.bone('Neck1', 'Body2', (0, 3.05, .8), (0, 3.55, 1.5)); m.bone('Neck2', 'Neck1', (0, 3.55, 1.5), (0, 3.5, 2.15))
    surf = m.loft([(0, 1.85, -1.4), (0, 2.1, -.7), (0, 2.5, .1), (0, 2.95, .6), (0, 3.15, .85)], [(.2, .2), (.6, .66), (.82, .92), (.7, .72), (.34, .36)], lambda u: seg_skin(['Body1', 'Body1', 'Body2', 'Body2'], u), black, sides=11, per=4)
    for row, ang in enumerate((1.57, .95, .3, -.45)):
        for i in range(8):
            u = .08 + i * .12 + (row % 2) * .05
            if u > .95: break
            for a in ([ang] if ang > 1.5 else [ang, math.pi - ang]):
                if R.random() < .18 or (abs(math.cos(a)) > .5 and .3 < u < .72 and row >= 2): continue
                p, n, t, sk = surf(u, a); s_ = .34 + .3 * math.sin(math.pi * u)
                m.plate(p, n, -t + v(R.uniform(-.2, .2), R.uniform(-.3, .1), 0), s_ * 1.6, s_ * .62, .05, black if (i + row) % 3 else ash, sk, 'Body', 'blade', .14)
    # torn flank: exposed ribs over glowing bile
    for sx in (-1, 1):
        m.rock((sx*.62, 2.3, .1), v(.2, .42, .5), flesh, 'Body2', 'Body', 14, .2); m.rock((sx*.74, 2.22, .05), v(.1, .2, .26), bile, 'Body2', 'Body', 10, .2)
        for k in range(4):
            z = -.3 + k * .27; m.loft([(sx*.45, 2.85, z), (sx*.9, 2.55, z + .02), (sx*.92, 2.15, z + .08), (sx*.55, 1.82, z + .14)], [.07, .065, .055, .03], 'Body2', bone, 'Body', sides=5, per=3)
        for k in range(3): p = v(sx*(.3 + k*.16), 1.72, -.5 + k*.35); m.horn(p, p + v(sx*.08, -.4, 0), p + v(sx*.02, -.85 - k*.1, -.1), .08, flesh, 'Body1', 'Body', 4, 4)
    for i in range(16):   # ragged ruff
        a = TAU * i / 16; d = v(math.sin(a), math.cos(a), 0); p = v(0, 3.08, .85) + d * .34
        m.feather(p, (d[0] * .8, d[1] * .8, -.65), v(0, .3, 1), R.uniform(.55, 1.05), .24, ruff, 'Neck1', 'Feather', .025)
    nsurf = m.loft([(0, 3.05, .82), (0, 3.5, 1.3), (0, 3.62, 1.75), (0, 3.52, 2.15)], [(.3, .32), (.18, .2), (.16, .18), (.2, .22)], ['Neck1', 'Neck1', 'Neck2', 'Neck2'], skin, 'Head', sides=8, per=4)
    for i in range(7):
        p, n, t, sk = nsurf(.2 + i * .11, 1.57); m.cone(p, p + n * .2 - t * .14, .055, bone, sk, 'Head', 4)
        if i % 2: p, n, t, sk = nsurf(.2 + i * .11, .3 if i % 4 == 1 else 2.84); m.rock(p, v(.08, .11, .14), flesh, sk, 'Head', 9)
    m.bone('Head', 'Neck2', (0, 3.52, 2.15), (0, 3.45, 3.0)); m.bone('Jaw', 'Head', (0, 3.34, 2.4), (0, 3.1, 3.05))
    both = lambda pts: pts + [(-x, y, z) for x, y, z in pts]
    m.hull(both([(.24, 3.88, 2.12), (.33, 3.52, 2.05), (.24, 3.28, 2.25), (.3, 3.74, 2.66), (.2, 3.42, 2.82), (.09, 3.92, 2.55), (0, 3.98, 2.25)]), skin, 'Head', 'Head')
    m.hull([(-.02, 3.99, 2.15), (.2, 3.92, 2.28), (.14, 3.96, 2.55), (-.06, 4.0, 2.6), (.04, 3.86, 2.36)], bone, 'Head', 'Head')
    m.loft([(0, 3.6, 2.7), (0, 3.62, 3.08), (0, 3.46, 3.38), (0, 3.14, 3.45), (0, 2.98, 3.3)], [(.19, .2), (.14, .18), (.11, .13), (.05, .06), (.006, .006)], 'Head', beak, 'Horn', sides=6, per=3)
    m.hull(both([(.18, 3.36, 2.68), (.1, 3.3, 3.12), (.03, 3.22, 3.24), (.13, 3.2, 2.66), (.04, 3.16, 3.1)]), beak, 'Jaw', 'Horn')
    m.hull([(.34, 3.68, 2.5), (.3, 3.77, 2.68), (.27, 3.62, 2.74), (.33, 3.6, 2.6), (.18, 3.68, 2.6)], eye, 'Head', 'Head')   # one living eye
    m.gem((-.3, 3.66, 2.6), (.08, .13, .13), hollow, 'Head', 'Head'); m.gem((-.34, 3.65, 2.62), (.035, .045, .045), bile, 'Head', 'Head')
    for sx in (-1, 1):
        m.rock((sx*.27, 3.42, 2.4), v(.06, .09, .15), flesh, 'Head', 'Head', 9)
        m.hull([(sx*.2, 3.97, 2.42), (sx*.4, 3.82, 2.42), (sx*.32, 3.8, 2.82), (sx*.18, 3.9, 2.8), (sx*.36, 3.9, 2.2)], skin, 'Head', 'Head')
    # angler lantern
    pts = [(0, 3.95, 2.45), (0, 4.62, 2.62), (0, 4.9, 3.15), (0, 4.62, 3.62), (0, 4.2, 3.75)]
    par = 'Head'
    for i in range(4):
        n = 'L%d' % (i + 1); m.bone(n, par, pts[i], pts[i+1]); par = n
        m.loft([pts[i], lerp(v(pts[i]), v(pts[i+1]), .5), pts[i+1]], [.075 - i*.012, .065 - i*.011, .055 - i*.01], n, bone if i % 2 == 0 else skin, 'Lure', sides=5)
        m.rock(pts[i+1], .07 - i*.008, rot_, n, 'Lure', 9)
    m.gem((0, 4.02, 3.78), (.17, .23, .17), bile, 'L4', 'Lure')
    for k in range(5): a = TAU * k / 5; m.loft([(math.cos(a)*.08, 4.2, 3.76 + math.sin(a)*.08), (math.cos(a)*.24, 4.05, 3.78 + math.sin(a)*.24), (math.cos(a)*.1, 3.78, 3.78 + math.sin(a)*.1)], [.035, .028, .006], 'L4', rot_, 'Lure', sides=4, per=3)
    m.gem((0, 3.6, 3.76), (.045, .11, .045), bile, 'L4', 'Lure'); m.gem((.04, 3.28, 3.72), (.028, .06, .028), bile, 'L4', 'Lure')
    for sx in (1, -1):
        joints = [(sx*.55, 2.85, .45), (sx*2.2, 3.85, .0), (sx*3.95, 3.9, .4), (sx*5.5, 4.35, -.1)]
        names = wing(m, sx, joints[0], joints, 'Body2', bone, cover=lambda s, i, row: (ash if (i + row) % 3 == 0 else black), flight=lambda s, i: (black if i % 4 else ash), n=(8, 9, 9), length=(1.25, 1.3, 1.2), width=.6, torn=.24)
        for s in range(3):
            a, b = v(joints[s]), v(joints[s+1])
            for k in range(2): p = lerp(a, b, .3 + .4 * k); m.horn(p + v(0, -.08, -.1), p + v(0, -.55, -.35), p + v(0, -1.15 - .2 * k, -.45), .09, flesh, names[s], 'Wing', 4, 5)
        m.horn(joints[2], v(joints[2]) + v(sx*.1, .4, .35), v(joints[2]) + v(sx*.2, .15, .75), .09, bone, names[2], 'Horn', 5, 5)
        bird_leg(m, sx, 'Body1', (sx*.45, 1.95, -.35), (sx*.66, 1.3, .3), (sx*.64, .5, .05), (sx*.64, .14, .22), black, bone, beak, (.34, .14, .1))
    m.bone('Tail', 'Body1', (0, 1.95, -1.15), (0, 1.45, -2.7))
    for i in range(9):
        a = (i - 4) * .17; m.feather((math.sin(a) * .2, 1.94 - .01 * i, -1.25), (math.sin(a), -.3, -math.cos(a)), Y, R.uniform(1.0, 2.1), .32, black if i % 2 else ash, 'Tail', 'Feather', .03)
    m.export()

# ------------------------------------------------------------------ undead bat (superheavy 104-118)
def bat():
    m = Model('bat', 37); R = m.R
    black = m.mat('RotHide', '#121016', 'body', .35, .48); hide = m.mat('Hide2', '#27202e', 'body', .3, .55); flesh = m.mat('RawFlesh', '#6b121c', 'mane', .2, .38); bone = m.mat('Bone', '#d9cfae', 'horn', .12, .48)
    membrane = m.mat('Membrane', '#1d1426', 'fin', .25, .5, '#3a1452', .25, .93); vein = m.mat('Vein', '#59141f', 'accent', .2, .45)
    lung = m.glow('Lung', '#2ff0e0', 1.9, 'accent'); heart = m.glow('Heart', '#ff2a3c', 2.4); gut = m.mat('Gut', '#b4486a', 'belly', .15, .32); liver = m.mat('Liver', '#4a1020', 'belly', .2, .4)
    eye = m.glow('Eye', '#ff7a00', 3.4, 'eye'); gas = m.mat('Gas', '#58ffd0', 'glow', 0, .4, '#58ffd0', 1.2, .5)
    m.bone('Root', None, (0, 0, 0)); m.bone('Spine1', 'Root', (0, 2.0, -.15), (0, 2.6, -.1)); m.bone('Spine2', 'Spine1', (0, 2.6, -.1), (0, 3.25, 0)); m.bone('Spine3', 'Spine2', (0, 3.25, 0), (0, 3.85, .1))
    m.bone('Neck', 'Spine3', (0, 3.85, .1), (0, 4.3, .3))
    sp = [(0, 1.7, -.2), (0, 2.1, -.3), (0, 2.6, -.36), (0, 3.25, -.32), (0, 3.85, -.12), (0, 4.3, .2)]
    sn = ['Spine1', 'Spine1', 'Spine2', 'Spine3', 'Neck']
    ssurf = m.loft(sp, [.1, .15, .17, .19, .15, .12], lambda u: seg_skin(sn, u), bone, 'Body', sides=6, per=3)
    for i in range(13):
        p, n, t, sk = ssurf(.04 + i * .076, -math.pi/2); n = nz(v(0, 0, -1) + n * .2)
        m.cone(p, p + n * .32 + v(0, .06, 0), .09, bone, sk, 'Body', 4); m.rock(p + v(0, 0, .12), v(.2, .09, .17), bone, sk, 'Body', 10, .1)
    for i, (y, w, d) in enumerate(((3.62, .72, .52), (3.34, .86, .64), (3.06, .9, .66), (2.78, .82, .6), (2.52, .66, .48))):
        for sx in (-1, 1):
            m.loft([(sx*.1, y + .06, -.3), (sx*w*.82, y + .02, -.18), (sx*w, y - .1, .18), (sx*w*.66, y - .2, d*.82), (sx*.12, y - .2, d)], [.075, .07, .065, .055, .03], 'Spine2' if i > 1 else 'Spine3', bone, 'Body', sides=5, per=3)
    m.loft([(0, 3.5, .55), (0, 2.95, .68), (0, 2.6, .52)], [(.12, .06), (.09, .05), (.04, .03)], ['Spine3', 'Spine2', 'Spine2'], bone, 'Body', sides=5)
    # organs inside the cage
    for sx in (-1, 1): m.rock((sx*.36, 3.14, .12), v(.27, .42, .25), lung, 'Spine2', 'Organs', 16, .16); m.loft([(0, 3.72, .1), (sx*.28, 3.4, .12)], [.06, .05], 'Spine3', vein, 'Organs', sides=5)
    m.rock((.08, 2.92, .38), v(.18, .21, .16), heart, 'Spine2', 'Organs', 16, .14); m.rock((-.25, 2.58, .22), v(.3, .17, .22), liver, 'Spine2', 'Organs', 14, .14)
    g = []
    for i in range(34): a = i * .85; g.append(v(math.sin(a) * (.34 - .15 * i / 34), 2.35 - i * .019, .16 + math.cos(a * 1.3) * .2))
    m.loft(g, [.075] * len(g), 'Spine1', gut, 'Organs', sides=6)
    # torn hide hanging off the shoulders, flanks and hips
    m.rock((0, 3.8, -.2), v(.85, .4, .5), black, 'Spine3', 'Body', 20, .25); m.rock((0, 1.95, -.15), v(.6, .36, .4), black, 'Spine1', 'Body', 18, .3)
    for i in range(26):
        a = -2.5 + i * .2; side = 1 if i % 2 else -1; y = R.uniform(1.9, 3.7); x = side * R.uniform(.55, .9) * (1 if y > 2.4 else .65)
        m.feather((x, y, R.uniform(-.35, .2)), (side * .2, -1, R.uniform(-.3, .2)), v(side, 0, .3), R.uniform(.45, 1.0), R.uniform(.16, .34), black if i % 3 else hide, 'Spine2' if y > 2.4 else 'Spine1', 'Body', .03, notch=.18)
        if i % 4 == 0: m.rock((x * .92, y + .08, .1), v(.1, .16, .18), flesh, 'Spine2', 'Body', 10, .3)
    for i in range(7):   # ghost wisp where the legs would be
        a = i / 7 * TAU; p = v(math.cos(a) * .3, 1.85, -.1 + math.sin(a) * .25)
        m.loft([p, p + v(math.cos(a) * .12, -.55, -.15), p + v(-math.cos(a) * .1, -1.05 - .1 * (i % 3), -.5), p + v(0, -1.55 - .15 * (i % 2), -.95)], [(.13, .04), (.11, .03), (.06, .02), (.004, .004)], 'Spine1', black if i % 2 else hide, 'Wisp', sides=5, per=3)
    for p, r in (((1.0, 1.2, -.6), .13), ((-.85, .8, -.3), .1), ((.4, .4, -1.2), .17), ((-1.2, 1.8, -.7), .08), ((1.35, 2.3, -.5), .07), ((-.3, .2, -.6), .08)): m.rock(p, r, gas, 'Spine1', 'Wisp', 14, .2)
    m.loft([(0, 3.85, .12), (0, 4.3, .32)], [.3, .24], ['Spine3', 'Neck'], black, 'Body', sides=8)
    # skull
    m.bone('Head', 'Neck', (0, 4.3, .35), (0, 4.35, 1.3)); m.bone('Jaw', 'Head', (0, 4.18, .55), (0, 3.85, 1.35))
    both = lambda pts: pts + [(-x, y, z) for x, y, z in pts]
    m.hull(both([(.36, 4.96, .32), (.52, 4.56, .28), (.34, 4.24, .38), (.46, 4.66, .92), (.33, 4.34, 1.02), (.2, 4.92, .8), (0, 5.04, .42), (.2, 4.64, 1.22), (.14, 4.34, 1.34)]), bone, 'Head', 'Head')
    m.plate((-.2, 4.98, .5), (-.3, 1, .1), (0, -.1, 1), .5, .42, .06, flesh, 'Head', 'Head', 'hex')
    for sx in (-1, 1):
        m.gem((sx*.26, 4.64, 1.14), (.15, .13, .1), black, 'Head', 'Head', Z); m.gem((sx*.265, 4.63, 1.22), (.085, .07, .06), eye, 'Head', 'Head', Z)
        m.hull([(sx*.05, 4.82, 1.18), (sx*.48, 4.93, .9), (sx*.42, 4.74, 1.08), (sx*.2, 4.86, .9), (sx*.1, 4.76, 1.24)], hide, 'Head', 'Head')
        m.gem((sx*.07, 4.45, 1.33), (.035, .07, .03), black, 'Head', 'Head', Z)
        for i, z in enumerate((1.28, 1.16, 1.02, .88)): m.cone((sx*(.1 + i*.07), 4.34, z), (sx*(.11 + i*.07), 4.34 - (.28 if i == 1 else .13), z + .02), .045 if i == 1 else .032, bone, 'Head', 'Head', 4)
        m.hull([(sx*.42, 4.3, .48), (sx*.36, 4.06, .56), (sx*.3, 4.28, .6), (sx*.13, 3.86, 1.32), (sx*.17, 4.02, 1.3), (sx*.05, 3.9, 1.4)], bone, 'Jaw', 'Head')
        for i, z in enumerate((1.3, 1.16, 1.0)): m.cone((sx*(.12 + i*.07), 4.0, z), (sx*(.13 + i*.07), 4.14 + (.07 if i == 0 else 0), z + .02), .032, bone, 'Jaw', 'Head', 4)
        m.horn((sx*.3, 4.9, .45), (sx*.55, 5.55, .1), (sx*.35, 5.95, -.5), .12, bone, 'Head', 'Horn', 5, 7, ridge=.15)
        S = 'L' if sx > 0 else 'R'; e0 = v(sx*.42, 4.8, .3); m.bone('Ear_' + S, 'Head', e0, e0 + v(sx*.6, 1.2, -.2))
        tipE = e0 + v(sx*.85, 1.55, -.3)
        m.sheet([[e0 + v(-sx*.1, .05, .12), tipE], [e0 + v(sx*.3, -.1, .05), tipE]], membrane, ['Ear_' + S]*2, 'Membrane')
        m.sheet([[e0 + v(sx*.3, -.1, .05), tipE], [e0 + v(sx*.3, -.02, -.18), tipE]], hide, ['Ear_' + S]*2, 'Membrane')
        for a in (v(-sx*.1, .05, .12), v(sx*.3, -.02, -.18)): m.loft([e0 + a, lerp(e0 + a, tipE, .6) + v(0, .08, 0), tipE], [.07, .05, .006], 'Ear_' + S, black, 'Head', sides=5, per=3)
    m.hull(both([(.26, 4.2, .62), (.12, 4.06, 1.2), (.04, 4.04, 1.28), (.22, 4.12, .6)]), flesh, 'Jaw', 'Head')
    for x in (-.18, .02, .2): m.loft([(x, 4.32, 1.0), (x * 1.1, 4.16, 1.08), (x, 4.02, 1.02)], [.022, .012, .022], ['Head', ('Head', 'Jaw', .5), 'Jaw'], flesh, 'Head', sides=4)
    # shredded wings
    for sx, S in ((1, 'L'), (-1, 'R')):
        sh, el, wr = v(sx*.75, 3.7, -.1), v(sx*2.55, 4.75, -.35), v(sx*3.9, 4.4, .05)
        h, fa = 'Humerus_' + S, 'Forearm_' + S
        m.bone(h, 'Spine3', sh, el); m.bone(fa, h, el, wr)
        limb(m, [h, fa], [sh, el, wr], [.2, .14, .12], black, mesh='Wing', joint=bone)
        m.horn(wr, wr + v(sx*.15, .55, .25), wr + v(sx*.05, .3, .65), .09, bone, fa, 'Horn', 5, 5)
        tips = [v(sx*7.1, 5.0, -.45), v(sx*6.6, 3.0, -.75), v(sx*5.1, 1.75, -.85), v(sx*3.1, 1.35, -.75)]
        bones = []
        for i, tp in enumerate(tips):
            n = 'Finger%d_%s' % (i + 1, S); bones.append(n); m.bone(n, fa, wr, tp)
            mid = lerp(wr, tp, .55) + v(0, .34, .06)
            m.loft([wr, mid, tp], [.1, .06, .012], [(n, fa, .5), n, n], bone, 'Wing', sides=5, per=3)
        anchors = tips + [v(sx*.55, 2.1, -.35)]; abones = bones + ['Spine1']
        for i in range(len(anchors) - 1):
            a, b = anchors[i], anchors[i+1]; ba, bb = abones[i], abones[i+1]; rows = []; N = 6
            for j in range(N + 1):
                f = j / N; edge = lerp(a, b, f) + (wr - lerp(a, b, f)) * math.sin(f * math.pi) * (.2 + (.14 if j % 2 else -.02))
                rows.append([wr, lerp(wr, edge, .42) + v(0, 0, -.09 * math.sin(f * math.pi)), edge])
            sks = [ba if j <= 2 else bb if j >= 4 else (ba, bb, .5) for j in range(N + 1)]
            tris = []
            for j in range(N):
                for c in range(2):
                    if c == 1 and R.random() < .16: continue   # a rip
                    A, B = rows[j], rows[j+1]
                    for tri, k in (((A[c], B[c], B[c+1]), (sks[j], sks[j+1], sks[j+1])), ((A[c], B[c+1], A[c+1]), (sks[j], sks[j+1], sks[j]))): tris.append((tri, k))
            m.emit(tris, membrane, 'x', 'Membrane', closed=False)
            m.loft([wr, lerp(wr, lerp(a, b, .5), .55)], [.035, .008], fa, vein, 'Membrane', sides=4)
    m.export()

# ------------------------------------------------------------------ flame-winged qilin (lanthanides)
def qilin():
    m = Model('qilin', 41); R = m.R
    under = m.mat('Under', '#33476e', 'body', .7, .34); scale = m.mat('RareSteel', '#b4cbf0', 'body', .95, .22); scale2 = m.mat('Pewter', '#7b95c6', 'body', .95, .26)
    pearl = m.mat('Pearl', '#e8ecf8', 'mane', .75, .22); gold = m.mat('Gold', '#e9b140', 'horn', .97, .2); belly = m.mat('Belly', '#d9d4c4', 'belly', .5, .35)
    fire = m.glow('Fire', '#ff6a14', 2.4); fire2 = m.glow('Ember', '#ffc02a', 2.2, 'accent'); eye = m.glow('Eye', '#ffb000', 3, 'eye'); mouth = m.mat('Mouth', '#4a1016', 'accent', 0, .5); tooth = m.mat('Fang', '#f4efdf', 'horn', .2, .3)
    rare = [m.glow('Europium', '#ff3a5a', 2.0, 'accent'), m.glow('Terbium', '#4aff7a', 2.0, 'accent'), m.glow('Neodymium', '#a86bff', 2.0, 'accent'), m.glow('Ytterbium', '#ffd23a', 2.0, 'accent')]
    m.bone('Root', None, (0, 0, 0)); m.bone('Spine1', 'Root', (0, 3.0, -1.4), (0, 3.15, 0)); m.bone('Spine2', 'Spine1', (0, 3.15, 0), (0, 3.45, 1.3))
    m.bone('Neck1', 'Spine2', (0, 3.6, 1.45), (0, 4.4, 1.95)); m.bone('Neck2', 'Neck1', (0, 4.4, 1.95), (0, 5.2, 2.2))
    surf = m.loft([(0, 3.05, -2.0), (0, 3.05, -1.35), (0, 2.95, -.1), (0, 3.2, 1.0), (0, 3.4, 1.65)], [(.34, .4), (.76, .86), (.6, .72), (.82, 1.0), (.42, .55)], lambda u: seg_skin(['Spine1', 'Spine1', 'Spine2', 'Spine2'], u), under, sides=12, power=2.2, belly=belly, per=4)
    nsurf = m.loft([(0, 3.45, 1.35), (0, 4.15, 1.85), (0, 4.75, 2.12), (0, 5.25, 2.22)], [(.55, .6), (.34, .42), (.26, .34), (.26, .3)], ['Spine2', 'Neck1', 'Neck2', 'Neck2'], under, sides=10, per=4)
    def scales(sf, rows, count, u0, u1, size):
        for ri, ang in enumerate(rows):
            for i in range(count):
                u = u0 + (u1 - u0) * (i + (ri % 2) * .5) / count
                for a in ([ang] if abs(ang - 1.57) < .05 else [ang, math.pi - ang]):
                    p, n, t, sk = sf(u, a); s_ = size * (.75 + .25 * math.sin(math.pi * u))
                    g = (i * 7 + ri * 3 + (a > 1.6)) % 13
                    mat = rare[(i + ri) % 4] if g == 0 else (scale if (i + ri) % 2 else scale2)
                    m.plate(p, n, -t - Y * .15, s_ * 1.2, s_ * 1.05, .055, mat, sk, 'Body', 'point', .06)
    scales(surf, (1.57, 1.15, .72, .3, -.12, -.52), 15, .05, .95, .36)
    scales(nsurf, (1.57, .9, .2, -.5), 9, .1, .95, .3)
    for i in range(8): p, n, t, sk = nsurf(.12 + i * .11, -1.57); m.plate(p, n, -t, .3, .42, .07, pearl, sk, 'Body', 'shield')
    T = m.beast_head('Neck2', (0, 5.3, 2.16), (0, -.14, 1), 1.0, dict(skin=under, plate=scale, horn=gold, eye=eye, mouth=mouth, tooth=tooth), horns='none', tongue=True, snout=1.1)
    for sx in (-1, 1):   # branching antlers, whiskers
        a0, a1, a2 = v(sx*.24, 5.66, 2.2), v(sx*.66, 6.35, 1.75), v(sx*.72, 7.15, 1.45)
        m.loft([a0, a1, a2], [.11, .075, .03], 'Head', gold, 'Horn', sides=6, per=4)
        for base, tip in ((lerp(a0, a1, .6), v(sx*1.0, 6.4, 2.35)), (a1, v(sx*1.35, 6.85, 1.35)), (lerp(a1, a2, .55), v(sx*.45, 7.2, 1.95))):
            m.loft([base, lerp(base, tip, .6) + v(0, .14, 0), tip], [.06, .04, .012], 'Head', gold, 'Horn', sides=5, per=3); m.gem(tip, (.05, .11, .05), fire2, 'Head', 'Horn')
        m.gem(a2, (.06, .14, .06), fire2, 'Head', 'Horn')
        m.loft([T(sx*.18, .02, 1.3), T(sx*.7, .12, 1.45), T(sx*1.1, -.25, .9), T(sx*1.15, -.1, .1)], [.04, .03, .022, .006], 'Head', fire2, 'Head', sides=4, per=4)
    def flame(base, d, ln, w, sk, seed):
        base = v(base); d = nz(v(d)); side = nz(np.cross(d, X) if abs(d[0]) < .9 else np.cross(d, Z))
        for k, (mat, s_) in enumerate(((fire, 1.0), (fire2, .6))):
            p1 = base + d * ln * .34 * s_ + side * w * (.75 if seed % 2 else -.75); p2 = base + d * ln * .7 * s_ - side * w * (.45 if seed % 2 else -.45); p3 = base + d * ln * s_
            m.loft([base + X * (.05 * k), p1 + X * (.05 * k), p2 + X * (.05 * k), p3 + X * (.05 * k)], [w * s_ * .55, w * s_ * .8, w * s_ * .4, .004], sk, mat, 'Mane', sides=5, per=3)
    for i in range(13):
        p, n, t, sk = nsurf(.02 + i * .078, 1.57); flame(p - n * .05, n * .75 - t * 1.0 + v(R.uniform(-.25, .25), .15, 0), R.uniform(.9, 1.55), .19, sk, i)
    for i in range(6): p, n, t, sk = surf(.62 + i * .065, 1.57); flame(p, n * .8 - t * .7, .9 - i * .05, .14, sk, i + 1)
    for sx in (1, -1):
        joints = [(sx*.62, 3.8, .9), (sx*2.35, 5.2, .35), (sx*4.0, 5.55, .55), (sx*5.6, 6.0, -.1)]
        names = wing(m, sx, joints[0], joints, 'Spine2', scale, cover=lambda s, i, row: (rare[(i // 2) % 4] if row == 1 and i % 5 == 0 else pearl if row == 0 else scale),
                     flight=lambda s, i: (pearl if i % 2 else scale), tip=fire, n=(8, 9, 9), length=(.95, 1.0, 1.0), width=.52, armor=gold)
        for s in range(3):
            for k in range(3):
                p = lerp(v(joints[s]), v(joints[s+1]), .2 + .3 * k) + v(0, .16, 0); flame(p, v(sx*.3, .7, -.7), .65 + .3 * s, .11, names[s], k)
        for end, par, hip, knee, ank, toe in (('F', 'Spine2', v(sx*.58, 3.0, 1.1), v(sx*.72, 1.75, 1.35), v(sx*.7, .65, 1.15), v(sx*.7, .2, 1.35)),
                                              ('B', 'Spine1', v(sx*.55, 3.0, -1.4), v(sx*.75, 1.95, -.95), v(sx*.72, .9, -1.6), v(sx*.72, .2, -1.3))):
            S = 'L' if sx > 0 else 'R'; a, b, c = end + 'U_' + S, end + 'L_' + S, end + 'H_' + S
            m.bone(a, par, hip, knee); m.bone(b, a, knee, ank); m.bone(c, b, ank, toe)
            limb(m, [a, b, c], [hip, knee, ank, toe], [.42 if end == 'F' else .5, .2, .13, .15], under, sides=8, joint=scale)
            m.plate(lerp(hip, knee, .32) + v(sx*.34, 0, 0), (sx, .1, .2), knee - hip, 1.0, .7, .12, scale, a, 'Legs', 'shield')
            m.plate(lerp(knee, ank, .45) + v(0, 0, .17), (sx*.3, 0, 1), ank - knee, .75, .34, .08, pearl, b, 'Legs', 'shield')
            for h in (-1, 1):   # split golden hoof
                m.hull([toe + v(h*.02, .16, -.14), toe + v(h*.2, .14, -.1), toe + v(h*.03, .14, .18), toe + v(h*.28, -.2, -.14), toe + v(h*.04, -.2, -.14), toe + v(h*.06, -.2, .34), toe + v(h*.24, -.2, .2)], gold, c, 'Claws')
            m.ring(toe + v(0, .2, -.04), Y, .2, .055, gold, c, 'Claws', 10, 5)
            for k in range(4): a_ = TAU * k / 4 + .6; flame(toe + v(math.cos(a_)*.18, .12, math.sin(a_)*.18), (math.cos(a_)*.5, .7, math.sin(a_)*.5 - .5), .6, .09, c, k)
    m.bone('Tail1', 'Spine1', (0, 3.1, -1.9), (0, 2.8, -3.0)); m.bone('Tail2', 'Tail1', (0, 2.8, -3.0), (0, 3.0, -4.1)); m.bone('Tail3', 'Tail2', (0, 3.0, -4.1), (0, 3.9, -4.8))
    tsurf = m.loft([(0, 3.1, -1.9), (0, 2.8, -3.0), (0, 3.0, -4.1), (0, 3.9, -4.8)], [.32, .2, .13, .08], lambda u: seg_skin(['Tail1', 'Tail2', 'Tail3'], u), under, 'Tail', sides=8, per=5)
    scales(tsurf, (1.57, .5, -.5), 14, .03, .92, .22)
    for i in range(12):
        a = R.uniform(-.8, .8); flame((0, 3.85, -4.75), (a * .8, .55 + R.uniform(-.5, .5), -1 + R.uniform(-.2, .3)), R.uniform(.9, 1.9), .16, 'Tail3', i)
    m.export()

# ------------------------------------------------------------------ storm-gas colossus tortoise (noble gases)
def tortoise():
    m = Model('tortoise', 43); R = m.R
    haze = m.mat('Haze', '#5b3fd0', 'body', 0, .25, '#4a2ac0', .9, .42); haze2 = m.mat('HazeBlue', '#2a7cff', 'body', 0, .25, '#1f5ae0', .9, .4)
    shell = m.mat('VaporPlate', '#8a6bff', 'mane', .1, .15, '#5a32d8', .8, .6); rim = m.mat('PlateEdge', '#bfe4ff', 'horn', .3, .12, '#5fb8ff', 1.2, .85)
    core = m.glow('Core', '#d9f4ff', 3.2); neon = m.glow('Neon', '#ff7a2a', 2.2, 'accent'); argon = m.glow('Argon', '#c04bff', 2.4); xenon = m.glow('Xenon', '#3fd8ff', 2.4); eye = m.glow('Eye', '#ffffff', 3.4, 'eye')
    puff = m.mat('Cloud', '#7f9aff', 'belly', 0, .5, '#4050c0', .9, .24)
    m.bone('Root', None, (0, 0, 0)); m.bone('Body', 'Root', (0, 6.2, -1.0), (0, 6.8, 2.0)); m.bone('Neck1', 'Body', (0, 6.0, 4.2), (0, 7.4, 6.2)); m.bone('Neck2', 'Neck1', (0, 7.4, 6.2), (0, 9.0, 7.4))
    m.rock((0, 6.6, -.2), v(2.1, 1.6, 2.5), core, 'Body', 'Core', 26, .25)
    for i in range(14):
        a = i * 2.4; m.crystal((math.cos(a)*1.6, 6.6 + math.sin(i*1.7)*.9, math.sin(a)*1.9), (math.cos(a), .4 + math.sin(i), math.sin(a)), 1.6, .22, [argon, xenon, neon][i % 3], 'Body', 'Core')
    m.loft([(0, 5.6, -5.4), (0, 5.4, -3.8), (0, 5.2, -.2), (0, 5.4, 3.2), (0, 5.9, 4.8)], [(.6, .4), (3.2, 1.3), (4.1, 1.6), (3.0, 1.3), (1.0, .7)], 'Body', haze2, 'Gas', sides=14, per=4)
    # domed shell of floating vapour plates, each with a bright rim
    C = v(0, 5.9, -.4); rad = v(5.0, 4.6, 5.7)
    def dome(lat, lon):
        p = v(math.cos(lat) * math.sin(lon) * rad[0], math.sin(lat) * rad[1], math.cos(lat) * math.cos(lon) * rad[2]); return C + p, nz(p / rad ** 2)
    for lat, cnt, sz in ((1.5, 1, 2.6), (1.02, 7, 2.5), (.6, 11, 2.5), (.18, 15, 2.2)):
        for i in range(cnt):
            lon = TAU * i / cnt + lat
            p, n = dome(lat, lon); t = nz(np.cross(n, X if abs(n[0]) < .9 else Z)); p = p + n * R.uniform(-.1, .35)
            m.plate(p, n, t, sz, sz, .28, shell, 'Body', 'Shell', 'hex')
            m.plate(p + n * .42, n, t, sz * .5, sz * .5, .16, haze, 'Body', 'Shell', 'hex')
            u_ = nz(np.cross(n, t))
            for k in range(6):
                a0, a1 = TAU*k/6 + math.pi/6, TAU*(k+1)/6 + math.pi/6
                m.loft([p + (t*math.cos(a0) + u_*math.sin(a0))*sz*.52 + n*.14, p + (t*math.cos(a1) + u_*math.sin(a1))*sz*.52 + n*.14], [.05, .05], 'Body', rim, 'Shell', sides=4, caps=False)
            if i % 2 == 0 and lat < 1.4: m.crystal(p + n * .5, nz(n + v(0, .5, -.3)), sz * .55, sz * .1, [argon, xenon, neon][(i // 2) % 3], 'Body', 'Crystal')
    for i in range(20):
        lon = TAU * i / 20; p, n = dome(-.02, lon); m.horn(p, p + n * 1.1 + v(0, .1, 0), p + n * 1.7 + v(0, .9, -.3), .34, rim, 'Body', 'Shell', 5, 4)
    def cloud(c, r, sk, n=5, spread=1.0):
        for k in range(n): m.rock(v(c) + v(R.uniform(-1, 1), R.uniform(-.6, .6), R.uniform(-1, 1)) * r * spread, r * R.uniform(.55, 1.0), puff, sk, 'Gas', 14, .2)
    for i in range(18):
        a = TAU * i / 18; cloud((math.sin(a) * 4.7, 5.4 + .4 * math.sin(a * 3), -.4 + math.cos(a) * 5.4), .75, 'Body', 2, .6)
    # neck and head
    m.loft([(0, 5.8, 3.8), (0, 6.6, 5.3), (0, 7.8, 6.5), (0, 9.0, 7.3)], [(1.25, 1.15), (.9, .9), (.72, .75), (.74, .78)], ['Body', 'Neck1', 'Neck2', 'Neck2'], haze, 'Gas', sides=10, per=4)
    m.loft([(0, 5.8, 3.8), (0, 6.6, 5.3), (0, 7.8, 6.5), (0, 9.0, 7.3)], [.3, .26, .22, .22], ['Body', 'Neck1', 'Neck2', 'Neck2'], core, 'Core', sides=6, per=4)
    for i, (y, z) in enumerate(((6.6, 5.2), (7.3, 6.0), (8.1, 6.65), (8.8, 7.1))): m.ring((0, y, z), (0, .75, .65), 1.05 - i * .1, .1, rim, 'Neck1' if i < 2 else 'Neck2', 'Shell', 14, 5)
    m.beast_head('Neck2', (0, 9.1, 7.3), (0, -.12, 1), 2.15, dict(skin=haze, plate=shell, horn=rim, eye=eye, mouth=argon, tooth=rim), horns='ram', tongue=False, snout=.82, width=1.15)
    for sx in (-1, 1):
        m.horn((sx*.8, 10.0, 7.6), (sx*1.9, 11.6, 6.6), (sx*1.7, 12.4, 4.8), .42, rim, 'Head', 'Horn', 6, 8, ridge=.16)
        for end, hip, knee, ank, toe in (('F', v(sx*2.9, 5.0, 2.9), v(sx*4.0, 3.2, 3.5), v(sx*4.0, 1.25, 3.2), v(sx*4.05, .35, 3.6)),
                                         ('B', v(sx*2.9, 4.9, -3.3), v(sx*4.0, 3.2, -3.9), v(sx*4.0, 1.25, -3.5), v(sx*4.05, .35, -3.2))):
            S = 'L' if sx > 0 else 'R'; a, b, c = end + 'U_' + S, end + 'L_' + S, end + 'T_' + S
            m.bone(a, 'Body', hip, knee); m.bone(b, a, knee, ank); m.bone(c, b, ank, toe)
            m.loft([v(sx*1.4, 5.5, hip[2]*.8), hip, knee], [1.5, 1.35, .95], [('Body'), (a, 'Body', .5), a], haze, 'Gas', sides=10, per=3)
            m.loft([knee, ank], [.95, .88], [(b, a, .5), b], haze, 'Gas', sides=10); m.loft([ank, toe, v(toe[0], .02, toe[2] + .1)], [.9, 1.15, 1.05], c, haze2, 'Gas', sides=10, per=3)
            m.loft([hip, knee, ank, toe], [.2, .18, .16, .14], [a, b, c, c], core, 'Core', sides=5)
            m.plate(knee + v(sx*.95, 0, 0), (sx, .2, .2), (0, -1, 0), 2.1, 1.5, .28, shell, b, 'Shell', 'shield')
            m.ring(lerp(knee, ank, .75), (0, 1, 0), 1.05, .1, rim, b, 'Shell', 14, 5)
            for k in range(3): a_ = (k - 1) * .6; m.horn(toe + v(math.sin(a_)*.85, 0, math.cos(a_)*.85), toe + v(math.sin(a_)*1.35, .05, math.cos(a_)*1.4), toe + v(math.sin(a_)*1.55, -.35, math.cos(a_)*1.65), .28, rim, c, 'Claws', 5, 4)
            cloud((toe[0], .7, toe[2]), .65, c, 4, 1.4)
    m.bone('Tail1', 'Body', (0, 5.4, -5.0), (0, 4.8, -7.4)); m.bone('Tail2', 'Tail1', (0, 4.8, -7.4), (0, 5.2, -9.8))
    m.loft([(0, 5.4, -5.0), (0, 4.8, -7.4), (0, 5.2, -9.8), (0, 6.2, -11.4)], [1.1, .7, .36, .04], ['Tail1', 'Tail2', 'Tail2', 'Tail2'], haze, 'Gas', sides=10, per=4)
    for i in range(5): cloud((0, 4.8 + i*.15, -7.0 - i*1.0), .7 - i*.09, 'Tail2' if i > 1 else 'Tail1', 2)
    # wings of vapour blades
    for sx in (1, -1):
        joints = [(sx*3.4, 9.0, 1.6), (sx*9.0, 13.0, -.2), (sx*14.6, 13.6, .6), (sx*19.5, 15.4, -1.4)]
        names = wing(m, sx, joints[0], joints, 'Body', rim, cover=lambda s, i, row: (shell if row else haze), flight=lambda s, i: [haze, haze2, shell][i % 3], n=(7, 8, 8), length=(2.4, 2.6, 2.7), width=1.45, armor=rim)
        for s in range(3):
            m.loft([v(joints[s]), v(joints[s+1])], [.16, .12], names[s], core, 'Core', sides=5)
            for k in range(3): p = lerp(v(joints[s]), v(joints[s+1]), .2 + .3*k); m.crystal(p + v(0, .2, 0), (sx*.25, 1, -.35), 1.4, .24, [argon, xenon, neon][(s + k) % 3], names[s])
    for i in range(10):
        a = TAU * i / 10; m.gem((math.cos(a) * 4.4, 13.2 + .5 * math.sin(a * 2), -.4 + math.sin(a) * 4.4), (.32, .46, .32), [argon, xenon, neon, core][i % 4], 'Body', 'Core')
    m.ring((0, 12.9, -.4), (0, 1, .12), 4.4, .07, rim, 'Body', 'Shell', 40, 4)
    m.export()
