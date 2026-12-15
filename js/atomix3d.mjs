/* Atomix 3D: the arena, mutation forms, Ultimate mode, move effects and the practice battle.
   Beasts come from atomix-beasts.mjs. */
import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { V, rng, canvasTex, dotTex, F, M, put, geo, OCT, DOD, ICO, buildBeast, animateBeast, TYPE_NAME, kindOf, preloadModel, modelKeyFor } from './atomix-beasts.mjs';
export { TYPE_NAME, kindOf, modelKeyFor };
export { MODEL_NAME } from './models.mjs';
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
const starsTex = () => tx('stars', () => canvasTex(256, 256, (g, w, h) => { const R = rng(5); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.4 + R() * 0.6) + ')'; const s = R() < 0.1 ? 2.5 : 1.2; g.beginPath(); g.arc(R() * w, R() * h, s, 0, TAU); g.fill(); } for (let i = 0; i < 5; i++) { const x = R() * w, y = R() * h, gr = g.createRadialGradient(x, y, 0, x, y, 50); gr.addColorStop(0, ['rgba(160,90,255,.5)', 'rgba(60,180,255,.45)', 'rgba(255,90,200,.4)'][i % 3]); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); } }));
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
const heartGeo = () => geo('heart', () => { const s = 1, sh = new THREE.Shape(); sh.moveTo(0, -0.9 * s); sh.bezierCurveTo(1.2 * s, -0.1 * s, 0.8 * s, 0.9 * s, 0, 0.45 * s); sh.bezierCurveTo(-0.8 * s, 0.9 * s, -1.2 * s, -0.1 * s, 0, -0.9 * s); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.35, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 2, curveSegments: 10 }); g.center(); return g; });
const crescentGeo = () => geo('cres', () => { const sh = new THREE.Shape(); sh.absarc(0, 0, 1, -1.2, 1.2, false); sh.absarc(0.35, 0, 0.78, 1.15, -1.15, true); return new THREE.ShapeGeometry(sh, 20); });

/* ---------- mutation forms ---------- */
export const FORMS = {
  0: { c: null, n: 'Normal' }, 1: { c: '#5B8CFF', n: 'Planetary' }, 2: { c: '#FFB547', n: 'Star' }, 3: { c: '#FF6A3D', n: 'Impact' }, 4: { c: '#FFD76A', n: 'Solar System' },
  5: { c: '#9B6BFF', n: 'Black Hole' }, 6: { c: '#3FD9D2', n: 'Rift' }, 11: { c: '#5CC8FF', n: 'Universe' }, 7: { c: '#B48CFF', n: 'Multiverse' }, 8: { c: '#FF6AD5', n: 'Omniverse' },
  9: { c: '#FFE7A0', n: 'Absolute' }, 12: { c: '#FF2E2E', n: 'Determination' }, 10: { c: '#FFF4D6', n: 'The One Before All' }, 13: { c: '#FFFFFF', n: '???' }, 14: { c: '#26C2A3', n: 'Chess' }
};
export const FORM_MOVE = { 1: 'Moonfall', 2: 'Solar Flare', 3: 'Meteor Storm', 4: 'Orbit Barrage', 5: 'Event Horizon', 6: 'Rift Tear', 11: 'Galaxy Spiral', 7: 'Echo Strike', 8: 'Crystal Cascade', 9: 'Absolute Judgement', 12: 'Determined Slash', 10: 'Genesis Ray', 13: '█▓▒░ ???', 14: 'Brilliant Move' };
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
  addRoot(B, g); B.formAnims.push(t => { g.children.forEach((o, i) => { const a = o.userData.a + t * speed; o.position.set(Math.cos(a) * R, Math.sin(t * 1.3 + i) * 0.08, Math.sin(a) * R); o.rotation.x += 0.02; o.rotation.y += 0.03; }); }); return g;
}
function lightWings(B, n, len, c, op = 0.75) {
  const g = new THREE.Group(); const mt = glowMat(c, op, THREE.DoubleSide);
  for (const sd of [-1, 1]) for (let i = 0; i < n; i++) { const w = new THREE.Mesh(geo('lw', () => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.35, 0.12, 1, 0.05); sh.quadraticCurveTo(0.4, -0.08, 0, 0); return new THREE.ShapeGeometry(sh, 8); }), mt); w.scale.set(sd * len * (1 - i * 0.12), len * 0.9, 1); w.rotation.z = 0.5 - i * 0.45; g.add(w); }
  const a = attach(B, B.anchors.back[0] || B.anchors.center, g); B.formAnims.push(t => { g.children.forEach((w, i) => { w.rotation.z = 0.5 - (i % Math.max(1, n)) * 0.45 + Math.sin(t * 2 + i) * 0.06; }); }); return a;
}
function halo(B, r, c, y = 0.35, spin = 1) { const h = new THREE.Mesh(new THREE.TorusGeometry(r, 0.025, 6, 48), glowMat(c, 0.95)); h.rotation.x = Math.PI / 2; const g = new THREE.Group(); g.add(h); g.position.y = y; attach(B, B.anchors.top || B.anchors.head, g); B.formAnims.push(t => { h.rotation.z = t * spin; }); return g; }
function crown(B, c, n = 7) { const g = new THREE.Group(); const mt = glowMat(c, 0.95); for (let i = 0; i < n; i++) { const a = i / n * TAU; const sp = new THREE.Mesh(geo('crw', () => new THREE.ConeGeometry(0.05, 0.32, 4).translate(0, 0.16, 0)), mt); sp.position.set(Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22); sp.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); sp.scale.y = i % 2 ? 0.7 : 1.15; g.add(sp); } g.position.y = 0.1; attach(B, B.anchors.top || B.anchors.head, g); B.formAnims.push(t => { g.rotation.y = t * 0.8; }); return g; }
function backSpikes(B, mk) { (B.anchors.back.length ? B.anchors.back : [B.anchors.center]).forEach((a, i) => attach(B, a, mk(i))); }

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
    case 5: { tint(B, ALL, '#0b0816', 0.88, { e: '#3b1a7a', ei: 0.35 }); tint(B, ['eye', 'glow'], '#b48cff', 0.9, { e: '#9b6bff', ei: 2 }); tint(B, ['accent', 'horn'], '#2a1650', 0.6, { e: '#7b3bff', ei: 0.5 });
      const disk = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.9 * (ult ? 1.25 : 1), 64), new THREE.MeshBasicMaterial({ map: diskTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      disk.rotation.x = -Math.PI / 2 + 0.25; disk.position.y = 1.0; addRoot(B, disk); B.formAnims.push(t => { disk.rotation.z = t * 0.9; });
      if (ult) { const d2 = disk.clone(); d2.rotation.set(0.2, 0, 0); d2.scale.setScalar(0.8); addRoot(B, d2); B.formAnims.push(t => { d2.rotation.z = -t * 1.2; }); const ev = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14), new THREE.MeshBasicMaterial({ color: '#000' })); attach(B, B.anchors.top || B.anchors.head, ev).position.y = 0.5; const rim = sprite('#b48cff', 1.6, 0.8); attach(B, B.anchors.top || B.anchors.head, rim).position.y = 0.5; }
      B.suck = 1; break; }
    case 6: { tint(B, ALL, '#3fd9d2', 0.5, { em: starsTex(), e: '#ffffff', ei: 1.1, op: 0.62 });
      const shm = glowMat('#ff5cf0', 0.85, THREE.DoubleSide), shm2 = glowMat('#3fd9d2', 0.85, THREE.DoubleSide);
      orbiters(B, ult ? 10 : 6, 1.5, i => { const m = new THREE.Mesh(geo('shard', () => new THREE.PlaneGeometry(0.1, 0.5)), i % 2 ? shm : shm2); m.scale.setScalar(U); return m; }, 0.8, 0.4, 1.1);
      if (ult) { const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.05, 6, 48), glowMat('#ff5cf0', 0.8)); ring.position.set(0, 1.3, -1.0); addRoot(B, ring); const inner = new THREE.Mesh(new THREE.CircleGeometry(1.35, 40), new THREE.MeshBasicMaterial({ map: starsTex(), transparent: true, opacity: 0.85 })); inner.position.set(0, 1.3, -1.02); addRoot(B, inner); B.formAnims.push(t => { ring.rotation.z = t; }); }
      break; }
    case 11: { tint(B, ALL, '#141a4a', 0.82, { em: starsTex(), e: '#cfe0ff', ei: 1.3 }); tint(B, ['eye', 'glow'], '#5cc8ff', 0.8, { e: '#5cc8ff', ei: 2 });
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
    case 14: { tint(B, ALL, '#1a2a24', 0.55, { em: checkTex(), e: '#ffffff', ei: 0.55 }); tint(B, ['eye', 'glow'], '#26c2a3', 0.9, { e: '#26c2a3', ei: 2.2 }); tint(B, ['horn', 'accent'], '#eef7f3', 0.6, { e: '#9ff5e1', ei: 0.4 });
      const pcs = ['♞', '♛', '♜', '♝', '♟', '♚'];
      orbiters(B, ult ? 10 : 6, 1.5, i => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glyphTex(pcs[i % 6]), transparent: true })); sp.scale.setScalar(0.42 * U); return sp; }, 0.8, 0.3, 1.2);
      const bd = new THREE.Sprite(new THREE.SpriteMaterial({ map: badgeTex(), transparent: true, depthTest: false })); bd.scale.setScalar(0.5 * U); bd.position.y = 0.55; attach(B, B.anchors.top || B.anchors.head, bd);
      B.formAnims.push(t => { const k = 1 + Math.sin(t * 3) * 0.08; bd.scale.setScalar(0.5 * U * k / B.scale); });
      const bs = new THREE.Mesh(new THREE.CircleGeometry(1.6, 4), new THREE.MeshBasicMaterial({ map: checkTex(), transparent: true, opacity: 0.55, side: THREE.DoubleSide })); bs.rotation.x = -Math.PI / 2; bs.rotation.z = Math.PI / 4; bs.position.y = 0.04; addRoot(B, bs);
      B.formAnims.push(t => { bs.rotation.z = Math.PI / 4 + Math.sin(t * 0.5) * 0.05; });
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
function buildArena(B) {
  const T = themeOf(B), g = new THREE.Group(), anims = [];
  const sky = new THREE.Mesh(new THREE.SphereGeometry(30, 24, 12), new THREE.MeshBasicMaterial({ side: THREE.BackSide, map: canvasTex(8, 256, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, T.sky2); gr.addColorStop(0.5, T.sky1); gr.addColorStop(1, T.sky2); x.fillStyle = gr; x.fillRect(0, 0, w, h); }), fog: false }));
  g.add(sky);
  const top = swirlTex(T.a, T.b, T.c);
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
  return { g, anims, fog: T.fog, T };
}
function envMap(renderer) {
  const pm = new THREE.PMREMGenerator(renderer); const sc = new THREE.Scene();
  sc.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, map: canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#9db4d8'); gr.addColorStop(0.55, '#2c3446'); gr.addColorStop(1, '#0d1018'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) })));
  const t = pm.fromScene(sc, 0.03).texture; pm.dispose(); return t;
}

/* ---------- specials ---------- */
/* each returns its hits as [time in seconds, damage multiplier]; effects are scheduled with ctx.at(time, fn) */
function specialOf(B) {
  const k = B.S.kind; if (k === 'seadragon') return 'seadragon'; /* own move keeps its own water theme through every mutation */
  if (B.form) return 'f' + B.form;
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
    for (let i = 0; i < 8; i++) c.at(0.3 + i * 0.08, () => { const st = new THREE.Mesh(starGeoE(), F('#ffffff', { e: '#ffffff', ei: 1 })); st.scale.setScalar(c.K); c.fx.shoot(c.from, c.to.clone().add(V((Math.random() - .5), (Math.random() - .5), (Math.random() - .5))), 0.45, st, { spin: 8, trail: i % 2 ? '#D62839' : '#5c8aff', ts: 0.2 }); });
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
  f13(c) { const hits = []; for (let i = 0; i < 6; i++) { c.at(i * 0.11, () => { const b = new THREE.Mesh(geo('gb2', () => new THREE.BoxGeometry(1, 1, 1)), i % 3 === 0 ? glowMat('#ff2a6d') : i % 3 === 1 ? glowMat('#05d9e8') : new THREE.MeshBasicMaterial({ color: '#fff' })); b.scale.setScalar(0.18 * c.K); c.fx.shoot(c.from, c.to.clone().add(V((Math.random() - .5), (Math.random() - .5), (Math.random() - .5))), 0.3, b, { spin: 12, hit: () => c.fx.burst(c.to, ['#ff2a6d', '#05d9e8', '#ffffff'], 10, 3) }); c.glitchScreen(); }); hits.push([0.3 + i * 0.11, 0.18]); } return hits; }
};
const starGeoE = () => geo('starE', () => { const r = 0.12, sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.42 : r; i ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } return new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }); });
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

/* ---------- viewer + battle ---------- */
export function createViewer(host, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.environment = envMap(renderer);
  scene.add(new THREE.HemisphereLight('#e6efff', '#30283a', 1.0));
  const key = new THREE.DirectionalLight('#fff6e8', 2.6); key.position.set(3, 7, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -3 }); key.shadow.bias = -0.0006; scene.add(key);
  const rimL = new THREE.DirectionalLight('#9fc4ff', 1.5); rimL.position.set(-4, 3, -5); scene.add(rimL);
  const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 80);
  const ctl = new OrbitControls(cam, renderer.domElement); ctl.enableDamping = true; ctl.enablePan = false; ctl.minDistance = 3; ctl.maxDistance = 16; ctl.maxPolarAngle = Math.PI * 0.52;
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
  const cineEl = document.createElement('div'); cineEl.className = 'ab-cine'; cineEl.innerHTML = '<i class="b1"></i><i class="b2"></i><div class="ct"><small></small><b></b><em></em></div><div class="gr"></div>';
  host.append(hud, modeBar, over, dmgL, flashEl, cineEl, fsBtn);
  let cine = null, ts = 1, disposed = false, foeTok = 0, showTok = 0;
  let mode = opts.mode || 'inspect', me = null, foe = null, arena = null, info = null, running = false, raf = 0, last = 0, T = 0, shakeA = 0, timers = [], wins = 0, round = 1, over_ = false, hudT = 0;
  const statsFrom = (st, lvl = 0) => ({ max: Math.round((260 + st[0] * 3.2) * (1 + lvl * 0.12)), atk: (14 + st[1] * 0.32) * (1 + lvl * 0.1), def: st[2], spd: st[3] });
  function mkFighter(z, inf, form, ult, side) {
    const B = buildBeast(z, inf); applyForm(B, form, ult); scene.add(B.root);
    const st = statsFrom(inf.st || [60, 60, 60, 60], side > 0 ? wins : 0);
    /* shard upgrades: every level adds damage, health and defence; AWAKENING (level 11) evolves the Atomix */
    const up = side < 0 ? Math.min(10, lvl) : 0, aw = side < 0 && lvl >= 11;
    if (up || aw) { st.atk *= 1 + 0.1 * up + (aw ? 0.5 : 0); st.max = Math.round(st.max * (1 + 0.12 * up + (aw ? 0.6 : 0))); st.def *= 1 + 0.05 * up + (aw ? 0.25 : 0); }
    if (aw) {
      /* AWAKENING: the Atomix evolves. New geometry, not just a recolour: a crown, a halo, wings of light, orbiting star shards, rays and a rune circle. */
      B.root.scale.multiplyScalar(1.16);
      tint(B, ['accent', 'horn'], '#ffd76a', 0.85, { metal: 0.9, rough: 0.25, e: '#ffb000', ei: 0.55 });
      tint(B, ['eye', 'glow'], '#fff6c8', 0.95, { e: '#fff1a8', ei: 2.4 });
      tint(B, ['belly'], '#fff0c4', 0.3, { e: '#ffcf4a', ei: 0.2 });
      crown(B, '#ffd76a', 9); halo(B, 0.42, '#ffe7a0', 0.62, 1.2);
      lightWings(B, 5, 1.6, '#ffd98a', 0.22);
      const star = F('#ffe27a', { e: '#ffb000', ei: 1.1, m: 0.6, r: 0.25 });
      orbiters(B, 8, 1.85, i => { const m = new THREE.Mesh(OCT(), star); m.scale.set(0.09, 0.22 + (i % 3) * 0.05, 0.09); return m; }, 0.65, 0.3, 1.35);
      const rays = new THREE.Group(); for (let i = 0; i < 14; i++) { const r = new THREE.Mesh(geo('ray', () => new THREE.PlaneGeometry(0.04, 1.4).translate(0, 0.9, 0)), glowMat('#ffd98a', 0.09, THREE.DoubleSide)); r.rotation.z = i / 14 * TAU; rays.add(r); } rays.position.set(0, 1.3, -0.8); rays.scale.setScalar(1.0); addRoot(B, rays); B.formAnims.push(t => { rays.rotation.z = t * 0.12; });
      const rune = new THREE.Mesh(new THREE.RingGeometry(0.9, 2.1, 48), new THREE.MeshBasicMaterial({ map: runeTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      rune.rotation.x = -Math.PI / 2; rune.position.y = 0.05; addRoot(B, rune); B.formAnims.push(t => { rune.rotation.z = t * 0.35; rune.material.opacity = 0.8 + Math.sin(t * 2) * 0.15; });
      const emb = []; for (let i = 0; i < 18; i++) { const sp = sprite('#ffd76a', 0.16, 0.9); sp.userData.k = Math.random(); sp.userData.a = Math.random() * TAU; sp.userData.r = 0.5 + Math.random() * 1.1; emb.push(sp); addRoot(B, sp); }
      B.formAnims.push(t => { emb.forEach(sp => { const k = (sp.userData.k + t * 0.18) % 1; sp.position.set(Math.cos(sp.userData.a + t * 0.5) * sp.userData.r, 0.1 + k * 2.6, Math.sin(sp.userData.a + t * 0.5) * sp.userData.r); sp.material.opacity = 0.9 * Math.sin(k * Math.PI); }); });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.045, 8, 64), new THREE.MeshBasicMaterial({ color: 0xffd36a, transparent: true, opacity: 0.85, depthWrite: false }));
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.08; B.root.add(ring);
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.03, 8, 64), new THREE.MeshBasicMaterial({ color: 0x7df9ff, transparent: true, opacity: 0.7, depthWrite: false }));
      ring2.rotation.x = Math.PI / 2; ring2.position.y = 0.14; B.root.add(ring2);
      const halo2 = new THREE.Mesh(new THREE.SphereGeometry(1.9, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.09, depthWrite: false, side: THREE.BackSide })); halo2.position.y = 1.2; B.root.add(halo2);
      B.awake = { ring, ring2, halo: halo2 };
    }
    return { B, z, info: inf, side, form, aw, st, hp: st.max, en: 0, ultT: 0, cd: { attack: 0, block: 0, special: 0 }, busy: 0, block: 0, move: null, off: 0, dead: 0, hit: 0, home: V(), rotY: 0, think: 1.5 };
  }
  function dropFighter(f) { if (!f) return; scene.remove(f.B.root); disposeObj(f.B.root); }
  function place() {
    if (mode === 'battle' && foe) { me.home.set(-2.15, 0, 0.25); me.rotY = Math.PI / 2; foe.home.set(2.15, 0, 0.25); foe.rotY = -Math.PI / 2; foe.B.root.visible = true; }
    else { me.home.set(0, 0, 0); me.rotY = 0.45; if (foe) foe.B.root.visible = false; }
    for (const f of [me, foe]) if (f) { f.B.root.position.copy(f.home); f.B.root.rotation.set(0, f.rotY, 0); }
    frame(true);
  }
  function frame(reset) {
    const w = host.clientWidth || 300, h = host.clientHeight || 300, asp = w / h;
    if (mode === 'battle') { const d = Math.max(6.6, 4.1 / (Math.tan(THREE.MathUtils.degToRad(20)) * asp)); if (reset) { cam.position.set(0, 2.5 + d * 0.12, d); ctl.target.set(0, 1.0, 0); } ctl.autoRotate = false; }
    else { if (reset) { cam.position.set(2.3, 1.95, 4.3); ctl.target.set(0, 1.05, 0); } ctl.autoRotate = !(me && isSea(me)); ctl.autoRotateSpeed = 0.9; }
    ctl.update();
  }
  function resize() { const w = host.clientWidth || 300, h = host.clientHeight || 300; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); frame(false); }
  const ro = new ResizeObserver(resize); ro.observe(host);
  function setArena(B) { if (arena) { scene.remove(arena.g); disposeObj(arena.g); } arena = buildArena(B); scene.add(arena.g); scene.fog = new THREE.Fog(arena.fog, 14, 34); }
  function pickFoe() { const pool = []; for (let z = 1; z <= 118; z++) if (z !== me.z) pool.push(z); return pool[Math.floor(Math.random() * pool.length)]; }
  function newFoe() {
    dropFighter(foe); foe = null; if (!opts.infoOf) return;
    const z = pickFoe(), inf = opts.infoOf(z); const forms = [0, 0, 0, 1, 2, 3, 5, 6, 11, 7, 8, 12, 4, 9, 10, 13]; const fm = wins < 2 ? 0 : forms[Math.min(forms.length - 1, Math.floor(Math.random() * Math.min(forms.length, 3 + wins * 2)))];
    const tok = ++foeTok;
    preloadModel(modelKeyFor(z, inf.fam)).then(() => { if (tok !== foeTok || disposed || !me) return; foe = mkFighter(z, inf, fm, false, 1); foe.think = 2.2; if (mode === 'battle') { place(); updHud(true); } else foe.B.root.visible = false; });
  }
  let lvl = 0;
  function show(z, inf, form, ult, lv) { lvl = lv | 0; const tok = ++showTok; clearTimers(); preloadModel(modelKeyFor(z, inf.fam)).then(() => { if (tok === showTok && !disposed) _show(z, inf, form, ult); }); }
  function _show(z, inf, form, ult) {
    cine = null; ts = 1; cineEl.classList.remove('on'); ctl.enabled = true; clearTimers(); fx.clear(); over.hidden = true; over_ = false;
    dropFighter(me); info = inf; me = mkFighter(z, inf, form || 0, false, -1);
    if (ult && mode === 'inspect') { me.ultT = 1e9; me.flawless = true; me.finUsed = false; applyForm(me.B, me.form, true); }
    setArena(me.B);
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
  function flash(c) { flashEl.style.background = c; flashEl.classList.remove('go'); void flashEl.offsetWidth; flashEl.classList.add('go'); }
  function dmgText(f, n, kind) { const p = wPos(f.B.anchors.top || f.B.anchors.center).project(cam); const w = host.clientWidth, h = host.clientHeight; const el = document.createElement('span'); el.className = 'ab-num ' + (kind || ''); el.textContent = kind === 'block' ? 'Blocked ' + n : n; el.style.left = ((p.x + 1) / 2 * w + (Math.random() - .5) * 30) + 'px'; el.style.top = ((1 - p.y) / 2 * h) + 'px'; dmgL.appendChild(el); setTimeout(() => el.remove(), 900); }
  function damage(att, def, mult, isCounter) {
    if (!def || mode !== 'battle' || def.dead || over_) return;
    let d = att.st.atk * mult * (att.ultT > 0 ? 1.45 : 1) * (1 - def.st.def / 320) * (0.9 + Math.random() * 0.2);
    const blocked = def.block > 0; if (blocked) d *= 0.15; else if (def.ultT > 0) def.flawless = false;
    if (blocked && def.counter > 0 && !isCounter) { def.counter = 0; later(0.12, () => { if (!att.dead && !def.dead) { hitSpark(ctxFor(def, att, 1), def.B, wPos(att.B.anchors.center)); damage(def, att, 1.1, true); } }); }
    d = Math.max(1, Math.round(d)); def.hp = Math.max(0, def.hp - d); def.hit = 1;
    def.en = Math.min(100, def.en + (blocked ? 16 : 7)); att.en = Math.min(100, att.en + (blocked ? 3 : mult >= 1 ? 6 : 10 * mult + 4));
    dmgText(def, d, blocked ? 'block' : mult >= 1 ? 'big' : '');
    if (blocked) { fx.burst(wPos(def.B.anchors.center), ['#9fe8ff', '#ffffff'], 12, 2.5); }
    if (def.hp <= 0) ko(def, att);
  }
  function ko(def, att) {
    def.dead = 1; over_ = true; const win = def === foe;
    later(0.2, () => { fx.flash(wPos(def.B.anchors.center), '#ffffff', 0.3, 2.2, 0.5); fx.burst(wPos(def.B.anchors.center), ['#ffffff', def.B.fc], 60, 4); shakeA = 0.35; });
    later(1.3, () => { if (win) { wins++; } over.querySelector('h4').textContent = win ? 'Victory!' : 'Defeated'; over.querySelector('p').textContent = win ? (wins + (wins === 1 ? ' win' : ' wins') + ' in a row. The next opponent is stronger.') : 'Your Atomix fainted after ' + wins + (wins === 1 ? ' win' : ' wins') + '.'; over.querySelector('.ab-next').textContent = win ? 'Next battle' : 'Try again'; over.hidden = false; over.classList.toggle('win', win); });
  }
  function nextRound() { const won = foe && foe.dead; over.hidden = true; over_ = false; if (!won) { wins = 0; round = 1; } else round++; clearTimers(); fx.clear();
    if (me.ultT > 0) { me.ultT = 0; applyForm(me.B, me.form, false); }
    me.hp = me.st.max; me.en = 0; me.dead = 0; me.B.root.rotation.set(0, me.rotY, 0); me.cd = { attack: 0, block: 0, special: 0 }; me.busy = 0;
    newFoe(); place(); updHud(true); }
  over.querySelector('.ab-next').addEventListener('click', nextRound);
  function canAct(f) { return f && !f.dead && !over_ && !cine && f.busy <= 0; }
  function doAttack(att, def) {
    att.busy = 0.55; att.cd.attack = Math.max(0.5, 0.82 - att.st.spd * 0.003); att.move = { k: 'attack', t: 0, d: 0.55 };
    later(0.24, () => { const c = ctxFor(att, def, 1); const p = def && mode === 'battle' ? wPos(def.B.anchors.center) : c.to; hitSpark(c, att.B, p); damage(att, def, 0.55); });
    return 'Attack';
  }
  function doBlock(f) { f.block = 0.9; f.cd.block = 2.0; f.busy = 0.25; const sh = new THREE.Mesh(new THREE.IcosahedronGeometry(1.35, 1), new THREE.MeshStandardMaterial({ color: '#9fe8ff', emissive: '#4fc8ff', emissiveIntensity: 0.8, transparent: true, opacity: 0.28, flatShading: true, depthWrite: false })); const wire = new THREE.LineSegments(new THREE.EdgesGeometry(sh.geometry), new THREE.LineBasicMaterial({ color: '#cff6ff', transparent: true, opacity: 0.85 })); sh.add(wire);
    fx.add(sh, 0.95, (o, k) => { wPos(f.B.anchors.center, o.position); const s = k < 0.15 ? ease(k / 0.15) : k > 0.8 ? 1 - (k - 0.8) / 0.2 : 1; o.scale.setScalar(s * f.B.root.scale.x); o.rotation.y += 0.02; o.material.opacity = 0.28 * s; wire.material.opacity = 0.85 * s; });
    return 'Block'; }
  function doSpecial(att, def, K = 1, label) {
    att.busy = 1.0; att.cd.special = att.ultT > 0 ? 2.5 : 4.5; att.move = { k: 'special', t: 0, d: 1.0 };
    const c = ctxFor(att, def, K); const st = specialOf(att.B); const fn = SPECIAL[st] || SPECIAL.breath;
    const hits = fn(c) || [[0.6, 1]];
    for (const [t, m] of hits) later(t, () => { damage(att, def, m * 2.4 * (K > 1 ? 1.6 : 1)); if (def && mode === 'battle' && !def.dead) { const p = wPos(def.B.anchors.center); if (Math.random() < 0.5) fx.burst(p, ['#ffffff', att.B.fc], 6, 2); } });
    if (def && def === foe && foe.cd.block <= 0 && Math.random() < 0.3 && mode === 'battle') later(0.15, () => { if (canAct(foe)) doBlock(foe); });
    return label;
  }
  function doUlt(f, def) {
    if (mode === 'inspect') { const on = !(f.ultT > 0); f.ultT = on ? 1e9 : 0; transform(f, on); return on ? 'Ultimate mode' : 'Back to normal'; }
    if (f.ultT > 0) return null; if (f.en < 100) return null;
    f.en = 0; f.ultT = 14; transform(f, true); f.busy = 1.2;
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
    for (let i = 0; i < 3; i++) later(0.14 + i * 0.17, () => { const c = ctxFor(att, def, 1.4); const p = def && mode === 'battle' ? wPos(def.B.anchors.center) : c.to; hitSpark(c, att.B, p); fx.ring(V(p.x, 0.05, p.z), att.B.fc, 0.2, 1.2 + i * 0.3, 0.4); damage(att, def, 0.62); });
    return 'Ultimate Combo';
  }
  function doUltBlock(f) { doBlock(f); f.block = 1.5; f.counter = 1.5; f.cd.block = 2.4; return 'Aegis Counter'; }
  const finName = f => FIN_NAME[modelKeyFor(f.z, f.info.fam)] || ('Final ' + f.info.special);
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
      const clean = landed && (f.flawless || demo);
      if (!landed) { dmgText(def, 'Blocked', 'block'); fx.burst(wPos(def.B.anchors.center), ['#9fe8ff', '#ffffff'], 24, 3); toastOut('Finisher blocked'); f.busy = 1.0; return; }
      if (!clean) { /* it connects, but you were hit during this Ultimate, so no cutscene: a heavy strike instead */
        const c = ctxFor(f, def, 1.8); const fn = SPECIAL[specialOf(f.B)] || SPECIAL.breath; const hits = fn(c) || [[0.6, 1]]; for (const [t, m] of hits) later(t, () => damage(f, def, m * 4.2));
        toastOut('Finisher landed. No cutscene: you took damage'); f.busy = 1.6; return; }
      f.move.cut = true; f.move.d = 3.6; f.move.rel = 1.0 + 1.75; startCine(f, def, name, demo);
    });
    return 'Finisher: ' + name;
  }
  let toastCb = null; const toastOut = t => { if (opts.onToast) opts.onToast(t); void toastCb; };
  function startCine(f, def, name, demo) {
    const keep = { p: cam.position.clone(), t: ctl.target.clone() }; const B = f.B;
    const root = B.root.position, dir = V(Math.sin(f.rotY), 0, Math.cos(f.rotY)), side = V(dir.z, 0, -dir.x);
    const hd = () => wPos(B.anchors.head || B.anchors.center), ct = () => wPos(B.anchors.center);
    cine = { t0: T, dur: 4.6, keep, f: (k, t) => {
      const c = ct(), h = hd(), S = Math.max(1, B.size.y * B.root.scale.x);
      let pos, look;
      if (t < 1.0) { const a = smooth(0, 1, t); pos = c.clone().addScaledVector(dir, 3.6 - 1.0 * a).addScaledVector(side, 1.8 - 0.9 * a).add(V(0, -0.2 + 0.7 * a, 0)); look = h.clone().lerp(c, 0.35); }
      else if (t < 1.75) { const a = (t - 1.0) / 0.75, ang = Math.atan2(side.z, side.x) + a * 1.9; const r = 3.4 + S * 0.3; pos = c.clone().add(V(Math.cos(ang) * r * 0.9, 0.5 + a * 0.6, Math.sin(ang) * r * 0.9)); look = h.clone().lerp(c, 0.4); }
      else { const a = smooth(1.75, 3.2, t); const mid = base2(f, def); pos = mid.clone().addScaledVector(side, 5.2 - a * 0.8).add(V(0, 1.1 + a * 0.5, 0)); look = mid.clone().add(V(0, 0.9, 0)); }
      const bl = smooth(0, 0.35, t); cam.position.lerpVectors(keep.p, pos, bl); const tg = V().lerpVectors(keep.t, look, bl); cam.lookAt(tg); } };
    const base2 = (a, b) => (b && mode === 'battle' ? V().lerpVectors(a.B.root.position, b.B.root.position, 0.5) : a.B.root.position.clone().addScaledVector(dir, 1.6));
    host.classList.add('ab-cutting'); cineEl.querySelector('small').textContent = 'ULTIMATE FINISHER · ' + f.info.title; cineEl.querySelector('b').textContent = name; cineEl.querySelector('em').textContent = demo ? 'Demonstration' : 'Perfect timing, no damage taken';
    cineEl.classList.remove('on'); void cineEl.offsetWidth; cineEl.classList.add('on'); hud.hidden = true; ctl.enabled = false; ctl.autoRotate = false; flash(B.fc);
    const tg = def && mode === 'battle' ? def : null; const to = () => tg ? wPos(tg.B.anchors.center) : root.clone().addScaledVector(dir, 3.2).add(V(0, 1, 0));
    /* beat 1 (0 to 1.75): the beast roars, the world bends towards it */
    for (let i = 0; i < 4; i++) later(0.1 + i * 0.4, () => { fx.ring(V(root.x, 0.05, root.z), i % 2 ? '#ffffff' : B.fc, 0.4, 4.5, 0.9); shakeA = Math.max(shakeA, 0.15); });
    later(0.2, () => { fx.pillar(V(root.x, 0, root.z), B.fc, 1.3, 9, 1.8); fx.glow(ct(), B.fc, 1, 5, 1.6, 0.8); });
    for (let i = 0; i < 40; i++) later(i * 0.04, () => { const a = Math.random() * TAU, c = ct(); fx.p({ pos: c.clone().add(V(Math.cos(a) * 2.6, Math.random() * 2 - 0.8, Math.sin(a) * 2.6)), pull: c, c: i % 3 ? B.fc : '#ffffff', life: 0.7, s0: 0.2, s1: 0.02 }); });
    /* beat 2 (1.75): the strike. The special plays at double size and the world slows for the hit */
    later(1.75, () => { const c = ctxFor(f, def, 2.4); const fn = SPECIAL[specialOf(B)] || SPECIAL.breath; fn(c); fx.beam(wPos(B.anchors.mouth), to(), B.fc, 0.5, 0.7); flash('#ffffff'); shakeA = 0.5; });
    later(2.35, () => { const p = to(); explode({ fx, shake: a => { shakeA = Math.max(shakeA, a); } }, p, ['#ffffff', B.fc, '#ffe7a0'], 2.6, 1.4); for (let i = 0; i < 3; i++) fx.ring(V(p.x, 0.06, p.z), i ? B.fc : '#ffffff', 0.3, 7 + i * 2, 0.9 + i * 0.2); fx.pillar(V(p.x, 0, p.z), '#ffffff', 0.8, 12, 0.8); flash('#ffffff'); ts = 0.22; setTimeout(() => { ts = 1; }, 650);
      if (tg) { const amt = Math.round(tg.st.max * 0.55 + f.st.atk * 5); later(0.05, () => rawDamage(f, tg, amt)); } });
    later(3.1, () => { cineEl.classList.add('end'); });
    later(4.4, () => { endCine(); });
  }
  function endCine() { if (!cine) return; cam.position.copy(cine.keep.p); ctl.target.copy(cine.keep.t); ctl.enabled = true; cine = null; ts = 1; cineEl.classList.remove('on', 'end'); host.classList.remove('ab-cutting'); updHud(true); }
  function act(a) {
    if (!me || cine) return null;
    if (a === 'ult') return doUlt(me, foe);
    if (a === 'finisher') return doFinisher(me, foe);
    if (!canAct(me) || me.cd[a] > 0) return null;
    const U = me.ultT > 0;
    if (a === 'attack') return U ? doUltAttack(me, foe) : doAttack(me, foe);
    if (a === 'block') return U ? doUltBlock(me) : doBlock(me);
    if (a === 'special') return doSpecial(me, foe, U ? 1.6 : 1, U ? 'Ultimate ' + me.info.special : true);
    return null;
  }
  function ai(dt) {
    if (mode !== 'battle' || !foe || !canAct(foe) || !me || me.dead || cine) return;
    foe.think -= dt; if (foe.think > 0) return;
    foe.think = 0.9 + Math.random() * 0.9 - Math.min(0.4, wins * 0.05);
    if (foe.en >= 100 && foe.ultT <= 0) { doUlt(foe, me); return; }
    if (foe.cd.special <= 0 && Math.random() < 0.38) { doSpecial(foe, me, 1); return; }
    if (me.move && me.move.k !== 'attack' && foe.cd.block <= 0 && Math.random() < 0.35) { doBlock(foe); return; }
    if (foe.cd.attack <= 0) doAttack(foe, me);
  }
  /* ---- loop ---- */
  const isSea = f => !!(f && f.B && f.B.S && f.B.S.kind === 'seadragon');
  const isStill = f => isSea(f) && !f.move && !(f.hit > 0) && !(f.ultT > 0) && !f.dead && !cine;
  function poseFighter(f, dt) {
    const B = f.B, p = B.pose, mv = f.move;
    p.jaw = 0; p.lunge = 0; p.rear = 0;
    if (mv) { mv.t += dt; const k = mv.t / mv.d;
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
    for (const k in f.cd) f.cd[k] = Math.max(0, f.cd[k] - dt);
    f.busy = Math.max(0, f.busy - dt); f.block = Math.max(0, f.block - dt);
    if (f.ultT > 0 && f.ultT < 1e8) { f.ultT -= dt; if (f.ultT <= 0) { f.ultT = 0; transform(f, false); } }
    if (f.ultT > 0 && Math.random() < 0.5) { const p2 = f.B.root.position; fx.p({ pos: V(p2.x + (Math.random() - .5) * 1.6, 0.1, p2.z + (Math.random() - .5) * 1.6), v: V(0, 1.5 + Math.random(), 0), c: f.B.fc, life: 0.9, s0: 0.18, s1: 0 }); }
    if (f.B.suck && Math.random() < 0.4) { const c = wPos(f.B.anchors.center); const a = Math.random() * TAU; fx.p({ pos: c.clone().add(V(Math.cos(a) * 1.8, (Math.random() - .5) * 1.2, Math.sin(a) * 1.8)), pull: c, c: '#b48cff', life: 0.6, s0: 0.1, s1: 0.02 }); }
  }
  function updHud(force) {
    hud.hidden = mode !== 'battle' || !!cine; modeBar.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.mode === mode));
    if (mode === 'battle' && me && foe) {
      const sides = hud.querySelectorAll('.ab-side');
      [[me, sides[0]], [foe, sides[1]]].forEach(([f, el]) => { el.querySelector('.ab-nm').textContent = (f.aw ? 'Awakened ' : '') + f.info.title + (f.form ? ' · ' + FORMS[f.form].n : '') + (f.ultT > 0 ? ' · ULT' : ''); el.querySelector('.hp i').style.width = (f.hp / f.st.max * 100) + '%'; el.querySelector('.hp span').textContent = Math.ceil(f.hp) + ' / ' + f.st.max; el.querySelector('.en i').style.width = f.en + '%'; el.classList.toggle('full', f.en >= 100); });
      hud.querySelector('.ab-rd').textContent = 'Round ' + round + (wins ? ' · ' + wins + ' win' + (wins > 1 ? 's' : '') : '');
    }
    if (opts.onHud && me) opts.onHud({ mode, cd: { attack: me.cd.attack / 0.82, block: me.cd.block / 2, special: me.cd.special / (me.ultT > 0 ? 2.5 : 4.5) }, energy: me.en, ult: me.ultT > 0, ultReady: mode === 'inspect' || (me.en >= 100 && !(me.ultT > 0)), busy: me.busy > 0 || over_ || !!cine, fin: { on: me.ultT > 0, used: !!me.finUsed, flawless: me.flawless !== false, name: finName(me) }, special: me.info.special });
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
    const sh = shakeA; shakeA = Math.max(0, shakeA - dt * 1.4); const off = V((Math.random() - .5) * sh * 0.3, (Math.random() - .5) * sh * 0.3, 0); cam.position.add(off);
    renderer.render(scene, cam); cam.position.sub(off);
    hudT -= dt; if (hudT <= 0) { hudT = 0.08; updHud(); }
  }
  function start() { if (running) return; running = true; last = 0; loop(); }
  function setMode(m) { if (m === mode) return; endCine(); mode = m; clearTimers(); fx.clear(); over.hidden = true; over_ = false; if (me) { if (me.ultT > 0) { me.ultT = 0; applyForm(me.B, me.form, false); } me.hp = me.st.max; me.en = 0; me.dead = 0; me.move = null; me.off = 0; }
    if (mode === 'battle' && (!foe || foe.dead)) { wins = 0; round = 1; newFoe(); } if (opts.onMode) opts.onMode(mode); place(); updHud(true); }
  modeBar.addEventListener('click', e => { const b = e.target.closest('button'); if (b) setMode(b.dataset.mode); });
  function dispose() { disposed = true; document.removeEventListener('keydown', onKey, true); document.removeEventListener('fullscreenchange', onFsChange); document.removeEventListener('webkitfullscreenchange', onFsChange); if (isFs()) { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) { } } fsTarget().classList.remove('fs-fake'); document.documentElement.classList.remove('atx-fs'); cancelAnimationFrame(raf); running = false; ro.disconnect(); clearTimers(); fx.clear(); dropFighter(me); dropFighter(foe); me = foe = null; if (arena) disposeObj(arena.g); ctl.dispose(); renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss(); host.innerHTML = ''; }
  resize();
  return { show, act, dispose, setMode, mode: () => mode, isUlt: () => !!(me && me.ultT > 0), special: () => me ? specialOf(me.B) : '' };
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
