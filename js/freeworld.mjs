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
const WORLD_R = 330, REG_DIST = 190, REG_R = 72, HUB_R = 28, ARENA_R = 52;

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
function spotPos(day, ri, i) { const a = hash(day * 977 + ri * 131 + i * 17 + 1) * TAU, r = 10 + hash(day * 313 + ri * 71 + i * 29 + 7) * 46, c = REG[ri]; return [c.x + Math.cos(a) * r, c.z + Math.sin(a) * r]; }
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
    + '<div class="fw-prompt" id="fwPrompt" hidden></div><div class="fw-keys"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> move · <kbd>Shift</kbd> run · <kbd>Space</kbd> jump · <kbd>E</kbd> interact · <kbd>Q</kbd> scroll</div><div class="fw-toast" id="fwToast" hidden></div></div>'
    + '<div class="fw-hp"><div class="fw-hpb"><i id="fwHpI"></i></div><span id="fwHpT"></span></div>'
    + '<div class="fw-boss" id="fwBoss" hidden><b id="fwBossN"></b><div class="fw-bossb"><i id="fwBossI"></i></div><small id="fwBossS"></small></div>'
    + '<div class="fw-pet" id="fwPet" hidden><b id="fwPetN"></b><div class="fw-hpb"><i id="fwPetI"></i></div><small id="fwPetT"></small></div>'
    + '<div class="fw-abil" id="fwAbil" hidden><button type="button" data-k="atk"><b>Auto</b><span>Strike</span><i></i></button><button type="button" data-k="spc"><b>Auto</b><span>Special</span><i></i></button><button type="button" data-k="mut" hidden><b>Auto</b><span>Mutation</span><i></i></button></div>'
    + '<div class="fw-nums" id="fwNums"></div><div class="fw-vig" id="fwVig"></div><div class="fw-dead" id="fwDead" hidden>Knocked out</div>'
    + '<div class="fw-modal" id="fwModal" hidden></div><div class="fw-load" id="fwLoad">Entering the Free World…</div>';
  document.body.appendChild(root); document.body.classList.add('fw-open');
  const $ = id => root.querySelector('#' + id);
  const cv = root.querySelector('.fw-cv');
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  const scene = new THREE.Scene(); scene.background = new THREE.Color(HUB.sky); scene.fog = new THREE.Fog(HUB.fog, 70, 430);
  const cam = new THREE.PerspectiveCamera(65, 1, 0.1, 900);
  scene.add(new THREE.HemisphereLight('#ffffff', '#6a7a8a', 1.05));
  const sun = new THREE.DirectionalLight('#fff2d8', 1.6); sun.position.set(40, 70, 20); scene.add(sun);

  const mats = {}; const mat = (c, o) => { const k = c + JSON.stringify(o || {}); return mats[k] || (mats[k] = new THREE.MeshStandardMaterial(Object.assign({ color: c, flatShading: true, roughness: 0.85, metalness: 0.05 }, o || {}))); };
  const glow = (c, i = 1.4) => mat(c, { emissive: c, emissiveIntensity: i, roughness: 0.4 });
  const G = { box: new THREE.BoxGeometry(1, 1, 1), cone: new THREE.ConeGeometry(1, 1, 6), cyl: new THREE.CylinderGeometry(1, 1, 1, 7), oct: new THREE.OctahedronGeometry(1, 0), dod: new THREE.DodecahedronGeometry(1, 0), ico: new THREE.IcosahedronGeometry(1, 0), sph: new THREE.SphereGeometry(1, 10, 8), disc: new THREE.CircleGeometry(1, 40) };
  const mesh = (g, m, p, s, r) => { const o = new THREE.Mesh(G[g], m); if (p) o.position.set(p[0], p[1], p[2]); if (s) (typeof s === 'number') ? o.scale.setScalar(s) : o.scale.set(s[0], s[1], s[2]); if (r) o.rotation.set(r[0], r[1], r[2]); return o; };

  /* ---------- terrain: rolling hills, flat camp and boss arenas, paths between ---------- */
  G.ring = new THREE.RingGeometry(0.94, 1, 72); G.arc = new THREE.TorusGeometry(1, 0.07, 5, 18, Math.PI * 0.85); G.tor = new THREE.TorusGeometry(1, 0.1, 8, 36); G.cylo = new THREE.CylinderGeometry(1, 1, 1, 56, 1, true);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), pick = a => a[Math.floor(Math.random() * a.length)];
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const wob = (x, z) => Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.017 - 0.4) * 0.5 + Math.sin(x * 0.047 + z * 0.039) * 0.28 + Math.sin(z * 0.083 - x * 0.061 + 2) * 0.14;
  function heightAt(x, z) {
    let k = sstep(HUB_R + 2, HUB_R + 24, Math.hypot(x, z));
    for (const r of REG) k = Math.min(k, sstep(ARENA_R + 4, ARENA_R + 28, Math.hypot(x - r.x, z - r.z)));
    const d = Math.hypot(x, z), rim = sstep(WORLD_R - 22, WORLD_R + 25, d) * 36;
    return wob(x, z) * 9 * k + rim * (0.65 + 0.35 * Math.sin(x * 0.07) * Math.cos(z * 0.06));
  }
  const GL = { meadow: '#7dff6a', ember: '#ff6a2a', storm: '#ffe14a', marsh: '#a56bff', frost: '#6fc7ff', rift: '#ff4ad9' };
  const tc = new THREE.Color();
  {
    const TS = (WORLD_R + 75) * 2, SEG = 220, tg = new THREE.PlaneGeometry(TS, TS, SEG, SEG); tg.rotateX(-Math.PI / 2);
    const pos = tg.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color(), c2 = new THREE.Color(), wild = new THREE.Color('#78a864'), hubc = new THREE.Color('#bcae8e'), pathc = new THREE.Color('#cdb98c'), rimc = new THREE.Color('#5b6270');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i); pos.setY(i, heightAt(x, z));
      c.copy(wild).offsetHSL(0, 0, (hash(Math.floor(x * 0.6) * 7919 + Math.floor(z * 0.6)) - 0.5) * 0.08 + wob(x * 3, z * 3) * 0.03);
      for (const r of REG) { const d = Math.hypot(x - r.x, z - r.z), w = 1 - sstep(REG_R - 16, REG_R + 10, d); if (w > 0) { c.lerp(c2.set(r.ground).offsetHSL(0, 0, (hash(Math.floor(x * 0.6) * 31 + Math.floor(z * 0.6) * 7) - 0.5) * 0.06), w); } }
      const dh = Math.hypot(x, z); c.lerp(hubc, 1 - sstep(HUB_R - 4, HUB_R + 5, dh));
      for (const r of REG) { const L2 = r.x * r.x + r.z * r.z, t = clamp((x * r.x + z * r.z) / L2, 0, 1); if (t < 0.1 || t > 0.88) continue; const d = Math.hypot(x - r.x * t, z - r.z * t), w = (1 - sstep(2.3, 4.4 + wob(x * 2, z * 2) * 1.6, d)) * 0.85; if (w > 0) c.lerp(pathc, w); }
      c.lerp(rimc, sstep(WORLD_R - 15, WORLD_R + 22, dh));
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); tg.computeVertexNormals();
    scene.add(new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.96 })));
  }

  /* ---------- instanced scenery: thousands of props in a handful of draw calls ---------- */
  const batches = {};
  function put(gk, gl, x, y, z, sx, sy, sz, ry, col, rx, rz) { const k = gk + (gl ? 'g' : ''); (batches[k] || (batches[k] = { gk, gl, a: [] })).a.push([x, y, z, sx, sy, sz, ry || 0, col, rx || 0, rz || 0]); }
  function flush() {
    const d = new THREE.Object3D();
    for (const k in batches) {
      const b = batches[k], m = b.gl ? new THREE.MeshBasicMaterial({ color: '#ffffff' }) : new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: 0.9 });
      const im = new THREE.InstancedMesh(G[b.gk], m, b.a.length);
      b.a.forEach((p, i) => { d.position.set(p[0], p[1], p[2]); d.scale.set(p[3], p[4], p[5]); d.rotation.set(p[8], p[6], p[9]); d.updateMatrix(); im.setMatrixAt(i, d.matrix); tc.set(p[7]); if (!b.gl) tc.offsetHSL(0, 0, (Math.random() - 0.5) * 0.08); im.setColorAt(i, tc); });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.frustumCulled = false; scene.add(im);
    }
  }
  const anim = [];  // things that move every frame
  function sc(r, n, fn, minR = ARENA_R + 4, maxR = REG_R + 10) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, d = minR + Math.sqrt(Math.random()) * (maxR - minR), x = r.x + Math.cos(a) * d, z = r.z + Math.sin(a) * d, dh = Math.hypot(x, z); if (dh < HUB_R + 8 || dh > WORLD_R - 8) continue; fn(x, heightAt(x, z), z, d); } }
  const pine = (x, y, z, s, a, b) => { put('cyl', 0, x, y + s, z, 0.2 * s, 2 * s, 0.2 * s, 0, '#6b4a2c'); put('cone', 0, x, y + 3 * s, z, 1.7 * s, 2.8 * s, 1.7 * s, rnd(0, 3), a); put('cone', 0, x, y + 4.5 * s, z, 1.2 * s, 2.2 * s, 1.2 * s, rnd(0, 3), b); put('cone', 0, x, y + 5.7 * s, z, 0.72 * s, 1.6 * s, 0.72 * s, rnd(0, 3), b); };
  const oak = (x, y, z, s, a) => { put('cyl', 0, x, y + 1.2 * s, z, 0.28 * s, 2.4 * s, 0.28 * s, 0, '#6b4a2c'); put('ico', 0, x, y + 3.4 * s, z, 1.9 * s, 1.5 * s, 1.9 * s, rnd(0, 3), a); put('ico', 0, x + 0.9 * s, y + 3 * s, z + 0.4 * s, 1.2 * s, s, 1.2 * s, rnd(0, 3), a); put('ico', 0, x - 0.8 * s, y + 3.1 * s, z - 0.5 * s, 1.1 * s, s, 1.1 * s, rnd(0, 3), a); };
  const dead = (x, y, z, s, c) => { put('cyl', 0, x, y + 1.6 * s, z, 0.2 * s, 3.2 * s, 0.2 * s, 0, c); for (let k = 0; k < 3; k++) { const a = rnd(0, TAU); put('cyl', 0, x + Math.cos(a) * 0.55 * s, y + (2.2 + k * 0.45) * s, z + Math.sin(a) * 0.55 * s, 0.08 * s, 1.6 * s, 0.08 * s, a, c, 0, (k % 2 ? 1 : -1) * rnd(0.7, 1.1)); } };
  const rock = (x, y, z, s, c) => put('dod', 0, x, y + s * 0.4, z, s, s * rnd(0.6, 1.1), s * rnd(0.8, 1.2), rnd(0, 3), c, rnd(0, 0.5), rnd(0, 0.5));
  const crys = (x, y, z, s, c) => { for (let k = 0; k < 3; k++) put('oct', 1, x + rnd(-0.5, 0.5) * s, y + s * 0.9, z + rnd(-0.5, 0.5) * s, 0.3 * s, rnd(1, 1.9) * s, 0.3 * s, rnd(0, 3), c, rnd(-0.25, 0.25), rnd(-0.25, 0.25)); };
  const grass = (x, y, z, cs) => { for (let k = 0; k < 3; k++) put('cone', 0, x + rnd(-0.4, 0.4), y + 0.35, z + rnd(-0.4, 0.4), 0.12, rnd(0.6, 1.1), 0.12, 0, pick(cs)); };
  function drift(r, n, col, sz, up, h, area) { const g = new THREE.BufferGeometry(), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const an = Math.random() * TAU, d = Math.sqrt(Math.random()) * area; a[i * 3] = r.x + Math.cos(an) * d; a[i * 3 + 1] = Math.random() * h; a[i * 3 + 2] = r.z + Math.sin(an) * d; } g.setAttribute('position', new THREE.BufferAttribute(a, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ color: col, size: sz, transparent: true, opacity: 0.85, depthWrite: false })); p.frustumCulled = false; scene.add(p); anim.push((t, dt) => { for (let i = 0; i < n; i++) { let y = a[i * 3 + 1] + up * dt; if (y > h) y -= h; else if (y < 0) y += h; a[i * 3 + 1] = y; a[i * 3] += Math.sin(t * 0.7 + i) * 0.4 * dt; } g.attributes.position.needsUpdate = true; }); }
  const floaters = [];
  function floater(x, y, z, s, c, gl) { const m = mesh('dod', gl ? glow(c, 0.9) : mat(c), [x, y, z], [s, s * rnd(0.7, 1.2), s], [rnd(0, 3), rnd(0, 3), 0]); scene.add(m); floaters.push([m, y, rnd(0, 6), rnd(0.3, 0.8)]); }
  anim.push(t => floaters.forEach(f => { f[0].position.y = f[1] + Math.sin(t * f[3] + f[2]) * 0.9; f[0].rotation.y += 0.004; }));

  REG.forEach(r => {
    const id = r.id, ang = Math.atan2(r.z, r.x), ox = Math.cos(ang), oz = Math.sin(ang);
    if (id === 'meadow') {
      sc(r, 80, (x, y, z) => oak(x, y, z, rnd(0.8, 1.7), pick(['#3f8f3a', '#4aa044', '#5db04e', '#6fb85a'])));
      sc(r, 26, (x, y, z) => pine(x, y, z, rnd(0.8, 1.3), '#2f7a3a', '#3e9a48'));
      sc(r, 330, (x, y, z) => grass(x, y, z, ['#6cc45a', '#4fa845', '#8ad66a']), 8, REG_R + 12);
      sc(r, 150, (x, y, z) => { put('cyl', 0, x, y + 0.25, z, 0.03, 0.5, 0.03, 0, '#3f8f3a'); put('ico', 1, x, y + 0.58, z, 0.15, 0.15, 0.15, 0, pick(['#ffd24a', '#ff7aa8', '#ffffff', '#b58bff'])); }, 8, REG_R + 12);
      sc(r, 30, (x, y, z) => rock(x, y, z, rnd(0.7, 2.2), pick(['#8a8f86', '#9a9a90', '#7d8278'])));
      sc(r, 5, (x, y, z) => { put('box', 0, x, y + 1.4, z, 1.6, 2.8, 1.6, rnd(0, 3), '#8d8a80'); put('box', 0, x + 4, y + 1.4, z, 1.6, 2.8, 1.6, 0, '#8d8a80'); put('box', 0, x + 2, y + 3.1, z, 7, 0.9, 1.7, 0, '#9a968a'); }, 62, 80);
    }
    if (id === 'ember') {
      sc(r, 90, (x, y, z) => rock(x, y, z, rnd(0.8, 2.8), pick(['#2a1a18', '#3a2420', '#1d1210', '#4a2c22'])));
      sc(r, 36, (x, y, z) => dead(x, y, z, rnd(0.8, 1.5), '#26181a'));
      sc(r, 18, (x, y, z) => { const h = rnd(3, 10); put('cone', 0, x, y + h / 2, z, rnd(0.9, 1.7), h, rnd(0.9, 1.7), 0, '#2a1a18'); put('cone', 1, x, y + h + 0.3, z, 0.55, 1.1, 0.55, 0, '#ff6a2a'); });
      for (let i = 0; i < 11; i++) { const a = rnd(0, TAU), d = rnd(18, 52), s = rnd(2, 5.5), m = mesh('disc', mat('#ff5a1a', { emissive: '#ff5a1a', emissiveIntensity: 1.5 }), [r.x + Math.cos(a) * d, 0.07, r.z + Math.sin(a) * d], s, [-Math.PI / 2, 0, 0]); scene.add(m); const ph = rnd(0, 6); anim.push(t => { m.material.emissiveIntensity = 1.3 + Math.sin(t * 1.6 + ph) * 0.35; }); }
      for (let i = 0; i < 3; i++) { const a = ang + (i - 1) * 0.5, d = REG_R + 20, x = r.x + Math.cos(a) * d, z = r.z + Math.sin(a) * d; put('cone', 0, x, heightAt(x, z) + 16, z, 26, 32, 26, 0, '#2c1b18'); put('cone', 1, x, heightAt(x, z) + 31, z, 8, 5, 8, 0, '#ff6a2a'); }
      drift(r, 260, '#ff8a3a', 0.9, 2.2, 36, REG_R + 10);
    }
    if (id === 'storm') {
      sc(r, 52, (x, y, z) => { const h = rnd(5, 19), w = rnd(1.2, 3.2); put('cone', 0, x, y + h / 2, z, w, h, w, rnd(0, 3), pick(['#5a6478', '#6b7585', '#4f586c'])); if (Math.random() < 0.4) put('oct', 1, x, y + h + 0.5, z, 0.5, 1.2, 0.5, 0, '#ffe14a'); });
      sc(r, 30, (x, y, z) => rock(x, y, z, rnd(0.8, 2.4), '#6b7585'));
      sc(r, 14, (x, y, z) => floater(x, y + rnd(8, 20), z, rnd(1.5, 4), '#58627a', false));
      sc(r, 10, (x, y, z) => { put('cyl', 0, x, y + 3, z, 0.5, 6, 0.5, 0, '#454d5e'); put('oct', 1, x, y + 6.6, z, 0.8, 1.3, 0.8, 0, '#ffe14a'); }, 58, 80);
      const bolt = new THREE.Mesh(G.cyl, new THREE.MeshBasicMaterial({ color: '#fff7b0' })); bolt.scale.set(0.35, 70, 0.35); bolt.visible = false; scene.add(bolt);
      const fl = new THREE.PointLight('#cfe0ff', 0, 140); scene.add(fl); let nt = 2, bt = 0;
      anim.push((t, dt) => { nt -= dt; if (nt <= 0) { nt = rnd(2.4, 5); bt = 0.22; const a = rnd(0, TAU), d = rnd(15, 70); bolt.position.set(r.x + Math.cos(a) * d, 35, r.z + Math.sin(a) * d); bolt.rotation.z = rnd(-0.12, 0.12); fl.position.set(bolt.position.x, 30, bolt.position.z); } bt = Math.max(0, bt - dt); bolt.visible = bt > 0; fl.intensity = bt > 0 ? 5 + Math.random() * 3 : 0; });
    }
    if (id === 'marsh') {
      sc(r, 60, (x, y, z) => dead(x, y, z, rnd(0.9, 1.9), '#2a2438'));
      sc(r, 110, (x, y, z) => { const c = pick(['#7dffb0', '#a56bff', '#4ad9ff']); put('cyl', 0, x, y + 0.35, z, 0.07, 0.7, 0.07, 0, '#cfc8e0'); put('ico', 1, x, y + 0.8, z, 0.3, 0.2, 0.3, 0, c); });
      sc(r, 360, (x, y, z) => grass(x, y, z, ['#3b4a55', '#2f3f4a', '#4c5a66']), 8, REG_R + 12);
      sc(r, 24, (x, y, z) => rock(x, y, z, rnd(0.8, 2), '#3a3550'));
      for (let i = 0; i < 9; i++) { const a = rnd(0, TAU), d = rnd(60, 80), x = r.x + Math.cos(a) * d, z = r.z + Math.sin(a) * d, m = mesh('disc', mat('#1e3a3a', { transparent: true, opacity: 0.85, roughness: 0.15 }), [x, heightAt(x, z) + 0.3, z], rnd(3, 7), [-Math.PI / 2, 0, 0]); scene.add(m); }
      const wisps = []; for (let i = 0; i < 26; i++) { const a = rnd(0, TAU), d = rnd(10, 76), m = mesh('sph', glow(pick(['#7dffd0', '#c7a6ff']), 1.6), [r.x + Math.cos(a) * d, 1.8, r.z + Math.sin(a) * d], rnd(0.22, 0.4)); scene.add(m); wisps.push([m, a, d, rnd(0, 6)]); }
      anim.push(t => wisps.forEach(w => { w[0].position.set(r.x + Math.cos(w[1] + t * 0.05) * w[2] + Math.sin(t + w[3]) * 2, 1.6 + Math.sin(t * 1.3 + w[3]) * 0.8, r.z + Math.sin(w[1] + t * 0.05) * w[2] + Math.cos(t * 0.9 + w[3]) * 2); }));
    }
    if (id === 'frost') {
      sc(r, 85, (x, y, z) => pine(x, y, z, rnd(0.8, 1.5), pick(['#e8f6ff', '#d4ecf8']), '#f4fbff'));
      sc(r, 40, (x, y, z) => crys(x, y, z, rnd(1, 3), pick(['#9fe8ff', '#7dd0ff', '#c4f2ff'])));
      sc(r, 44, (x, y, z) => put('sph', 0, x, y + 0.2, z, rnd(1.4, 3.5), rnd(0.5, 1), rnd(1.4, 3.5), 0, '#f4fbff'));
      sc(r, 24, (x, y, z) => rock(x, y, z, rnd(0.8, 2.2), '#b8cde0'));
      { const x = r.x + ox * 66, z = r.z + oz * 66; scene.add(mesh('disc', mat('#9fe8ff', { transparent: true, opacity: 0.7, roughness: 0.1, metalness: 0.3 }), [x, heightAt(x, z) + 0.4, z], 13, [-Math.PI / 2, 0, 0])); }
      drift(r, 320, '#ffffff', 0.55, -2.4, 40, REG_R + 10);
    }
    if (id === 'rift') {
      sc(r, 38, (x, y, z) => floater(x, y + rnd(2, 12), z, rnd(0.8, 2.6), '#2a1a44', false));
      sc(r, 20, (x, y, z) => floater(x, y + rnd(4, 16), z, rnd(0.4, 1.1), '#ff4ad9', true));
      sc(r, 70, (x, y, z) => crys(x, y, z, rnd(1, 3.2), pick(['#b44aff', '#ff4ad9', '#7a4aff'])));
      sc(r, 40, (x, y, z) => rock(x, y, z, rnd(0.8, 2.4), '#241438'));
      sc(r, 12, (x, y, z) => { const h = rnd(10, 26); put('cyl', 1, x, y + h / 2, z, 0.5, h, 0.5, 0, '#8a3aff'); });
      for (let i = 0; i < 3; i++) { const a = ang + (i - 1) * 0.6, d = REG_R + 6, x = r.x + Math.cos(a) * d, z = r.z + Math.sin(a) * d, m = new THREE.Mesh(G.tor, glow('#c46aff', 1.3)); m.position.set(x, heightAt(x, z) + 8, z); m.scale.set(6, 8, 6); m.rotation.y = a; scene.add(m); anim.push(t => { m.rotation.z = t * 0.4; }); }
      for (let i = 0; i < 22; i++) { const a = rnd(0, TAU), d0 = rnd(14, 60), L = rnd(6, 16); put('box', 1, r.x + Math.cos(a) * d0, 0.09, r.z + Math.sin(a) * d0, 0.35, 0.06, L, a + Math.PI / 2, '#b44aff'); }
      drift(r, 180, '#d98aff', 0.7, 1.6, 28, REG_R);
    }
  });

  /* ---------- camp ---------- */
  const fire = new THREE.Group(); fire.add(mesh('cyl', mat('#5a4030'), [0, 0.15, 0], [1.1, 0.3, 1.1])); const flame = mesh('cone', glow('#ff9a2a', 1.8), [0, 0.9, 0], [0.6, 1.5, 0.6]); fire.add(flame); fire.add(mesh('cone', glow('#ffe08a', 2), [0, 0.7, 0], [0.32, 0.95, 0.32])); fire.position.set(-7, 0, 7); scene.add(fire);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; scene.add(mesh('box', mat('#7a5a38'), [-7 + Math.cos(a) * 2.6, 0.3, 7 + Math.sin(a) * 2.6], [1.4, 0.55, 0.55], [0, -a, 0])); }
  const fLight = new THREE.PointLight('#ff9a4a', 1.8, 26); fLight.position.set(-7, 1.6, 7); scene.add(fLight); anim.push(t => { flame.scale.y = 1 + Math.sin(t * 9) * 0.14; fLight.intensity = 1.7 + Math.sin(t * 11) * 0.3; });
  const stall = new THREE.Group(); stall.add(mesh('box', mat('#8a5a34'), [0, 0.6, 0], [3.2, 1.2, 1.3])); stall.add(mesh('box', mat('#c23a3a'), [0, 2.5, 0.2], [3.7, 0.2, 2], [0.25, 0, 0])); [-1.5, 1.5].forEach(s => stall.add(mesh('cyl', mat('#6b4a2c'), [s, 1.25, -0.5], [0.08, 2.5, 0.08]))); stall.add(mesh('oct', glow('#9fe8ff', 1.2), [-0.9, 1.5, 0.1], 0.22)); stall.add(mesh('oct', glow('#ff6a2a', 1.2), [0, 1.5, 0.1], 0.22)); stall.add(mesh('oct', glow('#b44aff', 1.2), [0.9, 1.5, 0.1], 0.22));
  stall.position.set(6, 0, -5); stall.rotation.y = -0.5; scene.add(stall);
  const merchant = human({ tunic: '#d8a238', cape: '#7a2a2a', hair: '#bbbbbb', trim: '#fff' }); merchant.g.position.set(4.6, 0, -3.4); scene.add(merchant.g);
  const folk = [[-9.5, 4.5, '#c25a7a', '#3a2418'], [-4.6, 10.4, '#5a7ac2', '#d8a238']].map(([x, z, t, h]) => { const n = human({ tunic: t, hair: h, cape: '#d9d2c2', trim: '#cfe' }); n.g.position.set(x, 0, z); n.g.rotation.y = Math.atan2(-7 - x, 7 - z); scene.add(n.g); return n; });
  [[2.6, 19], [3.5, 18], [4.4, 19.5]].forEach(([a, d], i) => { const x = Math.cos(a) * d, z = Math.sin(a) * d, t = new THREE.Group(); t.add(mesh('cone', mat(['#b8553a', '#3a7ab8', '#c9a23a'][i]), [0, 1.8, 0], [3.4, 3.6, 3.4])); t.add(mesh('box', mat('#1a1208'), [0, 0.9, 2.3], [1.2, 1.8, 0.2])); t.position.set(x, 0, z); t.rotation.y = Math.atan2(-x, -z); scene.add(t); });
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2, x = Math.cos(a) * 15, z = Math.sin(a) * 15; scene.add(mesh('cyl', mat('#4a3a2a'), [x, 1.4, z], [0.09, 2.8, 0.09])); scene.add(mesh('sph', glow('#ffe08a', 1.8), [x, 2.95, z], 0.26)); }
  [[-12, -9]].forEach(([x, z]) => { scene.add(mesh('cyl', mat('#8d8a80'), [x, 0.6, z], [1.5, 1.2, 1.5])); scene.add(mesh('cyl', mat('#1e3a5a'), [x, 1.05, z], [1.2, 0.1, 1.2])); [-1.2, 1.2].forEach(s => scene.add(mesh('cyl', mat('#6b4a2c'), [x + s, 1.9, z], [0.08, 2.4, 0.08]))); scene.add(mesh('cone', mat('#8a5a34'), [x, 3.5, z], [2.2, 1, 2.2])); });
  for (let i = 0; i < 7; i++) put('box', 0, 8 + rnd(-1, 3.5), 0.45, -8 + rnd(-1, 2.5), 0.9, 0.9, 0.9, rnd(0, 3), pick(['#8a5a34', '#7a4a2a']));
  { const plaza = mesh('disc', mat('#8d8a80'), [0, 0.06, 0], 6.5, [-Math.PI / 2, 0, 0]); scene.add(plaza); const rg = new THREE.Mesh(G.ring, glow('#9fe8ff', 1)); rg.rotation.x = -Math.PI / 2; rg.position.y = 0.1; rg.scale.setScalar(5.6); scene.add(rg);
    const ob = mesh('oct', glow('#9fe8ff', 1.3), [0, 3.4, 0], [0.9, 1.9, 0.9]); scene.add(ob); anim.push(t => { ob.rotation.y = t * 0.8; ob.position.y = 3.4 + Math.sin(t * 1.4) * 0.25; }); }
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; if (REG.some(r => { let d = Math.abs(Math.atan2(r.z, r.x) - a); d = Math.min(d, TAU - d); return d < 0.17; })) continue; const x = Math.cos(a) * (HUB_R - 1), z = Math.sin(a) * (HUB_R - 1); put('cyl', 0, x, 0.8, z, 0.11, 1.6, 0.11, 0, '#6b4a2c'); put('box', 0, Math.cos(a + 0.08) * (HUB_R - 1), 1.1, Math.sin(a + 0.08) * (HUB_R - 1), 0.1, 0.12, 2.5, -a - 0.08 + Math.PI / 2, '#7a5a38'); }
  REG.forEach(r => { const a = Math.atan2(r.z, r.x), x = Math.cos(a) * 24, z = Math.sin(a) * 24, col = GL[r.id], p = new THREE.Group(); p.add(mesh('cyl', mat('#6b4a2c'), [0, 1.3, 0], [0.1, 2.6, 0.1])); p.add(mesh('box', mat('#e8d9a8'), [0, 2.5, 0], [1.9, 0.6, 0.12])); p.add(mesh('box', glow(col, 1), [0, 2.5, 0.08], [1.5, 0.22, 0.04])); p.add(mesh('oct', glow(col, 1.4), [0, 3.4, 0], 0.3)); p.position.set(x, 0, z); p.rotation.y = Math.atan2(x, z) + Math.PI; scene.add(p); });
  function CRY_ORDER() { return ['earth', 'water', 'fire', 'ice', 'thunder', 'light', 'dark', 'void']; }

  /* ---------- boss arenas: beacon, sigil, standing stones, and the seal that closes when a fight starts ---------- */
  const bosses = [];
  REG.forEach(r => {
    const col = GL[r.id], g = new THREE.Group(); g.position.set(r.x, 0, r.z);
    g.add(mesh('disc', mat(col, { emissive: col, emissiveIntensity: 0.9, transparent: true, opacity: 0.28 }), [0, 0.06, 0], 12, [-Math.PI / 2, 0, 0]));
    const rg = new THREE.Mesh(G.ring, glow(col, 1.2)); rg.rotation.x = -Math.PI / 2; rg.position.y = 0.1; rg.scale.setScalar(12); g.add(rg);
    const rg2 = new THREE.Mesh(G.ring, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.4, side: THREE.DoubleSide })); rg2.rotation.x = -Math.PI / 2; rg2.position.y = 0.1; rg2.scale.setScalar(ARENA_R); g.add(rg2);
    g.add(mesh('cyl', mat('#ffffff', { transparent: true, opacity: 0.13, emissive: '#ffffff', emissiveIntensity: 0.6 }), [0, 45, 0], [1.4, 90, 1.4]));
    const seal = new THREE.Mesh(G.cylo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false })); seal.scale.set(ARENA_R, 20, ARENA_R); seal.position.y = 10; seal.visible = false; g.add(seal);
    for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, x = r.x + Math.cos(a) * ARENA_R, z = r.z + Math.sin(a) * ARENA_R; put('box', 0, x, 3.2, z, 1.8, 6.4, 1.8, a, '#7d7f88'); put('oct', 1, x, 7.4, z, 0.8, 1.2, 0.8, a, col); }
    scene.add(g); bosses.push({ r, g, seal, rg2, B: null, home: V(r.x, 0, r.z), hp: 1, max: 1, st: 'idle', engaged: false, cd: 2, rad: 3, tele: null, wander: null, slow: 0, deadT: 0, rec: 0, dash: null });
  });

  /* ---------- sky: clouds, far mountains ---------- */
  const clouds = []; for (let i = 0; i < 18; i++) { const g = new THREE.Group(), n = 3 + Math.floor(Math.random() * 3); for (let k = 0; k < n; k++) g.add(mesh('sph', mat('#ffffff', { roughness: 1, transparent: true, opacity: 0.9 }), [k * 9 - n * 4, rnd(-1, 1), rnd(-3, 3)], [rnd(7, 12), rnd(3, 5), rnd(5, 8)])); g.position.set(rnd(-WORLD_R, WORLD_R), rnd(95, 130), rnd(-WORLD_R, WORLD_R)); scene.add(g); clouds.push(g); }
  anim.push((t, dt) => clouds.forEach(c => { c.position.x += dt * 1.4; if (c.position.x > WORLD_R + 120) c.position.x = -WORLD_R - 120; }));
  for (let i = 0; i < 34; i++) { const a = i / 34 * TAU + rnd(-0.05, 0.05), d = WORLD_R + rnd(85, 140), h = rnd(50, 130), w = rnd(34, 70); put('cone', 0, Math.cos(a) * d, h / 2 - 6, Math.sin(a) * d, w, h, w, rnd(0, 3), pick(['#5c6a86', '#66769a', '#4e5c78'])); }
  flush();
  /* ---------- people ---------- */
  function human(o = {}) {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const sk = mat(o.skin || '#e8b98a'), tun = mat(o.tunic || '#2fa39a'), trim = mat(o.trim || '#ffd24a'), pn = mat(o.pants || '#2c3358'), hr = mat(o.hair || '#3a2418'), bt = mat('#3b2a20'), cp = mat(o.cape || '#7c5cff'), dk = mat('#1a1208');
    const mkLeg = s => { const h = new THREE.Group(); h.position.set(s * 0.14, 0.88, 0); h.add(mesh('box', pn, [0, -0.2, 0], [0.2, 0.44, 0.23])); const k = new THREE.Group(); k.position.y = -0.42; k.add(mesh('box', pn, [0, -0.19, 0], [0.18, 0.4, 0.2])); k.add(mesh('box', bt, [0, -0.42, 0.04], [0.22, 0.17, 0.32])); h.add(k); body.add(h); return { h, k }; };
    const legs = [mkLeg(-1), mkLeg(1)];
    body.add(mesh('box', mat('#4a3426'), [0, 0.92, 0], [0.5, 0.12, 0.3])); body.add(mesh('box', trim, [0, 0.92, 0.155], [0.1, 0.1, 0.03])); body.add(mesh('box', mat('#5a4030'), [0.27, 0.86, 0.05], [0.12, 0.16, 0.14]));
    const chest = mesh('box', tun, [0, 1.38, 0], [0.58, 0.5, 0.32]); body.add(chest); body.add(mesh('box', tun, [0, 1.06, 0], [0.46, 0.34, 0.27])); body.add(mesh('box', trim, [0, 1.15, 0.136], [0.4, 0.05, 0.03])); body.add(mesh('box', trim, [0, 1.62, 0.02], [0.6, 0.07, 0.34]));
    [-1, 1].forEach(s => body.add(mesh('sph', trim, [s * 0.36, 1.58, 0], 0.13)));
    body.add(mesh('cyl', sk, [0, 1.7, 0], [0.07, 0.12, 0.07]));
    const head = new THREE.Group(); head.position.y = 1.86; body.add(head);
    head.add(mesh('ico', sk, [0, 0, 0], [0.22, 0.25, 0.22])); head.add(mesh('box', dk, [-0.08, 0.02, 0.2], [0.05, 0.05, 0.02])); head.add(mesh('box', dk, [0.08, 0.02, 0.2], [0.05, 0.05, 0.02])); head.add(mesh('box', mat('#d8a07a'), [0, -0.04, 0.22], [0.05, 0.07, 0.05]));
    head.add(mesh('sph', hr, [0, 0.1, -0.03], [0.255, 0.19, 0.265])); head.add(mesh('box', hr, [0, -0.02, -0.19], [0.3, 0.26, 0.1]));
    if (o.hood) head.add(mesh('cone', cp, [0, 0.2, -0.06], [0.3, 0.3, 0.3]));
    const mkArm = s => { const a = new THREE.Group(); a.position.set(s * 0.4, 1.56, 0); a.add(mesh('box', tun, [0, -0.17, 0], [0.15, 0.36, 0.16])); const e = new THREE.Group(); e.position.y = -0.34; e.add(mesh('box', tun, [0, -0.16, 0], [0.13, 0.34, 0.14])); e.add(mesh('box', trim, [0, -0.3, 0], [0.15, 0.06, 0.16])); e.add(mesh('sph', sk, [0, -0.38, 0], 0.075)); a.add(e); body.add(a); a.userData.e = e; return a; };
    const arms = [mkArm(-1), mkArm(1)];
    const cape = new THREE.Group(); cape.position.set(0, 1.6, -0.18); cape.add(mesh('box', cp, [0, -0.5, -0.03], [0.62, 1.0, 0.05])); cape.add(mesh('box', trim, [0, -1.0, -0.03], [0.64, 0.05, 0.06])); body.add(cape);
    const scroll = new THREE.Group(); scroll.add(mesh('cyl', mat('#f1e4be'), [0, 0, 0], [0.07, 0.4, 0.07], [0, 0, Math.PI / 2])); [-1, 1].forEach(s => scroll.add(mesh('cyl', glow('#c23a3a', 0.6), [s * 0.2, 0, 0], [0.09, 0.05, 0.09], [0, 0, Math.PI / 2]))); const sg = mesh('oct', glow('#9fe8ff', 1.6), [0, 0.18, 0], 0.07); scroll.add(sg);
    scroll.position.set(0, -0.45, 0.06); arms[1].userData.e.add(scroll); scroll.visible = !!o.scroll;
    return { g, body, legs, arms, cape, chest, head, scroll, sg };
  }
  function poseHuman(h, walk, wt, T, cast, run) {
    const sw = Math.sin(wt) * 0.85 * walk;
    h.legs[0].h.rotation.x = sw; h.legs[1].h.rotation.x = -sw; h.legs[0].k.rotation.x = Math.max(0, -Math.sin(wt + 0.7)) * 0.9 * walk; h.legs[1].k.rotation.x = Math.max(0, Math.sin(wt + 0.7)) * 0.9 * walk;
    h.arms[0].rotation.x = -sw * 0.9; h.arms[1].rotation.x = sw * 0.9 - (cast || 0) * 2.3; h.arms[0].userData.e.rotation.x = -0.15 - Math.max(0, sw) * 0.5 * run; h.arms[1].userData.e.rotation.x = -0.15 - (cast || 0) * 0.9 - Math.max(0, -sw) * 0.5 * run;
    h.arms[0].rotation.z = 0.06; h.arms[1].rotation.z = -0.06;
    h.body.position.y = Math.abs(Math.sin(wt)) * 0.06 * walk + Math.sin(T * 1.8) * 0.006; h.body.rotation.x = walk * (0.08 + 0.1 * run);
    h.chest.scale.y = 1 + Math.sin(T * 2) * 0.015; h.cape.rotation.x = 0.12 + walk * (0.3 + 0.25 * run) + Math.sin(T * 3 + wt * 0.5) * 0.05; h.head.rotation.y = Math.sin(T * 0.6) * 0.12 * (1 - walk);
  }
  const pl = human({ cape: '#7c5cff', hood: false, scroll: true }); pl.g.position.set(0, 0, 10); scene.add(pl.g);
  const you = { pos: pl.g.position, vel: V(0, 0, 0), face: Math.PI, walk: 0, wt: 0, vy: 0, air: false, jumps: 0 };
  /* Space jumps, and a second press in the air jumps again */
  function jump() { if (state.modal || P.dead || you.jumps >= 2) return; you.vy = you.jumps ? 9.5 : 10.5; you.jumps++; you.air = true; ringFx(V(you.pos.x, you.pos.y, you.pos.z), '#ffffff', 1.8, 0.35); }
  const state = { yaw: 0, pitch: 0.42, dist: 9, keys: new Set(), active: true, fighting: false, modal: null, T: 0, comp: null, sel: null, bag: {}, region: HUB, nearest: null, lastBeast: 0, shake: 0 };
  const P = { hp: 100, max: 100, inv: 0, dead: 0, roll: 0, rollDir: V(0, 0, 1), rcd: 0, cd: { atk: 0, spc: 0, mut: 0 }, cast: 0, hurt: 0 };
  let lock = null;   // the boss that has sealed you into its arena

  /* ---------- effects ---------- */
  const parts = [];
  const fxMat = (c, op = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  function burst(p, c, n = 14, sp = 3, up = 2) { for (let i = 0; i < n; i++) { const s = rnd(0.06, 0.16), m = mesh('oct', glow(c, 1.6), [p.x, p.y, p.z], s), u = m.userData; u.v = V(rnd(-1, 1) * sp, rnd(0.2, 1) * up + 0.8, rnd(-1, 1) * sp); u.l = u.l0 = rnd(0.5, 1.1); u.s0 = s; scene.add(m); parts.push(m); } }
  function ringFx(p, c, big = 4, life = 0.8) { const m = new THREE.Mesh(G.ring, fxMat(c, 0.9)), u = m.userData; m.rotation.x = -Math.PI / 2; m.position.set(p.x, p.y + 0.12, p.z); m.scale.setScalar(0.3); u.ring = big; u.l = u.l0 = life; scene.add(m); parts.push(m); const d = new THREE.Mesh(G.disc, fxMat(c, 0.35)); d.rotation.x = -Math.PI / 2; d.position.set(p.x, p.y + 0.1, p.z); d.scale.setScalar(0.3); d.userData.ring = big; d.userData.l = d.userData.l0 = life * 0.7; scene.add(d); parts.push(d); }
  function pillarFx(p, c, h = 16, r = 1.6, life = 0.7) { const m = new THREE.Mesh(G.cyl, fxMat(c, 0.75)), u = m.userData; m.position.set(p.x, p.y + h / 2, p.z); m.scale.set(r, h, r); u.pil = [r, h, p.y]; u.l = u.l0 = life; scene.add(m); parts.push(m); }
  function slashFx(p, yaw, c, s = 2.6) { const m = new THREE.Mesh(G.arc, fxMat(c, 0.95)), u = m.userData; m.position.copy(p); m.rotation.set(rnd(-0.6, 0.6), yaw, rnd(0, TAU)); m.scale.setScalar(s * 0.7); u.arc = s; u.l = u.l0 = 0.28; scene.add(m); parts.push(m); }
  function beamFx(a, b, c, w = 0.45, life = 0.35) { const d = V().subVectors(b, a), L = d.length(), m = new THREE.Mesh(G.cyl, fxMat(c, 0.9)), u = m.userData; m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.scale.set(w, L, w); u.beam = 1; u.l = u.l0 = life; scene.add(m); parts.push(m); }
  function tickParts(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const m = parts[i], u = m.userData; u.l -= dt;
      if (u.l <= 0) { scene.remove(m); if (u.ring || u.pil || u.arc || u.beam) m.material.dispose(); parts.splice(i, 1); continue; }
      const a = u.l / u.l0;
      if (u.ring) { m.scale.setScalar(0.3 + (1 - a) * u.ring); m.material.opacity = a * 0.9; }
      else if (u.pil) { m.scale.set(u.pil[0] * (0.5 + 0.5 * a), u.pil[1], u.pil[0] * (0.5 + 0.5 * a)); m.material.opacity = a * 0.8; }
      else if (u.arc) { m.scale.setScalar(u.arc * (1.25 - a * 0.5)); m.material.opacity = a; }
      else if (u.beam) { m.material.opacity = a; }
      else { u.v.y -= 7 * dt; m.position.addScaledVector(u.v, dt); m.scale.setScalar(Math.max(0.01, a) * u.s0); }
    }
  }
  const numsEl = $('fwNums');
  function dmgNum(p, n, cls) { const v = p.clone().project(cam); if (v.z > 1) return; const d = document.createElement('i'); d.className = 'fw-num ' + (cls || ''); d.textContent = n; d.style.left = ((v.x + 1) / 2 * innerWidth) + 'px'; d.style.top = ((1 - v.y) / 2 * innerHeight) + 'px'; numsEl.appendChild(d); setTimeout(() => d.remove(), 950); }
  /* ---------- the companion ---------- */
  const COMP_SC = 0.6, BOSS_SC = 3.2, BASE_HP = 4400;            // bosses come out around 10,000 HP
  const PET_HP = 100, PET_HIT = 0.35, LAST_STAND = 0.1;
  const POSE0 = () => ({ jaw: 0, rear: 0, lunge: 0, walk: 0, wt: 0, hit: 0 });
  async function summon(z, form) {
    const A = window.PRAtomix; if (!A || !A.unlocked(z)) return;
    if (lock && state.comp) { say('You cannot swap Atomix in the middle of a boss fight.'); return; }
    const inf = A.infoOf(z);
    try { await preloadFor(z, inf); } catch (e) { }
    if (!W) return;
    if (state.comp) { scene.remove(state.comp.B.root); state.comp = null; }
    const B = buildBeast(z, inf); applyForm(B, form || 0, false);
    B.root.scale.setScalar(COMP_SC); B.pose = Object.assign(POSE0(), B.pose);
    const p = you.pos; B.root.position.set(p.x - 2, p.y, p.z - 1.6); scene.add(B.root);
    const st0 = cstats(); state.comp = { B, z, form: form || 0, pos: B.root.position, walk: 0, wt: 0, atk: null, max: Math.round(PET_HP * st0.hpm), hp: Math.round(PET_HP * st0.hpm), dead: 0, rt: 0, rage: false, shield: 0, calm: 0 };
    state.sel = { z, form: form || 0 };
    try { localStorage.setItem('periodic-roll-summon', JSON.stringify(state.sel)); } catch (e) { }
    P.cast = 1; burst(V(p.x, p.y + 1, p.z - 1.6), '#fff6c0', 26, 3, 3); ringFx(V(B.root.position.x, p.y, B.root.position.z), '#fff6c0', 5); pillarFx(V(B.root.position.x, p.y, B.root.position.z), '#fff6c0', 10, 1.2, 0.6);
    say(A.SIG[z - 1][0] + ' answers the scroll.'); refreshAbil();
  }

  /* ---------- boss beasts ---------- */
  async function loadBosses() {
    for (const b of bosses) {
      const bs = b.r.boss, A = window.PRAtomix; if (!A) continue; const inf = A.infoOf(bs.z);
      try { await preloadFor(bs.z, inf); } catch (e) { }
      if (!W) return;
      const B = buildBeast(bs.z, inf); applyForm(B, bs.form, false); B.root.scale.setScalar(BOSS_SC); B.pose = Object.assign(POSE0(), B.pose);
      B.root.position.set(b.home.x, 0, b.home.z); B.root.rotation.y = Math.atan2(-b.home.x, -b.home.z); scene.add(B.root); b.B = B;
      b.max = Math.round(BASE_HP * bs.hpMul); b.hp = b.max;
      const sz = B.size || V(4, 3, 4); b.rad = clamp(Math.max(sz.x, sz.z) * BOSS_SC * 0.5, 2.6, 8);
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
    cand('shop', 5.2, -4, 3.8, 'Open the crystal shop');
    const fw = window.PRFW;
    if (fw && !lock) REG.forEach((r, ri) => { for (let i = 0; i < 5; i++) { if (fw.dug.indexOf(fw.day + ':' + r.id + ':' + i) >= 0) continue; const [x, z] = spotPos(fw.day, ri, i); cand('dig', x, z, 2.6, 'Dig here', { r, i }); } });
    return best;
  }
  function interact() {
    if (state.modal || P.dead) return; const n = state.nearest; if (!n) return;
    if (n.kind === 'shop') bagModal(); else if (n.kind === 'dig') dig(n.data);
  }
  function dig(d) {
    if (state.digging) return; state.digging = true; say('Digging…', 900);
    burst(V(you.pos.x, you.pos.y + 0.2, you.pos.z + 0.4), '#a88a5a', 18, 2.2, 2);
    setTimeout(() => call('fwdig', { region: d.r.id, i: d.i }).then(r => {
      state.digging = false; chips(); const p = you.pos; burst(V(p.x, p.y + 0.5, p.z + 0.6), '#fff6c0', 24, 3, 3.5);
      openModal('<div class="sec-head"><h2>Treasure!</h2></div><div class="fw-lootrow">' + lootHtml(r.loot) + '</div><button type="button" class="buy" data-x>Nice</button>');
    }, er => { state.digging = false; say(er.message); }), 900);
  }

  /* ---------- fighting bosses for real ----------
     A boss wanders its arena and chases you if you come close. The first hit your Atomix lands seals the arena:
     you can't leave until the boss or you go down. Only your Atomix can hurt it, and it fights on its own. Your Atomix fights for you. */
  const ABIL = { atk: { cd: 0.7 }, spc: { cd: 6 }, mut: { cd: 30 } };
  const hpI = $('fwHpI'), hpT = $('fwHpT'), bossBox = $('fwBoss'), vig = $('fwVig'), deadEl = $('fwDead'), abilEl = $('fwAbil');
  const teles = [], projs = [];
  function cstats() {
    const A = window.PRAtomix, c = state.comp, lv = c && window.PRGame && PRGame.atxLevel ? PRGame.atxLevel(c.z) : 0, up = Math.min(10, lv), aw = lv >= 11, at = c && A ? A.attunedOf(c.z, c.form) : null;
    return { dm: (1 + 0.1 * up) * (aw ? 1.5 : 1) * (at ? 1.25 : 1), hpm: (1 + 0.12 * up) * (aw ? 1.6 : 1), def: 1 - Math.min(0.6, 0.05 * up + (aw ? 0.25 : 0) + (at === 'earth' ? 0.12 : 0)), at };
  }
  function elemColor(k) { const A = window.PRAtomix, c = state.comp, s = cstats(); if (!c) return '#fff6c0'; if (k === 'mut' && c.form) return A.MUT_COL[c.form] || '#ff4ad9'; return s.at ? CR[s.at].c : A.FAM[A.famOf(c.z)].c; }
  function refreshAbil() {
    const A = window.PRAtomix, c = state.comp; abilEl.hidden = !c; if (!c) return;
    abilEl.querySelector('[data-k="spc"] span').textContent = A.SIG[c.z - 1][1];
    const m = abilEl.querySelector('[data-k="mut"]'); m.hidden = !c.form; if (c.form) m.querySelector('span').textContent = A.mname(c.form) + ' strike';
  }
  const teleMat = () => new THREE.MeshBasicMaterial({ color: '#ff3b3b', transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide });
  function teleDisc(x, z, r) { const m = new THREE.Mesh(G.disc, teleMat()); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.16, z); m.scale.setScalar(r); scene.add(m); return m; }
  function teleCone(x, z, r, dir, arc) { const th = Math.atan2(-dir.z, dir.x), m = new THREE.Mesh(new THREE.CircleGeometry(1, 28, th - arc / 2, arc), teleMat()); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.16, z); m.scale.setScalar(r); m.userData.own = 1; scene.add(m); return m; }
  function teleLine(pos, dir, L, w) { const m = new THREE.Mesh(G.box, teleMat()); m.position.set(pos.x + dir.x * L / 2, 0.16, pos.z + dir.z * L / 2); m.scale.set(w, 0.04, L); m.rotation.y = Math.atan2(dir.x, dir.z); scene.add(m); return m; }
  function clearTele(b) { if (!b.tele) return; b.tele.m.forEach(m => { scene.remove(m); m.material.dispose(); if (m.userData.own) m.geometry.dispose(); }); b.tele = null; }
  function hurt(d, from) {
    if (P.inv > 0 || P.dead) return; d = Math.max(1, Math.round(d * cstats().def)); P.hp = Math.max(0, P.hp - d); P.hurt = 0.35; P.inv = 0.5; state.shake = Math.max(state.shake, 0.4);
    dmgNum(V(you.pos.x, you.pos.y + 2.4, you.pos.z), '-' + d, 'hurt'); burst(V(you.pos.x, you.pos.y + 1.2, you.pos.z), '#ff6a5a', 10, 2.4, 2);
    if (from) { const k = V(you.pos.x - from.x, 0, you.pos.z - from.z); if (k.lengthSq() > 0.01) you.vel.addScaledVector(k.normalize(), 9); }
    if (P.hp <= 0) knockout();
  }
  function engage(b) {
    b.engaged = true; b.t0 = performance.now(); b.st = 'chase'; lock = b; b.seal.visible = true; b.cd = 0.8;
    say('The arena seals! Beat the ' + b.r.boss.name + ' with your Atomix.', 4200); ringFx(V(you.pos.x, 0, you.pos.z), GL[b.r.id], 10);
    call('fwboss', { phase: 'start', region: b.r.id }).catch(er => { if (lock === b) { resetBoss(b); say(er.message); } });
  }
  function resetBoss(b) { clearTele(b); b.engaged = false; b.st = 'idle'; b.hp = b.max; b.cd = 2; b.dash = null; b.slow = 0; b.deadT = 0; b.seal.visible = false; if (lock === b) lock = null; if (b.B) { b.B.root.rotation.z = 0; b.B.root.position.set(b.home.x, 0, b.home.z); b.B.root.visible = bossLeft(b.r) <= 0; } for (let i = projs.length - 1; i >= 0; i--) { scene.remove(projs[i].m); projs.splice(i, 1); } }
  function knockout() {
    const b = lock; P.dead = 1; state.keys.clear(); deadEl.hidden = false;
    if (b) call('fwboss', { phase: 'end', region: b.r.id, win: false }).catch(() => { });
    setTimeout(() => { if (!W) return; P.dead = 0; P.hp = P.max; P.inv = 1.5; you.pos.set(0, 0, 12); you.vel.set(0, 0, 0); deadEl.hidden = true; if (b) resetBoss(b); if (state.comp) { state.comp.pos.set(-2, 0, 11); restPet(); } say('You wake up at camp. The boss healed back to full.'); }, 2400);
  }
  function giveUpModal() {
    openModal('<div class="sec-head"><h2>Give up the fight?</h2></div><p class="info">The arena stays sealed until the ' + esc(lock.r.boss.name) + ' falls or you do. If you leave now it heals back to full and you get nothing.</p><button type="button" class="buy" data-give>Give up</button> <button type="button" class="gbtn" data-x>Keep fighting</button>', e => {
      if (e.target.closest('[data-give]')) { const b = lock; closeModal(); if (b) { call('fwboss', { phase: 'end', region: b.r.id, win: false }).catch(() => { }); resetBoss(b); say('You gave up. The boss healed back to full.'); } }
    });
  }
  function beaten(b) {
    b.st = 'dead'; b.deadT = 0; clearTele(b); b.seal.visible = false; if (lock === b) lock = null; b.engaged = false; state.shake = 0.8;
    if (state.comp && !state.comp.dead) restPet();
    const p = b.B.root.position; ringFx(V(p.x, 0, p.z), GL[b.r.id], 18, 1.1); pillarFx(V(p.x, 0, p.z), '#ffffff', 40, 3, 1); burst(V(p.x, 2, p.z), GL[b.r.id], 50, 8, 6);
    call('fwboss', { phase: 'end', region: b.r.id, win: true }).then(r => {
      chips();
      if (r.loot) openModal('<div class="sec-head"><h2>Victory!</h2></div><p class="info">The ' + esc(b.r.boss.name) + ' drops:</p><div class="fw-lootrow">' + lootHtml(r.loot) + '</div><button type="button" class="buy" data-x>Take it</button>');
      else say('That fight could not be counted.');
    }, er => say(er.message));
  }
  function target() { if (lock) return lock; let best = null, bd = 1e9; for (const b of bosses) { if (!b.B || b.st === 'dead' || bossLeft(b.r) > 0) continue; const d = Math.hypot(you.pos.x - b.home.x, you.pos.z - b.home.z); if (d < ARENA_R + 14 && d < bd) { bd = d; best = b; } } return best; }
  /* your Atomix is a pet: it fights on its own. It has 100 health, and if a boss takes it down it comes back after 60 seconds.
     At 10% health it awakens once: stronger and faster, but every hit hurts it more. */
  const PET_RESPAWN = 60;
  function petUse(k) {
    const c = state.comp; if (!c || c.dead || c.atk || P.dead || (k === 'mut' && !c.form) || P.cd[k] > 0) return false;
    const b = target(); if (!b) return false;
    P.cd[k] = ABIL[k].cd * (cstats().at === 'water' ? 0.92 : 1) * (c.rage ? 0.6 : 1);
    c.atk = { k, t: 0, tgt: b, hit: false, dur: k === 'atk' ? 0.6 : k === 'spc' ? 1.0 : 1.5 }; return true;
  }
  function petAI() {
    const c = state.comp; if (!c || c.dead || c.atk || state.modal) return; const b = target(); if (!b) return;
    if (!b.engaged && Math.hypot(you.pos.x - b.B.root.position.x, you.pos.z - b.B.root.position.z) > 40) return;
    if (c.form && petUse('mut')) return; if (petUse('spc')) return; petUse('atk');
  }
  function setRage(c, on) {
    if (c.rage === on) return; c.rage = on; c.shield = on ? 4 : 0;
    c.B.awakeOn = on; c.B.awake = null; applyForm(c.B, c.form, false);
    c.B.root.scale.setScalar(on ? COMP_SC * 1.25 : COMP_SC);
    if (!on) return;
    const at = V(c.pos.x, c.pos.y, c.pos.z);
    pillarFx(at, '#ffd76a', 24, 2.2, 1); pillarFx(at, '#ffffff', 24, 0.9, 0.7); ringFx(at, '#ffd76a', 11, 1); ringFx(at, '#ffffff', 7, 0.7);
    burst(V(at.x, at.y + 1.2, at.z), '#ffd76a', 46, 6, 6); state.shake = Math.max(state.shake, 0.8);
    say(window.PRAtomix.SIG[c.z - 1][0] + ' AWAKENS! Double damage, but it gets hurt more easily.', 4200);
  }
  function hurtPet(d, from) {
    const c = state.comp; if (!c || c.dead || c.shield > 0) return; c.calm = 4;
    d = Math.max(1, Math.round(d * PET_HIT * cstats().def * (c.rage ? 1.5 : 1)));
    const floor = Math.max(1, Math.round(c.max * LAST_STAND)), wake = !c.rage && c.hp - d <= floor;
    c.hp = wake ? Math.min(c.hp, floor) : Math.max(0, c.hp - d); c.B.pose.hit = 1;
    dmgNum(V(c.pos.x, c.pos.y + 2.2, c.pos.z), '-' + d, 'hurt'); burst(V(c.pos.x, c.pos.y + 1.2, c.pos.z), '#ff6a5a', 10, 2.4, 2);
    if (wake) { setRage(c, true); return; }
    if (c.hp <= 0) { setRage(c, false); c.dead = 1; c.rt = PET_RESPAWN; c.atk = null; c.B.root.visible = false; burst(V(c.pos.x, c.pos.y + 1.2, c.pos.z), '#ffffff', 40, 6, 5); ringFx(V(c.pos.x, c.pos.y, c.pos.z), '#ff8a8a', 8); say('Your Atomix was knocked out. It returns in ' + PET_RESPAWN + ' seconds.', 4200); }
  }
  function restPet() { const c = state.comp; if (!c) return; setRage(c, false); c.dead = 0; c.hp = c.max; c.B.root.visible = true; }
  function petTick(dt) {
    const c = state.comp; if (!c) return; c.shield = Math.max(0, c.shield - dt); c.calm = Math.max(0, c.calm - dt);
    if (!c.dead) { if (!lock && c.calm <= 0 && c.hp < c.max) { c.hp = Math.min(c.max, c.hp + c.max * 0.08 * dt); if (c.rage && c.hp >= c.max * 0.5) setRage(c, false); } return; }
    c.rt -= dt;
    if (c.rt <= 0) { c.dead = 0; c.hp = c.max; c.B.root.visible = true; c.pos.set(you.pos.x - 2, you.pos.y, you.pos.z - 1.6); c.B.root.position.copy(c.pos); burst(V(c.pos.x, c.pos.y + 1, c.pos.z), '#fff6c0', 30, 4, 4); ringFx(V(c.pos.x, c.pos.y, c.pos.z), '#fff6c0', 6); pillarFx(V(c.pos.x, c.pos.y, c.pos.z), '#fff6c0', 12, 1.2, 0.6); say('Your Atomix is back.'); }
  }
  /* what a boss is after: the pet while it's up, you when it isn't */
  const bossTarget = () => (state.comp && !state.comp.dead && state.comp.B.root.visible ? state.comp.pos : you.pos);
  function victims() { const v = []; if (!P.dead) v.push({ pos: you.pos, hit: (d, f) => hurt(d, f) }); const c = state.comp; if (c && !c.dead) v.push({ pos: c.pos, hit: (d, f) => hurtPet(d, f) }); return v; }
  function dealBoss(b, base, kind) {
    const s = cstats(); let d = base * s.dm * (state.comp && state.comp.rage ? 2 : 1) * rnd(0.92, 1.08), crit = false;
    if (s.at === 'thunder' && Math.random() < 0.12) { d *= 1.6; crit = true; }
    if (s.at === 'fire' || s.at === 'void') d *= 1.1;
    d = Math.round(d); b.hp = Math.max(0, b.hp - d); b.B.pose.hit = 1;
    if (b.engaged && b.hp <= 0 && performance.now() - b.t0 < 9000) b.hp = 1;
    if (s.at === 'ice') b.slow = 1.2; if (s.at === 'light') P.hp = Math.min(P.max, P.hp + P.max * 0.03); if (s.at === 'dark') P.hp = Math.min(P.max, P.hp + d * 0.06);
    const bp = b.B.root.position; dmgNum(V(bp.x, 2.2 + b.rad * 0.5, bp.z), d, crit ? 'crit' : kind === 'big' ? 'big' : '');
    if (!b.engaged) engage(b);
    if (b.hp <= 0 && b.st !== 'dead') beaten(b);
  }
  function compAttack(c, dt) {
    const a = c.atk, b = a.tgt, bp = b.B.root.position, pose = c.B.pose; a.t += dt; const u = a.t / a.dur;
    pose.act = { k: a.k === 'atk' ? 'attack' : 'special', u: Math.min(1, u) };
    const away = V(c.pos.x - bp.x, 0, c.pos.z - bp.z); if (away.lengthSq() < 0.01) away.set(0, 0, 1); away.normalize();
    let goal = V(you.pos.x - 1.8, 0, you.pos.z - 1.4), speed = 14;
    const faceY = Math.atan2(bp.x - c.pos.x, bp.z - c.pos.z);
    if (a.k === 'atk') {
      const stand = V(bp.x, 0, bp.z).addScaledVector(away, b.rad + 1.7);
      if (u < 0.6) { goal = stand; speed = 34; } pose.lunge = u > 0.25 && u < 0.7 ? 1 : pose.lunge;
      if (!a.hit && (u >= 0.5 || V(c.pos.x, 0, c.pos.z).distanceTo(stand) < 1.4)) { a.hit = true; const col = elemColor('atk'), hp = V(bp.x, 1.6, bp.z).addScaledVector(away, b.rad * 0.7); slashFx(hp, faceY, col, 2.8); slashFx(hp, faceY + 0.5, '#ffffff', 2.1); burst(hp, col, 14, 3.6, 2.5); dealBoss(b, 36, ''); }
    } else if (a.k === 'spc') {
      goal = V(bp.x, 0, bp.z).addScaledVector(away, b.rad + 9); speed = 20; pose.rear = u < 0.5 ? 1 : 0.3; pose.jaw = u < 0.55 ? 1 : 0;
      if (!a.hit && u >= 0.5) { a.hit = true; const col = elemColor('spc'), q = V(bp.x, 0, bp.z); beamFx(V(c.pos.x, 2.4, c.pos.z), V(bp.x, 2, bp.z), col, 0.9, 0.4); ringFx(q, col, b.rad + 10); pillarFx(q, col, 22, b.rad * 0.7, 0.8); pillarFx(q, '#ffffff', 22, b.rad * 0.3, 0.6); burst(V(bp.x, 2, bp.z), col, 36, 6, 5); state.shake = Math.max(state.shake, 0.5); dealBoss(b, 105, 'big'); }
    } else {
      goal = V(bp.x, 0, bp.z).addScaledVector(away, b.rad + 12); speed = 20; pose.rear = u < 0.6 ? 1 : 0.2; pose.jaw = u < 0.6 ? 1 : 0;
      if (!a.hit && u >= 0.6) { a.hit = true; const col = elemColor('mut'), q = V(bp.x, 0, bp.z); for (let k = 0; k < 7; k++) { const an = k / 7 * TAU, o = V(bp.x + Math.cos(an) * (b.rad + 3), 0, bp.z + Math.sin(an) * (b.rad + 3)); pillarFx(o, col, 34, 1.3, 0.9); beamFx(V(bp.x, 34, bp.z), V(o.x, 0, o.z), col, 0.35, 0.5); } ringFx(q, col, b.rad + 18, 1.1); ringFx(q, '#ffffff', b.rad + 10, 0.8); pillarFx(q, '#ffffff', 40, b.rad, 1); burst(V(bp.x, 2, bp.z), col, 70, 9, 7); state.shake = Math.max(state.shake, 1); dealBoss(b, 270, 'big'); }
    }
    const to = V(goal.x - c.pos.x, 0, goal.z - c.pos.z), dist = to.length(); if (dist > 0.05) { to.normalize(); c.pos.addScaledVector(to, Math.min(dist, speed * dt)); }
    let ry = faceY - c.B.root.rotation.y; ry = Math.atan2(Math.sin(ry), Math.cos(ry)); c.B.root.rotation.y += ry * Math.min(1, dt * 14);
    c.walk = dist > 0.5 ? 1 : 0; c.wt += dt * 14;
    if (a.t >= a.dur) { c.atk = null; pose.act = null; }
  }

  /* boss brain */
  function pickAtk(b, dp) { const r = Math.random(), rage = b.hp / b.max < 0.4; if (dp < b.rad + 7) return r < 0.45 ? 'swipe' : r < 0.8 ? 'slam' : 'charge'; if (dp < 28) return r < 0.4 ? 'charge' : r < 0.75 ? 'orb' : (rage ? 'rain' : 'orb'); return rage ? 'rain' : 'orb'; }
  function startAtk(b, kind, dp) {
    const pos = b.B.root.position, tg0 = bossTarget(), dir = V(tg0.x - pos.x, 0, tg0.z - pos.z); if (dir.lengthSq() < 0.01) dir.set(0, 0, 1); dir.normalize();
    const rage = b.hp / b.max < 0.4, t0 = { swipe: 0.7, slam: 1.0, charge: 0.85, orb: 0.6, rain: 1.2 }[kind] * (rage ? 0.8 : 1), t = { kind, t: 0, t0, dir, m: [], tg: [] };
    if (kind === 'swipe') t.m.push(teleCone(pos.x, pos.z, b.rad + 5.5, dir, 1.75));
    if (kind === 'slam') t.m.push(teleDisc(pos.x, pos.z, b.rad + 7.5));
    if (kind === 'charge') { t.len = clamp(dp + 5, 12, 38); t.m.push(teleLine(pos, dir, t.len, 4.6)); }
    if (kind === 'rain') for (let i = 0; i < 4; i++) { const a = rnd(0, TAU), d = i ? rnd(3, 11) : 0; let x = tg0.x + Math.cos(a) * d, z = tg0.z + Math.sin(a) * d; const dd = Math.hypot(x - b.home.x, z - b.home.z); if (dd > ARENA_R - 3) { x = b.home.x + (x - b.home.x) * (ARENA_R - 3) / dd; z = b.home.z + (z - b.home.z) * (ARENA_R - 3) / dd; } t.tg.push([x, z]); t.m.push(teleDisc(x, z, 4.6)); }
    b.tele = t; b.st = 'tele'; b.B.pose.rear = kind === 'slam' || kind === 'rain' ? 1 : 0.4; b.B.pose.jaw = 1;
  }
  function strike(b) {
    const t = b.tele, pos = b.B.root.position, atk = b.r.boss.atkMul, col = GL[b.r.id], rage = b.hp / b.max < 0.4, pose = b.B.pose; const kind = t.kind, dir = t.dir, tg = t.tg; clearTele(b);
    if (kind === 'swipe') { victims().forEach(vc => { const to = V(vc.pos.x - pos.x, 0, vc.pos.z - pos.z), d = to.length(); if (d < b.rad + 5.5 && Math.acos(clamp(to.normalize().dot(dir), -1, 1)) < 0.875) vc.hit(20 * atk, pos); }); pose.lunge = 1; slashFx(V(pos.x + dir.x * (b.rad + 1.5), 1.8, pos.z + dir.z * (b.rad + 1.5)), Math.atan2(dir.x, dir.z), col, 4.5); }
    else if (kind === 'slam') { victims().forEach(vc => { if (Math.hypot(vc.pos.x - pos.x, vc.pos.z - pos.z) < b.rad + 7.5) vc.hit(24 * atk, pos); }); ringFx(V(pos.x, 0, pos.z), col, b.rad + 9); burst(V(pos.x, 0.5, pos.z), '#b9a98a', 30, 8, 4); state.shake = Math.max(state.shake, 0.6); }
    else if (kind === 'charge') { b.st = 'dash'; b.dash = { t: 0, dur: t.len / 34, dir, hit: {} }; return; }
    else if (kind === 'orb') { for (let i = -1; i <= 1; i++) { const a = Math.atan2(dir.x, dir.z) + i * 0.26, d = V(Math.sin(a), 0, Math.cos(a)), m = mesh('sph', glow(col, 2), [pos.x + d.x * b.rad, 1.7, pos.z + d.z * b.rad], 0.55); scene.add(m); projs.push({ m, v: d.multiplyScalar(15), life: 3.2, dmg: 14 * atk }); } pose.lunge = 0.8; }
    else if (kind === 'rain') { tg.forEach(([x, z]) => { ringFx(V(x, 0, z), col, 5, 0.6); pillarFx(V(x, 0, z), col, 26, 2, 0.5); burst(V(x, 0.6, z), col, 12, 3, 3); victims().forEach(vc => { if (Math.hypot(vc.pos.x - x, vc.pos.z - z) < 4.6) vc.hit(18 * atk, V(x, 0, z)); }); }); state.shake = Math.max(state.shake, 0.35); }
    b.cd = (rage ? 0.6 : 1.1) + rnd(0, 0.5); b.st = 'recover'; b.rec = 0.45;
  }
  function bossUpdate(b, dt, T) {
    if (!b.B) return; const B = b.B, root = B.root, pos = root.position, pose = B.pose, left = bossLeft(b.r);
    pose.hit = Math.max(0, pose.hit - dt * 3); pose.lunge *= Math.exp(-dt * 6); pose.rear *= Math.exp(-dt * 4); pose.jaw *= Math.exp(-dt * 4);
    if (b.st === 'dead') { b.deadT += dt; root.rotation.z = Math.min(1.4, b.deadT * 1.5); root.position.y = -Math.min(2, b.deadT * 0.9); if (b.deadT > 1.8) root.visible = false; if (bossLeft(b.r) <= 0 && b.deadT > 3) resetBoss(b); animateBeast(B, T, dt); return; }
    if (left > 0) { root.visible = false; return; } root.visible = true;
    const tgp = b.engaged ? bossTarget() : you.pos, toP = V(tgp.x - pos.x, 0, tgp.z - pos.z), dp = toP.length(), rage = b.hp / b.max < 0.4, inLeash = Math.hypot(you.pos.x - b.home.x, you.pos.z - b.home.z) < ARENA_R + 6;
    b.cd -= dt; b.slow = Math.max(0, b.slow - dt); const spd = (rage ? 8.4 : 6.4) * (b.slow > 0 ? 0.55 : 1) * (b.r.boss.atkMul > 1.2 ? 1.1 : 1);
    let moving = 0, want = null, faceTo = null;
    if (b.st === 'idle') {
      if (b.hp < b.max) b.hp = Math.min(b.max, b.hp + b.max * 0.06 * dt);
      if (!P.dead && inLeash && dp < 42) { b.st = 'chase'; say('The ' + b.r.boss.name + ' notices you!', 2200); }
      else { if (!b.wander || V(b.wander.x - pos.x, 0, b.wander.z - pos.z).length() < 1.5) { const a = rnd(0, TAU), d = rnd(0, 18); b.wander = V(b.home.x + Math.cos(a) * d, 0, b.home.z + Math.sin(a) * d); } want = b.wander; moving = 2.2; }
    } else if (b.st === 'chase') {
      if (!b.engaged && (!inLeash || P.dead)) b.st = 'idle';
      else { faceTo = toP; if (dp > b.rad + 2.6) { want = tgp; moving = spd; } if (b.cd <= 0 && dp < 40 && !P.dead) startAtk(b, pickAtk(b, dp), dp); }
    } else if (b.st === 'tele') {
      const t = b.tele; t.t += dt; const u = t.t / t.t0; t.m.forEach(m => { m.material.opacity = 0.18 + 0.4 * u + Math.sin(T * 22) * 0.04; });
      if (t.kind === 'swipe' || t.kind === 'slam') t.m.forEach(m => m.position.set(pos.x, 0.16, pos.z));
      if (t.kind === 'charge' || t.kind === 'orb') faceTo = V(t.dir.x, 0, t.dir.z); else if (t.kind !== 'swipe') faceTo = toP;
      if (t.t >= t.t0) strike(b);
    } else if (b.st === 'dash') {
      const d = b.dash; d.t += dt; pos.x += d.dir.x * 34 * dt; pos.z += d.dir.z * 34 * dt; moving = 20; faceTo = V(d.dir.x, 0, d.dir.z);
      victims().forEach((vc, i) => { if (!d.hit[i] && Math.hypot(vc.pos.x - pos.x, vc.pos.z - pos.z) < b.rad + 1.8) { d.hit[i] = 1; vc.hit(28 * b.r.boss.atkMul, pos); } });
      if (d.t >= d.dur) { b.st = 'recover'; b.rec = 0.6; b.cd = (rage ? 0.7 : 1.3) + rnd(0, 0.5); pose.lunge = 0.5; }
    } else if (b.st === 'recover') { b.rec -= dt; if (b.rec <= 0) b.st = 'chase'; }
    if (want && moving) { const to = V(want.x - pos.x, 0, want.z - pos.z), L = to.length(); if (L > 0.1) { to.normalize(); pos.x += to.x * Math.min(L, moving * dt); pos.z += to.z * Math.min(L, moving * dt); if (!faceTo) faceTo = to; } }
    const dh = Math.hypot(pos.x - b.home.x, pos.z - b.home.z), lim = ARENA_R - 3; if (dh > lim) { pos.x = b.home.x + (pos.x - b.home.x) * lim / dh; pos.z = b.home.z + (pos.z - b.home.z) * lim / dh; }
    if (faceTo) { let ry = Math.atan2(faceTo.x, faceTo.z) - root.rotation.y; ry = Math.atan2(Math.sin(ry), Math.cos(ry)); root.rotation.y += ry * Math.min(1, dt * (b.st === 'tele' ? 4 : 7)); }
    pose.walk += ((moving ? 1 : 0) - pose.walk) * Math.min(1, dt * 8); pose.wt += dt * (3 + moving * 0.9);
    root.position.y = 0; animateBeast(B, T + b.r.i, dt); tickForm(B, T);
  }
  function projTick(dt) {
    for (let i = projs.length - 1; i >= 0; i--) { const p = projs[i]; p.life -= dt; p.m.position.addScaledVector(p.v, dt); p.m.scale.setScalar(0.55 + Math.sin(performance.now() * 0.02) * 0.1); if (Math.random() < 0.5) burst(p.m.position, '#ffffff', 1, 0.3, 0.2);
      for (const vc of victims()) { if (Math.hypot(p.m.position.x - vc.pos.x, p.m.position.z - vc.pos.z) < 1.8 && (vc.pos !== you.pos || P.inv <= 0)) { vc.hit(p.dmg, p.m.position); p.life = 0; burst(p.m.position, '#ff6a5a', 12, 3, 2); break; } }
      if (p.life <= 0) { scene.remove(p.m); projs.splice(i, 1); } }
  }
  function hudTick() {
    hpI.style.width = (P.hp / P.max * 100) + '%'; hpT.textContent = Math.ceil(P.hp) + ' / ' + P.max; vig.style.opacity = P.hurt > 0 ? 0.65 * P.hurt / 0.35 : (P.hp / P.max < 0.25 && !P.dead ? 0.25 : 0);
    const b = lock; bossBox.hidden = !b; if (b) { $('fwBossN').textContent = b.r.boss.name; $('fwBossI').style.width = (b.hp / b.max * 100) + '%'; $('fwBossS').textContent = b.hp / b.max < 0.4 ? 'Enraged' : 'Sealed in'; bossBox.classList.toggle('rage', b.hp / b.max < 0.4); }
    abilEl.querySelectorAll('button').forEach(el => { const k = el.dataset.k, cd = [P.cd[k], ABIL[k].cd]; el.style.setProperty('--cd', cd[0] / cd[1]); el.classList.toggle('rdy', cd[0] <= 0); });
    const pc = state.comp, pe = $('fwPet'); pe.hidden = !pc; if (pc) { $('fwPetN').textContent = window.PRAtomix.SIG[pc.z - 1][0]; $('fwPetI').style.width = (pc.dead ? 0 : pc.hp / pc.max * 100) + '%'; $('fwPetT').textContent = pc.dead ? 'Knocked out · back in ' + Math.ceil(pc.rt) + 's' : Math.ceil(pc.hp) + ' / ' + pc.max + (pc.rage ? ' · AWAKENED' : ''); pe.classList.toggle('down', !!pc.dead); pe.classList.toggle('rage', !!pc.rage); }
  }

  /* ---------- input ---------- */
  const down = e => {
    if (!W) return; const k = e.key.toLowerCase();
    const tag = document.activeElement && document.activeElement.tagName; if (tag === 'INPUT') { if (k === 'escape') document.activeElement.blur(); return; }
    if (k === 'escape') { if (state.modal) closeModal(); else if (lock) giveUpModal(); else exit(); e.preventDefault(); return; }
    if (state.modal) return;
    if (k === 'e') { interact(); return; }
    if (k === 'q') { scrollModal(); return; }
    if (k === 'b') { bagModal(); return; }
    if (k === ' ') { e.preventDefault(); if (!e.repeat) jump(); return; }
    if ('wasd'.includes(k) && k.length === 1) { state.keys.add(k); e.preventDefault(); }
    if (k === 'shift') state.keys.add('shift');
  };
  const up = e => { const k = e.key.toLowerCase(); state.keys.delete(k); };
  const blur = () => state.keys.clear();
  window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur);
  /* phones get a thumb stick, a run toggle and a use button */
  let joy = null, runB = null, useB = null, pinch = 0;
  if (window.PRTouch && PRTouch.is) {
    joy = PRTouch.stick(root, 'fw-stick');
    const box = document.createElement('div'); box.className = 'fw-tc'; root.appendChild(box);
    PRTouch.button(box, 'Jump', () => jump());
    useB = PRTouch.button(box, 'Use', () => { if (!state.modal) interact(); });
    runB = PRTouch.button(box, 'Run', b => { state.run = !state.run; b.classList.toggle('lit', state.run); });
    useB.hidden = true; hint.addEventListener('click', () => { if (!state.modal) interact(); });
    const tp = new Map();
    cv.addEventListener('pointerdown', e => tp.set(e.pointerId, e));
    cv.addEventListener('pointermove', e => { if (!tp.has(e.pointerId)) return; tp.set(e.pointerId, e); if (tp.size === 2) { const [a, b] = [...tp.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) state.dist = Math.max(3.5, Math.min(18, state.dist - (d - pinch) * 0.03)); pinch = d; drag = null; } });
    ['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, e => { tp.delete(e.pointerId); pinch = 0; }));
  }
  let drag = null;
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drag) return; const s = (window.PRSettings ? PRSettings.get('sens') : 1) * 0.005; state.yaw -= (e.clientX - drag.x) * s; state.pitch = Math.max(0.08, Math.min(1.25, state.pitch + (e.clientY - drag.y) * s)); drag.x = e.clientX; drag.y = e.clientY; });
  cv.addEventListener('pointerup', () => { drag = null; });
  cv.addEventListener('wheel', e => { e.preventDefault(); state.dist = Math.max(3.5, Math.min(18, state.dist + e.deltaY * 0.01 * (window.PRSettings ? PRSettings.get('sens') : 1))); }, { passive: false });
  $('fwScrollB').addEventListener('click', scrollModal); $('fwBagB').addEventListener('click', bagModal); $('fwExit').addEventListener('click', () => { if (lock) giveUpModal(); else exit(); });

  /* ---------- main loop ---------- */
  let raf = 0, last = performance.now();
  const mapCv = $('fwMap'), mctx = mapCv.getContext('2d');
  function drawMap() {
    const c = mctx, s = 150, k = (s / 2 - 8) / (REG_DIST + REG_R); c.clearRect(0, 0, s, s);
    c.save(); c.beginPath(); c.arc(s / 2, s / 2, s / 2 - 2, 0, TAU); c.clip(); c.fillStyle = 'rgba(8,12,28,.74)'; c.fillRect(0, 0, s, s);
    c.fillStyle = '#7fa76a'; c.beginPath(); c.arc(s / 2, s / 2, WORLD_R * k, 0, TAU); c.fill();
    c.fillStyle = '#b9b2a2'; c.beginPath(); c.arc(s / 2, s / 2, HUB_R * k, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(205,185,140,.8)'; c.lineWidth = 1.5; REG.forEach(r => { c.beginPath(); c.moveTo(s / 2, s / 2); c.lineTo(s / 2 + r.x * k, s / 2 + r.z * k); c.stroke(); });
    bosses.forEach(b => { const r = b.r; c.fillStyle = r.ground; c.beginPath(); c.arc(s / 2 + r.x * k, s / 2 + r.z * k, REG_R * k, 0, TAU); c.fill(); c.fillStyle = bossLeft(r) > 0 ? '#666' : b.engaged ? '#ff3b3b' : '#fff'; c.beginPath(); c.arc(s / 2 + r.x * k, s / 2 + r.z * k, 3.2, 0, TAU); c.fill(); });
    c.translate(s / 2 + you.pos.x * k, s / 2 + you.pos.z * k); c.rotate(-state.yaw + Math.PI); c.fillStyle = '#ffd24a'; c.beginPath(); c.moveTo(0, -6); c.lineTo(4.5, 5); c.lineTo(-4.5, 5); c.closePath(); c.fill(); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(s / 2, s / 2, s / 2 - 2, 0, TAU); c.stroke();
  }
  const tmpA = new THREE.Color(), tmpB = new THREE.Color();
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now; state.T += dt; const T = state.T;
    const w = innerWidth, h = innerHeight, pr = renderer.getPixelRatio(); if (cv.width !== Math.floor(w * pr) || cv.height !== Math.floor(h * pr)) { renderer.setSize(w, h, false); cam.aspect = w / h; }
    const wf = window.PRSettings ? PRSettings.get('wfov') : 65; cam.fov = wf; cam.updateProjectionMatrix();
    for (const k in P.cd) P.cd[k] = Math.max(0, P.cd[k] - dt); P.rcd = Math.max(0, P.rcd - dt); P.inv = Math.max(0, P.inv - dt); P.hurt = Math.max(0, P.hurt - dt); P.cast = Math.max(0, P.cast - dt * 1.4); state.shake = Math.max(0, state.shake - dt * 1.6);
    /* move */
    let mx = 0, mz = 0; const K = state.keys;
    if (!state.modal && !P.dead) { if (K.has('w')) mz += 1; if (K.has('s')) mz -= 1; if (K.has('d')) mx += 1; if (K.has('a')) mx -= 1; if (joy && joy.v.mag > 0.18) { mx += joy.v.x; mz -= joy.v.y; } }
    const fwd = V(-Math.sin(state.yaw), 0, -Math.cos(state.yaw)), rgt = V(Math.cos(state.yaw), 0, -Math.sin(state.yaw));
    const dir = V().addScaledVector(fwd, mz).addScaledVector(rgt, mx); const moving = dir.lengthSq() > 0;
    const run = K.has('shift') || state.run ? 1 : 0, sp = moving ? (run ? 9.5 : 5.4) : 0;
    { if (moving) { dir.normalize(); you.face = Math.atan2(dir.x, dir.z); } you.vel.lerp(dir.multiplyScalar(sp), 1 - Math.exp(-dt * 12)); }
    you.pos.x += you.vel.x * dt; you.pos.z += you.vel.z * dt;
    const dd = Math.hypot(you.pos.x, you.pos.z); if (dd > WORLD_R) { you.pos.x *= WORLD_R / dd; you.pos.z *= WORLD_R / dd; }
    if (lock) { const dl = Math.hypot(you.pos.x - lock.home.x, you.pos.z - lock.home.z), lim = ARENA_R - 1.5; if (dl > lim) { you.pos.x = lock.home.x + (you.pos.x - lock.home.x) * lim / dl; you.pos.z = lock.home.z + (you.pos.z - lock.home.z) * lim / dl; } }
    { const floor = heightAt(you.pos.x, you.pos.z);
      if (!you.air && you.pos.y - floor > 1.6) { you.air = true; you.vy = 0; you.jumps = 1; }
      if (you.air) { you.vy -= 27 * dt; you.pos.y += you.vy * dt; if (you.pos.y <= floor && you.vy <= 0) { you.pos.y = floor; you.air = false; you.vy = 0; you.jumps = 0; ringFx(V(you.pos.x, floor, you.pos.z), '#d8cbb0', 1.6, 0.3); } }
      else you.pos.y += (floor - you.pos.y) * Math.min(1, dt * 16); }
    const spd = you.vel.length(); you.walk += (Math.min(1, spd / 5) - you.walk) * Math.min(1, dt * 10); you.wt += dt * (4.2 + spd * 1.15);
    let dy = you.face - pl.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); pl.g.rotation.y += dy * Math.min(1, dt * 12);
    poseHuman(pl, you.walk, you.wt, T, P.cast, run);
    if (you.air) { const up = clamp(you.vy / 9, -1, 1); pl.legs[0].h.rotation.x = -1.0 - up * 0.3; pl.legs[0].k.rotation.x = 1.5; pl.legs[1].h.rotation.x = 0.35; pl.legs[1].k.rotation.x = 0.9; pl.arms[0].rotation.x = pl.arms[1].rotation.x = -0.5 - up * 0.9; pl.arms[0].rotation.z = 0.7; pl.arms[1].rotation.z = -0.7; pl.cape.rotation.x = 0.9 - up * 0.4; }
    pl.g.rotation.x += ((P.dead ? -1.4 : 0) - pl.g.rotation.x) * Math.min(1, dt * 8); pl.scroll.visible = true; pl.sg.material = P.cast > 0 ? glow('#fff6c0', 2.4) : glow('#9fe8ff', 1.4);
    /* companion */
    petTick(dt); petAI();
    const c = state.comp;
    if (c && !c.dead) {
      const pose = c.B.pose; pose.hit = Math.max(0, pose.hit - dt * 3); pose.lunge *= Math.exp(-dt * 6); pose.rear *= Math.exp(-dt * 5); pose.jaw *= Math.exp(-dt * 5);
      if (c.atk) compAttack(c, dt);
      else {
        const side = V(Math.cos(pl.g.rotation.y), 0, -Math.sin(pl.g.rotation.y)), back = V(-Math.sin(pl.g.rotation.y), 0, -Math.cos(pl.g.rotation.y));
        const tgt = V(you.pos.x, 0, you.pos.z).addScaledVector(side, -2).addScaledVector(back, 1.6);
        const to = tgt.sub(c.pos); to.y = 0; const dist = to.length(), cs = Math.min(dist * 3.2, 12);
        if (dist > 0.06) { to.normalize(); c.pos.addScaledVector(to, Math.min(dist, cs * dt)); let ry = Math.atan2(to.x, to.z) - c.B.root.rotation.y; ry = Math.atan2(Math.sin(ry), Math.cos(ry)); if (dist > 0.4) c.B.root.rotation.y += ry * Math.min(1, dt * 7); }
        else { let ry = pl.g.rotation.y - c.B.root.rotation.y; ry = Math.atan2(Math.sin(ry), Math.cos(ry)); c.B.root.rotation.y += ry * Math.min(1, dt * 3); }
        c.walk += (Math.min(1, cs / 4) * (dist > 0.3 ? 1 : 0) - c.walk) * Math.min(1, dt * 8); c.wt += dt * (3 + cs * 0.9);
      }
      c.pos.y += (heightAt(c.pos.x, c.pos.z) - c.pos.y) * Math.min(1, dt * 12);
      pose.walk = c.walk; pose.wt = c.wt; animateBeast(c.B, T, dt); tickForm(c.B, T);
    }
    bosses.forEach(b => bossUpdate(b, dt, T)); projTick(dt);
    if (lock) { lock.seal.material.opacity = 0.22 + Math.sin(T * 4) * 0.06; lock.rg2.material.opacity = 0.7; }
    /* region, sky */
    let reg = HUB, bd = 1e9; const dh = Math.hypot(you.pos.x, you.pos.z); if (dh > HUB_R + 4) { REG.forEach(r => { const d = Math.hypot(you.pos.x - r.x, you.pos.z - r.z); if (d < bd) { bd = d; reg = d < REG_R + 5 ? r : null; } }); if (reg === null) reg = WILD; }
    if (state.region !== reg) { state.region = reg; $('fwRegN').textContent = reg.name; $('fwRegS').textContent = reg.w ? 'Drops: ' + Object.keys(reg.w).sort((a, b) => reg.w[b] - reg.w[a]).slice(0, 3).map(k => CR[k].n + ' ' + reg.w[k] + '%').join(' · ') : reg.id === 'hub' ? 'Shop and safe ground' : 'Open country. Follow the paths.'; }
    tmpA.set(reg.sky); scene.background.lerp(tmpA, Math.min(1, dt * 2)); tmpB.set(reg.fog); scene.fog.color.lerp(tmpB, Math.min(1, dt * 2));
    /* camera */
    const cp = V(Math.sin(state.yaw) * Math.cos(state.pitch), Math.sin(state.pitch), Math.cos(state.yaw) * Math.cos(state.pitch)).multiplyScalar(state.dist + (lock ? 3 : 0));
    const shk = window.PRSettings && !PRSettings.get('shake') ? 0 : state.shake * 0.35;
    let cx = you.pos.x + cp.x + rnd(-1, 1) * shk, cz = you.pos.z + cp.z + rnd(-1, 1) * shk; const cy = Math.max(heightAt(cx, cz) + 1, you.pos.y + 1.5 + cp.y + rnd(-1, 1) * shk);
    cam.position.set(cx, cy, cz); cam.lookAt(you.pos.x, you.pos.y + 1.4, you.pos.z);
    /* fx + props */
    anim.forEach(f => f(T, dt)); tickParts(dt);
    { const nr = Math.hypot(you.pos.x - 4.6, you.pos.z + 3.4) < 14; merchant.g.rotation.y += ((nr ? Math.atan2(you.pos.x - 4.6, you.pos.z + 3.4) : 2.7) - merchant.g.rotation.y) * Math.min(1, dt * 3); } poseHuman(merchant, 0, 0, T, 0, 0); folk.forEach((n, i) => poseHuman(n, 0, 0, T + i * 2, 0, 0));
    /* nearest thing to interact with, and the treasure sense */
    state.nearest = state.modal ? null : nearest();
    if (useB) useB.hidden = !state.nearest;
    if (state.nearest) { hint.hidden = false; hint.innerHTML = '<kbd>E</kbd> ' + esc(state.nearest.label); } else hint.hidden = true;
    const fw = window.PRFW, sense = $('fwSense');
    if (fw && reg.w && !lock) {
      let best = 1e9; REG.forEach((r, ri) => { if (r !== reg) return; for (let i = 0; i < 5; i++) { if (fw.dug.indexOf(fw.day + ':' + r.id + ':' + i) >= 0) continue; const [x, z] = spotPos(fw.day, ri, i), d = Math.hypot(you.pos.x - x, you.pos.z - z); if (d < best) best = d; if (d < 14 && Math.random() < dt * 5) burst(V(x + rnd(-0.6, 0.6), heightAt(x, z) + 0.2, z + rnd(-0.6, 0.6)), '#fff6c0', 1, 0.6, 1.5); } });
      sense.hidden = false; const lv = best < 5 ? 'hot' : best < 16 ? 'warm' : best < 34 ? 'cool' : best < 1e8 ? 'cold' : 'all found'; sense.className = 'fw-sense ' + lv; sense.querySelector('span').textContent = best > 1e8 ? 'Treasure sense: every spot here is dug today' : 'Treasure sense: ' + lv;
    } else sense.hidden = true;
    hudTick(); drawMap(); renderer.render(scene, cam);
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
    if (sv && window.PRAtomix && PRAtomix.unlocked(sv.z)) summon(sv.z, PRAtomix.formsOf(sv.z).indexOf(sv.form) < 0 ? 0 : sv.form);
    loadBosses();
  }, er => { $('fwLoad').textContent = er.message || 'Could not load.'; setTimeout(exit, 1800); });
  const api = { exit, you, state, REG, spotPos, bosses, P, heightAt, tp: (x, z) => { you.pos.set(x, 0, z); you.vel.set(0, 0, 0); }, petHit: n => hurtPet(n || 50), dmg: (i, n) => { const b = bosses[i]; if (b && b.B) dealBoss(b, n || 50, 'big'); }, hurtMe: n => hurt(n, null), hurtPet: n => hurtPet(n),  lockOf: () => lock };
  if (location.hash === '#fwdebug') window.PRFWDebug = api;
  return api;
}
