"""All 118 Atomix, one look per element. python3 tools/roster.py [atomic numbers...]
Writes models/z<N>.bin and js/roster.js. Uranium, Francium, Americium and Seaborgium keep their own hand-built models."""
import sys, json, os, math
from roster_kit import *
from roster_biped import biped
from roster_beast import quad, dragon, raptor, bird, serpent
from roster_other import crawler, tentacled, blob, spirit, fairy, balloon, vortex, astrolabe, entity

PLANS = dict(biped=biped, quad=quad, dragon=dragon, raptor=raptor, bird=bird, serpent=serpent, crawler=crawler,
             tentacle=tentacled, blob=blob, spirit=spirit, fairy=fairy, balloon=balloon, vortex=vortex, astrolabe=astrolabe, entity=entity)
ROSTER = {}

def P(skin, plate, trim, glow, **kw): return dict(skin=skin, plate=plate, trim=trim, glow=glow, **kw)
def F(kind, bone, color, size=.25, n=24, r=.25, off=(0, 0, 0), t=.5, **kw): return (kind, bone, color, size, n, r, off, t, kw)

def E(z, name, plan, pal, o=None, atk=None, size=1.0, fl=0.0, fx=(), extra=None, mats=()):
    ROSTER[z] = dict(name=name, plan=plan, pal=pal, o=o or {}, atk=atk, size=size, fl=fl, fx=fx, extra=extra, mats=mats)

# ------------------------------------------------------------------ details used by single elements
def mem(col, a=.55, col2=None): return (('mem', col, a), ('mem2', col2 or col, a))

def orbit(n=8, R=1.5, k=.1, y=1.9, mat='glow', shape='shard', bone='Orbit1', tilt=.45):
    def f(m, o):
        m.bone(bone, 'Root', (0, y, 0), (0, y + .5, 0)); shards_orbit(m, bone, (0, y, 0), R, n, k, mat, 'Crystal', shape, tilt)
    return f

def both(*fs):
    def f(m, o):
        for g in fs: g(m, o)
    return f

def tail_of(m, bone): b = m.bones[m.ix[bone]]; return b['h'], b['t']

def rings2(m, o):        # oxygen: two turning rings
    for i, (R, n_) in enumerate(((1.25, (.25, 1, .15)), (.95, (1, .5, .2)))):
        bn = 'Orbit%d' % (i + 1); m.bone(bn, 'Root', (0, 1.8, 0), (0, 2.4, 0)); m.ring((0, 1.8, 0), n_, R, .06, 'trim' if i else 'glow', bn, 'Ring', seg=36, sides=5)

def horn_pair(col='trim', r=.1, h=.8):
    def f(m, o):
        b = m.bones[m.ix['Head']]; c = b['h'] + v(0, .42, 0)
        for s in (1, -1): m.horn(c + v(s*.2, 0, 0), c + v(s*.62, h*.4, -.05), c + v(s*.5, h, .26), r, col, 'Head', 'Horn', segs=8, ridge=.14)
    return f

def circuits(m, o):      # glowing traces across a plated body
    R = m.R
    for bn in ('Chest', 'Body', 'ArmL_L', 'ArmL_R', 'Shin_L', 'Shin_R'):
        if bn not in m.ix: continue
        h, t = tail_of(m, bn); z = .42 if bn == 'Chest' else .24
        p = lerp(h, t, .15) + v(0, 0, z)
        for i in range(5):
            q = p + (v(R.choice((-.16, .16)), 0, 0) if i % 2 else v(0, .14, 0))
            seg(m, p, q, .018, .018, 'glow', bn, 'Circuit', 4, bulge=1); m.gem(q, .032, 'glow2', bn, 'Circuit'); p = q

def wires(m, o):         # copper coils wound around the limbs and body
    for bn, r in (('ArmU_L', .24), ('ArmU_R', .24), ('ArmL_L', .26), ('ArmL_R', .26), ('Thigh_L', .28), ('Thigh_R', .28), ('Shin_L', .25), ('Shin_R', .25)):
        h, t = tail_of(m, bn)
        for i in range(3): m.ring(lerp(h, t, .25 + i*.25), t - h + v(.09, 0, .09), r, .017, 'glow' if i == 1 else 'trim', bn, 'Wire', seg=14, sides=4)

def fragments(m, o):     # carbon: black chips drifting around
    orbit(10, 1.35, .13, 2.0, 'skin', 'shard', 'Orbit1')(m, o); orbit(6, 1.05, .07, 2.7, 'glow', 'cube', 'Orbit2')(m, o)

def trefoil(bone, off, k=1.0, col='glow'):
    """radiation sign"""
    def f(m, o):
        h = m.bones[m.ix[bone]]['h'] + v(off)
        m.gem(h + v(0, 0, .02*k), .045*k, col, bone, 'Sign', d=Z)
        for i in range(3):
            a = math.pi/2 + TAU*i/3; pts = []
            for rr in (.075, .2):
                for da in (-.5, 0, .5): pts.append(h + v(math.cos(a + da)*rr*k, math.sin(a + da)*rr*k, 0)); pts.append(h + v(math.cos(a + da)*rr*k, math.sin(a + da)*rr*k, .035*k))
            m.hull(pts, col, bone, 'Sign')
    return f

def cracks(n=16, col='glow', bones=('Chest', 'Body', 'Root'), rad=.5):
    def f(m, o):
        R = m.R
        for i in range(n):
            bn = bones[i % len(bones)]; h, t = tail_of(m, bn); c = lerp(h, t, R.random()*.8)
            a = R.uniform(-1.1, 1.1); p = c + v(math.sin(a)*rad, R.uniform(-.1, .25), math.cos(a)*rad*.86)
            for j in range(2):
                q = p + v(R.uniform(-.14, .14), R.uniform(-.18, .1), R.uniform(-.03, .02)); seg(m, p, q, .028, .012, col, bn, 'Cracks', 4); p = q
    return f

def neon_body(m, o):     # neon: a figure drawn with glowing tubes
    m.bone('Root', None, (0, 1.4, 0)); m.bone('Body', 'Root', (0, 1.5, 0), (0, 2.0, 0)); m.bone('Chest', 'Body', (0, 2.05, 0), (0, 2.6, 0)); m.bone('Head', 'Chest', (0, 2.72, 0), (0, 2.8, .5))
    def tube(pts, bn, mat, r=.055): m.loft(pts, [r]*len(pts), bn, mat, 'Tube', sides=7, per=5)
    for s in (1, -1):
        tube([(0, 1.45, 0), (s*.42, 1.95, .12), (s*.62, 2.45, 0), (s*.3, 2.6, -.1), (0, 2.45, 0)], 'Chest', 'glow' if s > 0 else 'glow2')
        tube([(s*.04, 1.45, .05), (s*.3, 1.75, .26), (s*.16, 2.15, .32), (0, 2.1, .3)], 'Body', 'glow2' if s > 0 else 'glow', .04)
    for r, y, mat in ((.34, 2.98, 'glow'), (.2, 2.98, 'glow2')): m.ring((0, y, 0), Z, r, .045, mat, 'Head', 'Ring', seg=28, sides=6)
    eyes(m, (0, 3.0, .12), .12, .08, 'Head')
    for side, s in (('L', 1), ('R', -1)):
        a, b, c = v(s*.66, 2.45, 0), v(s*1.15, 2.0, .1), v(s*1.25, 1.45, .5)
        m.bone('ArmU_' + side, 'Chest', a, b); m.bone('ArmL_' + side, 'ArmU_' + side, b, c)
        tube([a, lerp(a, b, .5) + v(s*.12, 0, 0), b], 'ArmU_' + side, 'glow'); tube([b, lerp(b, c, .5) + v(s*.1, 0, -.1), c], 'ArmL_' + side, 'glow2')
        m.ring(c, (0, -.4, 1), .2, .035, 'glow', 'ArmL_' + side, 'Ring', seg=18, sides=5); m.gem(c, .08, 'glow2', 'ArmL_' + side, 'Hand')
        h, k, f = v(s*.18, 1.45, 0), v(s*.5, .9, .12), v(s*.42, .2, -.05)
        m.bone('Thigh_' + side, 'Root', h, k); m.bone('Shin_' + side, 'Thigh_' + side, k, f)
        tube([h, lerp(h, k, .5) + v(s*.1, 0, 0), k], 'Thigh_' + side, 'glow2'); tube([k, lerp(k, f, .5) + v(s*.08, 0, -.08), f, f + v(0, -.05, .35)], 'Shin_' + side, 'glow')
    for y in (1.62, 1.95, 2.28): m.ring((0, y, 0), Y, .14 + (y - 1.6)*.18, .02, 'trim', 'Body' if y < 2 else 'Chest', 'Clip', seg=16, sides=4)
    m.gem((0, 2.32, .02), (.14, .18, .12), 'glow2', 'Chest', 'Core')

PLANS['neon'] = neon_body

# ------------------------------------------------------------------ periods 1-3
E(1, 'Plasma wisp', 'spirit', P('#1668d8', '#4fc8ff', '#dff6ff', '#3fd8ff', fin=GLOSS), dict(face='core', arms=True, orbit='bolt', nshard=5, sk=.11, k=.9), 'cast', .66, .9,
  [F('flame', 'Body', '#49c8ff', .38, 40, .55), F('spark', 'Body', '#c8f4ff', .09, 26, .9)])
E(2, 'Golden balloon sprite', 'balloon', P('#f0b840', '#ffdd80', '#fff3c4', '#ffe27a', eye='#3a2a10', fin=dict(m=.55, r=.24)), {}, 'cast', .8, .55,
  [F('bubble', 'Body', '#ffe9a0', .16, 16, 1.2)])
E(3, 'Rose crystal pup', 'quad', P('#e2619c', '#ff9ccb', '#ffe0ee', '#ff5fb0', fin=GLOSS), dict(head='fox', height=1.0, len=.82, girth=.82, neck=.5, hk=1.22, tail='crystal', back='crystals', paw='claw'), 'charge', .74,
  fx=[F('spark', 'Chest', '#ff9ad2', .1, 20, .8)])
E(4, 'Gemshell beetle', 'crawler', P('#1f6b45', '#2fae6c', '#d9c57a', '#4dffa6', glow2='#b9ffd8', fin=GLOSS, pf=dict(m=.55, r=.16)), dict(kind='beetle', height=.78), 'charge', .9,
  fx=[F('mote', 'Abdomen', '#7dffbe', .09, 14, .9)])
E(5, 'Prism boron golem', 'biped', P('#4b2a78', '#7a45c8', '#c9a6ff', '#c05cff', fin=dict(m=.3, r=.3), pf=dict(m=.45, r=.2)), dict(torso='rock', head='crystal', shoulders='crystal', bulk=1.2, legs=.82, thick=1.25, rockfist=True), 'smash', 1.0,
  extra=orbit(6, 1.55, .12, 2.1, 'plate'))
E(6, 'Carbon shardling', 'biped', P('#17181d', '#2b2e38', '#8f98ad', '#e8f4ff', fin=dict(m=.6, r=.18), pf=dict(m=.7, r=.14)), dict(torso='rock', head='crystal', headmat='skin2', shoulders='crystal', bulk=.92, thick=.9, rockfist=True, hk=1.15), 'punch', .95,
  extra=fragments)
E(7, 'Frost mist wraith', 'spirit', P('#2c4f9e', '#5a86d8', '#bcd8ff', '#8fd8ff'), dict(face='hood', orbit='shard', nshard=7, sk=.08), 'cast', 1.0, .5,
  [F('mist', 'Body', '#a8d4ff', .8, 34, .9, (0, -.5, 0)), F('mist', 'Tail4', '#8fc0ff', .6, 18, .4)])
E(8, 'Oxygen gale spirit', 'spirit', P('#10a7b8', '#48dbe6', '#e6ffff', '#3ffff0', fin=GLOSS), dict(face='core', arms=True, orbit=None, k=.82), 'cast', .92, .65,
  [F('mote', 'Body', '#c8ffff', .1, 46, 1.6), F('mist', 'Tail3', '#9ff4f4', .5, 16, .4)], extra=rings2)
E(9, 'Fluorine fang fiend', 'quad', P('#355a12', '#8ddc1e', '#e4ff6a', '#aaff1e', dark='#15240a'), dict(head='beast', height=1.15, len=.9, girth=.9, neck=.5, hk=1.3, tail='spiky', back='spikes', clawmat='glow'), 'bite', .95,
  fx=[F('mist', 'Jaw', '#9bff2a', .38, 26, .25, (0, 0, .25)), F('drip', 'Jaw', '#c6ff4a', .08, 10, .14, (0, -.1, .15))])
E(10, 'Neon tube spirit', 'neon', P('#3a1020', '#ff5e9c', '#8a8fa8', '#ff6a1a', glow2='#ff3da8'), {}, 'punch', 1.0, .4,
  [F('spark', 'Chest', '#ffb070', .08, 22, .9)])
E(11, 'Sodium sparkburst', 'biped', P('#c98a12', '#ffc629', '#fff1a8', '#ffe63a', fin=dict(m=.45, r=.3)), dict(torso='rock', head='rock', shoulders='spike', bulk=.95, legs=.85, arms=1.05, rockfist=True, belly=1, hk=1.2), 'smash', .92,
  fx=[F('bolt', 'Chest', '#fff27a', .9, 6, .9), F('spark', 'Chest', '#ffd93a', .11, 40, 1.1)])
E(12, 'Magnesium warflame', 'biped', P('#8e99a8', '#dbe4ee', '#f4d27a', '#ffffff', fin=STEEL, pf=METAL), dict(head='greathelm', weapon='greatsword', cape='#e9e4da', bulk=1.08), 'slash', 1.02,
  fx=[F('flame', 'ArmU_L', '#f4f8ff', .34, 40, .2, (.1, .2, 0), 0), F('flame', 'ArmU_R', '#f4f8ff', .34, 40, .2, (-.1, .2, 0), 0)])
E(13, 'Aero alloy droid', 'biped', P('#9aa6b4', '#d5dde6', '#5f87c8', '#6fd6ff', fin=METAL, pf=dict(m=.9, r=.18)), dict(torso='mech', head='visor', shoulders='orb', bulk=.86, thick=.85, legs=1.08, wings='blade', span=2.3), 'punch', 1.0,
  fx=[F('flame', 'Chest', '#7fd8ff', .2, 20, .08, (.3, -.4, -.7), 0, v=[0, -1.5, -.4]), F('flame', 'Chest', '#7fd8ff', .2, 20, .08, (-.3, -.4, -.7), 0, v=[0, -1.5, -.4])])
E(14, 'Silicon circuit frame', 'biped', P('#1c2b3a', '#2f5f73', '#c8b06a', '#2affd0', fin=dict(m=.6, r=.3), pf=dict(m=.5, r=.2)), dict(torso='mech', head='crystal', shoulders='crystal', bulk=.98, core=True), 'punch', 1.0,
  extra=both(circuits, orbit(4, 1.35, .11, 2.2, 'plate', 'cube')))
E(15, 'Ghostfire skeleton', 'biped', P('#d8e2c8', '#7a8c5a', '#9fb36a', '#4dff5a', bone='#dfe8c8'), dict(torso='ribs', head='skull', shoulders='none', clawhands=True, thick=1.0, legs=1.02), 'claw', 1.0,
  fx=[F('flame', 'Chest', '#4cff5a', .42, 46, .45), F('flame', 'Head', '#7dff6a', .24, 24, .2, (0, .35, -.1), 0), F('flame', 'ArmL_L', '#4cff5a', .18, 14, .1), F('flame', 'ArmL_R', '#4cff5a', .18, 14, .1)])
E(16, 'Sulfur magma brute', 'biped', P('#8a720c', '#453812', '#ffd93a', '#ff6a08', fin=ROCK, pf=ROCK), dict(torso='rock', head='demon', shoulders='rock', bulk=1.35, legs=.78, thick=1.35, rockfist=True, hk=1.0), 'smash', 1.08,
  extra=cracks(30, 'glow', ('Chest', 'Body', 'Root'), .72), fx=[F('drip', 'Chest', '#ff8a1a', .11, 16, .55, (0, 0, .25)), F('smoke', 'Chest', '#5a5020', .5, 14, .4, (0, .6, -.2))])
E(17, 'Chlorine gas serpent', 'serpent', P('#1f7a34', '#c4e05a', '#e8ff9a', '#a6ff2a', fin=dict(m=.2, r=.35)), dict(back='spines'), 'bite', 1.0,
  fx=[F('mist', 'Jaw', '#b4f04a', .55, 34, .25, (0, 0, .35)), F('mist', 'Coil3', '#8fdc3a', .6, 12, .7)])
E(18, 'Argon veil ghost', 'spirit', P('#6a46b8', '#9b78e8', '#e0d0ff', '#c79aff'), dict(face='hood', orbit='orb', nshard=4, sk=.07), 'cast', 1.0, .55,
  [F('mote', 'Body', '#d8c0ff', .1, 30, 1.2)], mats=(('skin', '#7a55c8', .55), ('skin2', '#553a94', .5)) + mem('#9b78e8', .4))

# ------------------------------------------------------------------ period 4
E(19, 'Voltaic violet ape', 'biped', P('#5b2a9e', '#8c46d8', '#f0d0ff', '#d06aff'), dict(head='ape', torso='plate', shoulders='orb', arms=1.3, legs=.72, bulk=1.1, forearm=1.5, fist=1.45, tail=True, core=True), 'smash', .98,
  fx=[F('bolt', 'Chest', '#e29aff', .8, 5, .9), F('spark', 'Hand_L', '#f0b8ff', .12, 18, .35), F('spark', 'Hand_R', '#f0b8ff', .12, 18, .35)])
E(20, 'Bonewarden', 'biped', P('#e8e0c8', '#cfc4a2', '#8a7a58', '#8fe8ff', bone='#efe8d4'), dict(torso='ribs', head='skull', shoulders='pauldron', weapon='maul', wk=1.12, limbmat='bone', crown=None, shk=1.15), 'smash', 1.02,
  extra=horn_pair('bone', .09, .55))
E(21, 'Scandium jet drake', 'dragon', P('#2f63b8', '#8fbcf0', '#d9ecff', '#4fd8ff', fin=dict(m=.75, r=.28), pf=METAL), dict(wings='panel', span=3.0, tailtip='blade', core=True), 'breath', 1.05,
  fx=[F('flame', 'Chest', '#5fd0ff', .24, 18, .08, (.35, .1, -.5), 0, v=[0, 0, -1.6]), F('flame', 'Chest', '#5fd0ff', .24, 18, .08, (-.35, .1, -.5), 0, v=[0, 0, -1.6])])
E(22, 'Titanium colossus', 'biped', P('#7f8a96', '#c4ced8', '#e8eef4', '#7fd0ff', fin=METAL, pf=dict(m=.9, r=.24)), dict(head='greathelm', bulk=1.42, thick=1.35, legs=.92, shk=1.3, shield=1.35, fist=1.3), 'smash', 1.15)

def vanad(m, o):
    for i, col in enumerate(('#e0485a', '#e8a53a', '#44c98a', '#4a8ae8', '#a05ae0')): m.mat('v%d' % i, col, 'armor', **METAL)
    for i in range(7):
        u = i/6; z = -.85 + 1.75*u
        m.plate((0, 1.87 + .09*math.sin(u*3), z), (0, 1, 0), (0, .2, -1), .48, .66, .1, 'v%d' % (i % 5), 'Root' if u < .3 else 'Body' if u < .6 else 'Chest', 'BackPlate', 'point', lift=.07)
        for s in (1, -1): m.plate((s*.43, 1.52, z), (s, .2, 0), (0, -.2, -1), .44, .4, .06, 'v%d' % ((i + 2) % 5), 'Root' if u < .3 else 'Body' if u < .6 else 'Chest', 'ArmorPlate', 'shield')
E(23, 'Vanadium shiftbeast', 'quad', P('#3a3f52', '#6a708a', '#c8cce0', '#7affd8', fin=METAL), dict(head='beast', height=1.45, girth=1.05, tail='blade', legplates=True, metaljoints=True), 'charge', 1.05, extra=vanad)
E(24, 'Mirror knight', 'biped', P('#b8c4d0', '#eef4fa', '#c8d4e0', '#9fe8ff', fin=dict(m=.96, r=.08), pf=dict(m=.97, r=.06)), dict(head='helm', weapon='glowsword', shield=1.0, cape='#3a4a66'), 'slash', 1.0)
E(25, 'Manganese crag beast', 'quad', P('#3a2440', '#5a3466', '#8a5a9a', '#d04aff', fin=ROCK, pf=ROCK), dict(head='bear', height=1.3, girth=1.35, chest=1.15, neck=.42, legt=1.45, back='crystals', tail='crystal', mane=None, horns=True, hornmat='glow'), 'charge', 1.1)
E(26, 'Rustforged golem', 'biped', P('#7a3a1c', '#a8552a', '#3f3a38', '#ff8a1a', fin=dict(m=.55, r=.7), pf=dict(m=.65, r=.55)), dict(head='visor', torso='mech', shoulders='pauldron', bulk=1.35, thick=1.4, legs=.82, forearm=1.45, fist=1.5, shk=1.2), 'smash', 1.12,
  fx=[F('smoke', 'Chest', '#4a3a32', .42, 14, .15, (.4, .4, -.5), 0), F('spark', 'Chest', '#ff9a3a', .08, 16, .3, (0, 0, .4))])
E(27, 'Cobalt claw wolf', 'quad', P('#1c3f9e', '#3a6ae0', '#cfe0ff', '#3ab8ff', fin=dict(m=.35, r=.4), pf=METAL), dict(head='wolf', height=1.5, girth=.95, chest=1.12, mane='plate', armor=True, tail='bushy', clawmat='glow', legplates=True), 'claw', 1.02,
  fx=[F('flame', 'FF_L', '#3ab8ff', .17, 14, .12, (0, 0, .1)), F('flame', 'FF_R', '#3ab8ff', .17, 14, .12, (0, 0, .1))])
E(28, 'Nickel clockspider', 'crawler', P('#8a94a0', '#cdd6de', '#f4e6b0', '#8affc0', fin=METAL, pf=dict(m=.95, r=.15)), dict(kind='spider', height=1.15, knee=.78, legglow=True, tipmat='plate'), 'stab', 1.02)
E(29, 'Bronzewire warrior', 'biped', P('#8a4a22', '#c4763a', '#f0b070', '#3affd0', fin=METAL, pf=dict(m=.85, r=.34)), dict(head='helm', weapon='sword', shield=.85, cape='#1f5a50', bulk=1.02), 'slash', 1.0, extra=wires)
E(30, 'Zinc shellguard', 'quad', P('#6f8290', '#b4c6d2', '#e4f0f6', '#6fe8ff', fin=STEEL, pf=METAL), dict(head='turtle', hk=1.15, height=.82, len=.95, girth=1.25, chest=1.05, neck=.6, neckang=.45, legt=1.45, shell=True, tail='stub', paw='claw'), 'charge', 1.0)
E(31, 'Gallium shifter', 'blob', P('#9aa8bc', '#c8d4e8', '#eef4ff', '#8ab8ff', fin=dict(m=.95, r=.08)), dict(kind='slime', girth=1.0, tall=.95), 'slam', .95, fx=[F('drip', 'Top', '#c8dcff', .1, 12, .7)])
E(32, 'Germanium cyber hound', 'quad', P('#2c1c4a', '#55348c', '#b89aff', '#c24aff', fin=dict(m=.5, r=.3), pf=METAL), dict(head='panther', height=1.42, girth=.92, armor=True, marks=True, back='crystals', tail='blade', metaljoints=True), 'claw', 1.0,
  fx=[F('spark', 'Chest', '#d79aff', .08, 18, .8)])
E(33, 'Arsenic bone raven', 'bird', P('#1f4a30', '#2f7048', '#a8c85a', '#8aff4a', bone='#cfd8b8'), dict(kind='skeletal', crest=True, span=2.6), 'dive', 1.0, .35,
  [F('smoke', 'Body', '#35602a', .55, 26, .55), F('smoke', 'Tail2', '#2c5024', .5, 14, .3)])
E(34, 'Selenium ember phoenix', 'bird', P('#8a1220', '#e0303a', '#ffb05a', '#ff5a3a'), dict(kind='flame', crest=True, plumes=True, wingfire='#ff4a3a', span=3.0), 'dive', 1.05, .45,
  fx=[F('flame', 'Tail3', '#ff5a3a', .34, 26, .25)])
E(35, 'Bromine sludge maw', 'blob', P('#5a140c', '#8a2a14', '#c0502a', '#ff5a1a', fin=dict(m=.2, r=.12)), dict(kind='slime', girth=1.12, tall=1.02, spikes=False), 'slam', 1.05,
  fx=[F('drip', 'Top', '#a82a14', .13, 22, .8), F('smoke', 'Top', '#6a2414', .5, 12, .4, (0, .4, 0))], extra=horn_pair('plate', .11, .6) if False else None)
E(36, 'Krypton void drifter', 'spirit', P('#101c52', '#243c8c', '#7f9ae0', '#6ac8ff', fin=GLOSS), dict(face='hood', orbit='orb', nshard=9, sk=.085), 'cast', 1.02, .55,
  [F('mote', 'Body', '#b8d8ff', .09, 40, 1.6)])

# ------------------------------------------------------------------ period 5
E(37, 'Rubidium storm lynx', 'quad', P('#5a1248', '#a82a78', '#ffb0e0', '#ff3ab8'), dict(head='panther', height=1.35, girth=.95, mane='plate', back='bristle', tail='spiky', clawmat='glow', marks=True), 'claw', 1.0,
  fx=[F('bolt', 'FF_L', '#ff7ad0', .5, 3, .35), F('bolt', 'FF_R', '#ff7ad0', .5, 3, .35), F('spark', 'Chest', '#ff8ad8', .1, 24, .9)])
E(38, 'Strontium flame wyrm', 'dragon', P('#7a0e14', '#c41f26', '#ffb02a', '#ff3a1a'), dict(wings='membrane', wingmem='plate', span=3.1, horns='swept'), 'breath', 1.08,
  fx=[F('flame', 'W2_L', '#ff3a1a', .36, 34, .5), F('flame', 'W2_R', '#ff3a1a', .36, 34, .5), F('flame', 'W3_L', '#ff7a1a', .28, 18, .4), F('flame', 'W3_R', '#ff7a1a', .28, 18, .4)])
E(39, 'Yttrium shard seraph', 'spirit', P('#e8f0ff', '#8ab8ff', '#f4d88a', '#5ab8ff', fin=GLOSS), dict(face='core', arms=True, orbit='shard', nshard=10, sk=.14, smat='glow', k=.85), 'cast', .95, .6,
  [F('mote', 'Body', '#d8ecff', .1, 34, 1.5)])
E(40, 'Zircon warhorn rhino', 'quad', P('#7c8794', '#cdd8e4', '#e8c87a', '#9fe8ff', fin=STEEL, pf=METAL), dict(head='rhino', height=1.35, girth=1.4, chest=1.15, neck=.38, neckang=.3, legt=1.6, armor=True, legplates=True, tail='tuft', hk=1.25, look=-.05), 'charge', 1.15)
E(41, 'Niobium bulwark', 'biped', P('#1f3a78', '#3f6ad0', '#c8d8f8', '#4ae0ff', fin=STEEL, pf=METAL), dict(head='greathelm', shield=1.75, weapon='sword', bulk=1.15, thick=1.15, cape='#14204a'), 'slash', 1.05)
E(42, 'Molybdenum war bull', 'quad', P('#23262e', '#474d5a', '#98a0b0', '#ff5a2a', fin=METAL, pf=dict(m=.85, r=.3)), dict(head='bull', height=1.35, girth=1.35, chest=1.3, neck=.42, neckang=.25, legt=1.55, armor=True, legplates=True, tail='tuft', paw='hoof', hk=1.2, hornmat='glow'), 'charge', 1.12,
  fx=[F('smoke', 'Head', '#8a8a92', .3, 12, .06, (.1, -.1, .9), 0, v=[.2, 0, .6]), F('smoke', 'Head', '#8a8a92', .3, 12, .06, (-.1, -.1, .9), 0, v=[-.2, 0, .6])])
E(43, 'Technetium core unit', 'biped', P('#2c3038', '#555d6a', '#e0c83a', '#7aff2a', fin=METAL), dict(torso='mech', head='visor', shoulders='orb', bulk=1.05, core=True), 'punch', 1.0,
  extra=both(trefoil('Chest', (0, .42, .56), .75), orbit(3, 1.25, .1, 2.3, 'glow', 'orb')), fx=[F('bolt', 'Chest', '#b4ff4a', .5, 4, .3, (0, .3, .5))])
E(44, 'Ruthenium night panther', 'quad', P('#14151c', '#2a2d3a', '#d8dee8', '#e8f4ff', fin=dict(m=.75, r=.28)), dict(head='panther', height=1.3, len=1.12, girth=.9, marks=True, tail='thin'), 'claw', 1.0)
E(45, 'Rhodium mirror lion', 'quad', P('#d8e0ea', '#f4f8fc', '#c8d0dc', '#7fd8ff', fin=dict(m=.92, r=.12), pf=dict(m=.95, r=.08)), dict(head='lion', height=1.5, girth=1.05, chest=1.18, mane='plate', tail='tuft', hk=1.18, legplates=True), 'claw', 1.05)
E(46, 'Palladium gear owl', 'bird', P('#8e98a6', '#cfd8e2', '#e6c36a', '#ffd23a', fin=METAL, pf=dict(m=.9, r=.2)), dict(kind='owl', span=2.7, girth=1.18), 'dive', .98, .35)
E(47, 'Silver gleam fox', 'quad', P('#b8c4d4', '#f0f5fc', '#8a9ab0', '#bfe8ff', fin=dict(m=.8, r=.24), pf=dict(m=.9, r=.14)), dict(head='fox', height=1.25, len=.95, girth=.82, tail='bushy', mane='plate', earin='glow'), 'claw', .95,
  fx=[F('mote', 'Tail4', '#eaf6ff', .08, 30, .6)])
E(48, 'Cadmium venom crab', 'crawler', P('#b8500c', '#f07a14', '#ffd23a', '#d8ff1a', fin=dict(m=.2, r=.4), pf=dict(m=.3, r=.3)), dict(kind='crab', height=.82), 'pincer', 1.0,
  fx=[F('drip', 'ArmL_L', '#d8ff2a', .08, 10, .2, (.1, -.1, .5)), F('drip', 'ArmL_R', '#d8ff2a', .08, 10, .2, (-.1, -.1, .5))])
E(49, 'Indium stretch drop', 'blob', P('#3a7ae0', '#7ab0ff', '#d8e8ff', '#bfe0ff', eye='#0c1c44', fin=dict(m=.85, r=.1)), dict(kind='droplet', girth=.95), 'slam', .85, fx=[F('drip', 'Mid', '#7ab0ff', .09, 8, .6)])
E(50, 'Little tin knight', 'biped', P('#8b939c', '#b8c0c8', '#c8a86a', '#ffd27a', fin=METAL, pf=dict(m=.85, r=.34)), dict(head='helm', weapon='sword', shield=.85, legs=.68, arms=.82, bulk=1.05, hk=1.45, wk=.8, cape='#8a2a30'), 'slash', .78)
E(51, 'Antimony shard magus', 'biped', P('#2c1450', '#4c247c', '#d0a8ff', '#c05aff', fin=dict(m=.2, r=.6)), dict(torso='robe', head='wizard', shoulders='crystal', weapon='staff', thick=.9, beardmat='plate'), 'cast', 1.0, .15,
  extra=orbit(9, 1.4, .13, 2.0, 'glow'))
E(52, 'Tellurium star-eater', 'tentacle', P('#12131a', '#8d94a8', '#e8ecf4', '#aef4ff', fin=dict(m=.6, r=.25), pf=METAL), dict(kind='alien', n=7, height=1.75), 'whip', 1.02, .25)
E(53, 'Iodine vapor fiend', 'spirit', P('#3a0f5a', '#6a22a0', '#c88aff', '#b83aff'), dict(face='hood', hood=False, orbit=None, k=1.15), 'claw', 1.05, .4,
  [F('smoke', 'Body', '#7a22b8', .9, 40, .7, (0, .2, -.2)), F('smoke', 'Head', '#8a32c8', .5, 18, .3, (0, .4, -.1), 0)], extra=horn_pair('trim', .1, .7))
E(54, 'Xenon nebula dragon', 'dragon', P('#163a9e', '#3f7ae8', '#cfe4ff', '#5ac8ff', fin=GLOSS), dict(wings='gas', wingmem='mem', span=3.3, horns='swept', tailtip='crystal', back='crystals'), 'breath', 1.12,
  mats=mem('#5aa8ff', .45), fx=[F('mist', 'W2_L', '#5ab4ff', .7, 24, .8), F('mist', 'W2_R', '#5ab4ff', .7, 24, .8), F('mote', 'Chest', '#c8e8ff', .09, 30, 1.6)])

# ------------------------------------------------------------------ period 6
E(55, 'Caesium shockslime', 'blob', P('#d89a0c', '#ffc62a', '#fff0a0', '#2aa8ff', eye='#3ac8ff', fin=dict(m=.6, r=.14)), dict(kind='slime', girth=1.08, tall=.88), 'slam', 1.0,
  fx=[F('bolt', 'Mid', '#4ac0ff', .8, 6, 1.0), F('spark', 'Mid', '#8ad8ff', .1, 30, 1.1)])
E(56, 'Barium stoneguard', 'biped', P('#4a6a48', '#6f9466', '#b8d89a', '#5aff7a', fin=ROCK, pf=ROCK), dict(torso='rock', head='rock', shoulders='rock', bulk=1.45, thick=1.45, legs=.82, rockfist=True, shield=1.2), 'smash', 1.18,
  extra=cracks(8), fx=[F('mote', 'Chest', '#8aff9a', .1, 16, 1.3)])
E(57, 'Lanthanum sunstag', 'quad', P('#c8922a', '#f0c45a', '#fff0c0', '#ffd84a', fin=dict(m=.6, r=.3)), dict(head='deer', height=1.75, len=.95, girth=.82, neck=.9, neckang=.9, legt=.8, paw='hoof', tail='tuft', mane='plate', hk=1.1, hornmat='glow'), 'charge', 1.08,
  fx=[F('mote', 'Head', '#ffe88a', .1, 26, .9, (0, .9, -.1), 0)])
E(58, 'Cerium forge phoenix', 'bird', P('#8a3208', '#e06a14', '#ffc04a', '#ffae1a', fin=METAL, pf=dict(m=.85, r=.24)), dict(kind='mech', crest=True, plumes=True, span=2.9, jet='#ff8a1a'), 'dive', 1.05, .45,
  fx=[F('flame', 'Tail3', '#ff8a1a', .3, 22, .2)])
E(59, 'Praseodymium emerald drake', 'dragon', P('#0f5a36', '#2fb46a', '#d8f0a0', '#5affb0', fin=dict(m=.45, r=.2), pf=dict(m=.55, r=.12)), dict(wings='crystal', wingmem='plate', span=3.0, back='crystals', tailtip='crystal', horns='ram'), 'breath', 1.06)
E(60, 'Neodymium magnet golem', 'biped', P('#3a1f5a', '#6a3a9a', '#c8ccd8', '#d46aff', fin=dict(m=.7, r=.35), pf=METAL), dict(torso='mech', head='crystal', shoulders='orb', bulk=1.25, thick=1.2, forearm=1.5, fist=1.45, legs=.85), 'smash', 1.08,
  extra=both(orbit(6, 1.6, .15, 2.2, 'trim', 'cube'), orbit(5, 1.25, .1, 1.2, 'plate', 'slab', 'Orbit2')), fx=[F('bolt', 'Chest', '#d88aff', .7, 4, 1.0)])
E(61, 'Promethium pale ghost', 'spirit', P('#5a5266', '#8a8098', '#ffd0ea', '#ff4ab0'), dict(face='hood', orbit=None), 'cast', 1.0, .6,
  [F('mist', 'Body', '#ff7ac8', .45, 20, .35, (0, 0, .2)), F('mote', 'Body', '#ffb0dc', .1, 24, 1.1)], extra=trefoil('Body', (0, .3, .66), .55),
  mats=(('skin', '#7a708a', .7),) + mem('#8a8098', .45))
E(62, 'Samarium magnet samurai', 'biped', P('#1a2c66', '#2f55b8', '#c8d0e8', '#4ab8ff', fin=STEEL, pf=METAL), dict(head='greathelm', weapon='katana', dual=True, bulk=1.0, shk=1.2, cape=None), 'slash', 1.0,
  extra=both(horn_pair('trim', .07, .7), orbit(4, 1.3, .13, 2.0, 'glow', 'shard')))
E(63, 'Europium glimmer fairy', 'fairy', P('#c8283c', '#2a4ae8', '#ffd8a0', '#ff3a5a', glow2='#4a8aff'), {}, 'cast', .72, .8,
  [F('mote', 'W1_L', '#ff7a8a', .09, 22, .8), F('mote', 'W1_R', '#7aa0ff', .09, 22, .8)], mats=mem('#ff3a5a', .5, '#3a6aff'))
E(64, 'Gadolinium ring warden', 'biped', P('#77808e', '#c4ced8', '#e8f0f8', '#5ad8ff', fin=METAL, pf=dict(m=.95, r=.14)), dict(head='visor', torso='plate', shoulders='orb', bulk=1.32, thick=1.25, shield=1.1, halo=True), 'smash', 1.14,
  extra=both(lambda m, o: (m.bone('Orbit1', 'Root', (0, 2.0, 0), (0, 2.5, 0)), m.ring((0, 2.0, 0), (.2, 1, .25), 1.5, .075, 'trim', 'Orbit1', 'Ring', seg=40, sides=5)),
             lambda m, o: (m.bone('Orbit3', 'Root', (0, 1.2, 0), (0, 1.7, 0)), m.ring((0, 1.2, 0), (-.25, 1, -.2), 1.15, .055, 'plate', 'Orbit3', 'Ring', seg=36, sides=5))))
E(65, 'Terbium hornet drone', 'crawler', P('#14421c', '#35b848', '#d8ffb0', '#4aff5a', fin=METAL, pf=dict(m=.7, r=.2)), dict(kind='insect', height=1.25), 'stab', .92, .5,
  mats=mem('#8aff9a', .4))
E(66, 'Dysprosium spike wolf', 'quad', P('#1c1e26', '#3a3f4e', '#9aa4b8', '#5affe8', fin=METAL), dict(head='wolf', height=1.48, girth=1.0, chest=1.12, back='spikes', mane='plate', tail='spiky', legplates=True, metaljoints=True), 'claw', 1.04,
  fx=[F('bolt', 'Chest', '#7afff0', .6, 3, .8, (0, .5, -.3))])
E(67, 'Holmium arcane lion', 'quad', P('#b87a1a', '#f0b83a', '#fff0b0', '#ff5ae0', fin=dict(m=.4, r=.4)), dict(head='lion', height=1.45, girth=1.08, chest=1.2, mane='glow', tail='tuft', hk=1.22), 'claw', 1.08,
  fx=[F('flame', 'Neck', '#ffb83a', .3, 30, .55), F('mote', 'Head', '#ff8ae8', .1, 24, .9)])
E(68, 'Erbium crystal butterfly', 'fairy', P('#8a2a68', '#e05aa8', '#ffe0f0', '#ff5ac0', glow2='#ffc0e8'), dict(kind='butterfly'), 'cast', .86, .75,
  [F('mote', 'W1_L', '#ffa8dc', .09, 20, .9), F('mote', 'W1_R', '#ffa8dc', .09, 20, .9)], mats=mem('#ff6ac0', .52, '#c85aff'))
E(69, 'Thulium frost imp', 'spirit', P('#3f9ae8', '#a8e0ff', '#ffffff', '#7ae8ff', fin=GLOSS), dict(face='core', arms=True, orbit='shard', nshard=4, sk=.1, k=.75), 'cast', .64, .65,
  [F('mist', 'Tail3', '#c8f0ff', .4, 18, .3), F('mote', 'Body', '#9ae4ff', .07, 16, 1.1)], extra=lambda m, o: (cluster(m, (0, 2.45, -.05), (0, 1, -.3), 6, .7, .11, 'plate', 'Head', 'HeadCrystal', .8), cluster(m, m.bones[m.ix['Tail6']]['h'], (0, -.3, -1), 4, .45, .08, 'glow', 'Tail6', 'TailCrystal', .7)))

def gears(m, o):
    def gear(bn, c, n_, R, k):
        m.bone(bn, 'Chest', c, v(c) + nz(v(n_))*.5); s_, u_, f_ = basis(n_); c = v(c)
        m.ring(c, n_, R, R*.16, 'trim', bn, 'Ring', seg=20, sides=4); m.gem(c, R*.22, 'glow', bn, 'Ring')
        for i in range(12):
            a = TAU*i/12; d = s_*math.cos(a) + u_*math.sin(a); t = s_*-math.sin(a) + u_*math.cos(a)
            m.box(c + d*R*1.22, (k, k, k*.8), 'trim', bn, 'Ring', R=np.column_stack([t, d, f_]))
        for i in range(4):
            a = TAU*i/4; seg(m, c, c + (s_*math.cos(a) + u_*math.sin(a))*R, R*.07, R*.07, 'plate', bn, 'Ring', 4, bulge=1)
    gear('Orbit1', (0, 2.78, -.7), (0, .1, -1), .55, .08); gear('Orbit2', (.66, 3.2, -.66), (.1, 0, -1), .3, .05); gear('Orbit3', (-.64, 2.2, -.66), (-.1, 0, -1), .34, .055)
E(70, 'Ytterbium clockwork', 'biped', P('#7a5418', '#c8942a', '#ffe08a', '#ffc84a', fin=METAL, pf=dict(m=.9, r=.26)), dict(torso='mech', head='visor', shoulders='orb', bulk=.98, core=True), 'punch', 1.0, extra=gears)
E(71, 'Lutetium crystal king', 'biped', P('#3a1668', '#6a2eb0', '#e8c46a', '#c45aff', fin=dict(m=.3, r=.35), pf=dict(m=.5, r=.14)), dict(torso='robe', head='king', crown='trim', crownn=9, shoulders='crystal', weapon='staff', cape='#4a1478', beardmat='plate'), 'cast', 1.08,
  extra=orbit(6, 1.55, .12, 1.7, 'plate'))
E(72, 'Hafnium ironrex', 'raptor', P('#3c424e', '#8d97a8', '#d0d8e4', '#ff9a2a', fin=METAL, pf=dict(m=.85, r=.3)), dict(height=1.6, girth=1.12, hk=.88), 'bite', 1.12)
E(73, 'Tantalum bastion', 'biped', P('#6a6660', '#8e887c', '#4a5260', '#6ad8ff', fin=ROCK, pf=dict(m=.2, r=.75)), dict(torso='rock', head='helm', shoulders='pauldron', bulk=1.6, thick=1.55, legs=.7, shk=1.55, shield=1.6, rockfist=True), 'smash', 1.2,
  extra=lambda m, o: [ (m.box((x, 3.0 - abs(x)*.12, -.2), (.14, .2 + (.1 if i % 2 == 0 else 0), .16), 'skin', 'Chest', 'Battlement', bevel=.18), m.gem((x, 3.03 - abs(x)*.12, -.02), .045, 'glow', 'Chest', 'Battlement', d=Z)) for i, x in enumerate((-1.0, -.68, .68, 1.0)) ])
E(74, 'Tungsten forge golem', 'biped', P('#23272f', '#3d4450', '#8a93a4', '#fff2d8', fin=dict(m=.8, r=.42), pf=METAL), dict(head='visor', torso='mech', bulk=1.5, thick=1.5, legs=.75, forearm=1.65, fist=1.9, arms=1.08, shk=1.35), 'smash', 1.2,
  extra=lambda m, o: [ (m.ring(lerp(*tail_of(m, 'ArmL_' + s), .9), tail_of(m, 'ArmL_' + s)[1] - tail_of(m, 'ArmL_' + s)[0], .34, .06, 'glow', 'ArmL_' + s, 'Ring', seg=16, sides=5)) for s in 'LR' ],
  fx=[F('flame', 'Hand_L', '#ffd8a0', .3, 24, .24), F('flame', 'Hand_R', '#ffd8a0', .3, 24, .24)])
E(75, 'Rhenium jet raptor', 'bird', P('#7c8694', '#cfd8e2', '#e8edf4', '#ff2a2a', fin=METAL, pf=dict(m=.92, r=.18)), dict(kind='mech', span=3.2, jet='#ff3a2a', hk=1.05), 'dive', 1.08, .5)
E(76, 'Osmium densehide', 'quad', P('#0e1a3a', '#1c3468', '#7a94c8', '#4a8aff', fin=dict(m=.8, r=.3), pf=dict(m=.85, r=.22)), dict(head='bear', height=1.15, len=1.05, girth=1.6, chest=1.3, neck=.34, neckang=.3, legt=2.0, armor=True, legplates=True, back='plates', tail='stub', hk=1.3), 'charge', 1.2)

def iris(m, o):
    cols = ('#ff5a7a', '#ffaa3a', '#f4f04a', '#4aff9a', '#4ac8ff', '#a86aff')
    for i, c in enumerate(cols): m.mat('i%d' % i, c, 'armor', m=.7, r=.14)
    bones = ['Root', 'Coil1', 'Coil2', 'Coil3', 'Coil4', 'Coil5']
    for n, name in enumerate(list(m.meshes)):
        if 'Plate' not in name: continue
        g = m.meshes[name]; tris = [t for k in list(g) if k in ('plate', 'skin2') for t in g.pop(k)]
        for j, t in enumerate(tris):
            mid = (t[0][0] + t[1][0] + t[2][0])/3; g.setdefault('i%d' % (int((mid[0]*1.6 + mid[1]*2.2 + mid[2]*1.3 + 40)) % 6), []).append(t)
E(77, 'Iridium prism serpent', 'serpent', P('#2c3458', '#8a9ad8', '#e8f0ff', '#8af4ff', fin=dict(m=.85, r=.14)), dict(back='crystals', girth=1.02), 'bite', 1.04, extra=iris,
  fx=[F('mote', 'Neck2', '#e8f4ff', .09, 30, 1.3)])
E(78, 'Platinum crown wyrm', 'dragon', P('#c8d0dc', '#f2f6fb', '#e8dca8', '#bfe8ff', fin=dict(m=.9, r=.16), pf=dict(m=.95, r=.08)), dict(wings='feather', wingmem='mem', span=3.2, crown=True, horns='ram'), 'breath', 1.12,
  mats=mem('#dce6f4', .95), fx=[F('mote', 'Chest', '#ffe7a8', .08, 18, 1.6)])
E(79, 'Aurum sovereign', 'biped', P('#a86e0e', '#f0b81e', '#ffe58a', '#ff3a4a', glow2='#3ad8ff', fin=dict(m=.95, r=.18), pf=dict(m=.97, r=.12)), dict(torso='plate', head='king', crown='trim', crownn=9, cape='#f0b81e', weapon='sword', bulk=1.12, beardmat='trim'), 'slash', 1.08,
  fx=[F('drip', 'Cape1', '#ffcf3a', .09, 18, .6), F('mote', 'Chest', '#ffe08a', .08, 20, 1.3)])
E(80, 'Quicksilver mimic', 'blob', P('#aab4c2', '#dde4ee', '#ffffff', '#ff5a6a', fin=dict(m=1.0, r=.04)), dict(kind='slime', girth=.86, tall=1.22, spikes=False), 'slam', 1.0,
  fx=[F('drip', 'Top', '#e4ecf8', .11, 18, .75), F('drip', 'ArmL_L', '#e4ecf8', .09, 8, .15), F('drip', 'ArmL_R', '#e4ecf8', .09, 8, .15)])
E(81, 'Thallium mire lurker', 'quad', P('#2f4a22', '#4f6a2a', '#8a9a48', '#7aff1a', fin=dict(m=.1, r=.5)), dict(head='beast', height=.9, len=1.15, girth=1.15, neck=.4, neckang=.3, legt=1.25, back='bristle', marks=True, tail='thin', hk=1.28), 'bite', 1.02,
  fx=[F('bubble', 'Body', '#9aff3a', .14, 18, .9, (0, -.2, 0)), F('drip', 'Jaw', '#8aff2a', .09, 12, .2, (0, -.1, .3))])
E(82, 'Leadbelly golem', 'biped', P('#4a4e56', '#6a707a', '#8c929c', '#9ab4d8', fin=dict(m=.6, r=.6), pf=dict(m=.65, r=.5)), dict(torso='plate', head='helm', shoulders='rock', bulk=1.55, thick=1.55, legs=.62, arms=.92, fist=1.5, hk=.95), 'smash', 1.1,
  extra=lambda m, o: (m.rock((0, 1.5, .18), (.62, .5, .48), 'skin', 'Body', 'Belly', n=30, jit=.03), [m.gem((x*.3, 1.45 + y*.22, .66 - abs(x)*.08), .045, 'trim', 'Body', 'Rivet', d=Z) for x in (-1, 0, 1) for y in (-1, 1)]))

def stairs(m, o):
    cols = ('#e85a9a', '#f0b84a', '#5ad8a0', '#4a9af0', '#9a6ae8')
    for i, c in enumerate(cols): m.mat('b%d' % i, c, 'armor', m=.85, r=.16)
    def steps(bn, c, w, n, up=1):
        c = v(c)
        for i in range(n):
            s = w*(1 - i/(n + .6)); y = i*w*.34*up; t = w*.17; th = w*.17
            for dx, dz, hx, hz in ((0, 1, s, th), (0, -1, s, th), (1, 0, th, s), (-1, 0, th, s)):
                m.box(c + v(dx*(s - th), y, dz*(s - th)), (hx, t, hz), 'b%d' % ((i + len(bn)) % 5), bn, 'Stairs', bevel=.12)
    for s, side in ((1, 'L'), (-1, 'R')):
        steps('ArmU_' + side, (s*.78, 2.62, 0), .36, 4); steps('ArmL_' + side, (s*.98, 1.55, .08), .24, 3); steps('Shin_' + side, (s*.38, .6, 0), .2, 3)
    steps('Head', (0, 3.3, .02), .3, 4); steps('Chest', (0, 2.35, -.5), .42, 4)
E(83, 'Bismuth stairstep', 'biped', P('#5a4a72', '#8a6ab8', '#e0d0a0', '#7affe8', fin=dict(m=.9, r=.18), pf=dict(m=.9, r=.14)), dict(torso='mech', head='crystal', shoulders='none', bulk=1.1, thick=1.15), 'punch', 1.02, extra=stairs)
E(84, 'Polonium widow', 'crawler', P('#0e0c12', '#24202c', '#6a5a78', '#ff1f2a', fin=dict(m=.4, r=.25)), dict(kind='spider', height=1.2, knee=.86, girth=1.05, legglow=True), 'stab', 1.02,
  extra=trefoil('Abdomen', (0, .9, -.7), 1.1), fx=[F('smoke', 'Abdomen', '#4a1018', .4, 16, .5, (0, .4, -.6))])
E(85, 'Astatine shade stalker', 'biped', P('#0d0a18', '#1c1532', '#6a4aa0', '#b83aff'), dict(torso='rock', head='assassin', shoulders='crystal', clawhands=True, thick=.85, arms=1.28, legs=1.05, bulk=.95, rockfist=False), 'claw', 1.05,
  fx=[F('smoke', 'Chest', '#2a1048', .6, 30, .6, (0, -.1, -.2)), F('smoke', 'Root', '#1a0a30', .55, 18, .5)])
E(86, 'Radon phantom', 'spirit', P('#4a1f78', '#7a3ab0', '#d8b0ff', '#e06aff'), dict(face='hood', orbit=None, k=1.08), 'cast', 1.05, .65,
  [F('mist', 'Body', '#a85ae8', .9, 30, 1.0, (0, -.2, 0))], extra=lambda m, o: (trefoil('Body', (0, .3, .7), .5)(m, o), [ (m.bone('Orbit%d' % (i + 1), 'Root', (0, 1.2 + i*.6, 0), (0, 1.7 + i*.6, 0)), m.ring((0, 1.2 + i*.6, 0), (.15*(i - 1), 1, .12), 1.45 - i*.24, .018, 'glow', 'Orbit%d' % (i + 1), 'Ring', seg=48, sides=4)) for i in range(3) ]),
  mats=(('skin', '#5a2a90', .65), ('skin2', '#3a1a60', .6)) + mem('#7a3ab0', .4))

# ------------------------------------------------------------------ period 7 and the superheavies
E(88, 'Radium bone king', 'biped', P('#cfe0c0', '#3c6a40', '#e8d07a', '#3aff6a', bone='#d8ecc8'), dict(torso='ribs', head='skull', crown='trim', crownn=9, shoulders='pauldron', weapon='staff', cape='#123a1c', clawhands=False), 'cast', 1.08,
  fx=[F('flame', 'Chest', '#3aff6a', .34, 34, .3), F('mote', 'Chest', '#9affb0', .09, 24, 1.2)])
E(89, 'Actinium glow dragon', 'dragon', P('#0e2c6a', '#1f5ac0', '#a8d0ff', '#2ae0ff', fin=dict(m=.3, r=.35)), dict(wings='membrane', wingmem='plate', ehorns=True, horns=None, back='crystals', span=3.0), 'breath', 1.08,
  fx=[F('mote', 'Head', '#8af4ff', .12, 30, .8, (0, .7, -.1), 0)])
E(90, 'Thorium elder god', 'biped', P('#6f6a5c', '#8c8674', '#e8b83a', '#ffcf3a', fin=ROCK, pf=ROCK), dict(torso='rock', head='face', shoulders='rock', bulk=1.5, thick=1.4, legs=.85, hk=1.3, beardmat='skin2', halo=True, rockfist=True), 'smash', 1.2,
  extra=both(trefoil('Chest', (0, .34, .56), 1.2), cracks(10, 'glow'), orbit(6, 1.95, .17, 2.2, 'skin2', 'slab')))
E(91, 'Protactinium thornrex', 'raptor', P('#16381f', '#2c5a34', '#a8b85a', '#8aff2a', fin=dict(m=.3, r=.55), pf=dict(m=.55, r=.4)), dict(height=1.55, girth=1.18, back='spikes', horns='swept', hk=.85), 'bite', 1.12,
  fx=[F('mote', 'Body', '#b4ff5a', .1, 24, 1.3, (0, .5, 0))])
E(93, 'Neptunium abyssal', 'tentacle', P('#08264e', '#123e78', '#4a8ac8', '#2ae8ff', fin=dict(m=.25, r=.25)), dict(kind='deep', n=8, height=1.6), 'whip', 1.08, .25,
  [F('bubble', 'Body', '#7ae8ff', .13, 30, 1.2)])
E(94, 'Plutonium ruin demon', 'biped', P('#4a0c0c', '#2a0a0c', '#8a5a4a', '#ff5a0a', fin=dict(m=.2, r=.6)), dict(torso='plate', head='demon', shoulders='spike', bulk=1.3, thick=1.2, clawhands=True, wings='membrane', span=2.6, tail=True, hk=1.05), 'claw', 1.15,
  extra=cracks(18, 'glow', ('Chest', 'Body', 'Thigh_L', 'Thigh_R'), .42), fx=[F('flame', 'Chest', '#ff4a0a', .36, 36, .2, (0, .25, .5), 0), F('smoke', 'Chest', '#2a0a08', .55, 16, .6, (0, .4, -.4))])
E(96, 'Curium orbit sage', 'biped', P('#2a3a68', '#d8dce8', '#c8a85a', '#5affd8', fin=dict(m=.1, r=.6), pf=dict(m=.4, r=.3)), dict(torso='robe', head='scholar', shoulders='orb', thick=.9, beard=True, clawhands=False), 'cast', 1.0, .2,
  extra=both(orbit(5, .9, .17, 3.35, 'glow', 'orb', 'Orbit1', .2), orbit(8, 1.5, .09, 2.0, 'glow2', 'orb', 'Orbit2')))
E(97, 'Berkelium shardbeast', 'quad', P('#2c0f48', '#4a1a78', '#b07ae0', '#c83aff', fin=dict(m=.5, r=.3)), dict(head='beast', height=1.35, girth=1.2, chest=1.2, legt=1.3, back='crystals', tail='crystal', horns=True, hornmat='glow', clawmat='glow', hk=1.2), 'charge', 1.08,
  extra=lambda m, o: [cluster(m, m.bones[m.ix[b]]['h'] + v(s*.22, 0, 0), (s, .6, -.2), 4, .5, .09, 'glow', b, 'LegCrystal', .6) for b, s in (('FU_L', 1), ('FU_R', -1), ('BU_L', 1), ('BU_R', -1))])
E(98, 'Californium sunphoenix', 'bird', P('#9a5a0a', '#f0a81a', '#fff0a0', '#ffd21a', fin=dict(m=.75, r=.22), pf=dict(m=.85, r=.16)), dict(kind='phoenix', crest=True, plumes=True, crown=True, wingfire='#ffb01a', span=3.4, girth=1.08), 'dive', 1.14, .55,
  fx=[F('flame', 'Tail3', '#ffc01a', .42, 34, .35), F('mote', 'Chest', '#fff0a0', .09, 30, 1.8)])

def glyphs(m, o):
    m.bone('Orbit1', 'Root', (0, 2.1, 0), (0, 2.6, 0))
    for i in range(6):
        a = TAU*i/6; c = v(math.cos(a)*1.55, 2.1 + .35*math.sin(a*2), math.sin(a)*1.55); R = rot(Y, -a + math.pi/2)
        m.box(c, (.24, .17, .018), 'plate', 'Orbit1', 'Slate', R=R, bevel=.3)
        for j in range(3):
            w = .08 + .1*((i + j) % 3)/2; m.box(c + R @ v(-.14 + w, .08 - j*.08, .03), (w, .016, .012), 'glow', 'Orbit1', 'Slate', R=R)
E(99, 'Einsteinium archmind', 'biped', P('#1c2450', '#33428a', '#c8d8ff', '#3ab8ff', fin=dict(m=.5, r=.35)), dict(torso='robe', head='wizard', shoulders='orb', weapon='staff', beardmat='bone', thick=.9), 'cast', 1.02, .2, extra=glyphs,
  fx=[F('mote', 'Head', '#8ad8ff', .08, 26, .7, (0, .9, 0), 0)])
E(100, 'Fermium vortex engine', 'vortex', P('#3a58c8', '#8aa8ff', '#e0e8ff', '#5affff', fin=dict(m=.6, r=.2)), {}, 'cast', 1.02, .25,
  [F('mote', 'Root', '#a8ffff', .1, 50, 1.3, (0, 1.6, 0), 0)])

def periodic_crown(m, o):
    for i, (x, rows) in enumerate(zip((-.3, -.2, -.1, 0, .1, .2, .3), (4, 3, 2, 1, 2, 3, 4))):
        for j in range(rows):
            m.box((x, 3.48 + j*.09 - abs(x)*.14, .1), (.043, .038, .04), 'glow' if (i + j) % 3 == 0 else 'trim', 'Head', 'Crown', bevel=.25)
E(101, 'Mendelevium lorekeeper', 'biped', P('#3a2a1c', '#7a5a34', '#e8c87a', '#5affb0', fin=dict(m=.05, r=.7)), dict(torso='robe', head='scholar', shoulders='pauldron', weapon='staff', cape='#4a1c24'), 'cast', 1.0,
  extra=both(periodic_crown, orbit(4, 1.35, .17, 1.7, 'plate', 'slab')))
E(102, 'Nobelium royal blade', 'biped', P('#0e1c58', '#1c3aa8', '#d8c46a', '#4a9aff', fin=STEEL, pf=METAL), dict(head='greathelm', weapon='glowsword', wk=1.14, cape='#14246a', bulk=1.1, shk=1.2, crown=None), 'slash', 1.05,
  fx=[F('mote', 'Weapon', '#8ac0ff', .09, 20, .3, (0, .9, .5), 0)])
E(103, 'Lawrencium mech drake', 'dragon', P('#2c1650', '#55309a', '#b8a8d8', '#d85aff', fin=METAL, pf=dict(m=.85, r=.24)), dict(wings='blade', wingmem='plate', horns='swept', span=3.0, tailtip='blade'), 'breath', 1.08,
  fx=[F('flame', 'Chest', '#c85aff', .22, 16, .08, (.35, .1, -.5), 0, v=[0, 0, -1.4]), F('flame', 'Chest', '#c85aff', .22, 16, .08, (-.35, .1, -.5), 0, v=[0, 0, -1.4])])
E(104, 'Rutherfordium warrex', 'raptor', P('#23262c', '#474d58', '#7a828e', '#ff1a1a', fin=METAL, pf=dict(m=.85, r=.32)), dict(height=1.65, girth=1.22, hk=.95, horns=None), 'bite', 1.18,
  extra=lambda m, o: [ (m.box((s*.55, 2.55, .35), (.15, .17, .38), 'plate', 'Chest', 'Cannon'), m.gem((s*.55, 2.55, .76), (.09, .09, .05), 'glow', 'Chest', 'Cannon', d=Z), m.ring((s*.55, 2.55, .7), Z, .12, .03, 'trim', 'Chest', 'Cannon', seg=10, sides=4)) for s in (1, -1) ])
E(105, 'Dubnium piston gorilla', 'biped', P('#3a4048', '#6a7480', '#e0a82a', '#ff8a1a', fin=METAL, pf=dict(m=.85, r=.3)), dict(head='ape', torso='mech', shoulders='pauldron', bulk=1.45, thick=1.3, arms=1.34, legs=.64, forearm=1.8, fist=2.0, shk=1.3, jointmat='dark'), 'smash', 1.15,
  extra=lambda m, o: [ (seg(m, lerp(*tail_of(m, 'ArmU_' + s), .2) + v(0, 0, -.26), lerp(*tail_of(m, 'ArmU_' + s), .95) + v(0, 0, -.26), .07, .07, 'trim', 'ArmU_' + s, 'Piston', 8)) for s in 'LR' ],
  fx=[F('smoke', 'Chest', '#6a6a72', .34, 12, .1, (.3, .45, -.55), 0), F('smoke', 'Chest', '#6a6a72', .34, 12, .1, (-.3, .45, -.55), 0)])
E(107, 'Bohrium rad bull', 'quad', P('#3c2a20', '#5e463a', '#b8a88a', '#9aff1a', fin=dict(m=.1, r=.65), pf=METAL), dict(head='bull', height=1.45, girth=1.3, chest=1.35, neck=.4, neckang=.22, legt=1.5, armor=True, back='bristle', tail='tuft', paw='hoof', hk=1.28, hornmat='glow', mane='plate'), 'charge', 1.14,
  extra=trefoil('FU_L', (.24, -.1, 0), 1.0), fx=[F('flame', 'Head', '#9aff2a', .18, 16, .08, (.82*1.25, .9, .5), 0), F('flame', 'Head', '#9aff2a', .18, 16, .08, (-.82*1.25, .9, .5), 0)])
E(108, 'Hassium coreforge dragon', 'dragon', P('#0e0e12', '#23222a', '#5a5460', '#ff6a0a', fin=dict(m=.75, r=.38), pf=dict(m=.8, r=.3)), dict(wings='membrane', wingmem='plate', horns='swept', girth=1.22, span=3.1, hk=.7), 'breath', 1.18,
  extra=cracks(20, 'glow', ('Chest', 'Body', 'Root', 'Neck1'), .42), fx=[F('flame', 'Chest', '#ff5a0a', .34, 30, .25, (0, 0, .55), 0), F('smoke', 'Head', '#1a1414', .4, 14, .1, (0, .1, .5), 0)])
E(109, 'Meitnerium silent blade', 'biped', P('#5a626e', '#b8c2ce', '#e8eef4', '#ff2a4a', fin=METAL, pf=dict(m=.95, r=.14)), dict(head='assassin', torso='mech', shoulders='none', thick=.72, bulk=.84, legs=1.14, arms=1.08, weapon='blade', dual=True, wk=1.0), 'slash', 1.02,
  extra=lambda m, o: (m.sheet([[v(-.14, 2.72, -.2), v(.14, 2.72, -.2)], [v(-.34, 2.5, -.85), v(-.1, 2.46, -.85)], [v(-.6, 2.1, -1.4), v(-.58, 2.08, -1.4)]], 'glow', ['Chest', 'Chest', 'Chest'], 'ScarfMembrane'),))
E(110, 'Darmstadtium gilt spider', 'crawler', P('#6a4a0e', '#d8a01e', '#ffe89a', '#ffd21a', fin=METAL, pf=dict(m=.95, r=.14)), dict(kind='spider', height=1.2, knee=.82, legglow=True, girth=1.05), 'stab', 1.06,
  extra=lambda m, o: crown(m, (0, 1.5, .66), .18, .16, 'trim', 'glow', 'Head', n=5))
E(111, 'Roentgenium halo angel', 'biped', P('#c8a04a', '#fff0c0', '#ffd45a', '#fff4a0', fin=dict(m=.5, r=.3), pf=dict(m=.85, r=.18)), dict(torso='robe', head='helm', shoulders='pauldron', weapon='glowsword', wings='feather', span=3.0, halo=True, thick=.9), 'slash', 1.08, .45,
  fx=[F('mote', 'Chest', '#fff8c0', .1, 40, 1.8)])
E(112, 'Copernicium astral orrery', 'astrolabe', P('#7a8698', '#c8d2e0', '#eef2f8', '#8ac8ff', fin=dict(m=.9, r=.2), pf=METAL), {}, 'cast', 1.04, .4,
  [F('mote', 'Root', '#c8e4ff', .08, 34, 1.7, (0, 1.9, 0), 0)])
E(113, 'Nihonium crimson ronin', 'biped', P('#d8d8dc', '#c41e2a', '#f4f4f6', '#ff2a3a', fin=METAL, pf=dict(m=.6, r=.2)), dict(head='greathelm', torso='mech', weapon='katana', wk=1.12, bulk=1.0, shk=1.25, limbmat='skin'), 'slash', 1.02,
  extra=both(horn_pair('trim', .065, .75), lambda m, o: (seg(m, (-.3, 1.5, -.3), (.5, 2.9, -.5), .06, .06, 'dark', 'Chest', 'Sheath', 6), m.gem((.55, 2.98, -.52), .09, 'trim', 'Chest', 'Sheath'))))
E(114, 'Flerovium bubble drifter', 'blob', P('#8a98b0', '#c0cce0', '#ffffff', '#7ae8ff', eye='#0e2a44', fin=dict(m=.98, r=.05)), dict(kind='droplet', girth=1.02, lift=.15), 'slam', .92, .55,
  [F('bubble', 'Mid', '#d8ecff', .24, 22, 1.4)], extra=orbit(7, 1.45, .17, 1.4, 'skin', 'orb', 'Orbit1', .7))
E(115, 'Moscovium frost bear', 'quad', P('#d8e8f4', '#7ab8e8', '#f4fbff', '#3ac8ff', fin=dict(m=.05, r=.75), pf=dict(m=.35, r=.12)), dict(head='bear', height=1.35, girth=1.45, chest=1.25, neck=.45, neckang=.45, legt=1.7, armor=True, legplates=True, back='crystals', tail='stub', hk=1.35), 'claw', 1.16,
  fx=[F('mist', 'Jaw', '#e8f8ff', .3, 14, .1, (0, 0, .35), 0, v=[0, 0, .5]), F('mote', 'Body', '#8ad8ff', .08, 18, 1.8, (0, .4, 0))])
E(116, 'Livermorium crater beast', 'quad', P('#24102c', '#3c1a44', '#7a4a80', '#ff4a1a', glow2='#d05aff', fin=ROCK, pf=ROCK), dict(head='beast', height=1.15, len=1.1, girth=1.55, chest=1.2, neck=.36, neckang=.35, legt=1.75, back='crystals', tail='spiky', horns=True, hk=1.3, hornmat='glow'), 'charge', 1.16,
  extra=cracks(18, 'glow', ('Chest', 'Body', 'Root'), .62), fx=[F('smoke', 'Body', '#2a1424', .55, 18, .5, (0, 1.0, -.2)), F('spark', 'Body', '#ff7a2a', .1, 22, .5, (0, .9, -.2))])
E(117, 'Tennessine toxin wyvern', 'dragon', P('#14481c', '#2a8a2a', '#d0ff6a', '#6aff1a', fin=dict(m=.25, r=.35), pf=dict(m=.4, r=.14)), dict(wings='crystal', wingmem='mem', back='crystals', tailtip='crystal', span=3.1, horns='swept'), 'breath', 1.08,
  mats=mem('#8aff3a', .9), fx=[F('mist', 'Jaw', '#8aff2a', .45, 24, .15, (0, 0, .4)), F('drip', 'Jaw', '#b4ff4a', .08, 12, .15, (0, -.1, .25))])
E(118, 'Oganesson prism titan', 'entity', P('#171a2c', '#d8def0', '#f4f6ff', '#ffffff', fin=dict(m=.8, r=.16), pf=dict(m=.9, r=.1)), {}, 'cast', 1.2, .5,
  [F('bolt', 'Body', '#c8d8ff', .7, 4, 1.1)])

KEEP = {87: ('rooster', 'Gallic storm rooster', 'bird'), 92: ('cobra', 'Three-headed uranium cobra', 'serpent'), 95: ('eagle', 'Red-plume war eagle', 'bird'), 106: ('seaborg', 'Seaborg leviathan', 'serpent')}

def build(z):
    d = ROSTER[z]; m = Model('z%d' % z, seed=z*7 + 3); m.extra = {}
    palette(m, d['pal'])
    m.mat('mem', d['pal']['plate'], 'fin', m=.1, r=.3, a=.55); m.mat('mem2', d['pal']['glow'], 'fin', m=.1, r=.3, a=.5)
    for name, col, a in d['mats']:
        i = m.mix[name]; m.mats[i]['c'] = lin(col); m.mats[i]['a'] = a
    o = dict(d['o'])
    PLANS[d['plan']](m, o)
    if d['extra']: d['extra'](m, o)
    for kind, bone, col, size, n, r, off, t, kw in d['fx']:
        if bone not in m.ix: raise KeyError('%d: no bone %s for fx' % (z, bone))
        b = m.bones[m.ix[bone]]; fx(m, kind, bone, lerp(b['h'], b['t'], t) + v(off), col, size, n, r, **kw)
    m.extra.update(plan=d['plan'], atk=d['atk'], size=d['size'], float=d['fl'], rock=d['o'].get('torso') == 'rock')
    m.export()

def write_index():
    names = {z: [d['name'], d['plan'], d['atk']] for z, d in ROSTER.items()}
    for z, (k, n, plan) in KEEP.items(): names[z] = [n, plan, None]
    with open(os.path.join(ROOT, 'js', 'roster.js'), 'w') as f:
        f.write('/* Generated by tools/roster.py: [creature name, body plan, attack style] for every element. */\nwindow.PRRoster=' + json.dumps({str(z): names[z] for z in sorted(names)}, separators=(',', ':')) + ';\n')

if __name__ == '__main__':
    want = [int(a) for a in sys.argv[1:]] or sorted(ROSTER)
    missing = [z for z in range(1, 119) if z not in ROSTER and z not in KEEP]
    if missing: print('missing', missing)
    for z in want:
        if z in ROSTER: build(z)
    write_index()
