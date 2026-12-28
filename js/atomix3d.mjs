/* Atomix 3D: the arena, mutation forms, Ultimate mode, move effects and the practice battle.
   Beasts come from atomix-beasts.mjs. */
import { createBloom } from './bloom.mjs';
import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { V, rng, canvasTex, dotTex, F, M, put, geo, OCT, DOD, ICO, buildBeast, animateBeast, TYPE_NAME, kindOf, preloadModel, modelKeyFor } from './atomix-beasts.mjs';
export { TYPE_NAME, kindOf, modelKeyFor };
export { MODEL_NAME } from './models.mjs';
export { tickForm };
export const preloadFor = (z, inf) => preloadModel(modelKeyFor(z, inf.fam));
/* names of the strongest move (the Finisher) of every model */
const FIN_NAME = { spider: 'Silk of Ruin', frog: 'Tremor Leap', mammoth: 'Titan Stampede', chameleon: 'Prismatic Lash', golem: 'Mountain Fall', dino: 'Primal Roar', scorpion: 'Venom Sovereign', tortoise: 'Gaia Collapse', qilin: 'Divine Inferno', cobra: 'Triple Fission', eagle: 'Liberty Dive', rooster: 'Baguette Barrage', seaborg: 'Tidal Crown', vulture: 'Carrion Beacon', bat: 'Midnight Requiem' };
const TAU = Math.PI * 2;
const col = c => new THREE.Color(c);
const ease = k => 1 - Math.pow(1 - k, 3);
const glowMat = (c, op = 0.9, side) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: side || THREE.FrontSide });

/* ---------- textures for forms and effects ---------- */
const TX = {};
const keepT = t => { t.userData.keep = 1; return t; };
const tx = (k, f) => TX[k] || (TX[k] = keepT(f()));
const starsTex = () => cracksTex();
const cracksTex = () => tx('cracks', () => canvasTex(128, 128, (g, w, h) => { const R = rng(9); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 4; for (let i = 0; i < 12; i++) { let x = R() * w, y = R() * h; g.lineWidth = 1 + R() * 2.5; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (R() - .5) * 40; y += (R() - .5) * 40; g.lineTo(x, y); } g.stroke(); } }));
const staticTex = () => tx('static', () => { const t = canvasTex(64, 64, (g, w, h) => { for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const v = Math.random(); g.fillStyle = v < 0.08 ? '#ff2a6d' : v < 0.16 ? '#05d9e8' : v < 0.5 ? '#fff' : '#000'; g.fillRect(x, y, 2, 2); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
const diskTex = () => tx('disk', () => canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(128, 128, 40, 128, 128, 128); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.32, 'rgba(255,240,220,1)'); gr.addColorStop(0.5, 'rgba(255,150,80,.9)'); gr.addColorStop(0.75, 'rgba(160,80,255,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.beginPath(); g.arc(128, 128, 50 + i * 2, Math.random() * 6, Math.random() * 6 + 2); g.stroke(); } }));
const galaxyTex = () => tx('galaxy', () => canvasTex(256, 256, (g, w, h) => { const R = rng(3); for (let i = 0; i < 2600; i++) { const arm = i % 3, d = Math.pow(R(), 0.7), a = arm * TAU / 3 + d * 5.5 + (R() - .5) * 0.6; const x = 128 + Math.cos(a) * d * 120, y = 128 + Math.sin(a) * d * 120; g.fillStyle = 'rgba(' + (d < .25 ? '255,240,210' : R() < .5 ? '140,170,255' : '230,140,255') + ',' + (0.85 - d * 0.6) + ')'; g.fillRect(x, y, 1.6, 1.6); } const gr = g.createRadialGradient(128, 128, 0, 128, 128, 40); gr.addColorStop(0, 'rgba(255,245,220,1)'); gr.addColorStop(1, 'rgba(255,245,220,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }));
const runeTex = () => tx('rune', () => canvasTex(256, 256, (g, w, h) => { g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(128, 128, 118, 0, TAU); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(128, 128, 100, 0, TAU); g.stroke(); g.beginPath(); g.arc(128, 128, 60, 0, TAU); g.stroke(); for (let k = 0; k < 6; k++) { const a = k * TAU / 6; g.beginPath(); g.moveTo(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100); g.lineTo(128 + Math.cos(a + TAU / 3) * 100, 128 + Math.sin(a + TAU / 3) * 100); g.stroke(); } g.font = 'bold 16px monospace'; g.fillStyle = '#fff'; g.textAlign = 'center'; for (let k = 0; k < 18; k++) { const a = k * TAU / 18; g.save(); g.translate(128 + Math.cos(a) * 109, 128 + Math.sin(a) * 109); g.rotate(a + Math.PI / 2); g.fillText('ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒ'[k], 0, 5); g.restore(); } }));
const swirlTex = (c1, c2, c3) => canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = c1; g.fillRect(0, 0, w, h); g.translate(256, 256);
  for (let arm = 0; arm < 3; arm++) { g.strokeStyle = arm % 2 ? c2 : c3; for (let k = 0; k < 3; k++) { g.lineWidth = 22 - k * 6; g.globalAlpha = 0.35 + k * 0.25; g.beginPath(); for (let i = 0; i <= 80; i++) { const t = i / 80, a = arm * TAU / 3 + t * 7.2, r = 10 + t * 236; i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); } }
  g.globalAlpha = 1; g.strokeStyle = c3; g.lineWidth = 10; g.beginPath(); g.arc(0, 0, 246, 0, TAU); g.stroke();
});

const checkTex = () => tx('check', () => { const t = canvasTex(64, 64, (g, w, h) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#10201b' : '#eef7f3'; g.fillRect(x * 8, y * 8, 8, 8); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t; });
const glyphTex = ch => tx('gl' + ch, () => canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '96px "Segoe UI Symbol","Noto Sans Symbols 2","DejaVu Sans",serif'; g.lineWidth = 5; g.strokeStyle = '#0b1512'; g.strokeText(ch, 64, 70); g.fillStyle = '#fafafa'; g.fillText(ch, 64, 70); }));
const badgeTex = () => tx('badge', () => canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#26c2a3'; g.beginPath(); g.arc(64, 64, 54, 0, TAU); g.fill(); g.lineWidth = 6; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.font = '900 64px "DejaVu Sans",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!!', 64, 68); }));
const boardTex = () => tx('board', () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#ffd76a'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#0e1a17' : '#d9f3ea'; g.fillRect(10 + x * 29.5, 10 + y * 29.5, 29.5, 29.5); } }));
const heartGeo = () => geo('heart', () => { const s = 1, sh = new THREE.Shape(); sh.moveTo(0, -0.9 * s); sh.bezierCurveTo(1.2 * s, -0.1 * s, 0.8 * s, 0.9 * s, 0, 0.45 * s); sh.bezierCurveTo(-0.8 * s, 0.9 * s, -1.2 * s, -0.1 * s, 0, -0.9 * s); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.35, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 2, curveSegments: 10 }); g.center(); return g; });
const crescentGeo = () => geo('cres', () => { const sh = new THREE.Shape(); sh.absarc(0, 0, 1, -1.2, 1.2, false); sh.absarc(0.35, 0, 0.78, 1.15, -1.15, true); return new THREE.ShapeGeometry(sh, 20); });

/* ---------- mutation forms ---------- */
export const FORMS = {
  0: { c: null, n: 'Normal' }, 1: { c: '#5B8CFF', n: 'Planetary' }, 2: { c: '#FFB547', n: 'Star' }, 3: { c: '#FF6A3D', n: 'Impact' }, 4: { c: '#FFD76A', n: 'Solar System' },
  5: { c: '#9B6BFF', n: 'Black Hole' }, 6: { c: '#3FD9D2', n: 'Rift' }, 11: { c: '#5CC8FF', n: 'Universe' }, 7: { c: '#B48CFF', n: 'Multiverse' }, 8: { c: '#FF6AD5', n: 'Omniverse' },
  9: { c: '#FFE7A0', n: 'Absolute' }, 12: { c: '#FF2E2E', n: 'Determination' }, 10: { c: '#FFF4D6', n: 'The One Before All' }, 13: { c: '#FFFFFF', n: '???' }, 14: { c: '#26C2A3', n: 'Chess' }
};
export const FORM_MOVE = { 1: 'Moonfall', 2: 'Solar Flare', 3: 'Meteor Storm', 4: 'Orbit Barrage', 5: 'Blackhole', 6: 'Rift Tear', 11: 'Galaxy Spiral', 7: 'Echo Strike', 8: 'Crystal Cascade', 9: 'Absolute Judgement', 12: 'Determined Slash', 10: 'Genesis Ray', 13: '█▓▒░ ???', 14: 'Brilliant Sacrifice' };
function eachMesh(o, fn) { o.traverse(c => { if (c.isMesh && c.userData.role) fn(c, c.userData.role); }); }
function snapshot(B) {
  if (B.matBase) return; B.matBase = new Map();
  eachMesh(B.root, m => { const mt = m.material; if (!B.matBase.has(mt)) B.matBase.set(mt, { color: mt.color.clone(), emissive: mt.emissive.clone(), ei: mt.emissiveIntensity, em: mt.emissiveMap, op: mt.opacity, tr: mt.transparent, dw: mt.depthWrite, metal: mt.metalness, rough: mt.roughness, map: mt.map }); });
}
function restore(B) { for (const [mt, b] of B.matBase) { mt.color.copy(b.color); mt.emissive.copy(b.emissive); mt.emissiveIntensity = b.ei; mt.emissiveMap = b.em; mt.opacity = b.op; mt.transparent = b.tr; mt.depthWrite = b.dw; mt.metalness = b.metal; mt.roughness = b.rough; mt.map = b.map; mt.needsUpdate = true; } }
function tint(B, roles, c, k, o = {}) {
  const C = col(c), done = new Set();
  eachMesh(B.root, (m, r) => { if (!roles.includes(r) || done.has(m.material) || m.userData.formFx) return; const mt = m.material; done.add(mt);
    mt.color.lerp(C, k); if (o.e != null) { mt.emissive.set(o.e); mt.emissiveIntensity = o.ei ?? 0.5; } if (o.em) { mt.emissiveMap = o.em; mt.emissive.set(o.e || '#ffffff'); mt.emissiveIntensity = o.ei ?? 1; }
    if (o.op != null) { mt.transparent = true; mt.opacity = o.op; mt.depthWrite = false; } if (o.metal != null) mt.metalness = o.metal; if (o.rough != null) mt.roughness = o.rough; if (o.noMap) mt.map = null; mt.needsUpdate = true; });
}
/* attach a form part to an anchor inside the beast; parts keep the same world size whatever the beast's scale */
function attach(B, anchor, obj) { obj.scale.multiplyScalar(1 / B.scale); obj.traverse(c => { c.userData.formFx = 1; c.castShadow = false; }); anchor.add(obj); B.formObjs.push(obj); return obj; }
function addRoot(B, obj) { obj.traverse(c => { c.userData.formFx = 1; c.castShadow = false; }); B.root.add(obj); B.formObjs.push(obj); return obj; }
function disposeObj(o) { o.traverse(c => { if (c.geometry && !c.geometry.userData.keep) c.geometry.dispose(); if (c.material) (Array.isArray(c.material) ? c.material : [c.material]).forEach(m => { if (m.map && !m.map.userData.keep && m.map !== DOTT()) m.map.dispose(); if (m.emissiveMap && !m.emissiveMap.userData.keep) m.emissiveMap.dispose(); m.dispose(); }); }); }
const DOTT = () => { const t = dotTex(); t.userData.keep = 1; return t; };
const sprite = (c, s, op = 0.9) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOTT(), color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); sp.scale.setScalar(s); return sp; };
const wp = (o, out = V()) => o.getWorldPosition(out);
function orbiters(B, n, R, mk, speed, tilt = 0, y = 0) {
  const g = new THREE.Group(); g.rotation.set(tilt, 0, tilt * 0.4); g.position.y = y;
  for (let i = 0; i < n; i++) { const o = mk(i); o.userData.a = i / n * TAU; g.add(o); }
  addRoot(B, g); B.formAnims.push(t => { g.children.forEach((o, i) => { const a = o.userData.a + t * speed; o.position.set(Math.cos(a) * R, Math.sin(t * 1.3 + i) * 0.08, Math.sin(a) * R); if (o.userData.piece) o.rotation.y += 0.025; else { o.rotation.x += 0.02; o.rotation.y += 0.03; } }); }); return g;
}
function lightWings(B, n, len, c, op = 0.75) {
  const g = new THREE.Group(); const mt = glowMat(c, op, THREE.DoubleSide);
  for (const sd of [-1, 1]) for (let i = 0; i < n; i++) { const w = new THREE.Mesh(geo('lw', () => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.35, 0.12, 1, 0.05); sh.quadraticCurveTo(0.4, -0.08, 0, 0); return new THREE.ShapeGeometry(sh, 8); }), mt); w.scale.set(sd * len * (1 - i * 0.12), len * 0.9, 1); w.rotation.z = 0.5 - i * 0.45; g.add(w); }
  const a = attach(B, B.anchors.back[0] || B.anchors.center, g); B.formAnims.push(t => { g.children.forEach((w, i) => { w.rotation.z = 0.5 - (i % Math.max(1, n)) * 0.45 + Math.sin(t * 2 + i) * 0.06; }); }); return a;
}
function halo(B, r, c, y = 0.35, spin = 1) { const h = new THREE.Mesh(new THREE.TorusGeometry(r, 0.025, 6, 48), glowMat(c, 0.95)); h.rotation.x = Math.PI / 2; const g = new THREE.Group(); g.add(h); g.position.y = y; attach(B, B.anchors.top || B.anchors.head, g); B.formAnims.push(t => { h.rotation.z = t * spin; }); return g; }
function crown(B, c, n = 7) { const g = new THREE.Group(); const mt = glowMat(c, 0.95); for (let i = 0; i < n; i++) { const a = i / n * TAU; const sp = new THREE.Mesh(geo('crw', () => new THREE.ConeGeometry(0.05, 0.32, 4).translate(0, 0.16, 0)), mt); sp.position.set(Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22); sp.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); sp.scale.y = i % 2 ? 0.7 : 1.15; g.add(sp); } g.position.y = 0.1; attach(B, B.anchors.top || B.anchors.head, g); B.formAnims.push(t => { g.rotation.y = t * 0.8; }); return g; }
function backSpikes(B, mk) { (B.anchors.back.length ? B.anchors.back : [B.anchors.center]).forEach((a, i) => attach(B, a, mk(i))); }


/* ---------- chess pieces (turned on a lathe) ---------- */
const latheG = pts => new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(q[0], q[1])), 14);
function chessPiece(kind, mat) {
  const g = new THREE.Group(), base = [[0, 0], [0.5, 0], [0.52, 0.08], [0.4, 0.17], [0.3, 0.3]];
  const prof = {
    p: [...base, [0.18, 0.55], [0.3, 0.62], [0.16, 0.7], [0.28, 0.85], [0.22, 1.0], [0.1, 1.08], [0, 1.1]],
    r: [...base, [0.26, 0.8], [0.42, 0.9], [0.42, 1.1], [0, 1.1]],
    b: [...base, [0.2, 0.6], [0.34, 0.78], [0.26, 1.05], [0.1, 1.2], [0, 1.24]],
    q: [...base, [0.2, 0.7], [0.36, 0.92], [0.42, 1.14], [0.3, 1.2], [0.12, 1.3], [0, 1.34]],
    k: [...base, [0.2, 0.7], [0.36, 0.92], [0.42, 1.14], [0.3, 1.2], [0.14, 1.26], [0, 1.28]],
    n: [...base, [0.26, 0.7], [0.3, 0.8], [0, 0.8]]
  }[kind];
  const m = new THREE.Mesh(latheG(prof), mat); g.add(m);
  if (kind === 'r') for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.PI / 4, c = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.22), mat); c.position.set(Math.cos(a) * 0.34, 1.2, Math.sin(a) * 0.34); g.add(c); }
  if (kind === 'n') { const h = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.78, 0.5), mat); h.position.set(0, 1.12, 0.05); h.rotation.x = -0.28; g.add(h); const sn = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.42), mat); sn.position.set(0, 1.18, 0.4); sn.rotation.x = 0.25; g.add(sn); for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 4), mat); e.position.set(sx * 0.12, 1.58, -0.1); g.add(e); } }
  if (kind === 'q') for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, c = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 4), mat); c.position.set(Math.cos(a) * 0.26, 1.42, Math.sin(a) * 0.26); g.add(c); }
  if (kind === 'k') { const a = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.12), mat); a.position.y = 1.5; g.add(a); const b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.12), mat); b.position.y = 1.56; g.add(b); }
  g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  return g;
}

/* ---------- AWAKENING: the evolved body. New geometry on top of the beast, not just a recolour ---------- */
function awaken(B) {
  B.root.scale.multiplyScalar(1.25);
  /* gold on the trim only, so the creature keeps its own colours */
  tint(B, ['horn'], '#ffd76a', 0.85, { metal: 0.95, rough: 0.22, e: '#ffb000', ei: 0.45 });
  tint(B, ['accent'], '#ffd76a', 0.45, { metal: 0.9, rough: 0.25, e: '#ffb000', ei: 0.2 });
  tint(B, ['body'], '#2b1d0a', 0.08, { em: cracksTex(), e: '#ffb800', ei: 0.45 });
  tint(B, ['eye', 'glow'], '#fff6c8', 0.7, { e: '#fff1a8', ei: 1.6 });
  const gold = F('#ffd76a', { e: '#ffa800', ei: 0.5, m: 0.95, r: 0.22 }), goldD = F('#c0902f', { e: '#7a4a00', ei: 0.3, m: 0.9, r: 0.35 });
  crown(B, '#ffd76a', 9); halo(B, 0.42, '#ffe7a0', 1.25, 1.2);
  /* a tall second crown of blades and a flame of light above the head */
  const tiara = new THREE.Group(); for (let i = 0; i < 5; i++) { const sp = new THREE.Mesh(geo('awsp', () => new THREE.OctahedronGeometry(1).scale(0.07, 0.55, 0.05).translate(0, 0.55, 0)), gold); sp.rotation.z = (i - 2) * 0.28; sp.position.x = (i - 2) * 0.09; sp.scale.y = 1 - Math.abs(i - 2) * 0.18; tiara.add(sp); }
  tiara.position.y = 0.62; tiara.scale.setScalar(0.62); attach(B, B.anchors.top || B.anchors.head, tiara);
  /* spiked pauldrons on the shoulders */
  B.root.updateMatrixWorld(true);
  const headAt = (B.anchors.top || B.anchors.head).getWorldPosition(new THREE.Vector3());
  const shoulders = B.anchors.back.filter(a => a.getWorldPosition(new THREE.Vector3()).distanceTo(headAt) > 2.2 * B.root.scale.x).slice(0, 2);
  shoulders.forEach((a, i) => { const g = new THREE.Group(); g.scale.setScalar(0.7); const pl = new THREE.Mesh(geo('awpl', () => new THREE.IcosahedronGeometry(1, 0).scale(0.28, 0.16, 0.28)), goldD); g.add(pl); for (let k = 0; k < 3; k++) { const sp = new THREE.Mesh(geo('awps', () => new THREE.ConeGeometry(0.07, 0.34, 5).translate(0, 0.17, 0)), gold); sp.rotation.z = (k - 1) * 0.55; sp.position.y = 0.08; g.add(sp); } g.position.y = 0.12; attach(B, a, g); });
  /* solid wings of gold feathers, three tiers each, flapping slowly */
  const anchor = B.anchors.back[0] || B.anchors.center, wings = [];
  for (const sd of [-1, 1]) {
    const wg = new THREE.Group();
    for (let tier = 0; tier < 3; tier++) for (let i = 0; i < 6; i++) {
      const L = (1.5 - tier * 0.32) * (1 - i * 0.05), f = new THREE.Mesh(geo('awf', () => new THREE.OctahedronGeometry(1).scale(0.11, 1, 0.025).translate(0, 1, 0)), tier === 1 ? goldD : gold);
      f.scale.set(1, L, 1); f.rotation.z = sd * (-0.35 - i * 0.28 - tier * 0.04); f.position.set(sd * 0.1, tier * 0.1, -tier * 0.02); wg.add(f);
    }
    wg.position.set(sd * 0.12, 0.2, -0.05); attach(B, anchor, wg); wings.push([wg, sd]);
  }
  B.formAnims.push(t => { wings.forEach(([wg, sd]) => { wg.rotation.y = sd * (0.55 + Math.sin(t * 1.6) * 0.14); wg.rotation.z = Math.sin(t * 1.6) * 0.06 * sd; }); });
  lightWings(B, 4, 1.7, '#ffd98a', 0.16);
  /* a wheel of blades turning behind the back */
  const wheel = new THREE.Group(); for (let i = 0; i < 12; i++) { const bl = new THREE.Mesh(geo('awbl', () => new THREE.OctahedronGeometry(1).scale(0.09, 0.62, 0.03).translate(0, 1.55, 0)), i % 2 ? gold : goldD); bl.rotation.z = i / 12 * TAU; wheel.add(bl); }
  const wr = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.03, 6, 64), glowMat('#ffe7a0', 0.7)); wheel.add(wr); wheel.position.set(0, 1.35, -0.85); addRoot(B, wheel); B.formAnims.push(t => { wheel.rotation.z = t * 0.28; });
  const rays = new THREE.Group(); for (let i = 0; i < 14; i++) { const r = new THREE.Mesh(geo('ray', () => new THREE.PlaneGeometry(0.04, 1.4).translate(0, 0.9, 0)), glowMat('#ffd98a', 0.09, THREE.DoubleSide)); r.rotation.z = i / 14 * TAU; rays.add(r); } rays.position.set(0, 1.3, -0.8); addRoot(B, rays); B.formAnims.push(t => { rays.rotation.z = t * 0.12; });
  const rune = new THREE.Mesh(new THREE.RingGeometry(0.9, 2.3, 48), new THREE.MeshBasicMaterial({ map: runeTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  rune.rotation.x = -Math.PI / 2; rune.position.y = 0.05; addRoot(B, rune); B.formAnims.push(t => { rune.rotation.z = t * 0.35; rune.material.opacity = 0.8 + Math.sin(t * 2) * 0.15; });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.045, 8, 64), new THREE.MeshBasicMaterial({ color: 0xffd36a, transparent: true, opacity: 0.85, depthWrite: false })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.08; addRoot(B, ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.03, 8, 64), new THREE.MeshBasicMaterial({ color: 0x7df9ff, transparent: true, opacity: 0.7, depthWrite: false })); ring2.rotation.x = Math.PI / 2; ring2.position.y = 0.14; addRoot(B, ring2);
  const halo2 = new THREE.Mesh(new THREE.SphereGeometry(1.9, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.09, depthWrite: false, side: THREE.BackSide })); halo2.position.y = 1.2; addRoot(B, halo2);
  B.awake = { ring, ring2, halo: halo2 };
}

export function applyForm(B, form, ult) {
  snapshot(B); restore(B);
  if (B.formObjs) for (const o of B.formObjs) { o.parent && o.parent.remove(o); disposeObj(o); }
  B.formObjs = []; B.formAnims = []; B.echoes = []; B.glitch = 0; B.form = form; B.ult = !!ult;
  const f = FORMS[form] || FORMS[0], c = f.c || B.info.famColor, U = ult ? 1.45 : 1;
  B.fc = c;
  B.root.scale.setScalar(ult ? 1.16 : 1);
  const BODY = ['body', 'mane'], ALL = ['body', 'mane', 'belly', 'fin'];
  switch (form) {
    case 1: { tint(B, ['body', 'mane'], '#3c7fe0', 0.5); tint(B, ['belly'], '#6fcf7a', 0.45); tint(B, ['fin', 'horn'], '#d9c9a8', 0.5);
      const rock = F('#8a7560'), moon = F('#c9ccd4');
      backSpikes(B, i => { const g = new THREE.Group(); const r = new THREE.Mesh(DOD(), rock); r.scale.set(0.16, 0.11, 0.14).multiplyScalar(U); r.rotation.set(i, i * 2, 0); g.add(r); return g; });
      orbiters(B, ult ? 3 : 2, 1.6, i => { const m = new THREE.Mesh(ICO(), moon); m.scale.setScalar((0.16 - i * 0.03) * U); return m; }, 0.7, 0.25, 1.3);
      if (ult) { orbiters(B, 26, 2.0, i => { const m = new THREE.Mesh(DOD(), i % 3 ? rock : moon); m.scale.setScalar(0.05 + (i % 4) * 0.02); return m; }, 0.4, 0.35, 1.0); }
      break; }
    case 2: { tint(B, BODY, '#ff8f2e', 0.6, { e: '#ff5a00', ei: 0.55 }); tint(B, ['belly', 'accent', 'glow'], '#ffe27a', 0.6, { e: '#ffb000', ei: 0.8 }); tint(B, ['eye'], '#fff6c2', 0.8);
      const fl = glowMat('#ffb547', 0.85), fl2 = glowMat('#ff5a1f', 0.7);
      backSpikes(B, i => { const g = new THREE.Group(); for (let k = 0; k < 2; k++) { const s = new THREE.Mesh(geo('flame', () => new THREE.ConeGeometry(0.1, 0.5, 5).translate(0, 0.25, 0)), k ? fl2 : fl); s.scale.setScalar((k ? 1.3 : 1) * U); s.userData.flick = 1; g.add(s); } return g; });
      const cor = sprite('#ffb547', 2.2 * U, 0.55); addRoot(B, cor); B.formAnims.push(t => { wp(B.anchors.center, cor.position); B.root.worldToLocal(cor.position); cor.material.opacity = 0.45 + Math.sin(t * 7) * 0.08; });
      if (ult) { const w = lightWings(B, 4, 1.5, '#ff8a2e', 0.8); void w; }
      break; }
    case 3: { tint(B, BODY, '#2b2220', 0.75, { em: cracksTex(), e: '#ff5a1f', ei: 1.6 }); tint(B, ['belly', 'fin'], '#3a2a24', 0.7); tint(B, ['horn', 'accent'], '#ff8a3d', 0.4, { e: '#ff3d00', ei: 0.6 });
      const rock = F('#3a2c26', { e: '#ff4a10', ei: 0.4 });
      orbiters(B, ult ? 9 : 5, ult ? 1.75 : 1.45, i => { const g = new THREE.Group(); const r = new THREE.Mesh(DOD(), rock); r.scale.setScalar(0.12 + (i % 3) * 0.04); g.add(r); const s = sprite('#ff7a2e', 0.5, 0.8); g.add(s); return g; }, 1.2, 0.5, 1.1);
      if (ult) { const pool = new THREE.Mesh(new THREE.CircleGeometry(1.7, 24), glowMat('#ff4a10', 0.35)); pool.rotation.x = -Math.PI / 2; pool.position.y = 0.03; addRoot(B, pool); }
      break; }
    case 4: { tint(B, BODY, '#e8b84a', 0.35, { metal: 0.45, rough: 0.35 }); tint(B, ['accent'], '#fff2b0', 0.6, { e: '#ffcf4a', ei: 0.5 });
      const sun = new THREE.Group(); sun.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.2 * U, 1), F('#ffd24a', { e: '#ffb000', ei: 1.6 }))); sun.add(sprite('#ffcf4a', 1.1 * U, 0.7)); sun.position.y = 0.45; attach(B, B.anchors.top || B.anchors.head, sun);
      const pc = ['#7fb0ff', '#ff8a5c', '#7dffcf', '#ffd76a', '#c9a0ff', '#ff6a9a', '#a0ffd0', '#ffffff'];
      const n = ult ? 8 : 5;
      for (let i = 0; i < n; i++) { const r = 1.1 + i * 0.22; const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 4, 64), glowMat('#ffe7a0', 0.35)); ring.rotation.x = Math.PI / 2; const g = new THREE.Group(); g.add(ring); g.rotation.set(0.25 + i * 0.05, 0, 0.1 * i); g.position.y = 1.1; const p = new THREE.Mesh(ICO(), F(pc[i], { e: pc[i], ei: 0.3 })); p.scale.setScalar(0.07 + (i % 3) * 0.03); g.add(p); addRoot(B, g); B.formAnims.push(t => { const a = t * (0.9 - i * 0.08) + i * 1.7; p.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); }); }
      break; }
    case 5: { tint(B, ALL, '#1d1440', 0.74, { e: '#5a2db8', ei: ult ? 0.35 : 0.6 }); tint(B, ['eye', 'glow'], '#b48cff', 0.9, { e: '#9b6bff', ei: 2 }); tint(B, ['accent', 'horn'], '#2a1650', 0.6, { e: '#7b3bff', ei: 0.5 });
      const disk = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.9 * (ult ? 1.25 : 1), 64), new THREE.MeshBasicMaterial({ map: diskTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      disk.material.opacity = ult ? 0.5 : 1; disk.rotation.x = -Math.PI / 2 + 0.25; disk.position.y = 1.0; addRoot(B, disk); B.formAnims.push(t => { disk.rotation.z = t * 0.9; });
      if (ult) { const d2 = disk.clone(); d2.rotation.set(0.2, 0, 0); d2.scale.setScalar(0.8); addRoot(B, d2); B.formAnims.push(t => { d2.rotation.z = -t * 1.2; }); const ev = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14), new THREE.MeshBasicMaterial({ color: '#000' })); ev.scale.setScalar(0.62); attach(B, B.anchors.top || B.anchors.head, ev).position.y = 1.7; const rim = sprite('#b48cff', 1.3, 0.7); attach(B, B.anchors.top || B.anchors.head, rim).position.y = 1.7; B.formAnims.push(t => { ev.position.y = 1.7 + Math.sin(t * 1.6) * 0.06; rim.position.y = ev.position.y; }); }
      B.suck = 1; break; }
    case 6: { tint(B, ALL, '#3fd9d2', 0.5, { em: cracksTex(), e: '#ff8cf5', ei: 1.0, op: 0.62 });
      const shm = glowMat('#ff5cf0', 0.85, THREE.DoubleSide), shm2 = glowMat('#3fd9d2', 0.85, THREE.DoubleSide);
      orbiters(B, ult ? 10 : 6, 1.5, i => { const m = new THREE.Mesh(geo('shard', () => new THREE.PlaneGeometry(0.1, 0.5)), i % 2 ? shm : shm2); m.scale.setScalar(U); return m; }, 0.8, 0.4, 1.1);
      if (ult) { const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.05, 6, 48), glowMat('#ff5cf0', 0.8)); ring.position.set(0, 1.3, -1.0); addRoot(B, ring); const inner = new THREE.Mesh(new THREE.CircleGeometry(1.35, 40), new THREE.MeshBasicMaterial({ map: starsTex(), transparent: true, opacity: 0.85 })); inner.position.set(0, 1.3, -1.02); addRoot(B, inner); B.formAnims.push(t => { ring.rotation.z = t; }); }
      break; }
    case 11: { tint(B, ALL, '#141a4a', 0.82, { em: cracksTex(), e: '#8fb4ff', ei: 1.1 }); tint(B, ['eye', 'glow'], '#5cc8ff', 0.8, { e: '#5cc8ff', ei: 2 });
      const gal = new THREE.Mesh(new THREE.PlaneGeometry(2.6 * U, 2.6 * U), new THREE.MeshBasicMaterial({ map: galaxyTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      gal.position.set(0, 1.3, -0.9); addRoot(B, gal); B.formAnims.push(t => { gal.rotation.z = t * 0.35; });
      if (ult) { const g2 = gal.clone(); g2.rotation.x = -Math.PI / 2; g2.position.set(0, 0.05, 0); g2.scale.setScalar(1.4); addRoot(B, g2); B.formAnims.push(t => { g2.rotation.z = -t * 0.3; }); }
      break; }
    case 7: { tint(B, BODY, '#b48cff', 0.35);
      const ghostC = ['#5cf2ff', '#ff6ad5', '#ffe14a', '#7dffcf'];
      for (let i = 0; i < (ult ? 4 : 2); i++) { const e = B.root.clone(true); const gm = glowMat(ghostC[i], 0.22); e.traverse(c => { if (c.isMesh) { c.material = gm; c.castShadow = false; } c.userData.formFx = 1; }); e.scale.setScalar(1); const a = ult ? i / 4 * TAU : (i ? 1 : -1) * 0.9; e.userData.off = V(Math.sin(a) * (ult ? 0.9 : 0.55), 0, Math.cos(a) * (ult ? 0.9 : 0.55) - (ult ? 0 : 0.4)); e.position.copy(e.userData.off); addRoot(B, e); B.echoes.push(e); }
      B.formAnims.push(t => { B.echoes.forEach((e, i) => { e.position.copy(e.userData.off); e.position.y = Math.sin(t * 2 + i * 2) * 0.08; e.rotation.y = Math.sin(t * 0.7 + i) * 0.15; e.visible = Math.sin(t * 9 + i * 3) > -0.85; }); });
      break; }
    case 8: { tint(B, BODY, '#ff6ad5', 0.35, { metal: 0.5, rough: 0.3 }); tint(B, ['accent', 'horn'], '#ffd76a', 0.5, { metal: 0.8 });
      const cm = F('#ff8ae0', { e: '#ff4ad0', ei: 0.7, op: 0.85, r: 0.15, m: 0.3 });
      backSpikes(B, i => { const g = new THREE.Group(); for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(OCT(), cm); c.scale.set(0.07, 0.3 - k * 0.06, 0.07).multiplyScalar(U); c.position.set((k - 1) * 0.08, 0.12, 0); c.rotation.z = (k - 1) * 0.5; g.add(c); } return g; });
      orbiters(B, 8, 1.45, i => { const c = new THREE.Mesh(OCT(), cm); c.scale.set(0.08, 0.2, 0.08).multiplyScalar(U); return c; }, 0.9, 0.0, 1.9);
      if (ult) { const g = new THREE.Group(); for (const sd of [-1, 1]) for (let k = 0; k < 5; k++) { const c = new THREE.Mesh(OCT(), cm); c.scale.set(0.09, 0.55 - k * 0.05, 0.09); c.position.set(sd * (0.3 + k * 0.22), 0.3 + k * 0.1, 0); c.rotation.z = -sd * (0.8 + k * 0.15); g.add(c); } attach(B, B.anchors.back[0] || B.anchors.center, g); }
      break; }
    case 9: { tint(B, BODY, '#f4f2ee', 0.82, { metal: 0.7, rough: 0.25 }); tint(B, ['belly', 'fin'], '#ffffff', 0.7); tint(B, ['accent', 'horn'], '#ffd76a', 0.75, { metal: 0.9, rough: 0.2, e: '#ffcf4a', ei: 0.3 }); tint(B, ['eye', 'glow'], '#ffe7a0', 0.8, { e: '#ffe7a0', ei: 2 });
      halo(B, 0.36, '#ffe7a0', 0.4); lightWings(B, ult ? 4 : 2, ult ? 1.7 : 1.2, '#fff4d6');
      if (ult) halo(B, 0.55, '#ffffff', 0.55, -0.7);
      break; }
    case 12: { tint(B, BODY, '#b81414', 0.55, { e: '#500000', ei: 0.6 }); tint(B, ['eye', 'glow'], '#ff2e2e', 0.9, { e: '#ff2e2e', ei: 2.2 }); tint(B, ['accent'], '#ff6a3d', 0.4);
      const ht = new THREE.Group(); const h = new THREE.Mesh(heartGeo(), F('#ff1e1e', { e: '#ff0000', ei: 1.2, m: 0.2, r: 0.3 })); h.rotation.z = Math.PI; h.scale.setScalar(0.18 * U); ht.add(h); ht.add(sprite('#ff2e2e', 0.9 * U, 0.7)); attach(B, B.anchors.chest, ht).position.z = 0.15;
      B.formAnims.push(t => { const k = 1 + Math.max(0, Math.sin(t * 6)) * 0.18; h.scale.setScalar(0.18 * U * k); h.rotation.y = Math.sin(t) * 0.4; });
      if (ult) lightWings(B, 3, 1.5, '#ff2e2e', 0.7);
      break; }
    case 10: { tint(B, ALL, '#fffaf0', 0.85, { e: '#fff2cc', ei: 0.3, metal: 0.3, rough: 0.35 }); tint(B, ['accent', 'horn'], '#ffd76a', 0.8, { metal: 0.9, rough: 0.2, e: '#ffb000', ei: 0.4 }); tint(B, ['eye', 'glow'], '#ffffff', 0.9, { e: '#fff6dc', ei: 2.4 });
      halo(B, 0.34, '#ffe7a0', 0.4, 1); halo(B, 0.48, '#ffffff', 0.48, -0.6); if (ult) halo(B, 0.64, '#ffe7a0', 0.56, 0.4);
      lightWings(B, ult ? 6 : 3, ult ? 1.9 : 1.4, '#fff4d6', 0.8);
      const rays = new THREE.Group(); for (let i = 0; i < 12; i++) { const r = new THREE.Mesh(geo('ray', () => new THREE.PlaneGeometry(0.04, 1.4).translate(0, 0.9, 0)), glowMat('#fff2cc', 0.35, THREE.DoubleSide)); r.rotation.z = i / 12 * TAU; rays.add(r); } rays.position.set(0, 1.25, -0.6); rays.scale.setScalar(U); addRoot(B, rays); B.formAnims.push(t => { rays.rotation.z = t * 0.15; });
      break; }
    case 14: { tint(B, ALL, '#0d1a17', 0.78, { em: checkTex(), e: '#9ff5e1', ei: 0.32 }); tint(B, ['eye', 'glow'], '#26c2a3', 0.9, { e: '#26c2a3', ei: 2.6 }); tint(B, ['horn', 'accent'], '#eef7f3', 0.7, { e: '#9ff5e1', ei: 0.5 });
      const ivory = F('#f3f8f5', { m: 0.15, r: 0.3, e: '#9ff5e1', ei: 0.3 }), ebony = F('#0f1a17', { m: 0.4, r: 0.28, e: '#26c2a3', ei: 0.45 }), gold = F('#ffd76a', { m: 0.9, r: 0.25, e: '#ffb000', ei: 0.5 });
      const ks = ['n', 'q', 'r', 'b', 'p', 'k'];
      orbiters(B, ult ? 10 : 6, 1.65, i => { const pc = chessPiece(ks[i % 6], i % 2 ? ebony : ivory); pc.scale.setScalar(0.2 * U); pc.userData.piece = 1; return pc; }, 0.7, 0.3, 1.2);
      /* rook turrets on the back, a golden queen hovering over the head */
      backSpikes(B, i => { const g = new THREE.Group(); const r = chessPiece('r', i % 2 ? ebony : ivory); r.scale.setScalar(0.17); g.add(r); return g; });
      const qn = chessPiece('q', gold); qn.scale.setScalar(0.3); const qg = new THREE.Group(); qg.add(qn); qg.position.y = 0.95; attach(B, B.anchors.top || B.anchors.head, qg); B.formAnims.push(t => { qn.rotation.y = t * 1.1; qg.position.y = 0.95 + Math.sin(t * 2) * 0.05; });
      const bd = new THREE.Sprite(new THREE.SpriteMaterial({ map: badgeTex(), transparent: true, depthTest: false })); bd.scale.setScalar(0.5 * U); bd.position.y = 0.55; attach(B, B.anchors.top || B.anchors.head, bd);
      B.formAnims.push(t => { const k = 1 + Math.sin(t * 3) * 0.08; bd.scale.setScalar(0.5 * U * k / B.scale); });
      /* the board under its feet, a beam of brilliance and ripples */
      const bs = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.8), new THREE.MeshBasicMaterial({ map: boardTex(), transparent: true, opacity: 0.78, side: THREE.DoubleSide })); bs.rotation.x = -Math.PI / 2; bs.position.y = 0.04; addRoot(B, bs);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.22, 7, 12, 1, true), glowMat('#26c2a3', 0.32, THREE.DoubleSide)); beam.position.y = 3.5; addRoot(B, beam);
      const rg = []; for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 48), glowMat('#9ff5e1', 0.7, THREE.DoubleSide)); r.rotation.x = -Math.PI / 2; r.position.y = 0.06; addRoot(B, r); rg.push(r); }
      B.formAnims.push(t => { beam.material.opacity = 0.26 + Math.sin(t * 3) * 0.08; rg.forEach((r, i) => { const k = (t * 0.45 + i / 3) % 1; r.scale.setScalar(0.6 + k * 3.2); r.material.opacity = 0.7 * (1 - k); }); });
      break; }
    case 13: { tint(B, ALL, '#050505', 0.92, { em: staticTex(), e: '#ffffff', ei: 0.9 }); tint(B, ['eye', 'glow'], '#ffffff', 1, { e: '#ffffff', ei: 3 });
      B.glitch = ult ? 2 : 1;
      const cm = [glowMat('#ff2a6d', 0.8), glowMat('#05d9e8', 0.8), new THREE.MeshBasicMaterial({ color: '#fff' })];
      orbiters(B, ult ? 16 : 8, 1.5, i => { const c = new THREE.Mesh(geo('gbox', () => new THREE.BoxGeometry(1, 1, 1)), cm[i % 3]); c.scale.setScalar(0.06 + (i % 4) * 0.04); return c; }, 1.7, 0.6, 1.1);
      for (const [cc, dx] of [['#ff2a6d', -0.05], ['#05d9e8', 0.05]]) { const e = B.root.clone(true); const gm = glowMat(cc, 0.25); e.traverse(c => { if (c.isMesh) { c.material = gm; c.castShadow = false; } c.userData.formFx = 1; }); e.scale.setScalar(1); e.userData.off = V(dx, 0, 0); addRoot(B, e); B.echoes.push(e); }
      B.formAnims.push(t => { staticTex().offset.set(Math.random(), Math.random()); B.echoes.forEach((e, i) => { const j = Math.random() < 0.15 * B.glitch; e.position.set(e.userData.off.x * (j ? 6 : 1), j ? (Math.random() - 0.5) * 0.2 : 0, 0); e.visible = Math.random() < 0.7; }); });
      break; }
    default: break;
  }
  if (ult) {
    /* Ultimate: bigger, a crown in the form colour, glowing horns and spines, and a rune circle on the ground */
    tint(B, ['horn', 'fin'], c, 0.45, { e: c, ei: 0.8 }); tint(B, ['eye', 'glow'], c, 0.25, { e: c, ei: 2.6 });
    crown(B, c, form === 10 ? 9 : 7);
    const sig = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: runeTex(), color: c, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    sig.rotation.x = -Math.PI / 2; sig.position.y = 0.04; addRoot(B, sig); B.formAnims.push(t => { sig.rotation.z = t * 0.5; sig.material.opacity = 0.65 + Math.sin(t * 3) * 0.2; });
    if (!form) { backSpikes(B, i => { const g = new THREE.Group(); const s = new THREE.Mesh(geo('uspk', () => new THREE.ConeGeometry(0.07, 0.42, 4).translate(0, 0.21, 0)), glowMat(c, 0.9)); g.add(s); return g; }); lightWings(B, 2, 1.3, c, 0.55); }
  }
  if (B.awakeOn) awaken(B);
  B.root.traverse(o => { if (o.userData.flick && o.userData.formFx) o.userData.sy = o.scale.y; });
  return c;
}
function tickForm(B, t) {
  for (const f of B.formAnims) f(t);
  if (B.glitch) { const j = Math.random() < 0.06 * B.glitch; B.inner.position.x = j ? (Math.random() - 0.5) * 0.15 : 0; B.inner.rotation.z = j ? (Math.random() - 0.5) * 0.12 : 0; }
  B.root.traverse(o => { if (o.userData.flick && o.userData.formFx && o.userData.sy) o.scale.y = o.userData.sy * (1 + Math.sin(t * 14 + o.id) * 0.22); });
}

/* ---------- effects ---------- */
class FX {
  constructor(scene) {
    this.scene = scene; this.items = []; this.parts = [];
    this.pool = []; for (let i = 0; i < 420; i++) { const s = sprite('#fff', 0.1, 0); s.visible = false; scene.add(s); this.pool.push(s); }
  }
  add(obj, dur, upd, end) { this.scene.add(obj); this.items.push({ obj, t: 0, dur, upd, end }); return obj; }
  p(o) { const s = this.pool.find(x => !x.visible); if (!s) return; s.visible = true; s.position.copy(o.pos); s.material.color.set(o.c); s.material.opacity = o.op ?? 1; s.scale.setScalar(o.s0 ?? 0.2);
    this.parts.push({ s, v: o.v ? o.v.clone() : V(), life: o.life ?? 0.8, t: 0, s0: o.s0 ?? 0.2, s1: o.s1 ?? 0, g: o.g ?? 0, drag: o.drag ?? 0, op: o.op ?? 1, pull: o.pull }); }
  burst(pos, c, n = 30, sp = 3, o = {}) { for (let i = 0; i < n; i++) { const d = V(Math.random() - 0.5, Math.random() - (o.up ?? 0.3), Math.random() - 0.5).normalize().multiplyScalar(sp * (0.3 + Math.random() * 0.7)); if (o.dir) d.add(o.dir.clone().multiplyScalar(sp)); this.p({ pos, v: d, c: Array.isArray(c) ? c[i % c.length] : c, life: (o.life || 0.8) * (0.6 + Math.random() * 0.6), s0: o.s0 ?? 0.25, s1: o.s1 ?? 0, g: o.g ?? 0, drag: o.drag ?? 1.5 }); } }
  tick(dt) {
    this.items = this.items.filter(e => { e.t += dt; const k = Math.min(1, e.t / e.dur); e.upd && e.upd(e.obj, k, dt, e); if (k >= 1) { e.end && e.end(); this.scene.remove(e.obj); disposeObj(e.obj); return false; } return true; });
    this.parts = this.parts.filter(q => { q.t += dt; const k = q.t / q.life; if (k >= 1) { q.s.visible = false; return false; }
      q.v.y -= q.g * dt; q.v.multiplyScalar(Math.max(0, 1 - q.drag * dt)); if (q.pull) { const d = q.pull.clone().sub(q.s.position); q.v.addScaledVector(d, dt * 6); } q.s.position.addScaledVector(q.v, dt);
      q.s.scale.setScalar(q.s0 + (q.s1 - q.s0) * k); q.s.material.opacity = q.op * (1 - k * k); return true; });
  }
  clear() { this.items.forEach(e => { this.scene.remove(e.obj); disposeObj(e.obj); }); this.items = []; this.parts.forEach(q => { q.s.visible = false; }); this.parts = []; }
  flash(pos, c, s0, s1, dur, op = 0.9) { const m = new THREE.Mesh(geo('fsph', () => new THREE.IcosahedronGeometry(1, 2)), glowMat(c, op)); m.position.copy(pos); return this.add(m, dur, (o, k) => { o.scale.setScalar(s0 + (s1 - s0) * ease(k)); o.material.opacity = op * (1 - k); }); }
  glow(pos, c, s0, s1, dur, op = 0.9) { const s = sprite(c, s0, op); s.position.copy(pos); return this.add(s, dur, (o, k) => { o.scale.setScalar(s0 + (s1 - s0) * ease(k)); o.material.opacity = op * (1 - k); }); }
  ring(pos, c, r0, r1, dur, flat = true, th = 0.06) { const m = new THREE.Mesh(geo('ring' + th, () => new THREE.RingGeometry(1 - th, 1, 48)), glowMat(c, 0.9, THREE.DoubleSide)); m.position.copy(pos); if (flat) m.rotation.x = -Math.PI / 2; else m.lookAt(pos.clone().add(V(0, 0, 1))); return this.add(m, dur, (o, k) => { o.scale.setScalar(r0 + (r1 - r0) * ease(k)); o.material.opacity = 0.9 * (1 - k); }); }
  ringFace(pos, c, r0, r1, dur, cam) { const m = this.ring(pos, c, r0, r1, dur, false); m.quaternion.copy(cam.quaternion); return m; }
  beam(a, b, c, w, dur, o = {}) {
    const g = new THREE.Group(); const L = a.distanceTo(b);
    const core = new THREE.Mesh(geo('beam', () => new THREE.CylinderGeometry(1, 1, 1, 10, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2)), glowMat('#ffffff', 0.95)); core.scale.set(w * 0.45, w * 0.45, L); g.add(core);
    const out = new THREE.Mesh(core.geometry, glowMat(c, 0.6)); out.scale.set(w, w, L); g.add(out);
    g.position.copy(a); g.lookAt(b);
    return this.add(g, dur, (ob, k) => { const fl = 1 + Math.sin(k * 60) * 0.12, sw = k < 0.12 ? k / 0.12 : k > 0.75 ? (1 - k) / 0.25 : 1; core.scale.set(w * 0.45 * sw * fl, w * 0.45 * sw * fl, L); out.scale.set(w * sw * fl, w * sw * fl, L); if (o.spin) ob.rotateZ(0.2); });
  }
  shoot(a, b, dur, obj, o = {}) {
    obj.position.copy(a); const mid = a.clone().lerp(b, 0.5); mid.y += o.arc || 0;
    return this.add(obj, dur, (ob, k, dt) => { const u = 1 - k; ob.position.set(u * u * a.x + 2 * u * k * mid.x + k * k * b.x, u * u * a.y + 2 * u * k * mid.y + k * k * b.y, u * u * a.z + 2 * u * k * mid.z + k * k * b.z);
      if (o.spin) { ob.rotation.x += o.spin * dt; ob.rotation.z += o.spin * 0.7 * dt; }
      if (o.face) ob.lookAt(b);
      if (o.trail && Math.random() < 0.9) this.p({ pos: ob.position, v: V((Math.random() - .5) * 0.4, (Math.random() - .5) * 0.4, (Math.random() - .5) * 0.4), c: o.trail, life: o.tl || 0.45, s0: o.ts || 0.3, s1: 0 });
    }, o.hit);
  }
  zap(a, b, c, dur = 0.25) { const pts = []; const n = 10; for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); if (i && i < n) p.add(V((Math.random() - .5) * 0.35, (Math.random() - .5) * 0.35, (Math.random() - .5) * 0.35)); pts.push(p); } const g = new THREE.BufferGeometry().setFromPoints(pts); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: c, transparent: true, blending: THREE.AdditiveBlending })); return this.add(l, dur, (o, k) => { o.material.opacity = 1 - k; }); }
  pillar(pos, c, r, h, dur) { const m = new THREE.Mesh(geo('pil', () => new THREE.CylinderGeometry(1, 1, 1, 16, 1, true).translate(0, 0.5, 0)), glowMat(c, 0.7, THREE.DoubleSide)); m.position.copy(pos); return this.add(m, dur, (o, k) => { const s = k < 0.2 ? k / 0.2 : 1; o.scale.set(r * (k > 0.6 ? (1 - k) / 0.4 : 1), h * s, r * (k > 0.6 ? (1 - k) / 0.4 : 1)); o.material.opacity = 0.7 * (1 - k * 0.6); }); }
  slash(pos, c, s, dir, dur = 0.35, rot = 0) { const m = new THREE.Mesh(crescentGeo(), glowMat(c, 0.95, THREE.DoubleSide)); m.position.copy(pos); m.lookAt(pos.clone().add(dir)); m.rotateY(Math.PI / 2); m.rotateX(rot); return this.add(m, dur, (o, k) => { o.scale.setScalar(s * (0.6 + 0.6 * ease(k))); o.material.opacity = 0.95 * (1 - k); o.rotateZ(0.08); }); }
  spikes(a, b, mat, n, h, dur = 0.9, delay = 0.05) { for (let i = 0; i < n; i++) { const p = a.clone().lerp(b, (i + 1) / n); p.y = 0; const m = new THREE.Mesh(OCT(), mat); m.position.copy(p); m.rotation.set((Math.random() - .5) * 0.5, Math.random() * 3, (Math.random() - .5) * 0.5); const d = i * delay; this.add(m, dur + d, (o, k, dt, e) => { const kk = Math.max(0, (e.t - d) / dur); const s = kk < 0.25 ? ease(kk / 0.25) : kk > 0.7 ? 1 - (kk - 0.7) / 0.3 : 1; o.scale.set(0.16 * s * (h / 1.2 + 0.4), h * s * 0.75, 0.16 * s * (h / 1.2 + 0.4)); o.position.y = h * s * 0.25; }); } }
}

/* ---------- arena ---------- */
const THEME = {
  water: { a: '#0e5d73', b: '#3fd0c8', c: '#bff6ee', sky1: '#bfe9f2', sky2: '#2a7f99', pil: '#E6B53C', fog: '#7fcfdc' },
  toxic: { a: '#141a12', b: '#3f8f22', c: '#9CFF5A', sky1: '#2a3a22', sky2: '#060a05', pil: '#3a4a32', fog: '#0c140a' },
  sky: { a: '#2a4a8a', b: '#f4f1ea', c: '#d62839', sky1: '#cfe4ff', sky2: '#4a78c8', pil: '#f4f1ea', fog: '#a9c8f2' },
  paris: { a: '#1e3a8a', b: '#f4f1ea', c: '#d62839', sky1: '#ffe2c4', sky2: '#6a7fc8', pil: '#d9c9a8', fog: '#d8c8c0' }
};
function themeOf(B) {
  if (B.theme && THEME[B.theme]) return THEME[B.theme];
  const fc = col(B.info.famColor), hsl = {}; fc.getHSL(hsl);
  const h = c => '#' + c.getHexString();
  return { a: h(new THREE.Color().setHSL(hsl.h, 0.25, 0.16)), b: h(new THREE.Color().setHSL(hsl.h, 0.55, 0.42)), c: h(new THREE.Color().setHSL(hsl.h, 0.7, 0.7)), sky1: h(new THREE.Color().setHSL(hsl.h, 0.35, 0.32)), sky2: '#06080f', pil: '#8a8f9c', fog: h(new THREE.Color().setHSL(hsl.h, 0.3, 0.12)) };
}

/* every mutation (and Awakening) changes the whole world around the Atomix */
const FORM_ARENA = {
  1: { a: '#17315c', b: '#3c7fe0', c: '#9fe0a8', sky1: '#4d86c9', sky2: '#0a1630', pil: '#a79d86', fog: '#12294f', prop: 'planet' },
  2: { a: '#3a1c05', b: '#ff9a1f', c: '#fff2a6', sky1: '#ff8a2a', sky2: '#2a0d02', pil: '#d9a05a', fog: '#3a1505', prop: 'sun' },
  3: { a: '#1a1210', b: '#ff5a1f', c: '#ffb36b', sky1: '#4a2012', sky2: '#0b0605', pil: '#3a2a24', fog: '#1c0e09', prop: 'meteors' },
  4: { a: '#1a1240', b: '#6a8cff', c: '#ffe08a', sky1: '#2a2a6a', sky2: '#05051a', pil: '#8a90c8', fog: '#0a0a26', prop: 'system' },
  5: { a: '#07040f', b: '#6a2cff', c: '#ffb36b', sky1: '#150a2a', sky2: '#000000', pil: '#2a2040', fog: '#05020c', prop: 'hole' },
  6: { a: '#12082a', b: '#b04cff', c: '#ff6adf', sky1: '#3a1060', sky2: '#08031a', pil: '#6a3a9a', fog: '#14072a', prop: 'rift' },
  11: { a: '#0a1030', b: '#4a7cff', c: '#d9a8ff', sky1: '#1c2a6a', sky2: '#03050f', pil: '#7a86c8', fog: '#080e28', prop: 'galaxy' },
  7: { a: '#082a30', b: '#26d1c0', c: '#ff7ad9', sky1: '#144a55', sky2: '#03121a', pil: '#7ad0d0', fog: '#082228', prop: 'portals' },
  8: { a: '#1a0830', b: '#ff4fd8', c: '#7df9ff', sky1: '#4a1a6a', sky2: '#0a0316', pil: '#c58aff', fog: '#16072a', prop: 'crystals' },
  9: { a: '#d9d4c4', b: '#ffe9a8', c: '#ffffff', sky1: '#fff6d8', sky2: '#e8d8a0', pil: '#ffffff', fog: '#f2e8c8', prop: 'beams' },
  12: { a: '#1a0505', b: '#d11a1a', c: '#ff6a6a', sky1: '#2a0808', sky2: '#000000', pil: '#4a1010', fog: '#120303', prop: 'heart' },
  10: { a: '#0b0b0b', b: '#ffffff', c: '#ffffff', sky1: '#f4f4f4', sky2: '#bcbcbc', pil: '#111111', fog: '#e8e8e8', prop: 'eclipse' },
  13: { a: '#05080a', b: '#00ff9c', c: '#ff2a6d', sky1: '#04140f', sky2: '#000000', pil: '#0a2a20', fog: '#02080a', prop: 'glitch' },
  14: { a: '#0f1f1c', b: '#26c2a3', c: '#eef7f3', sky1: '#1f4f48', sky2: '#07130f', pil: '#e8f5f1', fog: '#143a34', prop: 'chess' }
};
const THEME_AW = { a: '#241804', b: '#c8982e', c: '#ffe7a0', sky1: '#7a5618', sky2: '#140c02', pil: '#ffd76a', fog: '#3a2708', prop: 'sanctum' };
const bandsTex = (c1, c2, c3) => canvasTex(256, 128, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); const R = rng(4); for (let i = 0; i < 16; i++) { g.fillStyle = i % 3 ? c2 : c3; g.globalAlpha = 0.35 + R() * 0.4; g.fillRect(0, R() * h, w, 3 + R() * 12); } g.globalAlpha = 1; });
const jagTex = () => tx('jag', () => canvasTex(128, 512, (g, w, h) => { g.clearRect(0, 0, w, h); const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const R = rng(8); g.strokeStyle = '#fff'; g.lineWidth = 6; g.shadowColor = '#fff'; g.shadowBlur = 12; g.beginPath(); let x = w / 2; g.moveTo(x, 0); for (let y = 0; y < h; y += 22) { x = Math.min(w - 20, Math.max(20, x + (R() - 0.5) * 34)); g.lineTo(x, y); } g.stroke(); }));
function addProp(g, anims, kind, T, B) {
  const add = (o, f) => { g.add(o); if (f) anims.push(f); return o; };
  const bm = (c, op = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: op < 1, opacity: op, fog: false });
  const am = (c, op = 0.8, side) => { const m = glowMat(c, op, side); m.fog = false; return m; };
  const sp = (c, sc, op) => { const q = sprite(c, sc, op); q.material.fog = false; return q; };
  switch (kind) {
    case 'planet': { const pl = add(new THREE.Mesh(new THREE.SphereGeometry(2.9, 28, 20), new THREE.MeshStandardMaterial({ map: bandsTex(T.a, T.b, T.c), roughness: 0.8, fog: false })), t => { pl.rotation.y = t * 0.05; }); pl.position.set(-9.5, 4.2, -17);
      const rg = add(new THREE.Mesh(new THREE.RingGeometry(4.4, 6.4, 64), new THREE.MeshBasicMaterial({ color: T.c, transparent: true, opacity: 0.35, side: THREE.DoubleSide, fog: false }))); rg.position.copy(pl.position); rg.rotation.set(1.2, 0.25, 0);
      const mn = add(new THREE.Mesh(new THREE.SphereGeometry(0.8, 16, 12), new THREE.MeshStandardMaterial({ color: '#cfd6e2', roughness: 0.9, fog: false })), t => { mn.position.set(pl.position.x + Math.cos(t * 0.25) * 6.8, pl.position.y + 1 + Math.sin(t * 0.25) * 1.2, pl.position.z + Math.sin(t * 0.25) * 3); }); break; }
    case 'sun': { const sn = add(new THREE.Mesh(new THREE.SphereGeometry(2.8, 24, 16), bm(T.c))); sn.position.set(6, 6, -15); const c1 = sp(T.b, 12, 0.6), c2 = sp(T.b, 22, 0.28); c1.position.copy(sn.position); c2.position.copy(sn.position); add(c1, t => { c1.scale.setScalar(12 + Math.sin(t * 1.4) * 1); }); add(c2, t => { c2.scale.setScalar(22 + Math.sin(t) * 1.5); }); break; }
    case 'meteors': { const ms = []; for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4 + (i % 3) * 0.15, 0), new THREE.MeshStandardMaterial({ color: '#3a2a24', emissive: T.b, emissiveIntensity: 1.3, roughness: 0.8, fog: false })); const tr = sp(T.c, 2.2, 0.55); m.add(tr); tr.position.set(0.8, 0.5, 0); m.userData.k = i / 8; m.userData.x = (i % 4 - 1.5) * 4.5; add(m); ms.push(m); }
      anims.push(t => { ms.forEach(m => { const k = (m.userData.k + t * 0.07) % 1; m.position.set(m.userData.x + 9 - k * 18, 11 - k * 9, -11 - (m.userData.x % 3)); m.rotation.x = t; m.rotation.y = t * 0.7; }); }); break; }
    case 'system': { const sn = add(new THREE.Mesh(new THREE.SphereGeometry(1.6, 20, 14), bm(T.c))); sn.position.set(0, 6, -14); const gl = sp(T.c, 9, 0.5); gl.position.copy(sn.position); add(gl); const cols = ['#ffb36b', '#6fa8ff', '#ff6a4a', '#d9c9a8'], pls = [];
      for (let i = 0; i < 4; i++) { const R = 3 + i * 1.6; const o = add(new THREE.Mesh(new THREE.TorusGeometry(R, 0.015, 4, 72), bm('#ffffff', 0.25))); o.position.copy(sn.position); o.rotation.x = Math.PI / 2 - 0.45; const pl = new THREE.Mesh(new THREE.SphereGeometry(0.3 + i * 0.1, 14, 10), new THREE.MeshStandardMaterial({ color: cols[i], roughness: 0.7, fog: false })); pl.userData.R = R; pl.userData.s = 0.5 - i * 0.09; pl.userData.o = i * 1.7; add(pl); pls.push(pl); }
      anims.push(t => { pls.forEach(pl => { const a = pl.userData.o + t * pl.userData.s, R = pl.userData.R; const x = Math.cos(a) * R, z = Math.sin(a) * R; pl.position.set(sn.position.x + x, sn.position.y + z * Math.sin(0.45), sn.position.z + z * Math.cos(0.45)); }); }); break; }
    case 'hole': { const bh = add(new THREE.Mesh(new THREE.SphereGeometry(1.8, 24, 16), bm('#000000'))); bh.position.set(0, 5.8, -14); const ds = add(new THREE.Mesh(new THREE.RingGeometry(2.1, 6.2, 64), new THREE.MeshBasicMaterial({ map: diskTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })), t => { ds.rotation.z = t * 0.25; }); ds.position.copy(bh.position); ds.rotation.x = 1.15;
      const ln = add(new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.07, 8, 64), am(T.c, 0.7))); ln.position.copy(bh.position); anims.push(t => { ln.material.opacity = 0.55 + Math.sin(t * 2) * 0.15; }); break; }
    case 'rift': { for (const [x, sc, rot] of [[0, 1, 0], [-6, 0.6, 0.35], [6.5, 0.7, -0.3]]) { const cr = add(new THREE.Mesh(new THREE.PlaneGeometry(5 * sc, 13 * sc), new THREE.MeshBasicMaterial({ map: jagTex(), color: sc === 1 ? T.c : T.b, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })), t => { cr.material.opacity = 0.65 + Math.sin(t * 3 + x) * 0.3; }); cr.position.set(x, 6 * sc, -12); cr.rotation.z = rot; } break; }
    case 'galaxy': { const ga = add(new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ map: galaxyTex(), color: T.c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0.75 })), t => { ga.rotation.z = t * 0.03; }); ga.position.set(0, 8, -19); const gb = add(new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshBasicMaterial({ map: galaxyTex(), color: T.b, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0.5 })), t => { gb.rotation.z = -t * 0.05; }); gb.position.set(-9, 4, -13); break; }
    case 'portals': { for (let i = 0; i < 4; i++) { const x = -7.5 + i * 5, z = -11 - (i % 2) * 3, c = i % 2 ? T.c : T.b; const tr = add(new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.09, 8, 48), am(c, 0.85)), t => { tr.rotation.z = t * (0.2 + i * 0.05); tr.position.y = 4 + Math.sin(t * 0.8 + i) * 0.4; }); tr.position.set(x, 4, z); const dsk = new THREE.Mesh(new THREE.CircleGeometry(2.0, 32), am(c, 0.16, THREE.DoubleSide)); tr.add(dsk); } break; }
    case 'crystals': { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI + Math.PI, r = 9 + (i % 2) * 2, c = i % 2 ? T.c : T.b; const cr = add(new THREE.Mesh(new THREE.OctahedronGeometry(1).scale(0.8, 3.4 + (i % 3) * 0.6, 0.8), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.9, transparent: true, opacity: 0.75, roughness: 0.15, metalness: 0.3, flatShading: true, fog: false })), t => { cr.position.y = 3.2 + Math.sin(t * 0.7 + i) * 0.35; cr.rotation.y = t * 0.3 + i; }); cr.position.set(Math.cos(a) * r, 3.2, Math.sin(a) * r - 4); } break; }
    case 'beams': { for (let i = 0; i < 6; i++) { const x = -10 + i * 4; const bm2 = add(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 18, 10, 1, true), am('#fff4c8', 0.3, THREE.DoubleSide)), t => { bm2.material.opacity = 0.22 + Math.sin(t * 1.3 + i) * 0.1; }); bm2.position.set(x, 8, -11 - (i % 2) * 2); }
      const hr = add(new THREE.Mesh(new THREE.TorusGeometry(7, 0.07, 8, 96), am('#ffffff', 0.8)), t => { hr.rotation.z = t * 0.1; }); hr.position.set(0, 7, -14); const hr2 = add(new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.05, 8, 96), am('#ffe9a8', 0.7)), t => { hr2.rotation.z = -t * 0.15; }); hr2.position.set(0, 7, -14.2); break; }
    case 'heart': { const ht = add(new THREE.Mesh(heartGeo(), new THREE.MeshBasicMaterial({ color: '#e01616', fog: false })), t => { const k = 1 + Math.max(0, Math.sin(t * 3.2)) * 0.12; ht.scale.setScalar(3.4 * k); ht.rotation.y = Math.sin(t * 0.5) * 0.3; }); ht.position.set(0, 6, -13); const gl = sp('#ff2a2a', 14, 0.45); gl.position.copy(ht.position); add(gl, t => { gl.material.opacity = 0.32 + Math.max(0, Math.sin(t * 3.2)) * 0.2; }); break; }
    case 'eclipse': { const gl = sp('#ffffff', 26, 0.9); gl.position.set(0, 6, -15); add(gl); const dk = add(new THREE.Mesh(new THREE.CircleGeometry(4.2, 48), bm('#000000'))); dk.position.set(0, 6, -14.5); const cr = add(new THREE.Mesh(new THREE.TorusGeometry(4.3, 0.16, 8, 80), am('#ffffff', 1)), t => { cr.material.opacity = 0.8 + Math.sin(t * 2) * 0.2; }); cr.position.set(0, 6, -14.4); break; }
    case 'glitch': { const ps = []; for (let i = 0; i < 7; i++) { const pn = add(new THREE.Mesh(new THREE.PlaneGeometry(2.4 + (i % 3), 4 + (i % 2) * 2), new THREE.MeshBasicMaterial({ map: staticTex(), transparent: true, opacity: 0.5, fog: false, side: THREE.DoubleSide }))); pn.position.set(-9 + i * 3, 4 + (i % 3), -11 - (i % 2) * 3); ps.push(pn); }
      anims.push(t => { ps.forEach((pn, i) => { pn.visible = Math.sin(t * 7 + i * 3.1) > -0.5; pn.position.x += Math.sin(t * 30 + i) * 0.01; }); }); break; }
    case 'chess': { const ebony = F('#0f1a17', { m: 0.3, r: 0.3 }), ivory = F('#eef7f3', { m: 0.1, r: 0.35 });
      for (let i = 0; i < 12; i++) { const cb = add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), i % 2 ? ebony : ivory), t => { cb.rotation.x = t * 0.3 + i; cb.rotation.y = t * 0.4 + i; cb.position.y = cb.userData.y + Math.sin(t * 0.8 + i) * 0.3; }); cb.userData.y = 2 + (i % 4) * 1.8; cb.scale.setScalar(0.7 + (i % 3) * 0.3); cb.position.set(-10 + i * 1.8, cb.userData.y, -10 - (i % 3) * 2); }
      const qm = new THREE.MeshBasicMaterial({ color: T.b, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); const q = chessPiece('q', qm); q.scale.setScalar(6); q.position.set(0, 0, -14); add(q);
      const k = chessPiece('k', qm); k.scale.setScalar(4.6); k.position.set(-8, 0, -13); add(k); const n = chessPiece('n', qm); n.scale.setScalar(4.4); n.position.set(8, 0, -13); add(n); break; }
    case 'sanctum': { for (let i = 0; i < 7; i++) { const x = -9 + i * 3, bmx = add(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 20, 10, 1, true), am('#ffe7a0', 0.3, THREE.DoubleSide)), t => { bmx.material.opacity = 0.2 + Math.sin(t * 1.2 + i) * 0.1; }); bmx.position.set(x, 9, -11 - (i % 2) * 2); }
      for (let i = 0; i < 3; i++) { const rr = add(new THREE.Mesh(new THREE.TorusGeometry(5 + i * 1.8, 0.06, 8, 96), am(i % 2 ? '#fff3c4' : '#ffd76a', 0.75)), t => { rr.rotation.z = t * (0.12 + i * 0.05) * (i % 2 ? -1 : 1); }); rr.position.set(0, 7, -14 - i * 0.2); }
      const sn = sp('#ffe7a0', 18, 0.5); sn.position.set(0, 7, -15); add(sn, t => { sn.material.opacity = 0.42 + Math.sin(t * 1.5) * 0.1; }); break; }
    default: break;
  }
}
function buildArena(B, form = 0, aw = false) {
  const useAw = aw && !(form && FORM_ARENA[form]); const T = useAw ? THEME_AW : (form && FORM_ARENA[form]) ? (aw ? { ...FORM_ARENA[form], pil: '#ffd76a' } : FORM_ARENA[form]) : themeOf(B), g = new THREE.Group(), anims = [];
  const sky = new THREE.Mesh(new THREE.SphereGeometry(30, 24, 12), new THREE.MeshBasicMaterial({ side: THREE.BackSide, map: canvasTex(8, 256, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, T.sky2); gr.addColorStop(0.5, T.sky1); gr.addColorStop(1, T.sky2); x.fillStyle = gr; x.fillRect(0, 0, w, h); }), fog: false }));
  g.add(sky);
  const top = form === 14 ? boardTex() : swirlTex(T.a, T.b, T.c);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.6, 0.4, 28, 1), [F(T.a, { r: 0.8 }), F('#ffffff', { map: top, r: 0.55 }), F(T.a)]);
  disc.position.y = -0.2; disc.receiveShadow = true; g.add(disc);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(4.32, 0.07, 6, 56), F(T.pil, { m: 0.6, r: 0.35 })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.01; g.add(rim);
  /* pillars around the arena; the sea dragon's float and tilt like in the reference */
  const pm = F(T.pil, { m: B.theme === 'water' ? 0.7 : 0.2, r: 0.4 });
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU + 0.2, p = new THREE.Group(), h = 1.2 + (i % 3) * 0.35;
    p.add(put(new THREE.Group(), new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, h, 6), pm), [0, h / 2, 0]));
    p.add(put(new THREE.Group(), new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.62), pm), [0, h + 0.07, 0]));
    p.add(put(new THREE.Group(), new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.62), pm), [0, 0.06, 0]));
    p.position.set(Math.cos(a) * 5.2, 0, Math.sin(a) * 5.2); if (Math.sin(a) > 0.55) p.visible = false;
    if (B.theme === 'water') { p.position.y = 0.4 + (i % 2) * 0.5; p.rotation.set((i % 3 - 1) * 0.2, 0, (i % 2 - 0.5) * 0.3); const y0 = p.position.y; anims.push(t => { p.position.y = y0 + Math.sin(t + i) * 0.12; }); }
    p.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    g.add(p);
  }
  if (B.theme === 'water') {
    const wm = new THREE.MeshStandardMaterial({ color: '#59d7d0', transparent: true, opacity: 0.55, roughness: 0.1, metalness: 0.1, flatShading: true, emissive: '#0c5050', emissiveIntensity: 0.3 });
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.7; const gs = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 2.2, 7, 4, true), wm); gs.position.set(Math.cos(a) * 3.6, 1.1, Math.sin(a) * 3.6 - 0.5); g.add(gs); anims.push(t => { gs.scale.y = 0.75 + Math.sin(t * 2.2 + i) * 0.25; gs.position.y = gs.scale.y * 1.1; gs.rotation.y = t; }); }
  }
  if (B.theme === 'toxic') { const cr = new THREE.Mesh(new THREE.CircleGeometry(4.25, 40), new THREE.MeshBasicMaterial({ map: cracksTex(), color: '#7CFF4F', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); cr.rotation.x = -Math.PI / 2; cr.position.y = 0.012; g.add(cr); anims.push(t => { cr.material.opacity = 0.45 + Math.sin(t * 2) * 0.2; }); }
  const kind = useAw ? 'sanctum' : (form && FORM_ARENA[form] ? FORM_ARENA[form].prop : '');
  if (kind) addProp(g, anims, kind, T, B);
  if (aw && !useAw) for (let i = 0; i < 3; i++) { const rg = new THREE.Mesh(new THREE.TorusGeometry(4.6 - i * 0.5, 0.025, 6, 64), glowMat('#ffd76a', 0.55)); rg.rotation.x = Math.PI / 2; rg.position.y = 0.05 + i * 0.9; g.add(rg); anims.push(t => { rg.position.y = 0.3 + ((t * 0.35 + i / 3) % 1) * 3.2; rg.material.opacity = 0.55 * (1 - ((t * 0.35 + i / 3) % 1)); }); }
  return { g, anims, fog: T.fog, T };
}
function envMap(renderer) {
  const pm = new THREE.PMREMGenerator(renderer); const sc = new THREE.Scene();
  sc.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, map: canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#9db4d8'); gr.addColorStop(0.55, '#2c3446'); gr.addColorStop(1, '#0d1018'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) })));
  const t = pm.fromScene(sc, 0.03).texture; pm.dispose(); return t;
}

/* ---------- specials ---------- */
/* each returns its hits as [time in seconds, damage multiplier]; effects are scheduled with ctx.at(time, fn) */
const moveName = (B, info) => info.special;
function specialOf(B) {
  const k = B.S.kind; if (k === 'seadragon') return 'seadragon'; /* own move keeps its own water theme through every mutation */
  if (['cobra', 'eagle', 'rooster', 'phoenix', 'kraken', 'jelly', 'spider', 'hydra'].includes(k)) return k;
  return { alk: 'burst', ae: 'quake', tm: 'blades', pt: 'molten', md: 'lightning', nm: 'breath', hal: 'gas', ng: 'beam', lan: 'laser', act: 'radiation' }[B.S.fam] || 'breath';
}
function breath(c, from, to, cols, K, dur = 1.0, size = 0.45) {
  const n = Math.round(dur * 70);
  for (let i = 0; i < n; i++) c.at(i / 70, () => { const d = to.clone().sub(from); const L = d.length(); d.normalize(); c.fx.p({ pos: from, v: d.multiplyScalar(L * (1.5 + Math.random() * 0.5)).add(V((Math.random() - .5) * 0.8, (Math.random() - .5) * 0.8, (Math.random() - .5) * 0.8)), c: cols[i % cols.length], life: 0.55, s0: size * 0.35 * K, s1: size * 1.6 * K, drag: 0.6 }); });
  c.at(0, () => c.fx.glow(from, cols[0], 0.3, 1.0 * K, dur));
  return [[0.3, 0.35], [0.6, 0.35], [0.9, 0.4]];
}
function explode(c, p, cols, K = 1, big = 1) { c.fx.flash(p, cols[0], 0.2, 1.1 * K * big, 0.45); c.fx.glow(p, cols[1] || cols[0], 0.5, 3 * K * big, 0.6); c.fx.burst(p, cols, Math.round(50 * K), 4 * K, { g: 2, life: 0.8, s0: 0.3 }); c.fx.ring(V(p.x, 0.05, p.z), cols[0], 0.2, 2.2 * K * big, 0.6); c.shake(0.25 * K * big); }
/* Seaborgium's jet: a strong water torrent by default, reflavored per mutation cause, bigger and tougher in Ultimate */
const SEA_FORM = {
  0: { cols: ['#ffffff', '#7ff0ff', '#3fd0e8'], tag: 'wave' },
  1: { cols: ['#c9d6c0', '#6fa0c8', '#3fd0e8'], tag: 'rock' },
  2: { cols: ['#ffe27a', '#ff8a2e', '#ffffff'], tag: 'steam' },
  3: { cols: ['#dce8ec', '#3fd0e8', '#ffffff'], tag: 'quake' },
  4: { cols: ['#ffd76a', '#7ff0ff', '#3fd0e8'], tag: 'rings' },
  5: { cols: ['#9B6BFF', '#3fd0e8', '#000000'], tag: 'vortex' },
  6: { cols: ['#3FD9D2', '#ff5cf0', '#ffffff'], tag: 'rift' },
  11: { cols: ['#5CC8FF', '#cfe0ff', '#ffffff'], tag: 'stars' },
  7: { cols: ['#5cf2ff', '#ff6ad5', '#ffe14a'], tag: 'echo' },
  8: { cols: ['#c9e9ff', '#ffffff', '#9fe8ff'], tag: 'ice' },
  9: { cols: ['#ffffff', '#ffe7a0', '#7ff0ff'], tag: 'pillar' },
  10: { cols: ['#fff4d6', '#ffe7a0', '#ffffff'], tag: 'genesis' },
  12: { cols: ['#ff2e2e', '#ffffff', '#7ff0ff'], tag: 'heart' },
  13: { cols: ['#ff2a6d', '#05d9e8', '#ffffff'], tag: 'glitch' },
  14: { cols: ['#26c2a3', '#ffffff', '#10201b'], tag: 'chess' },
};
function seaJet(c) {
  const F = SEA_FORM[c.B.form] || SEA_FORM[0], ult = c.B.ult, K = c.K * (ult ? 1.35 : 1), dur = ult ? 1.6 : 1.1;
  const h = breath(c, c.from, c.to, F.cols, K, dur, ult ? 0.75 : 0.55);
  const nGeyser = ult ? 6 : 4;
  c.at(0.15, () => { for (let i = 0; i < nGeyser; i++) c.at(i * 0.15, () => { const p = c.toBase.clone().add(V((Math.random() - .5) * 1.6, 0, (Math.random() - .5) * 1.6)); c.fx.pillar(p, F.cols[2] || F.cols[0], (ult ? 0.5 : 0.35) * K, (ult ? 3.6 : 2.6) * K, 0.9); c.fx.burst(p.clone().add(V(0, 0.3, 0)), [F.cols[0], F.cols[1]], 16, 3, { up: -0.8, g: 6 }); }); });
  if (F.tag === 'vortex') c.at(0.3, () => { for (let k = 0; k < 14; k++) c.at(k * 0.05, () => { const a = k * 0.9; c.fx.p({ pos: c.to.clone().add(V(Math.cos(a) * 0.9, 0.2, Math.sin(a) * 0.9)), v: V(), pull: c.to.clone(), c: '#9B6BFF', life: 0.5, s0: 0.15 }); }); });
  else if (F.tag === 'steam') c.at(0.5, () => c.fx.glow(c.to, '#ffcf4a', 1, 4 * K, 0.6));
  else if (F.tag === 'quake') c.at(0.6, () => { c.shake(0.2 * K); c.fx.ring(V(c.toBase.x, 0.05, c.toBase.z), '#ffffff', 0.3, 4 * K, 0.8); });
  else if (F.tag === 'rings') c.at(0.4, () => { for (let k = 0; k < 3; k++) c.at(k * 0.1, () => c.fx.ring(V(c.to.x, 0.3 + k * 0.3, c.to.z), '#ffd76a', 0.2, 1.2 + k * 0.4, 0.5)); });
  else if (F.tag === 'rift') c.at(0.35, () => c.fx.slash(c.to, '#ff5cf0', 1.1 * K, c.dir, 0.3, 1.1));
  else if (F.tag === 'ice') c.at(0.4, () => c.fx.spikes(c.toBase, c.toBase.clone().add(V(0, 0, 0.01)), F2('#c9e9ff'), 5, 1.2 * K));
  else if (F.tag === 'genesis') c.at(0.2, () => c.fx.beam(c.to.clone().add(V(0, 6, 0)), c.toBase, '#fff4d6', 0.5 * K, 0.9));
  else if (F.tag === 'glitch') c.at(0.2, () => c.glitchScreen());
  c.at(dur * 0.85, () => c.fx.ring(V(c.to.x, 0.05, c.to.z), '#ffffff', 0.3, (ult ? 4 : 2.5) * K, 0.7));
  if (ult) c.at(0.3, () => c.shake(0.3));
  return h.concat([[dur * 0.9, ult ? 0.7 : 0.4]]);
}
const F2 = c => F(c, { r: 0.3 });
const SPECIAL = {
  breath(c) { const col1 = c.B.S.glow; return breath(c, c.from, c.to, ['#ffffff', col1, col1], c.K); },
  gas(c) { const g = c.B.S.body; const h = breath(c, c.from, c.to, [c.B.S.glow, g, '#ffffff'], c.K, 1.2, 0.7); c.at(1.0, () => { c.fx.burst(c.to, [c.B.S.glow, g], 40, 1.5, { up: -0.2, life: 1.4, s0: 0.6, drag: 2 }); }); return h; },
  burst(c) { const orb = new THREE.Group(); orb.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.22 * c.K, 1), F('#5cc8ff', { e: '#2a8fff', ei: 1, op: 0.85 }))); orb.add(sprite('#ffb547', 0.9 * c.K, 0.8)); c.at(0.25, () => c.fx.shoot(c.from, c.to, 0.55, orb, { arc: 0.6, trail: '#5cc8ff', hit: () => { explode(c, c.to, ['#ffd24a', '#ff6a1f', '#ffffff'], c.K, 1.3); } })); return [[0.8, 1]]; },
  quake(c) { const mt = F(c.B.S.accent === '#E2B23A' ? '#a08060' : c.B.S.accent, { r: 0.8 }); c.at(0.2, () => { c.shake(0.2); c.fx.spikes(c.base, c.toBase, mt, 7, 1.2 * c.K); }); c.at(0.6, () => c.fx.burst(c.toBase, ['#c8b090', '#806040'], 30, 3, { g: 6, up: -0.6 })); return [[0.6, 1]]; },
  blades(c) { for (let i = 0; i < 3; i++) c.at(0.15 + i * 0.18, () => { const b = new THREE.Mesh(crescentGeo(), F('#e8eef5', { m: 1, r: 0.15, e: c.B.fc, ei: 0.5, side: THREE.DoubleSide })); b.scale.setScalar(0.45 * c.K); c.fx.shoot(c.from.clone().add(V(0, (i - 1) * 0.3, 0)), c.to.clone().add(V(0, (i - 1) * 0.3, 0)), 0.35, b, { spin: 0, face: 1, trail: '#ffffff', ts: 0.2, hit: () => { c.fx.burst(c.to, ['#ffffff', c.B.fc], 14, 3); c.fx.slash(c.to, '#ffffff', 0.7, c.dir, 0.3, i); } }); }); return [[0.5, 0.33], [0.68, 0.33], [0.86, 0.34]]; },
  molten(c) { const o = new THREE.Mesh(new THREE.IcosahedronGeometry(0.25 * c.K, 1), F('#ff8a3d', { e: '#ff4a00', ei: 1.4 })); c.at(0.25, () => c.fx.shoot(c.from, c.to, 0.6, o, { arc: 1.2, trail: '#ff6a1f', ts: 0.35, hit: () => { explode(c, c.to, ['#ff8a3d', '#ffd27a'], c.K); const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 16), glowMat('#ff5a1f', 0.6)); pool.rotation.x = -Math.PI / 2; pool.position.set(c.to.x, 0.03, c.to.z); c.fx.add(pool, 1.4, (q, k) => { q.scale.setScalar(0.3 + ease(Math.min(1, k * 3)) * 1.2 * c.K); q.material.opacity = 0.6 * (1 - k); }); } })); return [[0.85, 1]]; },
  lightning(c) { const hits = []; for (let i = 0; i < 4; i++) { c.at(0.2 + i * 0.16, () => { const top = c.to.clone().add(V((Math.random() - .5) * 0.6, 4, 0)); c.fx.zap(top, c.to, c.B.S.glow, 0.25); c.fx.zap(c.from, c.to, '#ffffff', 0.2); c.fx.glow(c.to, c.B.S.glow, 0.5, 1.8, 0.3); c.fx.burst(c.to, ['#ffffff', c.B.S.glow], 12, 3); c.shake(0.1); }); hits.push([0.2 + i * 0.16, 0.25]); } return hits; },
  beam(c) { c.at(0.3, () => { c.fx.beam(c.from, c.to, c.B.S.glow, 0.16 * c.K, 0.9); c.fx.glow(c.from, c.B.S.glow, 0.4, 1.4, 0.9); }); c.at(0.4, () => c.fx.burst(c.to, [c.B.S.glow, '#ffffff'], 30, 3)); return [[0.45, 0.5], [0.85, 0.5]]; },
  laser(c) { c.at(0.25, () => { for (let k = 0; k < 3; k++) c.fx.ringFace(c.from.clone().lerp(c.to, 0.2 + k * 0.25), c.B.S.glow, 0.15, 0.6, 0.6, c.cam); c.fx.beam(c.from, c.to, '#ff6ad5', 0.09 * c.K, 0.8); }); c.at(0.5, () => c.fx.burst(c.to, ['#ff6ad5', '#ffffff'], 24, 3)); return [[0.4, 0.5], [0.8, 0.5]]; },
  radiation(c) { c.at(0.1, () => { c.fx.flash(c.center, '#7CFF4F', 0.3, 1.5 * c.K, 0.6, 0.7); for (let i = 0; i < 3; i++) c.at(i * 0.15, () => c.fx.ring(V(c.base.x, 0.05, c.base.z), '#7CFF4F', 0.4, 5.5 * c.K, 0.9)); c.fx.burst(c.center, ['#b8ff7a', '#7CFF4F'], 60, 4 * c.K); c.shake(0.2); }); return [[0.55, 1]]; },
  seadragon(c) { return seaJet(c); },
  cobra(c) { const glob = new THREE.Group(); glob.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.17 * c.K, 1), F('#9CFF5A', { e: '#5BFF2E', ei: 1.8 }))); glob.add(sprite('#7CFF4F', 0.8 * c.K, 0.85));
    c.at(0.0, () => c.fx.glow(c.from, '#7CFF4F', 0.2, 1.0, 0.35));
    c.at(0.3, () => c.fx.shoot(c.from, c.to, 0.5, glob, { arc: 0.4, trail: '#7CFF4F', hit: () => { /* fission: the glob splits into three blasts */ for (let k = 0; k < 3; k++) c.at(k * 0.14, () => { const p = c.to.clone().add(V(Math.cos(k * 2.1) * 0.6, (k - 1) * 0.2, Math.sin(k * 2.1) * 0.6)); explode(c, p, ['#b8ff7a', '#7CFF4F', '#ffffff'], c.K * 0.8); }); c.at(0.4, () => c.fx.ring(V(c.to.x, 0.05, c.to.z), '#7CFF4F', 0.3, 4 * c.K, 1.0)); } }));
    return [[0.8, 0.35], [0.94, 0.3], [1.08, 0.35]]; },
  eagle(c) { /* Freedom Blast */ c.at(0.0, () => { c.fx.ringFace(c.from, '#ffffff', 0.2, 1.4, 0.5, c.cam); }); c.at(0.25, () => { const cols = ['#D62839', '#F4F1EA', '#1E3A8A']; cols.forEach((cc, i) => { const off = V(0, (i - 1) * 0.16 * c.K, 0); c.fx.beam(c.from.clone().add(off), c.to.clone().add(off), cc, 0.1 * c.K, 0.9); }); });
    for (let i = 0; i < 8; i++) c.at(0.3 + i * 0.08, () => { const st = new THREE.Mesh(geo('featherE', () => new THREE.OctahedronGeometry(0.1).scale(0.6, 1.6, 0.3)), F('#ffffff', { e: '#ffffff', ei: 1 })); st.scale.setScalar(c.K); c.fx.shoot(c.from, c.to.clone().add(V((Math.random() - .5), (Math.random() - .5), (Math.random() - .5))), 0.45, st, { spin: 8, trail: i % 2 ? '#D62839' : '#5c8aff', ts: 0.2 }); });
    c.at(0.9, () => { explode(c, c.to, ['#ffffff', '#D62839', '#1E3A8A'], c.K); for (let i = 0; i < 12; i++) c.fx.p({ pos: c.to, v: V((Math.random() - .5) * 5, Math.random() * 4, (Math.random() - .5) * 5), c: ['#D62839', '#ffffff', '#5c8aff'][i % 3], life: 1, s0: 0.35, g: 4 }); });
    return [[0.5, 0.3], [0.7, 0.3], [0.95, 0.5]]; },
  rooster(c) { const bread = F('#D49A4E', { r: 0.85 }); const hits = []; for (let i = 0; i < 5; i++) { c.at(0.12 + i * 0.13, () => { const b = new THREE.Mesh(geo('bag2', () => new THREE.CapsuleGeometry(0.07, 0.8, 3, 7)), bread); b.scale.setScalar(c.K); c.fx.shoot(c.from.clone().add(V(0, 0.3, 0)), c.to.clone().add(V((Math.random() - .5) * 0.6, (Math.random() - .5) * 0.5, 0)), 0.5, b, { arc: 1, spin: 14, trail: '#f3d9a2', ts: 0.15, tl: 0.3, hit: () => c.fx.burst(c.to, ['#f3d9a2', '#d49a4e', '#ffffff'], 14, 2.5, { g: 5 }) }); }); hits.push([0.62 + i * 0.13, 0.2]); } return hits; },
  phoenix(c) { const h = breath(c, c.from, c.to, ['#fff2a8', '#ffb547', '#ff5a1f'], c.K, 1.0, 0.6); c.at(1.0, () => explode(c, c.to, ['#ffb547', '#ff5a1f'], c.K)); return h; },
  kraken(c) { c.at(0.2, () => { for (let i = 0; i < 4; i++) { const p = c.toBase.clone().add(V(Math.cos(i * 1.6) * 0.8, 0, Math.sin(i * 1.6) * 0.8)); c.fx.spikes(p, p.clone().add(V(0, 0, 0.01)), F(c.B.S.body), 1, 2.0 * c.K, 1.0); } c.fx.burst(c.toBase, ['#0b0b14', '#3a2a5a'], 40, 2.5, { up: -0.5, s0: 0.5, life: 1.2 }); c.shake(0.15); }); return [[0.4, 0.5], [0.7, 0.5]]; },
  jelly(c) { const hits = []; for (let i = 0; i < 5; i++) { c.at(0.15 + i * 0.12, () => { c.fx.zap(c.from, c.to, c.B.S.glow, 0.2); c.fx.zap(c.from, c.to, '#ffffff', 0.15); c.fx.glow(c.to, c.B.S.glow, 0.4, 1.3, 0.25); }); hits.push([0.15 + i * 0.12, 0.2]); } return hits; },
  spider(c) { const web = new THREE.Group(); for (let k = 0; k < 6; k++) { const l = new THREE.Mesh(geo('wl', () => new THREE.PlaneGeometry(0.02, 1.2)), glowMat('#ffffff', 0.8, THREE.DoubleSide)); l.rotation.z = k / 6 * Math.PI; web.add(l); } for (let k = 1; k < 4; k++) web.add(new THREE.Mesh(new THREE.RingGeometry(k * 0.18, k * 0.18 + 0.015, 6), glowMat('#ffffff', 0.7, THREE.DoubleSide))); web.scale.setScalar(c.K);
    c.at(0.25, () => c.fx.shoot(c.from, c.to, 0.45, web, { face: 1, trail: '#ffffff', ts: 0.12, hit: () => { c.fx.burst(c.to, ['#ffffff', c.B.S.glow], 20, 2); c.fx.ringFace(c.to, '#ffffff', 0.2, 1.2, 0.6, c.cam); } })); return [[0.7, 1]]; },
  hydra(c) { let h = []; c.B.mouths.forEach((m, i) => { const f = wp(m); c.at(i * 0.15, () => {}); h = h.concat(breath(Object.assign({}, c, { at: (t, fn) => c.at(t + i * 0.15, fn) }), f, c.to, ['#ffffff', ['#7CFF4F', '#ff5a1f', '#5cc8ff'][i % 3]], c.K * 0.7, 0.8, 0.4).map(([t, m2]) => [t + i * 0.15, m2 / 3])); }); return h; },
  /* mutation moves */
  f1(c) { const moon = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55 * c.K, 1), F('#c9ccd4', { r: 0.9 })); const sky = c.to.clone().add(V(-0.5, 5, 0)); c.at(0.2, () => c.fx.shoot(sky, c.to, 0.7, moon, { spin: 2, trail: '#9fb4ff', ts: 0.6, hit: () => { explode(c, c.to, ['#c9ccd4', '#5B8CFF', '#ffffff'], c.K, 1.5); c.fx.burst(c.toBase, ['#8a7560', '#c9ccd4'], 40, 4, { g: 8, up: -0.7, s0: 0.25 }); } })); return [[0.9, 1.1]]; },
  f2(c) { const h = breath(c, c.from, c.to, ['#ffffff', '#ffe27a', '#ff8a2e', '#ff4a10'], c.K * 1.2, 1.0, 0.6); c.at(0.95, () => { c.fx.glow(c.to, '#ffcf4a', 1, 5 * c.K, 0.7); explode(c, c.to, ['#ffe27a', '#ff6a1f'], c.K); }); return h; },
  f3(c) { const hits = []; for (let i = 0; i < 6; i++) { const tg = c.toBase.clone().add(V((Math.random() - .5) * 1.6, 0.2, (Math.random() - .5) * 1.6)); c.at(0.1 + i * 0.12, () => { const m = new THREE.Group(); m.add(new THREE.Mesh(DOD(), F('#3a2c26', { e: '#ff4a10', ei: 0.6 }))); m.children[0].scale.setScalar(0.22 * c.K); m.add(sprite('#ff7a2e', 0.9 * c.K, 0.9)); c.fx.shoot(tg.clone().add(V(-2, 6, 0)), tg, 0.5, m, { spin: 4, trail: '#ff7a2e', ts: 0.45, hit: () => explode(c, tg, ['#ff8a3d', '#ffd27a'], c.K * 0.6) }); }); hits.push([0.6 + i * 0.12, 0.2]); } return hits; },
  f4(c) { const pc = ['#7fb0ff', '#ff8a5c', '#7dffcf', '#ffd76a', '#c9a0ff']; const hits = []; pc.forEach((cc, i) => { c.at(0.1 + i * 0.12, () => { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15 * c.K, 1), F(cc, { e: cc, ei: 0.6 })); const st = c.center.clone().add(V(Math.cos(i * 1.3) * 0.9, 1 + Math.sin(i) * 0.3, Math.sin(i * 1.3) * 0.9)); c.fx.shoot(st, c.to, 0.5, p, { arc: 0.8, trail: cc, hit: () => { c.fx.burst(c.to, [cc, '#ffffff'], 18, 3); c.fx.glow(c.to, cc, 0.4, 1.6, 0.35); } }); }); hits.push([0.6 + i * 0.12, 0.22]); }); return hits; },
  f5(c) { c.at(0.2, () => { const bh = new THREE.Group(); bh.add(new THREE.Mesh(new THREE.SphereGeometry(0.35 * c.K, 20, 14), new THREE.MeshBasicMaterial({ color: '#000' }))); const d = new THREE.Mesh(new THREE.RingGeometry(0.45 * c.K, 1.2 * c.K, 48), new THREE.MeshBasicMaterial({ map: diskTex(), transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })); d.rotation.x = -Math.PI / 2 + 0.3; bh.add(d); bh.position.copy(c.to).add(V(0, 0.4, 0));
      c.fx.add(bh, 1.3, (o, k) => { const s = k < 0.2 ? ease(k / 0.2) : k > 0.85 ? 1 - (k - 0.85) / 0.15 : 1; o.scale.setScalar(s); d.rotation.z += 0.15; if (Math.random() < 0.8) { const a = Math.random() * TAU; c.fx.p({ pos: o.position.clone().add(V(Math.cos(a) * 2, (Math.random() - .5), Math.sin(a) * 2)), v: V(), pull: o.position.clone(), c: Math.random() < .5 ? '#b48cff' : '#ffffff', life: 0.5, s0: 0.15, s1: 0.02 }); } }, () => explode(c, c.to, ['#ffffff', '#b48cff', '#5a2aff'], c.K, 1.4)); }); return [[0.6, 0.3], [0.9, 0.3], [1.5, 0.5]]; },
  f6(c) { const hits = []; for (let i = 0; i < 3; i++) { c.at(0.2 + i * 0.2, () => { c.fx.slash(c.to, i % 2 ? '#ff5cf0' : '#3fd9d2', 1.4 * c.K, c.dir, 0.45, i * 1.1); c.fx.burst(c.to, ['#ff5cf0', '#3fd9d2', '#ffffff'], 20, 3); c.shake(0.12); }); hits.push([0.2 + i * 0.2, 0.33]); } c.at(0.1, () => { const p = new THREE.Mesh(new THREE.CircleGeometry(0.9 * c.K, 32), new THREE.MeshBasicMaterial({ map: starsTex(), transparent: true, side: THREE.DoubleSide })); p.position.copy(c.to); p.quaternion.copy(c.cam.quaternion); c.fx.add(p, 0.9, (o, k) => { o.scale.set(1, Math.sin(k * Math.PI) * 1.4, 1); }); }); return hits; },
  f11(c) { const n = 90; for (let i = 0; i < n; i++) c.at(0.2 + i / 110, () => { const a = i * 0.5, r = 0.25 * c.K; const d = c.to.clone().sub(c.from); const L = d.length(); d.normalize(); const side = V(-d.z, 0, d.x); const p = c.from.clone().add(side.multiplyScalar(Math.cos(a) * r)).add(V(0, Math.sin(a) * r, 0)); c.fx.p({ pos: p, v: d.multiplyScalar(L * 1.4), c: i % 3 ? '#cfe0ff' : '#e9a0ff', life: 0.7, s0: 0.25, s1: 0.05, drag: 0 }); }); c.at(0.85, () => { const g = new THREE.Mesh(new THREE.PlaneGeometry(2.5 * c.K, 2.5 * c.K), new THREE.MeshBasicMaterial({ map: galaxyTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); g.position.copy(c.to); g.quaternion.copy(c.cam.quaternion); c.fx.add(g, 1, (o, k) => { o.rotateZ(0.1); o.material.opacity = 1 - k; o.scale.setScalar(0.4 + k); }); explode(c, c.to, ['#cfe0ff', '#5cc8ff'], c.K); }); return [[0.6, 0.4], [0.95, 0.6]]; },
  f7(c) { const hits = []; const cols = ['#5cf2ff', '#ff6ad5', '#ffe14a']; for (let i = 0; i < 3; i++) { c.at(i * 0.2, () => { const e = c.B.root.clone(true); const gm = glowMat(cols[i], 0.35); e.traverse(q => { if (q.isMesh) q.material = gm; }); const a = c.B.root.position.clone(), b = c.toBase.clone().sub(c.dir.clone().multiplyScalar(0.8)); e.quaternion.copy(c.B.root.quaternion); c.fx.add(e, 0.45, (o, k) => { o.position.copy(a).lerp(b, ease(k)); }, () => { c.fx.slash(c.to, cols[i], 1.0, c.dir, 0.3, i); c.fx.burst(c.to, [cols[i], '#ffffff'], 16, 3); }); }); hits.push([0.45 + i * 0.2, 0.33]); } return hits; },
  f8(c) { const cm = F('#ff8ae0', { e: '#ff4ad0', ei: 0.8, op: 0.9, r: 0.15 }); c.at(0.15, () => { c.fx.spikes(c.base, c.toBase, cm, 8, 1.3 * c.K, 0.9, 0.04); }); c.at(0.5, () => { for (let k = 0; k < 6; k++) { const p = c.toBase.clone().add(V(Math.cos(k) * 0.5, 0, Math.sin(k) * 0.5)); c.fx.spikes(p, p.clone().add(V(0, 0, 0.01)), cm, 1, 1.8 * c.K, 0.8); } c.fx.burst(c.to, ['#ff8ae0', '#ffd76a', '#ffffff'], 30, 3); }); return [[0.45, 0.4], [0.6, 0.6]]; },
  f9(c) { const hits = []; for (let i = 0; i < 3; i++) { c.at(0.15 + i * 0.22, () => { const p = c.toBase.clone().add(V((i - 1) * 0.5, 0, (i % 2) * 0.3)); c.fx.pillar(p, '#fff4d6', 0.35 * c.K, 8, 0.7); c.fx.ring(V(p.x, 0.05, p.z), '#ffe7a0', 0.2, 1.4, 0.6); c.fx.glow(p.clone().add(V(0, 1, 0)), '#ffffff', 0.5, 2.5, 0.4); c.shake(0.12); }); hits.push([0.2 + i * 0.22, 0.34]); } c.at(0, () => c.fx.ring(V(c.to.x, 3.5, c.to.z), '#ffe7a0', 0.4, 1.8, 1.0)); return hits; },
  f12(c) { const hits = []; const h = new THREE.Mesh(heartGeo(), F('#ff1e1e', { e: '#ff0000', ei: 1.4 })); h.rotation.z = Math.PI; h.scale.setScalar(0.2 * c.K); c.at(0.1, () => c.fx.shoot(c.from, c.to, 0.4, h, { trail: '#ff2e2e', ts: 0.3 })); for (let i = 0; i < 4; i++) { c.at(0.5 + i * 0.12, () => { c.fx.slash(c.to, '#ff2e2e', 1.2 * c.K, c.dir, 0.35, i * 0.8); c.fx.burst(c.to, ['#ff2e2e', '#ffffff'], 12, 3); }); hits.push([0.5 + i * 0.12, 0.25]); } return hits; },
  f10(c) { c.at(0.2, () => { const top = c.to.clone().add(V(0, 9, 0)); c.fx.beam(top, c.toBase, '#fff4d6', 0.6 * c.K, 1.0); c.fx.beam(c.from, c.to, '#ffe7a0', 0.2 * c.K, 0.9); c.fx.ring(V(c.to.x, 0.06, c.to.z), '#ffffff', 0.3, 3.5 * c.K, 0.9); }); c.at(0.9, () => explode(c, c.to, ['#ffffff', '#ffe7a0'], c.K, 1.6)); return [[0.4, 0.4], [0.95, 0.7]]; },
  f14(c) { /* Brilliant Sacrifice: every piece on the board is spent, one after another, until the king delivers the !! */
    const hits = [], T = '#26c2a3', W = F('#f4f1ea', { r: 0.3 }), Bk = F('#10201b', { r: 0.3, e: T, ei: 0.3 });
    const sp = (kind, mat, a, b, dur, arc, k0, spin) => { const m = chessPiece(kind, mat); m.scale.setScalar(k0 * c.K); c.fx.shoot(a, b, dur, m, { arc, spin: spin || 0 }); };
    const hit = (t, m, p, cols, k) => { hits.push([t, m]); c.at(t - 0.02, () => { explode(c, p, cols, k, 0.7); c.shake(0.12); }); };
    for (let i = 0; i < 8; i++) { const x = (i - 3.5) * 0.42, a = c.from.clone().add(V(x, 0.3, 0)), b = c.to.clone().add(V(x * 0.6, -0.5, 0)); c.at(0.04 * i, () => sp('p', W, a, b, 0.36, 0.5, 0.4)); hit(0.4 + 0.04 * i, 0.1, b, [T, '#ffffff'], 0.18); }
    c.at(0.55, () => { sp('n', W, c.from.clone(), c.to.clone().add(V(1.2, 0, 0)), 0.45, 2.2, 0.55, 3); sp('n', Bk, c.from.clone(), c.to.clone().add(V(-1.2, 0, 0)), 0.45, 2.2, 0.55, -3); }); hit(1.0, 0.25, c.to.clone().add(V(1.2, 0, 0)), [T, '#ffffff'], 0.5); hit(1.02, 0.25, c.to.clone().add(V(-1.2, 0, 0)), ['#ffd76a', '#ffffff'], 0.5);
    c.at(1.15, () => { c.fx.beam(c.to.clone().add(V(-3, 3, -1)), c.to.clone().add(V(3, -0.3, 1)), T, 0.16, 0.4); c.fx.beam(c.to.clone().add(V(3, 3, -1)), c.to.clone().add(V(-3, -0.3, 1)), '#ffffff', 0.16, 0.4); sp('b', W, c.to.clone().add(V(-3, 3, -1)), c.to, 0.36, 0, 0.6); sp('b', Bk, c.to.clone().add(V(3, 3, -1)), c.to, 0.36, 0, 0.6); }); hit(1.5, 0.3, c.to, [T, '#ffffff', '#ffd76a'], 0.8);
    c.at(1.55, () => { [-1.7, 1.7].forEach((x, i) => { const t = c.to.clone().add(V(x, 0.1, 0)); sp('r', i ? Bk : W, t.clone().add(V(0, 8, 0)), t, 0.3, 0, 0.7); c.at(0.3, () => { c.fx.pillar(V(t.x, 0, t.z), T, 0.5, 5, 0.5); c.fx.ring(V(t.x, 0.05, t.z), '#ffffff', 0.2, 2.4, 0.5); }); }); }); hit(1.9, 0.35, c.to, [T, '#ffffff'], 1.0);
    c.at(1.95, () => sp('q', W, c.to.clone().add(V(0, 7, 0)), c.to.clone().add(V(0, 0.2, 0)), 0.45, 0, 1.0, 2)); hit(2.4, 0.6, c.to, ['#ffd76a', '#ffffff', T], 1.4);
    c.at(2.5, () => { sp('k', Bk, c.to.clone().add(V(0, 4, 0)), c.to.clone().add(V(0, 0.2, 0)), 0.5, 0, 1.1); });
    c.at(3.0, () => { explode(c, c.to, ['#ffffff', T, '#ffd76a'], 2.6, 1.4); for (let k = 0; k < 4; k++) c.fx.ring(V(c.toBase.x, 0.05 + k * 0.05, c.toBase.z), k % 2 ? T : '#ffffff', 0.3, 5 + k * 2, 0.9); c.fx.pillar(c.toBase, T, 1.2, 12, 0.9); c.shake(0.5); c.glitchScreen && 0;
      const tx = canvasTex(256, 256, (g, w, h) => { g.fillStyle = T; g.beginPath(); g.arc(w / 2, h / 2, w * 0.46, 0, TAU); g.fill(); g.fillStyle = '#ffffff'; g.font = 'bold 150px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!!', w / 2, h / 2 + 8); });
      const bd = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthTest: false })); bd.position.copy(c.to).add(V(0, 2.4, 0)); bd.scale.setScalar(0.1); c.fx.add(bd, 1.6, (o, k) => { o.scale.setScalar(2.6 * Math.min(1, k * 6) * (1 + Math.sin(k * 20) * 0.04)); o.material.opacity = k > 0.75 ? (1 - k) * 4 : 1; o.position.y = c.to.y + 2.2 + k * 0.5; }); });
    hits.push([3.05, 1.0]);
    return hits; },
  f13(c) { const hits = []; for (let i = 0; i < 6; i++) { c.at(i * 0.11, () => { const b = new THREE.Mesh(geo('gb2', () => new THREE.BoxGeometry(1, 1, 1)), i % 3 === 0 ? glowMat('#ff2a6d') : i % 3 === 1 ? glowMat('#05d9e8') : new THREE.MeshBasicMaterial({ color: '#fff' })); b.scale.setScalar(0.18 * c.K); c.fx.shoot(c.from, c.to.clone().add(V((Math.random() - .5), (Math.random() - .5), (Math.random() - .5))), 0.3, b, { spin: 12, hit: () => c.fx.burst(c.to, ['#ff2a6d', '#05d9e8', '#ffffff'], 10, 3) }); c.glitchScreen(); }); hits.push([0.3 + i * 0.11, 0.18]); } return hits; }
};
const starGeoE = () => geo('starE', () => { const r = 0.12, sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.42 : r; i ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } return new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }); });

/* ---------- real basic attacks: each creature fights in its own way ---------- */
const ATK_KIND = { dino: 'claw', bat: 'claw', vulture: 'claw', eagle: 'claw', qilin: 'horn', mammoth: 'slam', golem: 'slam', tortoise: 'slam', frog: 'tongue', chameleon: 'tongue', spider: 'bite', cobra: 'bite', seaborg: 'bite', scorpion: 'sting', rooster: 'peck' };
const fangGeo = () => geo('fangA', () => new THREE.ConeGeometry(0.07, 0.5, 6));
function attackFx(c, kind, i, p, K) {
  const fc = c.B.fc, glow = (c.B.S && c.B.S.glow) || fc, dir = c.dir, at = c.at, fx = c.fx, ground = V(p.x, 0.05, p.z);
  const side = i % 2 ? -1 : 1;
  if (kind === 'claw') { /* three parallel claw rakes, staggered, with scratch sparks */
    for (let k = 0; k < 3; k++) at(k * 0.045, () => { const o = p.clone().add(V(side * (k - 1) * 0.18, (1 - k) * 0.2, 0)); fx.slash(o, k === 1 ? '#ffffff' : fc, 1.15 * K, dir, 0.26, side * (0.9 + k * 0.08)); });
    at(0.1, () => fx.burst(p, ['#ffffff', fc], 14, 3.2));
  } else if (kind === 'horn') { /* a flaming horn sweep: one wide arc, a flare and trailing embers */
    fx.slash(p, '#ffb347', 1.7 * K, dir, 0.34, side * 0.3); at(0.05, () => fx.slash(p.clone().add(V(0, 0.15, 0)), '#ffffff', 1.3 * K, dir, 0.25, side * 0.3));
    fx.glow(p, '#ff7a2a', 0.3, 1.5 * K, 0.35); at(0.08, () => fx.burst(p, ['#ffd76a', '#ff5a1f'], 20, 3.5, { g: 3, life: 0.7 }));
  } else if (kind === 'slam') { /* a crushing stomp: shockwave rings, rubble and a ground crack */
    fx.ring(ground, '#ffffff', 0.3, 2.4 * K, 0.5); at(0.07, () => fx.ring(ground, fc, 0.2, 3.4 * K, 0.7));
    fx.spikes(c.toBase.clone().add(V(-0.6, 0, 0)), c.toBase.clone().add(V(0.6, 0, 0.01)), F('#8a7a68', { r: 0.9 }), 4, 0.8 * K);
    for (let k = 0; k < 9; k++) { const a = k * 0.7 + i; fx.p({ pos: ground.clone().add(V(Math.cos(a) * 0.4, 0.1, Math.sin(a) * 0.4)), v: V(Math.cos(a) * 2.4, 3 + (k % 3), Math.sin(a) * 2.4), c: k % 2 ? '#8a7a68' : '#c9bfa8', life: 0.9, s0: 0.22, g: 9 }); }
    c.shake(0.22 * K);
  } else if (kind === 'tongue') { /* a whip-fast tongue lash that snaps back */
    const tip = '#ff6f9c'; fx.beam(c.from, p, tip, 0.07 * K, 0.22); at(0.12, () => { fx.beam(p, c.from, tip, 0.05 * K, 0.14); });
    fx.glow(p, '#ff9fbd', 0.2, 0.9 * K, 0.3); fx.burst(p, ['#ff9fbd', '#ffffff'], 10, 2.5); fx.slash(p, '#ffffff', 0.8 * K, dir, 0.18, side * 1.2);
  } else if (kind === 'bite') { /* upper and lower fangs clamp shut, venom sprays */
    const mk = up => { const g = new THREE.Group(), cn = new THREE.Mesh(fangGeo(), F('#f4f1ea', { e: glow, ei: 0.5 })); cn.position.y = 0.25; g.add(cn); if (up) g.rotation.x = Math.PI; g.scale.setScalar(K * 1.2); return g; };
    fx.shoot(p.clone().add(V(0, 0.9, 0)), p.clone().add(V(0, 0.1, 0)), 0.16, mk(true), {}); fx.shoot(p.clone().add(V(0, -0.6, 0)), p.clone().add(V(0, 0.05, 0)), 0.16, mk(false), {});
    at(0.16, () => { fx.ring(ground, glow, 0.1, 1.2 * K, 0.35); for (let k = 0; k < 10; k++) { const a = Math.random() * TAU; fx.p({ pos: p.clone(), v: V(Math.cos(a) * 2, 1.5 + Math.random() * 2, Math.sin(a) * 2), c: glow, life: 0.8, s0: 0.14, g: 6 }); } fx.glow(p, glow, 0.2, 1.0 * K, 0.35); c.shake(0.1); });
  } else if (kind === 'sting') { /* a stabbing stinger: a hard lance of venom with a puncture burst */
    fx.beam(c.from, p, glow, 0.12 * K, 0.16); at(0.1, () => { fx.ring(ground, glow, 0.1, 1.5 * K, 0.4); fx.burst(p, [glow, '#ffffff'], 18, 3); for (let k = 0; k < 8; k++) fx.p({ pos: p.clone(), v: V((Math.random() - .5) * 2.5, 2 + Math.random() * 2, (Math.random() - .5) * 2.5), c: glow, life: 0.9, s0: 0.15, g: 7 }); c.shake(0.12); });
  } else if (kind === 'peck') { /* a rapid flurry of beak jabs */
    for (let k = 0; k < 4; k++) at(k * 0.06, () => { const o = p.clone().add(V((Math.random() - .5) * 0.7, (Math.random() - .5) * 0.6, 0)); fx.slash(o, '#ffffff', 0.55 * K, dir, 0.12, k); fx.burst(o, ['#ffffff', fc], 5, 2); });
    at(0.24, () => { for (let k = 0; k < 6; k++) fx.p({ pos: p.clone(), v: V((Math.random() - .5) * 3, Math.random() * 3, (Math.random() - .5) * 3), c: '#f4f1ea', life: 1.1, s0: 0.12, g: 2 }); });
  }
  at(0.05, () => starBurst(c, p, ['#ffd76a', '#ffffff', '#ffd76a'], 4 + Math.round(K * 2), 0.9 + 0.5 * K, 0.13 + 0.03 * K));
}
/* the small extra flash every mutation adds to a normal hit */
function hitSpark(c, B, p) {
  const f = B.form; const fc = B.fc;
  c.fx.slash(p, '#ffffff', 0.9, c.dir, 0.25, Math.random() * 3);
  if (!f) { c.fx.burst(p, ['#ffffff', fc], 14, 3); return; }
  if (f === 1) c.fx.burst(p, ['#8a7560', '#c9ccd4'], 16, 3, { g: 6 });
  else if (f === 2 || f === 3) { c.fx.glow(p, '#ff8a2e', 0.4, 1.6, 0.3); c.fx.burst(p, ['#ffe27a', '#ff6a1f'], 18, 3); }
  else if (f === 5) { for (let i = 0; i < 16; i++) { const a = Math.random() * TAU; c.fx.p({ pos: p.clone().add(V(Math.cos(a), Math.random() - .5, Math.sin(a))), pull: p.clone(), c: '#b48cff', life: 0.35, s0: 0.15 }); } }
  else if (f === 12) { c.fx.slash(p, '#ff2e2e', 1.1, c.dir, 0.3, 1.2); }
  else if (f === 13) { c.fx.burst(p, ['#ff2a6d', '#05d9e8', '#ffffff'], 16, 3); c.glitchScreen(); }
  else if (f === 14) { c.fx.burst(p, ['#26c2a3', '#ffffff', '#10201b'], 20, 3); }
  else c.fx.burst(p, ['#ffffff', fc, fc], 18, 3);
}

/* ---------- stars, and a signature Finisher for every creature ---------- */
const starGeo = () => geo('star5', () => { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.4 : 1, a = i / 10 * TAU + Math.PI / 2; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } sh.closePath(); return new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: false }).translate(0, 0, -0.1); });
function starBurst(c, p, cols, n = 7, r = 1.6, s = 0.2) {
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(starGeo(), glowMat(cols[i % cols.length], 0.95, THREE.DoubleSide)); m.scale.setScalar(s * (0.7 + Math.random() * 0.6)); m.lookAt(c.cam.position);
    const a = i / n * TAU + Math.random() * 0.6, to = p.clone().add(V(Math.cos(a) * r, 0.3 + Math.random() * r * 0.7, Math.sin(a) * r));
    c.fx.shoot(p.clone(), to, 0.5 + Math.random() * 0.2, m, { spin: 5 });
  }
}
const rockM = (s, color) => { const m = new THREE.Mesh(geo('rkd', () => new THREE.DodecahedronGeometry(1, 0)), F(color, { r: 0.95 })); m.scale.set(s, s * 0.8, s * 0.9); return m; };
const tubeM = (len, w, color, e) => { const m = new THREE.Mesh(geo('tube6', () => new THREE.CylinderGeometry(1, 1, 1, 8).rotateZ(Math.PI / 2)), F(color, { r: 0.5, e, ei: e ? 0.5 : 0 })); m.scale.set(len, w, w); return m; };
const rain = (c, n, h, spread, mk, step, land) => { for (let i = 0; i < n; i++) c.at(i * step, () => { const t = c.to.clone().add(V((Math.random() - 0.5) * spread, 0, (Math.random() - 0.5) * spread)); t.y = 0.15; const m = mk(i); c.fx.shoot(t.clone().add(V((Math.random() - 0.5) * 2, h, (Math.random() - 0.5) * 2)), t, 0.38, m, { spin: 3 }); c.at(0.38, () => land(t, i)); }); };
const FIN_BODY = { spider: 'leap', frog: 'leap', mammoth: 'rear', chameleon: 'spin', golem: 'rear', dino: 'rear', scorpion: 'spin', tortoise: 'rear', qilin: 'rear', cobra: 'coil', eagle: 'dive', rooster: 'rear', seaborg: 'coil', vulture: 'dive', bat: 'dive' };
const FIN_TAG = { spider: 'The web closes', frog: 'The ground answers', mammoth: 'Nothing stands in its path', chameleon: 'Every colour at once', golem: 'The mountain remembers', dino: 'The old king roars', scorpion: 'One sting, one end', tortoise: 'The earth sits down', qilin: 'The sky burns gold', cobra: 'Three heads, one verdict', eagle: 'From the high wind', rooster: 'Vive la victoire', seaborg: 'The sea takes its crown', vulture: 'The light draws them in', bat: 'Midnight takes the stage' };
const FIN_RIG = { spider: 'dive', frog: 'dive', mammoth: 'whip', chameleon: 'orbit', golem: 'dive', dino: 'rise', scorpion: 'whip', tortoise: 'dive', qilin: 'orbit', cobra: 'orbit', eagle: 'dive', rooster: 'whip', seaborg: 'rise', vulture: 'rise', bat: 'orbit' };
const FIN_PAL = { spider: ['#ffffff', '#b48cff'], frog: ['#c9bfa8', '#ffb347'], mammoth: ['#ffffff', '#c9ccd4'], chameleon: ['#ff4d8d', '#4dd2ff'], golem: ['#c9bfa8', '#a6ff6a'], dino: ['#ffe27a', '#ff6a1f'], scorpion: ['#b6ff5a', '#ffffff'], tortoise: ['#c9bfa8', '#9fc4ff'], qilin: ['#ffd76a', '#ff5a1f'], cobra: ['#7CFF4F', '#ffffff'], eagle: ['#ff4d4d', '#4d7dff'], rooster: ['#4d7dff', '#ffffff'], seaborg: ['#59d7d0', '#ffffff'], vulture: ['#b6ff5a', '#6b7a2a'], bat: ['#b48cff', '#ffffff'] };
const FIN_FX = {
  spider(c, B) { const t = c.to, g = V(t.x, 0.2, t.z); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; c.at(i * 0.03, () => c.fx.beam(g.clone().add(V(Math.cos(a) * 3.6, 0.1, Math.sin(a) * 3.6)), t.clone(), '#ffffff', 0.04, 0.5)); } for (let k = 1; k <= 3; k++) c.at(0.3 + k * 0.1, () => c.fx.ring(g, '#ffffff', 3.4 - k * 0.8, 3.0 - k * 0.8, 0.4)); c.at(0.7, () => { c.fx.pillar(c.toBase, '#b48cff', 0.4, 4, 0.5); attackFx(c, 'bite', 0, t, 2); }); },
  frog(c, B) { rain(c, 9, 7, 3.5, i => rockM(0.3 + (i % 3) * 0.12, i % 2 ? '#8a7a68' : '#a89c86'), 0.05, (t, i) => { c.fx.ring(t, '#ffb347', 0.2, 1.2, 0.4); c.fx.burst(t.clone().add(V(0, 0.2, 0)), ['#c9bfa8', '#ffb347'], 10, 2.5, { g: 6 }); c.shake(0.12); }); for (let k = 0; k < 4; k++) c.at(0.45 + k * 0.1, () => c.fx.ring(V(c.toBase.x, 0.05, c.toBase.z), '#ffffff', 0.3, 3 + k * 1.3, 0.6)); },
  mammoth(c, B) { const a = c.base, b = c.toBase; for (let i = 0; i < 8; i++) c.at(i * 0.07, () => { const p = a.clone().lerp(b, (i + 1) / 8); p.y = 0.05; c.fx.ring(p, '#ffffff', 0.2, 1.8, 0.45); c.fx.burst(p.clone().add(V(0, 0.2, 0)), ['#c9bfa8', '#ffffff'], 8, 2.5, { g: 5 }); c.shake(0.1); }); c.fx.spikes(a, b, F('#c9ccd4', { r: 0.4, m: 0.7 }), 8, 1.3, 0.8, 0.06); c.at(0.6, () => { c.fx.ring(V(b.x, 0.05, b.z), '#ffffff', 0.4, 6, 0.8); attackFx(c, 'slam', 0, c.to, 2.2); }); },
  chameleon(c, B) { const cols = ['#ff4d4d', '#ffb347', '#ffe27a', '#6aff7a', '#4dd2ff', '#b48cff']; cols.forEach((k, i) => c.at(i * 0.06, () => { const o = V((i - 2.5) * 0.35, 0.3 * Math.sin(i), 0); c.fx.beam(c.from.clone().add(o), c.to.clone().add(o.multiplyScalar(2)), k, 0.09, 0.28); c.fx.slash(c.to.clone().add(V(0, (i - 2.5) * 0.18, 0)), k, 1.5, c.dir, 0.3, i * 0.5); })); c.at(0.45, () => { c.fx.ringFace(c.to, '#ffffff', 0.2, 3, 0.5); starBurst(c, c.to, cols, 12, 2.4, 0.25); }); },
  golem(c, B) { rain(c, 11, 10, 2.4, i => rockM(0.55 + (i % 4) * 0.12, i % 2 ? '#7a8a6a' : '#6a6a5e'), 0.07, (t, i) => { c.fx.ring(t, '#a6ff6a', 0.2, 1.6, 0.45); c.fx.burst(t.clone().add(V(0, 0.3, 0)), ['#c9bfa8', '#a6ff6a'], 10, 3, { g: 7 }); c.shake(0.18); }); c.at(1.0, () => { c.fx.ring(V(c.toBase.x, 0.05, c.toBase.z), '#ffffff', 0.5, 7, 0.9); c.fx.pillar(c.toBase, '#a6ff6a', 1.4, 8, 0.7); }); },
  dino(c, B) { for (let k = 0; k < 6; k++) c.at(k * 0.07, () => c.fx.ringFace(c.from, k % 2 ? '#ffe27a' : '#ff6a1f', 0.3, 5 + k * 1.2, 0.55)); c.shake(0.5); for (let k = 0; k < 4; k++) c.at(0.35 + k * 0.1, () => attackFx(c, 'claw', k, c.to, 2)); c.at(0.4, () => c.fx.pillar(c.toBase, '#ff6a1f', 0.9, 8, 0.6)); },
  scorpion(c, B) { for (let k = 0; k < 3; k++) c.at(k * 0.12, () => { const o = V((k - 1) * 1.2, 4 - k * 0.6, 0); c.fx.beam(c.from.clone().add(V(0, 2.4, 0)), c.to.clone().add(o.clone().setY(0)), '#b6ff5a', 0.22, 0.2); c.at(0.14, () => attackFx(c, 'sting', k, c.to.clone().add(V((k - 1) * 0.4, 0, 0)), 2)); }); c.at(0.5, () => { c.fx.ring(V(c.toBase.x, 0.04, c.toBase.z), '#b6ff5a', 0.3, 4.2, 1.1); c.fx.pillar(c.toBase, '#b6ff5a', 1.6, 2.2, 0.9); }); },
  tortoise(c, B) { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, p = c.toBase.clone().add(V(Math.cos(a) * 3, 0, Math.sin(a) * 3)); c.at(i * 0.05, () => { c.fx.spikes(p, p.clone().add(V(0.01, 0, 0)), F('#8a7a68', { r: 0.9 }), 1, 2.4, 0.9, 0); c.fx.ring(p, '#9fc4ff', 0.2, 1.2, 0.4); }); c.at(0.55 + i * 0.03, () => { const m = rockM(0.5, '#8a7a68'); c.fx.shoot(p.clone().add(V(0, 2, 0)), c.to.clone(), 0.28, m, { spin: 4 }); }); } c.at(0.95, () => { for (let k = 0; k < 3; k++) c.fx.ring(V(c.toBase.x, 0.05 + k * 0.05, c.toBase.z), k % 2 ? '#9fc4ff' : '#ffffff', 0.4, 7 + k * 2, 0.9); c.shake(0.5); }); },
  qilin(c, B) { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; c.at(i * 0.06, () => { const p = c.toBase.clone().add(V(Math.cos(a) * 2.6, 0, Math.sin(a) * 2.6)); c.fx.pillar(p, i % 2 ? '#ff5a1f' : '#ffd76a', 0.5, 6, 0.9); c.fx.ring(V(p.x, 0.05, p.z), '#ffd76a', 0.2, 1.4, 0.5); }); } for (let k = 0; k < 3; k++) c.at(0.1 + k * 0.12, () => c.fx.slash(c.to.clone().add(V(0, k * 0.2, 0)), k % 2 ? '#ff7a2a' : '#ffd76a', 2.6, c.dir, 0.4, (k - 1) * 0.6)); c.at(0.5, () => { c.fx.pillar(c.toBase, '#ffffff', 1, 10, 0.7); starBurst(c, c.to, ['#ffd76a', '#ff7a2a'], 10, 2.2, 0.22); }); },
  cobra(c, B) { for (let k = 0; k < 3; k++) { const o = V((k - 1) * 2.2, 3 + (k === 1 ? 1 : 0), -1); c.at(k * 0.1, () => { c.fx.glow(c.from.clone().add(o), '#7CFF4F', 0.3, 1.6, 0.3); c.fx.zap(c.from.clone().add(o), c.to.clone(), '#7CFF4F', 0.4); c.fx.beam(c.from.clone().add(o), c.to.clone(), '#7CFF4F', 0.16, 0.35); }); } c.at(0.5, () => { c.fx.ringFace(c.to, '#7CFF4F', 0.2, 4, 0.6); c.fx.ringFace(c.to, '#ffffff', 0.1, 2.5, 0.5); for (let k = 0; k < 3; k++) c.fx.ring(V(c.toBase.x, 0.05, c.toBase.z), '#7CFF4F', 0.3, 3 + k * 1.6, 0.8); c.shake(0.4); }); },
  eagle(c, B) { const sky = c.to.clone().add(V(0, 11, 0)); c.fx.beam(sky, c.to.clone(), '#ffffff', 0.26, 0.45); const cols = ['#ff4d4d', '#ffffff', '#4d7dff']; for (let i = 0; i < 16; i++) c.at(0.2 + i * 0.02, () => { const m = new THREE.Mesh(geo('featherE', () => new THREE.OctahedronGeometry(0.1).scale(0.6, 1.8, 0.3)), glowMat(cols[i % 3], 0.95)); const a = i / 16 * TAU; c.fx.shoot(sky.clone().add(V(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5)), c.to.clone().add(V(Math.cos(a) * 1.4, -0.4, Math.sin(a) * 1.4)), 0.35, m, { spin: 6 }); }); c.at(0.5, () => { for (let k = 0; k < 3; k++) c.fx.ring(V(c.toBase.x, 0.05, c.toBase.z), cols[k], 0.3, 3 + k * 1.5, 0.8); starBurst(c, c.to, cols, 12, 2.6, 0.26); c.shake(0.45); }); },
  rooster(c, B) { for (let i = 0; i < 12; i++) c.at(i * 0.05, () => { const m = tubeM(0.6, 0.11, '#d9a441'); const a = (i / 12 - 0.5) * 2.4; c.fx.shoot(c.from.clone().add(V(Math.sin(a) * 1.4, 2 + Math.cos(a), 0)), c.to.clone().add(V((Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 1.2, 0)), 0.34, m, { arc: 1.2, spin: 7 }); c.at(0.34, () => { c.fx.burst(c.to, ['#ffffff', '#4d7dff', '#ff4d4d'], 6, 2.4); }); }); c.at(0.7, () => { c.fx.ring(V(c.toBase.x, 0.05, c.toBase.z), '#4d7dff', 0.3, 4, 0.7); c.fx.ring(V(c.toBase.x, 0.06, c.toBase.z), '#ffffff', 0.3, 3, 0.7); c.fx.ring(V(c.toBase.x, 0.07, c.toBase.z), '#ff4d4d', 0.3, 2, 0.7); starBurst(c, c.to, ['#4d7dff', '#ffffff', '#ff4d4d'], 12, 2.4, 0.24); }); },
  seaborg(c, B) { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, p = c.toBase.clone().add(V(Math.cos(a) * 2.2, 0, Math.sin(a) * 2.2)); c.at(0.04 * i, () => { c.fx.pillar(p, '#59d7d0', 0.3, 3.2 + (i % 2) * 1.2, 0.9); c.fx.ring(V(p.x, 0.05, p.z), '#ffffff', 0.1, 1, 0.5); }); } for (let k = 0; k < 5; k++) c.at(0.1 + k * 0.1, () => c.fx.ring(V(c.toBase.x, 0.05, c.toBase.z), k % 2 ? '#59d7d0' : '#ffffff', 0.3, 3 + k * 1.2, 0.8)); c.at(0.6, () => { c.fx.pillar(c.toBase, '#ffffff', 1.3, 9, 0.7); c.fx.burst(c.to, ['#59d7d0', '#ffffff'], 40, 4, { g: 3 }); c.shake(0.45); }); },
  vulture(c, B) { c.fx.pillar(c.toBase, '#b6ff5a', 0.9, 12, 1.2); c.fx.glow(c.to.clone().add(V(0, 5, 0)), '#b6ff5a', 1, 3.5, 1.1); for (let i = 0; i < 40; i++) c.at(i * 0.02, () => { const a = Math.random() * TAU, r = 3.5 + Math.random() * 2; c.fx.p({ pos: c.to.clone().add(V(Math.cos(a) * r, Math.random() * 3, Math.sin(a) * r)), pull: c.to.clone(), c: i % 3 ? '#4a5a1a' : '#b6ff5a', life: 0.7, s0: 0.2, s1: 0.04 }); }); c.at(0.7, () => { c.fx.ring(V(c.toBase.x, 0.05, c.toBase.z), '#b6ff5a', 0.3, 5, 0.9); attackFx(c, 'claw', 0, c.to, 2); attackFx(c, 'claw', 1, c.to, 2); c.shake(0.35); }); },
  bat(c, B) { for (let i = 0; i < 24; i++) c.at(i * 0.025, () => { const m = new THREE.Mesh(geo('batW', () => new THREE.ConeGeometry(0.16, 0.5, 3).rotateZ(Math.PI / 2)), glowMat('#b48cff', 0.9)); const a = Math.random() * TAU; c.fx.shoot(c.from.clone().add(V(Math.cos(a) * 1.8, 1 + Math.random() * 2, Math.sin(a) * 1.8)), c.to.clone().add(V((Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5))), 0.4, m, { arc: 1, spin: 5 }); }); for (let k = 0; k < 8; k++) c.at(0.3 + k * 0.05, () => c.fx.slash(c.to.clone().add(V((Math.random() - .5) * 1.2, (Math.random() - .5) * 1.2, 0)), k % 2 ? '#b48cff' : '#ffffff', 1.4, c.dir, 0.25, k * 0.8)); c.at(0.7, () => { c.fx.ringFace(c.to, '#b48cff', 0.4, 5, 0.8); c.fx.glow(c.to.clone().add(V(0, 3, 0)), '#ffffff', 2, 6, 0.8, 0.4); }); }
};

/* The element Atomix build their Finisher from their own fighting style, in their own colour, so no two look alike. */
const EL_ATK = { cast: ['bite', 'orbit', 'Nova'], charge: ['horn', 'whip', 'Stampede'], smash: ['slam', 'dive', 'Cataclysm'], punch: ['slam', 'whip', 'Barrage'], slash: ['claw', 'orbit', 'Severance'], claw: ['claw', 'rise', 'Rampage'], bite: ['bite', 'rise', 'Devour'], breath: ['horn', 'orbit', 'Tempest'], stab: ['sting', 'whip', 'Venom Spike'], pincer: ['claw', 'dive', 'Vice'], slam: ['slam', 'dive', 'Tidal Crush'], dive: ['peck', 'dive', 'Skyfall'], whip: ['tongue', 'rise', 'Lashing Storm'] };
function elementFinisher(c, atk, z, glow) {
  const n = 5 + z % 4, spin = z * 0.7, R = 2 + (z % 3) * 0.5, ring = (i, m, y = 0) => { const a = spin + i / m * TAU; return c.toBase.clone().add(V(Math.cos(a) * R, y, Math.sin(a) * R)); };
  const hit = (kind, m, step, K) => { for (let k = 0; k < m; k++) c.at(k * step, () => { attackFx(c, kind, k, c.to.clone().add(V((Math.random() - .5) * 0.8, (Math.random() - .5) * 0.6, 0)), K); c.shake(0.12); }); };
  const orbs = (m, from) => { for (let i = 0; i < m; i++) { const o = from(i, m); c.at(i * 0.05, () => { c.fx.glow(o, glow, 0.3, 1.1, 0.4); c.fx.beam(o, c.to.clone(), glow, 0.06 + (i % 2) * 0.05, 0.4); c.fx.burst(c.to, [glow, '#ffffff'], 8, 3); }); } };
  if (atk === 'cast') orbs(n + 4, (i, m) => ring(i, m, 2.5 + Math.sin(i * 2) * 1.2));
  else if (atk === 'charge') { for (let i = 0; i < 8; i++) c.at(i * 0.06, () => { const p = c.base.clone().lerp(c.toBase, (i + 1) / 8); p.y = 0.05; c.fx.ring(p, glow, 0.2, 2, 0.45); c.fx.burst(p.clone().add(V(0, 0.3, 0)), [glow, '#ffffff'], 10, 3, { g: 5 }); c.shake(0.1); }); c.at(0.5, () => hit('horn', 3, 0.1, 2)); }
  else if (atk === 'smash' || atk === 'slam') { rain(c, n + 3, 9, R * 1.4, i => rockM(0.3 + (i % 4) * 0.13, glow), 0.06, t => { c.fx.ring(t, glow, 0.2, 1.5, 0.4); c.fx.burst(t.clone().add(V(0, 0.3, 0)), [glow, '#ffffff'], 9, 3, { g: 7 }); c.shake(0.15); }); c.at(0.55, () => { for (let k = 0; k < 4; k++) c.fx.ring(V(c.toBase.x, 0.06, c.toBase.z), k % 2 ? '#ffffff' : glow, 0.3, 2 + k * 1.4, 0.7 + k * 0.1); }); }
  else if (atk === 'punch') { hit('slam', 3, 0.22, 1.6); for (let i = 0; i < 12; i++) c.at(i * 0.06, () => { const o = c.to.clone().add(V((Math.random() - .5) * 1.4, (Math.random() - .5) * 1.4, 0)); c.fx.glow(o, glow, 0.2, 1.2, 0.2); c.fx.ringFace(o, '#ffffff', 0.1, 1, 0.2); }); }
  else if (atk === 'slash' || atk === 'claw' || atk === 'pincer') { for (let i = 0; i < n + 6; i++) c.at(i * 0.055, () => { c.fx.slash(c.to.clone().add(V((Math.random() - .5) * 0.9, (Math.random() - .5) * 0.9, 0)), i % 3 ? glow : '#ffffff', 1.6 + Math.random(), c.dir, 0.3, spin + i * 1.9); c.shake(0.07); }); c.at(0.75, () => c.fx.pillar(c.toBase, glow, 0.6, 9, 0.8)); }
  else if (atk === 'bite') { hit('bite', 3, 0.16, 2.2); c.at(0.55, () => orbs(5, (i, m) => ring(i, m, 1.5))); }
  else if (atk === 'breath') { for (let i = 0; i < n + 3; i++) c.at(i * 0.05, () => { const p = ring(i, n + 3); c.fx.pillar(p, glow, 0.35, 4 + (i % 2) * 2, 0.9); c.fx.ring(V(p.x, 0.05, p.z), '#ffffff', 0.1, 1.1, 0.5); }); for (let k = 0; k < 6; k++) c.at(0.3 + k * 0.08, () => c.fx.beam(c.from.clone(), c.to.clone().add(V((Math.random() - .5), (Math.random() - .5), 0)), k % 2 ? '#ffffff' : glow, 0.28, 0.25)); }
  else if (atk === 'stab') { for (let k = 0; k < 6; k++) c.at(k * 0.09, () => { c.fx.beam(ring(k, 6, 3.5), c.to.clone(), glow, 0.14, 0.22); attackFx(c, 'sting', k, c.to.clone(), 1.6); }); }
  else if (atk === 'dive') { const sky = c.to.clone().add(V(0, 11, 0)); c.fx.beam(sky, c.to.clone(), '#ffffff', 0.26, 0.45); hit('peck', 4, 0.14, 1.8); c.at(0.2, () => orbs(n, (i, m) => ring(i, m, 7))); }
  else { for (let i = 0; i < 8; i++) c.at(i * 0.07, () => { const o = ring(i, 8, 0.2); c.fx.beam(o, c.to.clone(), glow, 0.12, 0.22); c.at(0.1, () => c.fx.slash(c.to.clone(), '#ffffff', 1.1, c.dir, 0.18, i)); }); }
  c.at(0.3, () => c.fx.burst(c.to, [glow, '#ffffff', c.B.fc], 40, 5));
}
const FIN_NOUN = {};
for (const zs in globalThis.PRRoster || {}) {
  const [nm, , atk] = PRRoster[zs]; if (!atk || !EL_ATK[atk]) continue;
  const k = 'z' + zs, [kind, cam, noun] = EL_ATK[atk];
  ATK_KIND[k] = kind; FIN_RIG[k] = cam; FIN_NOUN[k] = noun; FIN_TAG[k] = 'The ' + nm.toLowerCase() + ' strikes';
  FIN_FX[k] = (c, B) => elementFinisher(c, atk, +zs, B.model && B.model.data.fx && B.model.data.fx[0] ? B.model.data.fx[0].c : B.fc);
}

/* ---------- sound effects: tiny synth, no audio files ---------- */
const SFX = (() => {
  /* Sound is built from filtered noise, short body thumps and inharmonic metal partials with a little room reverb.
     No saw sweeps or rising beeps, so it sounds like things hitting things instead of a synth. */
  let ac = null, master = null, rev = null; const PS = () => window.PRSettings, isOn = () => !PS() || !!PS().get('sfx'), vol = () => (PS() ? PS().get('vol') : 70) / 100;
  const ctx = () => {
    if (!isOn()) return null;
    if (!ac) {
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.7;
        const cp = ac.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; master.connect(cp); cp.connect(ac.destination);
        const n = Math.floor(ac.sampleRate * 1.3), b = ac.createBuffer(2, n, ac.sampleRate);
        for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
        rev = ac.createConvolver(); rev.buffer = b; const rg = ac.createGain(); rg.gain.value = 0.5; rev.connect(rg); rg.connect(master);
      } catch (e) { return null; }
    }
    if (master) master.gain.value = 0.9 * vol(); if (ac.state === 'suspended') ac.resume(); return ac;
  };
  const out = (node, wet = 0.2) => { node.connect(master); if (rev && wet > 0) { const s = ac.createGain(); s.gain.value = wet; node.connect(s); s.connect(rev); } };
  const env = (g, t, att, dur, vol) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + Math.max(0.002, att)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); };
  let nbuf = null;
  const noiseBuf = a => { if (!nbuf) { nbuf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return nbuf; };
  /* filtered noise: sweeps f0 to f1, rises over att seconds, dies at dur */
  const nz = (dur, vol, f0, f1, o = {}) => {
    const a = ctx(); if (!a) return; const t = a.currentTime + (o.d || 0), s = a.createBufferSource(); s.buffer = noiseBuf(a); s.loop = true; s.playbackRate.value = 0.85 + Math.random() * 0.3;
    const f = a.createBiquadFilter(); f.type = o.type || 'bandpass'; f.Q.value = o.q == null ? 0.9 : o.q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    const g = a.createGain(); env(g, t, o.att == null ? 0.004 : o.att, dur, vol); s.connect(f); f.connect(g); out(g, o.wet == null ? 0.2 : o.wet); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  };
  /* body thump: a sine that drops fast, like a drum skin or a punch to the chest */
  const th = (f0, f1, dur, vol, d = 0, wet = 0.15) => {
    const a = ctx(); if (!a) return; const t = a.currentTime + d, o = a.createOscillator(), g = a.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur * 0.7); env(g, t, 0.003, dur, vol); o.connect(g); out(g, wet); o.start(t); o.stop(t + dur + 0.05);
  };
  /* metal: a few inharmonic partials that ring and fade, like a struck blade or shield */
  const metal = (f, dur, vol, d = 0, wet = 0.3) => {
    const a = ctx(); if (!a) return; const t = a.currentTime + d;
    [1, 2.76, 5.4, 8.93].forEach((r, i) => { const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = f * r * (1 + (Math.random() - 0.5) * 0.01); env(g, t, 0.002, dur / (1 + i * 0.7), vol / (1 + i * 0.9)); o.connect(g); out(g, wet); o.start(t); o.stop(t + dur + 0.05); });
    nz(0.03, vol * 0.8, 6000, 3000, { d, type: 'highpass', q: 0.5, wet: 0.05 });
  };
  const wood = (f, vol, d = 0) => { th(f, f * 0.6, 0.07, vol, d, 0.25); nz(0.035, vol * 0.7, 1800, 900, { d, q: 2, wet: 0.2 }); };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const GROWL = { spider: [900, 2400, 0.5], frog: [260, 700, 0.9], mammoth: [180, 520, 1.2], chameleon: [1400, 3000, 0.4], golem: [150, 420, 1.3], dino: [320, 1100, 1.0], scorpion: [1800, 3600, 0.5], tortoise: [140, 360, 1.4], qilin: [500, 1500, 0.9], cobra: [2000, 4200, 0.8], eagle: [1300, 3200, 0.8], rooster: [900, 2800, 0.7], seaborg: [220, 800, 1.2], vulture: [700, 1900, 0.8], bat: [2500, 5000, 0.5] };
  return {
    get on() { return isOn(); }, set(v) { if (PS()) PS().set('sfx', !!v); },
    unlock() { ctx(); },
    hit(k = 0.6) { const s = 0.6 + k * 0.6; th(rnd(120, 150) * (1.3 - k * 0.3), 42, 0.16 + k * 0.1, 0.55 * s); nz(0.07, 0.4 * s, 2600, 500, { type: 'lowpass', q: 0.4 }); nz(0.16, 0.25 * s, 320, 140, { q: 1.2 }); },
    slash() { nz(0.16, 0.3, 2600, 7200, { type: 'highpass', q: 0.6, att: 0.05, wet: 0.1 }); nz(0.2, 0.2, 900, 2600, { att: 0.07, q: 1.2 }); },
    whoosh() { nz(0.5, 0.32, 260, 1900, { att: 0.2, q: 0.9 }); nz(0.4, 0.14, 2400, 600, { att: 0.15, d: 0.1, q: 1.2 }); },
    clang() { metal(rnd(520, 600), 0.7, 0.2); th(150, 70, 0.1, 0.35); },
    special() { nz(0.6, 0.32, 200, 2600, { att: 0.25, q: 1 }); th(70, 38, 0.5, 0.5, 0.28); nz(0.5, 0.2, 700, 200, { d: 0.28, type: 'lowpass', q: 0.5 }); },
    zap() { for (let i = 0; i < 9; i++) nz(0.03 + Math.random() * 0.04, 0.22, rnd(2500, 7000), 1500, { d: i * 0.025 + Math.random() * 0.02, type: 'highpass', q: 3, wet: 0.1 }); nz(0.3, 0.1, 3000, 400, { q: 1.5 }); },
    boom() { th(80, 28, 1.1, 0.85, 0, 0.3); nz(0.9, 0.5, 1200, 60, { type: 'lowpass', q: 0.4, wet: 0.35 }); nz(1.6, 0.25, 300, 50, { d: 0.12, type: 'lowpass', q: 0.5, wet: 0.5 }); },
    /* charge: a pulse that speeds up like a heartbeat, under a swell of air */
    charge(d = 2.2) { nz(d, 0.34, 120, 3200, { att: d * 0.85, q: 1.4, wet: 0.3 }); nz(d, 0.22, 90, 400, { att: d * 0.8, type: 'lowpass', q: 0.5 }); let t = 0, gap = 0.5; while (t < d - 0.1) { th(70, 40, 0.18, 0.2 + 0.4 * (t / d), t, 0.2); t += gap; gap = Math.max(0.13, gap * 0.86); } },
    ult() { nz(0.8, 0.4, 150, 3500, { att: 0.45, q: 1.1, wet: 0.35 }); th(60, 30, 1.1, 0.8, 0.4, 0.4); nz(1.0, 0.35, 900, 90, { d: 0.4, type: 'lowpass', q: 0.4, wet: 0.4 }); metal(330, 1.4, 0.1, 0.42, 0.5); },
    fade() { nz(0.9, 0.22, 1800, 220, { att: 0.05, q: 0.8, wet: 0.4 }); th(90, 45, 0.5, 0.25, 0.05); },
    step(snake) { if (snake) { nz(0.28, 0.12, 3200, 1500, { att: 0.09, q: 1.6, wet: 0.05 }); return; } th(rnd(80, 110), 45, 0.1, 0.3); nz(0.05, 0.12, 700, 250, { type: 'lowpass', q: 0.5, wet: 0.05 }); },
    chime() { [1, 1.5, 2].forEach((r, i) => metal(660 * r, 1.3, 0.09, i * 0.11, 0.5)); },
    title() { th(55, 34, 1.8, 0.7, 0, 0.5); nz(1.5, 0.25, 500, 90, { type: 'lowpass', q: 0.5, wet: 0.5 }); metal(220, 2.2, 0.08, 0.05, 0.6); },
    tick() { wood(1400, 0.1); },
    mut(m) { /* each mutation has its own voice */
      const low = { 1: 260, 2: 1400, 3: 200, 4: 420, 6: 600, 7: 500, 8: 1100, 9: 2000, 10: 150, 11: 380, 12: 240, 13: 800 }[m] || 500;
      if (m === 5) { nz(1.6, 0.4, 3000, 60, { att: 0.2, q: 1.4, wet: 0.5 }); th(48, 24, 2.0, 0.9, 0.3, 0.5); nz(1.8, 0.3, 200, 40, { type: 'lowpass', q: 0.4, d: 0.3, wet: 0.5 }); }
      else if (m === 14) { [440, 520, 600, 700, 800, 940].forEach((f, i) => wood(f, 0.32, i * 0.22)); metal(1046, 1.6, 0.14, 1.4, 0.5); th(60, 30, 0.7, 0.5, 1.4); }
      else if (m === 13) { for (let i = 0; i < 7; i++) nz(0.05, 0.3, rnd(300, 6000), rnd(300, 6000), { d: i * 0.07 + Math.random() * 0.05, q: 4, wet: 0.1 }); th(55, 30, 0.9, 0.6, 0.4, 0.4); }
      else { nz(0.8, 0.34, low * 1.4, low * 0.25, { att: 0.12, q: 1.1, wet: 0.35 }); th(low * 0.2, 35, 0.9, 0.7, 0.12, 0.35); nz(0.9, 0.22, low * 0.6, 80, { d: 0.1, type: 'lowpass', q: 0.5, wet: 0.4 }); }
    },
    fin(key) { const g = GROWL[key] || [400, 1200, 0.9]; nz(g[2], 0.38, g[0], g[1], { att: g[2] * 0.3, q: 4, wet: 0.35 }); nz(g[2], 0.28, g[0] * 2.3, g[1] * 1.6, { att: g[2] * 0.3, q: 5, wet: 0.35 }); nz(0.5, 0.3, 200, 2200, { d: g[2] * 0.7, att: 0.2, q: 0.9 }); }
  };
})();

const SNAKE = { cobra: 1, seaborg: 1 };
for (const z in globalThis.PRRoster || {}) { if (PRRoster[z][1] === 'serpent' && PRRoster[z][2]) SNAKE['z' + z] = 1; }
/* element crystals attuned to an Atomix: more damage, a glow, and a small perk of their own */
export const CRYSTAL = { earth: { c: '#9a7a4a', n: 'Earth' }, water: { c: '#3aa0ff', n: 'Water' }, fire: { c: '#ff6a2a', n: 'Fire' }, ice: { c: '#9fe8ff', n: 'Ice' }, thunder: { c: '#ffe14a', n: 'Thunder' }, light: { c: '#fff3b0', n: 'Light' }, dark: { c: '#6b3aa8', n: 'Dark' }, void: { c: '#b44aff', n: 'Void' } };

/* ---------- viewer + battle ---------- */
export function createViewer(host, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);
  const bloom = createBloom(renderer, { strength: 0.62, cut: 1.05 });
  const scene = new THREE.Scene(); scene.environment = envMap(renderer);
  scene.add(new THREE.HemisphereLight('#e6efff', '#30283a', 1.0));
  const key = new THREE.DirectionalLight('#fff6e8', 2.6); key.position.set(3, 7, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -3 }); key.shadow.bias = -0.0006; scene.add(key);
  const rimL = new THREE.DirectionalLight('#9fc4ff', 1.5); rimL.position.set(-4, 3, -5); scene.add(rimL);
  const BASEFOV = () => (window.PRSettings ? PRSettings.get('fov') : 40);
  const cam = new THREE.PerspectiveCamera(BASEFOV(), 1, 0.1, 80);
  const ctl = new OrbitControls(cam, renderer.domElement); ctl.enableDamping = true; ctl.enablePan = false; ctl.minDistance = 3; ctl.maxDistance = 16; ctl.maxPolarAngle = Math.PI * 0.52;
  const applySens = () => { const v = window.PRSettings ? PRSettings.get('sens') : 1; ctl.rotateSpeed = v; ctl.zoomSpeed = v; }; applySens();
  if (window.PRSettings) PRSettings.on(k => { if (k === 'sens') applySens(); if (k === 'fov' && !cine) { cam.fov = BASEFOV(); cam.updateProjectionMatrix(); } });
  let userMoved = 0; ctl.addEventListener('start', () => { userMoved = performance.now(); ctl.autoRotate = false; });
  const fx = new FX(scene);
  /* HUD */
  const hud = document.createElement('div'); hud.className = 'ab-hud';
  hud.innerHTML = '<div class="ab-side me"><b class="ab-nm"></b><div class="ab-bar hp"><i></i><span></span></div><div class="ab-bar en"><i></i></div></div><div class="ab-mid"><span class="ab-rd"></span></div><div class="ab-side foe"><b class="ab-nm"></b><div class="ab-bar hp"><i></i><span></span></div><div class="ab-bar en"><i></i></div></div>';
  const modeBar = document.createElement('div'); modeBar.className = 'ab-mode'; modeBar.innerHTML = '<button type="button" data-mode="inspect">Inspect</button><button type="button" data-mode="battle">Battle</button>';
  const over = document.createElement('div'); over.className = 'ab-over'; over.hidden = true; over.innerHTML = '<div><h4></h4><p></p><button type="button" class="gbtn ab-next"></button></div>';
  const dmgL = document.createElement('div'); dmgL.className = 'ab-dmg';
  const flashEl = document.createElement('div'); flashEl.className = 'ab-flash';
  const fsBtn = document.createElement('button'); fsBtn.type = 'button'; fsBtn.className = 'ab-fs'; fsBtn.setAttribute('aria-label', 'Full screen'); fsBtn.title = 'Full screen (G)';
  fsBtn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path class="e" d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><path class="x" d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg><span class="fl">Full screen</span>';
  const fsTarget = () => host.closest('.atx-stage') || host;
  const isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement) && fsTarget() === (document.fullscreenElement || document.webkitFullscreenElement) || fsTarget().classList.contains('fs-fake');
  function toggleFs() {
    const el = fsTarget();
    if (isFs()) { if (el.classList.contains('fs-fake')) { el.classList.remove('fs-fake'); document.documentElement.classList.remove('atx-fs'); syncFs(); } else (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
    const rq = el.requestFullscreen || el.webkitRequestFullscreen;
    if (rq) { try { const r = rq.call(el); if (r && r.catch) r.catch(() => { el.classList.add('fs-fake'); document.documentElement.classList.add('atx-fs'); syncFs(); }); } catch (e) { el.classList.add('fs-fake'); document.documentElement.classList.add('atx-fs'); syncFs(); } }
    else { el.classList.add('fs-fake'); document.documentElement.classList.add('atx-fs'); syncFs(); }
  }
  function syncFs() { fsBtn.classList.toggle('on', isFs()); fsBtn.setAttribute('aria-label', isFs() ? 'Exit full screen' : 'Full screen'); const fl = fsBtn.querySelector('.fl'); if (fl) fl.textContent = isFs() ? 'Exit' : 'Full screen'; setTimeout(resize, 60); setTimeout(resize, 300); }
  fsBtn.addEventListener('click', toggleFs);
  const onFsChange = () => { syncFs(); if (!isFs()) fsTarget().classList.remove('fs-fake'); };
  document.addEventListener('fullscreenchange', onFsChange); document.addEventListener('webkitfullscreenchange', onFsChange);
  const onKey = e => { if (e.key && e.key.toLowerCase() === 'g' && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) { toggleFs(); } else if (e.key === 'Escape' && fsTarget().classList.contains('fs-fake')) { toggleFs(); e.stopPropagation(); } };
  document.addEventListener('keydown', onKey, true);
  const wkeys = new Set(), WK = { w: 'w', a: 'a', s: 's', d: 'd', arrowup: 'w', arrowleft: 'a', arrowdown: 's', arrowright: 'd' };
  const inField = () => /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '');
  const onWDown = e => { const k = WK[(e.key || '').toLowerCase()]; if (!k || e.ctrlKey || e.metaKey || e.altKey || inField() || mode !== 'inspect' || !host.isConnected || !host.offsetParent) return; if (/^arrow/i.test(e.key)) return; wkeys.add(k); SFX.unlock(); e.preventDefault(); };
  const onWUp = e => { const k = WK[(e.key || '').toLowerCase()]; if (k) wkeys.delete(k); };
  const onWBlur = () => wkeys.clear();
  document.addEventListener('keydown', onWDown, true); document.addEventListener('keyup', onWUp, true); window.addEventListener('blur', onWBlur);
  const walkHint = document.createElement('div'); walkHint.className = 'ab-walk'; walkHint.innerHTML = '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> walk';
  const joy = window.PRTouch && PRTouch.is && !opts.boss ? PRTouch.stick(host, 'ab-stick') : null;
  const cineEl = document.createElement('div'); cineEl.className = 'ab-cine'; cineEl.innerHTML = '<i class="b1"></i><i class="b2"></i><div class="ct"><small></small><b></b><em></em></div><div class="gr"></div>';
  if (opts.inspectOnly || opts.boss) modeBar.hidden = true;
  host.append(hud, modeBar, over, dmgL, flashEl, cineEl, fsBtn, walkHint);
  let cine = null, ts = 1, disposed = false, foeTok = 0, showTok = 0;
  let mode = opts.mode || 'inspect', me = null, foe = null, arena = null, info = null, running = false, raf = 0, last = 0, T = 0, shakeA = 0, timers = [], wins = 0, round = 1, over_ = false, hudT = 0;
  const statsFrom = (st, lvl = 0) => ({ max: Math.round((260 + st[0] * 3.2) * (1 + lvl * 0.12)), atk: (14 + st[1] * 0.32) * (1 + lvl * 0.1), def: st[2], spd: st[3] });
  function mkFighter(z, inf, form, ult, side) {
    const B = buildBeast(z, inf); applyForm(B, form, ult); scene.add(B.root);
    const st = statsFrom(inf.st || [60, 60, 60, 60], side > 0 ? wins : 0);
    /* shard upgrades: every level adds damage, health and defence; AWAKENING (level 11) evolves the Atomix */
    const up = side < 0 ? Math.min(10, lvl) : 0, aw = side < 0 && lvl >= 11;
    if (up || aw) { st.atk *= 1 + 0.1 * up + (aw ? 0.5 : 0); st.max = Math.round(st.max * (1 + 0.12 * up + (aw ? 0.6 : 0))); st.def *= 1 + 0.05 * up + (aw ? 0.25 : 0); }
    if (aw) { B.awakeOn = true; awaken(B); }
    const cr = side < 0 && opts.crystal && CRYSTAL[opts.crystal];
    if (cr) { st.atk *= 1.25; if (opts.crystal === 'earth') st.def *= 1.15; orbiters(B, 3, 1.5, i => new THREE.Mesh(new THREE.OctahedronGeometry(0.13), new THREE.MeshBasicMaterial({ color: cr.c })), 0.9, 0.3, 1.1); }
    return { B, z, info: inf, side, form, aw, st, hp: st.max, en: 0, ultT: 0, cd: { attack: 0, block: 0, special: 0, mut: 0 }, busy: 0, block: 0, move: null, off: 0, dead: 0, hit: 0, home: V(), rotY: 0, think: 1.5 };
  }
  function dropFighter(f) { if (!f) return; scene.remove(f.B.root); disposeObj(f.B.root); }
  function place() {
    if (mode === 'battle' && foe) { me.home.set(-2.15, 0, 0.25); me.rotY = Math.PI / 2; foe.home.set(2.15, 0, 0.25); foe.rotY = -Math.PI / 2; foe.B.root.visible = true; }
    else { me.home.set(0, 0, 0); me.rotY = 0.45; if (foe) foe.B.root.visible = false; }
    for (const f of [me, foe]) if (f) { f.B.root.position.copy(f.home); f.B.root.rotation.set(0, f.rotY, 0); }
    syncArena(); frame(true);
  }
  function frame(reset) {
    const w = host.clientWidth || 300, h = host.clientHeight || 300, asp = w / h;
    if (mode === 'battle') { const d = Math.max(6.6, 4.1 / (Math.tan(THREE.MathUtils.degToRad(20)) * asp)); if (reset) { cam.position.set(0, 2.5 + d * 0.12, d); ctl.target.set(0, 1.0, 0); } ctl.autoRotate = false; }
    else { if (reset) { const k = me && me.aw ? 1.24 : 1; cam.position.set(2.3 * k, 1.95 * k, 4.3 * k); ctl.target.set(0, 1.05 * k, 0); } ctl.autoRotate = !(me && isSea(me)); ctl.autoRotateSpeed = 0.9; }
    ctl.update();
  }
  function resize() { const w = host.clientWidth || 300, h = host.clientHeight || 300; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); frame(false); }
  const ro = new ResizeObserver(resize); ro.observe(host);
  let arenaKey = '';
  const MR = { 0: 0, 1: 1, 2: 2, 3: 3, 5: 4, 4: 5, 6: 6, 11: 7, 7: 8, 8: 9, 12: 10, 14: 11, 9: 11.5, 10: 12, 13: 13 };
  /* in battle the stronger mutation takes the arena; equal strength (a draw) splits it in half, one half for each fighter */
  function syncArena() {
    if (!me) return; let key;
    if (mode === 'battle' && foe) {
      const ra = MR[me.form] || 0, rb = MR[foe.form] || 0;
      if (ra > rb) key = 'm' + me.form + (me.aw ? 'a' : ''); else if (rb > ra) key = 'f' + foe.form + foe.z; else key = (me.form || foe.form) ? 'm' + me.form + (me.aw ? 'a' : '') : 'h' + me.z + '_' + foe.z;
    } else key = 'm' + me.form + (me.aw ? 'a' : '') + me.z;
    if (key === arenaKey) return;
    if (key[0] === 'h') {
      const A = buildArena(me.B, 0, me.aw), Bf = buildArena(foe.B, 0, false);
      if (A.T.a === Bf.T.a && A.T.b === Bf.T.b) { applyArena(A, '#9fc4ff', key); return; }
      renderer.localClippingEnabled = true;
      const clip = (ar, nx) => { const pl = new THREE.Plane(V(nx, 0, 0), 0); ar.g.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.clippingPlanes = [pl]; m.needsUpdate = true; }); }); };
      clip(A, -1); clip(Bf, 1);
      const g = new THREE.Group(); g.add(A.g); g.add(Bf.g);
      applyArena({ g, anims: A.anims.concat(Bf.anims), fog: '#' + col(A.fog).lerp(col(Bf.fog), 0.5).getHexString() }, '#9fc4ff', key);
    } else if (key[0] === 'f') applyArena(buildArena(foe.B, foe.form, false), FORM_ARENA[foe.form] ? FORM_ARENA[foe.form].b : '#9fc4ff', key);
    else applyArena(buildArena(me.B, me.form, me.aw), me.aw && !(me.form && FORM_ARENA[me.form]) ? '#ffe3a0' : me.form && FORM_ARENA[me.form] ? FORM_ARENA[me.form].b : '#9fc4ff', key);
  }
  function applyArena(ar, rim, key) { if (arena) { scene.remove(arena.g); disposeObj(arena.g); } arena = ar; arenaKey = key; scene.add(arena.g); scene.fog = new THREE.Fog(arena.fog, 14, 34); rimL.color.set(rim); scene.background = null; }
  function setArena(B, form = 0, aw = false) { arenaKey = 'm' + form + (aw ? 'a' : '') + (me ? me.z : ''); if (arena) { scene.remove(arena.g); disposeObj(arena.g); } arena = buildArena(B, form, aw); scene.add(arena.g); scene.fog = new THREE.Fog(arena.fog, 14, 34); rimL.color.set(aw ? '#ffe3a0' : form && FORM_ARENA[form] ? FORM_ARENA[form].b : '#9fc4ff'); scene.background = null; }
  function pickFoe() { const pool = []; for (let z = 1; z <= 118; z++) if (z !== me.z) pool.push(z); return pool[Math.floor(Math.random() * pool.length)]; }
  function newFoe() {
    dropFighter(foe); foe = null; if (!opts.infoOf) return;
    const bs = opts.boss, z = bs ? bs.z : pickFoe(), inf = opts.infoOf(z); const forms = [0, 0, 0, 1, 2, 3, 5, 6, 11, 7, 8, 12, 4, 9, 10, 13]; const fm = bs ? bs.form : wins < 2 ? 0 : forms[Math.min(forms.length - 1, Math.floor(Math.random() * Math.min(forms.length, 3 + wins * 2)))];
    const tok = ++foeTok;
    preloadModel(modelKeyFor(z, inf.fam)).then(() => { if (tok !== foeTok || disposed || !me) return; foe = mkFighter(z, inf, fm, false, 1); foe.think = bs ? 1.6 : 2.2; if (bs) { foe.st.max = Math.round(foe.st.max * bs.hpMul); foe.hp = foe.st.max; foe.st.atk *= bs.atkMul; foe.boss = 1; } if (mode === 'battle') { place(); updHud(true); } else foe.B.root.visible = false; });
  }
  let lvl = 0;
  function show(z, inf, form, ult, lv, evo) { lvl = lv | 0; const tok = ++showTok; clearTimers(); preloadModel(modelKeyFor(z, inf.fam)).then(() => { if (tok === showTok && !disposed) _show(z, inf, form, ult, evo); }); }
  function _show(z, inf, form, ult, evo) {
    cine = null; ts = 1; cam.fov = BASEFOV(); cam.updateProjectionMatrix(); const lvKeep = lvl; if (evo) lvl = Math.min(10, lvl); cineEl.classList.remove('on'); ctl.enabled = true; clearTimers(); fx.clear(); over.hidden = true; over_ = false;
    dropFighter(me); info = inf; me = mkFighter(z, inf, form || 0, false, -1);
    if (ult && mode === 'inspect') { me.ultT = 16; me.flawless = true; me.finUsed = false; applyForm(me.B, me.form, true); }
    setArena(me.B, me.form, me.aw); lvl = lvKeep;
    if (evo) { me.B.root.userData.aws = 0; later(0.5, () => startEvolve(me)); }
    if (mode === 'battle' && (!foe || foe.dead)) newFoe(); else if (foe) { foe.hp = foe.st.max; foe.en = 0; }
    me.hp = me.st.max;
    place(); updHud(true); start();
  }
  /* ---- moves ---- */
  const wPos = (o, out = V()) => o.getWorldPosition(out);
  function ctxFor(att, def, K) {
    const B = att.B; const from = wPos(B.anchors.mouth); const dir = V(Math.sin(att.rotY), 0, Math.cos(att.rotY));
    let to, toBase;
    if (def && mode === 'battle') { to = wPos(def.B.anchors.center); toBase = V(def.B.root.position.x, 0, def.B.root.position.z); }
    else { toBase = att.B.root.position.clone().addScaledVector(dir, 3.2); to = toBase.clone().add(V(0, 1, 0)); }
    return { B, fx, from, to, toBase, base: V(att.B.root.position.x, 0, att.B.root.position.z), center: wPos(B.anchors.center), dir, K, cam, at: (t, fn) => later(t, fn), shake: a => { shakeA = Math.max(shakeA, a); }, glitchScreen };
  }
  function later(t, fn) { timers.push({ t: T + t, fn }); }
  function clearTimers() { timers = []; }
  function glitchScreen() { host.classList.remove('ab-glitch'); void host.offsetWidth; host.classList.add('ab-glitch'); }
  function flash(c) { if (window.PRSettings && !PRSettings.get('flash')) return; flashEl.style.background = c; flashEl.classList.remove('go'); void flashEl.offsetWidth; flashEl.classList.add('go'); }
  function dmgText(f, n, kind) { const p = wPos(f.B.anchors.top || f.B.anchors.center).project(cam); const w = host.clientWidth, h = host.clientHeight; const el = document.createElement('span'); el.className = 'ab-num ' + (kind || ''); el.textContent = kind === 'block' ? 'Blocked ' + n : n; el.style.left = ((p.x + 1) / 2 * w + (Math.random() - .5) * 30) + 'px'; el.style.top = ((1 - p.y) / 2 * h) + 'px'; dmgL.appendChild(el); setTimeout(() => el.remove(), 900); }
  function damage(att, def, mult, isCounter) {
    if (!def || mode !== 'battle' || def.dead || over_) return;
    SFX.hit(Math.min(1, mult * 0.5));
    let d = att.st.atk * mult * (att.ultT > 0 ? 1.45 : 1) * (1 - def.st.def / 320) * (0.9 + Math.random() * 0.2);
    const blocked = def.block > 0; if (blocked) d *= 0.15; else if (def.ultT > 0) def.flawless = false;
    if (blocked && def.counter > 0 && !isCounter) { def.counter = 0; later(0.12, () => { if (!att.dead && !def.dead) { hitSpark(ctxFor(def, att, 1), def.B, wPos(att.B.anchors.center)); damage(def, att, 1.1, true); } }); }
    const ck = att.side < 0 && opts.crystal, cc = ck && CRYSTAL[ck];
    if (cc && !blocked) {
      if (ck === 'fire' || ck === 'void') d *= 1.1; if (ck === 'thunder' && Math.random() < 0.12) { d *= 1.6; fx.zap && fx.zap(wPos(att.B.anchors.center), wPos(def.B.anchors.center), cc.c); }
      if (ck === 'ice') def.busy += 0.25;
      fx.burst(wPos(def.B.anchors.center), [cc.c, '#ffffff'], 14, 3);
    }
    d = Math.max(1, Math.round(d)); def.hp = Math.max(0, def.hp - d); def.hit = 1;
    if (cc && !blocked) { if (ck === 'light') att.hp = Math.min(att.st.max, att.hp + d * 0.04); if (ck === 'dark') att.hp = Math.min(att.st.max, att.hp + d * 0.06); if (ck === 'water') att.en = Math.min(100, att.en + 4); }
    def.en = Math.min(100, def.en + (blocked ? 16 : 7)); att.en = Math.min(100, att.en + (blocked ? 3 : mult >= 1 ? 6 : 10 * mult + 4));
    dmgText(def, d, blocked ? 'block' : mult >= 1 ? 'big' : '');
    if (blocked) { def.shieldFlash = 1; fx.burst(wPos(def.B.anchors.center), ['#9fe8ff', '#ffffff'], 12, 2.5); }
    if (def.hp <= 0) ko(def, att);
  }
  function ko(def, att) {
    def.dead = 1; over_ = true; const win = def === foe;
    later(0.2, () => { fx.flash(wPos(def.B.anchors.center), '#ffffff', 0.3, 2.2, 0.5); fx.burst(wPos(def.B.anchors.center), ['#ffffff', def.B.fc], 60, 4); shakeA = 0.35; });
    later(1.3, () => { if (win) { wins++; } if (opts.boss) { over.querySelector('h4').textContent = win ? 'Boss defeated!' : 'Defeated'; over.querySelector('p').textContent = win ? 'The ' + opts.boss.name + ' falls. Collect your loot.' : 'Your Atomix fainted. The boss will wait for you.'; over.querySelector('.ab-next').textContent = win ? 'Collect loot' : 'Leave'; over.hidden = false; over.classList.toggle('win', win); return; }
    over.querySelector('h4').textContent = win ? 'Victory!' : 'Defeated'; over.querySelector('p').textContent = win ? (wins + (wins === 1 ? ' win' : ' wins') + ' in a row. The next opponent is stronger.') : 'Your Atomix fainted after ' + wins + (wins === 1 ? ' win' : ' wins') + '.'; over.querySelector('.ab-next').textContent = win ? 'Next battle' : 'Try again'; over.hidden = false; over.classList.toggle('win', win); });
  }
  function nextRound() { const won = foe && foe.dead; over.hidden = true; over_ = false; if (!won) { wins = 0; round = 1; } else round++; clearTimers(); fx.clear();
    if (me.ultT > 0) { me.ultT = 0; applyForm(me.B, me.form, false); }
    me.hp = me.st.max; me.en = 0; me.dead = 0; me.B.root.rotation.set(0, me.rotY, 0); me.cd = { attack: 0, block: 0, special: 0 }; me.busy = 0;
    newFoe(); place(); updHud(true); }
  over.querySelector('.ab-next').addEventListener('click', () => { if (opts.boss) { if (opts.onBossEnd) opts.onBossEnd(!!(foe && foe.dead)); } else nextRound(); });
  function canAct(f) { return f && !f.dead && !over_ && !cine && f.busy <= 0; }
  function doAttack(att, def) {
    att.busy = 0.55; att.cd.attack = Math.max(0.5, 0.82 - att.st.spd * 0.003); att.move = { k: 'attack', t: 0, d: 0.55 };
    later(0.24, () => { const c = ctxFor(att, def, 1); const p = def && mode === 'battle' ? wPos(def.B.anchors.center) : c.to; SFX.slash(); attackFx(c, ATK_KIND[modelKeyFor(att.z, att.info.fam)] || 'claw', 0, p, 1); hitSpark(c, att.B, p); damage(att, def, 0.55); });
    return 'Attack';
  }
  function doBlock(f, dur = 0.95) {
    SFX.clang(); f.block = dur - 0.05; f.cd.block = 2.0; f.busy = 0.25; f.shieldFlash = 0;
    /* a front-facing hex barrier: half a faceted dome, a glowing rim on the ground, and the creature braces behind it */
    const g0 = new THREE.IcosahedronGeometry(1, 1).toNonIndexed(), pp = g0.attributes.position, arr = [], cols = [];
    for (let i = 0; i < pp.count; i += 3) { const cz = (pp.getZ(i) + pp.getZ(i + 1) + pp.getZ(i + 2)) / 3, cy = (pp.getY(i) + pp.getY(i + 1) + pp.getY(i + 2)) / 3; if (cz < -0.05 || cy < -0.12) continue; const v = 0.55 + Math.random() * 0.45; for (let k = 0; k < 3; k++) { arr.push(pp.getX(i + k), pp.getY(i + k), pp.getZ(i + k)); cols.push(0.35 * v, 0.85 * v, v); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals();
    const sh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    const wire = new THREE.LineSegments(new THREE.EdgesGeometry(g, 1), new THREE.LineBasicMaterial({ color: '#d8f8ff', transparent: true, opacity: 0.9 })); sh.add(wire);
    const rim = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48, 1, -Math.PI / 2, Math.PI), new THREE.MeshBasicMaterial({ color: '#9fe8ff', transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); rim.rotation.x = -Math.PI / 2; sh.add(rim);
    fx.add(sh, dur, (o, k) => {
      const sc = f.B.root.scale.x, ry = f.B.root.rotation.y, R = 1.7 * sc;
      wPos(f.B.anchors.center, o.position); o.position.x += Math.sin(ry) * R * 0.55; o.position.z += Math.cos(ry) * R * 0.55; o.position.y = Math.max(0.02, o.position.y - R * 0.45); o.rotation.y = ry;
      const pop = k < 0.12 ? 1 + 0.12 * Math.sin(k / 0.12 * Math.PI) * (1 - k / 0.12) * 2 : 1, inn = k < 0.12 ? ease(k / 0.12) : 1, out = k > 0.8 ? 1 - (k - 0.8) / 0.2 : 1, bell = Math.min(inn, out);
      f.shieldFlash = Math.max(0, (f.shieldFlash || 0) - 0.05);
      o.scale.setScalar(R * (0.55 + 0.45 * inn) * pop * (1 + f.shieldFlash * 0.05 + Math.sin(k * 26) * 0.01));
      o.material.opacity = (0.22 + 0.12 * Math.sin(k * 18) + f.shieldFlash * 0.4) * bell; wire.material.opacity = (0.85 + f.shieldFlash * 0.15) * bell; rim.material.opacity = 0.9 * bell;
      f.B.pose.rear = Math.max(f.B.pose.rear || 0, 0.5 * bell); f.B.pose.lunge = 0;
    });
    return 'Block'; }
  function doSpecial(att, def, K = 1, label, sig) {
    att.busy = sig ? 1.5 : 1.0; if (sig) att.cd.mut = 30; else att.cd.special = att.ultT > 0 ? 2.5 : 4.5; att.move = { k: 'special', t: 0, d: sig ? 1.5 : 1.0 };
    sig ? SFX.mut(att.B.form) : SFX.special();
    const c = ctxFor(att, def, K); const st = sig ? 'f' + att.B.form : specialOf(att.B); const fn = SPECIAL[st] || SPECIAL.breath;
    const hits = fn(c) || [[0.6, 1]];
    if (att.B.awakeOn) { c.at(0.2, () => { for (let k = 0; k < 3; k++) c.fx.ring(V(c.to.x, 0.05 + k * 0.4, c.to.z), '#ffd76a', 0.2, 1.6 + k * 0.7, 0.7); c.fx.pillar(c.toBase, '#ffd76a', 0.35 * K, 5 * K, 0.8); c.fx.burst(c.to, ['#ffd76a', '#fff3c4'], 30, 4, { g: 2 }); }); }
    for (const [t, m] of hits) later(t, () => { damage(att, def, m * (sig ? 3.4 : 2.4) * (K > 1 ? 1.6 : 1)); if (def && mode === 'battle' && !def.dead) { const p = wPos(def.B.anchors.center); if (Math.random() < 0.5) fx.burst(p, ['#ffffff', att.B.fc], 6, 2); } });
    if (def && def === foe && foe.cd.block <= 0 && Math.random() < 0.3 && mode === 'battle') later(0.15, () => { if (canAct(foe)) doBlock(foe); });
    return label;
  }
  function doUlt(f, def) {
    if (mode === 'inspect') { if (f.ultT > 0) return null; f.ultT = 16; transform(f, true); SFX.ult(); return 'FRENZY!'; }
    if (f.ultT > 0) return null; if (f.en < 100) return null;
    f.en = 0; f.ultT = 14; transform(f, true); SFX.ult(); f.busy = 1.2;
    later(0.7, () => doSpecial(f, def, 1.8)); f.busy = 1.9; return 'ULTIMATE!';
  }
  function transform(f, on) {
    const c = f.B.fc || '#ffffff', p = wPos(f.B.anchors.center);
    fx.flash(p, c, 0.3, 3, 0.8, 0.9); fx.ring(V(f.B.root.position.x, 0.05, f.B.root.position.z), c, 0.4, 4, 0.9); fx.pillar(V(f.B.root.position.x, 0, f.B.root.position.z), c, 1.1, 7, 0.9); fx.burst(p, [c, '#ffffff'], 90, 4); shakeA = 0.4; flash(c);
    if (on) { f.flawless = true; f.finUsed = false; }
    later(0.18, () => applyForm(f.B, f.form, on));
  }

  /* ---- Ultimate moveset: while an Ultimate is active every move changes, and a one-use Finisher unlocks ---- */
  function doUltAttack(att, def) {
    att.busy = 0.8; att.cd.attack = 0.95; att.move = { k: 'attack', t: 0, d: 0.7 };
    for (let i = 0; i < 3; i++) later(0.14 + i * 0.17, () => { const c = ctxFor(att, def, 1.4); const p = def && mode === 'battle' ? wPos(def.B.anchors.center) : c.to; SFX.slash(); attackFx(c, ATK_KIND[modelKeyFor(att.z, att.info.fam)] || 'claw', i, p, 1.3); hitSpark(c, att.B, p); fx.ring(V(p.x, 0.05, p.z), att.B.fc, 0.2, 1.2 + i * 0.3, 0.4); damage(att, def, 0.62); });
    return 'Ultimate Combo';
  }
  function doUltBlock(f) { doBlock(f, 1.55); f.block = 1.5; f.counter = 1.5; f.cd.block = 2.4; return 'Aegis Counter'; }
  const finName = f => { const k = modelKeyFor(f.z, f.info.fam); return FIN_NAME[k] || (FIN_NOUN[k] ? f.info.name + ' ' + FIN_NOUN[k] : 'Final ' + f.info.special); };
  const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  function rawDamage(att, def, amount) {
    if (!def || mode !== 'battle' || def.dead || over_) return;
    def.hp = Math.max(0, def.hp - amount); def.hit = 1; def.en = Math.min(100, def.en + 10); dmgText(def, amount, 'big'); if (def.hp <= 0) ko(def, att);
  }
  function doFinisher(f, def) {
    if (!(f.ultT > 0) || f.finUsed || f.busy > 0 || over_ || cine || f.dead) return null;
    const demo = mode !== 'battle' || !def; const name = finName(f);
    f.finUsed = true; f.busy = 6; f.cd.special = Math.max(f.cd.special, 3);
    const WIND = 1.0; f.move = { k: 'fin', t: 0, d: WIND + 0.9, rel: WIND + 0.12, far: demo ? 1.2 : 3.3, cut: false };
    const c0 = wPos(f.B.anchors.center); const base = V(f.B.root.position.x, 0, f.B.root.position.z);
    /* wind-up: the aura gathers, the beast rears */
    fx.ring(V(base.x, 0.05, base.z), f.B.fc, 3.2, 0.6, WIND); fx.pillar(base, f.B.fc, 0.9, 6, WIND + 0.4); fx.glow(c0, f.B.fc, 0.4, 3, WIND, 0.9);
    for (let i = 0; i < 26; i++) later(i * (WIND / 26), () => { const a = Math.random() * TAU; fx.p({ pos: c0.clone().add(V(Math.cos(a) * 2.4, (Math.random() - 0.3) * 1.5, Math.sin(a) * 2.4)), pull: c0.clone(), c: i % 2 ? '#ffffff' : f.B.fc, life: 0.55, s0: 0.16, s1: 0.02 }); });
    shakeA = Math.max(shakeA, 0.18);
    later(WIND, () => {
      const landed = demo || (def && !def.dead && !(def.block > 0));
      const clean = landed;
      if (!landed) { dmgText(def, 'Blocked', 'block'); fx.burst(wPos(def.B.anchors.center), ['#9fe8ff', '#ffffff'], 24, 3); toastOut('Finisher blocked'); f.busy = 1.0; return; }
      if (!clean) { /* it connects, but you were hit during this Ultimate, so no cutscene: a heavy strike instead */
        const c = ctxFor(f, def, 1.8); const fn = SPECIAL[specialOf(f.B)] || SPECIAL.breath; const hits = fn(c) || [[0.6, 1]]; for (const [t, m] of hits) later(t, () => damage(f, def, m * 4.2));
        toastOut('Finisher landed. No cutscene: you took damage'); f.busy = 1.6; return; }
      f.move.cut = true; f.move.d = 5.0; f.move.rel = 1.0 + 2.2; startCine(f, def, name, demo);
    });
    return 'Finisher: ' + name;
  }
  let toastCb = null; const toastOut = t => { if (opts.onToast) opts.onToast(t); void toastCb; };
  function startCine(f, def, name, demo) {
    const keep = { p: cam.position.clone(), t: ctl.target.clone(), fov: cam.fov }; const B = f.B;
    const root = B.root.position, dir = V(Math.sin(f.rotY), 0, Math.cos(f.rotY)), side = V(dir.z, 0, -dir.x);
    const hd = () => wPos(B.anchors.head || B.anchors.center), ct = () => wPos(B.anchors.center);
    const tg = def && mode === 'battle' ? def : null; const to = () => tg ? wPos(tg.B.anchors.center) : root.clone().addScaledVector(dir, 3.2).add(V(0, 1, 0));
    const base2 = (a, b) => (b && mode === 'battle' ? V().lerpVectors(a.B.root.position, b.B.root.position, 0.5) : a.B.root.position.clone().addScaledVector(dir, 1.6));
    const key = modelKeyFor(f.z, f.info.fam), rig = FIN_RIG[key] || 'rise', pal = FIN_PAL[key] || [B.fc, '#ffe7a0'];
    /* the creature itself performs: rear up, gather, then launch itself at the target */
    const R = B.root, sc0 = R.scale.x, style = FIN_BODY[key] || 'rear', fr = f.rotY;
    SFX.charge(2.2); later(2.2, () => { SFX.fin(key); SFX.whoosh(); }); later(2.85, () => SFX.boom()); later(0.4, () => SFX.title());
    const bodyAnim = t => {
      const a = smooth(0.25, 1.7, t) * (t < 2.25 ? 1 : 0), s1 = t >= 2.2 && t < 3.1 ? Math.sin((t - 2.2) / 0.9 * Math.PI) : 0, run = smooth(2.2, 2.85, t) * (t < 3.0 ? 1 : 1 - smooth(3.0, 3.9, t));
      const shake = t > 1.0 && t < 2.2 ? (Math.random() - 0.5) * 0.04 * a : 0;
      let rx = 0, ry = 0, rz = 0, py = 0, fw = 0, sy = 1;
      if (style === 'rear') { rx = -0.5 * a + 0.75 * s1; py = 0.35 * a; fw = 1.7 * run - 0.4 * a; sy = 1 - 0.05 * a + 0.1 * s1; }
      else if (style === 'leap') { const air = t > 2.0 && t < 3.0 ? Math.sin((t - 2.0) / 1.0 * Math.PI) : 0; sy = 1 - 0.22 * a * (t < 2.0 ? 1 : 0) + 0.12 * air; py = 3.0 * air; rx = -0.25 * a + 0.55 * air; fw = 2.6 * smooth(2.0, 3.0, t) * (t < 3.0 ? 1 : 1 - smooth(3.0, 4.0, t)); }
      else if (style === 'coil') { rx = -0.5 * a + 0.8 * s1; fw = 1.3 * run - 0.5 * a; py = 0.2 * a; ry = Math.sin(t * 3) * 0.12 * a; }
      else if (style === 'spin') { ry = Math.PI * 2 * smooth(1.3, 2.3, t); sy = 1 + 0.06 * a; rx = 0.45 * s1; fw = 1.6 * run; py = 0.3 * smooth(1.3, 2.3, t) * (t < 2.4 ? 1 : 0); }
      else if (style === 'dive') { py = 2.4 * smooth(0.3, 2.0, t) * (t < 2.2 ? 1 : 1 - smooth(2.2, 3.0, t)) + 0.2; rx = -0.3 * a + 1.0 * s1; fw = 2.8 * run; rz = Math.sin(t * 3.2) * 0.12 * a; }
      R.rotation.set(rx, fr + ry + shake, rz); R.scale.set(sc0 * (1 + (1 - sy) * 0.4), sc0 * sy, sc0 * (1 + (1 - sy) * 0.4));
      R.position.copy(f.home).addScaledVector(dir, fw + (f.off || 0)); R.position.y += py;
    };
    cine = { t0: T, dur: 6.6, keep, cleanup: () => { R.rotation.set(0, fr, 0); R.scale.setScalar(sc0); }, f: (k, t) => {
      bodyAnim(t);
      const c = ct(), h = hd(), S = Math.max(1, B.size.y * B.root.scale.x), mid = base2(f, def);
      let pos, look, fov = BASEFOV(); const tp0 = to();
      if (rig === 'dive') {
        if (t < 1.3) { const a = smooth(0, 1.3, t); pos = c.clone().addScaledVector(dir, 3.8 - a * 0.8).addScaledVector(side, 1.4).add(V(0, -1.0 + a * 0.7, 0)); look = h.clone().add(V(0, 0.3, 0)); fov = 52 - a * 12; }
        else if (t < 2.4) { const a = smooth(1.3, 2.4, t); pos = c.clone().addScaledVector(dir, -2.6 + a * 1.2).add(V(0, 1.2 + a * 5.0, 0)).addScaledVector(side, 1.0); look = c.clone().lerp(tp0, a * 0.7); fov = 40; }
        else if (t < 4.0) { const a = smooth(2.4, 4.0, t); pos = tp0.clone().add(V(0, 7.6 - a * 1.8, 0)).addScaledVector(dir, -2.4 + a * 1.4); look = tp0.clone(); fov = 38 - a * 5; }
        else { const a = smooth(4.0, 6.4, t); pos = mid.clone().addScaledVector(side, 5.5 + a * 3).add(V(0, 3 + a * 2, 0)); look = mid.clone().add(V(0, 0.8, 0)); fov = 38; }
      } else if (rig === 'whip') {
        if (t < 1.2) { const a = smooth(0, 1.2, t); pos = h.clone().addScaledVector(side, 3.4 - a * 0.8).addScaledVector(dir, 0.6 + a * 0.4).add(V(0, 0.2, 0)); look = h.clone(); fov = 44 - a * 8; }
        else if (t < 2.2) { const a = smooth(1.2, 2.2, t); pos = c.clone().addScaledVector(side, 4.4).addScaledVector(dir, a * 1.6).add(V(0, 0.9, 0)); look = c.clone(); fov = 36; }
        else if (t < 3.9) { const a = smooth(2.2, 3.9, t); pos = V().lerpVectors(c, tp0, a).addScaledVector(side, 3.6 - a * 1.0).add(V(0, 1.1, 0)); look = V().lerpVectors(c, tp0, Math.min(1, a + 0.2)); fov = 34 - a * 4; }
        else { const a = smooth(3.9, 6.4, t); pos = mid.clone().addScaledVector(side, 5 + a * 3.4).add(V(0, 1.8 + a * 2.2, 0)).addScaledVector(dir, -a); look = mid.clone().add(V(0, 0.8, 0)); fov = 38; }
      } else if (rig === 'orbit') {
        const a = smooth(0.8, 4.2, t), ang = Math.atan2(side.z, side.x) + a * Math.PI * 1.7, r = (t < 0.8 ? 7 - t * 1.2 : 6 - a * 2.2) + S * 0.15;
        const focus = V().lerpVectors(c, tp0, smooth(1.8, 3.2, t)); pos = focus.clone().add(V(Math.cos(ang) * r, 0.9 + a * 1.6 + (t > 3.9 ? (t - 3.9) * 1.1 : 0), Math.sin(ang) * r)); look = focus.clone().add(V(0, 0.6, 0)); fov = t < 0.8 ? 46 : 34 + (t > 3.9 ? (t - 3.9) * 2 : 0);
      } else if (t < 1.1) { const a = smooth(0, 1.1, t); pos = c.clone().addScaledVector(dir, 4.4 - 1.7 * a).addScaledVector(side, 1.5 - 0.8 * a).add(V(0, -0.6 + 1.0 * a, 0)); look = h.clone().lerp(c, 0.3); fov = 48 - 10 * a; }
      else if (t < 2.2) { const a = (t - 1.1) / 1.1, ang = Math.atan2(side.z, side.x) + a * 2.5, r = 3.3 + S * 0.3; pos = c.clone().add(V(Math.cos(ang) * r * 0.9, 0.4 + a * 1.0, Math.sin(ang) * r * 0.9)); look = h.clone().lerp(c, 0.4); fov = 38; }
      else if (t < 3.0) { const a = smooth(2.2, 3.0, t); pos = c.clone().addScaledVector(dir, -1.5).addScaledVector(side, 1.2 + a * 0.7).add(V(0, 1.4, 0)); look = to().clone().add(V(0, 0.3, 0)); fov = 36 + a * 10; }
      else if (t < 3.9) { const a = smooth(3.0, 3.9, t), tp = to(); pos = tp.clone().addScaledVector(dir, -3.6 + a * 1.0).addScaledVector(side, 1.7 - a * 0.9).add(V(0, 0.7, 0)); look = tp; fov = 36 - a * 9; }
      else { const a = smooth(3.9, 6.4, t); pos = mid.clone().addScaledVector(side, 6.8 + a * 2.6).addScaledVector(dir, -a * 1.5).add(V(0, 1.6 + a * 2.4, 0)); look = mid.clone().add(V(0, 0.8, 0)); fov = 36 + a * 6; }
      pos.sub(look).multiplyScalar(Math.min(2.5, Math.max(1.55, 0.55 + S * 0.5))).add(look); if (t < 2.3) look.lerp(c, 0.55); const bl = smooth(0, 0.35, t); cam.position.lerpVectors(keep.p, pos, bl); const tgp = V().lerpVectors(keep.t, look, bl); cam.lookAt(tgp); cam.fov = keep.fov + (fov - keep.fov) * bl; cam.updateProjectionMatrix(); } };
    host.classList.add('ab-cutting'); cineEl.querySelector('small').textContent = 'ULTIMATE FINISHER · ' + f.info.title; cineEl.querySelector('b').textContent = name; cineEl.querySelector('em').textContent = FIN_TAG[modelKeyFor(f.z, f.info.fam)] || (demo ? 'Demonstration' : 'Direct hit');
    cineEl.classList.remove('on'); void cineEl.offsetWidth; cineEl.classList.add('on'); hud.hidden = true; ctl.enabled = false; ctl.autoRotate = false; flash(B.fc);
    /* beat 1 (0 to 2.2): the beast roars, rings and light gather, the world bends towards it */
    for (let i = 0; i < 5; i++) later(0.1 + i * 0.4, () => { fx.ring(V(root.x, 0.05, root.z), i % 2 ? '#ffffff' : B.fc, 0.4, 4.5, 0.9); shakeA = Math.max(shakeA, 0.15); });
    later(0.2, () => { fx.pillar(V(root.x, 0, root.z), B.fc, 0.42, 9, 1.8); fx.glow(ct(), B.fc, 1, 3.2, 1.6, 0.55); });
    for (let i = 0; i < 60; i++) later(i * 0.035, () => { const a = Math.random() * TAU, c = ct(); fx.p({ pos: c.clone().add(V(Math.cos(a) * 2.8, Math.random() * 2.2 - 0.8, Math.sin(a) * 2.8)), pull: c, c: i % 3 ? B.fc : '#ffffff', life: 0.75, s0: 0.2, s1: 0.02 }); });
    later(1.5, () => { host.classList.add('ab-charge'); });
    /* strobe flashes: a few quick pulses while it charges, a burst of them on impact, then a last one as the camera leaves */
    [0.55, 0.95, 1.3, 1.6, 1.85, 2.0, 2.1].forEach((tt, i) => later(tt, () => { flash(i % 2 ? '#ffffff' : B.fc); }));
    [2.95, 3.05, 3.2, 3.4, 3.7].forEach((tt, i) => later(tt, () => { flash(i % 2 ? pal[0] : '#ffffff'); shakeA = Math.max(shakeA, 0.45); }));
    later(4.3, () => flash('#ffffff'));
    /* beat 2 (2.2): the strike. The special plays at double size */
    later(2.2, () => { host.classList.remove('ab-charge'); const c = ctxFor(f, def, 2.4); if (FIN_FX[key]) FIN_FX[key](c, B); else { const fn = SPECIAL[specialOf(B)] || SPECIAL.breath; fn(c); fx.beam(wPos(B.anchors.mouth), to(), B.fc, 0.5, 0.7); } flash('#ffffff'); shakeA = 0.5; });
    /* beat 3 (2.85): impact. The world nearly stops, the camera punches in */
    later(2.85, () => { const p = to(); explode({ fx, shake: a => { shakeA = Math.max(shakeA, a); } }, p, ['#ffffff', pal[0], pal[1]], 3.0, 1.5); starBurst({ fx, cam }, p, [pal[0], '#ffffff', pal[1]], 14, 3.2, 0.3); for (let i = 0; i < 4; i++) fx.ring(V(p.x, 0.06, p.z), i % 2 ? B.fc : '#ffffff', 0.3, 7 + i * 2.2, 0.9 + i * 0.2); fx.pillar(V(p.x, 0, p.z), '#ffffff', 0.3, 14, 0.8); fx.pillar(V(p.x, 0, p.z), pal[0], 0.55, 9, 1.0); flash('#ffffff'); host.classList.remove('ab-hit'); void host.offsetWidth; host.classList.add('ab-hit'); glitchScreen(); shakeA = 0.9; ts = 0.14; setTimeout(() => { ts = 1; host.classList.remove('ab-hit'); }, 750);
      if (tg) { const amt = Math.round(tg.st.max * 0.55 + f.st.atk * 5); later(0.05, () => rawDamage(f, tg, amt)); } });
    /* beat 4 (3.9 to 6): embers fall as the camera cranes away */
    for (let i = 0; i < 70; i++) later(3.5 + i * 0.03, () => { const p = to(); fx.p({ pos: p.clone().add(V((Math.random() - 0.5) * 3.2, 1 + Math.random() * 2.6, (Math.random() - 0.5) * 3.2)), v: V((Math.random() - 0.5) * 0.4, -0.8 - Math.random() * 0.8, (Math.random() - 0.5) * 0.4), c: i % 3 ? B.fc : '#ffe7a0', life: 1.6, s0: 0.14, s1: 0 }); });
    later(4.9, () => { cineEl.classList.add('end'); });
    later(6.4, () => { endCine(); });
  }

  /* AWAKENING cutscene: the Atomix gathers light, turns white, then bursts into its evolved body */
  function startEvolve(f) {
    const B = f.B, keep = { p: cam.position.clone(), t: ctl.target.clone(), fov: cam.fov };
    const ct = () => wPos(B.anchors.center), root = B.root.position, S0 = Math.max(1, B.size.y * B.root.scale.x);
    const gold = '#ffd76a';
    const over = B.root.clone(true); const wm = glowMat('#fff6d0', 0, THREE.FrontSide); over.traverse(c => { if (c.isMesh) { c.material = wm; c.castShadow = false; if (c.isSkinnedMesh) c.frustumCulled = false; } c.userData.formFx = 1; }); over.scale.multiplyScalar(1.02); B.root.add(over); B.formObjs.push(over);
    const cocoon = new THREE.Mesh(new THREE.SphereGeometry(1.2, 28, 18), glowMat('#fff0b0', 0, THREE.BackSide)); cocoon.position.y = 1.0; addRoot(B, cocoon);
    let evoK = 0, popK = -1; const base = B.inner.position.clone();
    const evoAnim = t => { if (evoK > 0) { B.inner.position.x = base.x + (Math.random() - 0.5) * 0.05 * evoK; B.inner.position.z = base.z + (Math.random() - 0.5) * 0.05 * evoK; } if (popK >= 0) { popK = Math.min(1, popK + 0.02); const e = ease(popK); B.root.scale.setScalar(B.root.userData.aws * (0.7 + 0.3 * e + Math.sin(e * Math.PI) * 0.12)); } };
    B.formAnims.push(evoAnim);
    cine = { t0: T, dur: 8.2, keep, f: (k, t) => {
      const c = ct(), S = Math.max(1, B.size.y * B.root.scale.x); let pos, look, fov = 40;
      const dir0 = V(0, 0, 1);
      if (t < 2.4) { const a = smooth(0, 2.4, t); pos = c.clone().add(V(Math.sin(a * 1.2) * (5.2 - 1.8 * a), 0.2 + a * 0.5, Math.cos(a * 1.2) * (5.2 - 1.8 * a))); look = c.clone().add(V(0, 0.3, 0)); fov = 44 - 8 * a; }
      else if (t < 3.7) { const a = (t - 2.4) / 1.3, ang = 1.2 + a * 3.2; pos = c.clone().add(V(Math.sin(ang) * 3.4, 0.7 + a * 0.8, Math.cos(ang) * 3.4)); look = c.clone(); fov = 36 - a * 6; }
      else { const a = smooth(3.7, 8.0, t); const r = 4.4 + S * 0.45 + a * 2.2; pos = c.clone().add(V(Math.sin(4.4 + a * 1.1) * r, 0.9 + a * 1.6, Math.cos(4.4 + a * 1.1) * r)); look = c.clone().add(V(0, 0.5, 0)); fov = 38 + a * 4; void dir0; }
      pos.sub(look).multiplyScalar(1.3).add(look); const bl = smooth(0, 0.4, t); cam.position.lerpVectors(keep.p, pos, bl); cam.lookAt(V().lerpVectors(keep.t, look, bl)); cam.fov = keep.fov + (fov - keep.fov) * bl; cam.updateProjectionMatrix();
      if (t < 3.65) { evoK = smooth(0.3, 3.5, t); wm.opacity = evoK * evoK; cocoon.material.opacity = evoK * 0.5; cocoon.scale.setScalar(1 + evoK * 1.5 + Math.sin(t * 9) * 0.04 * evoK); }
    } };
    host.classList.add('ab-cutting'); cineEl.querySelector('small').textContent = 'AWAKENING'; cineEl.querySelector('b').textContent = f.info.title + ' evolves'; cineEl.querySelector('em').textContent = 'Its true form';
    cineEl.classList.remove('on'); void cineEl.offsetWidth; cineEl.classList.add('on'); cineEl.classList.add('evo'); hud.hidden = true; ctl.enabled = false; ctl.autoRotate = false; flash('#ffe7a0');
    /* gather: light spirals into the body, rings climb, the ground cracks with gold */
    for (let i = 0; i < 6; i++) later(0.2 + i * 0.4, () => { fx.ring(V(root.x, 0.05, root.z), i % 2 ? '#ffffff' : gold, 0.4, 5.5, 1.1); shakeA = Math.max(shakeA, 0.1 + i * 0.03); });
    later(0.3, () => { fx.pillar(V(root.x, 0, root.z), gold, 1.2, 10, 3.4); });
    for (let i = 0; i < 110; i++) later(i * 0.03, () => { const a = Math.random() * TAU, c = ct(), r = 2 + Math.random() * 1.6; fx.p({ pos: c.clone().add(V(Math.cos(a) * r, Math.random() * 3 - 1, Math.sin(a) * r)), pull: c, c: i % 3 ? gold : '#ffffff', life: 0.9, s0: 0.2, s1: 0.02 }); });
    /* the burst (3.65): old body gone, evolved body appears */
    later(3.65, () => {
      wm.opacity = 1;
      later(0.0, () => {
        const was = B.root.scale.x; B.awakeOn = true; applyForm(B, f.form, false); f.aw = true; B.root.userData.aws = B.root.scale.x; popK = 0; evoK = 0; B.inner.position.copy(base); B.formAnims.push(evoAnim); void was;
        const c = ct(); fx.flash(c, '#ffffff', 0.4, 9, 1.4, 1); for (let i = 0; i < 5; i++) fx.ring(V(root.x, 0.06, root.z), i % 2 ? gold : '#ffffff', 0.3, 8 + i * 2.5, 0.9 + i * 0.18); fx.pillar(V(root.x, 0, root.z), '#ffffff', 1.0, 16, 1.2); fx.pillar(V(root.x, 0, root.z), gold, 2.2, 12, 1.8); fx.burst(c, [gold, '#ffffff', '#ffe7a0'], 160, 6, { life: 1.4 });
        flash('#ffffff'); glitchScreen(); shakeA = 1.0; ts = 0.18; setTimeout(() => { ts = 1; }, 800); cineEl.querySelector('small').textContent = 'AWAKENED'; cineEl.querySelector('b').textContent = f.info.title; cineEl.querySelector('em').textContent = 'Evolved form unlocked';
        setArena(B, f.form, true);
      });
    });
    for (let i = 0; i < 60; i++) later(4.2 + i * 0.04, () => { const c = ct(); fx.p({ pos: c.clone().add(V((Math.random() - 0.5) * 4, Math.random() * 2.4, (Math.random() - 0.5) * 4)), v: V(0, 0.8 + Math.random() * 1.4, 0), c: i % 2 ? gold : '#fff3c4', life: 1.6, s0: 0.16, s1: 0 }); });
    later(6.9, () => { cineEl.classList.add('end'); });
    later(8.1, () => { cineEl.classList.remove('evo'); endCine(); });
  }
  function endCine() { if (!cine) return; if (cine.cleanup) cine.cleanup(); cam.position.copy(cine.keep.p); ctl.target.copy(cine.keep.t); cam.fov = cine.keep.fov || 40; cam.updateProjectionMatrix(); host.classList.remove('ab-charge', 'ab-hit'); ctl.enabled = true; cine = null; ts = 1; cineEl.classList.remove('on', 'end'); host.classList.remove('ab-cutting'); updHud(true); }
  function act(a) {
    if (!me || cine) return null;
    if (a === 'ult') return doUlt(me, foe);
    if (a === 'finisher') return doFinisher(me, foe);
    if (a === 'mut') return actMut();
    if (!canAct(me) || me.cd[a] > 0) return null;
    const U = me.ultT > 0;
    if (a === 'attack') return U ? doUltAttack(me, foe) : doAttack(me, foe);
    if (a === 'block') return U ? doUltBlock(me) : doBlock(me);
    if (a === 'special') return doSpecial(me, foe, U ? 1.6 : 1, U ? 'Ultimate ' + moveName(me.B, me.info) : moveName(me.B, me.info));
    return null;
  }
  function actMut() {
    if (!me || cine || !me.form || !FORM_MOVE[me.form] || !canAct(me) || me.cd.mut > 0) return null;
    return doSpecial(me, foe, me.ultT > 0 ? 1.4 : 1.15, FORM_MOVE[me.form], true);
    return null;
  }
  function ai(dt) {
    if (mode !== 'battle' || !foe || !canAct(foe) || !me || me.dead || cine) return;
    foe.think -= dt; if (foe.think > 0) return;
    foe.think = 0.9 + Math.random() * 0.9 - Math.min(0.4, wins * 0.05);
    if (foe.en >= 100 && foe.ultT <= 0) { doUlt(foe, me); return; }
    if (foe.form && foe.cd.mut <= 0 && FORM_MOVE[foe.form] && Math.random() < 0.3) { doSpecial(foe, me, 1.1, FORM_MOVE[foe.form], true); return; }
    if (foe.cd.special <= 0 && Math.random() < 0.38) { doSpecial(foe, me, 1); return; }
    if (me.move && me.move.k !== 'attack' && foe.cd.block <= 0 && Math.random() < 0.35) { doBlock(foe); return; }
    if (foe.cd.attack <= 0) doAttack(foe, me);
  }
  /* ---- loop ---- */
  const isSea = f => !!(f && f.B && f.B.S && f.B.S.kind === 'seadragon');
  const isStill = f => isSea(f) && !(f.B.pose.walk > 0) && !f.move && !(f.hit > 0) && !(f.ultT > 0) && !f.dead && !cine;
  let stepT = 0;
  function walkStep(f, dt) {
    const p = f.B.pose; let moving = false;
    if (f === me && mode === 'inspect' && !cine && !f.dead && (wkeys.size || (joy && joy.v.mag > 0.18))) {
      const fw = V(ctl.target.x - cam.position.x, 0, ctl.target.z - cam.position.z); if (fw.lengthSq() < 1e-4) fw.set(0, 0, -1); fw.normalize(); const rt = V(-fw.z, 0, fw.x);
      const mv = V(); if (wkeys.has('w')) mv.add(fw); if (wkeys.has('s')) mv.sub(fw); if (wkeys.has('d')) mv.add(rt); if (wkeys.has('a')) mv.sub(rt);
      if (joy && joy.v.mag > 0.18) mv.addScaledVector(fw, -joy.v.y).addScaledVector(rt, joy.v.x);
      if (mv.lengthSq() > 0.01 && !(f.move && f.move.k === 'fin')) {
        mv.normalize(); moving = true; const big = Math.max(1, f.B.size.y * f.B.root.scale.x), sp = (f.ultT > 0 ? 3.6 : 2.5) / Math.sqrt(big);
        const old = f.home.clone(); f.home.addScaledVector(mv, sp * dt); const R = 4.6; if (f.home.length() > R) f.home.setLength(R);
        const want = Math.atan2(mv.x, mv.z); let d = want - f.rotY; d = Math.atan2(Math.sin(d), Math.cos(d)); f.rotY += d * Math.min(1, dt * 9);
        const dl = f.home.clone().sub(old); ctl.target.x += dl.x; ctl.target.z += dl.z; cam.position.x += dl.x; cam.position.z += dl.z; userMoved = performance.now(); ctl.autoRotate = false;
      }
    }
    p.walk = (p.walk || 0) + ((moving ? 1 : 0) - (p.walk || 0)) * Math.min(1, dt * 8);
    if (p.walk < 0.01) p.walk = 0;
    if (p.walk) { const sp = f.ultT > 0 ? 9.5 : 7; const snk = SNAKE[modelKeyFor(f.z, f.info.fam)]; p.wt = (p.wt || 0) + dt * sp * (snk ? 0.5 : 1) * (0.4 + p.walk * 0.6); stepT += dt * sp * (snk ? 0.2 : 0.318); if (stepT > 1 && moving) { stepT = 0; SFX.step(!!snk); const q = f.B.root.position; fx.p({ pos: V(q.x, 0.05, q.z), v: V((Math.random() - .5) * 0.6, 0.5, (Math.random() - .5) * 0.6), c: '#d9d4c4', life: 0.5, s0: 0.14, s1: 0.0 }); } }
    if (!f.dead && mode === 'inspect' && !cine && !f.move) f.B.root.rotation.y = f.rotY;
  }
  function poseFighter(f, dt) {
    walkStep(f, dt);
    const B = f.B, p = B.pose, mv = f.move;
    p.jaw = 0; p.lunge = 0; p.rear = 0; p.act = null;
    p.guard = (p.guard || 0) + ((f.block > 0 ? 1 : 0) - (p.guard || 0)) * Math.min(1, dt * 14);
    if (mv) { mv.t += dt; const k = mv.t / mv.d;
      if (mv.k === 'attack' || mv.k === 'special') p.act = { k: mv.k, u: Math.min(1, k) };
      if (mv.k === 'attack') { /* wind up, strike, recover */ const kk = Math.min(1, k); const s = kk < 0.28 ? -0.35 * Math.sin(kk / 0.28 * Math.PI / 2) : kk < 0.5 ? -0.35 + 1.35 * smooth(0, 1, (kk - 0.28) / 0.22) : Math.max(0, 1 - ease((kk - 0.5) / 0.5)); p.lunge = Math.max(0, s); p.rear = Math.max(0, -s); p.jaw = kk > 0.34 && kk < 0.75 ? 1 : 0; f.off = s * (mode === 'battle' ? 1.1 : 0.5); }
      if (mv.k === 'fin') { const w = mv.rel; const r = mv.t < w ? smooth(0, 0.9, mv.t) : Math.max(0, 1 - (mv.t - w) * 3); p.rear = r; p.jaw = mv.t > 0.35 && mv.t < w + 0.45 ? 1 : 0; const ls = mv.t >= w ? Math.sin(Math.min(1, (mv.t - w) / 0.7) * Math.PI) : 0; p.lunge = ls; f.off = mv.t < w ? -0.25 * r : mv.far * ls; }
      if (mv.k === 'special') { p.rear = k < 0.3 ? k / 0.3 : Math.max(0, 1 - (k - 0.3) * 2); p.jaw = k > 0.2 && k < 0.95 ? 1 : 0; f.off = -p.rear * 0.15; }
      if (k >= 1) { f.move = null; f.off = 0; } }
    f.hit = Math.max(0, f.hit - dt * 4); p.hit = f.hit;
    const dir = V(Math.sin(f.rotY), 0, Math.cos(f.rotY));
    B.root.position.copy(f.home).addScaledVector(dir, f.off - f.hit * 0.25);
    if (f.dead) { f.dead = Math.min(1, f.dead + dt * 1.2); B.root.rotation.set(0, f.rotY, f.side * ease(f.dead) * 1.3); B.root.position.y = -ease(f.dead) * 0.2; }
    if (B.awake) { const a = B.awake, tt = T; a.ring.rotation.z = tt * 0.9; a.ring2.rotation.z = -tt * 1.4; a.ring.scale.setScalar(1 + Math.sin(tt * 2) * 0.05); a.halo.material.opacity = 0.08 + Math.sin(tt * 1.6) * 0.03; }
      const still = isStill(f); if (!still || B.model) animateBeast(B, T + f.side * 3, dt); if (!still) tickForm(B, T);
    if (f.hit > 0.5) { B.inner.position.x = (Math.random() - 0.5) * 0.06; }
    for (const k in f.cd) f.cd[k] = Math.max(0, f.cd[k] - dt * (f.ultT > 0 && k !== 'mut' ? 1.6 : 1));
    f.busy = Math.max(0, f.busy - dt); f.block = Math.max(0, f.block - dt);
    if (f.ultT > 0 && f.ultT < 1e8) { f.ultT -= dt; if (f.ultT <= 0) { f.ultT = 0; transform(f, false); SFX.fade(); } }
    if (f.ultT > 0 && Math.random() < 0.5) { const p2 = f.B.root.position; fx.p({ pos: V(p2.x + (Math.random() - .5) * 1.6, 0.1, p2.z + (Math.random() - .5) * 1.6), v: V(0, 1.5 + Math.random(), 0), c: f.B.fc, life: 0.9, s0: 0.18, s1: 0 }); }
    if (f.B.suck && Math.random() < 0.4) { const c = wPos(f.B.anchors.center); const a = Math.random() * TAU; fx.p({ pos: c.clone().add(V(Math.cos(a) * 1.8, (Math.random() - .5) * 1.2, Math.sin(a) * 1.8)), pull: c, c: '#b48cff', life: 0.6, s0: 0.1, s1: 0.02 }); }
  }
  function updHud(force) {
    walkHint.hidden = mode !== 'inspect' || !!cine; if (joy) { joy.el.hidden = walkHint.hidden; if (walkHint.hidden) joy.reset(); } hud.hidden = mode !== 'battle' || !!cine; modeBar.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.mode === mode));
    if (mode === 'battle' && me && foe) {
      const sides = hud.querySelectorAll('.ab-side');
      [[me, sides[0]], [foe, sides[1]]].forEach(([f, el]) => { el.querySelector('.ab-nm').textContent = (f.aw ? 'Awakened ' : '') + f.info.title + (f.form ? ' · ' + FORMS[f.form].n : '') + (f.ultT > 0 ? ' · ULT' : ''); el.querySelector('.hp i').style.width = (f.hp / f.st.max * 100) + '%'; el.querySelector('.hp span').textContent = Math.ceil(f.hp) + ' / ' + f.st.max; el.querySelector('.en i').style.width = f.en + '%'; el.classList.toggle('full', f.en >= 100); });
      hud.querySelector('.ab-rd').textContent = 'Round ' + round + (wins ? ' · ' + wins + ' win' + (wins > 1 ? 's' : '') : '');
    }
    if (opts.onHud && me) opts.onHud({ mode, cd: { attack: me.cd.attack / 0.82, block: me.cd.block / 2, special: me.cd.special / (me.ultT > 0 ? 2.5 : 4.5), mut: me.cd.mut / 30 }, mutName: me.form ? FORM_MOVE[me.form] : '', mutSec: Math.ceil(me.cd.mut), ultFrac: Math.max(0, me.ultT) / (mode === 'battle' ? 14 : 16), energy: me.en, ult: me.ultT > 0, ultReady: mode === 'inspect' ? !(me.ultT > 0) : (me.en >= 100 && !(me.ultT > 0)), ultLeft: Math.max(0, me.ultT), busy: me.busy > 0 || over_ || !!cine, fin: { on: me.ultT > 0, used: !!me.finUsed, flawless: me.flawless !== false, name: finName(me) }, special: moveName(me.B, me.info) });
  }
  function loop() {
    raf = requestAnimationFrame(loop); if (!host.isConnected) { dispose(); return; }
    const now = performance.now() / 1000, rdt = Math.min(0.05, now - (last || now)); last = now; const dt = rdt * ts; T += dt;
    timers.sort((a, b) => a.t - b.t); while (timers.length && timers[0].t <= T) timers.shift().fn();
    if (me) poseFighter(me, dt); if (foe && foe.B.root.visible) poseFighter(foe, dt);
    ai(dt);
    if (cine) { const k = (T - cine.t0) / cine.dur; cine.f(k, T - cine.t0); }
    if (arena && !(me && isSea(me))) arena.anims.forEach(f => f(T));
    fx.tick(dt);
    if (me && isSea(me)) ctl.autoRotate = false; else if (mode === 'inspect' && !ctl.autoRotate && performance.now() - userMoved > 4000) ctl.autoRotate = true;
    ctl.update();
    const sh = (window.PRSettings && !PRSettings.get('shake')) ? 0 : shakeA; shakeA = Math.max(0, shakeA - dt * 1.4); const off = V((Math.random() - .5) * sh * 0.3, (Math.random() - .5) * sh * 0.3, 0); cam.position.add(off);
    bloom.render(scene, cam); cam.position.sub(off);
    hudT -= dt; if (hudT <= 0) { hudT = 0.08; updHud(); }
  }
  function start() { if (running) return; running = true; last = 0; loop(); }
  function setMode(m) { if (m === mode) return; endCine(); mode = m; clearTimers(); fx.clear(); over.hidden = true; over_ = false; if (me) { if (me.ultT > 0) { me.ultT = 0; applyForm(me.B, me.form, false); } me.hp = me.st.max; me.en = 0; me.dead = 0; me.move = null; me.off = 0; }
    if (mode === 'battle' && (!foe || foe.dead)) { wins = 0; round = 1; newFoe(); } if (opts.onMode) opts.onMode(mode); place(); updHud(true); }
  modeBar.addEventListener('click', e => { const b = e.target.closest('button'); if (b) setMode(b.dataset.mode); });
  function dispose() { disposed = true; bloom.dispose(); document.removeEventListener('keydown', onWDown, true); document.removeEventListener('keyup', onWUp, true); window.removeEventListener('blur', onWBlur); document.removeEventListener('keydown', onKey, true); document.removeEventListener('fullscreenchange', onFsChange); document.removeEventListener('webkitfullscreenchange', onFsChange); if (isFs()) { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) { } } fsTarget().classList.remove('fs-fake'); document.documentElement.classList.remove('atx-fs'); cancelAnimationFrame(raf); running = false; ro.disconnect(); clearTimers(); fx.clear(); dropFighter(me); dropFighter(foe); me = foe = null; if (arena) disposeObj(arena.g); ctl.dispose(); renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss(); host.innerHTML = ''; }
  resize();
  return { show, evolve: () => { if (me) show(me.z, me.info, me.form, false, 11, true); }, act, dispose, setMode, mode: () => mode, isUlt: () => !!(me && me.ultT > 0), special: () => me ? specialOf(me.B) : '' };
}

/* ---------- thumbnails ---------- */
let TR = null;
export function thumb(z, inf, form) {
  if (!TR) { const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(200, 200); r.setPixelRatio(1); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
    const sc = new THREE.Scene(); sc.environment = envMap(r); sc.add(new THREE.HemisphereLight('#e6efff', '#30283a', 1.1)); const k = new THREE.DirectionalLight('#fff', 2.6); k.position.set(3, 6, 5); sc.add(k); const k2 = new THREE.DirectionalLight('#9fc4ff', 1.2); k2.position.set(-4, 2, -3); sc.add(k2);
    const c = new THREE.PerspectiveCamera(34, 1, 0.1, 40); TR = { r, sc, c }; }
  const B = buildBeast(z, inf); applyForm(B, form || 0, false); animateBeast(B, 0.6, 0); tickForm(B, 0.6);
  B.root.rotation.y = 0.55; TR.sc.add(B.root);
  TR.c.position.set(2.6, 2.2, 5.2); TR.c.lookAt(0, 1.0, 0);
  TR.r.render(TR.sc, TR.c); const url = TR.r.domElement.toDataURL('image/png');
  TR.sc.remove(B.root); disposeObj(B.root); return url;
}

