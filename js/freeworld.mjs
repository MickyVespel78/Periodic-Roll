/* Free World: a singleplayer open world. You are a person with a scroll. The scroll summons your Atomix,
   six regions drop different crystals, bosses guard each region, and treasure is buried where you can't see it.
   All crystals, loot, selling and attuning are decided by the server. */
import * as THREE from './vendor/three.module.min.js';
import { buildBeast, animateBeast } from './atomix-beasts.mjs';
import { applyForm, tickForm, CRYSTAL, preloadFor } from './atomix3d.mjs';

const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
const HARMONY = { c: '#ff7ad9', n: 'Harmony' };
const CR = Object.assign({}, CRYSTAL, { harmony: HARMONY });
const PRICE = { earth: 4000, water: 4000, fire: 7000, ice: 7000, thunder: 10000, light: 12000, dark: 12000, void: 35000, harmony: 120000 };
const WORLD_R = 150, REG_DIST = 82, REG_R = 36, HUB_R = 17;

/* region ids and drop weights match the server. Boss z/form picks a creature that suits the place. */
const REG = [
  { id: 'meadow', name: 'Verdant Meadows', ground: '#5aa84a', sky: '#bfe6ff', fog: '#cfeaff', w: { earth: 45, water: 20, light: 25, thunder: 5, fire: 5 }, boss: { z: 8, form: 0, hpMul: 1.5, atkMul: 0.85, name: 'Meadow Raptor' }, tier: 1 },
  { id: 'ember', name: 'Ember Caldera', ground: '#4a2a22', sky: '#ff9f6a', fog: '#d8764a', w: { fire: 50, earth: 25, thunder: 15, dark: 10 }, boss: { z: 26, form: 1, hpMul: 1.8, atkMul: 0.95, name: 'Caldera Mammoth' }, tier: 2 },
  { id: 'storm', name: 'Stormspire Peaks', ground: '#6b7585', sky: '#7f93b8', fog: '#8a9bbd', w: { thunder: 45, ice: 20, light: 20, water: 10, void: 5 }, boss: { z: 58, form: 2, hpMul: 2.1, atkMul: 1.05, name: 'Storm Qilin' }, tier: 3 },
  { id: 'marsh', name: 'Gloom Marsh', ground: '#34304a', sky: '#4c3f6e', fog: '#463a66', w: { dark: 45, water: 25, earth: 15, void: 15 }, boss: { z: 104, form: 3, hpMul: 2.3, atkMul: 1.1, name: 'Marsh Wraith' }, tier: 3 },
  { id: 'frost', name: 'Frozen Reach', ground: '#cfe9f5', sky: '#d9f1ff', fog: '#e3f4ff', w: { ice: 45, water: 25, light: 20, thunder: 10 }, boss: { z: 2, form: 4, hpMul: 2.7, atkMul: 1.2, name: 'Glacier Tortoise' }, tier: 4 },
  { id: 'rift', name: 'Void Rift', ground: '#1b1030', sky: '#21103f', fog: '#2a1450', w: { void: 40, dark: 30, thunder: 15, fire: 10, light: 5 }, boss: { z: 92, form: 5, hpMul: 3.3, atkMul: 1.35, name: 'Rift Hydra' }, tier: 5 },
];
REG.forEach((r, i) => { const a = -Math.PI / 2 + i * TAU / 6; r.x = Math.cos(a) * REG_DIST; r.z = Math.sin(a) * REG_DIST; r.i = i; });
const WILD = { id: 'wild', name: 'The Wilds', sky: '#8fb8d8', fog: '#a9c8e0' };
const HUB = { id: 'hub', name: 'Camp', sky: '#9fd4ff', fog: '#bfe3ff' };

function hash(a) { a = Math.imul(a ^ a >>> 16, 0x45d9f3b); a = Math.imul(a ^ a >>> 16, 0x45d9f3b); return ((a ^ a >>> 16) >>> 0) / 4294967296; }
function spotPos(day, ri, i) { const a = hash(day * 977 + ri * 131 + i * 17 + 1) * TAU, r = 8 + hash(day * 313 + ri * 71 + i * 29 + 7) * 20, c = REG[ri]; return [c.x + Math.cos(a) * r, c.z + Math.sin(a) * r]; }
const rnd = (a, b) => a + Math.random() * (b - a);
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = n => (window.PRGame && PRGame.fmt ? PRGame.fmt(n) : String(n));

let W = null;   // the running world

export function openWorld() { if (W) return; W = makeWorld(); }

function call(act, body) {
  return PRAuth.call(act, body).then(res => { try { PRGame.apply(res); } catch (e) { } if (res.FW) { window.PRFW = res.FW; window.PRFWAt = Date.now(); } return res; });
}

function makeWorld() {
  const root = document.createElement('div'); root.id = 'fwRoot'; root.className = 'fw';
  root.innerHTML = '<canvas class="fw-cv"></canvas>'
    + '<div class="fw-hud"><div class="fw-top"><div class="fw-reg"><b id="fwRegN">Camp</b><small id="fwRegS"></small></div><div class="fw-chips" id="fwChips"></div>'
    + '<div class="fw-btns"><button type="button" class="gbtn" id="fwScrollB">Scroll <kbd>Q</kbd></button><button type="button" class="gbtn" id="fwBagB">Bag <kbd>B</kbd></button><button type="button" class="gbtn" id="fwExit">Leave</button></div></div>'
    + '<canvas class="fw-map" id="fwMap" width="150" height="150"></canvas><div class="fw-sense" id="fwSense" hidden><i></i><span></span></div>'
    + '<div class="fw-prompt" id="fwPrompt" hidden></div><div class="fw-keys"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> move · <kbd>Shift</kbd> run · drag to look · <kbd>E</kbd> interact · <kbd>Q</kbd> scroll</div><div class="fw-toast" id="fwToast" hidden></div></div>'
    + '<div class="fw-modal" id="fwModal" hidden></div><div class="fw-load" id="fwLoad">Entering the Free World…</div>';
  document.body.appendChild(root); document.body.classList.add('fw-open');
  const $ = id => root.querySelector('#' + id);
  const cv = root.querySelector('.fw-cv');
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  const scene = new THREE.Scene(); scene.background = new THREE.Color(HUB.sky); scene.fog = new THREE.Fog(HUB.fog, 40, 190);
  const cam = new THREE.PerspectiveCamera(65, 1, 0.1, 400);
  scene.add(new THREE.HemisphereLight('#ffffff', '#6a7a8a', 1.05));
  const sun = new THREE.DirectionalLight('#fff2d8', 1.6); sun.position.set(40, 70, 20); scene.add(sun);

  const mats = {}; const mat = (c, o) => { const k = c + JSON.stringify(o || {}); return mats[k] || (mats[k] = new THREE.MeshStandardMaterial(Object.assign({ color: c, flatShading: true, roughness: 0.85, metalness: 0.05 }, o || {}))); };
  const glow = (c, i = 1.4) => mat(c, { emissive: c, emissiveIntensity: i, roughness: 0.4 });
  const G = { box: new THREE.BoxGeometry(1, 1, 1), cone: new THREE.ConeGeometry(1, 1, 6), cyl: new THREE.CylinderGeometry(1, 1, 1, 7), oct: new THREE.OctahedronGeometry(1, 0), dod: new THREE.DodecahedronGeometry(1, 0), ico: new THREE.IcosahedronGeometry(1, 0), sph: new THREE.SphereGeometry(1, 10, 8), disc: new THREE.CircleGeometry(1, 40) };
  const mesh = (g, m, p, s, r) => { const o = new THREE.Mesh(G[g], m); if (p) o.position.set(p[0], p[1], p[2]); if (s) (typeof s === 'number') ? o.scale.setScalar(s) : o.scale.set(s[0], s[1], s[2]); if (r) o.rotation.set(r[0], r[1], r[2]); return o; };

  /* ---------- ground and regions ---------- */
  const ground = mesh('disc', mat('#7fa76a'), [0, 0, 0], WORLD_R + 20, [-Math.PI / 2, 0, 0]); scene.add(ground);
  const hubDisc = mesh('disc', mat('#b9b2a2'), [0, 0.04, 0], HUB_R, [-Math.PI / 2, 0, 0]); scene.add(hubDisc);
  REG.forEach(r => { const d = mesh('disc', mat(r.ground), [r.x, 0.03, r.z], REG_R, [-Math.PI / 2, 0, 0]); scene.add(d); const ring = mesh('disc', mat(r.ground), [r.x, 0.02, r.z], REG_R + 6, [-Math.PI / 2, 0, 0]); ring.material = mat(r.ground, { transparent: true, opacity: 0.45 }); scene.add(ring); });

  const anim = [];  // things that move every frame
  function scatter(r, n, fn, minR = 5, maxR = REG_R - 2) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, d = minR + Math.sqrt(Math.random()) * (maxR - minR); fn(r.x + Math.cos(a) * d, r.z + Math.sin(a) * d, i); } }
  function tree(x, z, c1, c2, s) { const g = new THREE.Group(); g.add(mesh('cyl', mat('#6b4a2c'), [0, 0.9 * s, 0], [0.18 * s, 1.8 * s, 0.18 * s])); g.add(mesh('cone', mat(c1), [0, 2.4 * s, 0], [1.1 * s, 2.2 * s, 1.1 * s])); g.add(mesh('cone', mat(c2), [0, 3.4 * s, 0], [0.8 * s, 1.7 * s, 0.8 * s])); g.position.set(x, 0, z); g.rotation.y = Math.random() * TAU; scene.add(g); }
  function rock(x, z, c, s) { const m = mesh('dod', mat(c), [x, s * 0.5, z], [s, s * rnd(0.6, 1.1), s * rnd(0.8, 1.2)], [rnd(0, 3), rnd(0, 3), 0]); scene.add(m); }
  function crystalProp(x, z, c, s) { const g = new THREE.Group(); for (let k = 0; k < 3; k++) g.add(mesh('oct', glow(c, 1.1), [rnd(-0.5, 0.5) * s, s * 0.9, rnd(-0.5, 0.5) * s], [0.25 * s, rnd(0.9, 1.6) * s, 0.25 * s], [rnd(-0.3, 0.3), 0, rnd(-0.3, 0.3)])); g.position.set(x, 0, z); scene.add(g); anim.push(t => { g.rotation.y = t * 0.2; }); }
  REG.forEach(r => {
    if (r.id === 'meadow') { scatter(r, 34, (x, z) => tree(x, z, '#3f8f3a', '#56b04a', rnd(0.8, 1.5))); scatter(r, 40, (x, z) => { const f = mesh('sph', glow(['#ffd24a', '#ff7aa8', '#fff'][Math.floor(Math.random() * 3)], 0.5), [x, 0.25, z], 0.18); scene.add(f); }); scatter(r, 12, (x, z) => rock(x, z, '#8a8f86', rnd(0.5, 1.2))); }
    if (r.id === 'ember') { scatter(r, 30, (x, z) => rock(x, z, '#2a1a18', rnd(0.8, 2.2))); scatter(r, 9, (x, z) => { const l = mesh('disc', glow('#ff5a1a', 1.6), [x, 0.07, z], rnd(1.5, 3.5), [-Math.PI / 2, 0, 0]); scene.add(l); anim.push(t => { l.material.emissiveIntensity = 1.2 + Math.sin(t * 2 + x) * 0.5; }); }, 8, REG_R - 3); scatter(r, 8, (x, z) => crystalProp(x, z, '#ff7a2a', rnd(1, 2))); }
    if (r.id === 'storm') { scatter(r, 22, (x, z) => { const h = rnd(4, 11); const s = mesh('cone', mat('#5a6478'), [x, h / 2, z], [rnd(1, 2.2), h, rnd(1, 2.2)]); scene.add(s); const tip = mesh('oct', glow('#ffe14a', 1.6), [x, h + 0.2, z], 0.35); scene.add(tip); anim.push(t => { tip.material.emissiveIntensity = 1 + Math.max(0, Math.sin(t * 3 + x * 2)) * 1.6; }); }); scatter(r, 16, (x, z) => rock(x, z, '#7b8496', rnd(0.6, 1.6))); }
    if (r.id === 'marsh') { scatter(r, 26, (x, z) => { const g = new THREE.Group(); g.add(mesh('cyl', mat('#2a2438'), [0, 1.3, 0], [0.14, 2.6, 0.14])); g.add(mesh('cyl', mat('#2a2438'), [0.4, 2.2, 0], [0.07, 1.4, 0.07], [0, 0, -0.9])); g.position.set(x, 0, z); scene.add(g); }); scatter(r, 18, (x, z) => { const m = mesh('sph', glow('#a56bff', 1.3), [x, 0.5, z], rnd(0.2, 0.45)); scene.add(m); anim.push(t => { m.position.y = 0.6 + Math.sin(t * 1.2 + x) * 0.25; }); }); scatter(r, 6, (x, z) => { const p = mesh('disc', mat('#1b4a4a', { transparent: true, opacity: 0.85 }), [x, 0.06, z], rnd(2, 4), [-Math.PI / 2, 0, 0]); scene.add(p); }); }
    if (r.id === 'frost') { scatter(r, 20, (x, z) => tree(x, z, '#e8f6ff', '#cfe9f5', rnd(0.8, 1.4))); scatter(r, 18, (x, z) => crystalProp(x, z, '#9fe8ff', rnd(0.8, 2.2))); scatter(r, 10, (x, z) => rock(x, z, '#e3f1f8', rnd(0.6, 1.4))); }
    if (r.id === 'rift') { scatter(r, 18, (x, z) => { const m = mesh('dod', mat('#2a1a44'), [x, rnd(1, 4), z], rnd(0.6, 1.6), [rnd(0, 3), rnd(0, 3), 0]); scene.add(m); const y0 = m.position.y; anim.push(t => { m.position.y = y0 + Math.sin(t + x) * 0.4; m.rotation.y = t * 0.3; }); }); scatter(r, 14, (x, z) => crystalProp(x, z, '#b44aff', rnd(1, 2.4))); }
  });
  /* camp: fire, stall, merchant, signposts */
  const fire = new THREE.Group(); fire.add(mesh('cyl', mat('#5a4030'), [0, 0.12, 0], [0.9, 0.24, 0.9])); const flame = mesh('cone', glow('#ff9a2a', 1.8), [0, 0.7, 0], [0.45, 1.1, 0.45]); fire.add(flame); fire.position.set(-5, 0, 4); scene.add(fire);
  const fl = new THREE.PointLight('#ff9a4a', 1.6, 18); fl.position.set(-5, 1.4, 4); scene.add(fl); anim.push(t => { flame.scale.y = 1 + Math.sin(t * 9) * 0.12; fl.intensity = 1.5 + Math.sin(t * 11) * 0.25; });
  const stall = new THREE.Group(); stall.add(mesh('box', mat('#8a5a34'), [0, 0.6, 0], [3, 1.2, 1.2])); stall.add(mesh('box', mat('#c23a3a'), [0, 2.4, 0.2], [3.4, 0.2, 1.8], [0.25, 0, 0])); [-1.4, 1.4].forEach(x => stall.add(mesh('cyl', mat('#6b4a2c'), [x, 1.2, -0.5], [0.08, 2.4, 0.08]))); CRY_ORDER().forEach((k, i) => stall.add(mesh('oct', glow(CR[k].c, 1), [-1.2 + i * 0.34, 1.45, 0.1], 0.14)));
  stall.position.set(6, 0, -5); stall.rotation.y = -0.5; scene.add(stall);
  const merchant = human({ tunic: '#d8a238', hat: '#7a2a2a' }); merchant.g.position.set(4.6, 0, -3.4); merchant.g.rotation.y = -0.4 + Math.PI; scene.add(merchant.g);
  REG.forEach(r => { const a = Math.atan2(r.z, r.x), x = Math.cos(a) * 12.5, z = Math.sin(a) * 12.5; const p = new THREE.Group(); p.add(mesh('cyl', mat('#6b4a2c'), [0, 1, 0], [0.08, 2, 0.08])); p.add(mesh('box', glow(r.ground === '#cfe9f5' ? '#9fe8ff' : r.ground, 0.4), [0, 1.9, 0], [1.3, 0.4, 0.08])); p.position.set(x, 0, z); p.rotation.y = -a + Math.PI / 2; scene.add(p); });
  function CRY_ORDER() { return ['earth', 'water', 'fire', 'ice', 'thunder', 'light', 'dark', 'void']; }

  /* beacons over each boss sigil so you can see where to go */
  const bosses = [];
  REG.forEach(r => {
    const g = new THREE.Group(); g.position.set(r.x, 0, r.z);
    g.add(mesh('disc', glow(r.id === 'frost' ? '#6fc7ff' : r.id === 'meadow' ? '#7dff6a' : r.id === 'ember' ? '#ff6a2a' : r.id === 'storm' ? '#ffe14a' : r.id === 'marsh' ? '#a56bff' : '#ff4ad9', 0.9), [0, 0.09, 0], 5, [-Math.PI / 2, 0, 0]));
    const beam = mesh('cyl', mat('#ffffff', { transparent: true, opacity: 0.16, emissive: '#ffffff', emissiveIntensity: 0.6 }), [0, 30, 0], [1.6, 60, 1.6]); g.add(beam);
    scene.add(g); bosses.push({ r, g, B: null, left: 0 });
  });

  /* ---------- people and beasts ---------- */
  function human(o = {}) {
    const g = new THREE.Group(), sk = mat('#e8b98a'), tun = mat(o.tunic || '#2fa39a'), pn = mat('#3a3f66'), hr = mat(o.hat || '#4a2f20');
    const legs = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.13, 0.78, 0); p.add(mesh('box', pn, [0, -0.36, 0], [0.2, 0.74, 0.22])); g.add(p); return p; });
    const torso = mesh('box', tun, [0, 1.12, 0], [0.55, 0.64, 0.3]); g.add(torso);
    g.add(mesh('box', mat('#e8d9a8'), [0, 0.86, 0], [0.58, 0.1, 0.32]));
    g.add(mesh('ico', sk, [0, 1.68, 0], 0.24)); g.add(mesh('sph', hr, [0, 1.76, -0.03], [0.27, 0.2, 0.27]));
    const arms = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.37, 1.38, 0); p.add(mesh('box', tun, [0, -0.28, 0], [0.15, 0.58, 0.16])); p.add(mesh('box', sk, [0, -0.6, 0], [0.13, 0.13, 0.14])); g.add(p); return p; });
    const scroll = new THREE.Group(); scroll.add(mesh('cyl', mat('#f1e4be'), [0, 0, 0], [0.07, 0.42, 0.07], [0, 0, Math.PI / 2])); [-1, 1].forEach(s => scroll.add(mesh('cyl', glow('#c23a3a', 0.5), [s * 0.22, 0, 0], [0.09, 0.06, 0.09], [0, 0, Math.PI / 2])));
    scroll.position.set(0.02, -0.55, 0.12); arms[1].add(scroll); scroll.visible = !o.hat;
    return { g, legs, arms, scroll, torso };
  }
  const pl = human(); pl.g.position.set(0, 0, 8); scene.add(pl.g);
  const you = { pos: pl.g.position, vel: V(0, 0, 0), face: 0, walk: 0, wt: 0 };
  const state = { yaw: 0, pitch: 0.42, dist: 8, keys: new Set(), active: true, fighting: false, modal: null, T: 0, comp: null, sel: null, bag: {}, region: HUB, nearest: null, lastBeast: 0 };

  /* particles */
  const parts = [];
  function burst(p, c, n = 14, sp = 3, up = 2) { for (let i = 0; i < n; i++) { const m = mesh('oct', glow(c, 1.6), [p.x, p.y, p.z], rnd(0.05, 0.12)); m.userData.v = V(rnd(-1, 1) * sp, rnd(0.2, 1) * up + 0.8, rnd(-1, 1) * sp); m.userData.l = rnd(0.5, 1.1); m.userData.l0 = m.userData.l; scene.add(m); parts.push(m); } }
  function ringFx(p, c, big = 4) { const m = mesh('disc', glow(c, 1.4), [p.x, p.y + 0.06, p.z], 0.2, [-Math.PI / 2, 0, 0]); m.material = m.material.clone(); m.material.transparent = true; m.userData.ring = big; m.userData.l = 0.8; m.userData.l0 = 0.8; scene.add(m); parts.push(m); }

  /* ---------- the companion ---------- */
  async function summon(z, form) {
    const A = window.PRAtomix; if (!A || !A.unlocked(z)) return;
    const inf = A.infoOf(z);
    try { await preloadFor(z, inf); } catch (e) { }
    if (!W) return;
    if (state.comp) { scene.remove(state.comp.B.root); state.comp = null; }
    const B = buildBeast(z, inf); applyForm(B, form || 0, false);
    B.root.scale.setScalar(0.46); const p = pl.g.position;
    B.root.position.set(p.x - 1.6, 0, p.z - 1.2); scene.add(B.root);
    B.pose = B.pose || {}; state.comp = { B, z, form: form || 0, pos: B.root.position, rot: 0, walk: 0, wt: 0 };
    state.sel = { z, form: form || 0 };
    try { localStorage.setItem('periodic-roll-summon', JSON.stringify(state.sel)); } catch (e) { }
    burst(V(p.x, 1, p.z - 1.2), '#fff6c0', 26, 3, 3); ringFx(V(B.root.position.x, 0, B.root.position.z), '#fff6c0', 4);
    say(A.SIG[z - 1][0] + ' answers the scroll.');
  }

  /* ---------- boss beasts ---------- */
  async function loadBosses() {
    for (const b of bosses) {
      const bs = b.r.boss, A = window.PRAtomix; if (!A) continue; const inf = A.infoOf(bs.z);
      try { await preloadFor(bs.z, inf); } catch (e) { }
      if (!W) return;
      const B = buildBeast(bs.z, inf); applyForm(B, bs.form, false); B.root.scale.setScalar(0.85); B.root.rotation.y = Math.atan2(-b.r.x, -b.r.z); b.g.add(B.root); b.B = B;
    }
  }

  /* ---------- HUD ---------- */
  const hint = $('fwPrompt'), toastEl = $('fwToast');
  let toastT = 0;
  function say(t, ms = 3200) { toastEl.textContent = t; toastEl.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { toastEl.hidden = true; }, ms); }
  function chips() { const fw = window.PRFW; $('fwChips').innerHTML = fw ? Object.keys(CR).filter(k => (fw.cr[k] || 0) > 0).map(k => '<span class="fw-chip" style="--cc:' + CR[k].c + '"><i></i>' + (fw.cr[k]) + '</span>').join('') || '<span class="fw-chip none">No crystals yet</span>' : ''; }
  window.addEventListener('pr-fw', chips);
  function bossLeft(r) { const fw = window.PRFW; if (!fw || !fw.boss[r.id]) return 0; return Math.max(0, fw.boss[r.id] - (Date.now() - (window.PRFWAt || Date.now()))); }

  /* ---------- modals ---------- */
  const modal = $('fwModal');
  function openModal(html, onClick) { state.modal = true; state.keys.clear(); modal.innerHTML = '<div class="fw-card">' + html + '</div>'; modal.hidden = false; modal._h = onClick; }
  function closeModal() { state.modal = null; modal.hidden = true; modal.innerHTML = ''; modal._h = null; }
  modal.addEventListener('click', e => { if (e.target === modal) { closeModal(); return; } if (e.target.closest('[data-x]')) { closeModal(); return; } if (modal._h) modal._h(e); });
  const crystalIcon = k => '<span class="fw-gem" style="--cc:' + CR[k].c + '"></span>';
  const lootHtml = (loot) => { const bits = Object.keys(loot.cr || {}).map(k => '<span class="fw-loot" style="--cc:' + CR[k].c + '">' + crystalIcon(k) + (loot.cr[k]) + ' ' + CR[k].n + '</span>'); if (loot.shards) bits.push('<span class="fw-loot">' + fmt(loot.shards) + ' shards</span>'); return bits.join('') || '<span class="fw-loot">Nothing this time</span>'; };

  function bagModal() {
    const fw = window.PRFW || { cr: {} }, own = Object.keys(CR).filter(k => (fw.cr[k] || 0) > 0);
    openModal('<div class="sec-head"><h2>Crystal shop</h2><button type="button" class="gbtn" data-x>Close</button></div><p class="info">Shards: <b>' + fmt(PRGame.shards()) + '</b>. Sell crystals here, or keep them to attune your Atomix with the scroll.</p>'
      + (own.length ? own.map(k => '<div class="fw-row">' + crystalIcon(k) + '<div><b>' + CR[k].n + ' crystal</b><small>' + (fw.cr[k]) + ' owned · ' + fmt(PRICE[k]) + ' shards each</small></div><button type="button" class="gbtn" data-sell="' + k + '" data-n="1">Sell 1</button><button type="button" class="gbtn" data-sell="' + k + '" data-n="' + fw.cr[k] + '">Sell all</button></div>').join('') : '<p class="info">You have no crystals. Beat a boss or dig for treasure.</p>')
      + '<p class="info" id="fwMsg" role="status"></p>', e => {
      const b = e.target.closest('[data-sell]'); if (!b || b.disabled) return; b.disabled = true;
      call('fwsell', { type: b.dataset.sell, n: +b.dataset.n }).then(r => { chips(); bagModal(); const m = modal.querySelector('#fwMsg'); if (m) m.textContent = 'Sold for ' + fmt(r.sold) + ' shards.'; }, er => { b.disabled = false; const m = modal.querySelector('#fwMsg'); if (m) m.textContent = er.message; });
    });
  }

  let scrollSel = null, scrollTab = 'summon', scrollQ = '';
  function scrollModal() {
    const A = window.PRAtomix, list = []; for (let z = 1; z <= 118; z++) if (A.unlocked(z)) list.push(z);
    if (!scrollSel) scrollSel = state.sel ? { z: state.sel.z, form: state.sel.form } : (list[0] ? { z: list[0], form: 0 } : null);
    const q = scrollQ.toLowerCase(), shown = list.filter(z => !q || A.SIG[z - 1][0].toLowerCase().includes(q) || String(z) === q || PRGame.SYM[z - 1].toLowerCase() === q);
    let h = '<div class="sec-head"><h2>Your scroll</h2><button type="button" class="gbtn" data-x>Close</button></div>';
    if (!list.length) { openModal(h + '<p class="info">The scroll is blank. Get a mutation on any element to unlock its Atomix, then come back.</p>'); return; }
    h += '<div class="q-tabs"><button type="button" class="gbtn' + (scrollTab === 'summon' ? ' on' : '') + '" data-tab="summon">Summon</button><button type="button" class="gbtn' + (scrollTab === 'attune' ? ' on' : '') + '" data-tab="attune">Attune crystals</button></div>';
    h += '<input class="pf-search" id="fwQ" placeholder="Search your Atomix…" value="' + esc(scrollQ) + '" maxlength="16"><div class="fw-grid">' + shown.map(z => '<button type="button" class="fw-ax' + (scrollSel && scrollSel.z === z ? ' on' : '') + '" data-z="' + z + '" style="--gc:' + A.FAM[A.famOf(z)].c + '"><b>' + PRGame.SYM[z - 1] + '</b><small>' + esc(A.SIG[z - 1][0]) + '</small></button>').join('') + '</div>';
    if (scrollSel) {
      const z = scrollSel.z, forms = A.formsOf(z), fm = scrollSel.form; if (forms.indexOf(fm) < 0) scrollSel.form = 0;
      h += '<h3 class="set-h">' + esc(A.SIG[z - 1][0]) + '</h3><div class="fw-forms">' + forms.map(m => '<button type="button" class="af' + (m === scrollSel.form ? ' on' : '') + '" data-f="' + m + '" style="--mc:' + (A.MUT_COL[m] || '#8b6cff') + '">' + (m ? A.mname(m) : 'Base') + '</button>').join('') + '</div>';
      const at = A.attunedOf(z, scrollSel.form);
      if (scrollTab === 'summon') {
        h += '<p class="info">' + (at ? 'Attuned: <b style="color:' + CR[at].c + '">' + CR[at].n + ' crystal</b> (+25% damage).' : 'No crystal attuned to this form.') + '</p><button type="button" class="buy" data-summon="1">Summon ' + (scrollSel.form ? A.mname(scrollSel.form) + ' ' : '') + 'form</button>';
      } else {
        const fw = window.PRFW || { cr: {} }, hm = fw.cr.harmony || 0;
        h += '<p class="info">' + (at ? 'Currently attuned to <b style="color:' + CR[at].c + '">' + CR[at].n + '</b>. Attuning again replaces it.' : 'Pick a crystal to attune. It uses up one crystal, adds +25% damage and gives every hit that element\'s touch.') + '</p>';
        if (scrollSel.form) h += '<p class="info warn">A mutation can only hold a crystal if it can coexist with it. That takes a <b style="color:' + HARMONY.c + '">Harmony Crystal</b> (you have ' + hm + '), used up with the crystal.</p>';
        const own = Object.keys(CRYSTAL).filter(k => (fw.cr[k] || 0) > 0);
        h += own.length ? '<div class="fw-chips big">' + own.map(k => '<button type="button" class="fw-chip pick" data-att="' + k + '" style="--cc:' + CR[k].c + '"><i></i>' + CR[k].n + ' ×' + fw.cr[k] + '</button>').join('') + '</div>' : '<p class="info">You have no element crystals.</p>';
      }
    }
    h += '<p class="info" id="fwMsg" role="status"></p>';
    openModal(h, e => {
      const t = e.target.closest('[data-tab]'); if (t) { scrollTab = t.dataset.tab; scrollModal(); return; }
      const a = e.target.closest('.fw-ax'); if (a) { scrollSel = { z: +a.dataset.z, form: 0 }; scrollModal(); return; }
      const f = e.target.closest('[data-f]'); if (f) { scrollSel.form = +f.dataset.f; scrollModal(); return; }
      if (e.target.closest('[data-summon]')) { const s = scrollSel; closeModal(); summon(s.z, s.form); return; }
      const at = e.target.closest('[data-att]'); if (at) {
        const fw = window.PRFW || { cr: {} }, m = modal.querySelector('#fwMsg');
        if (scrollSel.form && !(fw.cr.harmony > 0)) { m.textContent = 'Unable to attune: the ' + CR[at.dataset.att].n + ' crystal can\'t coexist with the ' + A.mname(scrollSel.form) + ' form without a Harmony Crystal.'; return; }
        at.disabled = true; call('fwattune', { z: scrollSel.z, form: scrollSel.form, type: at.dataset.att }).then(() => { chips(); scrollModal(); const m2 = modal.querySelector('#fwMsg'); if (m2) m2.textContent = 'Attuned.'; if (state.comp && state.comp.z === scrollSel.z && state.comp.form === scrollSel.form) summon(scrollSel.z, scrollSel.form); }, er => { at.disabled = false; m.textContent = er.message; });
      }
    });
    const q2 = modal.querySelector('#fwQ'); if (q2) q2.addEventListener('input', () => { scrollQ = q2.value; const pos = q2.selectionStart; scrollModal(); const n = modal.querySelector('#fwQ'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } });
  }

  /* ---------- interaction ---------- */
  function nearest() {
    const p = you.pos; let best = null, bd = 1e9;
    const cand = (kind, x, z, r, label, data) => { const d = Math.hypot(p.x - x, p.z - z); if (d < r && d < bd) { bd = d; best = { kind, label, data, d }; } };
    cand('shop', 5.2, -4, 3.6, 'Open the crystal shop');
    const fw = window.PRFW;
    bosses.forEach(b => { const l = bossLeft(b.r); cand('boss', b.r.x, b.r.z, 6, l > 0 ? b.r.boss.name + ' is recovering (' + Math.ceil(l / 1000) + 's)' : 'Challenge the ' + b.r.boss.name, b); });
    if (fw) REG.forEach((r, ri) => { for (let i = 0; i < 5; i++) { if (fw.dug.indexOf(fw.day + ':' + r.id + ':' + i) >= 0) continue; const [x, z] = spotPos(fw.day, ri, i); cand('dig', x, z, 2.1, 'Dig here', { r, i }); } });
    return best;
  }
  function interact() {
    if (state.modal || state.fighting) return; const n = state.nearest; if (!n) return;
    if (n.kind === 'shop') bagModal();
    else if (n.kind === 'dig') dig(n.data);
    else if (n.kind === 'boss') fightBoss(n.data);
  }
  function dig(d) {
    if (state.digging) return; state.digging = true; say('Digging…', 900);
    burst(V(you.pos.x, 0.2, you.pos.z + 0.4), '#a88a5a', 18, 2.2, 2);
    setTimeout(() => call('fwdig', { region: d.r.id, i: d.i }).then(r => {
      state.digging = false; chips(); const p = you.pos; burst(V(p.x, 0.5, p.z + 0.6), '#fff6c0', 24, 3, 3.5);
      openModal('<div class="sec-head"><h2>Treasure!</h2></div><div class="fw-lootrow">' + lootHtml(r.loot) + '</div><button type="button" class="buy" data-x>Nice</button>');
    }, er => { state.digging = false; say(er.message); }), 900);
  }
  function fightBoss(b) {
    if (bossLeft(b.r) > 0) { say(b.r.boss.name + ' is still recovering.'); return; }
    if (!state.comp) { say('Summon an Atomix first. Open your scroll with Q.'); scrollModal(); return; }
    const A = window.PRAtomix, cmp = state.comp;
    call('fwboss', { phase: 'start', region: b.r.id }).then(() => {
      state.fighting = true; state.keys.clear(); root.classList.add('hide');
      A.fight({ z: cmp.z, form: cmp.form, boss: Object.assign({}, b.r.boss), onEnd: (win, fled) => {
        state.fighting = false; root.classList.remove('hide'); last = performance.now();
        call('fwboss', { phase: 'end', region: b.r.id, win: !!win && !fled }).then(r => {
          chips();
          if (r.loot) { openModal('<div class="sec-head"><h2>Victory</h2></div><p class="info">The ' + esc(b.r.boss.name) + ' drops:</p><div class="fw-lootrow">' + lootHtml(r.loot) + '</div><button type="button" class="buy" data-x>Take it</button>'); burst(V(you.pos.x, 1, you.pos.z), '#fff6c0', 30, 3.5, 4); }
          else say(win ? 'That fight could not be counted.' : 'You retreat. The boss will wait.');
        }, er => say(er.message));
      } });
    }, er => say(er.message));
  }

  /* ---------- input ---------- */
  const down = e => {
    if (!W) return; const k = e.key.toLowerCase(); if (state.fighting) return;
    const tag = document.activeElement && document.activeElement.tagName; if (tag === 'INPUT') { if (k === 'escape') document.activeElement.blur(); return; }
    if (k === 'escape') { if (state.modal) closeModal(); else exit(); e.preventDefault(); return; }
    if (state.modal) return;
    if (k === 'e') { interact(); return; }
    if (k === 'q') { scrollModal(); return; }
    if (k === 'b') { bagModal(); return; }
    if ('wasd'.includes(k) && k.length === 1) { state.keys.add(k); e.preventDefault(); }
    if (k === 'shift') state.keys.add('shift');
  };
  const up = e => { const k = e.key.toLowerCase(); state.keys.delete(k); };
  const blur = () => state.keys.clear();
  window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur);
  let drag = null;
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drag) return; const s = (window.PRSettings ? PRSettings.get('sens') : 1) * 0.005; state.yaw -= (e.clientX - drag.x) * s; state.pitch = Math.max(0.08, Math.min(1.25, state.pitch + (e.clientY - drag.y) * s)); drag.x = e.clientX; drag.y = e.clientY; });
  cv.addEventListener('pointerup', () => { drag = null; });
  cv.addEventListener('wheel', e => { e.preventDefault(); state.dist = Math.max(3.5, Math.min(16, state.dist + e.deltaY * 0.01 * (window.PRSettings ? PRSettings.get('sens') : 1))); }, { passive: false });
  $('fwScrollB').addEventListener('click', scrollModal); $('fwBagB').addEventListener('click', bagModal); $('fwExit').addEventListener('click', exit);

  /* ---------- main loop ---------- */
  let raf = 0, last = performance.now();
  const mapCv = $('fwMap'), mctx = mapCv.getContext('2d');
  function drawMap() {
    const c = mctx, s = 150, k = (s / 2 - 8) / (REG_DIST + REG_R); c.clearRect(0, 0, s, s);
    c.save(); c.beginPath(); c.arc(s / 2, s / 2, s / 2 - 2, 0, TAU); c.clip(); c.fillStyle = 'rgba(8,12,28,.72)'; c.fillRect(0, 0, s, s);
    c.fillStyle = '#b9b2a2'; c.beginPath(); c.arc(s / 2, s / 2, HUB_R * k, 0, TAU); c.fill();
    REG.forEach(r => { c.fillStyle = r.ground; c.beginPath(); c.arc(s / 2 + r.x * k, s / 2 + r.z * k, REG_R * k, 0, TAU); c.fill(); c.fillStyle = bossLeft(r) > 0 ? '#555' : '#fff'; c.beginPath(); c.arc(s / 2 + r.x * k, s / 2 + r.z * k, 3, 0, TAU); c.fill(); });
    c.translate(s / 2 + you.pos.x * k, s / 2 + you.pos.z * k); c.rotate(-state.yaw + Math.PI); c.fillStyle = '#ffd24a'; c.beginPath(); c.moveTo(0, -6); c.lineTo(4.5, 5); c.lineTo(-4.5, 5); c.closePath(); c.fill(); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(s / 2, s / 2, s / 2 - 2, 0, TAU); c.stroke();
  }
  const tmpA = new THREE.Color(), tmpB = new THREE.Color();
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (state.fighting) { last = now; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now; state.T += dt; const T = state.T;
    const w = innerWidth, h = innerHeight; if (cv.width !== Math.floor(w * renderer.getPixelRatio()) || cv.height !== Math.floor(h * renderer.getPixelRatio())) { renderer.setSize(w, h, false); cam.aspect = w / h; }
    const wf = window.PRSettings ? PRSettings.get('wfov') : 65; if (cam.fov !== wf) { cam.fov = wf; } cam.updateProjectionMatrix();
    /* move */
    let mx = 0, mz = 0; const K = state.keys;
    if (!state.modal) { if (K.has('w')) mz += 1; if (K.has('s')) mz -= 1; if (K.has('d')) mx += 1; if (K.has('a')) mx -= 1; }
    const fwd = V(-Math.sin(state.yaw), 0, -Math.cos(state.yaw)), rgt = V(Math.cos(state.yaw), 0, -Math.sin(state.yaw));
    const dir = V().addScaledVector(fwd, mz).addScaledVector(rgt, mx); const moving = dir.lengthSq() > 0;
    const sp = moving ? (K.has('shift') ? 9 : 5.2) : 0;
    if (moving) { dir.normalize(); you.face = Math.atan2(dir.x, dir.z); }
    you.vel.lerp(dir.multiplyScalar(sp), 1 - Math.exp(-dt * 12)); you.pos.addScaledVector(you.vel, dt);
    const dd = Math.hypot(you.pos.x, you.pos.z); if (dd > WORLD_R) { you.pos.x *= WORLD_R / dd; you.pos.z *= WORLD_R / dd; }
    const spd = you.vel.length(); you.walk += (Math.min(1, spd / 5) - you.walk) * Math.min(1, dt * 10); you.wt += dt * (4 + spd * 1.2);
    let dy = you.face - pl.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); pl.g.rotation.y += dy * Math.min(1, dt * 12);
    const sw = Math.sin(you.wt) * 0.75 * you.walk; pl.legs[0].rotation.x = sw; pl.legs[1].rotation.x = -sw; pl.arms[0].rotation.x = -sw * 0.8; pl.arms[1].rotation.x = sw * 0.8 - 0.1;
    pl.torso.position.y = 1.12 + Math.abs(Math.sin(you.wt)) * 0.04 * you.walk;
    /* companion */
    const c = state.comp;
    if (c) {
      const side = V(Math.cos(pl.g.rotation.y), 0, -Math.sin(pl.g.rotation.y)), back = V(-Math.sin(pl.g.rotation.y), 0, -Math.cos(pl.g.rotation.y));
      const tgt = V(you.pos.x, 0, you.pos.z).addScaledVector(side, -1.7).addScaledVector(back, -(-1.3));
      const to = tgt.sub(c.pos); to.y = 0; const dist = to.length(), cs = Math.min(dist * 3.2, 9);
      if (dist > 0.06) { to.normalize(); c.pos.addScaledVector(to, Math.min(dist, cs * dt)); let ry = Math.atan2(to.x, to.z) - c.B.root.rotation.y; ry = Math.atan2(Math.sin(ry), Math.cos(ry)); if (dist > 0.4) c.B.root.rotation.y += ry * Math.min(1, dt * 7); }
      else { let ry = pl.g.rotation.y - c.B.root.rotation.y; ry = Math.atan2(Math.sin(ry), Math.cos(ry)); c.B.root.rotation.y += ry * Math.min(1, dt * 3); }
      c.walk += (Math.min(1, cs / 4) * (dist > 0.3 ? 1 : 0) - c.walk) * Math.min(1, dt * 8); c.wt += dt * (3 + cs * 0.9);
      c.B.pose = c.B.pose || {}; c.B.pose.walk = c.walk; c.B.pose.wt = c.wt;
      animateBeast(c.B, T, dt); tickForm(c.B, T);
    }
    bosses.forEach(b => { if (!b.B) return; const l = bossLeft(b.r); b.B.root.visible = l <= 0; if (l <= 0) { b.B.pose = b.B.pose || {}; animateBeast(b.B, T + b.r.i, dt); tickForm(b.B, T); } });
    /* region, sky */
    let reg = HUB, bd = 1e9; const dh = Math.hypot(you.pos.x, you.pos.z); if (dh > HUB_R + 4) { REG.forEach(r => { const d = Math.hypot(you.pos.x - r.x, you.pos.z - r.z); if (d < bd) { bd = d; reg = d < REG_R + 5 ? r : null; } }); if (reg === null) reg = WILD; }
    if (state.region !== reg) { state.region = reg; $('fwRegN').textContent = reg.name; $('fwRegS').textContent = reg.w ? 'Drops: ' + Object.keys(reg.w).sort((a, b) => reg.w[b] - reg.w[a]).slice(0, 3).map(k => CR[k].n + ' ' + reg.w[k] + '%').join(' · ') : reg.id === 'hub' ? 'Shop and safe ground' : 'Nothing lives out here'; }
    tmpA.set(reg.sky); scene.background.lerp(tmpA, Math.min(1, dt * 2)); tmpB.set(reg.fog); scene.fog.color.lerp(tmpB, Math.min(1, dt * 2));
    /* camera */
    const cp = V(Math.sin(state.yaw) * Math.cos(state.pitch), Math.sin(state.pitch), Math.cos(state.yaw) * Math.cos(state.pitch)).multiplyScalar(state.dist);
    cam.position.set(you.pos.x + cp.x, Math.max(0.6, you.pos.y + 1.5 + cp.y), you.pos.z + cp.z); cam.lookAt(you.pos.x, you.pos.y + 1.4, you.pos.z);
    /* fx + props */
    anim.forEach(f => f(T));
    for (let i = parts.length - 1; i >= 0; i--) { const m = parts[i], u = m.userData; u.l -= dt; if (u.l <= 0) { scene.remove(m); parts.splice(i, 1); continue; } const a = u.l / u.l0; if (u.ring) { m.scale.setScalar(0.2 + (1 - a) * u.ring); m.material.opacity = a; } else { u.v.y -= 7 * dt; m.position.addScaledVector(u.v, dt); m.scale.setScalar(Math.max(0.01, m.scale.x * (0.2 + a) / (0.2 + a + dt))); } }
    merchant.g.rotation.y = -0.4 + Math.PI + Math.sin(T * 0.7) * 0.15;
    /* nearest thing to interact with, and the treasure sense */
    state.nearest = state.modal ? null : nearest();
    if (state.nearest) { hint.hidden = false; hint.innerHTML = '<kbd>E</kbd> ' + esc(state.nearest.label); } else hint.hidden = true;
    const fw = window.PRFW, sense = $('fwSense');
    if (fw && reg.w) {
      let best = 1e9; REG.forEach((r, ri) => { if (r !== reg) return; for (let i = 0; i < 5; i++) { if (fw.dug.indexOf(fw.day + ':' + r.id + ':' + i) >= 0) continue; const [x, z] = spotPos(fw.day, ri, i), d = Math.hypot(you.pos.x - x, you.pos.z - z); if (d < best) best = d; if (d < 12 && Math.random() < dt * 5) burst(V(x + rnd(-0.6, 0.6), 0.2, z + rnd(-0.6, 0.6)), '#fff0a0', 1, 0.2, 0.6); } });
      sense.hidden = false; const lv = best < 4 ? 'hot' : best < 12 ? 'warm' : best < 26 ? 'cool' : best < 1e8 ? 'cold' : 'all found'; sense.className = 'fw-sense ' + lv; sense.querySelector('span').textContent = best > 1e8 ? 'Treasure sense: every spot here is dug today' : 'Treasure sense: ' + lv; sense.querySelector('i').style.animationDuration = Math.max(0.3, Math.min(2.4, best / 10)) + 's';
    } else sense.hidden = true;
    drawMap(); renderer.render(scene, cam);
  }

  function exit() {
    cancelAnimationFrame(raf); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); window.removeEventListener('pr-fw', chips);
    scene.traverse(o => { if (o.geometry && !Object.values(G).includes(o.geometry)) o.geometry.dispose && o.geometry.dispose(); });
    renderer.dispose(); root.remove(); document.body.classList.remove('fw-open'); W = null;
  }

  /* start: load the account's world state, then bring in the beasts */
  call('state').then(() => {
    chips(); $('fwLoad').remove(); raf = requestAnimationFrame(loop);
    say('Welcome to the Free World. Open your scroll with Q to summon an Atomix.', 5000);
    let sv = null; try { sv = JSON.parse(localStorage.getItem('periodic-roll-summon') || 'null'); } catch (e) { }
    if (sv && window.PRAtomix && PRAtomix.unlocked(sv.z)) summon(sv.z, sv.form);
    loadBosses();
  }, er => { $('fwLoad').textContent = er.message || 'Could not load.'; setTimeout(exit, 1800); });
  const api = { exit, you, state, REG, spotPos };
  if (location.hash === '#fwdebug') window.PRFWDebug = api;
  return api;
}
