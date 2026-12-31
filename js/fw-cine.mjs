/* Finishers: every fighting style has its own, and a second one for the weapon it becomes with the Sword Cloak.
   While one plays the world holds still; the camera, your fighter and the effects are choreographed here. */
import * as THREE from './vendor/three.module.min.js';

const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = x => x * x * (3 - 2 * x), seg = (u, a, b) => ease(clamp((u - a) / (b - a)));
/* piecewise: keys are [u, ...values] */
function track(keys, u) {
  if (u <= keys[0][0]) return keys[0].slice(1);
  for (let i = 1; i < keys.length; i++) if (u <= keys[i][0]) { const a = keys[i - 1], b = keys[i], k = ease((u - a[0]) / (b[0] - a[0])); return a.slice(1).map((x, j) => x + (b[j + 1] - x) * k); }
  return keys[keys.length - 1].slice(1);
}

/* Each finisher:
   cam  [u, azimuth, distance, height, focus (0 you .. 1 boss), look height]
   body [u, distance in front of the boss (from its skin), sideways, height, spin]
   pose(u) -> what the fighter is doing     ev [[u, (s) => effects]] */
const move = (u, a, b, m) => ({ move: m, phase: clamp((u - a) / (b - a)) });
const flurry = (u, a, b, n) => { const k = clamp((u - a) / (b - a)) * n, i = Math.min(n - 1, Math.floor(k)); return { move: i % 3 + 1, phase: 0.3 + (k - i) * 0.45 }; };

export const FINISHERS = {
  'sunforge:bare': {
    name: 'Thousand Suns Barrage', line: 'Every fist a sunrise.',
    cam: [[0, 2.4, 9, 2.5, 0, 1.8], [0.25, 1.4, 8, 2, 0.4, 2], [0.62, -1.3, 10, 3, 0.6, 2.5], [0.75, 0.5, 20, 9, 1, 4], [1, 0.9, 24, 8, 1, 3]],
    body: [[0, 9, 0, 0, 0], [0.2, 1.5, 0, 0, 0], [0.66, 1.5, 0, 0, 0], [0.74, 1, 0, 6, TAU], [1, 6, 0, 0, TAU]],
    pose: u => u < 0.2 ? { walk: 1, run: 1 } : u < 0.66 ? flurry(u, 0.2, 0.66, 11) : u < 0.8 ? move(u, 0.66, 0.78, 3) : {},
    ev: Array.from({ length: 11 }, (_, i) => [0.22 + i * 0.04, s => { const q = s.on(rnd(-2, 2), rnd(1, 6)); s.fx.orbFx(q, s.hot, 0.3, 2, 0.3); s.fx.burst(q, s.col, 12, 5, 3); s.sfx('hit'); }]).concat([
      [0.72, s => { s.flash(); const q = s.on(0, 9); s.fx.orbFx(q, s.hot, 1, 4, 0.5); s.fx.orbFx(q, s.col, 2, 9, 0.9, 0.7); for (let k = 0; k < 4; k++) s.fx.hoopFx(q, s.col, 2, 14 + k * 3, 0.8 + k * 0.1, rnd(0, TAU), rnd(0, TAU)); }],
      [0.8, s => { s.flash(); s.boom(); s.fx.pillarFx(s.ground(), s.hot, 50, 7, 1.1); }]])
  },
  'sunforge:sword': {
    name: 'Solar Guillotine', line: 'The sun only has to fall once.',
    cam: [[0, 2.8, 7, 1, 0, 2], [0.3, 0.3, 11, 1.5, 0, 3], [0.5, 1.6, 22, 6, 0.6, 7], [0.68, 1.5, 17, 3, 0.9, 3], [1, 0.7, 24, 9, 1, 3]],
    body: [[0, 8, 0, 0, 0], [0.3, 8, 0, 0, 0], [0.52, 3, 0, 14, 0], [0.62, 1, 0, 0, 0], [1, 1, 0, 0, 0]],
    pose: u => u < 0.3 ? { cast: 0.15 + u } : u < 0.56 ? { move: 1, phase: 0.28 } : u < 0.8 ? move(u, 0.56, 0.72, 1) : {},
    ev: [[0.08, s => { s.fx.ringFx(s.me(), s.col, 8, 1); s.sfx('charge'); }], [0.34, s => { const q = s.on(8, 16); s.fx.orbFx(q, s.hot, 1, 5, 1.3, 0.95); s.fx.orbFx(q, s.col, 4, 9, 1.3, 0.45); s.fx.hoopFx(q, s.col, 5, 11, 1.3, 0, s.yaw); }],
      [0.62, s => { s.flash(); s.boom(); for (let k = -5; k <= 8; k++) { const q = s.line(k * 3.2); s.fx.pillarFx(q, k % 2 ? s.col : s.hot, 26 - Math.abs(k) * 2, 1.2, 0.9); s.fx.burst(q, s.col, 8, 4, 8); } }],
      [0.74, s => { s.flash(); s.fx.pillarFx(s.ground(), s.hot, 60, 4, 1); s.boom(); }]]
  },
  'moonveil:bare': {
    name: 'Moonfall Heel', line: 'Look up. It is already too late.',
    cam: [[0, -2.2, 8, 1.5, 0, 2], [0.28, -1.5, 12, 1, 0.3, 5], [0.55, -0.4, 19, 2, 0.7, 10], [0.68, -1.2, 18, 4, 1, 4], [1, -0.6, 24, 10, 1, 3]],
    body: [[0, 9, 0, 0, 0], [0.2, 5, 0, 0, 0], [0.5, 2, 0, 16, TAU * 3], [0.58, 2, 0, 17, TAU * 3], [0.66, 0.5, 0, 0, TAU * 3], [1, 2, 0, 0, TAU * 3]],
    pose: u => u < 0.2 ? { walk: 1, run: 1 } : u < 0.56 ? { move: 3, phase: 0.3 } : u < 0.82 ? move(u, 0.56, 0.7, 3) : {},
    ev: [[0.22, s => { s.fx.ringFx(s.me(), s.col, 9); s.sfx('slash'); }], [0.4, s => { const q = s.on(0, 22); s.dark(true); s.fx.orbFx(q, s.col, 1, 6, 1.4, 0.9); s.fx.hoopFx(q, s.hot, 7, 9, 1.4, 0, s.yaw); }],
      [0.66, s => { s.dark(false); s.flash(); s.boom(); const g = s.ground(); for (let k = 0; k < 3; k++) s.fx.ringFx(g, k ? s.col : s.hot, 14 + k * 8, 0.8 + k * 0.25); s.fx.pillarFx(g, s.col, 40, 5, 1); s.fx.burst(s.on(0, 2), s.hot, 60, 14, 6, 1.6); }]]
  },
  'moonveil:sword': {
    name: 'White Crescent Severance', line: 'One cut. The sound arrives later.',
    cam: [[0, 3.0, 6, 1, 0, 2], [0.34, 2.2, 7, 0.6, 0, 2], [0.42, 1.55, 24, 4, 0.55, 3], [0.7, 1.55, 25, 4, 0.55, 3], [1, 0.4, 14, 3, 0.2, 3]],
    body: [[0, 7, 0, 0, 0], [0.36, 7, 0, 0, 0], [0.42, -7, 0, 0, 0], [1, -7, 0, 0, 0]],
    pose: u => u < 0.36 ? { move: 2, phase: 0.28 * clamp(u / 0.2) } : u < 0.46 ? { move: 2, phase: 0.52 } : u < 0.78 ? { move: 2, phase: 0.62 } : {},
    ev: [[0.05, s => { s.dark(true); s.sfx('charge'); s.fx.ringFx(s.me(), s.hot, 6, 1.2); }], [0.36, s => { s.flash(); s.sfx('slash'); s.fx.beamFx(s.line(-14, 3), s.line(14, 3.4), '#ffffff', 0.55, 1.4); }],
      [0.66, s => { s.sfx('finisher'); for (let k = 0; k < 14; k++) { const a = s.on(rnd(-5, 5), rnd(0, 8)), o = V(rnd(-9, 9), rnd(-7, 7), rnd(-9, 9)); s.fx.beamFx(a.clone().sub(o), a.clone().add(o), k % 2 ? '#ffffff' : s.col, 0.2, 0.7); } }],
      [0.76, s => { s.dark(false); s.flash(); s.boom(); s.fx.crescent(s.line(-4, 3), s.line(30, 4), s.hot, 9, 0.7); }]]
  },
  'starfall:bare': {
    name: 'Dragon Ascends', line: 'The fist that climbs to heaven.',
    cam: [[0, 1.8, 7, 0.6, 0, 1.5], [0.24, 0.9, 8, 0.4, 0.5, 3], [0.5, -0.8, 14, 1, 0.8, 9], [0.72, -2.2, 20, 6, 1, 8], [1, -1.2, 24, 9, 1, 3]],
    body: [[0, 8, 0, 0, 0], [0.22, 1, 0, 0, 0], [0.56, 1, 0, 18, TAU * 4], [0.7, 4, 0, 14, TAU * 4], [0.86, 7, 0, 0, TAU * 4], [1, 7, 0, 0, TAU * 4]],
    pose: u => u < 0.22 ? { walk: 1, run: 1 } : u < 0.62 ? { move: 1, phase: 0.5 } : u < 0.86 ? { air: 1 } : {},
    ev: [[0.2, s => { s.sfx('charge'); s.fx.ringFx(s.ground(), s.col, 10); }]].concat(Array.from({ length: 16 }, (_, i) => [0.24 + i * 0.022, s => {
      const a = i * 0.9, q = s.on(Math.cos(a) * 4, 1 + i * 1.2); q.addScaledVector(s.F, Math.sin(a) * 4); s.fx.orbFx(q, i % 2 ? s.col : s.hot, 1.6 - i * 0.04, 0.4, 0.9, 0.85); s.fx.burst(q, s.col, 6, 2, 1); if (i % 3 === 0) s.sfx('hit'); }]), [
      [0.62, s => { s.flash(); const q = s.on(0, 20); s.fx.orbFx(q, s.hot, 2, 8, 0.8); for (let k = 0; k < 5; k++) s.fx.hoopFx(q, s.col, 1, 10 + k * 3, 0.9, Math.PI / 2 + rnd(-0.3, 0.3), 0); s.boom(); }],
      [0.82, s => { s.flash(); s.fx.pillarFx(s.ground(), s.col, 50, 4, 1.1); s.boom(); }]])
  },
  'starfall:sword': {
    name: 'Meteor Cane Judgement', line: 'He taps the floor. The sky answers.',
    cam: [[0, 0.4, 7, 1.5, 0, 2], [0.26, 0.9, 9, 0.8, 0, 3.5], [0.4, 2.6, 22, 12, 0.7, 5], [0.72, 2.0, 27, 14, 1, 3], [1, 0.8, 20, 7, 0.8, 3]],
    body: [[0, 10, 0, 0, 0], [1, 10, 0, 0, 0]],
    pose: u => u < 0.78 ? { cast: Math.min(0.7, u * 2) } : { cast: 0.8 + (u - 0.78) },
    ev: [[0.12, s => { s.sfx('charge'); s.fx.ringFx(s.me(), s.col, 6, 1); }], [0.22, s => s.fx.pillarFx(s.me(), s.col, 40, 0.8, 1)]].concat(Array.from({ length: 16 }, (_, i) => [0.34 + i * 0.022, s => {
      const q = s.ground(); q.x += rnd(-9, 9); q.z += rnd(-9, 9); s.fx.meteor(q, i % 3 ? s.col : s.hot, 0.55, rnd(0.8, 1.6), () => s.shake(0.3)); if (i % 3 === 0) s.sfx('slam'); }]), [
      [0.72, s => s.fx.meteor(s.ground(), s.col, 0.5, 5, () => { s.flash(); s.boom(); const g = s.ground(); for (let k = 0; k < 3; k++) s.fx.ringFx(g, s.col, 16 + k * 7, 0.9 + k * 0.2); s.fx.pillarFx(g, s.hot, 50, 6, 1); })]])
  },
  'lodestone:bare': {
    name: 'Polarity Breaker', line: 'Opposites attract. Violently.',
    cam: [[0, 1.57, 17, 3, 0.5, 2], [0.3, 1.2, 10, 2, 0.7, 2], [0.62, -1.0, 9, 1, 0.8, 3], [0.74, -1.57, 18, 5, 0.8, 3], [1, -0.8, 22, 8, 1, 3]],
    body: [[0, 12, 0, 0, 0], [0.22, 12, 0, 0, 0], [0.3, 1, 0, 0, 0], [0.66, 1, 0, 0, 0], [0.76, 7, 0, 4, -TAU], [0.86, 9, 0, 0, -TAU], [1, 9, 0, 0, -TAU]],
    pose: u => u < 0.22 ? { cast: u * 2 } : u < 0.3 ? { air: 1 } : u < 0.66 ? flurry(u, 0.3, 0.66, 9) : u < 0.8 ? { air: 1 } : {},
    ev: [[0.08, s => { s.sfx('charge'); for (let k = 0; k < 5; k++) s.fx.hoopFx(s.line(-2 - k * 2.2, 2.5), s.col, 3 - k * 0.3, 1.4, 1, 0, s.yaw); }], [0.22, s => { s.fx.beamFx(s.me(2), s.on(0, 2.5), s.col, 0.7, 0.4); s.sfx('slash'); }]].concat(
      Array.from({ length: 9 }, (_, i) => [0.32 + i * 0.038, s => { const q = s.on(rnd(-1.6, 1.6), rnd(1, 5)); s.fx.burst(q, i % 2 ? '#ff4a5a' : '#4a8aff', 14, 6, 3); s.fx.orbFx(q, s.hot, 0.3, 1.8, 0.25); s.sfx('hit'); }]), [
        [0.72, s => { const c = s.on(0, 4); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, o = V(c.x + Math.cos(a) * 16, c.y + rnd(-3, 8), c.z + Math.sin(a) * 16); s.fx.beamFx(o, c, k % 2 ? s.col : s.hot, 0.35, 0.8); } s.fx.orbFx(c, s.col, 9, 0.5, 0.7, 0.6); }],
        [0.84, s => { s.flash(); s.boom(); s.fx.orbFx(s.on(0, 4), s.hot, 1, 11, 0.7); s.fx.ringFx(s.ground(), s.col, 26, 1); }]])
  },
  'lodestone:sword': {
    name: 'Magnetar Drive', line: 'Six directions at once.',
    cam: [[0, 0, 18, 12, 1, 2], [0.3, 0.8, 21, 14, 1, 2], [0.66, 2.0, 19, 9, 1, 3], [0.8, 3.0, 13, 2, 0.8, 3], [1, 3.6, 22, 8, 1, 3]],
    body: [[0, 9, 0, 0, 0], [0.16, 9, 0, 0, 0], [0.22, -7, 6, 1, 0], [0.3, 4, -8, 1, 0], [0.38, -2, 9, 2, 0], [0.46, 6, 4, 1, 0], [0.54, -8, -5, 2, 0], [0.62, 2, 8, 6, 0], [0.7, 2, 0, 12, TAU], [0.78, 1, 0, 0, TAU], [1, 5, 0, 0, TAU]],
    pose: u => u < 0.16 ? { cast: u * 2 } : u < 0.66 ? flurry(u, 0.16, 0.66, 6) : u < 0.84 ? move(u, 0.68, 0.8, 3) : {},
    ev: [[0.06, s => { s.sfx('charge'); s.fx.hoopFx(s.on(0, 3), s.col, 14, 8, 1.6, Math.PI / 2); }]].concat([0.22, 0.3, 0.38, 0.46, 0.54, 0.62].map((t, i) => [t, s => {
      const c = s.on(0, 3); s.fx.beamFx(s.me(3), c.clone().multiplyScalar(2).sub(s.me(3)), i % 2 ? '#ffffff' : s.col, 0.45, 1.1); s.fx.burst(c, s.col, 16, 7, 3); s.sfx('slash'); s.shake(0.3); }]), [
      [0.78, s => { s.flash(); s.boom(); const g = s.ground(); s.fx.pillarFx(g, s.col, 40, 5, 1); for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; s.fx.beamFx(g, V(g.x + Math.cos(a) * 18, g.y + rnd(0, 6), g.z + Math.sin(a) * 18), k % 2 ? s.col : s.hot, 0.3, 0.7); } }]])
  },
  'voidflare:bare': {
    name: 'Eclipse Palm', line: 'A small black sun, held in one hand.',
    cam: [[0, 2.7, 6, 1.5, 0, 2], [0.3, 2.0, 8, 1, 0.15, 3], [0.5, 1.2, 22, 7, 0.8, 6], [0.74, 0.6, 18, 4, 0.8, 5], [1, 0.3, 24, 9, 1, 3]],
    body: [[0, 9, 0, 0, 0], [0.62, 9, 0, 0, 0], [0.72, 1, 0, 0, 0], [1, 3, 0, 0, 0]],
    pose: u => u < 0.6 ? { cast: Math.min(0.5, u) } : u < 0.72 ? { walk: 1, run: 1 } : u < 0.94 ? { move: 1, phase: 0.3 + (u - 0.72) * 1.1 } : {},
    ev: [[0.06, s => { s.dark(true); s.sfx('charge'); }], [0.2, s => { const q = s.on(0, 8); s.fx.orbFx(q, '#000000', 0.4, 6, 2.6, 0.97, true); s.fx.orbFx(q, s.col, 1.2, 7, 2.6, 0.35); for (let k = 0; k < 3; k++) s.fx.hoopFx(q, s.col, 13, 6.8, 2.2, rnd(0, TAU), rnd(0, TAU)); }]].concat(
      Array.from({ length: 12 }, (_, i) => [0.3 + i * 0.025, s => { const c = s.on(0, 8), o = V(c.x + rnd(-20, 20), c.y + rnd(-7, 14), c.z + rnd(-20, 20)); s.fx.beamFx(o, c, i % 2 ? s.col : s.hot, 0.18, 0.5); }]), [
        [0.76, s => { s.flash(); s.sfx('hit'); const c = s.on(0, 8); s.fx.orbFx(c, s.hot, 6, 0.3, 0.3); }], [0.84, s => { s.dark(false); s.flash(); s.boom(); const c = s.on(0, 8); s.fx.orbFx(c, s.col, 1, 18, 1, 0.8); for (let k = 0; k < 3; k++) s.fx.ringFx(s.ground(), s.col, 18 + k * 9, 0.9 + k * 0.2); s.fx.burst(c, s.hot, 70, 18, 9, 1.8); }]])
  },
  'voidflare:sword': {
    name: 'Total Eclipse', line: 'For one breath, there is no light but his.',
    cam: [[0, 0.2, 7, 0.8, 0, 2.5], [0.24, 0.1, 8, 0.6, 0, 3.5], [0.42, 1.5, 30, 6, 0.5, 9], [0.66, 1.4, 28, 4, 0.7, 7], [1, 0.5, 26, 10, 1, 3]],
    body: [[0, 11, 0, 0, 0], [0.56, 11, 0, 0, 0], [0.66, 5, 0, 0, 0], [1, 5, 0, 0, 0]],
    pose: u => u < 0.56 ? { move: 1, phase: 0.3 * clamp(u / 0.25) } : u < 0.84 ? move(u, 0.56, 0.72, 1) : {},
    ev: [[0.03, s => { s.dark(true); s.sfx('charge'); s.fx.ringFx(s.me(), s.col, 10, 1.4); }], [0.24, s => { const q = s.on(-10, 24); s.fx.orbFx(q, s.hot, 6, 8, 2.8, 0.9); s.fx.orbFx(q.clone().addScaledVector(s.F, -1.5), '#000000', 3, 7.4, 2.8, 1, true); s.fx.hoopFx(q, s.col, 8, 12, 2.8, 0, s.yaw); }],
      [0.36, s => { const m = s.me(3); s.fx.beamFx(m, V(m.x, m.y + 36, m.z), s.col, 1.6, 1.5); s.fx.beamFx(m, V(m.x, m.y + 36, m.z), '#ffffff', 0.6, 1.5); }],
      [0.64, s => { s.flash(); s.boom(); for (let k = -4; k <= 9; k++) { const q = s.line(k * 3); s.fx.pillarFx(q, k % 2 ? s.col : s.hot, 44 - Math.abs(k) * 3, 1.6, 1.1); s.fx.burst(q, s.col, 10, 5, 10, 1.4); } s.fx.crescent(s.line(-8, 4), s.line(34, 4), s.col, 14, 0.8); }],
      [0.78, s => { s.dark(false); s.flash(); s.boom(); s.fx.orbFx(s.on(0, 4), s.col, 2, 20, 1, 0.75); }]]
  }
};

export function makeCine(C) {
  let cur = null;
  const el = document.createElement('div'); el.className = 'fw-cine'; el.hidden = true;
  el.innerHTML = '<div class="lbar t"></div><div class="lbar b"></div><div class="fdim"></div><div class="fl"></div><div class="ttl"><small></small><b></b><i></i></div>';
  C.root.appendChild(el);
  const q = s => el.querySelector(s);

  function play(key, style, boss, done) {
    const D = FINISHERS[key]; if (!D) return false;
    const you = C.you, F = V(boss.pos.x - you.pos.x, 0, boss.pos.z - you.pos.z); if (F.lengthSq() < 0.01) F.set(0, 0, 1); F.normalize();
    const R = V(F.z, 0, -F.x), B = boss.pos.clone(), yaw = Math.atan2(F.x, F.z), y0 = C.floor(B.x, B.z);
    const at = (d, side, h) => V(B.x - F.x * (boss.rad + d) + R.x * side, y0 + h, B.z - F.z * (boss.rad + d) + R.z * side);
    const me = V(0, 0, 0);
    const s = {
      fx: C.fx, col: style.color, hot: style.hot, F, R, yaw, sfx: C.sfx, shake: C.shake,
      me: (h = 0) => V(me.x, me.y + h, me.z),
      on: (side, h) => V(B.x + R.x * side - F.x * 2, y0 + h, B.z + R.z * side - F.z * 2),
      ground: () => V(B.x, y0, B.z),
      line: (d, h = 0.3) => V(B.x + F.x * d, y0 + h, B.z + F.z * d),
      flash: () => { if (window.PRSettings && !PRSettings.get('flash')) return; const f = q('.fl'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); },
      dark: on => q('.fdim').classList.toggle('on', on),
      boom: () => { C.shake(1.2); C.sfx('finisher'); }
    };
    el.style.setProperty('--fc', style.color); q('.ttl small').textContent = style.name; q('.ttl b').textContent = D.name; q('.ttl i').textContent = D.line;
    el.hidden = false; q('.fdim').classList.remove('on'); C.root.classList.add('cine'); C.sfx('charge');
    cur = { D, s, at, t: 0, dur: 5.2, i: 0, ev: D.ev.slice().sort((a, b) => a[0] - b[0]), me, B, y0, yaw, done, boss };
    return true;
  }
  function update(dt, T) {
    const c = cur; if (!c) return false;
    c.t += dt; const u = Math.min(1, c.t / c.dur), D = c.D, { s } = c;
    const [d, side, h, spin] = track(D.body, u), p = c.at(d, side, h);
    c.me.copy(p); C.you.pos.copy(p);
    const pl = C.player(); pl.root.position.copy(p); pl.root.rotation.y = c.yaw + (spin || 0);
    pl.animate(T, dt, D.pose(u));
    while (c.i < c.ev.length && u >= c.ev[c.i][0]) c.ev[c.i++][1](s);
    const [az, dist, ch, f, ly] = track(D.cam, u);
    const focus = p.clone().lerp(V(c.B.x, c.y0, c.B.z), f); focus.y = p.y * (1 - f) + c.y0 * f;
    const a = c.yaw + Math.PI + az, pos = V(focus.x + Math.sin(a) * dist, focus.y + ch, focus.z + Math.cos(a) * dist);
    pos.y = Math.max(pos.y, C.floor(pos.x, pos.z) + 0.8);
    const shk = window.PRSettings && !PRSettings.get('shake') ? 0 : C.shaking() * 0.45;
    C.cam.position.set(pos.x + rnd(-shk, shk), pos.y + rnd(-shk, shk), pos.z + rnd(-shk, shk)); C.cam.lookAt(focus.x, focus.y + ly, focus.z);
    el.classList.toggle('named', u > 0.05 && u < 0.5);
    if (u >= 1) {
      cur = null; el.hidden = true; C.root.classList.remove('cine'); el.classList.remove('named');
      const back = c.at(Math.max(5, d), 0, 0); back.y = C.floor(back.x, back.z); C.you.pos.copy(back); c.done();
    }
    return true;
  }
  return { play, update, get on() { return !!cur; } };
}
