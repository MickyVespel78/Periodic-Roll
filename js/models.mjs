/* Atomix models: the rigged creatures made in Blender, stored as compact models/<key>.bin files (built by tools/atomix.py).
   Each model is a real skeleton; the animation here is driven by the bone names, so every creature breathes, sways,
   flaps, lunges and rears with its own bones. The old procedural beasts stay as the fallback while a model loads. */
import * as THREE from './vendor/three.module.min.js';
import { animateRoster, attachFx, decorate, serpentBite } from './roster-anim.mjs';

const CACHE = {}, LOADING = {};
const url = k => new URL('../models/' + k + '.bin?v=5', import.meta.url).href;

/* every element has its own model; four of them are the hand-built favourites */
const KEPT = { 87: 'rooster', 92: 'cobra', 95: 'eagle', 106: 'seaborg' };
export function modelKeyFor(z) { return KEPT[z] || (z >= 1 && z <= 118 ? 'z' + z : null); }
export const MODEL_NAME = {};
for (const [z, r] of Object.entries(globalThis.PRRoster || {})) MODEL_NAME[modelKeyFor(+z)] = r[0];

export function hasModel(k) { return !!CACHE[k]; }
export function preload(k) {
  if (!k) return Promise.resolve(null);
  if (CACHE[k]) return Promise.resolve(CACHE[k]);
  return LOADING[k] || (LOADING[k] = fetch(url(k)).then(r => { if (!r.ok) throw new Error(k + ' ' + r.status); return r.arrayBuffer(); }).then(buf => { CACHE[k] = prep(buf); return CACHE[k]; }).catch(e => { console.warn('model', k, e); delete LOADING[k]; return null; }))
    ;
}

/* compact model file: [u32 header length][JSON header][int16 positions, u8 skins, indices per mesh].
   Triangles are expanded once so every face gets its own flat normal; all beasts share these buffers. */
function prep(buf) {
  const hl = new DataView(buf).getUint32(0, true), d = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), base = 4 + hl;
  d.parts = d.meshes.map(m => {
    const P = new Int16Array(buf.slice(base + m.p, base + m.p + m.nv * 6)), S = new Uint8Array(buf, base + m.s, m.nv * 3);
    const I = new (m.i32 ? Uint32Array : Uint16Array)(buf.slice(base + m.i, base + m.i + m.ni * (m.i32 ? 4 : 2)));
    const n = m.ni, pos = new Float32Array(n * 3), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), idx = new Uint32Array(n);
    for (let k = 0; k < n; k++) { const j = I[k]; idx[k] = k;
      pos[k * 3] = P[j * 3] * d.q; pos[k * 3 + 1] = P[j * 3 + 1] * d.q; pos[k * 3 + 2] = P[j * 3 + 2] * d.q;
      si[k * 4] = S[j * 3]; si[k * 4 + 1] = S[j * 3 + 1]; sw[k * 4] = 255 - S[j * 3 + 2]; sw[k * 4 + 1] = S[j * 3 + 2]; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.computeVertexNormals();
    return { name: m.name, g: m.g, pos: g.attributes.position, nrm: g.attributes.normal, si: new THREE.BufferAttribute(si, 4), sw: new THREE.BufferAttribute(sw, 4, true), idx };
  });
  d.meshes = null;
  return d;
}

const lin = new THREE.Color();
function makeMat(m, nameOfMesh, soft) {
  const c = new THREE.Color().setRGB(m.c[0], m.c[1], m.c[2], THREE.LinearSRGBColorSpace);
  const glowy = m.role === 'glow' || m.role === 'eye' || m.ei > 0;
  const thin = /wing|fin|feather|plumage|membrane|grass|flora|spine|crystal|wisp|plate|leaf|mane/i.test(nameOfMesh) || m.role === 'fin';
  const o = { color: c, roughness: Math.min(1, Math.max(0.15, m.r ?? 0.6)), metalness: Math.min(0.97, m.m || 0), envMapIntensity: 1.35, flatShading: true, side: thin ? THREE.DoubleSide : THREE.FrontSide };
  if (glowy) {
    const e = m.e ? new THREE.Color().setRGB(m.e[0], m.e[1], m.e[2], THREE.LinearSRGBColorSpace) : c.clone();
    /* glowing parts keep a dark base so they stay saturated instead of washing out to white */
    o.color = c.clone().multiplyScalar(0.18); o.emissive = e; o.emissiveIntensity = Math.min(1.35, Math.max(0.6, (m.ei || 1) * 0.5)) * (soft ? 0.7 : 1); o.envMapIntensity = 0.3;
  }
  const mt = new THREE.MeshStandardMaterial(o);
  mt.name = m.n;
  if (m.a < 0.98) { mt.transparent = true; mt.opacity = Math.max(0.22, m.a); mt.depthWrite = false; mt.side = THREE.DoubleSide; }
  mt.userData.role = m.role;
  void lin;
  return mt;
}

/* ---------- bone classes (by name, with the parent chain) ---------- */
const RX = {
  head: /^Head/, jaw: /^Jaw/, neck: /^(Neck|Trunk)/, ear: /^Ear/, tongue: /^Tongue/, tusk: /^Tusk/, eye: /^Eye/, lure: /^L\d$/, fin: /^Fin/, sting: /^Sting/,
  tail: /^(Tail|T\d|TailB)/, spine: /^(Spine|Body|Thorax|Hip|Pelvis|Chest|Abd|Root)/, wingRoot: /^(W1|Wing|Humerus)/,
  leg: /^(Thigh|Shin|Foot|FU|FL|FH|FT|BU|BL|BH|BT|FA|FF|HA|HF|HT|Leg|UpArm|ForeArm|Hand|Arm|Forearm|FR|BR|Claw|Pinch|Fang|Palp)/
};
function classify(bones) {
  const by = {}; bones.forEach(b => by[b.n] = b);
  const anc = (b, rx) => { for (let p = b; p; p = p.p ? by[p.p] : null) if (rx.test(p.n)) return true; return false; };
  bones.forEach((b, i) => {
    b.i = i; b.side = /_L(\d|_|$)|_L$/.test(b.n) || /_L[A-Z]/.test(b.n) ? 1 : /_R(\d|_|$)|_R$/.test(b.n) || /_R[A-Z]/.test(b.n) ? -1 : 0;
    if (/^Leg_L|Leg_R/.test(b.n)) b.side = /Leg_L/.test(b.n) ? 1 : -1;
    let k = 'body';
    if (anc(b, RX.wingRoot)) k = 'wing';
    else if (RX.jaw.test(b.n)) k = 'jaw';
    else if (RX.head.test(b.n)) k = 'head';
    else if (RX.lure.test(b.n)) k = 'lure';
    else if (RX.tongue.test(b.n)) k = 'tongue';
    else if (RX.ear.test(b.n)) k = 'ear';
    else if (RX.fin.test(b.n)) k = 'fin';
    else if (RX.tusk.test(b.n)) k = 'tusk';
    else if (RX.eye.test(b.n)) k = 'eye';
    else if (RX.neck.test(b.n)) k = /^Trunk/.test(b.n) ? 'trunk' : 'neck';
    else if (RX.sting.test(b.n) || /^T\d$/.test(b.n) && by.Sting) k = 'tail';
    else if (RX.tail.test(b.n) || /^Tail_|^Spine_/.test(b.n)) k = 'tail';
    else if (RX.leg.test(b.n) || anc(b, /^(Thigh|FU|BU|FA|HA|Leg\d|Leg_|FL_Up|FR_Up|BL_Up|BR_Up|UpArm|Arm_|Arm1)/)) k = 'leg';
    else if (RX.spine.test(b.n)) k = 'spine';
    b.k = k; b.depth = 0; for (let p = b; p.p; p = by[p.p]) b.depth++;
  });
  /* chain index inside each class (distance from the first bone of that chain) */
  bones.forEach(b => { let n = 0; for (let p = b; p.p && by[p.p].k === b.k; p = by[p.p]) n++; b.ci = n; });
  return bones;
}

/* ---------- build ---------- */
const fitOf = (d) => { const [mn, mx] = d.bbox; const sx = mx[0] - mn[0], sy = mx[1] - mn[1], sz = mx[2] - mn[2]; return Math.max(sy, sz, sx * 0.5); };
const FLOAT = { bat: 1.1, eagle: 0.5, vulture: 0.35, tortoise: 0.35, qilin: 0, spider: 0 };

export function buildModel(B, key) {
  const d = CACHE[key]; if (!d) return false;
  const bones = classify(d.bones.map(b => ({ ...b })));
  const objs = bones.map(b => { const o = new THREE.Bone(); o.name = b.n; return o; });
  const idx = {}; bones.forEach((b, i) => idx[b.n] = i);
  const rig = new THREE.Group(); rig.name = 'rig';
  bones.forEach((b, i) => { const o = objs[i]; const ph = b.p ? bones[idx[b.p]].h : [0, 0, 0]; o.position.set(b.h[0] - ph[0], b.h[1] - ph[1], b.h[2] - ph[2]); (b.p ? objs[idx[b.p]] : rig).add(o); o.userData.b = b; o.userData.rest = o.position.clone(); });
  rig.updateMatrixWorld(true);
  const skel = new THREE.Skeleton(objs, bones.map(b => new THREE.Matrix4().makeTranslation(-b.h[0], -b.h[1], -b.h[2])));
  const mats = d.mats.map(m => m);
  const made = {};
  const holder = new THREE.Group(); holder.name = 'model'; B.inner.add(holder); holder.add(rig);
  d.parts.forEach(pt => {
    for (const [st, cnt, mi] of pt.g) {
      const m = mats[mi]; const mk = pt.name + '|' + mi;
      const mt = made[m.n] || (made[m.n] = makeMat(m, pt.name, !!d.plan));
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', pt.pos); g.setAttribute('normal', pt.nrm); g.setAttribute('skinIndex', pt.si); g.setAttribute('skinWeight', pt.sw);
      g.setIndex(new THREE.BufferAttribute(pt.idx.subarray(st, st + cnt), 1));
      const sm = new THREE.SkinnedMesh(g, mt); sm.name = pt.name; sm.frustumCulled = false; sm.castShadow = !mt.transparent; sm.receiveShadow = true;
      sm.userData.role = m.role;
      holder.add(sm); sm.bind(skel, new THREE.Matrix4()); void mk;
      g.boundingBox = new THREE.Box3(new THREE.Vector3(...d.bbox[0]), new THREE.Vector3(...d.bbox[1]));
      g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
    }
  });
  B.model = { key, bones, objs, idx, skel, holder, rig, data: d };
  B.m = Object.assign(B.m || {}, {});
  /* anchors that follow bones */
  const at = (boneName, off) => { const o = new THREE.Group(); (objs[idx[boneName]] || objs[0]).add(o); o.position.set(off[0], off[1], off[2]); return o; };
  const [mn, mx] = d.bbox, H = mx[1] - mn[1], L = mx[2] - mn[2];
  const nearBone = (pt, rx) => { let best = 0, bd = 1e9; bones.forEach((b, i) => { if (!rx.test(b.n)) return; const dd = Math.hypot(b.h[0] - pt[0], b.h[1] - pt[1], b.h[2] - pt[2]); if (dd < bd) { bd = dd; best = i; } }); return best; };
  const place = (pt, rx) => { const bi = nearBone(pt, rx), b = bones[bi]; const o = new THREE.Group(); objs[bi].add(o); o.position.set(pt[0] - b.h[0], pt[1] - b.h[1], pt[2] - b.h[2]); return o; };
  /* find the top of the body at a few z slices from the bind-pose vertices */
  const tops = []; const zs = [-0.28, 0, 0.28].map(f => f * L);
  zs.forEach(z0 => { let top = -1e9, ax = 0; for (const pt of d.parts) { if (/wing|wisp|fin|spine|flora|crystal|grass|plume/i.test(pt.name) && key !== 'rooster') continue; const p = pt.pos.array; for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i + 2] - z0) < L * 0.06 && Math.abs(p[i]) < Math.max(0.6, (mx[0] - mn[0]) * 0.12) && p[i + 1] > top) { top = p[i + 1]; ax = p[i]; } } if (top > -1e8) tops.push([ax, top, z0]); });
  const bodyRx = /^(Spine|Body|Thorax|Hip|Pelvis|Chest|Abd|Root|Tail_)/;
  B.anchors = { back: tops.map(p => place(p, bodyRx)) };
  const centerPt = [0, H * 0.5, 0];
  B.anchors.center = place(centerPt, bodyRx); B.anchors.chest = B.anchors.center;
  const heads = bones.filter(b => b.k === 'head'); B.model.heads = heads.map(b => objs[b.i]);
  const hb = heads[0];
  if (hb) {
    const hv = [hb.t[0] - hb.h[0], hb.t[1] - hb.h[1], hb.t[2] - hb.h[2]]; const hl = Math.hypot(...hv) || 1;
    B.anchors.head = objs[hb.i]; B.anchors.mouth = at(hb.n, [hv[0] * 1.05, hv[1] * 0.8, Math.max(hv[2], hl * 0.5) * 1.05]);
    B.anchors.top = at(hb.n, [0, hl * 0.9, hl * 0.15]);
  } else { B.anchors.top = place([0, H, 0], bodyRx); B.anchors.mouth = B.anchors.center; }
  B.mouths = [B.anchors.mouth]; B.jaws = []; B.heads = [];
  B.pose = B.pose || { jaw: 0, lunge: 0, rear: 0, hit: 0 };
  B.float = d.plan ? d.float || 0 : FLOAT[key] || 0;
  /* fit: same footprint as the other beasts so the arena framing works */
  const eff = fitOf(d), sc = 2.55 * (d.plan ? 1 + ((d.size || 1) - 1) * 0.45 : 1) / eff;
  holder.scale.setScalar(1); B.inner.scale.setScalar(sc);
  B.inner.position.set(0, B.float * 0.35, 0); B.size = new THREE.Vector3((mx[0] - mn[0]) * sc, H * sc, L * sc); B.baseY = B.inner.position.y; B.scale = sc;
  B.model.sc = sc; B.model.H = H; B.model.L = L;
  attachFx(B, d.fx); decorate(B, key);
  return true;
}

/* ---------- animation ---------- */
const sin = Math.sin, cos = Math.cos;
const tmpE = new THREE.Euler();

/* ---------- snakes: when they walk, the whole body uncoils and slithers behind the head ---------- */
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _qi = new THREE.Quaternion(), _T = new THREE.Vector3(), _hv = new THREE.Vector3(), _hm = new THREE.Matrix4();
function snakeChain(M) {
  if (M.chain) return M.chain;
  const { bones, idx } = M, isCh = b => /^(Tail_|Spine_|Neck_|Head)/.test(b.n), list = [], at = {}; let nb = 0;
  bones.forEach((b, i) => {
    if (!isCh(b)) return;
    const r = new THREE.Vector3(b.t[0] - b.h[0], b.t[1] - b.h[1], b.t[2] - b.h[2]); if (r.lengthSq() < 1e-6) r.set(0, 0, 1); r.normalize();
    const pi = b.p != null ? idx[b.p] : undefined, pe = pi !== undefined && at[pi] !== undefined ? at[pi] : -1, k = /^Neck_/.test(b.n) ? 'neck' : /^Head/.test(b.n) ? 'head' : 'body';
    const e = { i, r, k, pe, side: /_L(_|\d|$)/.test(b.n) ? 1 : /_R(_|\d|$)/.test(b.n) ? -1 : 0, n: k === 'body' ? nb++ : 0, ci: 0, W: new THREE.Quaternion() };
    if (k !== 'body' && pe >= 0 && list[pe].k === k) e.ci = list[pe].ci + 1;
    at[i] = list.length; list.push(e);
  });
  list.nb = Math.max(1, nb); const hd = list.find(e => e.k === 'head' && e.side === 0) || list.find(e => e.k === 'head'); list.head = hd ? hd.i : 0;
  return M.chain = list;
}
function snakeSlither(M, wt, s, key) {
  const ch = snakeChain(M), objs = M.objs, N = ch.nb, A = key === 'cobra' ? 0.46 : 0.42;
  for (const e of ch) {
    let th, pt;
    if (e.k === 'body') { th = A * (0.35 + 0.65 * (1 - e.n / N)) * Math.sin(wt * 0.55 - e.n * 0.45); pt = e.n >= N - 4 ? 0.1 * (e.n - (N - 4) + 1) : 0; }
    else if (e.k === 'neck') { th = e.side * 0.3 + A * 0.2 * Math.sin(wt * 0.55 - (N + e.ci) * 0.45); pt = 0.4 + 0.06 * e.ci; }
    else { th = e.side * 0.3; pt = 0.25; }
    _T.set(Math.sin(th) * Math.cos(pt), Math.sin(pt), Math.cos(th) * Math.cos(pt));
    _q.setFromUnitVectors(e.r, _T); _q2.identity().slerp(_q, s); e.W.copy(_q2);
    if (e.pe >= 0) { _qi.copy(ch[e.pe].W).invert(); objs[e.i].quaternion.copy(_qi).multiply(e.W); } else objs[e.i].quaternion.copy(e.W);
  }
  /* keep the head where it was and let the body trail out behind it, flat on the ground */
  M.holder.position.set(0, 0, 0); M.holder.updateMatrixWorld(true);
  _hv.setFromMatrixPosition(objs[ch.head].matrixWorld).applyMatrix4(_hm.copy(M.holder.matrixWorld).invert());
  const h0 = M.bones[ch.head].h; M.holder.position.set(h0[0] - _hv.x, 0, h0[2] - _hv.z);
}

/* ---------- the two birds get their own performance: gaits, pecks, crows, wingbeats and screeches ---------- */
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const ease = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
const rnd = n => { const v = Math.sin(n * 127.1) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
/* a bird-like head snap: hold still, then flick to a new angle */
const snap = (t, per, seed) => { const i = Math.floor(t / per + seed), f = (t / per + seed) % 1; return rnd(i - 1 + seed * 7) + (rnd(i + seed * 7) - rnd(i - 1 + seed * 7)) * ease(f * per / 0.16); };
/* 0..1 envelope that is only open for `len` seconds out of every `per` */
const gate = (t, per, len, off) => { const c = ((t + off) % per) / len; return c < 1 ? c : -1; };
function birdAnim(B, t, p) {
  const M = B.model, o = n => M.objs[M.idx[n]], set = (n, x = 0, y = 0, z = 0) => { const b = o(n); if (b) b.rotation.set(x, y, z); };
  const lunge = p.lunge || 0, rear = p.rear || 0, jaw = p.jaw || 0, hit = p.hit || 0, wk = p.walk || 0, wt = p.wt || 0;
  const calm = clamp01(1 - wk * 3 - (lunge + rear + jaw + hit) * 3);
  if (M.key === 'rooster') {
    const pc = gate(t, 7.0, 1.15, 2.2), peck = pc < 0 ? 0 : Math.abs(Math.sin(pc * Math.PI * 2)) * calm;
    const cc = gate(t, 13.0, 2.1, 8.5), crow = cc < 0 ? 0 : ease(cc * 5) * ease((1 - cc) * 5) * calm;
    const st = (wt / Math.PI) % 1, thrust = (st < 0.3 ? ease(st / 0.3) : 1 - (st - 0.3) / 0.7) - 0.5;
    const look = snap(t, 1.5, 0.3) * calm * (1 - crow) * (1 - Math.min(1, peck * 2)), tilt = snap(t, 2.3, 0.71) * calm * (1 - crow);
    set('Body1', 0, 0, Math.sin(wt) * 0.07 * wk);
    set('Body2', peck * 0.14 - crow * 0.12 - rear * 0.16 + lunge * 0.14 - hit * 0.12, 0, Math.sin(wt) * -0.04 * wk);
    set('Neck1', Math.sin(t * 1.7) * 0.025 + peck * 0.72 - crow * 0.2 + thrust * 0.34 * wk - rear * 0.18 + lunge * 0.22 - hit * 0.15, look * 0.18, 0);
    set('Neck2', peck * 0.42 - crow * 0.3 - thrust * 0.24 * wk + lunge * 0.12, look * 0.22, 0);
    set('Head', peck * 0.15 - crow * 0.42 - thrust * 0.1 * wk - rear * 0.2 + lunge * 0.15 - hit * 0.25, look * 0.28, tilt * 0.16);
    set('Jaw', jaw * 0.6 + crow * (0.7 + Math.sin(t * 34) * 0.12) + hit * 0.3);
    /* the left wing flaps; the right one carries the baguette and swings it like a sword */
    const flap = crow * Math.abs(Math.sin(t * 13)) * 0.75 + rear * 0.6 + wk * Math.abs(Math.sin(wt)) * 0.1;
    set('Wing_L', 0, 0, 0.04 + Math.sin(t * 1.7) * 0.03 + flap);
    set('Wing2_L', 0, 0, flap * 0.55);
    set('Wing_R', Math.sin(t * 1.7 + 0.6) * 0.035 - rear * 0.75 + lunge * 0.5 - crow * 0.2 + Math.sin(wt) * 0.1 * wk, lunge * 0.25, -(crow * 0.25 + rear * 0.15));
    set('Wing2_R', -rear * 0.35 + lunge * 0.55);
    set('Baguette', Math.sin(t * 1.3) * 0.05 * calm - rear * 0.25 + lunge * 0.45, 0, Math.sin(t * 0.9) * 0.05 * calm);
    for (const [sd, ph] of [['L', 0], ['R', Math.PI]]) {
      const a = wt + ph, lift = Math.max(0, Math.cos(a)) * wk, th = -Math.sin(a) * 0.46 * wk + lunge * 0.12 - rear * 0.08, sh = lift * 0.75;
      set('Thigh_' + sd, th); set('Shin_' + sd, sh); set('Foot_' + sd, -(th + sh) + lift * 0.65);
    }
    const sway = Math.sin(t * 1.4) * 0.05, bnc = Math.sin(wt * 2) * 0.07 * wk;
    set('T1', Math.sin(t * 1.7) * 0.02 + bnc - crow * 0.15 - rear * 0.2 + lunge * 0.15, sway);
    set('T2', Math.sin(t * 1.7 - 0.7) * 0.035 + bnc, Math.sin(t * 1.4 - 0.7) * 0.07);
    set('T3', Math.sin(t * 1.7 - 1.4) * 0.06 + bnc * 1.4, Math.sin(t * 1.4 - 1.4) * 0.1);
    B.inner.position.y = B.baseY + Math.abs(Math.cos(wt)) * 0.06 * wk;
    B.inner.rotation.x = -rear * 0.1 + lunge * 0.06 - hit * 0.1;
    return;
  }
  /* eagle: a real wingbeat (quick down, folded up), short glides, scanning head, screech */
  const beat = t * (2.7 + wk * 1.8), ph = beat + 0.42 * Math.sin(beat);
  const gc = gate(t, 10.0, 2.8, 5), glide = gc < 0 ? 0 : ease(gc * 4) * ease((1 - gc) * 4) * calm;
  const sc = gate(t, 11.0, 1.5, 1.5), cry = sc < 0 ? 0 : ease(sc * 5) * ease((1 - sc) * 4) * calm;
  const A = (1 - glide * 0.88) * (1 - Math.min(1, rear + lunge) * 0.7);
  const f1 = Math.sin(ph) * A, f2 = Math.sin(ph - 0.75) * A, f3 = Math.sin(ph - 1.45) * A;
  const u2 = Math.max(0, Math.cos(ph - 0.75)) * A, u3 = Math.max(0, Math.cos(ph - 1.45)) * A;
  for (const [sd, s] of [['L', 1], ['R', -1]]) {
    set('W1_' + sd, Math.cos(ph) * 0.1 * A, s * (-lunge * 0.1), s * (-0.03 + f1 * 0.36 + glide * 0.1 + rear * 0.55 - lunge * 0.3 + cry * 0.2));
    set('W2_' + sd, 0, s * (u2 * 0.24 + lunge * 0.3), s * (f2 * 0.24 + rear * 0.2 + cry * 0.08));
    set('W3_' + sd, 0, s * (u3 * 0.42 + lunge * 0.45), s * (f3 * 0.28 + glide * 0.08 + rear * 0.1));
    set('Thigh_' + sd, 0.2 + Math.sin(ph - 1 + s) * 0.05 * A + wk * 0.3 - lunge * 1.0 - rear * 0.35);
    set('Shin_' + sd, 0.08 - lunge * 0.2);
    set('Foot_' + sd, 0.32 + wk * 0.3 - lunge * 0.55 - rear * 0.3);
  }
  const look = snap(t, 1.9, 0.13) * calm * (1 - cry);
  set('Body1', wk * 0.12); set('Body2', -f1 * 0.03 + wk * 0.08 - rear * 0.12 + lunge * 0.1);
  set('Neck', f1 * 0.05 - cry * 0.22 - wk * 0.1 + lunge * 0.2 - rear * 0.15 - hit * 0.1, look * 0.28);
  set('Head', -f1 * 0.02 - cry * 0.28 - wk * 0.08 + lunge * 0.15 - hit * 0.3, look * 0.38, snap(t, 2.7, 0.57) * 0.1 * calm);
  set('Jaw', jaw * 0.65 + cry * (0.72 + Math.sin(t * 30) * 0.08) + hit * 0.3);
  set('TailB', Math.sin(ph - 1.7) * 0.11 * A - rear * 0.25 + lunge * 0.2 - glide * 0.08, Math.sin(t * 0.8) * 0.06);
  B.inner.position.y = B.baseY - f1 * 0.14 + Math.sin(t * 0.9) * 0.05;
  B.inner.rotation.x = -rear * 0.18 + lunge * 0.22 - hit * 0.1 + wk * 0.06;
}

export function animateModel(B, t, dt) {
  const M = B.model, p = B.pose; if (!M) return;
  if (M.data.plan) return animateRoster(B, t);
  const { bones, objs } = M;
  const key = M.key; const snk = key === 'seaborg' || key === 'cobra';
  /* serpents bite: their attack is driven by the bite curve, not the general lunge */
  const biting = snk && p.act && p.act.k === 'attack';
  const lunge = biting ? 0 : p.lunge || 0, rear = biting ? 0 : p.rear || 0, jaw = biting ? 0 : p.jaw || 0, wk = p.walk || 0, wt = p.wt || 0;
  if (key === 'seaborg' && !biting && !lunge && !rear && !jaw && !wk) { if (!M.still) { for (let i = 0; i < objs.length; i++) objs[i].rotation.set(0, 0, 0); M.holder.position.set(0, 0, 0); M.still = 1; } B.inner.position.y = B.baseY; B.inner.rotation.x = 0; return; }
  M.still = 0;
  if (snk) for (let i = 0; i < objs.length; i++) if (bones[i].k !== 'root') objs[i].position.copy(objs[i].userData.rest);
  const hit = p.hit || 0;
  /* idle gestures: a slow look-around, a yawn and a stretch, each on its own long cycle */
  const cy = (per, len, off) => { const c = ((t + off) % per) / len; return c < 1 ? Math.sin(c * Math.PI) : 0; };
  const gLook = cy(7.3, 2.0, 0), gYawn = cy(11.1, 1.8, 3), gStretch = cy(9.7, 1.7, 6), gFlick = cy(5.3, 1.1, 1);
  const wingF = key === 'bat' ? 6.5 : key === 'eagle' ? 2.0 : key === 'vulture' ? 1.6 : key === 'qilin' ? 2.4 : key === 'tortoise' ? 1.2 : key === 'rooster' ? 1.8 : 1.6;
  const wingA = key === 'bat' ? 0.55 : key === 'eagle' ? 0.22 : key === 'vulture' ? 0.18 : key === 'qilin' ? 0.28 : key === 'tortoise' ? 0.2 : 0.2;
  for (let i = 0; i < bones.length; i++) {
    const b = bones[i], o = objs[i]; let rx = 0, ry = 0, rz = 0, py = 0; const ci = b.ci, ph = b.i * 0.37;
    switch (b.k) {
      case 'spine':
        rx = sin(t * 1.3 + ph) * 0.012 + lunge * 0.07 - rear * 0.1 - hit * 0.1 + (snk ? 0 : wk * 0.03); py = sin(t * 1.3) * 0.004 * M.H * 0.1; if (wk && snk) { const w = wt * 0.45 - ci * 0.5; ry = sin(w) * (key === 'seaborg' ? 0.06 : 0.12) * wk; rz = 0; }
        if (b.n === 'Root') rx = 0;
        break;
      case 'neck':
        ry = sin(t * 0.7 + ci * 0.6 + ph) * 0.07; rx = sin(t * 1.1 + ci * 0.5) * 0.04 + lunge * 0.09 - rear * 0.1 - hit * 0.08; ry += gLook * 0.1 * Math.sin(t * 1.6);
        if (key === 'cobra') { const hd = b.n[5]; const pr = hd === 'M' ? 0 : hd === 'L' ? 2.1 : 4.2; ry = sin(t * 0.9 + ci * 0.5 + pr) * 0.13; rx = sin(t * 1.2 + ci * 0.4 + pr) * 0.05 + lunge * 0.12 - rear * 0.06; }
        if (key === 'seaborg') { ry = sin(t * 0.55 + ci * 0.45) * 0.045; rx = sin(t * 0.8 + ci * 0.35) * 0.022 + lunge * 0.05 - rear * 0.06; }
        break;
      case 'trunk': rx = sin(t * 1.1 - ci * 0.55) * 0.1 + lunge * 0.28 - rear * 0.2; ry = sin(t * 0.8 + ci * 0.4) * 0.05; break;
      case 'head': {
        if (key === 'seaborg') { ry = sin(t * 0.5) * 0.07; rx = sin(t * 0.8) * 0.025 + lunge * 0.25 - rear * 0.3; break; }
        const heads = M.heads.length > 1 ? M.heads.indexOf(o) * 2.1 : 0;
        ry = sin(t * 0.55 + heads) * 0.1 + (key === 'cobra' ? sin(t * 1.4 + heads) * 0.06 : 0); rx = sin(t * 1.1 + heads) * 0.035 + lunge * 0.3 - rear * 0.35 - hit * 0.3; ry += gLook * 0.3 * Math.sin(t * 1.9);
        if (key === 'vulture') rz = sin(t * 0.8) * 0.05;
        break; }
      case 'jaw': rx = 0.05 + Math.max(0, sin(t * 0.8)) * 0.04 + jaw * 0.7 + gYawn * 0.32 + hit * 0.25; break;
      case 'tongue': rx = sin(t * 2 - ci * 0.6) * 0.1 - jaw * 0.35; break;
      case 'lure': rx = sin(t * 2.1 - ci * 0.8) * 0.14; rz = sin(t * 1.7 - ci * 0.5) * 0.1; break;
      case 'ear': ry = b.side * (0.05 + sin(t * 1.6 + ph) * 0.06 + rear * 0.2); rz = b.side * sin(t * 1.3 + ph) * 0.04; break;
      case 'fin': rz = b.side * (0.08 + sin(t * 1.6 + ph) * (key === 'seaborg' ? 0.05 : 0.12)); ry = b.side * sin(t * 1.1) * 0.03; break;
      case 'tusk': rx = 0; break;
      case 'eye': break;
      case 'tail': {
        const nT = key === 'seaborg' ? 0.32 : 0.5;
        if (key === 'scorpion') { rx = sin(t * 1.2 - ci * 0.5) * 0.04 + lunge * 0.34 - rear * 0.12; ry = sin(t * 0.9 - ci * 0.4) * 0.03; if (b.n === 'Sting') rx += lunge * 0.3; }
        else if (key === 'seaborg') { /* the skeleton starts at the tail tip, so every turn here carries the whole coil: keep it almost still and let the head and neck do the living */
          if (/^Tail_/.test(b.n)) { ry = sin(t * 0.7 - b.i * 0.2) * 0.0035; rx = 0; } else { ry = sin(t * 0.6 - b.i * 0.5) * 0.012; rx = sin(t * 0.5 - b.i * 0.4) * 0.006 + lunge * 0.015; } }
        else if (key === 'cobra') { ry = sin(t * 1.3 - b.i * 0.5) * 0.06; rx = sin(t * 0.9 - b.i * 0.4) * 0.025; }
        else { ry = sin(t * 1.3 - ci * 0.6 + ph * 0.1) * (0.11 + ci * 0.02) + lunge * 0.06 + gFlick * 0.22 * Math.sin(t * 7 - ci * 0.9) * (0.4 + ci * 0.15); rx = sin(t * 1.0 - ci * 0.5) * 0.04 - lunge * 0.06 + rear * 0.05; }
        break; }
      case 'wing': {
        const lag = ci * 0.55, spread = ci === 0 ? 1 : ci === 1 ? 0.7 : 0.5;
        const fl = sin(t * wingF - lag) * wingA * spread + (rear * 0.45 - lunge * 0.18) * spread + gStretch * 0.3 * spread;
        const idle = key === 'bat' ? 0 : 0;
        if (key === 'rooster' || key === 'vulture' && false) { rz = b.side * (0.1 + fl * 0.6); }
        else { rz = b.side * (fl + idle); ry = b.side * (key === 'bat' ? sin(t * wingF - lag) * 0.12 : 0) + b.side * (lunge * 0.12 * (ci === 0 ? 1 : 0)); }
        if (/^Finger/.test(b.n)) rz += b.side * sin(t * wingF - 1) * 0.1 * ((b.n.charCodeAt(6) - 48) * 0.3);
        break; }
      case 'leg': {
        const front = /^(F|Arm|UpArm|Leg[01]|Leg_[LR][12]|Claw|Pinch|Hand)/.test(b.n);
        rx = sin(t * 1.3 + ph) * 0.02 + (front ? -lunge * 0.3 + rear * 0.3 : lunge * 0.14 - rear * 0.1);
        if (wk) { const wph = (b.side > 0 ? 0 : Math.PI) + (front ? 0 : Math.PI) + (key === 'spider' || key === 'scorpion' ? b.i * 1.3 : 0); rx += sin(wt + wph) * (key === 'spider' || key === 'scorpion' ? 0.42 : 0.55) * wk; if (key === 'spider' || key === 'scorpion') rz = b.side * cos(wt + wph) * 0.2 * wk; }
        if (key === 'spider') { rz = b.side * (sin(t * 2.4 + ph) * 0.035 + (front ? rear * 0.3 : 0)); rx += sin(t * 3 + ph) * 0.02; }
        if (key === 'scorpion') { rz = b.side * sin(t * 1.6 + ph) * 0.03; if (/^(Arm|Claw|Pinch)/.test(b.n)) { rx += lunge * -0.25; ry = b.side * -lunge * 0.3; if (/^Pinch/.test(b.n)) rz = b.side * (0.05 + sin(t * 2) * 0.04 + jaw * 0.35); } }
        if (key === 'golem') { rx += front ? 0 : 0; if (/^(UpArm|ForeArm|Hand)/.test(b.n)) { rx = -lunge * 0.7 + sin(t * 1.1 + b.side) * 0.03 - rear * 0.4; } }
        break; }
      default: rx = sin(t * 1.1 + ph) * 0.01;
    }
    if (wk && snk && (b.k === 'neck' || b.k === 'head' || b.k === 'tail')) { const w = wt * 0.45 - ci * 0.5 - 0.8; ry += sin(w) * (b.k === 'tail' ? 0.16 : 0.07) * wk; }
    if (wk && b.k === 'tail' && key !== 'seaborg' && !snk) { ry += sin(wt * 0.5 - ci * 0.6) * 0.2 * wk; rx += sin(wt - ci * 0.4) * 0.05 * wk; }
    if (wk && b.k === 'wing') { rz += b.side * sin(wt * 1.3) * 0.35 * wk; }
    if (wk && (b.k === 'neck' || b.k === 'head')) rx += sin(wt * 2) * 0.05 * wk;
    o.rotation.set(rx, ry, rz);
    if (py) o.position.y = o.userData.rest.y + py;
  }
  if (snk) { if (wk > 0.01) snakeSlither(M, wt, wk * wk * (3 - 2 * wk), key); else M.holder.position.set(0, 0, 0); }
  let bite = null;
  if (biting) {
    const get = n => { const i = bones.findIndex(b => b.n === n); return i < 0 ? null : objs[i]; };
    const sets = key === 'cobra' ? ['M', 'L', 'R'].map(h => [[1, 2, 3, 4].map(i => get('Neck_' + h + '_' + i)), get('Head_' + h), get('Jaw_' + h)])
      : [[['Spine_34', 'Spine_35', 'Spine_36', 'Neck_37', 'Neck_38', 'Neck_39'].map(get), get('Head'), get('Jaw')]];
    if (key === 'cobra') serpentBite(M, p.act.u, [['Spine_12', 'Spine_13', 'Spine_14', 'Spine_15', 'Spine_16'].map(get)], [], [], 0.45);   // the hood rears with the heads
    bite = serpentBite(M, p.act.u, sets.map(s => s[0].filter(Boolean)), sets.map(s => s[1]), sets.map(s => s[2]));
  }
  if (B.float) B.inner.position.y = B.baseY + sin(t * 1.6) * 0.07 * (M.key === 'bat' ? 1.6 : 1);
  else B.inner.position.y = B.baseY + (snk ? 0 : Math.abs(sin(wt)) * 0.07 * wk);
  B.inner.rotation.x = -rear * 0.12 + lunge * 0.06 - hit * 0.1;
  /* breathing and a slow weight shift */
  const br = 1 + sin(t * 1.7) * 0.007 + rear * 0.015; B.inner.scale.set(B.inner.userData.s0x || (B.inner.userData.s0x = B.inner.scale.x), 1, 1); const s0 = B.inner.userData.s0x; B.inner.scale.set(s0 * (1 + (br - 1) * 0.5), s0 * br, s0 * (1 + (br - 1) * 0.5));
  B.inner.rotation.z = sin(t * 0.55) * 0.012 + (hit > 0.3 ? Math.sin(t * 60) * 0.03 * hit : 0);
  B.inner.rotation.y = sin(t * 0.38) * 0.02 * (B.float ? 0 : 1);
  if (bite) { B.inner.rotation.x += bite.reach * 0.13; B.inner.position.z = bite.reach * 0.6; B.inner.userData.bit = 1; }
  else if (B.inner.userData.bit) { B.inner.position.z = 0; B.inner.userData.bit = 0; }
  if (key === 'rooster' || key === 'eagle') birdAnim(B, t, p);
}
