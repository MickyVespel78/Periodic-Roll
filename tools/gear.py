#!/usr/bin/env python3
"""The martial artist, the Sword Cloak and the five style weapons.  Run: python3 tools/gear.py
Writes models/fighter.bin and models/wp_<style>.bin. Meshes with 'Cloak' in the name are the Sword Cloak."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from atomix_kit import *

def limb(m, pts, radii, names, mat, mesh='Body', sides=8, power=2.6):
    return m.loft(pts, radii, lambda u: seg_skin(names, u), mat, mesh, sides=sides, power=power, per=1)

# ------------------------------------------------------------------ the martial artist
def fighter():
    m = Model('fighter', 7)
    m.mat('skin', '#d79a6c', r=.55); m.mat('skin2', '#b8784e', r=.6); m.mat('hair', '#14121a', r=.45, m=.1); m.mat('hair2', '#2c2838', r=.4)
    m.mat('gi', '#232634', r=.8); m.mat('gi2', '#333849', r=.75); m.mat('trim', '#c9ced8', m=.5, r=.35); m.mat('belt', '#8c1f24', r=.6)
    m.mat('wrap', '#ded6c4', r=.85); m.mat('wrap2', '#b9ae98', r=.85); m.mat('leather', '#3a2618', r=.55); m.mat('eye', '#f4f6fa', r=.3); m.mat('iris', '#171a22', r=.2)
    m.mat('steel', '#565e72', m=.85, r=.3)
    m.bone('Root', None, (0, 0, 0), (0, .5, 0))
    m.bone('Hips', 'Root', (0, 3.0, 0), (0, 3.4, 0)); m.bone('Spine', 'Hips', (0, 3.4, 0), (0, 4.0, 0)); m.bone('Chest', 'Spine', (0, 4.0, 0), (0, 4.8, 0))
    m.bone('Neck', 'Chest', (0, 4.88, 0), (0, 5.2, 0)); m.bone('Head', 'Neck', (0, 5.2, .02), (0, 6.0, .02))
    # torso: hips, waist and a broad chest, as three blocks that overlap
    m.hull([(sx*x, y, z) for sx in (1, -1) for x, y, z in [(.56, 3.3, .3), (.6, 2.95, .26), (.5, 2.78, .2), (.56, 3.3, -.3), (.62, 2.98, -.32), (.34, 2.7, -.22), (.18, 2.66, .18)]], 'gi', 'Hips')
    m.hull([(sx*x, y, z) for sx in (1, -1) for x, y, z in [(.54, 3.22, .31), (.5, 3.75, .33), (.62, 4.12, .34), (.54, 3.22, -.28), (.5, 3.75, -.3), (.64, 4.12, -.32)]], 'gi', 'Spine')
    m.hull([(sx*x, y, z) for sx in (1, -1) for x, y, z in [(.6, 3.95, .35), (.93, 4.55, .36), (.82, 4.86, .18), (.3, 5.02, .14), (.5, 4.5, .52), (.12, 4.02, .42), (.62, 3.95, -.34), (.93, 4.55, -.34), (.72, 4.95, -.22), (.3, 5.04, -.2)]], 'gi', 'Chest')
    for sx in (1, -1):   # crossed lapels with bright edging
        m.hull([(sx*.5, 4.92, .34), (sx*.3, 4.94, .34), (-sx*.12, 4.02, .47), (-sx*.3, 4.06, .46), (sx*.4, 4.7, .5), (sx*.2, 4.7, .54)], 'gi2', 'Chest')
        m.hull([(sx*.3, 4.95, .37), (sx*.24, 4.95, .37), (-sx*.11, 4.05, .5), (-sx*.17, 4.03, .5), (sx*.1, 4.55, .575), (sx*.05, 4.53, .575)], 'trim', 'Chest')
    m.hull([(sx*.16, y, z) for sx in (1, -1) for y, z in [(4.98, .18), (4.62, .5), (4.98, .3)]], 'skin', 'Chest')
    # belt, knot and the two hanging ends
    m.loft([(0, 3.2, 0), (0, 3.48, 0)], [(.62, .39), (.6, .38)], 'Hips', 'belt', sides=10, power=3.2)
    m.box((.06, 3.33, .42), (.15, .14, .09), 'belt', 'Hips')
    for sx, nm in ((1, 'Sash_L'), (-1, 'Sash_R')):
        m.bone(nm, 'Hips', (sx*.1, 3.28, .43), (sx*.26, 2.4, .48))
        m.hull([(sx*.04, 3.3, .42), (sx*.2, 3.3, .42), (sx*.18, 2.3, .5), (sx*.4, 2.34, .5), (sx*.1, 3.3, .48), (sx*.3, 2.32, .55)], 'belt', nm)
        m.box((sx*.29, 2.32, .52), (.13, .06, .05), 'trim', nm)
    # gi skirt: split front, sides and back
    for sx in (1, -1):
        m.hull([(sx*.08, 3.22, .38), (sx*.6, 3.22, .3), (sx*.72, 2.3, .34), (sx*.14, 2.18, .46), (sx*.1, 3.1, .42), (sx*.6, 3.1, .34)], 'gi', 'Hips')
        m.hull([(sx*.14, 2.22, .475), (sx*.72, 2.33, .36), (sx*.72, 2.27, .34), (sx*.14, 2.15, .455)], 'trim', 'Hips')
    m.hull([(sx*x, y, z) for sx in (1, -1) for x, y, z in [(.56, 3.22, -.34), (.66, 2.4, -.46), (.56, 3.22, -.28), (.66, 2.4, -.4)]], 'gi', 'Hips')
    # neck, head, face and hair
    limb(m, [(0, 4.92, -.02), (0, 5.36, .02)], [.24, .22], ['Neck'], 'skin', sides=8)
    m.hull([(sx*x, y, z) for sx in (1, -1) for x, y, z in [(.1, 5.22, .42), (.3, 5.36, .36), (.42, 5.62, .3), (.42, 5.96, .22), (.3, 6.12, .26), (.44, 5.6, -.14), (.42, 5.98, -.2), (.24, 5.32, -.2), (.22, 6.16, -.12), (.16, 5.56, .46), (.07, 6.02, .42)]], 'skin', 'Head')
    m.hull([(0, 5.74, .47), (0, 5.56, .59), (.09, 5.54, .46), (-.09, 5.54, .46)], 'skin2', 'Head')
    m.hull([(sx*x, y, z) for sx in (1, -1) for x, y, z in [(.13, 5.38, .44), (.13, 5.34, .42), (.02, 5.39, .47)]], 'skin2', 'Head')
    for sx in (1, -1):
        m.hull([(sx*.08, 5.76, .44), (sx*.3, 5.79, .4), (sx*.3, 5.69, .41), (sx*.09, 5.68, .45), (sx*.19, 5.74, .475)], 'eye', 'Head')
        m.gem((sx*.18, 5.725, .465), (.05, .055, .03), 'iris', 'Head', d=Z)
        m.hull([(sx*.05, 5.82, .5), (sx*.36, 5.93, .41), (sx*.36, 5.86, .42), (sx*.06, 5.77, .5), (sx*.2, 5.87, .42)], 'hair', 'Head')
        m.hull([(sx*.41, 5.78, .02), (sx*.52, 5.76, -.04), (sx*.49, 5.56, .02), (sx*.41, 5.54, .06), (sx*.42, 5.82, -.12)], 'skin', 'Head')
    m.hull([(sx*x, y, z) for sx in (1, -1) for x, y, z in [(.46, 5.78, -.24), (.46, 6.1, .02), (.3, 6.34, .14), (.2, 6.4, -.14), (.44, 6.1, -.3), (.3, 5.6, -.38), (.36, 6.04, .34), (.1, 6.3, .34), (.18, 5.56, -.36)]], 'hair', 'Head')
    spikes = [((0, 6.22, .3), (.1, 6.52, .82), .2), ((.24, 6.18, .26), (.58, 6.36, .66), .17), ((-.24, 6.18, .26), (-.52, 6.44, .6), .17),
              ((0, 6.32, -.02), (-.14, 6.86, .06), .24), ((.28, 6.24, -.08), (.68, 6.66, -.18), .2), ((-.28, 6.24, -.08), (-.7, 6.6, -.14), .2),
              ((0, 6.2, -.28), (.04, 6.52, -.82), .24), ((.24, 6.0, -.3), (.56, 6.04, -.82), .19), ((-.24, 6.0, -.3), (-.54, 6.06, -.8), .19),
              ((0, 5.78, -.36), (.0, 5.5, -.82), .19), ((.4, 6.0, .14), (.62, 5.6, .26), .1), ((-.4, 6.0, .14), (-.6, 5.66, .3), .1)]
    for i, (a, b, rr) in enumerate(spikes): m.cone(a, b, rr, 'hair' if i % 3 else 'hair2', 'Head', sides=4)
    m.loft([(0, 5.98, .02), (0, 6.1, .02)], [(.47, .45), (.47, .45)], 'Head', 'belt', sides=12, power=2.4)   # headband
    for sx, nm in ((1, 'Band_L'), (-1, 'Band_R')):
        m.bone(nm, 'Head', (sx*.14, 6.02, -.42), (sx*.34, 5.6, -1.2))
        m.hull([(sx*.08, 6.1, -.42), (sx*.2, 5.96, -.42), (sx*.3, 5.72, -1.2), (sx*.52, 5.56, -1.14), (sx*.14, 6.04, -.5), (sx*.4, 5.64, -1.22)], 'belt', nm)
    # arms: gi sleeve, bare upper forearm, wrapped wrists and fists
    for sx, S in ((1, 'L'), (-1, 'R')):
        sh, el, wr = v(sx*.98, 4.68, 0), v(sx*1.3, 3.72, -.04), v(sx*1.44, 2.84, .06)
        m.bone('Sho_' + S, 'Chest', (sx*.55, 4.76, 0), sh); m.bone('Arm_' + S, 'Sho_' + S, sh, el); m.bone('Fore_' + S, 'Arm_' + S, el, wr); m.bone('Hand_' + S, 'Fore_' + S, wr, wr + v(sx*.02, -.42, .02))
        m.rock((sx*.96, 4.66, 0), (.34, .32, .33), 'gi', 'Arm_' + S, n=16, jit=.06)
        limb(m, [sh, lerp(sh, el, .55), lerp(sh, el, .92)], [.31, .27, .29], ['Arm_' + S]*2, 'gi')
        limb(m, [lerp(sh, el, .84), lerp(sh, el, .94)], [.31, .31], ['Arm_' + S], 'trim')
        limb(m, [lerp(sh, el, .9), el, lerp(el, wr, .35), lerp(el, wr, .62)], [.21, .2, .23, .19], ['Arm_' + S, 'Fore_' + S, 'Fore_' + S], 'skin')
        limb(m, [lerp(el, wr, .5), lerp(el, wr, 1.02)], [.23, .18], ['Fore_' + S], 'wrap')
        for t, rr in ((.58, .236), (.74, .22), (.9, .2)): limb(m, [lerp(el, wr, t), lerp(el, wr, t + .06)], [rr, rr - .004], ['Fore_' + S], 'wrap2')
        h = 'Hand_' + S
        m.box(wr + v(sx*.01, -.2, .02), (.17, .2, .19), 'wrap', h, bevel=.4)
        for k in range(4): m.box(wr + v(sx*(-.02), -.37, -.12 + k*.095), (.13, .07, .044), 'skin', h, bevel=.35)
        m.box(wr + v(-sx*.13, -.2, .17), (.06, .13, .06), 'skin', h, bevel=.35)
        m.box(wr + v(sx*.17, -.24, .02), (.045, .1, .17), 'steel', h, bevel=.3)
    # legs: loose trousers gathered into shin wraps, and soft boots
    for sx, S in ((1, 'L'), (-1, 'R')):
        hp, kn, an = v(sx*.36, 3.0, 0), v(sx*.52, 1.66, .06), v(sx*.62, .42, -.02)
        m.bone('Thigh_' + S, 'Hips', hp, kn); m.bone('Shin_' + S, 'Thigh_' + S, kn, an); m.bone('Foot_' + S, 'Shin_' + S, an, an + v(0, -.2, .6))
        limb(m, [hp + v(0, .05, 0), lerp(hp, kn, .5), kn, lerp(kn, an, .28), lerp(kn, an, .46)], [.36, .4, .32, .38, .24], ['Thigh_' + S, 'Thigh_' + S, 'Shin_' + S, 'Shin_' + S], 'gi', sides=9)
        limb(m, [lerp(kn, an, .42), an + v(0, .02, 0)], [.26, .19], ['Shin_' + S], 'wrap')
        for t, rr in ((.52, .262), (.68, .238), (.84, .216)): limb(m, [lerp(kn, an, t), lerp(kn, an, t + .06)], [rr, rr - .006], ['Shin_' + S], 'wrap2')
        m.hull([an + v(x, y, z) for x, y, z in [(-.22, .1, -.2), (.22, .1, -.2), (-.23, -.4, -.24), (.23, -.4, -.24), (-.25, -.42, .44), (.25, -.42, .44), (-.19, -.2, .52), (.19, -.2, .52), (-.2, .06, .2), (.2, .06, .2)]], 'leather', 'Foot_' + S)
        m.box(an + v(0, -.44, .12), (.27, .05, .44), 'steel', 'Foot_' + S, bevel=.3)
    sword_cloak(m)
    m.export()

# ------------------------------------------------------------------ the Sword Cloak (chest accessory)
def sword_cloak(m):
    m.mat('cloak', '#10162e', r=.6, m=.15); m.mat('cloak2', '#1d2850', r=.55, m=.2); m.mat('gold', '#e8b84a', m=.95, r=.24); m.mat('gold2', '#a9782a', m=.9, r=.35)
    m.mat('blade', '#dfe6f4', m=.95, r=.16); m.mat('lining', '#ff8a1f', r=.5, e='#ff8a1f', ei=.55); m.glow('core', '#ffb14a', 2.0)
    C = 'CloakPlate'
    # three chains of cloth bones: left, middle, right; four joints each
    heights = [4.86, 3.7, 2.5, 1.35, .42]; depth = [-.42, -.66, -.9, -1.16, -1.4]; width = [.86, 1.06, 1.34, 1.62, 1.86]
    names = {}
    for col, S in ((1, 'L'), (0, 'M'), (-1, 'R')):
        par = 'Chest'; names[col] = []
        for j in range(4):
            n = 'Cloak%s%d' % (S, j + 1)
            m.bone(n, par, (col*width[j]*.62, heights[j], depth[j]), (col*width[j+1]*.62, heights[j+1], depth[j+1])); par = n; names[col].append(n)
    def point(u, i):   # u across -1..1, i down the cloak
        x = u * width[i]; fold = .13 * math.cos(u * math.pi * 3.0) * (i / 4.0)
        return v(x, heights[i] - (0 if i < 4 else .34 * (1 - abs(math.cos(u * math.pi * 2.5)))), depth[i] + abs(u) * (.14 + .1 * i) + fold)
    cols = 12
    def skin_of(u, i):
        col = 1 if u > .34 else (-1 if u < -.34 else 0)
        return 'Chest' if i == 0 else names[col][min(i, 3) if i < 4 else 3]
    for k in range(cols):
        ua, ub = -1 + 2*k/cols, -1 + 2*(k+1)/cols; um = (ua + ub) / 2
        for i in range(4):
            a, b, c, d = point(ua, i), point(ub, i), point(ub, i+1), point(ua, i+1)
            sa, sb, sc, sd = skin_of(um, i), skin_of(um, i), skin_of(um, i+1), skin_of(um, i+1)
            m.emit([((a, d, c), (sa, sd, sc)), ((a, c, b), (sa, sc, sb))], 'cloak' if k % 2 else 'cloak2', 'x', C, closed=False)
            o = v(0, 0, .035)   # the lining glows in the colour of the equipped style
            m.emit([((a+o, c+o, d+o), (sa, sc, sd)), ((a+o, b+o, c+o), (sa, sb, sc))], 'lining', 'x', C, closed=False)
        # a row of blade tips along the hem
        p0, p1 = point(um, 4), point(um, 3); d = nz(p0 - p1)
        m.feather(p0 - d*.3, d, v(0, 0, -1), .62, .3, 'blade', skin_of(um, 4), C, .06)
        m.box(p0 - d*.3 + v(0, 0, -.03), (.14, .045, .05), 'gold', skin_of(um, 4), C)
    for side in (-1, 1):   # gold edge down both sides
        for i in range(4):
            a, b = point(side, i), point(side, i+1)
            m.loft([a, b], [.055, .055], [skin_of(side*.9, i), skin_of(side*.9, i+1)], 'gold', C, sides=5)
    # the sword sigil on the back: one great blade over a sun ring
    back = lambda y: -.66 - (3.7 - y) * .2 - .09
    m.ring((0, 3.75, back(3.75) - .04), (0, .2, -1), .46, .045, 'gold', names[0][0], C, seg=20, sides=5)
    m.hull([(0, 2.55, back(2.55) - .06), (.11, 2.9, back(2.9) - .07), (.11, 4.25, back(4.25) - .06), (-.11, 4.25, back(4.25) - .06), (-.11, 2.9, back(2.9) - .07), (0, 3.6, back(3.6) - .13)], 'blade', names[0][0], C)
    m.box((0, 4.3, back(4.3) - .04), (.42, .05, .05), 'gold', names[0][0], C); m.box((0, 4.52, back(4.4) - .02), (.05, .18, .05), 'gold2', names[0][0], C)
    m.gem((0, 3.75, back(3.75) - .13), .14, 'core', names[0][0], C, d=Z)
    # high collar
    for sx in (1, -1):
        m.hull([(sx*.14, 4.96, -.46), (sx*.82, 4.9, -.34), (sx*.94, 5.58, -.3), (sx*.56, 5.34, -.52), (sx*.14, 5.2, -.56), (sx*.78, 4.9, -.02), (sx*.86, 5.3, .06)], 'cloak', 'Chest', C)
        m.loft([(sx*.94, 5.6, -.3), (sx*.86, 5.3, .08), (sx*.66, 4.92, .34)], [.04, .04, .045], 'Chest', 'gold', C, sides=5)
        m.loft([(sx*.94, 5.6, -.3), (sx*.56, 5.36, -.54), (sx*.14, 5.22, -.58)], [.04, .04, .045], 'Chest', 'gold', C, sides=5)
    # chest piece: shaped like a sword guard, with a gem, and the straps that hold the cloak
    f = .6
    m.hull([(0, 4.82, f+.06), (.3, 4.66, f), (.2, 4.3, f+.02), (0, 4.02, f), (-.2, 4.3, f+.02), (-.3, 4.66, f), (0, 4.52, f+.17), (0, 4.6, f-.12)], 'gold', 'Chest', C)
    m.gem((0, 4.52, f+.18), (.11, .14, .07), 'core', 'Chest', C, d=Z)
    for sx in (1, -1):
        m.hull([(sx*.24, 4.72, f+.02), (sx*.66, 4.84, .48), (sx*.9, 5.02, .34), (sx*.6, 4.68, .52), (sx*.28, 4.56, f+.04), (sx*.5, 4.78, .42)], 'gold2', 'Chest', C)
        # layered shoulder guards ending in blade points
        for k, (o, s_) in enumerate(((0, 1.0), (.2, .82), (.37, .66))):
            c = v(sx*(1.02 + o*.9), 5.0 - o*.9, -.02)
            m.hull([c + v(sx*x, y, z)*s_ for x, y, z in [(-.34, .16, -.4), (-.34, .16, .4), (.3, -.06, -.34), (.3, -.06, .34), (.62, -.2, 0), (-.1, .3, 0), (-.3, -.02, -.34), (-.3, -.02, .34)]], 'cloak2' if k else 'gold', 'Arm_' + ('L' if sx > 0 else 'R') if k else 'Sho_' + ('L' if sx > 0 else 'R'), C)
            m.cone(c + v(sx*.5*s_, -.14*s_, 0), c + v(sx*1.02*s_, -.2*s_, -.06), .1*s_, 'blade', 'Arm_' + ('L' if sx > 0 else 'R') if k else 'Sho_' + ('L' if sx > 0 else 'R'), C, sides=4, squash=.45)

# ------------------------------------------------------------------ weapons (grip at the origin, blade up +Y)
def katana(key, blade, edge, guard, wrap, wrap2, deco, length=4.2, seed=3):
    m = Model(key, seed)
    m.mat('blade', blade, m=.95, r=.14); m.glow('edge', edge, 2.0); m.mat('guard', guard, m=.95, r=.25); m.mat('wrap', wrap, r=.7); m.mat('wrap2', wrap2, r=.6); m.glow('gem', edge, 2.4)
    m.bone('Root', None, (0, 0, 0), (0, 1, 0))
    # grip: wrapped core with crossed diamonds and end cap
    m.loft([(0, -.95, 0), (0, .3, 0)], [(.1, .13), (.095, .125)], 'Root', 'wrap', sides=8, power=2.6)
    for i in range(6):
        y = -.82 + i*.19
        for sx in (1, -1): m.hull([(sx*.11, y+.1, 0), (sx*.11, y-.1, 0), (sx*.102, y, .1), (sx*.102, y, -.1), (sx*.135, y, 0)], 'wrap2', 'Root')
    m.hull([(x*.14, y, z*.17) for x in (-1, 1) for z in (-1, 1) for y in (-1.1, -.95)] + [(0, -1.2, 0)], 'guard', 'Root')
    m.box((0, .34, 0), (.11, .06, .14), 'guard', 'Root')
    deco(m)
    # blade: gently curved, faceted spine and a glowing cutting edge
    n = 12; y0 = .5
    pts = []
    for i in range(n + 1):
        t = i / n; y = y0 + length*t; bend = -.34 * t * t; w = .17 * (1 - .22*t) * (1 if t < .9 else max(.02, (1 - t) / .1))
        pts.append((y, bend, w))
    for i in range(n):
        (ya, za, wa), (yb, zb, wb) = pts[i], pts[i+1]
        m.hull([(x, y, z) for y, z, w in ((ya, za, wa), (yb, zb, wb)) for x, z in ((0, z - w), (.045, z - w*.55), (-.045, z - w*.55), (.038, z + w*.35), (-.038, z + w*.35))], 'blade', 'Root')
        m.hull([(x, y, z) for y, z, w in ((ya, za, wa), (yb, zb, wb)) for x, z in ((.042, z + w*.3), (-.042, z + w*.3), (0, z + w*1.12))], 'edge', 'Root')
    m.export()

def sun_guard(m):
    m.ring((0, .44, 0), Y, .3, .055, 'guard', 'Root', seg=20, sides=5)
    m.loft([(0, .4, 0), (0, .48, 0)], [.3, .3], 'Root', 'wrap', sides=12)
    for k in range(10):
        a = k*TAU/10; d = v(math.cos(a), 0, math.sin(a))
        m.cone(v(0, .44, 0) + d*.3, v(0, .44 + (.14 if k % 2 else .04), 0) + d*(.66 if k % 2 == 0 else .5), .085, 'guard', 'Root', sides=4, squash=.4)
    for sx in (1, -1): m.gem((sx*.1, .62, 0), (.05, .11, .09), 'gem', 'Root')

def moon_guard(m):
    m.loft([(0, .4, 0), (0, .47, 0)], [(.2, .26), (.2, .26)], 'Root', 'guard', sides=10)
    for sz in (1, -1):
        m.horn((0, .44, sz*.14), (0, .42, sz*.78), (0, 1.02, sz*.56), .11, 'guard', 'Root', 'Body', sides=5, segs=7)
    for sx in (1, -1): m.gem((sx*.1, .62, 0), (.045, .1, .08), 'gem', 'Root')
    m.ring((0, -1.36, 0), X, .15, .03, 'guard', 'Root', seg=12, sides=4)

def eclipse_guard(m):
    m.ring((0, .44, 0), Y, .44, .07, 'guard', 'Root', seg=24, sides=6)
    m.ring((0, .44, 0), Y, .58, .022, 'edge', 'Root', seg=28, sides=4)
    m.loft([(0, .39, 0), (0, .49, 0)], [(.22, .26), (.22, .26)], 'Root', 'wrap', sides=10)
    for k in range(4):
        a = k*TAU/4 + TAU/8; d = v(math.cos(a), 0, math.sin(a))
        m.cone(v(0, .44, 0) + d*.18, v(0, .44, 0) + d*.44, .07, 'guard', 'Root', sides=4)
        m.cone(v(0, .44, 0) + d*.5, v(0, .74, 0) + d*.86, .08, 'blade', 'Root', sides=4, squash=.4)
    for sx in (1, -1):
        m.gem((sx*.12, .7, 0), (.06, .15, .12), 'gem', 'Root')
        m.hull([(sx*.11, .55, .17), (sx*.11, 1.25, .04), (sx*.11, .55, -.17), (sx*.06, .55, 0)], 'guard', 'Root')
    for i in range(5):   # tassel chain
        m.ring((0, -1.32 - i*.15, 0), X if i % 2 else Z, .09, .024, 'guard', 'Root', seg=10, sides=4)
    m.crystal((0, -2.06, 0), (0, -1, 0), .42, .13, 'gem', 'Root', 'Body')

def cane():
    """meteor dragon cane: a dark shaft coiled by a gold dragon whose head holds a meteor core"""
    m = Model('wp_starfall', 9)
    m.mat('wood', '#2a1418', r=.45, m=.15); m.mat('wood2', '#4a2026', r=.5); m.mat('gold', '#f0b94a', m=.95, r=.22); m.mat('dark', '#7a4a1c', m=.8, r=.35)
    m.mat('meteor', '#3a1c22', r=.7, m=.3); m.glow('fire', '#ff3d7a', 2.4); m.glow('eye', '#ffe27a', 2.6, 'eye'); m.mat('tooth', '#f4ecd8', r=.3); m.mat('mouth', '#5a0f1c', r=.6)
    m.bone('Root', None, (0, 0, 0), (0, 1, 0))
    m.loft([(0, -2.5, 0), (0, -.6, 0), (0, .8, 0), (0, 2.7, 0)], [.1, .12, .13, .14], 'Root', 'wood', sides=8)
    m.cone((0, -2.5, 0), (0, -2.98, 0), .14, 'gold', 'Root', sides=6)
    for y in (-2.46, -1.4, -.72, .62, 2.5): m.ring((0, y, 0), Y, .15, .035, 'gold', 'Root', seg=12, sides=5)
    m.loft([(0, -.66, 0), (0, .56, 0)], [.15, .15], 'Root', 'wood2', sides=8)
    # the coiling body with a ridge of spines
    path = []; rr = []
    for i in range(41):
        t = i / 40; a = t * TAU * 2.6; R = .2 + .02*t
        path.append(v(math.cos(a)*R, .66 + t*1.95, math.sin(a)*R)); rr.append(.035 + .08*min(1, t*1.5))
    m.loft(path, rr, 'Root', 'gold', sides=6)
    for i in range(3, 40, 2):
        p = path[i]; out = nz(v(p[0], 0, p[2])); m.cone(p + out*.06, p + out*.24 + v(0, -.14, 0), .045, 'dark', 'Root', sides=4)
    m.beast_head('Root', (0, 2.82, -.06), (0, .34, 1), .62, {'skin': 'gold', 'plate': 'dark', 'horn': 'dark', 'eye': 'eye', 'mouth': 'mouth', 'tooth': 'tooth'}, head='Root2', jaw='Root3', mesh='Body', tongue=False, snout=1.0, width=1.0)
    # the meteor held in the jaws, cracked open and burning
    c = v(0, 2.86, .86)
    m.rock(c, .24, 'meteor', 'Root', n=16, jit=.2)
    for i in range(9):
        y = 1 - 2*(i+.5)/9; q = math.sqrt(1 - y*y); a = i*2.39996; d = v(math.cos(a)*q, y, math.sin(a)*q)
        m.cone(c + d*.14, c + d*.38, .07, 'fire', 'Root', sides=4)
    for i, s_ in enumerate((.16, .12, .09)):
        a = i*2.2; m.rock(v(math.cos(a)*.62, 3.5 + i*.26, math.sin(a)*.5 + .2), s_, 'meteor', 'Root', n=10); m.gem(v(math.cos(a)*.62, 3.5 + i*.26, math.sin(a)*.5 + .2) + v(0, s_, 0), s_*.5, 'fire', 'Root')
    m.export()

def tonfa():
    """polarity tonfa (one hand; the game uses one per fist): handle up +Y, the bar runs along the forearm on Z"""
    m = Model('wp_lodestone', 11)
    m.mat('steel', '#444c60', m=.92, r=.26); m.mat('plate', '#c6cede', m=.95, r=.18); m.mat('wrap', '#161a24', r=.7); m.mat('copper', '#c4743a', m=.95, r=.28)
    m.mat('north', '#d0313f', r=.4, m=.5); m.mat('south', '#2a63d6', r=.4, m=.5); m.glow('volt', '#3dffd2', 2.4)
    m.bone('Root', None, (0, 0, 0), (0, 1, 0))
    m.loft([(0, -.42, 0), (0, .36, 0)], [.11, .11], 'Root', 'wrap', sides=8)
    m.ring((0, .4, 0), Y, .13, .04, 'copper', 'Root', seg=12, sides=5); m.gem((0, .55, 0), .13, 'plate', 'Root')
    yy = -.5; back, front = -2.5, .8
    m.loft([(0, yy, back), (0, yy, front)], [(.17, .15), (.17, .15)], 'Root', 'steel', sides=8, power=3.4)
    for sx in (1, -1):
        m.hull([(sx*.16, yy-.09, back+.3), (sx*.16, yy+.09, back+.3), (sx*.16, yy-.09, front-.3), (sx*.16, yy+.09, front-.3), (sx*.24, yy, back+.6), (sx*.24, yy, front-.6)], 'plate', 'Root')
        m.box((sx*.252, yy, -.8), (.02, .035, 1.0), 'volt', 'Root')
    for z in (-1.85, -1.6, -1.35, -.28, .0, .3): m.ring((0, yy, z), Z, .22, .045, 'copper', 'Root', seg=14, sides=5)
    for z0, d, mat in ((front, 1, 'north'), (back, -1, 'south')):
        m.box((0, yy, z0 + d*.2), (.2, .18, .2), mat, 'Root')
        for sx in (1, -1): m.box((sx*.13, yy, z0 + d*.55), (.06, .14, .17), mat, 'Root'); m.box((sx*.13, yy, z0 + d*.75), (.062, .142, .035), 'plate', 'Root')
        m.gem((0, yy, z0 + d*.62), (.05, .05, .2), 'volt', 'Root')
    m.export()

def weapons():
    katana('wp_sunforge', '#ffe2bd', '#ff7a10', '#f2b63c', '#2a1310', '#c2481c', sun_guard, length=4.1)
    katana('wp_moonveil', '#eef4ff', '#e6f0ff', '#c7d2e8', '#dfe4ee', '#5d6b8c', moon_guard, length=4.3)
    katana('wp_voidflare', '#10131f', '#1f8cff', '#9aa6c8', '#05060c', '#1c4fd0', eclipse_guard, length=4.9)
    cane(); tonfa()

if __name__ == '__main__':
    which = sys.argv[1:] or ['fighter', 'weapons']
    if 'fighter' in which: fighter()
    if 'weapons' in which: weapons()
