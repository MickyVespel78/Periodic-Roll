/* Atomix models: the rigged creatures made in Blender, exported to models/*.json (skinned meshes, bones, materials).
   Each model is a real skeleton; the animation here is driven by the bone names, so every creature breathes, sways,
   flaps, lunges and rears with its own bones. The old procedural beasts stay as the fallback while a model loads. */
import * as THREE from './vendor/three.module.min.js';

const CACHE = {}, LOADING = {};
const url = k => new URL('../models/' + k + '.json?v=2', import.meta.url).href;

export function modelKeyFor(z, fam) {
  if (z === 87) return 'rooster';
  if (z === 95) return 'eagle';
  if (z === 106) return 'seaborg';
  if (z === 113 || z === 115 || z === 117) return 'vulture';
  if (z >= 104) return 'bat';
  if (fam === 'nm') return (z === 1 || z === 7 || z === 8) ? 'dino' : 'golem';
  return { alk: 'spider', ae: 'frog', tm: 'mammoth', pt: 'mammoth', md: 'chameleon', hal: 'scorpion', ng: 'tortoise', lan: 'qilin', act: 'cobra' }[fam] || null;
}
export const MODEL_NAME = { spider: 'Potassium spider', frog: 'Rock frog', mammoth: 'Metal mammoth', chameleon: 'Metal chameleon', scorpion: 'Lionfish scorpion', tortoise: 'Ancient tortoise', qilin: 'Flame qilin', cobra: 'Three-headed cobra', eagle: 'Bald eagle', rooster: 'Gallic rooster', seaborg: 'Sea serpent', vulture: 'Rotting vulture', bat: 'Zombie bat', golem: 'Moss golem', dino: 'Grass dino' };

export function hasModel(k) { return !!CACHE[k]; }
export function preload(k) {
  if (!k) return Promise.resolve(null);
  if (CACHE[k]) return Promise.resolve(CACHE[k]);
  return LOADING[k] || (LOADING[k] = fetch(url(k)).then(r => { if (!r.ok) throw new Error(k + ' ' + r.status); return r.json(); }).then(d => { CACHE[k] = prep(d); return CACHE[k]; }).catch(e => { console.warn('model', k, e); delete LOADING[k]; return null; }));
}

const b64 = (s, T) => { const bin = atob(s), n = bin.length, u = new Uint8Array(n); for (let i = 0; i < n; i++) u[i] = bin.charCodeAt(i); return new T(u.buffer); };
/* decode once, keep the typed arrays; every beast built from it shares the same vertex buffers */
function prep(d) {
  d.parts = d.meshes.map(m => ({
    name: m.name, nv: m.nv, g: m.g,
    pos: new THREE.BufferAttribute(b64(m.p, Float32Array), 3), nrm: new THREE.BufferAttribute(b64(m.n, Int8Array), 3, true),
    si: new THREE.BufferAttribute(b64(m.si, Uint8Array), 4), sw: new THREE.BufferAttribute(b64(m.sw, Uint8Array), 4, true),
    idx: m.i32 ? b64(m.i, Uint32Array) : b64(m.i, Uint16Array)
  }));
  d.meshes = null;
  return d;
}

const lin = new THREE.Color();
function makeMat(m, nameOfMesh) {
  const c = new THREE.Color().setRGB(m.c[0], m.c[1], m.c[2], THREE.LinearSRGBColorSpace);
  const glowy = m.role === 'glow' || m.role === 'eye' || m.ei > 0;
  const thin = /wing|fin|feather|plumage|membrane|grass|flora|spine|crystal|wisp|plate|leaf|mane/i.test(nameOfMesh) || m.role === 'fin';
  const o = { color: c, roughness: Math.min(1, Math.max(0.15, m.r ?? 0.6)), metalness: Math.min(0.95, m.m || 0), side: thin ? THREE.DoubleSide : THREE.FrontSide };
  if (glowy) {
    const e = m.e ? new THREE.Color().setRGB(m.e[0], m.e[1], m.e[2], THREE.LinearSRGBColorSpace) : c.clone();
    o.emissive = e; o.emissiveIntensity = Math.min(2.4, Math.max(0.7, m.ei || 1));
  }
  const mt = new THREE.MeshStandardMaterial(o);
  const sea = /^Seaborgium_/.test(nameOfMesh); /* Seaborgium's fins stay solid so the head never looks see-through */
  if (sea && m.role === 'fin') { mt.side = THREE.DoubleSide; }
  else if (m.a < 0.98 || m.role === 'fin') { mt.transparent = true; mt.opacity = m.a < 0.98 ? Math.max(0.35, m.a) : 0.7; mt.depthWrite = false; mt.side = THREE.DoubleSide; }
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
      const mt = made[m.n] || (made[m.n] = makeMat(m, pt.name));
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
  B.model = { key, bones, objs, idx, skel, holder, rig };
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
  B.float = FLOAT[key] || 0;
  /* fit: same footprint as the other beasts so the arena framing works */
  const eff = fitOf(d), sc = 2.55 / eff;
  holder.scale.setScalar(1); B.inner.scale.setScalar(sc);
  B.inner.position.set(0, B.float * 0.35, 0); B.size = new THREE.Vector3((mx[0] - mn[0]) * sc, H * sc, L * sc); B.baseY = B.inner.position.y; B.scale = sc;
  B.model.sc = sc; B.model.H = H; B.model.L = L;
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

export function animateModel(B, t, dt) {
  const M = B.model, p = B.pose; if (!M) return;
  const { bones, objs } = M;
  const lunge = p.lunge || 0, rear = p.rear || 0, jaw = p.jaw || 0, wk = p.walk || 0, wt = p.wt || 0;
  const key = M.key; const snk = key === 'seaborg' || key === 'cobra';
  if (key === 'seaborg' && !lunge && !rear && !jaw && !wk) { if (!M.still) { for (let i = 0; i < objs.length; i++) objs[i].rotation.set(0, 0, 0); M.holder.position.set(0, 0, 0); M.still = 1; } B.inner.position.y = B.baseY; B.inner.rotation.x = 0; return; }
  M.still = 0;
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
  if (B.float) B.inner.position.y = B.baseY + sin(t * 1.6) * 0.07 * (M.key === 'bat' ? 1.6 : 1);
  else B.inner.position.y = B.baseY + (snk ? 0 : Math.abs(sin(wt)) * 0.07 * wk);
  B.inner.rotation.x = -rear * 0.12 + lunge * 0.06 - hit * 0.1;
  /* breathing and a slow weight shift */
  const br = 1 + sin(t * 1.7) * 0.007 + rear * 0.015; B.inner.scale.set(B.inner.userData.s0x || (B.inner.userData.s0x = B.inner.scale.x), 1, 1); const s0 = B.inner.userData.s0x; B.inner.scale.set(s0 * (1 + (br - 1) * 0.5), s0 * br, s0 * (1 + (br - 1) * 0.5));
  B.inner.rotation.z = sin(t * 0.55) * 0.012 + (hit > 0.3 ? Math.sin(t * 60) * 0.03 * hit : 0);
  B.inner.rotation.y = sin(t * 0.38) * 0.02 * (B.float ? 0 : 1);
}
