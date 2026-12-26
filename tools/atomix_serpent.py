"""Serpent Atomix: the three-headed uranium cobra and Seaborgium."""
from atomix_kit import *

def body_tube(m, joints, names, radius, mats, scale_size, sides=12, rows=(0, .42, .84, 1.26, -.42), belly_every=2, scale_step=.5, start=.0):
    """loft along the joints, then hand-laid diamond scales and broad belly plates"""
    n = len(joints) - 1
    surf = m.loft(joints, [radius(i) for i in range(n + 1)], lambda u: seg_skin(names, u), mats['under'], sides=sides, belly=mats['belly'], bellycut=-.72, per=2)
    length = sum(np.linalg.norm(v(joints[i+1]) - v(joints[i])) for i in range(n))
    count = int(length / scale_step); acc = [0]
    for i in range(n): acc.append(acc[-1] + np.linalg.norm(v(joints[i+1]) - v(joints[i])))
    def at_len(d):   # arc length -> loft parameter and radius
        i = min(n - 1, max(0, int(np.searchsorted(acc, d, 'right')) - 1)); f = (d - acc[i]) / max(1e-6, acc[i+1] - acc[i]); return (i + f) / n, lerp(radius(i), radius(i+1), f)
    for k in range(count):
        d = (k + .5) / count * length
        for ri, a in enumerate(rows):
            u, r = at_len(min(length, d + (ri % 2) * scale_step * .5))
            if u < start: continue
            angs = [math.pi/2] if a == 0 else [math.pi/2 - abs(a)*1.05, math.pi/2 + abs(a)*1.05] if a > 0 else [a, math.pi - a]
            if a < 0 and ri % 2 == 0: pass
            for ang in angs:
                p, nrm, t, sk = surf(u, ang); s_ = scale_size * min(1.0, .25 + r * 1.05)
                mat = mats['scale'][(k + ri) % len(mats['scale'])]
                m.plate(p, nrm, -t, s_ * 1.2, s_ * 1.08, s_ * .13, mat, sk, 'Body', 'diamond', s_ * .1)
        if k % belly_every == 0:
            u, r = at_len(d)
            if u >= start:
                p, nrm, t, sk = surf(u, -math.pi/2); m.plate(p - nrm * r * .08, nrm, t, scale_step * belly_every * .92, r * 1.05, r * .1, mats['plate'], sk, 'Body', 'square')
    return surf

# ------------------------------------------------------------------ three-headed uranium cobra (actinides)
def cobra():
    m = Model('cobra', 47); R = m.R
    under = m.mat('Obsidian', '#0b0c0f', 'body', .5, .4, '#2a8a10', .5); s1 = m.mat('BlackScale', '#23272f', 'body', .9, .22); s2 = m.mat('GraphiteScale', '#48505e', 'body', .92, .24)
    belly = m.mat('BellyDark', '#1b2a14', 'belly', .5, .4); plate = m.mat('UraniumPlate', '#4f8a1c', 'belly', .7, .3, '#3f8a10', .55)
    hood = m.mat('HoodSkin', '#12141a', 'mane', .6, .34); trim = m.mat('AcidTrim', '#8fae2a', 'mane', .9, .25); fang = m.mat('Fang', '#e8ecd8', 'horn', .3, .2); horn = m.mat('Gunmetal', '#3b414d', 'horn', .95, .22)
    glow = m.glow('Uranium', '#59ff1f', 2.6); glow2 = m.glow('UraniumPale', '#c8ff3a', 2.2, 'accent'); eye = m.glow('Eye', '#b4ff1a', 3.4, 'eye'); mouth = m.mat('Mouth', '#1f4a10', 'accent', .1, .4, '#2f8a10', .5)
    m.bone('Root', None, (0, 0, 0))
    joints = []
    for i in range(12):   # two stacked coils
        s = i / 11; a = math.pi - (1 - s) * 2.0 * TAU; r = 3.7 - 1.7 * s
        joints.append(v(math.sin(a) * r, .35 + 1.55 * s ** 1.6, math.cos(a) * r))
    joints += [v(-1.4, 2.5, -1.3), v(-.45, 3.5, -.55), v(0, 4.8, .15), v(0, 6.1, .45), v(0, 7.2, .1), v(0, 8.25, -.1)]   # joints 12..17
    names = ['Spine_%d' % i for i in range(17)]
    par = 'Root'
    for i, nm in enumerate(names): m.bone(nm, par, joints[i], joints[i+1]); par = nm
    radius = lambda i: [.07, .24, .42, .56, .66, .72, .76, .8, .82, .84, .86, .86, .86, .86, .84, .8, .76, .72][min(i, 17)]
    surf = body_tube(m, joints, names, radius, dict(under=under, belly=belly, scale=[s1, s1, s2], plate=plate), .62, sides=11, rows=(0, .45, .9, 1.35), scale_step=.56)
    for k in range(20):   # uranium crystals growing from the spine
        u = .1 + k * .046; p, n, t, sk = surf(u, math.pi/2)
        if k % 2 == 0:
            ln = .55 + .55 * math.sin(math.pi * u)
            m.crystal(p, nz(n - t * .7), ln, ln * .15, glow if k % 4 == 0 else glow2, sk)
            for sd in (-1, 1): q, qn, qt, qk = surf(u + .012, math.pi/2 - sd * .5); m.crystal(q, nz(qn - qt * .8), ln * .55, ln * .09, glow, qk)
    top = v(joints[-1])
    m.ring(top + v(0, -.15, 0), Y, .86, .14, trim, 'Spine_16', 'Ring', 18, 6)
    for k in range(6): a = TAU * k / 6 + .5; m.gem(top + v(math.cos(a)*.98, -.15, math.sin(a)*.98), (.11, .2, .11), glow, 'Spine_16', 'Ring')
    heads = {'M': [top, v(0, 9.3, -.5), v(0, 10.4, -.3), v(0, 11.3, .25), v(0, 11.75, 1.05)],
             'L': [top, v(1.05, 9.15, -.4), v(2.15, 9.9, -.25), v(2.85, 10.65, .2), v(3.15, 10.95, 1.0)],
             'R': [top, v(-1.05, 9.15, -.4), v(-2.15, 9.9, -.25), v(-2.85, 10.65, .2), v(-3.15, 10.95, 1.0)]}
    for H, P in heads.items():
        nn = ['Neck_%s_%d' % (H, i) for i in range(1, 5)]; par = 'Spine_16'
        for i, nm in enumerate(nn): m.bone(nm, par, P[i], P[i+1]); par = nm
        sur = body_tube(m, P, nn, lambda i: [.62, .5, .44, .42, .44][i], dict(under=under, belly=belly, scale=[s1, s2], plate=plate), .42, sides=10, rows=(0, .5, 1.0), scale_step=.4, belly_every=1)
        # flared hood: ribbed blades on both sides of the neck, widest just under the head
        widths = [.75, 1.45, 1.6, 1.0, .62]
        for i in range(4):
            a, b = P[i], P[i+1]; d = nz(b - a); side = nz(np.cross(Y, v(0, 0, 1))); side = nz(side - d * np.dot(side, d)); fr = nz(np.cross(side, d))
            if fr[2] < 0: fr = -fr
            for sx in (-1, 1):
                if H != 'M' and sx == (1 if H == 'R' else -1): w0, w1 = widths[i] * .6, widths[i+1] * .6   # inner side kept narrow so hoods don't cross
                else: w0, w1 = widths[i], widths[i+1]
                pa, pb = a + side * sx * w0 - fr * .12, b + side * sx * w1 - fr * .12
                sk = nn[i]
                m.hull([a + side*sx*.2 + fr*.05, b + side*sx*.2 + fr*.05, pa, pb, a + side*sx*.2 - fr*.3, b + side*sx*.2 - fr*.3, lerp(pa, pb, .5) + side*sx*.14 - d*.12], hood, sk, 'Hood')
                m.loft([pa, lerp(pa, pb, .5) + side*sx*.12 - d*.1, pb], [.055, .065, .055], sk, trim, 'Hood', sides=5)
                m.loft([lerp(a, b, .25) + side*sx*.35 + fr*.02, lerp(pa, pb, .5) + fr*.1], [.045, .02], sk, glow, 'Hood', sides=4)
                m.cone(lerp(pa, pb, .5) + side*sx*.1, lerp(pa, pb, .5) + side*sx*.55 - d*.45, .09, horn, sk, 'Hood', 4)
                if i in (1, 2): m.gem(lerp(a, b, .6) + side*sx*(w1*.62) + fr*.12, (.12, .2, .06), glow2, sk, 'Hood', fr)
        base = P[4]; fwd = nz(v(.28 if H == 'L' else -.28 if H == 'R' else 0, -.1, 1))
        T = m.beast_head(nn[-1], base - fwd * .35, fwd, 1.3, dict(skin=s1, plate=s2, horn=horn, eye=eye, mouth=mouth, tooth=fang), head='Head_' + H, jaw='Jaw_' + H, horns='swept', tongue=True, snout=.95, width=1.05)
        for sx in (-1, 1): m.loft([T(sx*.3, .36, .72), T(sx*.56, .28, .3), T(sx*.6, .3, -.3)], [.05, .06, .02], 'Head_' + H, glow, 'Head', sides=4, per=3)
        m.crystal(T(0, .42, .2), T(0, 1.2, -.35) - T(0, .42, .2), .85 if H == 'M' else .6, .12, glow, 'Head_' + H)
    a = v(joints[0]); b = v(joints[1]); d = nz(a - b)
    m.crystal(a, d + v(0, .25, 0), 1.3, .24, glow, 'Spine_0')
    for k in range(3): m.crystal(a - d*.15, nz(d + v(R.uniform(-.8, .8), R.uniform(0, .9), R.uniform(-.8, .8))), .65, .1, glow2, 'Spine_0')
    m.export()

# ------------------------------------------------------------------ Seaborgium: the crowned sea sovereign
def seaborg():
    m = Model('seaborg', 53); R = m.R
    under = m.mat('Deep', '#06282e', 'body', .6, .35); s1 = m.mat('TealScale', '#0f6d74', 'body', .85, .22); s2 = m.mat('SeaScale', '#128b86', 'body', .85, .2); s3 = m.mat('AbyssScale', '#0a4a5c', 'body', .9, .22)
    belly = m.mat('Pale', '#a9d8cc', 'belly', .4, .35); plate = m.mat('PearlPlate', '#d6efe4', 'belly', .55, .24)
    gold = m.mat('Gold', '#eeb53a', 'accent', .98, .18); horn = m.mat('GoldHorn', '#f6d27a', 'horn', .95, .22); tooth = m.mat('Fang', '#f7f4e8', 'horn', .25, .2)
    fin = m.mat('FinSkin', '#0fa39a', 'fin', .4, .3, '#0a6f6a', .35); finedge = m.mat('FinRim', '#7ff4de', 'mane', .5, .25, '#3fd6c0', .6)
    gem = m.glow('Sg', '#2dffe0', 2.6); eye = m.glow('Eye', '#ffcf2a', 3.4, 'eye'); mouth = m.mat('Mouth', '#6a1f3a', 'mane', .1, .4)
    joints = []
    for i in range(33):   # coil: from the tail tip on the outside, winding in and rising a little
        s = i / 32; a = math.pi - (1 - s) * 1.85 * TAU; r = 4.7 - 2.45 * s ** .85
        joints.append(v(math.sin(a) * r, .12 + .7 * min(1, s * 2.6) + .95 * s ** 2.2, math.cos(a) * r))
    # the cobra stance: an S that swings as far forward as it swings back
    joints += [v(-1.55, 2.35, -1.55), v(-.55, 3.25, -.5), v(0, 4.3, .75), v(0, 5.45, 1.05), v(0, 6.55, .25), v(0, 7.5, -.75), v(0, 8.5, -.95), v(0, 9.45, -.6)]   # 33..40
    names = ['Tail_%02d' % i for i in range(33)] + ['Spine_%d' % i for i in range(33, 37)] + ['Neck_%d' % i for i in range(37, 40)]
    par = None
    for i, nm in enumerate(names): m.bone(nm, par, joints[i], joints[i+1]); par = nm
    def radius(i): return lerp(.06, .9, min(1, i / 22) ** .75) if i <= 33 else [.9, .92, .9, .82, .72, .62, .58][min(i - 34, 6)]
    surf = body_tube(m, joints, names, radius, dict(under=under, belly=belly, scale=[s1, s2, s1, s3], plate=plate), .66, sides=12, rows=(0, .4, .8, 1.2, 1.6), scale_step=.55)
    acc = [0]
    for i in range(len(joints) - 1): acc.append(acc[-1] + np.linalg.norm(joints[i+1] - joints[i]))
    # thick gold bands set with sea gems
    for j in (11, 19, 27, 34, 37):
        r = radius(j); d = nz(joints[j+1] - joints[j-1]); sk = (names[j], names[j-1], .5)
        m.loft([joints[j] - d * .34, joints[j] - d * .22, joints[j] + d * .22, joints[j] + d * .34], [r * 1.04, r * 1.2, r * 1.2, r * 1.04], sk, gold, 'Ring', sides=14)
        for off in (-.22, .22): m.ring(joints[j] + d * off, d, r * 1.2, .055, horn, sk, 'Ring', 20, 5)
        sd, uu, f = basis(d)
        for k in range(8):
            a = TAU * k / 8; out = sd * math.cos(a) + uu * math.sin(a); m.gem(joints[j] + out * r * 1.22, (.12, .12, .1), gem, sk, 'Ring', out)
    for k in range(60):   # golden dorsal thorns
        u = .06 + k * .0152; p, n, t, sk = surf(u, math.pi/2); h = .18 + .42 * math.sin(math.pi * min(1, u * 1.04))
        if any(abs(u - j / 40) < .016 for j in (11, 19, 27, 34, 37)): continue
        m.horn(p + n * .04, p + n * h * .8 - t * h * .2, p + n * h - t * h * 1.0, h * .24, horn if k % 3 else gem, sk, 'Spine', 4, 3)
    # head
    hb = joints[-1]
    T = m.beast_head('Neck_39', hb + v(0, .1, -.25), (0, -.1, 1), 1.75, dict(skin=s1, plate=s3, horn=horn, eye=eye, mouth=mouth, tooth=tooth), horns='swept', tongue=True, snout=1.12, width=1.02)
    for sx in (-1, 1):
        for i in range(4): m.plate(T(sx*(.5 - i*.02), .2 - i*.13, .1 - i*.05), v(sx, .2, -.1), (0, -.1, -1), .62, .36, .07, s2 if i % 2 else s1, 'Head', 'Head', 'blade')
        m.loft([T(sx*.3, .06, 1.25), T(sx*.62, .02, .72), T(sx*.95, -.3, .05), T(sx*1.15, -.35, -.75)], [.065, .05, .032, .006], 'Head', gold, 'Head', sides=5, per=4)
        for i in range(3): m.horn(T(sx*.2, -.42, .7 - i*.2), T(sx*.3, -.68, .5 - i*.2), T(sx*.3, -.74, .24 - i*.2), .065 + i*.012, horn, 'Jaw', 'Horn', 4, 4)
    # crown
    c = T(0, .46, .06); m.ring(c, Y, .56, .12, gold, 'Head', 'Crown', 18, 6)
    for k in range(9):
        a = TAU * k / 9 + math.pi / 2; out = v(math.cos(a), 0, math.sin(a)); front = max(0, out[2])
        h = .55 + .75 * front ** 3 + (.2 if k % 2 == 0 else 0); base = c + out * .56
        m.hull([base + v(-out[2], 0, out[0]) * .17, base - v(-out[2], 0, out[0]) * .17, base + out * .09, base - out * .07, base + out * .24 + v(0, h, 0)], horn, 'Head', 'Crown')
        m.gem(base + out * .15, (.07, .09, .06), gem, 'Head', 'Crown', out)
    m.crystal(c + v(0, .15, .56), v(0, 1, .2), .75, .17, gem, 'Head')
    # ear-like fin wings: a great fan at the neck and a small one behind the jaw
    def fan(bone, root, sx, spines, webname):
        root = v(root); tips = [root + v(sx*x, y, z) for x, y, z in spines]
        m.bone(webname, bone, root, tips[len(tips)//2])
        for i, tip in enumerate(tips):
            mid = lerp(root, tip, .5) + v(0, .24, -.1)
            m.loft([root, mid, tip], [.14, .085, .012], webname, horn, 'Horn', sides=5, per=4)
            m.gem(lerp(mid, tip, .55), (.06, .12, .06), gem, webname, 'Horn', tip - mid)
        for a, b in zip(tips, tips[1:]):
            ma, mb = lerp(root, a, .55) + v(0, .16, -.07), lerp(root, b, .55) + v(0, .16, -.07)
            scallop = lerp(lerp(a, b, .5), root, .2)
            rows = [[root, ma, lerp(ma, a, .6), a], [root, lerp(ma, mb, .5), lerp(root, scallop, .76), scallop], [root, mb, lerp(mb, b, .6), b]]
            m.sheet(rows, fin, [webname] * 3, 'Membrane')
            m.loft([a, scallop, b], [.028, .045, .028], webname, finedge, 'Membrane', sides=4)
    for sx, S in ((1, 'L'), (-1, 'R')):
        fan('Neck_39', joints[39] + v(sx*.45, -.1, -.1), sx, [(1.3, 2.3, -.8), (2.6, 1.6, -1.0), (3.3, .5, -1.05), (3.0, -.8, -.95), (2.0, -1.75, -.7)], 'Fin_%s_Big' % S)
        fan('Head', T(sx*.46, .06, .02), sx, [(.5, 1.05, -1.0), (1.15, .55, -1.2), (1.35, -.15, -1.15), (.95, -.75, -.9)], 'Fin_%s_Small' % S)
    a = joints[0]; d = nz(a - joints[2])
    for i, (ang, ln) in enumerate(((0, 2.0), (.55, 1.5), (-.55, 1.5), (1.05, 1.0), (-1.05, 1.0))):
        side = nz(np.cross(Y, d)); tip = a + (d * math.cos(ang) + side * math.sin(ang)) * ln + v(0, .1, 0)
        m.loft([a, lerp(a, tip, .5) + v(0, .12, 0), tip], [(.09, .05), (.22, .045), (.006, .006)], 'Tail_00', fin if i % 2 else finedge, 'Fin', sides=6, per=4)
    m.export()
