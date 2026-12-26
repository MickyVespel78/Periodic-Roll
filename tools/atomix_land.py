"""Ground Atomix: dino, golem, frog, spider, scorpion, mammoth, chameleon."""
from atomix_kit import *

def limb(m, names, pts, radii, mat, mesh='Legs', sides=6, joint=None, armor=None):
    """a chain of tapered segments, a knuckle at every joint and an optional armour plate on each front face"""
    pts = [v(p) for p in pts]
    for i, n in enumerate(names):
        a, b = pts[i], pts[i+1]; mid = lerp(a, b, .45)
        sk0 = (n, names[i-1], .5) if i else n
        m.loft([a, mid, b], [radii[i] * .92, radii[i] * 1.12, radii[i+1] * .9], [sk0, n, n], mat, mesh, sides=sides)
        if i and joint: m.rock(a, radii[i] * 1.08, joint, (n, names[i-1], .5), mesh, n=10, jit=.1)
        if armor:
            d = nz(b - a); out = v(np.sign(a[0]) * .7, 0, .7); out = nz(out - d * np.dot(out, d))
            m.plate(mid + out * radii[i] * .95, out, d, np.linalg.norm(b - a) * .62, radii[i] * 1.5, radii[i] * .28, armor, n, mesh, 'shield')

def claws(m, c, bone, mat, n=3, spread=.55, length=.55, r=.09, fwd=Z, mesh='Claws'):
    c = v(c); sd, uu, f = basis(fwd)
    for i in range(n):
        a = (i - (n-1)/2) * spread / max(1, n-1) * 2
        d = nz(f * math.cos(a) + sd * math.sin(a)); base = c + d * length * .45
        m.loft([c, base], [r * 1.5, r * 1.15], bone, mat.split('|')[0], mesh, sides=5)
        m.horn(base, base + d * length * .55 + Y * .06, base + d * length * .85 - Y * .2, r * 1.1, mat.split('|')[-1], bone, mesh, sides=4, segs=3)

# ------------------------------------------------------------------ grass raptor (H, N, O)
def dino():
    m = Model('dino', 3); R = m.R
    skin = m.mat('Hide', '#1f4a2c', 'body', .25, .55); dark = m.mat('HideDark', '#10291c', 'body', .35, .45)
    plate = m.mat('JadePlate', '#3f8a4a', 'mane', .55, .35); leaf = m.mat('Leaf', '#6fcf4a', 'mane', .15, .55); leaf2 = m.mat('LeafDeep', '#2f8f46', 'mane', .15, .6)
    belly = m.mat('Belly', '#b9b27a', 'belly', .15, .55); horn = m.mat('Bone', '#e6dcc0', 'horn', .2, .4)
    eye = m.glow('Eye', '#ffd21f', 2.6, 'eye'); vein = m.glow('Sap', '#9dff5a', 1.5); mouth = m.mat('Mouth', '#5a1f22', 'accent', 0, .5)
    m.bone('Root', None, (0, 0, 0))
    spine = [(0, 2.45, -6.4), (0, 2.6, -5.0), (0, 2.85, -3.6), (0, 3.05, -2.2), (0, 3.15, -.85), (0, 3.2, .1), (0, 3.4, 1.15), (0, 3.85, 2.05), (0, 4.65, 2.6), (0, 5.35, 3.0)]
    m.bone('Hip', 'Root', spine[4], spine[5]); m.bone('Spine1', 'Hip', spine[5], spine[6]); m.bone('Spine2', 'Spine1', spine[6], spine[7])
    m.bone('Neck1', 'Spine2', spine[7], spine[8]); m.bone('Neck2', 'Neck1', spine[8], spine[9])
    m.bone('Tail1', 'Hip', spine[4], spine[3]); m.bone('Tail2', 'Tail1', spine[3], spine[2]); m.bone('Tail3', 'Tail2', spine[2], spine[1]); m.bone('Tail4', 'Tail3', spine[1], spine[0])
    names = ['Tail4', 'Tail3', 'Tail2', 'Tail1', 'Hip', 'Spine1', 'Spine2', 'Neck1', 'Neck2']
    surf = m.loft(spine, [(.04, .05), (.17, .2), (.3, .36), (.46, .55), (.72, .82), (.86, .98), (.8, .9), (.5, .62), (.34, .46), (.34, .42)], lambda u: seg_skin(names, u), skin, sides=10, power=2.3, belly=belly, per=4)
    # overlapping jade scales down both flanks
    for row, (ang, sc) in enumerate(((.55, 1.0), (.12, .82), (-.3, .6))):
        for i in range(30):
            u = .08 + i * .029 + row * .012
            if u > .93: break
            for sx in (0, 1):
                a = ang if sx == 0 else math.pi - ang
                p, n, t, sk = surf(u, a); size = .16 + .34 * math.sin(math.pi * min(1, max(0, (u - .02) / .98))) ** 1.4
                m.plate(p, n, -t, size * 1.15 * sc, size * sc, .05, plate if (i + row) % 3 else dark, sk, 'Body', 'blade', .06)
        for i in range(12):
            u = .42 + i * .03
            if row == 1:
                for a in (.34, math.pi - .34):
                    p, n, t, sk = surf(u, a); m.plate(p + n * .07, n, -t, .12, .06, .025, vein, sk, 'Body')
    # leaf-blade crest from the skull to the tail tip
    for i in range(34):
        u = .03 + i * .0285; p, n, t, sk = surf(u, math.pi/2); s_ = .2 + .95 * math.sin(math.pi * min(1, u * 1.02)) ** 1.6
        d = nz(n * .9 - t * 1.0); m.feather(p - n * .05, d, X, s_, s_ * .42, leaf if i % 2 else leaf2, sk, 'Flora', .03)
        for sx in (-1, 1):
            if i % 3 == 0 and .3 < u < .9:
                q, qn, qt, qk = surf(u, math.pi/2 - sx * .55); m.feather(q, nz(qn - qt * 1.4), v(sx, .3, 0), s_ * .7, s_ * .28, leaf2, qk, 'Flora', .025)
    for i in range(5):   # tail fan
        a = (i - 2) * .34; m.feather(v(spine[0]) + v(0, 0, .3), v(math.sin(a), .12 + .05 * abs(2 - i), -math.cos(a)), Y, 1.5 - .18 * abs(i - 2), .5, leaf if i % 2 else leaf2, 'Tail4', 'Flora')
    m.beast_head('Neck2', (0, 5.38, 2.92), (0, -.1, 1), 1.18, dict(skin=skin, plate=plate, horn=horn, eye=eye, mouth=mouth, tooth=horn), horns='swept', tongue=True, snout=1.25, width=.92)
    for i in range(7):
        a = -1.2 + i * .4; m.feather((math.sin(a) * .42, 5.62 + math.cos(a) * .24, 3.0), (math.sin(a) * .8, math.cos(a) * .7, -1.25), (math.sin(a), math.cos(a), .4), 1.25 - .1 * abs(3 - i), .34, leaf if i % 2 else leaf2, 'Head', 'Flora')
    for sx, S in ((1, 'L'), (-1, 'R')):
        sh, el, wr = v(sx*.66, 3.35, 1.55), v(sx*1.0, 2.65, 1.75), v(sx*.95, 2.4, 2.55)
        m.bone('Arm_' + S, 'Spine2', sh, el); m.bone('Hand_' + S, 'Arm_' + S, el, wr)
        limb(m, ['Arm_' + S, 'Hand_' + S], [sh, el, wr], [.3, .18, .12], skin, joint=dark, armor=plate)
        claws(m, wr, 'Hand_' + S, horn, 3, .5, .6, .07)
        for k in range(4): m.feather(lerp(el, wr, k / 4), (sx*.5, -.1, -1), (sx, .4, 0), .9 - k * .12, .24, leaf2, 'Hand_' + S, 'Flora', .02)
        hip, knee, ank, toe = v(sx*.72, 3.0, -.3), v(sx*.98, 2.0, .7), v(sx*.98, .95, -.35), v(sx*.98, .22, .25)
        m.bone('Thigh_' + S, 'Hip', hip, knee); m.bone('Shin_' + S, 'Thigh_' + S, knee, ank); m.bone('Foot_' + S, 'Shin_' + S, ank, toe)
        limb(m, ['Thigh_' + S, 'Shin_' + S, 'Foot_' + S], [hip, knee, ank, toe], [.62, .34, .18, .2], skin, sides=8, joint=dark, armor=plate)
        claws(m, toe, 'Foot_' + S, horn, 3, .75, .95, .12)
        m.horn(toe + v(-sx*.2, .22, .12), toe + v(-sx*.28, .9, .5), toe + v(-sx*.28, .45, 1.1), .12, horn, 'Foot_' + S, 'Claws', 4, 5)
    m.export()

# ------------------------------------------------------------------ moss titan golem (C, P, S, Se)
def golem():
    m = Model('golem', 5); R = m.R
    stone = m.mat('Basalt', '#3a4148', 'body', .2, .72); stone2 = m.mat('Granite', '#59636a', 'body', .2, .68); dark = m.mat('Deep', '#1d2227', 'body', .25, .6)
    moss = m.mat('Moss', '#3f7d32', 'mane', 0, .9); moss2 = m.mat('Lichen', '#86b83c', 'mane', 0, .85); wood = m.mat('Root', '#4a3320', 'horn', 0, .8)
    core = m.glow('Core', '#8dff5c', 2.6); rune = m.glow('Rune', '#5cff9a', 1.8, 'accent'); eye = m.glow('Eye', '#c8ff5a', 3, 'eye'); shroom = m.glow('Spore', '#59e8d0', 1.6)
    m.bone('Root', None, (0, 0, 0)); m.bone('Pelvis', 'Root', (0, 2.7, -.1), (0, 3.4, 0)); m.bone('Chest', 'Pelvis', (0, 3.5, 0), (0, 5.3, .2)); m.bone('Head', 'Chest', (0, 5.75, 1.15), (0, 5.85, 2.05))
    def slab(c, half, mat, bone, mesh='Body', yaw=0.0, pitch=0.0, roll=0.0, taper=1.0):
        m.box(c, half, mat, bone, mesh, .34, rot(Y, yaw) @ rot(X, pitch) @ rot(Z, roll), taper, .05)
    def mossy(c, half, bone, n=5):
        c = v(c); h = v(half)
        for i in range(n):
            p = c + v(R.uniform(-.8, .8) * h[0], h[1] * R.uniform(.8, 1.02), R.uniform(-.8, .8) * h[2])
            m.rock(p, v(R.uniform(.22, .5), R.uniform(.08, .17), R.uniform(.22, .5)), moss if i % 3 else moss2, bone, 'Flora', 12, .25)
    slab((0, 2.85, -.1), (.95, .55, .72), stone, 'Pelvis'); slab((0, 3.55, 0), (.72, .45, .55), dark, 'Pelvis')
    # ribcage of slabs around a burning core
    m.gem((0, 4.5, .72), (.5, .72, .45), core, 'Chest')
    m.ring((0, 4.5, 1.02), Z, .7, .12, dark, 'Chest', 'Body', 8, 5)
    for sx in (-1, 1):
        slab((sx*.98, 4.75, .25), (.62, .92, .82), stone, 'Chest', yaw=sx*.18, roll=-sx*.12, taper=1.18)
        slab((sx*.62, 5.28, .75), (.55, .3, .42), stone2, 'Chest', yaw=sx*.3, roll=sx*.28)
        for i in range(2): m.horn((sx*1.0, 3.95 + i*.95, 1.0), (sx*.8, 3.9 + i*1.0, 1.4), (sx*.42, 4.1 + i*.8, 1.3), .15, stone2, 'Chest', 'Body', 5, 4)
        slab((sx*.68, 4.3, -.55), (.58, .95, .42), dark, 'Chest', roll=sx*.1)
    slab((0, 3.95, .45), (.45, .34, .44), stone2, 'Chest', taper=1.3); slab((0, 5.45, -.15), (1.0, .42, .7), stone2, 'Chest')
    mossy((0, 5.55, -.3), (1.2, .4, .75), 'Chest', 9)
    for i in range(3): slab((0, 4.05 + i*.55, -.95), (.3 - i*.02, .22, .24), stone2, 'Chest', pitch=-.3); m.gem((0, 4.05 + i*.55, -1.2), (.1, .16, .08), rune, 'Chest')
    # head thrust out in front of the shoulders, root antlers
    slab((0, 5.97, 1.27), (.5, .42, .48), stone, 'Head', taper=.8); slab((0, 6.24, 1.44), (.6, .15, .42), dark, 'Head', pitch=.18); slab((0, 5.67, 1.54), (.36, .18, .32), stone2, 'Head', taper=1.25)
    for sx in (-1, 1):
        m.hull([(sx*.09, 6.07, 1.90), (sx*.47, 6.19, 1.82), (sx*.42, 5.98, 1.85), (sx*.14, 5.90, 1.91), (sx*.27, 6.05, 1.62)], eye, 'Head', 'Head')
        m.horn((sx*.42, 6.22, 1.07), (sx*1.2, 6.82, 0.82), (sx*1.15, 7.67, 1.07), .17, wood, 'Head', 'Horn', 6, 7, ridge=.15)
        m.horn((sx*.9, 6.72, 0.92), (sx*1.55, 6.97, 0.87), (sx*1.85, 7.32, 1.22), .09, wood, 'Head', 'Horn', 5, 4)
        m.horn((sx*.98, 7.17, 0.90), (sx*.75, 7.47, 0.72), (sx*.6, 7.82, 0.82), .07, wood, 'Head', 'Horn', 5, 4)
    for sx, S in ((1, 'L'), (-1, 'R')):
        sh, el, wr, fist = v(sx*1.95, 5.1, .15), v(sx*2.55, 3.45, .2), v(sx*2.6, 1.95, .6), v(sx*2.62, 1.0, .85)
        u, f, h = 'UpArm_' + S, 'ForeArm_' + S, 'Hand_' + S
        m.bone(u, 'Chest', sh, el); m.bone(f, u, el, wr); m.bone(h, f, wr, fist)
        slab((sx*2.05, 5.35, .1), (.82, .68, .85), stone2, u, yaw=sx*.2, roll=-sx*.28, taper=.72)   # pauldron boulder
        for i in range(3): m.crystal((sx*(1.9 + i*.32), 5.85 - i*.16, -.1 - i*.15), (sx*(.3 + i*.25), 1, -.25), .85 - i*.12, .17, core, u)
        mossy((sx*2.05, 5.75, .15), (.7, .3, .7), u, 6)
        slab(lerp(sh, el, .62), (.42, .72, .44), dark, u, roll=sx*.36)
        m.rock(el, .46, stone2, (f, u, .5), n=12, jit=.12)
        slab(lerp(el, wr, .52), (.55, .78, .6), stone, f, roll=sx*.03, pitch=-.24, taper=.7)
        for i in range(3): m.gem(lerp(el, wr, .3 + i*.22) + v(sx*.56, 0, .08), (.07, .13, .1), rune, f, d=Z)
        slab(fist, (.64, .55, .6), stone2, h, taper=.85)
        for i in range(4): slab(fist + v((i - 1.5)*.31, -.2, .62), (.14, .36, .2), dark, h, pitch=.25)
        hip, knee, ank, toe = v(sx*.72, 2.55, -.1), v(sx*.95, 1.45, .12), v(sx*1.0, .5, -.05), v(sx*1.0, .25, .7)
        m.bone('Thigh_' + S, 'Pelvis', hip, knee); m.bone('Shin_' + S, 'Thigh_' + S, knee, ank); m.bone('Foot_' + S, 'Shin_' + S, ank, toe)
        slab(lerp(hip, knee, .5), (.45, .62, .48), stone, 'Thigh_' + S, roll=sx*.18, taper=1.15)
        slab(lerp(knee, ank, .5), (.5, .52, .5), stone2, 'Shin_' + S, taper=.8); slab(knee + v(0, 0, .42), (.3, .32, .18), dark, 'Shin_' + S, pitch=-.15)
        slab(v(sx*1.02, .28, .18), (.6, .28, .82), dark, 'Foot_' + S, taper=.8); mossy(lerp(knee, ank, .2), (.45, .2, .45), 'Shin_' + S, 3)
        for k in range(5):   # hanging vines
            x = sx * (1.55 + k*.22); top = v(x, 4.85 - k*.05, .72); ln = R.uniform(.8, 1.7)
            m.loft([top, top + v(sx*.06, -ln*.5, .14), top + v(-sx*.02, -ln, .05)], [.045, .032, .018], u, wood, 'Flora', sides=4, per=3)
            for j in range(3): m.feather(top + v(0, -ln*(.3 + j*.25), .1), (R.uniform(-.6, .6), -1, .3), (0, .3, 1), .32, .2, moss2, u, 'Flora', .015)
    for p, sc, b in (((1.35, 5.95, -.55), 1.0, 'Chest'), ((.95, 5.95, -.75), .65, 'Chest'), ((-2.5, 5.95, -.35), .8, 'UpArm_R')):
        p = v(p); m.loft([p, p + v(0, .45*sc, 0)], [.08*sc, .06*sc], b, stone2, 'Flora', sides=6)
        m.loft([p + v(0, .38*sc, 0), p + v(0, .52*sc, 0), p + v(0, .66*sc, 0)], [.34*sc, .26*sc, .03], b, shroom, 'Flora', sides=7)
    m.export()

# ------------------------------------------------------------------ crystal stone frog (alkaline earth)
def frog():
    m = Model('frog', 7); R = m.R
    stone = m.mat('Slate', '#4b4038', 'body', .2, .7); plate = m.mat('Sandstone', '#8a6b4a', 'body', .3, .55); dark = m.mat('Obsidian', '#241c1a', 'body', .45, .35)
    belly = m.mat('Clay', '#b59a72', 'belly', .05, .7); moss = m.mat('Moss', '#57752f', 'mane', 0, .9); tongue = m.mat('Tongue', '#a8332c', 'accent', .1, .4); claw = m.mat('Flint', '#d8ccb4', 'horn', .3, .35)
    amber = m.glow('Amber', '#ffa21f', 1.7); amber2 = m.glow('AmberLight', '#ffd76a', 2.0, 'accent'); eye = m.glow('Eye', '#ffcc22', 2.4, 'eye'); slit = m.mat('Slit', '#0a0604', 'accent', 0, .2)
    m.bone('Root', None, (0, 0, 0)); m.bone('Body', 'Root', (0, 1.6, -1.0), (0, 2.0, .6)); m.bone('Head', 'Body', (0, 2.25, .9), (0, 2.2, 2.6)); m.bone('Jaw', 'Head', (0, 1.85, 1.0), (0, 1.55, 2.6))
    surf = m.loft([(0, 1.05, -2.25), (0, 1.45, -1.55), (0, 1.85, -.4), (0, 2.0, .55), (0, 1.95, 1.2)], [(.25, .2), (1.05, .75), (1.55, 1.05), (1.4, .9), (1.1, .65)], 'Body', stone, sides=10, power=2.6, belly=belly, per=4)
    for ri, ang in enumerate((1.57, 1.0, .5, .05)):
        for i in range(9 - ri):
            u = .1 + i * .095 + ri * .025
            for a in ([ang] if ri == 0 else [ang, math.pi - ang]):
                p, n, t, sk = surf(u, a); s_ = .3 + .42 * math.sin(math.pi * u)
                m.plate(p, n, -t, s_ * 1.05, s_ * .95, .14 - ri * .02, plate if (i + ri) % 3 else dark, sk, 'Body', 'hex')
                if (i + ri * 2) % 5 == 1: m.rock(p + n * .12, v(.3, .09, .3), moss, sk, 'Flora', 10)
    for i, (u, a, ln) in enumerate(((.46, 1.57, 1.55), (.58, 1.1, 1.0), (.58, 2.05, 1.05), (.3, 1.3, .9), (.34, 1.95, .8), (.7, 1.57, .8), (.18, 1.57, .6))):
        p, n, t, sk = surf(u, a); d = nz(n - t * .45)
        m.crystal(p, d, ln, .22 + ln * .05, amber, sk)
        for k in range(3): q = nz(d + v(R.uniform(-.8, .8), R.uniform(-.2, .3), R.uniform(-.8, .8))); m.crystal(p + q * .1, q, ln * .48, .11, amber2 if k == 0 else amber, sk)
        m.rock(p, v(.34, .16, .34), dark, sk, n=12)
    # broad angular head
    both = lambda pts: pts + [(-x, y, z) for x, y, z in pts]
    m.hull(both([(1.25, 2.05, .95), (.85, 2.75, 1.15), (.45, 2.9, 1.7), (1.05, 2.1, 2.05), (.6, 2.3, 2.65), (.15, 2.2, 2.82), (1.2, 1.82, 1.6), (.5, 1.88, 2.7)]), stone, 'Head', 'Head')
    m.hull(both([(1.2, 1.7, .9), (1.12, 1.66, 1.8), (.55, 1.62, 2.66), (.12, 1.6, 2.8), (.8, 1.15, .95), (.45, 1.2, 2.3), (.1, 1.25, 2.55)]), belly, 'Jaw', 'Head')
    for sx in (-1, 1):
        e = v(sx*.92, 2.78, 1.55)
        m.rock(e, v(.48, .42, .48), plate, 'Head', 'Head', 14, .12)
        m.gem(e + v(sx*.25, .05, .44), (.32, .28, .26), eye, 'Head', d=v(sx*.5, .1, .8))
        m.hull([e + v(sx*.39, .21, .69), e + v(sx*.44, .05, .74), e + v(sx*.39, -.11, .69), e + v(sx*.33, .05, .74), e + v(sx*.37, .05, .60)], slit, 'Head', 'Head')
        m.hull([e + v(sx*-.1, .36, .3), e + v(sx*.5, .34, .05), e + v(sx*.45, .28, .5), e + v(sx*.05, .52, .0), e + v(sx*.3, .22, .2)], dark, 'Head', 'Head')
        m.hull([(sx*.14, 2.26, 2.8), (sx*.32, 2.28, 2.72), (sx*.2, 2.4, 2.64), (sx*.22, 2.28, 2.62)], slit, 'Head', 'Head')
        for i in range(5):
            x = sx*(.2 + i*.21); z = 2.66 - (i*i)*.055
            m.cone((x, 1.82, z), (x, 1.56, z + .03), .07, claw, 'Head', 'Head', 4)
        m.crystal((sx*.55, 2.85, 1.05), (sx*.4, .8, -.6), .7, .14, amber, 'Head')
        m.plate((sx*1.2, 2.0, 1.35), (sx, .2, .1), (0, -.05, -1), .7, .62, .14, dark, 'Head', 'Head', 'shield')
    m.plate((0, 2.62, 2.2), (0, 1, .55), (0, -.4, 1), .55, .8, .14, dark, 'Head', 'Head', 'shield')
    pts = [(0, 1.55, 1.6), (0, 1.5, 2.45), (0, 1.2, 3.15), (0, .72, 3.55)]
    par = 'Jaw'
    for i in range(3):
        n = 'Tongue%d' % (i + 1); m.bone(n, par, pts[i], pts[i+1]); par = n
        m.loft([pts[i], pts[i+1]], [(.34 - i*.07, .09), (.27 - i*.07, .07)], n, tongue, 'Head', sides=6)
    m.gem(v(pts[-1]), (.2, .14, .24), tongue, 'Tongue3', d=v(0, -.6, .7))
    for sx, S in ((1, 'L'), (-1, 'R')):
        hip, knee, ank, toe = v(sx*1.15, 1.45, -1.35), v(sx*2.35, 1.9, -.35), v(sx*2.15, .45, -1.55), v(sx*2.45, .2, -.45)
        t, s, f = 'Thigh_' + S, 'Shin_' + S, 'Foot_' + S
        m.bone(t, 'Body', hip, knee); m.bone(s, t, knee, ank); m.bone(f, s, ank, toe)
        limb(m, [t, s, f], [hip, knee, ank, toe], [.68, .46, .28, .24], stone, sides=7, joint=plate, armor=plate)
        claws(m, toe, f, stone + '|' + claw, 4, .9, .66, .11)
        sh, el, wr, hd = v(sx*1.25, 1.65, .75), v(sx*1.85, 1.0, .85), v(sx*1.7, .32, 1.4), v(sx*1.75, .2, 1.85)
        a, fa, h = 'Arm_' + S, 'Forearm_' + S, 'Hand_' + S
        m.bone(a, 'Body', sh, el); m.bone(fa, a, el, wr); m.bone(h, fa, wr, hd)
        limb(m, [a, fa, h], [sh, el, wr, hd], [.46, .32, .22, .2], stone, sides=7, joint=dark, armor=plate)
        claws(m, hd, h, stone + '|' + claw, 4, .85, .46, .085)
    m.export()

# ------------------------------------------------------------------ violet void-widow (alkali metals)
def spider():
    m = Model('spider', 11); R = m.R
    shell = m.mat('Chitin', '#1a1530', 'body', .75, .28); plate = m.mat('Gunmetal', '#322a55', 'body', .85, .25); silver = m.mat('LilacSteel', '#c4bbe6', 'mane', .9, .22)
    fang = m.mat('Fang', '#e9e4ff', 'horn', .5, .2); glow = m.glow('Violet', '#a457ff', 2.4); glow2 = m.glow('Lilac', '#d9a6ff', 2.0, 'accent'); eye = m.glow('Eye', '#e07bff', 3.2, 'eye'); dk = m.mat('Joint', '#0c0a16', 'body', .5, .45)
    m.bone('Root', None, (0, 0, 0)); m.bone('Thorax', 'Root', (0, 1.75, .35), (0, 1.8, 1.4)); m.bone('Abdomen', 'Thorax', (0, 1.85, -.35), (0, 2.3, -2.4))
    both = lambda pts: pts + [(-x, y, z) for x, y, z in pts]
    m.hull(both([(.55, 2.15, -.35), (.92, 1.85, .25), (.78, 1.75, 1.05), (.42, 2.05, 1.45), (.3, 2.45, .35), (.55, 1.35, -.1), (.45, 1.3, 1.1), (.2, 1.6, 1.62)]), shell, 'Thorax', 'Body')
    for k, (z, w) in enumerate(((-.05, .62), (.45, .55), (.92, .42))):
        for sx in (-1, 1): m.plate((sx*.38, 2.28 - k*.07, z), (sx*.45, 1, .05*k), (0, -.1, -1), .66, w, .1, plate, 'Thorax', 'Body', 'shield')
        m.gem((0, 2.46 - k*.1, z), (.09, .08, .22), glow, 'Thorax')
    # faceted abdomen: a burning core seen through the gaps between armour plates
    path = [(0, 1.85, -.3), (0, 2.1, -.85), (0, 2.35, -1.75), (0, 2.3, -2.65), (0, 1.95, -3.3)]
    m.loft(path, [(.25, .22), (.82, .7), (1.14, .98), (.86, .74), (.1, .09)], 'Abdomen', glow, 'Core', sides=9, per=3)
    surf = m.loft(path, [(.22, .2), (.72, .6), (1.02, .86), (.76, .63), (.06, .06)], 'Abdomen', shell, 'Body', sides=9, per=3)
    for row, ang in enumerate((1.57, .9, .2, -.5)):
        for i in range(5):
            u = .17 + i * .17 + (row % 2) * .04
            for a in ([ang] if row == 0 else [ang, math.pi - ang]):
                p, n, t, sk = surf(u, a); s_ = .34 + .46 * math.sin(math.pi * min(.95, u))
                m.plate(p + n * .14, n, -t, s_ * .95, s_ * .9, .1, plate if row % 2 else shell, sk, 'Body', 'shield', .05)
    for i in range(6):
        u = .2 + i * .13; p, n, t, sk = surf(u, 1.57); d = nz(n - t * .9)
        m.horn(p + n * .1, p + d * .55, p + d * (1.15 - abs(i - 2) * .12) - t * .3, .13, silver, sk, 'Horn', 4, 4)
        m.gem(p + n * .27 - t * .26, (.07, .06, .14), glow2, sk)
    m.horn((0, 1.95, -3.25), (0, 2.0, -3.7), (0, 2.45, -3.95), .14, silver, 'Abdomen', 'Horn', 5, 4)
    # head: brow horns, eight eyes, sickle fangs
    for sx in (-1, 1):
        m.plate((sx*.36, 2.12, 1.38), (sx*.3, .75, .75), (sx*.1, -.2, 1), .55, .42, .1, silver, 'Thorax', 'Head', 'shield')
        for ex, ey, ez, r in ((.2, 1.9, 1.62, .15), (.46, 1.96, 1.45, .09), (.17, 2.16, 1.56, .075), (.62, 1.86, 1.24, .07)):
            m.gem((sx*ex, ey, ez), (r, r * .8, r), eye, 'Thorax', 'Head', Z)
        m.horn((sx*.42, 2.28, 1.15), (sx*.85, 2.95, 1.25), (sx*.72, 3.25, 2.05), .12, silver, 'Thorax', 'Horn', 5, 6)
        S = 'L' if sx > 0 else 'R'
        fb = v(sx*.27, 1.55, 1.55); m.bone('Fang_' + S, 'Thorax', fb, fb + v(0, -.8, .5))
        m.loft([fb, fb + v(sx*.08, -.28, .28)], [.2, .14], 'Fang_' + S, plate, 'Head', sides=6)
        m.horn(fb + v(sx*.08, -.28, .28), fb + v(sx*.18, -.95, .72), fb + v(-sx*.14, -1.2, .28), .13, fang, 'Fang_' + S, 'Horn', 5, 6)
        m.gem(fb + v(-sx*.12, -1.22, .26), (.045, .09, .045), glow2, 'Fang_' + S)
        pb = v(sx*.58, 1.62, 1.3); m.bone('Palp_' + S, 'Thorax', pb, pb + v(sx*.4, -.2, .9))
        limb(m, ['Palp_' + S], [pb, pb + v(sx*.42, .1, .7)], [.15, .09], shell, joint=glow)
        m.horn(pb + v(sx*.42, .1, .7), pb + v(sx*.5, -.1, 1.05), pb + v(sx*.4, -.6, 1.0), .08, silver, 'Palp_' + S, 'Horn', 4, 3)
    for sx, S in ((1, 'L'), (-1, 'R')):
        for i, (az, reach, knee_h) in enumerate(((.9, 3.9, 3.55), (.34, 3.7, 3.15), (-.24, 3.65, 3.05), (-.82, 4.0, 3.45))):
            base = v(sx*.68, 1.7, .9 - i*.38); d = v(sx*math.cos(az), 0, math.sin(az))
            knee = base + d * reach * .42 + v(0, knee_h - 1.7, 0); ank = base + d * reach * .8 + v(0, -.25, 0); tip = v(base[0], 0, base[2]) + d * reach
            a, b, c = ('Leg_%s%d_%s' % (S, i+1, n) for n in ('Femur', 'Tibia', 'Tarsus'))
            m.bone(a, 'Thorax', base, knee); m.bone(b, a, knee, ank); m.bone(c, b, ank, tip)
            limb(m, [a, b], [base, knee, ank], [.24, .17, .11], shell, sides=6, joint=silver)
            m.loft([ank, lerp(ank, tip, .45) + d * .14, tip], [.13, .085, .008], c, plate, 'Legs', sides=4)
            m.rock(ank, .13, dk, (c, b, .5), 'Legs', 8, .08)
            for bone, p0, p1, r in ((a, base, knee, .22), (b, knee, ank, .16)):
                dd = nz(p1 - p0); out = nz(Y - dd * dd[1])
                m.plate(lerp(p0, p1, .5) + out * r, out, dd, np.linalg.norm(p1 - p0) * .55, r * 1.5, .06, plate, bone, 'Legs', 'shield')
                m.gem(lerp(p0, p1, .5) + out * (r + .09), (.04, .035, .16), glow, bone, 'Legs', out)
                m.horn(lerp(p0, p1, .82) + out * r * .7, lerp(p0, p1, .8) + out * (r + .3), lerp(p0, p1, .68) + out * (r + .55), .07, silver, bone, 'Horn', 4, 3)
    m.export()

# ------------------------------------------------------------------ halogen lion-scorpion with lionfish spines
def scorpion():
    m = Model('scorpion', 13); R = m.R
    shell = m.mat('Chitin', '#0f2430', 'body', .7, .3); plate = m.mat('TealPlate', '#1d4a55', 'body', .8, .26); edge = m.mat('Brass', '#c99a3d', 'horn', .95, .28); dk = m.mat('Joint', '#081218', 'body', .4, .5)
    pale = m.glow('Fluorine', '#e8ff7a', 1.5, 'accent'); green = m.glow('Chlorine', '#53ff6a', 1.7); red = m.glow('Bromine', '#ff5a2a', 1.6, 'accent'); vio = m.glow('Iodine', '#a14bff', 1.9)
    web = m.mat('Web', '#1f6a5a', 'fin', .2, .4, '#1f8a6a', .5, .55); eye = m.glow('Eye', '#ff3b30', 3, 'eye'); fang = m.mat('Fang', '#e9e2cf', 'horn', .3, .25)
    m.bone('Root', None, (0, 0, 0)); m.bone('Body', 'Root', (0, 1.35, 0), (0, 1.45, 1.0)); m.bone('Head', 'Body', (0, 1.45, 1.35), (0, 1.45, 2.35)); m.bone('Abd', 'Body', (0, 1.4, -.55), (0, 1.55, -1.7))
    seg = [(1.45, .62, .5), (.85, .92, .58), (.2, 1.0, .62), (-.45, .95, .6), (-1.05, .82, .55), (-1.6, .66, .48), (-2.05, .46, .4)]
    for i, (z, w, h) in enumerate(seg):
        b = 'Body' if i < 3 else 'Abd'
        def S(x, y, zz): return (x, 1.4 + y, z + zz)
        pts = [S(sx*w, 0, .28) for sx in (-1, 1)] + [S(sx*w*1.05, -.05, -.2) for sx in (-1, 1)] + [S(sx*w*.55, h, .2) for sx in (-1, 1)] + [S(sx*w*.62, h*1.12, -.34) for sx in (-1, 1)] + [S(sx*w*.6, -h*.6, .1) for sx in (-1, 1)] + [S(0, h*1.18, -.3)]
        m.hull(pts, plate if i % 2 else shell, b, 'Body')
        for sx in (-1, 1):
            m.plate(S(sx*w*.98, .08, 0), (sx, .45, 0), (sx*.35, -.1, -1), .62, .42, .09, shell if i % 2 else plate, b, 'Body', 'point')
            m.gem(S(sx*w*.78, h*.5, -.26), (.06, .06, .16), green if i % 2 else vio, b)
        if i < 6: m.loft([S(0, 0, -.3), S(0, 0, -.55)], [(w*.6, h*.6), (w*.55, h*.55)], b, dk, 'Body', sides=8)
    # head with mandibles
    both = lambda pts: pts + [(-x, y, z) for x, y, z in pts]
    m.hull(both([(.55, 1.8, 1.5), (.62, 1.35, 1.7), (.34, 1.9, 2.0), (.28, 1.55, 2.45), (.12, 1.35, 2.55), (.4, 1.05, 1.75), (0, 2.02, 1.7)]), shell, 'Head', 'Head')
    m.plate((0, 2.02, 1.85), (0, 1, .45), (0, -.3, 1), .8, .7, .12, plate, 'Head', 'Head', 'shield')
    for sx in (-1, 1):
        m.hull([(sx*.2, 1.78, 2.22), (sx*.48, 1.86, 1.95), (sx*.44, 1.72, 2.02), (sx*.24, 1.68, 2.26), (sx*.3, 1.77, 2.0)], eye, 'Head', 'Head')
        m.gem((sx*.13, 1.93, 2.12), (.06, .05, .07), eye, 'Head', 'Head', Z)
        m.horn((sx*.34, 1.28, 2.2), (sx*.62, .85, 2.8), (sx*.06, .72, 2.85), .14, fang, 'Head', 'Horn', 5, 6)
        m.horn((sx*.3, 1.98, 1.8), (sx*.75, 2.55, 1.6), (sx*.95, 2.65, .9), .11, edge, 'Head', 'Horn', 5, 6)
    # lionfish mane: three tight rows of banded venom spines along the back
    cols = [pale, green, red, vio]
    for row in (0, 1, -1):
        prevs = None
        for i in range(12 if row == 0 else 9):
            z = 1.2 - i * (.27 if row == 0 else .33); b = 'Body' if z > -.4 else 'Abd'
            base = v(row * .3, 1.95 + .12 * math.sin(i * .25) - (0 if row == 0 else .08), z)
            ln = (2.1 if row == 0 else 1.45) * (.55 + .45 * math.sin(math.pi * (i + 1) / (13 if row == 0 else 10)))
            d = nz(v(row * .12, 1, -.55)); c = cols[(i + (row != 0)) % 4]
            mid = base + d * ln * .55; tip = base + d * ln + v(0, 0, -.18)
            m.loft([base, mid], [.07, .045], b, dk, 'Spine', sides=5); m.loft([mid, lerp(mid, tip, .5)], [.05, .035], b, c, 'Spine', sides=5)
            m.loft([lerp(mid, tip, .5), tip], [.035, .004], b, edge, 'Spine', sides=5)
            if prevs is not None and prevs[2] == b:
                pb, pm, _ = prevs; m.sheet([[pb, lerp(pb, pm, .85)], [base, lerp(base, mid, .85)]], web, [b, b], 'Spine')
            prevs = (base, mid, b)
    # segmented tail arching over the back
    tp = [(0, 1.45, -2.1), (0, 1.9, -3.0), (0, 2.95, -3.45), (0, 4.05, -3.05), (0, 4.65, -2.0), (0, 4.6, -.85)]
    par = 'Abd'
    for i in range(5):
        n = 'T%d' % (i + 1); a, b = v(tp[i]), v(tp[i+1]); m.bone(n, par, a, b); par = n
        r = .46 - i * .055; d = nz(b - a)
        m.loft([a, lerp(a, b, .18), lerp(a, b, .7), b], [r*.6, r*1.05, r*.92, r*.55], n, plate if i % 2 else shell, 'Tail', sides=7)
        out = nz(np.cross(X, d));
        if np.dot(out, v(0, 1, -.6)) < 0: out = -out
        m.plate(lerp(a, b, .45) + out * r, out, d, np.linalg.norm(b - a) * .6, r * 1.5, .08, shell, n, 'Tail', 'shield')
        m.horn(lerp(a, b, .35) + out * r, lerp(a, b, .3) + out * (r + .4), lerp(a, b, .05) + out * (r + .65), .09, edge, n, 'Horn', 4, 4)
        for sx in (-1, 1): m.gem(lerp(a, b, .5) + v(sx*r*.95, 0, 0), (.06, .12, .06), cols[i % 4], n, 'Tail', d)
    a = v(tp[-1]); m.bone('Sting', 'T5', a, a + v(0, -.6, 1.0))
    m.rock(a + v(0, -.05, .25), v(.34, .36, .46), shell, 'Sting', 'Tail', 16, .08); m.gem(a + v(0, -.05, .28), (.37, .14, .26), green, 'Sting', 'Tail')
    m.horn(a + v(0, -.1, .6), a + v(0, -.15, 1.45), a + v(0, -1.0, 1.55), .2, fang, 'Sting', 'Horn', 6, 7)
    m.gem(a + v(0, -1.14, 1.53), (.08, .17, .08), green, 'Sting', 'Tail')
    for sx, S in ((1, 'L'), (-1, 'R')):
        sh, el, wr = v(sx*.82, 1.35, 1.2), v(sx*2.05, 1.95, 1.75), v(sx*1.95, 1.5, 2.95)
        a1, a2, cl, pn = 'Arm1_' + S, 'Arm2_' + S, 'Claw_' + S, 'Pinch_' + S
        m.bone(a1, 'Body', sh, el); m.bone(a2, a1, el, wr); m.bone(cl, a2, wr, wr + v(-sx*.1, -.2, 1.4)); m.bone(pn, a2, wr + v(-sx*.3, -.15, .35), wr + v(-sx*.6, -.3, 1.4))
        limb(m, [a1, a2], [sh, el, wr], [.32, .26, .28], shell, joint=edge, armor=plate)
        m.hull([wr + v(x, y, z) for x, y, z in ((-.22, .3, 0), (.22, .3, 0), (sx*.55, .32, .55), (-sx*.2, .38, .6), (sx*.5, -.15, .6), (-sx*.25, -.2, .55), (0, -.25, .05))], plate, cl, 'Body')
        m.horn(wr + v(sx*.3, .05, .6), wr + v(sx*.65, .05, 1.65), wr + v(-sx*.18, -.05, 2.15), .3, shell, cl, 'Body', 6, 7)
        m.horn(wr + v(-sx*.28, -.14, .55), wr + v(-sx*.75, -.2, 1.35), wr + v(-sx*.2, -.12, 1.95), .2, plate, pn, 'Body', 6, 6)
        m.gem(wr + v(sx*.2, .36, .45), (.13, .08, .3), vio, cl, 'Body', Z)
        for k in range(3): m.cone(wr + v(sx*(.34 - k*.17), .05, 1.15 + k*.28), wr + v(-sx*(.02 + k*.04), -.02, 1.2 + k*.28), .07, fang, cl, 'Claws', 4)
        for i, (az, reach) in enumerate(((.55, 2.75), (.12, 2.85), (-.3, 2.9), (-.75, 3.0))):
            base = v(sx*.8, 1.2, .65 - i*.55); d = v(sx*math.cos(az), 0, math.sin(az))
            knee = base + d * reach * .5 + v(0, 1.0, 0); tip = v(base[0], 0, base[2]) + d * reach
            u, l = 'Leg%dU_%s' % (i, S), 'Leg%dL_%s' % (i, S)
            m.bone(u, 'Body', base, knee); m.bone(l, u, knee, tip)
            limb(m, [u], [base, knee], [.2, .13], shell, joint=edge)
            m.rock(knee, .15, edge, (l, u, .5), 'Legs', 9, .08)
            m.loft([knee, lerp(knee, tip, .55) + d * .2, tip], [.15, .1, .008], l, plate, 'Legs', sides=5)
    m.export()

# ------------------------------------------------------------------ ore colossus mammoth (transition metals)
def mammoth():
    m = Model('mammoth', 17); R = m.R
    hide = m.mat('IronHide', '#2a2d33', 'body', .55, .55); hide2 = m.mat('DarkSteel', '#1b1e24', 'body', .8, .38); steel = m.mat('Steel', '#8f9aa8', 'mane', .95, .28)
    gold = m.mat('Gold', '#e0ac3e', 'horn', .97, .24); copper = m.mat('Copper', '#c4683c', 'mane', .95, .3); silver = m.mat('Silver', '#dfe6ef', 'mane', .97, .16)
    cobalt = m.mat('Cobalt', '#2f63d8', 'mane', .92, .18); ivory = m.mat('Ivory', '#efe6cd', 'horn', .15, .3); eye = m.glow('Eye', '#ff8a1f', 3.2, 'eye'); forge = m.glow('Forge', '#ff6a1a', 1.8, 'accent')
    m.bone('Root', None, (0, 0, 0)); m.bone('Spine1', 'Root', (0, 6.0, -3.0), (0, 6.6, -.4)); m.bone('Spine2', 'Spine1', (0, 6.8, .2), (0, 6.8, 2.2)); m.bone('Head', 'Spine2', (0, 6.7, 2.9), (0, 6.0, 5.0))
    names = ['Spine1', 'Spine1', 'Spine2', 'Spine2']
    surf = m.loft([(0, 5.2, -4.4), (0, 6.0, -3.2), (0, 6.3, -.8), (0, 7.1, 1.3), (0, 6.6, 3.0)], [(.8, .9), (2.2, 2.1), (2.4, 2.35), (2.65, 2.7), (1.6, 1.7)], lambda u: seg_skin(names, u), hide, sides=12, power=2.7, per=4)
    for ri, ang in enumerate((1.25, .72, .18, -.34)):
        for i in range(9):
            u = .09 + i * .1 + (ri % 2) * .045
            if u > .92: break
            for a in (ang, math.pi - ang):
                p, n, t, sk = surf(u, a)
                mat = (steel, hide2, hide2, copper)[ri] if (i % 4) else steel
                m.plate(p, n, -t + (-Y * .55 if ri else v(0, 0, 0)), 1.35, 1.25, .2, mat, sk, 'Body', 'shield', .12)
                if ri == 1 and i % 2 == 0: m.plate(p + n * .34, n, -t, .42, .22, .07, gold, sk, 'Body')
    # ridge of jagged ore
    ores = [silver, copper, gold, cobalt, steel]
    for i in range(13):
        u = .1 + i * .064; p, n, t, sk = surf(u, 1.57); big = 1 - abs(i - 8) / 10
        for k in range(3):
            d = nz(n + v(R.uniform(-.7, .7), 0, R.uniform(-.7, .2)) - t * .25) if k else nz(n - t * .35)
            m.crystal(p + v((k - 1.5) * .35 if k else 0, -.2, R.uniform(-.2, .2)), d, (2.7 if not k else 1.4) * big * R.uniform(.85, 1.15), .3 if not k else .2, ores[(i + k * 2) % 5], sk, sides=5)
        m.plate(p + n * .12, n, -t, 1.15, 1.3, .2, hide2, sk, 'Body', 'hex')
    for i in range(16):
        a = R.choice((1, -1)); p, n, t, sk = surf(R.uniform(.2, .85), 1.57 - a * R.uniform(.35, 1.0))
        m.crystal(p, nz(n - t * R.uniform(0, .6)), R.uniform(.7, 1.3), .18, ores[i % 5], sk, sides=5)
    # armoured skull
    both = lambda pts: pts + [(-x, y, z) for x, y, z in pts]
    m.hull(both([(1.45, 7.7, 2.9), (1.1, 8.55, 3.5), (.55, 8.7, 4.0), (1.5, 6.7, 3.6), (1.0, 6.9, 4.8), (.6, 5.6, 4.9), (1.1, 5.2, 3.3), (.45, 7.9, 4.85)]), hide, 'Head', 'Head')
    m.plate((0, 7.9, 4.62), (0, .5, 1), (0, -1, .5), 2.3, 1.7, .3, steel, 'Head', 'Head', 'shield')
    m.plate((0, 8.3, 4.6), (0, .6, 1), (0, -1, .6), .8, .55, .18, gold, 'Head', 'Head')
    m.gem((0, 7.85, 4.98), (.2, .36, .14), forge, 'Head', 'Head', Z)
    for k in range(5): x = (k - 2) * .48; m.crystal((x, 8.5 - abs(x) * .3, 3.6), (x * .35, 1, .15), 1.6 - abs(k - 2) * .35, .2, ores[k], 'Head')
    for sx in (-1, 1):
        m.hull([(sx*1.28, 7.3, 4.35), (sx*1.04, 7.42, 4.72), (sx*1.18, 7.12, 4.68), (sx*1.32, 7.18, 4.45), (sx*1.0, 7.25, 4.45)], eye, 'Head', 'Head')
        m.plate((sx*1.22, 7.72, 4.4), (sx*.8, .6, .7), (sx*.3, -.35, 1), 1.0, .6, .24, hide2, 'Head', 'Head', 'shield')
        m.plate((sx*1.5, 6.55, 3.7), (sx, .1, .4), (0, -1, .25), 1.4, 1.0, .2, copper, 'Head', 'Head', 'shield')
        S = 'L' if sx > 0 else 'R'
        e0 = v(sx*1.45, 7.5, 2.95); m.bone('Ear_' + S, 'Head', e0, e0 + v(sx*1.6, -.6, -.4))
        for k, (dx, dy, ln, wd) in enumerate(((1, .55, 2.5, 1.0), (1, .05, 2.7, 1.1), (.9, -.45, 2.4, 1.0), (.65, -.95, 2.0, .85))):
            m.feather(e0 + v(0, -k*.22, -k*.06), (sx*dx, dy, -.55), (sx*.3, 0, 1), ln, wd, steel if k % 2 else hide2, 'Ear_' + S, 'Plate', .09)
        t0, t1, t2 = v(sx*.95, 5.65, 4.6), v(sx*1.9, 3.3, 6.2), v(sx*1.15, 4.3, 8.4)
        m.bone('Tusk_%s1' % S, 'Head', t0, t1); m.bone('Tusk_%s2' % S, 'Tusk_%s1' % S, t1, t2)
        m.loft([t0, v(sx*1.55, 4.1, 5.35), t1, v(sx*1.85, 3.2, 7.6), t2], [.42, .38, .31, .2, .02], lambda u, S=S: 'Tusk_%s1' % S if u < 2 else 'Tusk_%s2' % S, ivory, 'Horn', sides=8, per=4)
        m.ring(v(sx*1.55, 4.12, 5.34), (sx*.35, -.8, .55), .4, .12, gold, 'Tusk_%s1' % S, 'Horn', 12, 5)
        m.ring(t1, (0, -.25, 1), .32, .1, gold, 'Tusk_%s2' % S, 'Horn', 12, 5)
        for k in range(3): p = lerp(t1, t2, .1 + k * .2) + v(0, -.28, 0); m.crystal(p, (sx*.3, -1, .2), .55 - k * .1, .11, silver, 'Tusk_%s2' % S)
    tr = [(0, 6.6, 4.85), (0, 5.15, 5.7), (0, 3.6, 6.0), (0, 2.2, 5.85), (0, 1.35, 6.6)]
    par = 'Head'
    for i in range(4):
        n = 'Trunk%d' % (i + 1); a, b = v(tr[i]), v(tr[i+1]); m.bone(n, par, a, b)
        r0, r1 = .82 - i * .14, .82 - (i + 1) * .14
        for k in range(3):   # segmented armour rings
            p0, p1 = lerp(a, b, k / 3), lerp(a, b, (k + 1) / 3); r = lerp(r0, r1, k / 3)
            sk = n if k else (n, par, .5)
            m.loft([p0, lerp(p0, p1, .82), p1], [r * 1.04, r * .97, r * .78], [sk, n, n], steel if k == 1 else hide2, 'Body', sides=9)
        par = n
    m.ring(tr[-1], v(tr[-1]) - v(tr[-2]), .36, .11, gold, 'Trunk4', 'Body', 12, 5)
    for sx in (-1, 1):
        for end, z in (('F', 1.7), ('B', -2.6)):
            S = end + ('L' if sx > 0 else 'R'); par = 'Spine2' if end == 'F' else 'Spine1'
            hip, knee, ank, toe = v(sx*1.9, 5.3, z), v(sx*2.15, 2.95, z + (.15 if end == 'F' else -.25)), v(sx*2.18, .95, z), v(sx*2.18, .1, z + .25)
            u, l, f = S + '_Up', S + '_Low', S + '_Foot'
            m.bone(u, par, hip, knee); m.bone(l, u, knee, ank); m.bone(f, l, ank, toe)
            m.loft([hip + v(-sx*.3, .5, 0), lerp(hip, knee, .5), knee], [1.15, 1.02, .76], u, hide, 'Legs', sides=9, power=2.6)
            m.loft([knee, lerp(knee, ank, .55), ank], [.74, .86, .8], [(l, u, .5), l, l], hide2, 'Legs', sides=9, power=2.6)
            m.loft([ank, v(sx*2.18, .45, z + .08), v(sx*2.18, .02, z + .1)], [.82, 1.05, 1.0], f, hide, 'Legs', sides=9, power=2.8)
            m.plate(lerp(hip, knee, .45) + v(sx*1.02, 0, 0), (sx, .15, .1), (0, -1, 0), 1.8, 1.5, .24, steel, u, 'Legs', 'shield')
            m.plate(knee + v(sx*.2, 0, .74), (sx*.25, 0, 1), (0, -1, 0), 1.0, 1.0, .28, gold, l, 'Legs', 'shield')
            m.plate(lerp(knee, ank, .65) + v(sx*.2, 0, .82), (sx*.25, 0, 1), (0, -1, 0), 1.3, 1.1, .2, steel, l, 'Legs', 'shield')
            m.crystal(knee + v(sx*.62, .1, 0), (sx, .65, -.2), 1.1, .2, cobalt if end == 'F' else copper, l)
            m.ring(v(sx*2.18, .92, z), Y, .9, .1, gold, f, 'Legs', 14, 5)
            for k in range(3): a = (k - 1) * .6; m.cone((sx*2.18 + math.sin(a)*.9, .5, z + math.cos(a)*.9), (sx*2.18 + math.sin(a)*1.18, .02, z + math.cos(a)*1.22), .24, silver, f, 'Claws', 5)
    m.bone('Tail1', 'Spine1', (0, 5.9, -4.2), (0, 4.6, -5.4)); m.bone('Tail2', 'Tail1', (0, 4.6, -5.4), (0, 3.0, -5.9))
    m.loft([(0, 5.9, -4.2), (0, 4.6, -5.4), (0, 3.0, -5.9)], [.45, .24, .14], ['Tail1', ('Tail2', 'Tail1', .5), 'Tail2'], hide2, 'Body', sides=7, per=3)
    for k in range(6): a = TAU * k / 6; m.crystal((0, 3.0, -5.9), (math.cos(a) * .55, -1, math.sin(a) * .55), 1.2, .16, ores[k % 5], 'Tail2')
    m.export()

# ------------------------------------------------------------------ moss-and-metal chameleon (metalloids)
def chameleon():
    m = Model('chameleon', 19); R = m.R
    skin = m.mat('Skin', '#1e5a48', 'body', .45, .42); dark = m.mat('SkinDark', '#0f3229', 'body', .5, .4); belly = m.mat('Belly', '#8fae6a', 'belly', .2, .55)
    steel = m.mat('Steel', '#9aa8b4', 'horn', .95, .25); copper = m.mat('Copper', '#c46e3e', 'mane', .95, .28); gold = m.mat('Gold', '#dcae45', 'horn', .97, .24)
    moss = m.mat('Moss', '#4c8a2e', 'mane', 0, .9); leaf = m.mat('Leaf', '#7fd04a', 'mane', .1, .6); tongue = m.mat('Tongue', '#c23a5a', 'accent', .1, .35)
    teal = m.glow('Circuit', '#2affd0', 1.8); eyeg = m.glow('Eye', '#c8ff2a', 2.8, 'eye'); pupil = m.mat('Pupil', '#050805', 'accent', 0, .2)
    m.bone('Root', None, (0, 0, 0)); m.bone('Hip', 'Root', (0, 1.55, -1.0), (0, 1.8, .2)); m.bone('Spine', 'Hip', (0, 1.8, .2), (0, 1.9, 1.4)); m.bone('Head', 'Spine', (0, 2.0, 1.55), (0, 1.9, 3.0)); m.bone('Jaw', 'Head', (0, 1.7, 1.75), (0, 1.45, 3.0))
    path = [(0, 1.5, -1.45), (0, 1.65, -.8), (0, 1.85, .2), (0, 1.9, 1.0), (0, 1.9, 1.7)]
    surf = m.loft(path, [(.28, .45), (.62, 1.0), (.72, 1.2), (.6, .92), (.46, .55)], lambda u: seg_skin(['Hip', 'Hip', 'Spine', 'Spine'], u), skin, sides=12, power=2.2, belly=belly, per=4)
    for ri, ang in enumerate((1.1, .6, .1, -.4)):
        for i in range(10):
            u = .08 + i * .093 + (ri % 2) * .04
            if u > .95: break
            for a in (ang, math.pi - ang):
                p, n, t, sk = surf(u, a); s_ = .26 + .22 * math.sin(math.pi * u)
                pick = copper if (i * 3 + ri * 5) % 7 == 0 else steel if (i + ri * 3) % 5 == 0 else dark
                m.plate(p, n, -t - Y * .4, s_ * 1.25, s_, .07, pick, sk, 'Body', 'blade', .05)
                if (i * 5 + ri) % 11 == 3: m.rock(p + n * .08, v(.2, .12, .24), moss, sk, 'Flora', 11)
        if ri == 1:
            for i in range(8):
                for a in (.85, math.pi - .85): p, n, t, sk = surf(.14 + i * .1, a); m.plate(p + n * .09, n, -t, .14, .07, .03, teal, sk, 'Body')
    for i in range(13):   # alternating steel and leaf crest
        u = .04 + i * .074; p, n, t, sk = surf(u, 1.57); h = .35 + .55 * math.sin(math.pi * u)
        if i % 2: m.horn(p, p + n * h * .6, p + n * h * .9 - t * h * .65, .11, steel, sk, 'Spine', 4, 4)
        else: m.feather(p - n * .05, nz(n - t * .7), X, h * 1.15, h * .5, leaf, sk, 'Flora', .03)
    # tall casque head
    both = lambda pts: pts + [(-x, y, z) for x, y, z in pts]
    m.hull(both([(.5, 2.35, 1.55), (.56, 1.9, 1.75), (.42, 2.45, 2.2), (.4, 1.85, 2.6), (.16, 2.05, 3.15), (.1, 1.75, 3.2), (.34, 1.62, 2.2), (.1, 2.62, 2.45)]), skin, 'Head', 'Head')
    m.hull([(0, 3.5, .95), (.1, 2.9, 1.3), (-.1, 2.9, 1.3), (.16, 2.4, 1.6), (-.16, 2.4, 1.6), (0, 2.8, 2.3), (.09, 2.55, 2.35), (-.09, 2.55, 2.35)], dark, 'Head', 'Head')
    m.horn((0, 2.9, 2.0), (0, 3.55, 1.5), (0, 3.85, .75), .14, gold, 'Head', 'Horn', 5, 7)
    m.hull(both([(.42, 1.66, 1.8), (.36, 1.66, 2.7), (.1, 1.66, 3.15), (.28, 1.3, 1.95), (.14, 1.42, 2.95)]), belly, 'Jaw', 'Head')
    m.horn((0, 2.15, 3.05), (0, 2.45, 3.45), (0, 2.95, 3.5), .14, steel, 'Head', 'Horn', 6, 5)
    for sx in (-1, 1):
        S = 'L' if sx > 0 else 'R'
        m.plate((sx*.5, 2.45, 1.95), (sx, .35, .15), (0, .35, -1), .95, .55, .1, copper, 'Head', 'Head', 'shield')
        m.plate((sx*.36, 2.0, 2.8), (sx, .3, .35), (0, 0, -1), .65, .35, .07, steel, 'Head', 'Head', 'point')
        m.horn((sx*.3, 2.55, 2.45), (sx*.6, 2.95, 2.6), (sx*.62, 3.2, 3.15), .09, gold, 'Head', 'Horn', 5, 5)
        for i in range(5): z = 2.2 + i * .19; m.cone((sx*(.36 - i*.055), 1.72, z), (sx*(.37 - i*.055), 1.55, z + .02), .035, gold, 'Head', 'Head', 4)
        e = v(sx*.52, 2.22, 2.35); m.bone('Eye_' + S, 'Head', e, e + v(sx*.4, 0, 0))
        m.loft([e, e + v(sx*.22, 0, .02), e + v(sx*.34, 0, .04)], [.36, .27, .16], 'Eye_' + S, dark, 'Head', sides=10, up=Y)
        m.ring(e + v(sx*.34, 0, .04), (sx, 0, .1), .15, .045, gold, 'Eye_' + S, 'Head', 10, 5)
        m.gem(e + v(sx*.36, 0, .04), (.11, .11, .09), eyeg, 'Eye_' + S, 'Head', v(sx, 0, 0))
        m.gem(e + v(sx*.46, 0, .05), (.025, .08, .02), pupil, 'Eye_' + S, 'Head', v(sx, 0, 0))
    t1, t2, t3 = v(0, 1.62, 2.6), v(0, 1.52, 3.6), v(0, 1.62, 4.3)
    m.bone('Tongue1', 'Jaw', t1, t2); m.bone('Tongue2', 'Tongue1', t2, t3)
    m.loft([t1, t2], [(.11, .06), (.08, .045)], 'Tongue1', tongue, 'Head', sides=6); m.loft([t2, t3], [(.08, .045), (.07, .045)], 'Tongue2', tongue, 'Head', sides=6)
    m.gem(t3, (.19, .15, .22), tongue, 'Tongue2', 'Head', Z)
    # curled tail
    ctrl = [(0, 1.5, -1.4), (0, 1.28, -2.3), (0, 1.25, -3.1), (0, 1.55, -3.85), (0, 2.25, -4.05), (0, 2.75, -3.55), (0, 2.65, -2.95), (0, 2.2, -2.75), (0, 1.9, -3.1), (0, 2.05, -3.45), (0, 2.3, -3.35)]
    bn = ['Tail1', 'Tail2', 'Tail3', 'Tail4', 'Tail5']; par = 'Hip'
    for i, n in enumerate(bn):
        m.bone(n, par, ctrl[i*2], ctrl[i*2+2]); par = n
    tsurf = m.loft(ctrl, [.4, .36, .31, .27, .23, .2, .17, .14, .11, .08, .03], lambda u: seg_skin(bn, u / 2), skin, 'Tail', sides=8, belly=belly, per=4)
    for i in range(22):
        u = .03 + i * .043; p, n, t, sk = tsurf(u, 1.57); s_ = .32 * (1 - u * .75)
        m.plate(p, n, -t, s_ * 1.3, s_ * 1.1, .05, steel if i % 4 == 0 else copper if i % 4 == 2 else dark, sk, 'Tail', 'blade', .05)
        if i % 3 == 0: m.horn(p, p + n * s_ * .9, p + n * s_ * 1.3 - t * s_, .05, steel, sk, 'Spine', 4, 3)
    for sx, S in ((1, 'L'), (-1, 'R')):
        for pre, par, hip, knee, ank, toe in (('F', 'Spine', v(sx*.55, 1.65, 1.0), v(sx*1.3, 1.25, 1.15), v(sx*1.2, .35, 1.55), v(sx*1.22, .16, 1.8)),
                                              ('H', 'Hip', v(sx*.55, 1.45, -.85), v(sx*1.3, 1.15, -.95), v(sx*1.2, .35, -.55), v(sx*1.22, .16, -.3))):
            a, f, t = pre + 'A_' + S, pre + 'F_' + S, pre + 'T_' + S
            m.bone(a, par, hip, knee); m.bone(f, a, knee, ank); m.bone(t, f, ank, toe)
            limb(m, [a, f, t], [hip, knee, ank, toe], [.33, .22, .17, .15], skin, sides=8, joint=copper, armor=steel)
            for side in (-1, 1):
                for k in (0, 1):
                    d = nz(v(side * (.55 + .25 * k), 0, .75 - .9 * k if side > 0 else .75 - .9 * k)); base = toe + d * .28
                    m.loft([toe, base], [.11, .09], t, skin, 'Claws', sides=6)
                    m.horn(base, base + d * .25 + Y * .04, base + d * .38 - Y * .16, .07, gold, t, 'Claws', 4, 3)
    m.export()
