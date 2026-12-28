"""Faceted creature kit: bones, skinned primitives and the compact models/<key>.bin writer.
Game coordinates: Y up, +Z forward, +X is the creature's left."""
import math, random, json, struct, os
import numpy as np
from scipy.spatial import ConvexHull

TAU = math.tau
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def v(*a): return np.array(a[0] if len(a) == 1 else a, float)
def nz(a): return a / (np.linalg.norm(a) + 1e-9)
def lerp(a, b, t): return a + (b - a) * t
X, Y, Z = v(1, 0, 0), v(0, 1, 0), v(0, 0, 1)

def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return [round(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4, 4) for x in c]

def rot(axis, a):
    x, y, z = nz(v(axis)); c, s = math.cos(a), math.sin(a); C = 1 - c
    return v([[c+x*x*C, x*y*C-z*s, x*z*C+y*s], [y*x*C+z*s, c+y*y*C, y*z*C-x*s], [z*x*C-y*s, z*y*C+x*s, c+z*z*C]])

def basis(d, up=Y):
    """orthonormal (side, up, forward) with forward = d"""
    f = nz(v(d)); s = np.cross(v(up), f)
    if np.linalg.norm(s) < 1e-4: s = np.cross(Z if abs(f[2]) < .9 else X, f)
    s = nz(s); return s, nz(np.cross(f, s)), f

def catmull(P, per=4):
    """smooth path through control points; returns points and their parameter along the control polygon"""
    P = [v(p) for p in P]; n = len(P); out = []; us = []
    for i in range(n - 1):
        p0, p1, p2, p3 = P[max(i-1, 0)], P[i], P[i+1], P[min(i+2, n-1)]
        for k in range(per):
            t = k / per
            out.append(0.5 * ((2*p1) + (-p0+p2)*t + (2*p0-5*p1+4*p2-p3)*t*t + (-p0+3*p1-3*p2+p3)*t*t*t)); us.append(i + t)
    out.append(P[-1]); us.append(n - 1)
    return out, us

def seg_skin(names, u):
    """names[i] is the bone of segment i; blend softly across joints"""
    n = len(names); i = min(int(u), n - 1); f = u - i
    if f < 0.35 and i > 0: return (names[i], names[i-1], 0.5 * (1 - f / 0.35))
    if f > 0.65 and i < n - 1: return (names[i], names[i+1], 0.5 * (f - 0.65) / 0.35)
    return names[i]

class Model:
    def __init__(s, key, seed=1):
        s.key = key; s.R = random.Random(seed); s.bones = []; s.ix = {}; s.mats = []; s.mix = {}; s.meshes = {}

    # ---------- skeleton and materials ----------
    def bone(s, name, parent, head, tail=None):
        h = v(head); t = h + v(0, 0, 0.3) if tail is None else v(tail)
        s.ix[name] = len(s.bones); s.bones.append({'n': name, 'p': parent, 'h': h, 't': t}); return h
    def mat(s, name, hexc, role='body', m=0.0, r=0.6, e=None, ei=0.0, a=1.0):
        s.mix[name] = len(s.mats)
        s.mats.append({'n': name, 'c': lin(hexc), 'e': lin(e) if e else None, 'ei': ei, 'm': m, 'r': r, 'a': a, 'role': role})
        return name
    def glow(s, name, hexc, ei=1.6, role='glow', a=1.0): return s.mat(name, hexc, role, 0.0, 0.35, hexc, ei, a)

    # ---------- triangles ----------
    def _sk(s, sk, p):
        if callable(sk): sk = sk(p)
        if isinstance(sk, str): return (s.ix[sk], s.ix[sk], 0)
        return (s.ix[sk[0]], s.ix[sk[1]], int(round(max(0, min(1, sk[2])) * 255)))
    def emit(s, tris, mat, sk, mesh='Body', closed=True):
        """tris: list of (p0,p1,p2) or ((p0,p1,p2),(sk0,sk1,sk2))"""
        T = []; SK = []
        for t in tris:
            if len(t) == 2: T.append(t[0]); SK.append(t[1])
            else: T.append(t); SK.append(None)
        if closed:
            c = sum((t[0] + t[1] + t[2] for t in T)) / (3 * len(T))
            vol = sum(np.dot(t[0]-c, np.cross(t[1]-c, t[2]-c)) for t in T)
            if vol < 0: T = [(a, b2, b1) for a, b1, b2 in T]; SK = [None if k is None else (k[0], k[2], k[1]) for k in SK]
        out = s.meshes.setdefault(mesh, {}).setdefault(mat, [])
        for t, k in zip(T, SK):
            if np.linalg.norm(np.cross(t[1]-t[0], t[2]-t[0])) < 1e-7: continue
            out.append([(t[i], s._sk(sk if k is None else k[i], t[i])) for i in range(3)])

    # ---------- primitives ----------
    def hull(s, pts, mat, sk, mesh='Body', jitter=0.0):
        P = v([v(p) for p in pts])
        if jitter: P = P + v([[s.R.uniform(-jitter, jitter) for _ in range(3)] for _ in pts])
        h = ConvexHull(P); c = P[h.vertices].mean(0); tris = []
        for f, eq in zip(h.simplices, h.equations):
            a, b, d = P[f[0]], P[f[1]], P[f[2]]
            if np.dot(np.cross(b-a, d-a), eq[:3]) < 0: b, d = d, b
            tris.append((a, b, d))
        s.emit(tris, mat, sk, mesh, closed=False)

    def rock(s, c, r, mat, sk, mesh='Body', n=14, jit=0.22):
        c = v(c); r = v(r, r, r) if np.isscalar(r) else v(r); pts = []
        for i in range(n):   # fibonacci sphere, pushed in and out for a chiselled look
            y = 1 - 2 * (i + .5) / n; q = math.sqrt(max(0, 1 - y*y)); a = i * 2.39996 + s.R.random() * .6
            pts.append(c + v(math.cos(a)*q, y, math.sin(a)*q) * r * (1 + s.R.uniform(-jit, jit)))
        s.hull(pts, mat, sk, mesh)

    def box(s, c, half, mat, sk, mesh='Body', bevel=0.22, R=None, taper=1.0, jit=0.0):
        """chamfered block; taper shrinks the +Y end"""
        c = v(c); h = v(half); R = np.eye(3) if R is None else R; b = bevel * float(h.min()); pts = []
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    k = taper if sy > 0 else 1.0
                    for ax in range(3):
                        p = v(sx*(h[0]-b)*k, sy*(h[1]-b), sz*(h[2]-b)*k); p[ax] = (sx, sy, sz)[ax] * h[ax] * (k if ax != 1 else 1)
                        pts.append(c + R @ p)
        s.hull(pts, mat, sk, mesh, jit)

    def plate(s, c, n, t, length, width, thick, mat, sk, mesh='Plate', shape='diamond', lift=0.0):
        """a bevelled armour scale lying on a surface: n = surface normal, t = direction the scale points"""
        n = nz(v(n)); t = v(t); t = nz(t - n * np.dot(t, n)); b = np.cross(n, t); c = v(c)
        O = {'diamond': [(1, 0), (0, .5), (-.6, 0), (0, -.5)], 'hex': [(.55, .28), (0, .5), (-.55, .28), (-.55, -.28), (0, -.5), (.55, -.28)],
             'point': [(1, 0), (.25, .5), (-.5, .42), (-.5, -.42), (.25, -.5)], 'blade': [(1, 0), (.45, .5), (-.35, .34), (-.5, 0), (-.35, -.34), (.45, -.5)],
             'square': [(.5, .5), (-.5, .5), (-.5, -.5), (.5, -.5)], 'shield': [(.75, 0), (.2, .55), (-.5, .45), (-.5, -.45), (.2, -.55)]}[shape]
        pts = []
        for x, y in O:
            base = c + t * x * length + b * y * width
            pts.append(base - n * thick * 0.25)
            pts.append(c + t * x * length * 0.72 + b * y * width * 0.72 + n * (thick + lift * max(0, x)))
            pts.append(base + n * (thick * 0.35 + lift * max(0, x)))
        s.hull(pts, mat, sk, mesh)

    def loft(s, path, radii, sks, mat, mesh='Body', sides=8, power=2.0, belly=None, bellycut=-0.55, up=Y, caps=True, per=1, roll=0.0):
        """faceted tube along a path. sks: a skin, a per-point list, or f(u) with u along the control points.
        returns surface(u01, angle) -> (position, normal, tangent, skin) for placing armour"""
        if per > 1: P, U = catmull(path, per)
        else: P = [v(p) for p in path]; U = list(range(len(P)))
        nctl = len(path)
        def rad(u):
            i = min(int(u), nctl - 2); f = u - i; a, b = radii[i], radii[i+1]
            a = (a, a) if np.isscalar(a) else a; b = (b, b) if np.isscalar(b) else b
            return (lerp(a[0], b[0], f), lerp(a[1], b[1], f))
        def skin(u):
            if callable(sks): return sks(u)
            if isinstance(sks, (str, tuple)): return sks
            return sks[min(int(round(u)), len(sks) - 1)]
        F = []; u_vec = None; prev = None
        for i, p in enumerate(P):
            t = nz(P[min(i+1, len(P)-1)] - P[max(i-1, 0)])
            if u_vec is None:
                u_vec = v(up) - t * np.dot(v(up), t)
                if np.linalg.norm(u_vec) < 1e-3: u_vec = -Z - t * np.dot(-Z, t)
                u_vec = nz(u_vec)
            else:
                ax = np.cross(prev, t); l = np.linalg.norm(ax)
                if l > 1e-6: u_vec = rot(ax, math.atan2(l, float(np.dot(prev, t)))) @ u_vec
                u_vec = nz(u_vec - t * np.dot(u_vec, t))
            prev = t
            uv = rot(t, roll) @ u_vec if roll else u_vec
            F.append((p, t, np.cross(uv, t), uv, rad(U[i]), skin(U[i])))
        def cs(a):
            c, sn = math.cos(a), math.sin(a); e = 2.0 / power
            return (math.copysign(abs(c) ** e, c), math.copysign(abs(sn) ** e, sn))
        rings = [[p + sd * cs(TAU*k/sides + math.pi/2)[0] * r[0] + uu * cs(TAU*k/sides + math.pi/2)[1] * r[1] for k in range(sides)] for p, t, sd, uu, r, sk in F]
        body = []; under = []
        for i in range(len(F) - 1):
            a, b = rings[i], rings[i+1]; ka, kb = F[i][5], F[i+1][5]
            for k in range(sides):
                k2 = (k + 1) % sides
                low = math.sin(TAU*(k + .5)/sides + math.pi/2) < bellycut
                L = under if (belly and low) else body
                L.append(((a[k], a[k2], b[k2]), (ka, ka, kb))); L.append(((a[k], b[k2], b[k]), (ka, kb, kb)))
        if caps:
            for i, ring, flip in ((0, rings[0], True), (len(F)-1, rings[-1], False)):
                p = F[i][0]; k0 = F[i][5]
                for k in range(sides):
                    k2 = (k + 1) % sides
                    tri = (p, ring[k2], ring[k]) if flip else (p, ring[k], ring[k2])
                    body.append((tri, (k0, k0, k0)))
        # orient the whole tube outward (body and belly together)
        allt = [t for t, _ in body + under]; c = sum(a + b + d for a, b, d in allt) / (3 * len(allt))
        out_sign = 0.0
        for i in range(len(F) - 1):
            a = rings[i][0]; b = rings[i][1 % sides]; d = rings[i+1][1 % sides]
            mid = (F[i][0] + F[i+1][0]) / 2
            out_sign += float(np.dot(np.cross(b - a, d - a), (a + b + d) / 3 - mid))
        if out_sign < 0:
            body = [((a, d, b), (ka, kd, kb)) for (a, b, d), (ka, kb, kd) in body]
            under = [((a, d, b), (ka, kd, kb)) for (a, b, d), (ka, kb, kd) in under]
        if body: s.emit(body, mat, 'x', mesh, closed=False)
        if under: s.emit(under, belly, 'x', mesh, closed=False)
        def surf(u01, ang):
            x = max(0, min(1, u01)) * (len(F) - 1); i = min(int(x), len(F) - 2); f = x - i
            p = lerp(F[i][0], F[i+1][0], f); t = nz(lerp(F[i][1], F[i+1][1], f)); sd = nz(lerp(F[i][2], F[i+1][2], f)); uu = nz(lerp(F[i][3], F[i+1][3], f))
            rx = lerp(F[i][4][0], F[i+1][4][0], f); ry = lerp(F[i][4][1], F[i+1][4][1], f); c, sn = cs(ang)
            pos = p + sd * c * rx + uu * sn * ry
            nrm = nz(sd * c / max(rx, 1e-3) + uu * sn / max(ry, 1e-3))
            return pos, nrm, t, (F[i] if f < .5 else F[i+1])[5]
        return surf

    def cone(s, base, tip, r, mat, sk, mesh='Body', sides=5, squash=1.0, up=Y):
        base, tip = v(base), v(tip); sd, uu, f = basis(tip - base, up)
        pts = [base + sd * math.cos(TAU*k/sides) * r + uu * math.sin(TAU*k/sides) * r * squash for k in range(sides)]
        s.hull(pts + [tip], mat, sk, mesh)

    def horn(s, a, b, c, r, mat, sk, mesh='Horn', sides=6, segs=6, tip=0.04, ridge=0.0):
        """curved tapering horn along the bezier a-b-c; ridge gives stacked segments"""
        a, b, c = v(a), v(b), v(c)
        path = [a*(1-t)**2 + b*2*t*(1-t) + c*t*t for t in [i/segs for i in range(segs+1)]]
        radii = [max(tip * r, r * (1 - i/segs) ** 0.85) * (1 + (ridge if i % 2 else 0)) for i in range(segs+1)]
        return s.loft(path, radii, sk, mat, mesh, sides=sides)

    def crystal(s, base, d, length, r, mat, sk, mesh='Crystal', sides=6):
        base = v(base); d = nz(v(d)); sd, uu, f = basis(d)
        pts = [base - d * r * 0.6, base + d * length]
        for k in range(sides):
            q = sd * math.cos(TAU*k/sides) + uu * math.sin(TAU*k/sides)
            pts.append(base + d * length * 0.12 + q * r * 0.85); pts.append(base + d * length * 0.66 + q * r)
        s.hull(pts, mat, sk, mesh)

    def gem(s, c, r, mat, sk, mesh='Body', d=Y):
        c = v(c); sd, uu, f = basis(d); r = (r, r, r) if np.isscalar(r) else r
        s.hull([c + sd*r[0], c - sd*r[0], c + uu*r[1], c - uu*r[1], c + f*r[2], c - f*r[2]], mat, sk, mesh)

    def ring(s, c, n, R, r, mat, sk, mesh='Ring', seg=18, sides=6):
        c = v(c); sd, uu, f = basis(n); rings = []
        for i in range(seg):
            a = TAU*i/seg; out = sd*math.cos(a) + uu*math.sin(a)
            rings.append([c + out*R + out*math.cos(TAU*k/sides)*r + f*math.sin(TAU*k/sides)*r for k in range(sides)])
        tris = []
        for i in range(seg):
            a, b = rings[i], rings[(i+1) % seg]
            for k in range(sides):
                k2 = (k+1) % sides; tris += [(a[k], b[k], b[k2]), (a[k], b[k2], a[k2])]
        s.emit(tris, mat, sk, mesh)

    def sheet(s, rows, mat, sks, mesh='Wing'):
        """thin membrane between rows of points (rows[i][j]); drawn double sided by the loader"""
        tris = []
        for i in range(len(rows) - 1):
            A, B = rows[i], rows[i+1]
            for j in range(len(A) - 1):
                tris.append(((A[j], B[j], B[j+1]), (sks[i], sks[i+1], sks[i+1])))
                tris.append(((A[j], B[j+1], A[j+1]), (sks[i], sks[i+1], sks[i])))
        s.emit(tris, mat, 'x', mesh, closed=False)

    def feather(s, base, d, n, length, width, mat, sk, mesh='Feather', thick=0.03, notch=0.0):
        base = v(base); d = nz(v(d)); n = v(n); n = nz(n - d * np.dot(n, d)); b = np.cross(d, n)
        O = [(0, .18), (.22, .5), (.72, .42 - notch), (1.0, 0), (.72, -.34 + notch), (.22, -.42), (0, -.18)]
        pts = [base + d*x*length + b*y*width + n*thick*k for x, y in O for k in (-.5, .5)]
        pts += [base + d*length*.4 + n*thick*1.8, base + d*length*.75 + n*thick*1.4]
        s.hull(pts, mat, sk, mesh)

    # ---------- shared anatomy ----------
    def beast_head(s, parent, o, fwd, k, M, head='Head', jaw='Jaw', mesh='Head', horns='swept', teeth=True, tongue=True, snout=1.0, width=1.0, brow=True, up=Y):
        """angular dragon / raptor skull with a hinged jaw. o = back of skull, k = size. M: skin, plate, horn, eye, mouth, tooth"""
        sd, uu, f = basis(fwd, up); o = v(o)
        T = lambda x, y, z: o + sd*x*k*width + uu*y*k + f*z*k*(snout if z > 0.6 else 1) + (f*0.6*k*(1-snout) if z > 0.6 else 0)
        S = lambda pts: [T(*p) for p in pts]
        both = lambda pts: S(pts) + S([(-x, y, z) for x, y, z in pts])
        s.bone(head, parent, o, T(0, .02, 1.1))
        s.bone(jaw, head, T(0, -.16, .32), T(0, -.34, 1.4))
        # cranium, muzzle, cheeks
        s.hull(both([(.34, .34, .12), (.46, .02, .1), (.3, -.18, .14), (.16, .38, -.18), (.42, .26, .62), (.5, -.02, .55), (.34, -.14, .72)]), M['skin'], head, mesh)
        s.hull(both([(.33, .24, .6), (.36, -.1, .66), (.22, .19, 1.12), (.25, -.08, 1.2), (.1, .12, 1.52), (.13, -.08, 1.55), (.04, .28, .95)]), M['skin'], head, mesh)
        s.hull(S([(0, .34, .68), (.07, .26, .8), (-.07, .26, .8), (0, .2, 1.48), (.05, .14, 1.4), (-.05, .14, 1.4), (0, .46, .3)]), M['plate'], head, mesh)
        for sx in (1, -1):
            # brow wedge, eye, cheek armour, nostril
            s.hull(S([(sx*.14, .42, .34), (sx*.52, .3, .28), (sx*.48, .19, .7), (sx*.2, .28, .86), (sx*.44, .38, .5), (sx*.56, .42, -.08)]), M['plate'], head, mesh)
            s.hull(S([(sx*.455, .17, .46), (sx*.47, .06, .6), (sx*.46, .14, .76), (sx*.36, .13, .62), (sx*.5, .12, .6)]), M['eye'], head, mesh)
            s.hull(S([(sx*.48, .02, .08), (sx*.56, -.02, .42), (sx*.5, -.18, .2), (sx*.62, -.16, -.34), (sx*.4, .02, .5), (sx*.4, -.2, .42)]), M['plate'], head, mesh)
            s.hull(S([(sx*.1, .14, 1.4), (sx*.17, .09, 1.36), (sx*.12, .09, 1.5), (sx*.08, .08, 1.38)]), M['eye'], head, mesh)
        # mouth roof
        s.hull(both([(.28, -.1, .42), (.2, -.1, 1.1), (.08, -.09, 1.45), (.24, -.16, .4)]), M['mouth'], head, mesh)
        # lower jaw
        for sx in (1, -1):
            s.hull(S([(sx*.4, -.12, .2), (sx*.34, -.3, .26), (sx*.24, -.14, .24), (sx*.2, -.36, .95), (sx*.24, -.23, .95), (sx*.06, -.33, 1.42), (sx*.1, -.23, 1.4), (sx*.02, -.38, 1.2)]), M['skin'], jaw, mesh)
        s.hull(both([(.26, -.27, .35), (.17, -.28, 1.0), (.06, -.28, 1.36), (.2, -.34, .5)]), M['mouth'], jaw, mesh)
        s.hull(S([(0, -.33, 1.44), (.09, -.3, 1.34), (-.09, -.3, 1.34), (0, -.48, 1.18), (0, -.36, .95)]), M['plate'], jaw, mesh)
        if teeth:
            for sx in (1, -1):
                for i, z in enumerate((.6, .76, .92, 1.08, 1.24)):
                    x = .34 - .2 * (z - .5); s.cone(T(sx*x*.86, -.07, z), T(sx*x*.88, -.2 - (.03 if i % 2 else 0), z + .03), .032*k, M['tooth'], head, mesh, 4)
                    s.cone(T(sx*x*.7, -.27, z + .07), T(sx*x*.72, -.15, z + .09), .028*k, M['tooth'], jaw, mesh, 4)
                s.cone(T(sx*.17, -.04, 1.36), T(sx*.18, -.34, 1.38), .06*k, M['tooth'], head, mesh, 4)
                s.cone(T(sx*.12, -.3, 1.3), T(sx*.12, -.08, 1.34), .045*k, M['tooth'], jaw, mesh, 4)
        if tongue:
            s.loft([T(0, -.25, .4), T(0, -.22, .9), T(0, -.25, 1.3), T(0, -.21, 1.62)], [(.09*k, .03*k), (.1*k, .03*k), (.06*k, .025*k), (.035*k, .015*k)], jaw, M['mouth'], mesh, sides=5)
            for sx in (1, -1): s.cone(T(0, -.21, 1.6), T(sx*.09, -.18, 1.86), .026*k, M['mouth'], jaw, mesh, 4)
        for sx in (1, -1):
            if horns == 'swept':
                s.horn(T(sx*.3, .34, .14), T(sx*.56, .7, -.3), T(sx*.6, .72, -1.05), .13*k, M['horn'], head, mesh, ridge=.12, segs=7)
                s.horn(T(sx*.46, .1, .02), T(sx*.78, .2, -.3), T(sx*.82, .18, -.72), .075*k, M['horn'], head, mesh)
            elif horns == 'ram':
                s.loft([T(sx*.28, .36, .2), T(sx*.56, .66, -.14), T(sx*.82, .42, -.48), T(sx*.8, -.02, -.34), T(sx*.72, -.08, .12)], [.15*k, .13*k, .1*k, .07*k, .02*k], head, M['horn'], mesh, sides=6, per=3)
        return T

    def export(s):
        if not s.meshes: raise RuntimeError('empty')
        allp = np.concatenate([v([p for tri in tl for p, _ in tri]) for m in s.meshes.values() for tl in m.values()])
        mn, mx = allp.min(0), allp.max(0); lift = -mn[1]
        q = float(np.abs(allp + v(0, lift, 0)).max()) / 32000.0
        blob = bytearray(); metas = []; ntri = 0
        def put(b):
            while len(blob) % 4: blob.append(0)
            off = len(blob); blob.extend(b); return off
        for name, groups in s.meshes.items():
            uniq = {}; P = []; S = []; I = []; g = []
            for mn_, tl in groups.items():
                start = len(I)
                for tri in tl:
                    for p, sk in tri:
                        key = (tuple(int(round(x / q)) for x in p + v(0, lift, 0)), sk)
                        j = uniq.get(key)
                        if j is None: j = uniq[key] = len(P); P.append(key[0]); S.append(sk)
                        I.append(j)
                g.append([start, len(I) - start, s.mix[mn_]])
            ntri += len(I) // 3; i32 = len(P) > 65535
            metas.append({'name': s.key.title() + '_' + name, 'g': g, 'nv': len(P), 'ni': len(I), 'i32': i32,
                          'p': put(np.asarray(P, np.int16).tobytes()), 's': put(np.asarray(S, np.uint8).tobytes()),
                          'i': put(np.asarray(I, np.uint32 if i32 else np.uint16).tobytes())})
        r = lambda a: [round(float(x), 4) for x in a]
        head = {'key': s.key, 'q': q, 'mats': s.mats, 'meshes': metas,
                'bones': [{'n': b['n'], 'p': b['p'], 'h': r(b['h'] + v(0, lift, 0)), 't': r(b['t'] + v(0, lift, 0))} for b in s.bones],
                'bbox': [r(mn + v(0, lift, 0)), r(mx + v(0, lift, 0))]}
        head.update(getattr(s, 'extra', {}))
        if head.get('fx'):
            head['fx'] = [dict(f, p=r(v(f['p']) + v(0, lift, 0))) for f in head['fx']]
        hj = json.dumps(head, separators=(',', ':')).encode()
        while (4 + len(hj)) % 4: hj += b' '
        path = os.path.join(ROOT, 'models', s.key + '.bin')
        with open(path, 'wb') as f: f.write(struct.pack('<I', len(hj)) + hj + bytes(blob))
        print('%-10s tris %6d  bones %3d  %4d KB  bbox %s' % (s.key, ntri, len(s.bones), os.path.getsize(path) // 1024, np.round(mx - mn, 1)))
