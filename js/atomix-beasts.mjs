/* Atomix beasts: every element gets an animal or a creature from mythology, built from faceted low-poly parts
   (segmented scaled bodies, gold bands, spines) and seeded by the atomic number so each one always looks the same.
   No model files: everything is made here in code. */
import * as THREE from './vendor/three.module.min.js';
import { modelKeyFor, hasModel, buildModel, animateModel, preload as preloadModel } from './models.mjs';
export { modelKeyFor, preloadModel };

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const rng = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const TAU = Math.PI * 2;

/* ---------- textures ---------- */
export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
let DOT = null;
export const dotTex = () => DOT || (DOT = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }));
const shade = (hex, l) => { const c = new THREE.Color(hex); c.offsetHSL(0, 0, l); return '#' + c.getHexString(); };
function skinTex(S) {
  const R = rng(S.z * 31 + 5), b = S.body, d = shade(b, -0.13), lt = shade(b, 0.08);
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = b; g.fillRect(0, 0, w, h);
    const p = S.pattern;
    if (p === 'scales' || p === 'glowscale') { g.lineWidth = 2; for (let y = -4, row = 0; y < h + 12; y += 11, row++) for (let x = (row % 2) * 8; x < w + 16; x += 16) { g.fillStyle = (R() < .5 ? lt : b); g.beginPath(); g.arc(x, y, 8, 0, Math.PI); g.fill(); g.strokeStyle = d; g.stroke(); } }
    else if (p === 'fur') { for (let i = 0; i < 700; i++) { g.strokeStyle = R() < .5 ? d : lt; g.globalAlpha = .5; const x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 3, y + 5 + R() * 6); g.stroke(); } }
    else if (p === 'stripes') { g.fillStyle = S.dark; for (let k = 0; k < 2; k++) { const y = 20 + k * 60 + R() * 10; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * 0.09 + k) * 6); for (let x = w; x >= 0; x -= 16) g.lineTo(x, y + 12 + Math.sin(x * 0.07 + k) * 6); g.fill(); } }
    else if (p === 'spots') { for (let i = 0; i < 14; i++) { g.fillStyle = R() < .6 ? S.dark : S.accent; g.globalAlpha = .75; g.beginPath(); g.ellipse(R() * w, R() * h, 4 + R() * 9, 3 + R() * 7, R() * 3, 0, TAU); g.fill(); } }
    else if (p === 'plates') { g.strokeStyle = d; g.lineWidth = 3; for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (y / 32 % 2) * 24; x < w; x += 48) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } } }
    else if (p === 'diamond') { g.lineWidth = 2; const s0 = 16; for (let y = -s0, row = 0; y < h + s0 * 2; y += s0 * 0.86, row++) for (let x = (row % 2) * s0 / 2; x < w + s0; x += s0) { g.fillStyle = (row + Math.round(x / s0)) % 3 === 0 ? lt : b; g.beginPath(); g.moveTo(x, y - s0 * 0.5); g.lineTo(x + s0 * 0.5, y); g.lineTo(x, y + s0 * 0.5); g.lineTo(x - s0 * 0.5, y); g.closePath(); g.fill(); g.strokeStyle = d; g.stroke(); } }
    else if (p === 'hex') { g.strokeStyle = d; g.lineWidth = 3; const s = 18; for (let y = 0; y < h + s; y += s * 1.5) for (let x = 0; x < w + s; x += s * 1.73) { const ox = (Math.round(y / (s * 1.5)) % 2) * s * 0.86; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + Math.PI / 6; g.lineTo(x + ox + Math.cos(a) * s * 0.9, y + Math.sin(a) * s * 0.9); } g.closePath(); g.stroke(); } }
    else if (p === 'feather') { for (let y = 0; y < h; y += 10) for (let x = ((y / 10) % 2) * 7; x < w; x += 14) { g.fillStyle = R() < .5 ? lt : b; g.beginPath(); g.ellipse(x, y, 7, 9, 0, 0, Math.PI); g.fill(); g.strokeStyle = d; g.lineWidth = 1; g.stroke(); } }
    else { for (let i = 0; i < 300; i++) { g.fillStyle = R() < .5 ? d : lt; g.globalAlpha = .25; g.fillRect(R() * w, R() * h, 3, 3); } }
    g.globalAlpha = 1;
  });
}

/* ---------- materials, shared geometry ---------- */
export function F(c, o = {}) {
  return new THREE.MeshStandardMaterial({ color: c, map: o.map || null, flatShading: !o.smooth, roughness: o.r ?? 0.62, metalness: o.m ?? 0.06,
    emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 0, emissiveMap: o.em || null, transparent: o.op != null, opacity: o.op ?? 1,
    side: o.side ?? THREE.FrontSide, depthWrite: o.op == null || o.op > 0.9 });
}
const GC = {};
export const geo = (k, f) => GC[k] || (GC[k] = (g => { g.userData.keep = 1; return g; })(f()));
const CYL = (s = 7) => geo('cyl' + s, () => new THREE.CylinderGeometry(0.84, 1, 1, s, 1));
const TAPER = (s = 6) => geo('tp' + s, () => new THREE.CylinderGeometry(0.62, 1, 1, s, 1));
const BAND = (s = 7) => geo('band' + s, () => new THREE.CylinderGeometry(1, 1, 1, s, 1));
const SPH = (w = 8, h = 6) => geo('s' + w + h, () => new THREE.SphereGeometry(1, w, h));
const SPIKE = (s = 4) => geo('sp' + s, () => new THREE.ConeGeometry(1, 1, s, 1).translate(0, 0.5, 0));
const BOX = () => geo('box', () => new THREE.BoxGeometry(1, 1, 1));
export const OCT = () => geo('oct', () => new THREE.OctahedronGeometry(1, 0));
export const DOD = () => geo('dod', () => new THREE.DodecahedronGeometry(1, 0));
export const ICO = () => geo('ico', () => new THREE.IcosahedronGeometry(1, 0));
export function M(g, mat, role) { const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; m.userData.role = role || 'body'; return m; }
export function put(parent, o, p, r, s) { if (p) o.position.set(p[0], p[1], p[2]); if (r) o.rotation.set(r[0], r[1], r[2]); if (s != null) { if (typeof s === 'number') o.scale.setScalar(s); else o.scale.set(s[0], s[1], s[2]); } parent.add(o); return o; }
const _a = V(), _b = V(), _X = V(), _Y = V(), _Z = V(), _m4 = new THREE.Matrix4(), _UP = V(0, 1, 0);
/* a tapered stick between two points (legs, bones, antlers) */
function stick(parent, a, b, r0, r1, mat, sides = 6, role) {
  const m = M(TAPER(sides), mat, role); const d = _a.copy(b).sub(a), L = d.length();
  m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(_UP, d.normalize());
  m.scale.set(r0, L, r0); m.userData.tr = r1 / r0; parent.add(m); return m;
}
function spike(parent, p, dir, len, r, mat, sides = 4, role = 'horn') {
  const m = M(SPIKE(sides), mat, role); m.position.set(p[0], p[1], p[2]); m.quaternion.setFromUnitVectors(_UP, _a.set(dir[0], dir[1], dir[2]).normalize()); m.scale.set(r, len, r); parent.add(m); return m;
}
/* curved horn made of spikes along a path */
function curvedHorn(parent, pts, r0, mat, n = 5) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], p[2])));
  for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n; const a = curve.getPointAt(t0), b = curve.getPointAt(t1); stick(parent, a, b, r0 * (1 - t0 * 0.85), r0 * (1 - t1 * 0.85), mat, 5, 'horn'); }
  const tip = curve.getPointAt(1), pre = curve.getPointAt(0.93); spike(parent, [tip.x, tip.y, tip.z], [tip.x - pre.x, tip.y - pre.y, tip.z - pre.z], r0 * 0.6, r0 * 0.16, mat, 5);
}

/* ---------- Chain: a segmented body along a moving path (necks, tails, serpent bodies, tentacles) ---------- */
export class Chain {
  constructor(parent, o) {
    this.o = o; this.g = new THREE.Group(); parent.add(this.g); this.segs = []; this.end = new THREE.Group(); this.g.add(this.end);
    const n = o.n, sides = o.sides || 7;
    for (let i = 0; i < n; i++) {
      const s = new THREE.Group(), t = (i + 0.5) / n; this.g.add(s);
      const tipMat = o.tipMat && t > 1 - (o.tipFrac || 0.25) ? o.tipMat : o.mat;
      s.userData.body = s.add(M(CYL(sides), tipMat, o.role || 'body')).children[0];
      if (o.belly) s.userData.belly = s.add(M(BOX(), o.belly, 'belly')).children[s.children.length - 1];
      if (o.band && o.bandEvery && i % o.bandEvery === (o.bandOff || 0)) s.userData.band = s.add(M(BAND(sides), o.band, o.bandRole || 'accent')).children[s.children.length - 1];
      if (o.spike && i % (o.spike.every || 1) === 0 && t >= (o.spike.t0 ?? 0) && t <= (o.spike.t1 ?? 1)) s.userData.spike = s.add(M(SPIKE(o.spike.sides || 4), o.spike.mat, o.spike.role || 'horn')).children[s.children.length - 1];
      if (o.fins && i % (o.fins.every || 2) === 0 && t >= (o.fins.t0 ?? 0) && t <= (o.fins.t1 ?? 1)) { s.userData.fins = [-1, 1].map(sd => { const f = M(SPIKE(3), o.fins.mat, 'horn'); f.userData.sd = sd; s.add(f); return f; }); }
      this.segs.push(s);
    }
    this.ref = (o.ref || V(0, 1, 0)).clone(); this.P = []; for (let i = 0; i <= n; i++) this.P.push(V());
    this.update(0);
  }
  point(t, time, out = V()) { return this.o.path(Math.max(0, Math.min(1, t)), time, out); }
  update(time) {
    const o = this.o, n = this.segs.length, P = this.P, gap = o.gap || 0.94;
    for (let i = 0; i <= n; i++) o.path(i / n, time, P[i]);
    const Z = _Z.copy(this.ref);
    for (let i = 0; i < n; i++) {
      const s = this.segs[i], a = P[i], b = P[i + 1];
      _Y.copy(b).sub(a); const L = _Y.length() || 1e-4; _Y.multiplyScalar(1 / L);
      Z.addScaledVector(_Y, -Z.dot(_Y)); if (Z.lengthSq() < 1e-6) Z.set(0, 0, -1).addScaledVector(_Y, -_Y.z); Z.normalize();
      _X.crossVectors(_Y, Z); _m4.makeBasis(_X, _Y, Z); s.quaternion.setFromRotationMatrix(_m4); s.position.copy(a).add(b).multiplyScalar(0.5);
      const t = (i + 0.5) / n, r = o.r(t, time), ud = s.userData;
      ud.body.scale.set(r * (o.flat || 1), L * gap + r * 0.18, r);
      if (ud.belly) { ud.belly.position.set(0, 0, -r * 0.62); ud.belly.scale.set(r * 1.05 * (o.flat || 1), L * 0.92, r * 0.5); }
      if (ud.band) ud.band.scale.set(r * 1.09 * (o.flat || 1), L * 0.32, r * 1.09);
      if (ud.spike) { const sz = o.spike.size(t); ud.spike.position.set(0, 0, r * 0.82); ud.spike.rotation.set(Math.PI / 2 + (o.spike.lean ?? -0.5), 0, 0); ud.spike.scale.set(sz * 0.32, sz, sz * 0.32 * (o.spike.thin || 1)); }
      if (ud.fins) for (const f of ud.fins) { const sz = o.fins.size(t); f.position.set(f.userData.sd * r * 0.85, 0, r * 0.1); f.rotation.set(0, 0, -f.userData.sd * (Math.PI / 2 + 0.45)); f.scale.set(sz * 0.3, sz, sz * 0.12); }
      s.userData.r = r;
    }
    /* the end holder faces along the last tangent (+Z forward, +Y the back) */
    const a = P[n - 1], b = P[n]; _Y.copy(b).sub(a).normalize(); _a.copy(Z); _a.addScaledVector(_Y, -_a.dot(_Y)).normalize();
    _X.crossVectors(_a, _Y); _m4.makeBasis(_X, _a, _Y); this.end.quaternion.setFromRotationMatrix(_m4); this.end.position.copy(b);
  }
}

/* ---------- palette ---------- */
const REAL = { 1: '#8FD3FF', 2: '#FFB27A', 3: '#E04B5A', 6: '#3A3F4A', 7: '#5B7CFF', 8: '#4FB8FF', 9: '#C9EA2E', 10: '#FF5A2E', 11: '#FFB000', 12: '#E8ECF5', 14: '#5C6E8A', 15: '#FF8A3D', 16: '#F2D22E', 17: '#8FDB3A', 19: '#B57BFF', 20: '#EDE6D6', 22: '#8E9BA8', 24: '#A9C4D6', 26: '#9A4E35', 27: '#2F5BD9', 29: '#D9733A', 30: '#A7B4C2', 34: '#C94040', 35: '#9A2B1E', 36: '#D6ECFF', 38: '#FF3355', 47: '#C8D0DA', 50: '#C4C8CC', 53: '#6B2FA3', 54: '#6FA8FF', 55: '#F7D774', 74: '#5F6B78', 76: '#5A7BA8', 78: '#E5E4E2', 79: '#F2C14E', 80: '#B9C4CF', 82: '#5E6470', 86: '#9DFF6B', 88: '#B8FFDA', 94: '#4FFFB0' };
/* which beast each family can become; some elements get a hand-picked one that matches their name or story */
const KINDS = {
  alk: ['fox', 'kitsune', 'wolf', 'tiger'], ae: ['turtle', 'ram', 'bear', 'bull'],
  tm: ['lion', 'griffin', 'bull', 'stag', 'wolf', 'dragon', 'bear', 'unicorn', 'croc', 'tiger', 'scorpion'],
  pt: ['croc', 'toad', 'beetle', 'salamander', 'scorpion'], md: ['spider', 'salamander', 'beetle', 'serpent'],
  nm: ['phoenix', 'wolf', 'serpent', 'toad', 'fox'], hal: ['dragon', 'scorpion', 'hydra', 'serpent'],
  ng: ['jelly', 'manta', 'kitsune', 'jelly'], lan: ['qilin', 'unicorn', 'moth', 'stag', 'tiger', 'kitsune'],
  act: ['kraken', 'hydra', 'bear', 'dragon', 'scorpion', 'spider', 'hound']
};
const PICK = { 1: 'phoenix', 2: 'jelly', 6: 'bear', 8: 'griffin', 9: 'dragon', 10: 'jelly', 13: 'beetle', 18: 'manta', 26: 'bull', 29: 'dragon', 33: 'serpent', 36: 'kitsune', 47: 'wolf', 54: 'manta', 61: 'phoenix', 74: 'wolf', 79: 'lion', 80: 'serpent', 86: 'serpent', 90: 'ram', 93: 'kraken', 94: 'hound', 117: 'dragon', 118: 'hydra',
  87: 'rooster', 92: 'cobra', 95: 'eagle', 106: 'seadragon' };
export const TYPE_NAME = { fox: 'Fox', kitsune: 'Kitsune', wolf: 'Wolf', tiger: 'Tiger', turtle: 'Turtle', ram: 'Ram', bear: 'Bear', bull: 'Minotaur bull', lion: 'Lion', griffin: 'Griffin', stag: 'Stag', dragon: 'Dragon', unicorn: 'Unicorn', croc: 'Crocodile', scorpion: 'Scorpion', toad: 'Toad', beetle: 'Beetle', salamander: 'Salamander', spider: 'Spider', serpent: 'Serpent', phoenix: 'Phoenix', hydra: 'Hydra', jelly: 'Jellyfish', manta: 'Manta ray', qilin: 'Qilin', moth: 'Moth', kraken: 'Kraken', hound: 'Cerberus', rooster: 'Gallic rooster', cobra: 'Cobra', eagle: 'Bald eagle', seadragon: 'Sea dragon' };
const WINGED = { dragon: 1, griffin: 1, phoenix: 1, eagle: 1, rooster: 1, moth: 1 };
const PATTERN = { fox: 'fur', kitsune: 'fur', wolf: 'fur', tiger: 'stripes', turtle: 'plates', ram: 'fur', bear: 'fur', bull: 'fur', lion: 'fur', griffin: 'feather', stag: 'spots', dragon: 'scales', unicorn: 'plain', croc: 'scales', scorpion: 'plates', toad: 'spots', beetle: 'plain', salamander: 'spots', spider: 'fur', serpent: 'scales', phoenix: 'feather', hydra: 'scales', jelly: 'plain', manta: 'spots', qilin: 'scales', moth: 'fur', kraken: 'spots', hound: 'fur', rooster: 'feather', cobra: 'scales', eagle: 'feather', seadragon: 'scales' };

export function kindOf(z, fam) { if (PICK[z]) return PICK[z]; const R = rng(z * 7919 + 13); R(); const L = KINDS[fam] || KINDS.tm; return L[Math.floor(R() * L.length)]; }

export function specOf(z, info) {
  const R = rng(z * 104729 + 7), kind = kindOf(z, info.fam);
  const base = new THREE.Color(REAL[z] || info.famColor);
  const hsl = {}; base.getHSL(hsl);
  if (!REAL[z]) hsl.h = (hsl.h + (R() - 0.5) * 0.16 + 1) % 1;
  hsl.s = Math.min(0.78, Math.max(0.3, hsl.s * (0.75 + R() * 0.3))); hsl.l = Math.min(0.5, Math.max(0.26, hsl.l * 0.8));
  const body = new THREE.Color().setHSL(hsl.h, hsl.s, hsl.l);
  const belly = new THREE.Color().setHSL((hsl.h + 0.04) % 1, hsl.s * 0.55, Math.min(0.82, hsl.l + 0.3));
  const dark = new THREE.Color().setHSL(hsl.h, hsl.s * 0.6, hsl.l * 0.45);
  const accents = ['#E2B23A', '#E9E1C9', new THREE.Color().setHSL((hsl.h + 0.5) % 1, 0.7, 0.55).getHexStyle ? null : null];
  const ar = R(); const accent = ar < 0.45 ? '#E2B23A' : ar < 0.7 ? '#EDE4CC' : '#' + new THREE.Color().setHSL((hsl.h + 0.45 + R() * 0.1) % 1, 0.7, 0.55).getHexString();
  const eyes = ['#FFE14A', '#FF4040', '#5CF2FF', '#B5FF4F', '#FF8A1F', '#E9B0FF'];
  const S = { z, kind, R, fam: info.fam, famColor: info.famColor, body: '#' + body.getHexString(), belly: '#' + belly.getHexString(), dark: '#' + dark.getHexString(), accent,
    horn: R() < 0.6 ? '#EDE4CC' : '#2E2925', eye: eyes[Math.floor(R() * eyes.length)], glow: info.famColor, pattern: PATTERN[kind] || 'plain', v: [R(), R(), R(), R(), R(), R(), R(), R()] };
  void accents;
  if (kind === 'seadragon') Object.assign(S, { body: '#145C56', belly: '#49E3C6', dark: '#0A3330', accent: '#E8C34A', horn: '#F3DE8A', eye: '#FFE14A', glow: '#3FF0D0', pattern: 'diamond' });
  if (kind === 'cobra') Object.assign(S, { body: '#232821', belly: '#C9E46A', dark: '#101410', accent: '#7CFF4F', horn: '#E9F2D8', eye: '#9CFF3B', glow: '#7CFF4F', pattern: 'scales' });
  if (kind === 'eagle') Object.assign(S, { body: '#4A2E1E', belly: '#F4F1EA', dark: '#2A1A10', accent: '#F2B21C', horn: '#F2B21C', eye: '#FFD24A', glow: '#ffffff', pattern: 'feather' });
  if (kind === 'rooster') Object.assign(S, { body: '#1E3A8A', belly: '#F4F1EA', dark: '#122458', accent: '#E8B33A', horn: '#E8B33A', eye: '#FF8A1F', glow: '#ffffff', pattern: 'feather' });
  if (kind === 'phoenix') Object.assign(S, { body: z === 1 ? '#D9452B' : '#E0582A', belly: '#FFC75A', accent: '#FFD24A', eye: '#FFF2A8', glow: '#FF9A3D' });
  if (kind === 'jelly' || kind === 'manta') S.glow = '#' + new THREE.Color(REAL[z] || info.famColor).getHexString();
  S.winged = !!WINGED[kind];
  return S;
}
function mats(S) {
  const skin = skinTex(S);
  const m = {
    body: F('#ffffff', { map: skin }), belly: F(S.belly), dark: F(S.dark), accent: F(S.accent, { m: 0.55, r: 0.35 }),
    horn: F(S.horn, { r: 0.45 }), tooth: F('#F3EEDF', { r: 0.4 }), eye: F(S.eye, { e: S.eye, ei: 1.8 }), socket: F('#0E1014', { r: 0.4 }), pupil: F('#050507', { r: 0.3 }),
    glow: F(S.glow, { e: S.glow, ei: 1.4 }), nose: F('#1a1516', { r: 0.35 }), fin: F(S.horn, { side: THREE.DoubleSide, r: 0.5 }), claw: F('#2a2420', { r: 0.4 })
  };
  return m;
}

/* ---------- heads ---------- */
/* Built facing +Z with the skull's back at the origin. Returns the head group, its jaw and a mouth point for breath attacks. */
function head(S, m, o) {
  const s = o.s, g = new THREE.Group(), R = S.R;
  const W = o.w ?? 0.85, H = o.h ?? 0.75, sn = o.snout ?? 0.9;
  put(g, M(SPH(8, 6), m.body), [0, 0, s * 0.5], null, [s * W, s * H, s * 0.82]);
  let tipZ = s * 1.1;
  const jaw = new THREE.Group(); put(g, jaw, [0, -s * 0.28 * H / 0.75, s * 0.42]);
  if (o.beak) {
    const bk = o.beakC || m.horn;
    put(g, M(SPIKE(4), bk, 'horn'), [0, -s * 0.05, s * 0.95], [Math.PI / 2 + 0.25, 0, 0], [s * 0.3, s * 0.85 * sn, s * 0.26]);
    put(g, M(SPIKE(4), bk, 'horn'), [0, -s * 0.38, s * 1.38 * sn], [Math.PI * 0.95, 0, 0], [s * 0.07, s * 0.22, s * 0.07]);
    put(jaw, M(SPIKE(4), bk, 'horn'), [0, -s * 0.03, s * 0.42], [Math.PI / 2, 0, 0], [s * 0.22, s * 0.6 * sn, s * 0.14]);
    tipZ = s * (0.95 + 0.85 * sn);
  } else if (sn > 0) {
    const L = s * sn * 1.25;
    put(g, M(TAPER(6), m.body), [0, -s * 0.06, s * 0.78 + L * 0.5], [Math.PI / 2, 0, 0], [s * 0.42 * (o.sw || 1), L, s * 0.3 * (o.sh || 1)]);
    put(jaw, M(TAPER(6), m.belly, 'belly'), [0, -s * 0.06, s * 0.36 + L * 0.45], [Math.PI / 2, 0, 0], [s * 0.34 * (o.sw || 1), L * 0.92, s * 0.16]);
    tipZ = s * 0.78 + L;
    if (o.nose) put(g, M(SPH(6, 4), m.nose, 'nose'), [0, s * 0.02, tipZ], null, [s * 0.13, s * 0.1, s * 0.09]);
    if (o.teeth) { const n = Math.max(3, Math.round(sn * 4)); for (let i = 0; i < n; i++) { const z = s * 0.9 + (L - s * 0.18) * i / (n - 1); for (const sd of [-1, 1]) { spike(g, [sd * s * 0.25 * (o.sw || 1) * (1 - i / n * 0.35), -s * 0.18, z], [0, -1, 0], s * 0.16, s * 0.04, m.tooth, 4, 'tooth'); spike(jaw, [sd * s * 0.2 * (o.sw || 1) * (1 - i / n * 0.35), s * 0.02, z - s * 0.4 + s * 0.06], [0, 1, 0], s * 0.12, s * 0.035, m.tooth, 4, 'tooth'); } } }
    if (o.fangs) for (const sd of [-1, 1]) spike(g, [sd * s * 0.17, -s * 0.16, tipZ - s * 0.16], [0, -1, 0.15], s * 0.3, s * 0.05, m.tooth, 5, 'tooth');
  }
  if (o.tongue) { const tg = put(jaw, new THREE.Group(), [0, s * 0.02, tipZ - s * 0.4]); for (const sd of [-1, 1]) stick(tg, V(0, 0, 0), V(sd * s * 0.07, 0, s * 0.42), s * 0.025, s * 0.01, F('#D8264A'), 4, 'nose'); jaw.userData.tongue = tg; }
  const mouth = put(g, new THREE.Group(), [0, -s * 0.2, tipZ]);
  /* eyes: dark socket, glowing iris, slit pupil, angry brow */
  const ne = o.eyes || 2, ey = s * (o.eyeY ?? 0.2), ez = s * (o.eyeZ ?? 0.82), ex = s * W * (o.eyeX ?? 0.62), er = s * (o.eyeR ?? 0.16);
  const slots = ne === 1 ? [[0, ey + s * 0.1, 1.5]] : ne >= 6 ? [[-ex * .55, ey + er * 1.8, 0.7], [ex * .55, ey + er * 1.8, 0.7], [-ex, ey, 1], [ex, ey, 1], [-ex * 0.75, ey - er * 1.6, 0.6], [ex * 0.75, ey - er * 1.6, 0.6], [-ex * 0.3, ey + er * 3, 0.5], [ex * 0.3, ey + er * 3, 0.5]].slice(0, ne) : ne === 4 ? [[-ex, ey, 1], [ex, ey, 1], [-ex * 0.8, ey - er * 2, 0.7], [ex * 0.8, ey - er * 2, 0.7]] : ne === 3 ? [[-ex, ey, 1], [ex, ey, 1], [0, ey + er * 2.2, 0.8]] : [[-ex, ey, 1], [ex, ey, 1]];
  for (const [x, y, k] of slots) {
    const e = put(g, new THREE.Group(), [x, y, ez], [0, x === 0 ? 0 : Math.sign(x) * (o.eyeOut ?? 0.55), 0]);
    put(e, M(SPH(8, 6), m.socket, 'eye'), null, null, [er * k * 1.15, er * k * 0.95, er * k * 0.6]);
    put(e, M(SPH(8, 6), m.eye, 'eye'), [0, 0, er * k * 0.3], null, [er * k * 0.85, er * k * 0.75, er * k * 0.45]);
    put(e, M(BOX(), m.pupil, 'eye'), [0, 0, er * k * 0.7], null, o.round ? [er * k * 0.5, er * k * 0.5, er * 0.1] : [er * k * 0.18, er * k * 1.25, er * 0.1]);
    if (!o.noBrow && x !== 0 && k >= 1) put(e, M(BOX(), m.body), [0, er * k * 0.85, er * k * 0.2], [0.25, 0, Math.sign(x) * -0.42], [er * k * 2.2, er * k * 0.45, er * k * 0.9]);
  }
  /* ears, horns, crests */
  const ears = o.ears;
  if (ears === 'pointy' || ears === 'tall') for (const sd of [-1, 1]) spike(g, [sd * s * W * 0.55, s * H * 0.62, s * 0.32], [sd * 0.45, 1, -0.25], s * (ears === 'tall' ? 0.75 : 0.5), s * 0.2, m.body, 4, 'body');
  if (ears === 'round') for (const sd of [-1, 1]) put(g, M(SPH(6, 4), m.body), [sd * s * W * 0.7, s * H * 0.7, s * 0.3], null, [s * 0.2, s * 0.2, s * 0.08]);
  if (ears === 'fins' || ears === 'frill') for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) spike(g, [sd * s * W * 0.75, s * (0.25 - k * 0.22), s * (0.25 - k * 0.05)], [sd, 0.4 - k * 0.35, -0.6], s * (0.7 - k * 0.12), s * 0.16, m.fin, 3, 'horn');
  if (ears === 'tuft') for (const sd of [-1, 1]) spike(g, [sd * s * W * 0.5, s * H * 0.7, s * 0.2], [sd * 0.3, 1, -0.6], s * 0.5, s * 0.12, m.body, 3, 'body');
  const hornM = m.horn, hs = o.hornS || 1;
  if (o.horns === 'bull') for (const sd of [-1, 1]) curvedHorn(g, [[sd * s * W * 0.7, s * 0.35, s * 0.4], [sd * s * 1.3 * hs, s * 0.45, s * 0.35], [sd * s * 1.6 * hs, s * 1.0 * hs, s * 0.5]], s * 0.17, hornM);
  if (o.horns === 'ram') for (const sd of [-1, 1]) { const pts = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU * 0.95; pts.push([sd * (s * W * 0.6 + i * s * 0.05), s * 0.45 + Math.sin(a + 0.3) * s * 0.42 * hs, s * 0.15 - Math.cos(a + 0.3) * s * 0.42 * hs + s * 0.25]); } curvedHorn(g, pts, s * 0.2, hornM, 10); }
  if (o.horns === 'unicorn') { const c = M(SPIKE(5), o.hornGlow ? m.glow : m.accent, o.hornGlow ? 'glow' : 'accent'); put(g, c, [0, s * 0.62, s * 0.85], [0.62, 0, 0], [s * 0.12, s * 1.3, s * 0.12]); }
  if (o.horns === 'antlers') for (const sd of [-1, 1]) { const b = V(sd * s * 0.3, s * 0.6, s * 0.3), t1 = V(sd * s * 0.75, s * 1.3, s * 0.0), t2 = V(sd * s * 1.0, s * 1.9, -s * 0.25); stick(g, b, t1, s * 0.07, s * 0.05, hornM, 5, 'horn'); stick(g, t1, t2, s * 0.05, s * 0.03, hornM, 5, 'horn'); spike(g, [t1.x, t1.y, t1.z], [sd * 0.1, 1, 0.4], s * 0.45, s * 0.035, hornM, 4); spike(g, [t2.x, t2.y, t2.z], [sd * 0.3, 1, -0.2], s * 0.35, s * 0.03, hornM, 4); spike(g, [(b.x + t1.x) / 2, (b.y + t1.y) / 2, b.z], [-sd * 0.2, 1, 0.5], s * 0.35, s * 0.03, hornM, 4); }
  if (o.horns === 'dragon' || o.horns === 'back') { const nH = o.horns === 'dragon' ? 2 : 1; for (const sd of [-1, 1]) for (let k = 0; k < nH; k++) curvedHorn(g, [[sd * s * (0.35 + k * 0.2), s * (0.5 - k * 0.2), s * (0.25 - k * 0.1)], [sd * s * (0.55 + k * 0.25), s * (0.85 - k * 0.25), -s * (0.25 + k * 0.1)], [sd * s * (0.6 + k * 0.3), s * (1.05 - k * 0.3) * hs, -s * (0.85 + k * 0.2) * hs]], s * (0.13 - k * 0.03), hornM, 4); }
  if (o.crest === 'spikes') for (let k = 0; k < 4; k++) spike(g, [0, s * (0.65 - k * 0.12), s * (0.5 - k * 0.32)], [0, 1, -0.7], s * (0.5 - k * 0.07), s * 0.12, m.fin, 3, 'horn');
  if (o.crest === 'feathers') for (let k = 0; k < 5; k++) spike(g, [0, s * 0.6, s * (0.55 - k * 0.15)], [0, 1, -0.4 - k * 0.25], s * (0.7 - k * 0.06), s * 0.08, o.crestM || m.accent, 3, 'accent');
  if (o.crest === 'flame') for (let k = 0; k < 5; k++) { const f = spike(g, [(k - 2) * s * 0.08, s * 0.6, s * (0.5 - k * 0.12)], [(k - 2) * 0.15, 1, -0.5 - k * 0.2], s * (0.9 - Math.abs(k - 2) * 0.12), s * 0.1, m.glow, 4, 'glow'); f.userData.flick = 1; }
  if (o.whiskers) for (const sd of [-1, 1]) { const w = new Chain(g, { n: 6, sides: 4, mat: m.accent, role: 'accent', r: t => s * 0.035 * (1 - t * 0.8), path: (t, tm, out) => out.set(sd * (s * 0.3 + t * s * 1.2), -s * 0.15 - t * s * 0.4 + Math.sin(tm * 2 + t * 4) * s * 0.12 * t, tipZ - s * 0.25 - t * s * 0.5) }); g.userData.chains = (g.userData.chains || []).concat(w); }
  if (o.mane === 'lion') { for (let ring = 0; ring < 3; ring++) for (let k = 0; k < 11; k++) { const a = k / 11 * TAU + ring * 0.3, rr = s * (0.82 + ring * 0.12); spike(g, [Math.cos(a) * rr * 0.9, Math.sin(a) * rr * 0.85 + s * 0.05, s * (0.2 - ring * 0.18)], [Math.cos(a), Math.sin(a), -0.6], s * (0.55 + ring * 0.1), s * 0.22, m.dark, 4, 'mane'); } }
  if (o.mane === 'ruff') for (let k = 0; k < 9; k++) { const a = Math.PI * (0.05 + 0.9 * k / 8); spike(g, [Math.cos(a) * s * 0.75, Math.sin(a) * s * 0.5 - s * 0.35, s * 0.05], [Math.cos(a) * 0.6, Math.sin(a) * 0.2 - 0.6, -0.5], s * 0.45, s * 0.18, m.body, 4, 'body'); }
  if (o.hood) { /* cobra hood is added by the cobra builder */ }
  return { g, jaw, mouth };
}

/* ---------- body helpers ---------- */
function bez(a, b, c, d, t, out) { const u = 1 - t; return out.set(u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x, u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y, u * u * u * a.z + 3 * u * u * t * b.z + 3 * u * t * t * c.z + t * t * t * d.z); }
function leg(P, m, at, o) {
  /* o: len, r, sd(side), front, sprawl, feet */
  const g = put(P, new THREE.Group(), [at.x, at.y, at.z]); const L = o.len, r = o.r, sd = o.sd, sp = o.sprawl || 0;
  const knee = V(sd * (r * 0.3 + sp * L * 0.55), -L * (0.5 - sp * 0.25), o.front ? r * 0.4 : -r * 1.2);
  const foot = V(sd * (r * 0.2 + sp * L * 0.85), -L, o.front ? r * 0.6 : -r * 0.2);
  put(g, M(SPH(7, 5), m.body), [0, -r * 0.4, 0], null, [r * 1.7, r * 2.2, r * 1.8]);
  stick(g, V(0, -r * 0.4, 0), knee, r * 1.3, r * 0.8, m.body); put(g, M(SPH(6, 4), m.body), [knee.x, knee.y, knee.z], null, r * 0.85);
  stick(g, knee, foot, r * 0.8, r * 0.55, m.body);
  if (o.feet === 'hoof') { put(g, M(CYL(7), m.dark, 'claw'), [foot.x, foot.y + r * 0.35, foot.z + r * 0.1], null, [r * 0.85, r * 0.7, r * 0.95]); }
  else { put(g, M(SPH(7, 5), m.body), [foot.x, foot.y + r * 0.35, foot.z + r * 0.45], null, [r * 1.05, r * 0.55, r * 1.35]);
    for (let k = -1; k <= 1; k++) spike(g, [foot.x + k * r * 0.45, foot.y + r * 0.3, foot.z + r * 1.6], [0, -0.45, 1], r * (o.feet === 'claw' ? 0.85 : 0.45), r * 0.18, m.claw, 4, 'claw'); }
  g.userData.base = g.rotation.x; return g;
}
function tailChain(P, S, m, from, o) {
  /* o: type fluffy|thin|thick|horse|stub, len, r, n, angle, sway */
  const L = o.len, r = o.r, ty = o.type, sd = o.side || 0;
  const rf = ty === 'fluffy' ? t => r * (0.5 + 1.5 * Math.sin(Math.PI * Math.min(1, t * 1.05))) + r * 0.08 : ty === 'horse' ? t => r * (0.5 + 1.1 * t) : ty === 'stub' ? t => r * (1 - t * 0.6) : t => r * (1 - t * 0.88);
  const c = new Chain(P, {
    n: o.n || 8, sides: ty === 'fluffy' || ty === 'horse' ? 6 : 6, mat: ty === 'horse' ? m.dark : m.body, role: ty === 'horse' ? 'mane' : 'body', tipMat: ty === 'fluffy' ? (o.tip || m.belly) : null, tipFrac: 0.3,
    spike: o.spikes ? { mat: m.horn, every: 1, size: t => r * 1.4 * (1 - t * 0.7) } : null, r: rf,
    path: (t, tm, out) => { const sw = Math.sin(tm * (o.speed || 2.2) + t * 2.6 + sd) * t * L * (o.sway ?? 0.18); const up = o.up ?? 0.5; return out.set(from.x + sd * t * L * 0.35 + sw, from.y + Math.sin(t * 1.4) * L * up - (o.droop ? t * t * L * o.droop : 0), from.z - t * L * Math.cos(sd * 0.5)); }
  });
  if (ty === 'thin' && o.tuft) { const tf = put(c.end, new THREE.Group()); for (let k = 0; k < 6; k++) spike(tf, [0, 0, 0], [Math.cos(k) * 0.5, Math.sin(k) * 0.5, 1], r * 3.2, r * 0.9, m.dark, 4, 'mane'); }
  if (o.club) put(c.end, M(DOD(), m.horn, 'horn'), [0, 0, r * 1.2], null, r * 2.2);
  return c;
}
/* bat-style wing (dragons) */
function batWing(sd, span, m) {
  const g = new THREE.Group();
  const O = V(0, 0, 0), E = V(sd * span * 0.38, span * 0.3, -span * 0.05), W = V(sd * span * 0.72, span * 0.42, -span * 0.12);
  const T = [V(sd * span * 1.05, span * 0.15, -span * 0.25), V(sd * span * 0.88, -span * 0.12, -span * 0.48), V(sd * span * 0.55, -span * 0.25, -span * 0.6)], B = V(0, -span * 0.12, -span * 0.5);
  [[O, E], [E, W], [W, T[0]], [W, T[1]], [W, T[2]]].forEach(([a, b], i) => stick(g, a, b, span * (i < 2 ? 0.045 : 0.025), span * 0.02, m.horn, 5, 'horn'));
  spike(g, [W.x, W.y, W.z], [sd * 0.3, 1, 0.3], span * 0.18, span * 0.03, m.claw, 4, 'claw');
  const mid = (a, b) => a.clone().lerp(b, 0.5).lerp(W, 0.22);
  const tris = [[W, T[0], mid(T[0], T[1])], [W, mid(T[0], T[1]), T[1]], [W, T[1], mid(T[1], T[2])], [W, mid(T[1], T[2]), T[2]], [W, T[2], E], [E, T[2], mid(T[2], B)], [E, mid(T[2], B), B], [E, B, O]];
  const pos = []; tris.forEach(t => t.forEach(p => pos.push(p.x, p.y, p.z)));
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.computeVertexNormals();
  g.add(M(gg, m.fin, 'fin')); return g;
}
/* feathered wing (birds, griffins): layers of flat feathers */
function featherWing(sd, span, cols, o = {}) {
  const g = new THREE.Group(); const fm = cols.map(c => typeof c === 'string' ? F(c, { side: THREE.DoubleSide }) : c);
  const arm = [V(0, 0, 0), V(sd * span * 0.35, span * 0.12, -span * 0.02), V(sd * span * 0.7, span * 0.18, -span * 0.08)];
  stick(g, arm[0], arm[1], span * 0.06, span * 0.045, fm[0], 5, 'body'); stick(g, arm[1], arm[2], span * 0.045, span * 0.03, fm[0], 5, 'body');
  const rows = [[11, 0.5, 1], [9, 0.32, 0], [7, 0.18, 0]];
  rows.forEach(([n, len, layer], ri) => {
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), along = arm[1].clone().lerp(arm[2], 0).lerp(arm[0], 0); const p = arm[0].clone().lerp(arm[2], 0.1 + t * 0.9);
      const L = span * len * (layer ? (0.55 + t * 0.75) : 1) * (1 + (o.long || 0) * t);
      const mat = fm[(o.colOf ? o.colOf(ri, i, n) : ri) % fm.length];
      const f = M(BOX(), mat, ri === 0 ? 'accent' : 'body'); const ang = sd * (-0.15 - t * 0.7);
      f.position.set(p.x + sd * Math.sin(-ang * sd) * 0.0, p.y + 0.002 * ri, p.z - L * 0.45); f.rotation.set(0, ang, 0); f.scale.set(span * 0.09, span * 0.012, L);
      const pv = put(g, new THREE.Group(), [p.x, p.y + 0.004 * (2 - ri), p.z], [0, ang, 0]); f.position.set(0, 0, -L * 0.45); f.rotation.set(0, 0, 0); pv.add(f);
      void along;
      if (o.stars && ri === 0 && i % 2 === 0) { const st = M(starGeo(span * 0.05), o.stars, 'accent'); st.position.set(0, span * 0.014, -L * 0.55); st.rotation.x = -Math.PI / 2; pv.add(st); }
    }
  });
  return g;
}
function starGeo(r) { return geo('star' + r.toFixed(3), () => { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.42 : r; i ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } return new THREE.ExtrudeGeometry(sh, { depth: r * 0.3, bevelEnabled: false }); }); }

/* ---------- the beast object ---------- */
function beast(S) {
  const root = new THREE.Group(); root.name = 'atomix';
  const inner = put(root, new THREE.Group());
  return { S, root, inner, chains: [], jaws: [], heads: [], legs: [], wings: [], tails: [], anims: [], anchors: { back: [] }, mouths: [], float: 0, pose: { jaw: 0, lunge: 0, rear: 0, hit: 0 } };
}
function addHead(B, holder, ho, pitch = 0) {
  const h = head(B.S, B.m, ho); const piv = put(holder, new THREE.Group(), null, [pitch, 0, 0]); piv.add(h.g);
  B.jaws.push(h.jaw); B.heads.push(piv); B.mouths.push(h.mouth); if (h.g.userData.chains) B.chains.push(...h.g.userData.chains);
  if (!B.anchors.head) { B.anchors.head = h.g; B.anchors.mouth = h.mouth; B.anchors.top = put(h.g, new THREE.Group(), [0, ho.s * 1.3, ho.s * 0.4]); }
  return h;
}

/* four-legged beasts */
const QK = {
  fox: { L: 1.35, H: 0.72, r: 0.3, nl: 0.32, nu: 0.38, hs: 0.34, h: { snout: 1.15, ears: 'tall', nose: 1, w: 0.8 }, feet: 'paw', tail: { type: 'fluffy', len: 1.25, r: 0.13, up: 0.6 } },
  kitsune: { L: 1.35, H: 0.75, r: 0.29, nl: 0.32, nu: 0.42, hs: 0.34, h: { snout: 1.1, ears: 'tall', nose: 1, w: 0.8 }, feet: 'paw', tail: { type: 'fluffy', len: 1.3, r: 0.12, up: 0.85 }, tails: 5, glowy: 1 },
  wolf: { L: 1.6, H: 0.9, r: 0.36, nl: 0.35, nu: 0.35, hs: 0.38, h: { snout: 1.25, ears: 'pointy', nose: 1, teeth: 1, fangs: 1, mane: 'ruff' }, feet: 'claw', tail: { type: 'fluffy', len: 1.0, r: 0.11, up: 0.25, droop: 0.4 } },
  hound: { L: 1.7, H: 0.95, r: 0.42, nl: 0.3, nu: 0.3, hs: 0.34, h: { snout: 1.1, ears: 'pointy', nose: 1, teeth: 1, fangs: 1, mane: 'ruff' }, feet: 'claw', tail: { type: 'thick', len: 1.2, r: 0.11, up: 0.4, spikes: 1 }, heads: 3, spikes: 0.5 },
  tiger: { L: 1.7, H: 0.85, r: 0.37, nl: 0.25, nu: 0.25, hs: 0.38, h: { snout: 0.55, ears: 'round', nose: 1, fangs: 1, w: 0.95 }, feet: 'paw', tail: { type: 'thin', len: 1.2, r: 0.08, up: 0.5 } },
  lion: { L: 1.75, H: 0.95, r: 0.42, chest: 0.5, nl: 0.25, nu: 0.3, hs: 0.4, h: { snout: 0.6, ears: 'round', nose: 1, fangs: 1, mane: 'lion', w: 0.95 }, feet: 'paw', tail: { type: 'thin', len: 1.1, r: 0.07, up: 0.3, tuft: 1 } },
  bull: { L: 1.85, H: 0.95, r: 0.5, chest: 0.7, hump: 1, nl: 0.22, nu: 0.05, hs: 0.42, h: { snout: 0.7, ears: 'pointy', nose: 1, horns: 'bull', w: 1.0, sw: 1.3 }, feet: 'hoof', tail: { type: 'thin', len: 0.9, r: 0.06, up: -0.3, tuft: 1 } },
  ram: { L: 1.45, H: 0.82, r: 0.44, nl: 0.25, nu: 0.25, hs: 0.36, h: { snout: 0.8, ears: 'round', horns: 'ram', nose: 1 }, feet: 'hoof', tail: { type: 'stub', len: 0.25, r: 0.12 }, wool: 1 },
  bear: { L: 1.6, H: 0.8, r: 0.55, chest: 0.4, nl: 0.25, nu: 0.15, hs: 0.42, h: { snout: 0.75, ears: 'round', nose: 1, fangs: 1, w: 1.0, sw: 1.1 }, feet: 'claw', tail: { type: 'stub', len: 0.2, r: 0.12 } },
  unicorn: { L: 1.6, H: 1.1, r: 0.34, nl: 0.45, nu: 0.6, hs: 0.32, h: { snout: 1.45, ears: 'pointy', horns: 'unicorn', hornGlow: 1, w: 0.75, sh: 1.3 }, feet: 'hoof', tail: { type: 'horse', len: 1.0, r: 0.07, up: -0.2, droop: 0.4 }, mane: 1 },
  qilin: { L: 1.6, H: 1.05, r: 0.35, nl: 0.42, nu: 0.55, hs: 0.33, h: { snout: 1.25, ears: 'fins', horns: 'antlers', whiskers: 1, teeth: 1, w: 0.8 }, feet: 'hoof', tail: { type: 'horse', len: 1.0, r: 0.07, up: 0.3 }, mane: 1, flameMane: 1, spikes: 0.35 },
  stag: { L: 1.55, H: 1.05, r: 0.34, nl: 0.42, nu: 0.55, hs: 0.31, h: { snout: 1.2, ears: 'pointy', horns: 'antlers', nose: 1, w: 0.75 }, feet: 'hoof', tail: { type: 'stub', len: 0.2, r: 0.08 } },
  griffin: { L: 1.65, H: 0.9, r: 0.4, chest: 0.5, nl: 0.35, nu: 0.45, hs: 0.36, h: { beak: 1, snout: 1.1, ears: 'tuft', crest: 'feathers', noBrow: 0 }, feet: 'claw', tail: { type: 'thin', len: 1.1, r: 0.07, up: 0.35, tuft: 1 }, wings: 'feather' },
  dragon: { L: 1.9, H: 0.85, r: 0.42, chest: 0.3, nl: 0.62, nu: 0.7, hs: 0.36, h: { snout: 1.35, ears: 'frill', horns: 'dragon', teeth: 1, fangs: 1, crest: 'spikes', w: 0.85 }, feet: 'claw', tail: { type: 'thick', len: 1.8, r: 0.24, up: 0.25, spikes: 1 }, wings: 'bat', spikes: 0.7, band: 3 },
  croc: { L: 2.1, H: 0.36, r: 0.32, sprawl: 1, nl: 0.12, nu: 0.02, hs: 0.32, h: { snout: 2.3, teeth: 1, w: 0.85, sw: 1.2, sh: 0.7, eyeY: 0.4, eyeOut: 0.3 }, feet: 'claw', tail: { type: 'thick', len: 1.9, r: 0.28, up: 0.05, spikes: 1, sway: 0.25 }, spikes: 0.45, flat: 1.3 },
  salamander: { L: 1.6, H: 0.38, r: 0.28, sprawl: 1, nl: 0.12, nu: 0.05, hs: 0.34, h: { snout: 0.4, ears: 'frill', w: 1.1, round: 1, eyeY: 0.35 }, feet: 'paw', tail: { type: 'thick', len: 1.4, r: 0.22, up: 0.1, sway: 0.3 }, flat: 1.2 },
  toad: { L: 0.85, H: 0.42, r: 0.55, sprawl: 0.9, nl: 0.04, nu: 0.05, hs: 0.5, h: { snout: 0.15, w: 1.2, h: 0.7, round: 1, eyeY: 0.6, eyeR: 0.2, tongue: 1 }, feet: 'paw', tail: null, warts: 1 }
};
function buildQuad(B, o) {
  const { S, m, inner } = B, L = o.L, H = o.H, r = o.r;
  const hipY = H + r * 0.15, shY = H + r * 0.25 + (o.hump ? r * 0.25 : 0);
  const spine = new Chain(inner, {
    n: 7, sides: 8, mat: m.body, belly: m.belly, flat: o.flat || 1,
    band: o.band ? m.accent : null, bandEvery: o.band || 0, bandOff: 1,
    spike: o.spikes ? { mat: m.horn, every: 1, size: t => r * 0.9 * o.spikes * (0.6 + 0.4 * Math.sin(t * Math.PI)) } : null,
    r: (t, tm) => r * (0.82 + 0.25 * Math.sin(Math.PI * (0.15 + 0.7 * t)) + (o.chest || 0) * 0.3 * t) * (1 + Math.sin(tm * 2.2) * 0.015),
    path: (t, tm, out) => out.set(0, hipY + (shY - hipY) * t + Math.sin(Math.PI * t) * r * 0.2 + (o.hump ? Math.max(0, Math.sin(Math.PI * (t - 0.5) * 2)) * r * 0.25 : 0), -L / 2 + L * t)
  });
  B.chains.push(spine); spine.segs.forEach((s, i) => { if (i % 2 === 1) B.anchors.back.push(put(s, new THREE.Group(), [0, 0, r * 0.9])); });
  B.anchors.center = put(inner, new THREE.Group(), [0, H + r * 0.2, 0]); B.anchors.chest = put(inner, new THREE.Group(), [0, shY - r * 0.1, L / 2 + r * 0.4]);
  /* legs */
  const lr = r * (o.legR || 0.26) * (o.sprawl ? 1.05 : 1), lw = r * 0.62;
  for (const front of [true, false]) for (const sd of [-1, 1]) B.legs.push(leg(inner, m, V(sd * lw, (front ? shY : hipY) - r * 0.35, (front ? 1 : -1) * L * 0.36), { len: (front ? shY : hipY) - r * 0.35, r: lr, sd, front, sprawl: o.sprawl, feet: o.feet }));
  /* necks and heads */
  const nh = o.heads || 1, n0 = V(0, shY + r * 0.15, L / 2 - r * 0.1);
  for (let k = 0; k < nh; k++) {
    const dx = nh > 1 ? (k - (nh - 1) / 2) * r * 1.1 : 0, hp = V(dx * 1.4, n0.y + o.nu, n0.z + o.nl + Math.abs(dx) * -0.2);
    const c1 = V(dx * 0.6, n0.y + o.nu * 0.8, n0.z + o.nl * 0.2), c2 = V(hp.x, hp.y, hp.z - o.nl * 0.45);
    const ph = k * 1.7;
    const neck = new Chain(inner, {
      n: Math.max(3, Math.round(o.nl / 0.12)), sides: 7, mat: o.mane ? m.body : m.body, belly: m.belly, flat: o.flat || 1,
      spike: o.mane ? { mat: o.flameMane ? m.glow : m.dark, role: o.flameMane ? 'glow' : 'mane', every: 1, size: () => r * 0.75, lean: -0.9, sides: 3 } : (o.spikes ? { mat: m.horn, every: 1, size: () => r * 0.6 * o.spikes } : null),
      r: t => r * (0.62 - t * 0.2) * (nh > 1 ? 0.8 : 1),
      path: (t, tm, out) => { bez(n0, c1, c2, hp, t, out); const sw = Math.sin(tm * 1.3 + ph) * 0.04 * t; out.x += sw; out.y += Math.sin(tm * 1.7 + ph) * 0.02 * t; return out; }
    });
    B.chains.push(neck);
    const ho = Object.assign({ s: o.hs * (nh > 1 ? 0.85 : 1) }, o.h);
    addHead(B, neck.end, ho, 0.1);
  }
  /* tail */
  if (o.tail) {
    const tn = o.tails || 1;
    for (let k = 0; k < tn; k++) { const side = tn > 1 ? (k - (tn - 1) / 2) * 0.55 : 0; B.tails.push(tailChain(inner, S, m, V(0, hipY + r * 0.1, -L / 2 - r * 0.2), Object.assign({}, o.tail, { side, n: o.tail.type === 'stub' ? 2 : 8 }))); }
    B.chains.push(...B.tails);
  }
  if (o.wings === 'bat') for (const sd of [-1, 1]) { const w = batWing(sd, 1.25, m); put(inner, w, [sd * r * 0.55, shY + r * 0.55, L * 0.22]); w.userData.sd = sd; B.wings.push(w); }
  if (o.wings === 'feather') for (const sd of [-1, 1]) { const w = featherWing(sd, 1.15, [S.belly, S.body, S.accent]); put(inner, w, [sd * r * 0.55, shY + r * 0.5, L * 0.22]); w.userData.sd = sd; B.wings.push(w); }
  if (o.wool) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; put(inner, M(ICO(), m.belly, 'belly'), [Math.cos(a) * r * 0.7, H + r * 0.3 + Math.sin(a) * r * 0.75, (S.v[i % 8] - 0.5) * L * 0.8], null, r * 0.42); }
  if (o.warts) for (let i = 0; i < 14; i++) { const a = S.v[i % 8] * TAU + i, y = S.v[(i + 3) % 8]; put(inner, M(SPH(5, 4), m.accent, 'accent'), [Math.cos(a) * r * 0.85, H + r * (0.2 + y * 0.6), Math.sin(a) * r * 0.5], null, r * 0.09); }
  if (o.glowy) { B.glowy = 1; }
}

/* birds */
function buildBird(B, o) {
  const { S, m, inner } = B; const r = o.r || 0.4, H = o.H ?? 0.75, fly = o.fly;
  if (fly) B.float = 0.5;
  const body = put(inner, M(SPH(9, 7), m.body), [0, H + r, 0], [-0.45, 0, 0], [r * 0.95, r * 1.0, r * 1.35]);
  put(inner, M(SPH(8, 6), m.belly, 'belly'), [0, H + r * 0.95, r * 0.5], [-0.55, 0, 0], [r * 0.8, r * 0.95, r * 0.8]);
  void body;
  B.anchors.center = put(inner, new THREE.Group(), [0, H + r, 0]); B.anchors.chest = put(inner, new THREE.Group(), [0, H + r * 1.1, r * 0.9]);
  for (let i = 0; i < 5; i++) B.anchors.back.push(put(inner, new THREE.Group(), [0, H + r * (1.7 - i * 0.12), -r * (i * 0.3 - 0.2)]));
  const n0 = V(0, H + r * 1.5, r * 0.55), hp = V(0, H + r * 2.35, r * 1.0);
  const neck = new Chain(inner, { n: 3, sides: 7, mat: o.neckM || m.body, r: () => r * 0.42, path: (t, tm, out) => { out.copy(n0).lerp(hp, t); out.y += Math.sin(tm * 2.4) * 0.015 * t; return out; } });
  B.chains.push(neck);
  addHead(B, neck.end, Object.assign({ s: r * 0.62, beak: 1, snout: 0.9, eyeZ: 0.62, eyeX: 0.7, w: 0.85, h: 0.85, noBrow: 0 }, o.h), 0.05);
  if (!fly) for (const sd of [-1, 1]) {
    const g = put(inner, new THREE.Group(), [sd * r * 0.4, H + r * 0.3, -r * 0.05]);
    stick(g, V(0, 0, 0), V(0, -H * 0.55, -r * 0.2), r * 0.16, r * 0.1, m.body); stick(g, V(0, -H * 0.55, -r * 0.2), V(0, -H + r * 0.05, r * 0.05), r * 0.07, r * 0.06, o.legM || m.horn, 5, 'horn');
    for (let k = -1; k <= 1; k++) spike(g, [k * r * 0.1, -H + r * 0.05, r * 0.05], [k * 0.4, -0.1, 1], r * 0.35, r * 0.05, o.legM || m.horn, 4, 'claw');
    spike(g, [0, -H + r * 0.05, 0], [0, -0.1, -1], r * 0.22, r * 0.04, o.legM || m.horn, 4, 'claw'); B.legs.push(g);
  } else {
    for (const sd of [-1, 1]) { const g = put(inner, new THREE.Group(), [sd * r * 0.3, H + r * 0.25, -r * 0.4]); stick(g, V(0, 0, 0), V(0, -r * 0.4, -r * 0.4), r * 0.07, r * 0.05, m.horn, 5, 'horn'); for (let k = -1; k <= 1; k++) spike(g, [0, -r * 0.4, -r * 0.4], [k * 0.4, -0.6, 0.6], r * 0.28, r * 0.04, m.claw, 4, 'claw'); }
  }
  const span = o.span || 1.3;
  for (const sd of [-1, 1]) { const w = featherWing(sd, span, o.wingCols || [S.body, S.dark, S.accent], o.wingO || {}); put(inner, w, [sd * r * 0.7, H + r * 1.45, r * 0.2]); w.userData.sd = sd; w.userData.folded = !!o.folded; B.wings.push(w); }
  /* tail */
  const tg = put(inner, new THREE.Group(), [0, H + r * 0.75, -r * 1.15], [0.35, 0, 0]);
  if (o.tail === 'flame') { for (let k = 0; k < 5; k++) { const sd = (k - 2) * 0.22; const c = new Chain(tg, { n: 10, sides: 5, mat: k % 2 ? m.glow : m.accent, role: k % 2 ? 'glow' : 'accent', r: t => r * 0.11 * (1 - t * 0.7) * (t > 0.85 ? 2.2 : 1), path: (t, tm, out) => out.set(sd * t * 1.4 + Math.sin(tm * 2.5 + t * 4 + k) * 0.08 * t, -t * 0.4 + Math.sin(t * 3) * 0.25, -t * 1.6 * (1 - Math.abs(sd) * 0.4)) }); B.chains.push(c); } }
  else if (o.tail === 'sickle') { [o.tailCols || [S.dark]].flat().forEach((c, k) => { const mt = F(c, { side: THREE.DoubleSide }); for (let j = 0; j < 3; j++) { const sd = (j - 1) * 0.25 + (k - 1) * 0.08; const ch = new Chain(tg, { n: 8, sides: 4, mat: mt, flat: 2.2, r: t => r * 0.12 * (1 - t * 0.6), path: (t, tm, out) => out.set(sd * t, Math.sin(t * 2.6) * 0.75 * (1 - k * 0.15) + Math.sin(tm * 2 + t * 3) * 0.03, -t * 0.7 - t * t * 0.3) }); B.chains.push(ch); } }); }
  else { const cols = o.tailCols || [S.dark, S.body]; for (let k = 0; k < 9; k++) { const a = (k - 4) * 0.16; const f = M(BOX(), F(cols[k % cols.length], { side: THREE.DoubleSide }), 'body'); const pv = put(tg, new THREE.Group(), null, [0, a, 0]); put(pv, f, [0, 0, -r * 0.7], null, [r * 0.28, r * 0.03, r * 1.4]); } }
  B.tailG = tg;
  if (o.crestFlame) B.flames = 1;
}

/* serpents: a coil on the ground and a neck that rises to the head */
function coilPath(o) {
  const tc = o.tc, P0 = V(), T0 = V(), A = V(), Bc = V(), Cc = V(), Dd = V();
  return (t, tm, out) => {
    const loops = o.loops, R0 = o.R, y0 = o.r0;
    const coil = (u, res) => { const ang = o.a0 + u * loops * TAU, rad = R0 * (1 - 0.5 * u); return res.set(Math.cos(ang) * rad, y0 * (0.95 + u * loops * 1.25), Math.sin(ang) * rad - o.back); };
    if (t <= tc) { coil(t / tc, out); out.y += Math.sin(tm * 1.5 + t * 9) * 0.008; return out; }
    coil(1, P0); coil(0.995, T0); T0.subVectors(P0, T0).normalize();
    const u = (t - tc) / (1 - tc), Hh = o.H, hz = o.headZ;
    A.copy(P0); Bc.copy(P0).addScaledVector(T0, 0.25).add(_b.set(0, Hh * 0.55, 0)); Cc.set(0, Hh * 0.92, hz - o.neckBack); Dd.set(Math.sin(tm * 0.9) * 0.06, Hh + Math.sin(tm * 1.4) * 0.04, hz);
    bez(A, Bc, Cc, Dd, u, out); out.x += Math.sin(tm * 1.6 + u * 5) * 0.035 * u * (1 - u) * 4; return out;
  };
}
function buildSerpent(B, o) {
  const { S, m, inner } = B; const r = o.r;
  const path = coilPath(o);
  const body = new Chain(inner, {
    n: o.n || 46, sides: 8, mat: m.body, belly: m.belly, band: o.bandM || m.accent, bandEvery: o.bandEvery || 4, bandRole: o.bandRole,
    spike: o.spikeM ? { mat: o.spikeM, role: o.spikeRole || 'horn', every: o.spikeEvery || 1, size: t => r * (o.spikeS || 1.1) * (0.4 + 0.6 * Math.sin(Math.PI * t)), t0: o.spikeT0 ?? 0.05, t1: 0.97, lean: -0.7, thin: 0.5, sides: 3 } : null,
    fins: o.fins ? { mat: o.fins, every: 3, size: t => r * 0.9 * Math.sin(Math.PI * t), t0: 0.1, t1: 0.9 } : null,
    r: t => r * (t < 0.08 ? 0.25 + t / 0.08 * 0.75 : t > o.tc ? (1 - (t - o.tc) / (1 - o.tc) * (o.neckThin ?? 0.35)) : 1), path
  });
  B.chains.push(body); B.body = body;
  body.segs.forEach((s, i) => { if (i % 4 === 0 && i > body.segs.length * o.tc) B.anchors.back.push(put(s, new THREE.Group(), [0, 0, r])); });
  B.anchors.center = put(inner, new THREE.Group(), [0, o.H * 0.45, o.headZ * 0.4]);
  const ci = Math.round(body.segs.length * (o.tc + (1 - o.tc) * 0.75)); B.anchors.chest = put(body.segs[ci], new THREE.Group(), [0, 0, -r * 1.1]);
  if (!o.noHead) addHead(B, body.end, Object.assign({ s: r * (o.headS || 2.2) }, o.h), o.pitch || 0);
  return body;
}

/* scorpions, spiders, beetles */
function buildBug(B, kind) {
  const { S, m, inner } = B;
  B.anchors.center = put(inner, new THREE.Group(), [0, 0.5, 0]);
  if (kind === 'spider') {
    put(inner, M(SPH(9, 7), m.body), [0, 0.72, -0.55], [0.2, 0, 0], [0.62, 0.52, 0.72]);
    put(inner, M(SPH(8, 6), m.accent, 'accent'), [0, 1.08, -0.6], [0.4, 0, 0], [0.25, 0.08, 0.35]);
    put(inner, M(SPH(8, 6), m.dark), [0, 0.55, 0.25], null, [0.36, 0.28, 0.4]);
    const hg = put(inner, new THREE.Group(), [0, 0.58, 0.45]); const h = addHead(B, hg, { s: 0.3, snout: 0, eyes: 8, eyeR: 0.12, eyeY: 0.2, eyeZ: 0.75, noBrow: 1, w: 0.9 }, 0); void h;
    for (const sd of [-1, 1]) spike(B.jaws[0], [sd * 0.09, -0.02, 0.38], [sd * 0.2, -1, 0.5], 0.22, 0.05, m.claw, 4, 'tooth');
    for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) { const g = put(inner, new THREE.Group(), [sd * 0.25, 0.6, 0.38 - i * 0.16]); const a = (i - 1.5) * 0.45; const k1 = V(sd * 0.75 * Math.cos(a), 0.6, 0.75 * Math.sin(-a) + 0.1), k2 = V(sd * 1.25 * Math.cos(a), -0.6, 1.2 * Math.sin(-a) + 0.15); stick(g, V(0, 0, 0), k1, 0.07, 0.05, m.body); stick(g, k1, k2, 0.05, 0.02, m.dark); B.legs.push(g); }
    B.anchors.back.push(put(inner, new THREE.Group(), [0, 1.2, -0.6]));
  } else if (kind === 'scorpion') {
    const body = new Chain(inner, { n: 6, sides: 8, mat: m.body, belly: m.belly, flat: 1.4, band: m.accent, bandEvery: 2, r: t => 0.3 * (1 - t * 0.2), path: (t, tm, out) => out.set(0, 0.45, -0.5 + t * 1.0) }); B.chains.push(body);
    const tail = new Chain(inner, { n: 10, sides: 7, mat: m.body, band: m.accent, bandEvery: 2, r: t => 0.18 * (1 - t * 0.45), path: (t, tm, out) => { const a = t * Math.PI * 1.15; return out.set(Math.sin(tm * 1.5) * 0.05 * t, 0.45 + Math.sin(a) * 1.0, -0.5 - Math.sin(a * 0.5) * 0.7 + (t > 0.5 ? (t - 0.5) * 0.9 : 0)); } }); B.chains.push(tail); B.tails.push(tail);
    put(tail.end, M(SPIKE(5), m.glow, 'glow'), [0, 0, 0.05], [Math.PI / 2 + 0.6, 0, 0], [0.12, 0.45, 0.12]); put(tail.end, M(SPH(7, 5), m.accent, 'accent'), null, null, 0.17);
    const hg = put(inner, new THREE.Group(), [0, 0.48, 0.5]); addHead(B, hg, { s: 0.28, snout: 0.25, eyes: 4, eyeR: 0.13, eyeY: 0.35, noBrow: 1, w: 1.1, h: 0.6 }, 0);
    for (const sd of [-1, 1]) { const g = put(inner, new THREE.Group(), [sd * 0.25, 0.45, 0.45]); const e = V(sd * 0.55, 0.15, 0.35), w = V(sd * 0.45, 0.2, 0.85); stick(g, V(0, 0, 0), e, 0.09, 0.07, m.body); stick(g, e, w, 0.07, 0.07, m.body); put(g, M(SPH(7, 5), m.body), [w.x, w.y, w.z + 0.1], null, [0.17, 0.12, 0.25]); const c1 = put(g, new THREE.Group(), [w.x, w.y, w.z + 0.25]); put(c1, M(SPIKE(4), m.accent, 'accent'), [sd * 0.05, 0.02, 0], [Math.PI / 2, 0, 0], [0.07, 0.35, 0.05]); put(c1, M(SPIKE(4), m.accent, 'accent'), [-sd * 0.05, -0.02, 0], [Math.PI / 2, 0, -sd * 0.4], [0.06, 0.3, 0.04]); B.jaws.push(c1); }
    for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) { const g = put(inner, new THREE.Group(), [sd * 0.25, 0.45, 0.25 - i * 0.22]); const k1 = V(sd * 0.55, 0.25, -i * 0.05), k2 = V(sd * 0.85, -0.45, -i * 0.1); stick(g, V(0, 0, 0), k1, 0.05, 0.04, m.body); stick(g, k1, k2, 0.04, 0.015, m.dark); B.legs.push(g); }
    B.anchors.back.push(put(inner, new THREE.Group(), [0, 0.75, 0]));
  } else { /* beetle */
    put(inner, M(SPH(9, 7), m.dark), [0, 0.55, -0.1], null, [0.62, 0.42, 0.8]);
    for (const sd of [-1, 1]) put(inner, M(SPH(9, 6, 0), m.body), [sd * 0.3, 0.68, -0.15], [0, 0, -sd * 0.2], [0.34, 0.4, 0.78]);
    put(inner, M(BOX(), m.accent, 'accent'), [0, 0.98, -0.15], null, [0.04, 0.04, 1.2]);
    const hg = put(inner, new THREE.Group(), [0, 0.5, 0.6]); addHead(B, hg, { s: 0.3, snout: 0.2, eyes: 2, eyeR: 0.13, eyeY: 0.15, noBrow: 1, w: 1 }, 0);
    curvedHorn(B.anchors.head, [[0, 0.15, 0.35], [0, 0.5, 0.65], [0, 0.95, 0.55]], 0.09, m.horn);
    for (const sd of [-1, 1]) spike(B.jaws[0], [sd * 0.12, 0, 0.35], [-sd * 0.4, 0, 1], 0.22, 0.04, m.claw, 4, 'tooth');
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { const g = put(inner, new THREE.Group(), [sd * 0.4, 0.45, 0.35 - i * 0.35]); const k1 = V(sd * 0.4, 0.15, 0.05), k2 = V(sd * 0.65, -0.45, 0.1 - i * 0.05); stick(g, V(0, 0, 0), k1, 0.06, 0.045, m.dark); stick(g, k1, k2, 0.045, 0.02, m.dark); B.legs.push(g); }
    B.anchors.back.push(put(inner, new THREE.Group(), [0, 1, -0.15]));
  }
}

function buildTurtle(B) {
  const { S, m, inner } = B; const shellM = F('#ffffff', { map: skinTex(Object.assign({}, S, { pattern: 'hex', body: S.dark })) });
  put(inner, M(SPH(10, 6), shellM, 'body'), [0, 0.55, 0], null, [0.95, 0.62, 1.1]);
  put(inner, M(CYL(12), m.accent, 'accent'), [0, 0.42, 0], null, [1.0, 0.12, 1.15]);
  put(inner, M(SPH(10, 5), m.belly, 'belly'), [0, 0.38, 0], null, [0.92, 0.2, 1.05]);
  for (let i = 0; i < 5; i++) spike(inner, [0, 1.12 - Math.abs(i - 2) * 0.06, (i - 2) * 0.35], [0, 1, (i - 2) * 0.3], 0.28, 0.12, m.horn, 5);
  B.anchors.center = put(inner, new THREE.Group(), [0, 0.6, 0]); B.anchors.chest = put(inner, new THREE.Group(), [0, 0.5, 1.0]);
  for (let i = 0; i < 4; i++) B.anchors.back.push(put(inner, new THREE.Group(), [Math.cos(i * 1.6) * 0.4, 1.0, Math.sin(i * 1.6) * 0.45]));
  const n0 = V(0, 0.5, 0.9), hp = V(0, 0.8, 1.45);
  const neck = new Chain(inner, { n: 4, sides: 7, mat: m.body, belly: m.belly, r: () => 0.2, path: (t, tm, out) => { out.copy(n0).lerp(hp, t); out.y += Math.sin(t * 3) * 0.06 + Math.sin(tm * 1.5) * 0.02 * t; return out; } }); B.chains.push(neck);
  addHead(B, neck.end, { s: 0.32, snout: 0.45, beak: 1, eyeY: 0.25, w: 0.9 }, 0.1);
  for (const [x, z] of [[-0.75, 0.6], [0.75, 0.6], [-0.75, -0.6], [0.75, -0.6]]) B.legs.push(leg(inner, m, V(x * 0.9, 0.45, z), { len: 0.45, r: 0.12, sd: Math.sign(x), front: z > 0, sprawl: 0.7, feet: 'claw' }));
  B.tails.push(tailChain(inner, S, m, V(0, 0.45, -1.05), { type: 'thick', len: 0.4, r: 0.1, n: 3, up: 0 })); B.chains.push(...B.tails);
}

function buildJelly(B) {
  const { S, m, inner } = B; B.float = 0.9;
  const dome = F(S.glow, { op: 0.55, e: S.glow, ei: 0.55, smooth: false, side: THREE.DoubleSide, r: 0.15 });
  const bell = put(inner, M(new THREE.SphereGeometry(1, 12, 6, 0, TAU, 0, Math.PI * 0.55), dome, 'glow'), [0, 1.3, 0], null, [0.8, 0.65, 0.8]);
  put(inner, M(SPH(8, 6), m.glow, 'glow'), [0, 1.35, 0], null, 0.28); put(inner, M(ICO(), m.accent, 'accent'), [0, 1.35, 0], null, 0.15);
  for (let k = 0; k < 12; k++) spike(inner, [Math.cos(k / 12 * TAU) * 0.78, 1.0, Math.sin(k / 12 * TAU) * 0.78], [Math.cos(k / 12 * TAU), -1.5, Math.sin(k / 12 * TAU)], 0.25, 0.1, dome, 3, 'glow');
  B.bell = bell; B.anchors.center = put(inner, new THREE.Group(), [0, 1.2, 0]); B.anchors.head = bell; B.anchors.mouth = put(inner, new THREE.Group(), [0, 1.0, 0.3]); B.anchors.top = put(inner, new THREE.Group(), [0, 2.0, 0]); B.anchors.chest = B.anchors.center;
  for (let i = 0; i < 4; i++) B.anchors.back.push(put(inner, new THREE.Group(), [Math.cos(i * 1.57) * 0.45, 1.6, Math.sin(i * 1.57) * 0.45]));
  for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, rr = k % 3 === 0 ? 0.25 : 0.6; const c = new Chain(inner, { n: 9, sides: 5, mat: k % 3 === 0 ? m.accent : dome, role: k % 3 === 0 ? 'accent' : 'glow', r: t => (k % 3 === 0 ? 0.07 : 0.035) * (1 - t * 0.6), path: (t, tm, out) => out.set(Math.cos(a) * rr + Math.sin(tm * 1.6 + t * 4 + k) * 0.12 * t, 1.05 - t * 1.2, Math.sin(a) * rr + Math.cos(tm * 1.3 + t * 3 + k) * 0.12 * t) }); B.chains.push(c); }
  B.mouths.push(B.anchors.mouth);
}
function buildManta(B) {
  const { S, m, inner } = B; B.float = 0.7;
  const sh = new THREE.Shape(); sh.moveTo(0, 0.55); sh.quadraticCurveTo(0.35, 0.35, 1.25, -0.15); sh.quadraticCurveTo(0.55, -0.15, 0.25, -0.55); sh.lineTo(0, -0.5); sh.lineTo(0, 0.55);
  const half = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1, curveSegments: 6 });
  half.rotateX(-Math.PI / 2); half.translate(0, 0, 0);
  for (const sd of [-1, 1]) { const w = put(inner, new THREE.Group(), [0, 1.0, 0]); const mm = M(half, m.body); if (sd < 0) mm.scale.x = -1; w.add(mm); w.userData.sd = sd; B.wings.push(w); }
  put(inner, M(SPH(8, 6), m.belly, 'belly'), [0, 0.98, 0.05], null, [0.32, 0.12, 0.6]);
  for (const sd of [-1, 1]) spike(inner, [sd * 0.18, 1.0, 0.5], [sd * 0.1, 0, 1], 0.35, 0.07, m.dark, 4, 'horn');
  put(inner, M(SPH(8, 6), m.glow, 'glow'), [0, 1.08, 0.1], null, [0.1, 0.05, 0.1]);
  const tail = new Chain(inner, { n: 10, sides: 4, mat: m.dark, r: t => 0.04 * (1 - t * 0.8), path: (t, tm, out) => out.set(Math.sin(tm * 2 + t * 5) * 0.12 * t, 1.0 + Math.sin(tm * 1.5 + t * 3) * 0.05, -0.5 - t * 1.4) }); B.chains.push(tail);
  B.anchors.center = put(inner, new THREE.Group(), [0, 1.0, 0]); B.anchors.mouth = put(inner, new THREE.Group(), [0, 0.98, 0.6]); B.anchors.head = put(inner, new THREE.Group(), [0, 1.05, 0.45]); B.anchors.top = put(inner, new THREE.Group(), [0, 1.6, 0.2]); B.anchors.chest = B.anchors.center;
  for (const [x, z] of [[-0.5, 0], [0.5, 0], [0, -0.2], [0, 0.25]]) B.anchors.back.push(put(inner, new THREE.Group(), [x, 1.12, z]));
  const h = new THREE.Group(); h.position.set(0, 1.05, 0.38); inner.add(h);
  const ex = 0.22; for (const sd of [-1, 1]) { put(h, M(SPH(8, 6), m.socket, 'eye'), [sd * ex, 0.03, 0], null, 0.06); put(h, M(SPH(8, 6), m.eye, 'eye'), [sd * ex, 0.03, 0.03], null, 0.045); }
  B.mouths.push(B.anchors.mouth);
}
function buildKraken(B) {
  const { S, m, inner } = B;
  const mantle = put(inner, M(SPH(10, 8), m.body), [0, 1.55, -0.25], [-0.5, 0, 0], [0.62, 1.0, 0.58]);
  for (const sd of [-1, 1]) spike(inner, [sd * 0.4, 2.1, -0.55], [sd, 0.6, -0.6], 0.5, 0.15, m.fin, 3, 'horn');
  const hg = put(inner, new THREE.Group(), [0, 0.95, 0.15]); addHead(B, hg, { s: 0.45, snout: 0, eyes: 2, eyeR: 0.2, eyeY: 0.1, eyeX: 0.75, w: 0.95, h: 0.8 }, 0); void mantle;
  B.anchors.center = put(inner, new THREE.Group(), [0, 1.1, 0]); B.anchors.chest = put(inner, new THREE.Group(), [0, 0.95, 0.5]);
  for (let i = 0; i < 4; i++) B.anchors.back.push(put(inner, new THREE.Group(), [Math.sin(i) * 0.3, 1.6 + i * 0.2, -0.5 - i * 0.12]));
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + 0.2, front = Math.cos(a) > 0.3; const c = new Chain(inner, { n: 11, sides: 6, mat: m.body, belly: m.belly, r: t => 0.13 * (1 - t * 0.85), path: (t, tm, out) => { const curl = t * t * 2.2 * (front ? 1.4 : 1); const rr = 0.25 + t * 1.05; return out.set(Math.cos(a) * rr + Math.sin(tm * 1.4 + k + t * 3) * 0.08 * t, 0.85 - t * 0.75 + Math.max(0, Math.sin(curl + tm * 0.8 + k)) * 0.35 * t + (front ? t * 0.3 : 0), Math.sin(a) * rr * 0.9 + 0.15); } }); B.chains.push(c); B.tails.push(c); }
}
function buildMoth(B) {
  const { S, m, inner } = B; B.float = 0.8;
  const body = new Chain(inner, { n: 6, sides: 7, mat: m.body, band: m.accent, bandEvery: 2, r: t => 0.2 * Math.sin(Math.PI * (0.15 + t * 0.8)) + 0.05, path: (t, tm, out) => out.set(0, 1.0 + t * 0.35, -0.6 + t * 1.0) }); B.chains.push(body);
  const hg = put(inner, new THREE.Group(), [0, 1.36, 0.42]); addHead(B, hg, { s: 0.26, snout: 0, eyes: 2, eyeR: 0.24, eyeY: 0.05, eyeX: 0.8, round: 1, noBrow: 1, w: 0.9 }, 0);
  for (const sd of [-1, 1]) { const c = new Chain(B.anchors.head, { n: 6, sides: 4, mat: m.accent, role: 'accent', r: () => 0.02, path: (t, tm, out) => out.set(sd * (0.1 + t * 0.3), 0.15 + t * 0.45, 0.1 + t * 0.15 - t * t * 0.3) }); B.chains.push(c); for (let k = 1; k < 6; k++) { const p = c.point(k / 6, 0); spike(B.anchors.head, [p.x, p.y, p.z], [sd, 0.2, 0.4], 0.12, 0.012, m.accent, 3, 'accent'); } }
  const wingTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = S.body; g.fillRect(0, 0, w, h); g.fillStyle = S.dark; g.fillRect(0, 0, w, 12); for (let i = 0; i < 2; i++) { const x = 40 + i * 50, y = 64; g.fillStyle = S.accent; g.beginPath(); g.arc(x, y, 20, 0, TAU); g.fill(); g.fillStyle = S.dark; g.beginPath(); g.arc(x, y, 12, 0, TAU); g.fill(); g.fillStyle = S.glow; g.beginPath(); g.arc(x - 3, y - 3, 5, 0, TAU); g.fill(); } g.strokeStyle = S.belly; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0, 64); g.lineTo(w, i * 25); g.stroke(); } });
  const wm = F('#ffffff', { map: wingTex, side: THREE.DoubleSide });
  for (const sd of [-1, 1]) { const w = put(inner, new THREE.Group(), [sd * 0.12, 1.25, 0.1]); const s1 = new THREE.Shape(); s1.moveTo(0, 0); s1.quadraticCurveTo(0.6, 0.9, 1.25, 0.65); s1.quadraticCurveTo(1.0, 0.0, 0.55, -0.15); s1.lineTo(0, 0); const s2 = new THREE.Shape(); s2.moveTo(0, -0.05); s2.quadraticCurveTo(0.8, -0.2, 0.75, -0.7); s2.quadraticCurveTo(0.3, -0.75, 0, -0.05);
    for (const sh of [s1, s2]) { const gg = new THREE.ShapeGeometry(sh, 6); gg.rotateX(-Math.PI / 2); const mm = M(gg, wm, 'fin'); if (sd < 0) mm.scale.x = -1; w.add(mm); }
    w.userData.sd = sd; B.wings.push(w); }
  B.anchors.center = put(inner, new THREE.Group(), [0, 1.2, 0]); B.anchors.chest = B.anchors.center;
  for (let i = 0; i < 4; i++) B.anchors.back.push(put(inner, new THREE.Group(), [0, 1.35 + i * 0.05, -0.4 + i * 0.25]));
}

/* ---------- the custom designs ---------- */
/* a flat diamond plate (an octahedron squashed thin), used for the sea dragon's armor and crown */
function plate(parent, pos, rot, w, h0, mat) { put(parent, M(OCT(), mat, 'accent'), pos, rot, [w, h0, w * 0.22]); }
function buildSeaDragon(B) {
  const { S, m } = B; m.gold = F('#E8C34A', { m: 0.8, r: 0.22 }); m.fin = m.gold; m.accent = m.gold; m.horn = m.gold;
  const scuteA = F('#49E3C6', { r: 0.35 }), scuteB = F('#6FF0D8', { r: 0.3 });
  const n = 58, tc = 0.6;
  const body = buildSerpent(B, { r: 0.17, n, tc, loops: 1.75, R: 0.95, r0: 0.17, a0: 0.4, back: 0.05, H: 2.05, headZ: 0.55, neckBack: 0.55, bandEvery: 3, bandM: m.gold, headS: 2.3,
    h: { snout: 1.6, teeth: 1, fangs: 1, ears: 'fins', horns: 'back', hornS: 1.3, whiskers: 1, w: 0.78, h: 0.7, sw: 1.5, sh: 1.25, eyeY: 0.3, eyeX: 0.7 } });
  /* hand-set diamond scutes down the whole spine, replacing the flat belly strip */
  for (let i = 0; i < n; i++) { const seg = body.segs[i]; if (seg.userData.belly) seg.userData.belly.visible = false;
    if (i % 2) continue; const r = seg.userData.r || 0.17; plate(seg, [0, 0, -r * 0.62], [0, 0, 0], r * 1.5, r * 2.1, (i / 2) % 2 ? scuteB : scuteA); }
  /* a row of gold diamond plates down the neck, growing toward the head like armor */
  for (let i = Math.round(n * tc); i < n; i += 2) {
    const t = (i + 0.5) / n, r = body.segs[i].userData.r || 0.17, sz = 0.16 + 0.22 * ((t - tc) / (1 - tc));
    plate(body.segs[i], [0, 0, r * 0.75], [-0.55, 0, 0], sz, sz * 1.5, m.gold);
  }
  /* shoulder plates flaring from the sides where the neck rises from the coil */
  const sh = Math.round(n * (tc + 0.06));
  for (const sd of [-1, 1]) plate(body.segs[sh], [sd * 0.13, 0, 0.05], [0.2, sd * 0.6, sd * 0.7], 0.15, 0.24, m.gold);
  /* little clawed arms near the top of the body, like the reference */
  const si = Math.round(n * 0.8);
  for (const sd of [-1, 1]) { const g = put(body.segs[si], new THREE.Group(), [sd * 0.15, 0, -0.05]); const e = V(sd * 0.32, -0.05, -0.12), h = V(sd * 0.42, 0.18, -0.3); stick(g, V(0, 0, 0), e, 0.07, 0.05, m.body); stick(g, e, h, 0.05, 0.04, m.body); for (let k = -1; k <= 1; k++) spike(g, [h.x, h.y, h.z], [sd * 0.4 + k * 0.3, 0.6, -0.8], 0.14, 0.025, m.claw, 4, 'claw'); }
  /* a fanned gold crown on the head, biggest plate at the centre, plus a glowing forehead gem */
  const hd = B.anchors.head, hs = 0.17 * 2.3;
  const crown = put(hd, new THREE.Group(), [0, hs * 0.58, -hs * 0.1]);
  for (let k = -3; k <= 3; k++) { const a = k * 0.3, sz = hs * (0.78 - Math.abs(k) * 0.12); plate(crown, [Math.sin(a) * hs * 0.45, Math.abs(Math.cos(a)) * hs * 0.25, -Math.abs(k) * hs * 0.05], [-0.65 - Math.abs(k) * 0.1, a * 0.6, a], sz, sz * 1.5, m.gold); }
  put(hd, M(ICO(), F(S.glow, { e: S.glow, ei: 1.6, op: 0.95 }), 'glow'), [0, hs * 0.6, hs * 0.52], null, hs * 0.14);
  B.jawRest = 0.24;
  B.theme = 'water';
}
function buildCobra(B) {
  const { S, m } = B;
  m.accent = F('#7CFF4F', { e: '#5BFF2E', ei: 1.3, r: 0.4 }); m.glow = F('#7CFF4F', { e: '#7CFF4F', ei: 1.6 });
  const body = buildSerpent(B, { r: 0.16, n: 54, tc: 0.62, loops: 1.6, R: 0.9, r0: 0.16, a0: 2.2, back: 0.15, H: 1.85, headZ: 0.45, neckBack: 0.35, bandEvery: 3, bandM: m.accent, bandRole: 'glow', spikeM: m.glow, spikeRole: 'glow', spikeEvery: 2, spikeS: 0.35, spikeT0: 0.1, headS: 1.9, neckThin: 0.2, pitch: -0.05,
    h: { snout: 0.75, fangs: 1, tongue: 1, w: 0.95, sw: 1.25, sh: 0.7, eyeY: 0.3, eyeX: 0.7, crest: null } });
  /* the hood: wide, curved, with a glowing radiation pattern on the front and glowing spine stripes on the back */
  const hoodTex = (front) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#1a1f19'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2f362c'; g.lineWidth = 2; for (let y = 0; y < h; y += 14) for (let x = ((y / 14) % 2) * 9; x < w; x += 18) { g.beginPath(); g.arc(x, y, 9, 0, Math.PI); g.stroke(); } });
  const hoodGlow = (front) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9CFF5A'; g.fillStyle = '#9CFF5A'; g.lineCap = 'round'; g.shadowColor = '#9CFF5A'; g.shadowBlur = 10;
    if (front) { const cx = w / 2, cy = h * 0.42; for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + k * TAU / 3; g.beginPath(); g.moveTo(cx + Math.cos(a - 0.5) * 16, cy + Math.sin(a - 0.5) * 16); g.arc(cx, cy, 58, a - 0.5, a + 0.5); g.arc(cx, cy, 16, a + 0.5, a - 0.5, true); g.fill(); } g.beginPath(); g.arc(cx, cy, 10, 0, TAU); g.fill(); g.lineWidth = 6; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(cx - 20 - k * 10, h * 0.72 + k * 12); g.lineTo(cx, h * 0.78 + k * 12); g.lineTo(cx + 20 + k * 10, h * 0.72 + k * 12); g.stroke(); } g.lineWidth = 4; g.beginPath(); g.ellipse(cx, cy, 104, 96, 0, 0, TAU); g.stroke(); }
    else { g.lineWidth = 8; g.beginPath(); g.moveTo(w / 2, 10); g.lineTo(w / 2, h - 10); g.stroke(); for (let k = 0; k < 9; k++) { const y = 30 + k * 24; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2 - 50 + k * 2, y + 14); g.lineTo(w / 2, y); g.lineTo(w / 2 + 50 - k * 2, y + 14); g.stroke(); } g.beginPath(); g.ellipse(w * 0.3, h * 0.35, 14, 22, 0.3, 0, TAU); g.fill(); g.beginPath(); g.ellipse(w * 0.7, h * 0.35, 14, 22, -0.3, 0, TAU); g.fill(); } });
  const sh = new THREE.Shape(); sh.moveTo(0, -0.5); sh.bezierCurveTo(0.5, -0.35, 0.62, 0.15, 0.36, 0.5); sh.bezierCurveTo(0.2, 0.62, -0.2, 0.62, -0.36, 0.5); sh.bezierCurveTo(-0.62, 0.15, -0.5, -0.35, 0, -0.5);
  const hg = new THREE.ShapeGeometry(sh, 14); const pos = hg.attributes.position, uv = hg.attributes.uv;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i); pos.setZ(i, x * x * 0.9); uv.setXY(i, x / 1.24 + 0.5, y + 0.5); }
  hg.computeVertexNormals();
  const hs0 = 0.16 * 1.9;
  const hold = put(body.end, new THREE.Group(), [0, -hs0 * 1.0, -hs0 * 0.55], [-0.12, 0, 0]);
  const front = M(hg, F('#ffffff', { map: hoodTex(1), em: hoodGlow(1), e: '#ffffff', ei: 1.4, side: THREE.FrontSide }), 'hood');
  const back = M(hg, F('#ffffff', { map: hoodTex(0), em: hoodGlow(0), e: '#ffffff', ei: 1.2, side: THREE.BackSide }), 'hood');
  for (const h of [front, back]) { put(hold, h, [0, 0, 0], null, [1.0, 1.2, 0.7]); }
  B.hood = hold;
  /* the fission core glowing in its throat, and uranium-glass crystals floating around it */
  const core = put(body.segs[Math.round(body.segs.length * 0.84)], M(ICO(), m.glow, 'glow'), [0, 0, -0.17], null, 0.075); core.userData.pulse = 1; B.core = core;
  const cr = put(B.inner, new THREE.Group(), [0, 0.9, 0.1]); B.crystals = cr;
  const cm = F('#9CFF5A', { e: '#5BFF2E', ei: 0.9, op: 0.8, r: 0.15, m: 0.2 });
  for (let i = 0; i < 6; i++) { const c = M(OCT(), cm, 'glow'); c.scale.set(0.06, 0.14, 0.06); c.userData.o = [i / 6 * TAU, 1.1 + (i % 2) * 0.25, 0.3 + (i % 3) * 0.35]; cr.add(c); }
  B.theme = 'toxic';
}
function buildEagle(B) {
  const { S, m } = B;
  m.white = F('#F7F4EC'); m.accent = F('#F2B21C', { m: 0.3, r: 0.4 });
  const red = F('#C8202F', { side: THREE.DoubleSide }), white = F('#F4F1EA', { side: THREE.DoubleSide }), blue = F('#1E3A8A', { side: THREE.DoubleSide });
  const starM = F('#ffffff', { e: '#ffffff', ei: 0.6 });
  buildBird(B, { r: 0.45, H: 0.7, span: 1.55, neckM: m.white, legM: m.accent, h: { beakC: m.accent, crest: null }, wingCols: [blue, white, red], wingO: { long: 0.3, colOf: (ri, i) => ri === 0 ? (i % 2 ? 1 : 2) : ri === 1 ? 0 : 0 }, tailCols: ['#F4F1EA', '#E9E4D8'] });
  /* white head */
  B.anchors.head.traverse(o => { if (o.isMesh && o.userData.role === 'body') o.material = m.white; });
  B.theme = 'sky';
}
function buildRooster(B) {
  const { S, m } = B;
  const red = F('#D62839'), white = F('#F4F1EA', { side: THREE.DoubleSide }), blue = F('#1E3A8A', { side: THREE.DoubleSide });
  buildBird(B, { r: 0.46, H: 0.62, span: 1.0, folded: 1, neckM: F('#F0EBDD'), legM: F('#E8B33A'), h: { beakC: F('#E8B33A'), crest: null, snout: 0.7 }, wingCols: [blue, white, F('#D62839', { side: THREE.DoubleSide })], tail: 'sickle', tailCols: ['#1E3A8A', '#F4F1EA', '#D62839'] });
  const hd = B.anchors.head, s = 0.46 * 0.62;
  for (let k = 0; k < 4; k++) put(hd, M(SPH(6, 5), red, 'accent'), [0, s * (0.75 + Math.sin(k) * 0.08), s * (0.75 - k * 0.22)], null, [s * 0.1, s * (0.28 - k * 0.03), s * 0.16]);
  for (const sd of [-1, 1]) put(hd, M(SPH(6, 5), red, 'accent'), [sd * s * 0.08, -s * 0.45, s * 1.05], null, [s * 0.1, s * 0.2, s * 0.12]);
  /* beret, tricolour scarf and two baguettes on its back */
  const beret = F('#151515', { r: 0.9 });
  put(hd, M(SPH(10, 5), beret, 'beret'), [s * 0.12, s * 0.72, s * 0.35], [0.1, 0, -0.3], [s * 0.85, s * 0.28, s * 0.85]); put(hd, M(SPIKE(5), beret, 'beret'), [s * 0.12, s * 0.95, s * 0.35], null, [s * 0.05, s * 0.18, s * 0.05]);
  const sc = put(B.inner, new THREE.Group(), [0, 0.62 + 0.46 * 1.62, 0.46 * 0.62]);
  [blue, white, red].forEach((c, i) => put(sc, M(new THREE.TorusGeometry(0.19, 0.045, 5, 10), c, 'scarf'), [0, -i * 0.04, 0], [Math.PI / 2 + 0.25, 0, 0]));
  put(sc, M(BOX(), red, 'scarf'), [0.1, -0.18, 0.15], [0.3, 0, 0.3], [0.09, 0.28, 0.025]);
  const bread = F('#D49A4E', { r: 0.85 }), cut = F('#F3D9A2', { r: 0.9 });
  const bg = put(B.inner, new THREE.Group(), [0, 1.25, -0.42]); B.baguettes = bg;
  for (const sd of [-1, 1]) { const b = put(bg, new THREE.Group(), [sd * 0.12, 0, 0], [0.35, 0, sd * 0.5]); put(b, M(geo('bag', () => new THREE.CapsuleGeometry(0.075, 0.9, 3, 7)), bread, 'bread'), null, null, null); for (let k = 0; k < 4; k++) put(b, M(BOX(), cut, 'bread'), [0, -0.3 + k * 0.2, 0.07], [0.5, 0, 0], [0.05, 0.1, 0.015]); }
  B.theme = 'paris';
}

/* ---------- build ---------- */
export function buildBeast(z, info) {
  const S = specOf(z, info), B = beast(S); B.m = mats(S); B.info = info; const k = S.kind;
  const mk = modelKeyFor(z, info.fam); const usedModel = !!(mk && hasModel(mk) && buildModel(B, mk)); if (usedModel) S.model = mk;
  if (usedModel) { /* rigged Blender model */ }
  else if (k === 'seadragon') buildSeaDragon(B);
  else if (k === 'cobra') buildCobra(B);
  else if (k === 'eagle') buildEagle(B);
  else if (k === 'rooster') buildRooster(B);
  else if (k === 'phoenix') { buildBird(B, { r: 0.42, H: 0.55, fly: 1, span: 1.6, tail: 'flame', wingCols: [S.body, S.accent, '#FFE9A8'], wingO: { long: 0.5 }, h: { crest: 'flame' } }); }
  else if (k === 'serpent') { const ghost = S.fam === 'ng'; if (ghost) B.m.body = F(S.glow, { op: 0.6, e: S.glow, ei: 0.4 }); buildSerpent(B, { r: 0.15, n: 46, tc: 0.58, loops: 1.6, R: 0.85, r0: 0.15, a0: S.v[0] * 6, back: 0.1, H: 1.7, headZ: 0.45, neckBack: 0.4, bandEvery: S.v[1] < 0.5 ? 3 : 0, spikeM: S.v[2] < 0.5 ? B.m.horn : null, spikeEvery: 2, spikeS: 0.7, headS: 2.1, h: { snout: 0.8, fangs: 1, tongue: 1, w: 0.95, sw: 1.15, sh: 0.7, eyeY: 0.3, horns: S.v[3] < 0.35 ? 'back' : null } }); }
  else if (k === 'hydra') { const body = buildSerpent(B, { r: 0.22, n: 30, tc: 0.75, loops: 1.2, R: 0.85, r0: 0.22, a0: 1, back: 0.25, H: 0.9, headZ: 0.1, neckBack: 0.2, bandEvery: 3, spikeM: B.m.horn, spikeS: 1.0, noHead: 1, neckThin: 0 });
    for (let j = 0; j < 3; j++) { const dx = (j - 1) * 0.55, ph = j * 2.1; const n0 = V(0, 0.95, 0.15), hp = V(dx * 1.3, 1.9 - Math.abs(dx) * 0.4, 0.75 - Math.abs(dx) * 0.2); const c1 = V(dx * 0.4, 1.5, 0.0), c2 = V(hp.x, hp.y, hp.z - 0.35);
      const nk = new Chain(B.inner, { n: 10, sides: 7, mat: B.m.body, belly: B.m.belly, band: B.m.accent, bandEvery: 3, spike: { mat: B.m.horn, size: () => 0.14, every: 1 }, r: t => 0.15 * (1 - t * 0.3), path: (t, tm, out) => { bez(n0, c1, c2, hp, t, out); out.x += Math.sin(tm * 1.2 + ph) * 0.08 * t; out.y += Math.sin(tm * 1.6 + ph) * 0.05 * t; return out; } }); B.chains.push(nk);
      addHead(B, nk.end, { s: 0.3, snout: 1.3, teeth: 1, fangs: 1, horns: 'back', ears: 'frill', w: 0.85 }, 0.05); }
    void body; }
  else if (k === 'scorpion' || k === 'spider' || k === 'beetle') buildBug(B, k);
  else if (k === 'turtle') buildTurtle(B);
  else if (k === 'jelly') buildJelly(B);
  else if (k === 'manta') buildManta(B);
  else if (k === 'kraken') buildKraken(B);
  else if (k === 'moth') buildMoth(B);
  else { const o = JSON.parse(JSON.stringify(QK[k] || QK.wolf)); if (S.v[4] < 0.3 && !o.spikes && k !== 'unicorn') o.spikes = 0.35; if (k === 'kitsune') { o.tails = 3 + Math.floor(S.v[5] * 7); if (S.fam === 'ng') B.m.body = F(S.glow, { op: 0.7, e: S.glow, ei: 0.5 }); } if (o.h && S.v[6] < 0.25 && !o.h.horns && k !== 'toad') o.h.horns = 'back'; if (o.h && S.v[7] < 0.2) o.h.eyes = 3; buildQuad(B, o); }
  if (!B.anchors.top) B.anchors.top = put(B.inner, new THREE.Group(), [0, 2, 0]);
  if (!B.anchors.center) B.anchors.center = put(B.inner, new THREE.Group(), [0, 1, 0]);
  if (!B.anchors.chest) B.anchors.chest = B.anchors.center;
  if (!B.anchors.mouth) B.anchors.mouth = B.anchors.chest;
  /* fit every beast into the same size so the arena framing works */
  for (const c of B.chains) c.update(0);
  B.root.updateMatrixWorld(true);
  if (!usedModel) {
    const box = new THREE.Box3().setFromObject(B.inner), sz = box.getSize(V());
    const sc = Math.min(2.1 / Math.max(0.5, sz.y), 2.7 / Math.max(sz.x, sz.z));
    B.inner.scale.setScalar(sc); B.inner.position.y = -box.min.y * sc + B.float * 0.35;
    B.inner.position.z = -((box.min.z + box.max.z) / 2) * sc * 0.6;
    B.size = sz.multiplyScalar(sc); B.baseY = B.inner.position.y; B.scale = sc;
  }
  Object.defineProperty(B.root.userData, 'beast', { value: B, enumerable: false, configurable: true });
  return B;
}

/* idle motion and move poses (jaw, lunge, rear) */
export function animateBeast(B, t, dt) {
  const p = B.pose;
  if (B.model) { animateModel(B, t, dt); return; }
  for (const c of B.chains) c.update(t);
  for (const j of B.jaws) j.rotation.x = (B.jawRest || 0.06) + Math.max(0, Math.sin(t * 0.7)) * 0.05 + p.jaw * 0.75;
  for (const h of B.heads) h.rotation.x = 0.1 - p.rear * 0.45 + p.lunge * 0.35 + Math.sin(t * 1.1) * 0.03;
  B.wings.forEach(w => { const sd = w.userData.sd; const fast = B.float ? 1 : 0; const flap = w.userData.folded ? (0.15 + Math.sin(t * 2) * 0.05 + p.rear * 0.6) : (Math.sin(t * (fast ? 5 : 1.6)) * (fast ? 0.45 : 0.12) + p.rear * 0.5 - p.lunge * 0.3);
    if (B.S.kind === 'manta') w.rotation.z = sd * Math.sin(t * 2.2) * 0.45; else if (w.userData.folded) { w.rotation.set(0, sd * -1.25, sd * (0.15 + flap)); } else w.rotation.set(0, sd * -0.2, sd * flap); });
  if (B.float) B.inner.position.y = B.baseY + Math.sin(t * 1.6) * 0.08;
  else B.inner.position.y = B.baseY;
  if (B.bell) { const k = 1 + Math.sin(t * 2.4) * 0.08; B.bell.scale.set(0.8 * k, 0.65 / k, 0.8 * k); }
  if (B.core) B.core.scale.setScalar(0.075 * (1 + Math.sin(t * 6) * 0.25));
  if (B.crystals) B.crystals.children.forEach(c => { const [a, y, rr] = c.userData.o; const an = a + t * 0.6; c.position.set(Math.cos(an) * (0.9 + rr * 0.3), y - 0.9 + Math.sin(t * 1.5 + a) * 0.08, Math.sin(an) * (0.9 + rr * 0.3)); c.rotation.y = t * 2 + a; });
  B.legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 1.3 + i) * 0.02 + (i < 2 ? -p.lunge * 0.4 : p.lunge * 0.25) + Math.sin((p.wt || 0) + (i % 2) * Math.PI + (i < 2 ? 0 : Math.PI)) * 0.5 * (p.walk || 0); });
  B.inner.rotation.x = -p.rear * 0.12 + p.lunge * 0.06;
  if (B.flames || B.S.kind === 'phoenix') B.root.traverse(o => { if (o.userData.flick) o.scale.y = o.userData.sy0 ? o.userData.sy0 * (1 + Math.sin(t * 12 + o.id) * 0.15) : (o.userData.sy0 = o.scale.y); });
}
