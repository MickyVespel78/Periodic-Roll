/* Animation and particles for the 118 element Atomix (models/z<N>.bin).
   Every attack is three beats: wind up, strike, settle. A move is two key poses (the coil and the impact) blended by time,
   on top of an idle and a gait chosen by body plan. Conventions: +Z forward, rx>0 tips forward or swings a hanging limb back. */
import * as THREE from './vendor/three.module.min.js';

const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const c01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const sm = v => { v = c01(v); return v * v * (3 - 2 * v); };
const outBack = v => { v = c01(v) - 1; return 1 + v * v * (2.7 * v + 1.7); };

/* ---------- beats: w = how coiled, s = how far into the hit. Impact lands at u = 0.44, when damage is dealt. ---------- */
function beats(u) {
  const w = u < 0.3 ? sm(u / 0.3) : u < 0.44 ? 1 - sm((u - 0.3) / 0.12) : 0;
  const s = u < 0.3 ? 0 : u < 0.44 ? outBack((u - 0.3) / 0.14) : u < 0.62 ? 1 - (u - 0.44) * 0.35 : (1 - 0.063) * (1 - sm((u - 0.62) / 0.38));
  return [w, s];
}

/* ---------- key poses ----------
   b: bone -> [rx, ry, rz]; 'x*' mirrors to _L and _R (ry and rz flip on the right). at: [forward, up], lean: whole-body pitch, turn: whole-body yaw */
const K = (b, at = [0, 0], lean = 0, turn = 0) => ({ b, at, lean, turn });
const ATK = {
  punch: [
    K({ Body: [0.05, -0.55], Chest: [-0.1, -0.45], Head: [0.1, 0.6], ArmU_R: [0.7, 0, -0.5], ArmL_R: [-2.1], ArmU_L: [-1.1, 0, 0.3], ArmL_L: [-1.5], Thigh_L: [-0.35], Shin_L: [0.4], Thigh_R: [0.3], Shin_R: [0.25] }, [-0.25, -0.06]),
    K({ Body: [0.2, 0.45], Chest: [0.2, 0.55], Head: [-0.05, -0.55], ArmU_R: [-1.55, 0, 0.1], ArmL_R: [-0.05], ArmU_L: [0.55, 0, 0.35], ArmL_L: [-1.9], Thigh_L: [-0.7], Shin_L: [0.6], Thigh_R: [0.55], Shin_R: [0.15] }, [0.75, -0.1], 0.06)],
  claw: [
    K({ Body: [-0.2, -0.3], Chest: [-0.25, -0.35], Head: [0.1, 0.4], Jaw: [0.5], ArmU_R: [-2.6, 0, -0.7], ArmL_R: [-0.9], Hand_R: [-0.6], ArmU_L: [-1.0, 0, 0.8], ArmL_L: [-1.0], Neck: [-0.25], FU_R: [-1.4, 0, -0.4], FL_R: [-0.8], BU_L: [0.2], BU_R: [0.2] }, [-0.2, 0.08], -0.16),
    K({ Body: [0.35, 0.35], Chest: [0.3, 0.45], Head: [-0.1, -0.4], Jaw: [0.7], ArmU_R: [-0.5, 0, 0.75], ArmL_R: [-0.2], Hand_R: [0.6], ArmU_L: [0.5, 0, 0.6], ArmL_L: [-0.6], Neck: [0.25], FU_R: [-0.7, 0, 0.7], FL_R: [0.1], FF_R: [0.5], BU_L: [0.35], BU_R: [0.35] }, [0.85, -0.04], 0.12, -0.12)],
  slash: [
    K({ Body: [-0.12, -0.75], Chest: [-0.15, -0.5], Head: [0.08, 0.9], ArmU_R: [-2.5, -0.4, -1.0], ArmL_R: [-1.0], Weapon: [-0.5, 0, -0.3], Weapon_L: [-0.4], ArmU_L: [-0.9, 0, 0.5], ArmL_L: [-1.2], Thigh_R: [0.35], Shin_R: [0.3], Thigh_L: [-0.3], Shin_L: [0.35] }, [-0.3, -0.06]),
    K({ Body: [0.3, 0.7], Chest: [0.2, 0.55], Head: [-0.05, -0.85], ArmU_R: [-0.75, 0.3, 0.55], ArmL_R: [-0.25], Weapon: [0.9, 0, 0.4], Weapon_L: [0.7], ArmU_L: [0.35, 0, 0.9], ArmL_L: [-0.5], Thigh_L: [-0.75], Shin_L: [0.65], Thigh_R: [0.6], Shin_R: [0.2] }, [0.8, -0.12], 0.08, 0.15)],
  smash: [
    K({ Body: [-0.3], Chest: [-0.4], Head: [-0.2], Jaw: [0.4], ArmU_R: [-3.0, 0, -0.15], ArmL_R: [-0.7], Weapon: [-0.7], ArmU_L: [-2.7, 0, 0.15], ArmL_L: [-0.8], Thigh_L: [-0.2], Thigh_R: [0.15] }, [-0.2, 0.22], -0.1),
    K({ Body: [0.6], Chest: [0.45], Head: [-0.3], Jaw: [0.6], ArmU_R: [-0.85, 0, 0.05], ArmL_R: [-0.1], Weapon: [1.0], ArmU_L: [-0.75, 0, -0.05], ArmL_L: [-0.2], Thigh_L: [-0.95], Shin_L: [1.1], Thigh_R: [-0.3], Shin_R: [1.0] }, [0.65, -0.34], 0.1)],
  stab: [
    K({ Body: [-0.2], Head: [0.2], Abdomen: [-0.7], Fang_L: [-0.3, 0, 0.6], Fang_R: [-0.3, 0, -0.6], 'Leg0U*': [-0.5, 0, 0.7], 'Leg1U*': [-0.2, 0, 0.3] }, [-0.35, 0.12], -0.28),
    K({ Body: [0.25], Head: [0.1], Abdomen: [1.1], Fang_L: [0.5, 0, -0.2], Fang_R: [0.5, 0, 0.2], 'Leg0U*': [-0.9, 0, -0.1], 'Leg1U*': [-0.35] }, [0.9, -0.05], 0.22)],
  pincer: [
    K({ Body: [-0.15], Head: [0.1], ArmU_L: [-0.5, 0.8, 0.5], ArmU_R: [-0.5, -0.8, -0.5], ArmL_L: [-0.4, 0.3], ArmL_R: [-0.4, -0.3], Pinch_L: [0, 0.8], Pinch_R: [0, -0.8] }, [-0.25, 0.1], -0.2),
    K({ Body: [0.15], ArmU_L: [-0.3, -0.45], ArmU_R: [-0.3, 0.45], ArmL_L: [0.1, -0.5], ArmL_R: [0.1, 0.5], Pinch_L: [0, -0.25], Pinch_R: [0, 0.25] }, [0.75, 0], 0.1)],
  bite: [
    K({ Body: [-0.1], Chest: [-0.2], Neck: [-0.55], Neck1: [-0.3], Neck2: [-0.3], Neck3: [-0.1], Head: [0.35], Jaw: [1.0], ArmU_L: [-0.5, 0, 0.5], ArmU_R: [-0.5, 0, -0.5], 'BU*': [-0.25], 'BL*': [0.4], 'Thigh*': [-0.25], 'Shin*': [0.4], Tail1: [-0.2], Tail2: [-0.2] }, [-0.45, -0.1], -0.1),
    K({ Body: [0.15], Chest: [0.2], Neck: [0.45], Neck1: [0.35], Neck2: [0.2], Neck3: [0.1], Head: [-0.15], Jaw: [-0.02], ArmU_L: [-1.3, 0, 0.2], ArmU_R: [-1.3, 0, -0.2], 'FU*': [-0.6], 'BU*': [0.45], 'Thigh*': [0.35], Tail1: [0.15], Tail2: [0.15] }, [1.05, -0.06], 0.14)],
  charge: [
    K({ Body: [0.12], Chest: [0.2], Neck: [0.45], Head: [0.35], 'FU*': [0.35], 'FL*': [-0.9], 'BU*': [-0.55], 'BL*': [0.85], 'Leg0U*': [-0.4, 0, 0.4], Abdomen: [0.3], Tail1: [-0.6] }, [-0.55, -0.16], 0.05),
    K({ Body: [-0.05], Chest: [0.05], Neck: [0.2], Head: [-0.25], Jaw: [0.5], 'FU*': [-0.8], 'FL*': [-0.1], 'BU*': [0.85], 'BL*': [-0.1], 'Leg0U*': [0.3], Tail1: [0.3] }, [1.25, 0.1], 0.04)],
  breath: [
    K({ Body: [-0.2], Chest: [-0.3], Neck1: [-0.4], Neck2: [-0.3], Neck3: [-0.1], Head: [-0.1], Jaw: [0.15], 'W1*': [0, -0.2, 0.75], 'W2*': [0, 0, 0.35], 'FU*': [-0.3], 'BL*': [0.25], Tail1: [-0.25] }, [-0.35, 0.1], -0.14),
    K({ Body: [0.15], Chest: [0.2], Neck1: [0.35], Neck2: [0.15], Neck3: [-0.1], Head: [-0.2], Jaw: [1.0], 'W1*': [0, 0.35, -0.15], 'W2*': [0, 0.3, -0.2], 'FU*': [0.2], Tail1: [0.2], Tail2: [0.15] }, [0.4, -0.08], 0.12)],
  cast: [
    K({ Body: [-0.15, -0.3], Chest: [-0.2, -0.2], Head: [-0.15, 0.4], ArmU_R: [0.3, 0, -1.3], ArmL_R: [-1.7], Weapon: [-0.4], ArmU_L: [-2.3, 0, 0.5], ArmL_L: [-0.6], 'W1*': [0, -0.2, 0.55], Tail1: [-0.3] }, [-0.2, 0.3]),
    K({ Body: [0.2, 0.2], Chest: [0.15, 0.25], Head: [0, -0.3], ArmU_R: [-1.6, 0, 0.15], ArmL_R: [-0.1], Hand_R: [-0.7], Weapon: [1.0], ArmU_L: [-1.5, 0, -0.1], ArmL_L: [-0.15], Hand_L: [-0.7], 'W1*': [0, 0.3, -0.1], Tail1: [0.35] }, [0.35, 0.05], 0.1)],
  slam: [
    K({ Mid: [-0.4], Top: [-0.45], Head: [-0.2], ArmU_L: [-2.6, 0, 0.6], ArmU_R: [-2.6, 0, -0.6], ArmL_L: [-0.6], ArmL_R: [-0.6] }, [-0.3, 0.55], -0.1),
    K({ Mid: [0.55], Top: [0.55], Head: [0.2], ArmU_L: [-0.9, 0, 0.1], ArmU_R: [-0.9, 0, -0.1], ArmL_L: [-0.1], ArmL_R: [-0.1] }, [0.8, -0.12], 0.1)],
  whip: [
    K({ Body: [-0.25], Head: [-0.15], 'T0_1': [-1.5, 0, 0], 'T1_1': [-1.0], 'T7_1': [-1.0], 'T0_2': [-0.5], 'T0_3': [-0.4], 'T1_2': [-0.3], 'T7_2': [-0.3] }, [-0.3, 0.25], -0.2),
    K({ Body: [0.25], Head: [0.1], 'T0_1': [-1.1], 'T1_1': [-0.9], 'T7_1': [-0.9], 'T0_2': [0.2], 'T0_3': [0.4], 'T0_4': [0.5], 'T1_2': [0.25], 'T7_2': [0.25] }, [0.7, 0], 0.18)],
  dive: [
    K({ Body: [-0.3], Neck: [-0.3], Head: [0.2], Jaw: [0.6], 'W1*': [0, -0.3, 1.0], 'W2*': [0, 0, 0.4], 'Thigh*': [-0.8], Tail1: [-0.4] }, [-0.35, 0.8], -0.25),
    K({ Body: [0.4], Neck: [0.2], Head: [0.1], Jaw: [0.8], 'W1*': [0, 0.9, 0.35], 'W2*': [0, 0.8, 0], 'W3*': [0, 0.5, 0], 'Thigh*': [-1.2], 'Foot*': [-0.5], Tail1: [0.3] }, [1.3, -0.1], 0.35)]
};
/* guard: forearms up, head low, weight back. Bones a body does not have are skipped. */
const GUARD = K({ Body: [0.1], Head: [0.3], Neck: [0.25], ArmU_R: [-1.15, 0, 0.35], ArmL_R: [-1.7], ArmU_L: [-1.15, 0, -0.35], ArmL_L: [-1.7], Shield: [-0.4], 'W1*': [0, 0.8, 0.1], 'FL*': [-0.35], 'BU*': [-0.3], 'BL*': [0.45], 'Thigh*': [-0.3], 'Shin*': [0.55], Mid: [-0.2], 'Leg0U*': [-0.4, 0, 0.5] }, [-0.2, -0.14], 0.02);

/* ---------- apply ---------- */
function add(M, key, r, k) {
  const i = M.idx[key]; if (i === undefined || !k) return;
  const o = M.objs[i]; o.rotation.x += (r[0] || 0) * k; o.rotation.y += (r[1] || 0) * k; o.rotation.z += (r[2] || 0) * k;
}
function pose(M, P, k, out) {
  if (!k) return;
  for (const n in P.b) {
    const r = P.b[n];
    if (n.endsWith('*')) { const base = n.slice(0, -1); add(M, base + '_L', r, k); add(M, base + '_R', [r[0], -(r[1] || 0), -(r[2] || 0)], k); }
    else add(M, n, r, k);
  }
  out.f += P.at[0] * k; out.u += P.at[1] * k; out.lean += P.lean * k; out.turn += P.turn * k;
}

/* bone lists per model, worked out once */
function rig(M) {
  if (M.rg) return M.rg;
  const g = { tail: [], orbit: [], wing: [], legs: [], crawl: [], tent: [], coil: [], neck: [], cape: [] };
  M.bones.forEach((b, i) => {
    const n = b.n, side = /_L(\d|_|$)/.test(n) ? 1 : /_R(\d|_|$)/.test(n) ? -1 : 0; let m;
    if ((m = n.match(/^Tail(\d+)/))) g.tail.push([i, +m[1] - 1]);
    else if ((m = n.match(/^Orbit(\d+)/))) g.orbit.push([i, +m[1] - 1]);
    else if ((m = n.match(/^W(\d)_/))) g.wing.push([i, +m[1] - 1, side]);
    else if ((m = n.match(/^Leg(\d+)([UL])_/))) g.crawl.push([i, +m[1], m[2] === 'U', side]);
    else if ((m = n.match(/^T(\d+)_(\d+)/))) g.tent.push([i, +m[1], +m[2] - 1]);
    else if ((m = n.match(/^Cape(\d)/))) g.cape.push([i, +m[1] - 1]);
    else if ((m = n.match(/^(Thigh|Shin|Foot|FU|FL|FF|BU|BL|BF)_/))) g.legs.push([i, m[1], side]);
  });
  return M.rg = g;
}

function idle(M, t, plan) {
  const g = rig(M), o = i => M.objs[i], br = sin(t * 1.7);
  const set = (n, x, y, z) => add(M, n, [x, y, z], 1);
  set('Body', br * 0.014, 0, sin(t * 0.8) * 0.012); set('Chest', br * 0.022, 0, 0);
  const look = sin(t * 0.53) * 0.16 + sin(t * 1.31) * 0.05;
  set('Neck', sin(t * 1.1) * 0.035, look * 0.5, 0); set('Head', sin(t * 0.9) * 0.03 - br * 0.01, look * 0.6, sin(t * 0.37) * 0.04);
  set('Jaw', 0.03 + Math.max(0, sin(t * 0.7)) * 0.06, 0, 0);
  for (const [sd, s] of [['L', 1], ['R', -1]]) { set('ArmU_' + sd, br * 0.03, 0, s * (0.05 + br * 0.025)); set('ArmL_' + sd, -0.08 + sin(t * 1.7 - 0.6) * 0.04, 0, 0); }
  set('Shield', 0, br * 0.03, 0); set('Weapon', br * 0.035, 0, 0);
  for (const [i, c] of g.tail) { o(i).rotation.y += sin(t * 1.4 - c * 0.55) * (0.08 + c * 0.012); o(i).rotation.x += sin(t * 1.1 - c * 0.5) * 0.035; }
  for (const [i, c] of g.cape) o(i).rotation.x += 0.06 + sin(t * 1.5 - c * 0.9) * 0.07;
  for (const [i, c, s] of g.wing) { const fast = plan === 'fairy' ? 9 : plan === 'bird' ? 2.6 : 1.5, amp = plan === 'fairy' ? 0.45 : plan === 'bird' ? 0.3 : 0.14; o(i).rotation.z += s * sin(t * fast - c * 0.75) * amp; o(i).rotation.y += s * Math.max(0, cos(t * fast - c * 0.75)) * amp * 0.4 * c; }
  for (const [i, leg, up, s] of g.crawl) { o(i).rotation.z += s * sin(t * 2.2 + leg * 1.7 + s) * (up ? 0.035 : -0.03); }
  for (const [i, arm, c] of g.tent) { o(i).rotation.x += sin(t * 1.6 - c * 0.8 + arm * 0.9) * (0.06 + c * 0.015); o(i).rotation.z += cos(t * 1.2 - c * 0.7 + arm) * 0.05; }
  for (const [i, n] of g.orbit) {
    const r = o(i).rotation, sp = (n % 2 ? -1 : 1) * (0.7 + n * 0.16);
    if (plan === 'astrolabe') { if (n === 0) r.y += t * sp; else if (n === 1) r.x += t * sp * 0.8; else r.z += t * sp * 0.7; }
    else r.y += t * sp;
  }
  if (plan === 'blob') { set('Mid', br * 0.05, 0, sin(t * 1.1) * 0.06); set('Top', -br * 0.04, 0, sin(t * 1.1 - 0.8) * 0.08); }
  if (plan === 'spirit') { set('Body', 0, sin(t * 0.6) * 0.1, sin(t * 1.0) * 0.05); }
}

/* gaits. Returns how much the body bobs */
function walk(M, wt, k, plan) {
  const g = rig(M), o = i => M.objs[i];
  if (!k) return 0;
  const biped = plan === 'biped' || plan === 'neon' || plan === 'raptor' || plan === 'fairy' || plan === 'bird';
  for (const [i, part, s] of g.legs) {
    const r = o(i).rotation;
    if (biped) { const a = wt + (s > 0 ? 0 : PI); if (part === 'Thigh') r.x += -sin(a) * 0.62 * k; else if (part === 'Shin') r.x += Math.max(0, cos(a)) * 1.0 * k; else r.x += (sin(a) * 0.3 - Math.max(0, cos(a)) * 0.35) * k; }
    else { /* four legs trot on the diagonals */
      const front = part[0] === 'F', a = wt + (s > 0 ? 0 : PI) + (front ? 0 : PI), lift = Math.max(0, cos(a));
      if (part[1] === 'U') r.x += -sin(a) * 0.55 * k; else if (part[1] === 'L') r.x += lift * (front ? -0.75 : 0.85) * k; else r.x += -lift * 0.35 * k;
    }
  }
  if (biped) { for (const [sd, ph, s] of [['L', PI, 1], ['R', 0, -1]]) { add(M, 'ArmU_' + sd, [-sin(wt + ph) * 0.45, 0, s * 0.04], k); add(M, 'ArmL_' + sd, [-0.25 - Math.max(0, sin(wt + ph)) * 0.35], k); } add(M, 'Chest', [0.06, sin(wt) * 0.12, 0], k); add(M, 'Body', [0.05, -sin(wt) * 0.08, sin(wt) * 0.04], k); }
  else { add(M, 'Body', [sin(wt * 2) * 0.03, 0, sin(wt) * 0.04], k); add(M, 'Neck', [sin(wt * 2 + 1) * 0.07, 0, 0], k); }
  for (const [i, leg, up, s] of g.crawl) { const a = wt * 1.3 + leg * PI + (s > 0 ? 0 : PI); const r = o(i).rotation; if (up) { r.y += s * sin(a) * 0.35 * k; r.z += s * Math.max(0, cos(a)) * 0.3 * k; } else r.z -= s * Math.max(0, cos(a)) * 0.2 * k; }
  for (const [i, arm, c] of g.tent) o(i).rotation.x += sin(wt - c * 0.9 + arm * 1.6) * 0.22 * k + (c === 0 ? 0.25 * k : 0);
  for (const [i, c] of g.tail) o(i).rotation.y += sin(wt * 0.5 - c * 0.7) * 0.18 * k;
  for (const [i, c, s] of g.wing) o(i).rotation.z += s * sin(wt * 1.2 - c * 0.7) * 0.3 * k;
  if (plan === 'spirit' || plan === 'vortex' || plan === 'astrolabe' || plan === 'entity' || plan === 'balloon' || plan === 'fairy') { add(M, 'Body', [0.25], k); add(M, 'Head', [-0.15], k); add(M, 'ArmU_L', [0.5, 0, 0.2], k); add(M, 'ArmU_R', [0.5, 0, -0.2], k); return sin(wt) * 0.05; }
  if (plan === 'blob') { add(M, 'Mid', [sin(wt) * 0.2], k); add(M, 'Top', [sin(wt - 1) * 0.25], k); return Math.abs(sin(wt * 0.7)) * 0.3; }
  return Math.abs(sin(wt)) * (plan === 'crawler' ? 0.03 : 0.09);
}

/* ---------- a real snake bite ----------
   coil the neck back into an S with the mouth gaping, throw the head out in a fraction of a second,
   snap the jaws shut, shake, and draw back. necks: each a list of bones from base to skull. */
export function serpentBite(M, u, necks, heads, jaws, amp = 1) {
  let reach = 0, drop = 0;
  necks.forEach((neck, h) => {
    const v = c01(u - (h ? 0.05 * h : 0));            // extra heads follow a beat behind
    const wind = v < 0.3 ? sm(v / 0.3) : v < 0.4 ? 1 - sm((v - 0.3) / 0.07) : 0;
    const out = v < 0.3 ? 0 : v < 0.4 ? sm((v - 0.3) / 0.09) : v < 0.64 ? 1 : 1 - sm((v - 0.64) / 0.34);
    const shut = sm((v - 0.4) / 0.045), shake = v > 0.43 && v < 0.64 ? sin(v * 120) * (0.64 - v) * 0.9 : 0;
    const tremble = v > 0.14 && v < 0.3 ? sin(v * 190) * 0.02 : 0;
    const n = neck.length, low = Math.max(1, n >> 1), up = Math.max(1, n - low);
    neck.forEach((o, i) => {
      const lower = i < low;
      o.rotation.x += (wind * (lower ? -0.9 / low : 1.15 / up) + out * (lower ? 1.0 / low : 0.4 / up)) * amp;
      o.rotation.y += tremble + (lower ? 0 : shake * 0.35) + (h ? 0 : wind * sin(i * 1.7) * 0.05);
      o.position.copy(o.userData.rest); if (i) o.position.multiplyScalar(1 + (out * 0.3 - wind * 0.14) * amp);
    });
    const hd = heads[h], jw = jaws[h];
    if (hd) { hd.rotation.x += wind * -0.05 + out * -0.85; hd.rotation.y += shake; hd.rotation.z += shake * 0.6; hd.position.copy(hd.userData.rest).multiplyScalar(1 - wind * 0.1 + out * 0.4); }
    if (jw) { const gape = v < 0.4 ? sm(v / 0.26) * 1.25 : v < 0.64 ? 1.25 * (1 - shut) - 0.04 * shut : 0.05 * sm((v - 0.64) / 0.3); jw.rotation.x = gape; }
    if (!h) { reach = out - wind * 0.45; drop = wind; }
  });
  return { reach, drop };
}

export function animateRoster(B, t) {
  const M = B.model, p = B.pose, d = M.data, plan = d.plan, atk = ATK[d.atk] || ATK.claw;
  const wk = p.walk || 0, wt = p.wt || 0, hit = p.hit || 0, act = p.act;
  for (const o of M.objs) { o.rotation.set(0, 0, 0); o.position.copy(o.userData.rest); }
  const out = { f: 0, u: 0, lean: 0, turn: 0 };
  const bob = walk(M, wt, wk, plan);
  idle(M, t, plan);
  let w = 0, s = 0, P = atk, guard = 0, sq = 0;
  const snakeBite = plan === 'serpent' && act && act.k === 'attack';
  if (snakeBite) { /* handled below */ }
  else if (act && act.k === 'attack') { [w, s] = beats(act.u); }
  else if (act && act.k === 'special') { /* a longer gathering, then everything released at once */
    const u = act.u; P = ATK.cast; w = u < 0.34 ? sm(u / 0.34) : 1 - sm((u - 0.34) / 0.08); s = u < 0.34 ? 0 : u < 0.46 ? outBack((u - 0.34) / 0.12) : u < 0.75 ? 1 : 1 - sm((u - 0.75) / 0.25);
    if (plan === 'dragon') P = ATK.breath; else if (plan === 'crawler') P = d.atk === 'pincer' ? ATK.pincer : ATK.stab; else if (plan === 'quad' || plan === 'raptor') P = ATK.breath; else if (plan === 'bird') P = ATK.dive; else if (plan === 'blob') P = ATK.slam; else if (plan === 'tentacle') P = ATK.whip;
    if (u < 0.34) { const sh = sin(u * 150) * 0.025 * w; add(M, 'Head', [sh, sh, 0], 1); add(M, 'Chest', [0, sh, 0], 1); }
  } else { w = c01(p.rear || 0); s = c01(p.lunge || 0); }
  guard = c01(p.guard || 0);
  if (guard > 0.01) { pose(M, GUARD, guard, out); w *= 1 - guard; s *= 1 - guard; }
  pose(M, P[0], w, out); pose(M, P[1], s, out);
  if (hit > 0.01) { add(M, 'Chest', [-0.35], hit); add(M, 'Body', [-0.18], hit); add(M, 'Head', [-0.4, 0.2], hit); add(M, 'Neck', [-0.25], hit); add(M, 'Mid', [-0.4], hit); add(M, 'ArmU_L', [-0.4, 0, 0.7], hit); add(M, 'ArmU_R', [-0.4, 0, -0.7], hit); out.f -= hit * 0.2; }
  if (p.jaw && !act) add(M, 'Jaw', [0.7], p.jaw);
  if (snakeBite) {
    const get = n => M.idx[n] === undefined ? null : M.objs[M.idx[n]], neck = ['Neck1', 'Neck2', 'Neck3', 'Neck4'].map(get).filter(Boolean);
    const r = serpentBite(M, act.u, [neck], [get('Head')], [get('Jaw')]);
    out.f += r.reach * 0.5; out.u += r.drop * 0.06 - Math.max(0, r.reach) * 0.05; out.lean += r.reach * 0.14;
  }
  /* squash on the coil, stretch on the hit: most for soft bodies, a touch for everyone else */
  sq = (s - w) * (plan === 'blob' || plan === 'balloon' ? 0.16 : plan === 'biped' || plan === 'neon' || plan === 'quad' ? 0.025 : 0.04);
  const s0 = B.scale, breathe = sin(t * 1.7) * 0.008;
  B.inner.scale.set(s0 * (1 - sq * 0.4), s0 * (1 - Math.abs(sq) * 0.2 + breathe + (w > s ? -sq * 0.1 : 0)), s0 * (1 + sq));
  const size = B.size.y || 2, hover = B.float ? sin(t * 1.6) * 0.09 : 0;
  B.inner.position.set(0, B.baseY + hover + (out.u * 0.55 + bob) * Math.min(1.4, size / 2), out.f * 0.55);
  B.inner.rotation.set(out.lean, out.turn + (B.float ? 0 : sin(t * 0.38) * 0.02), hit > 0.3 ? sin(t * 60) * 0.03 * hit : 0);
}

/* ---------- particles: flames, sparks, mist, bubbles and arcs that ride on a bone ---------- */
const VERT = `
attribute vec4 seed; uniform float uT, uSize, uR, uPx, uKind, uSpeed; varying float vA; varying float vS;
void main(){
  float life = fract(uT * uSpeed * (0.6 + seed.w * 0.8) + seed.w * 7.31);
  vec3 d = seed.xyz * 2.0 - 1.0; vec3 q = position; float a = 1.0, k = 1.0;
  if (uKind < 0.5) { q += d * uR * (1.0 - life * 0.6); q.y += life * uR * 3.2; q.x += sin(uT * 7.0 + seed.w * 20.0) * uR * 0.18 * life; k = 1.0 - life * 0.75; a = smoothstep(0.0, 0.12, life) * (1.0 - life); }
  else if (uKind < 1.5) { float f = floor(uT * 9.0 + seed.w * 9.0); q += d * uR * (0.6 + life * 1.1) + (vec3(fract(f * 0.137 + seed.x), fract(f * 0.251 + seed.y), fract(f * 0.373 + seed.z)) - 0.5) * uR * 0.5; k = 0.5 + 0.5 * step(0.5, fract(f * 0.61)); a = 1.0 - life * life; }
  else if (uKind < 2.5) { q += d * uR * (0.8 + life * 1.2); q.y += life * uR * 1.1; q.x += sin(uT * 0.9 + seed.w * 12.0) * uR * 0.3; k = 0.6 + life; a = smoothstep(0.0, 0.3, life) * (1.0 - life) * 0.55; }
  else if (uKind < 3.5) { q += d * uR; q.y += (life - 0.3) * uR * 2.6; q.x += sin(uT * 3.0 + seed.w * 30.0) * uR * 0.15; a = smoothstep(0.0, 0.2, life) * (1.0 - smoothstep(0.8, 1.0, life)); }
  else if (uKind < 4.5) { q += d * uR * 0.7; q.y -= life * life * uR * 4.0; a = 1.0 - smoothstep(0.7, 1.0, life); k = 1.0 - life * 0.4; }
  else { float an = seed.w * 6.2832 + uT * (0.4 + seed.y) * (seed.x > 0.5 ? 1.0 : -1.0); float rr = uR * (0.7 + seed.z * 0.6); q += vec3(cos(an) * rr, d.y * uR * 0.8 + sin(uT * 1.3 + seed.w * 9.0) * uR * 0.15, sin(an) * rr); a = 0.55 + 0.45 * sin(uT * 3.0 + seed.w * 40.0); }
  vec4 mv = modelViewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * mv;
  float sc = length(modelMatrix[0].xyz);
  gl_PointSize = clamp(uSize * k * sc * uPx / max(0.1, -mv.z), 1.0, 160.0); vA = a; vS = life;
}`;
const FRAG = `
uniform vec3 uCol; uniform float uKind, uOp; varying float vA; varying float vS;
void main(){
  vec2 c = gl_PointCoord - 0.5; float r = length(c) * 2.0; if (r > 1.0) discard;
  float a; vec3 col = uCol;
  if (uKind < 0.5) { a = pow(1.0 - r, 1.4); col = mix(uCol + vec3(0.25) * (1.0 - r), uCol * 0.8, vS); }
  else if (uKind < 1.5) { float x = abs(c.x) * abs(c.y); a = max(pow(1.0 - r, 2.5), (1.0 - smoothstep(0.0, 0.012, x)) * (1.0 - r)); }
  else if (uKind < 2.5) { a = pow(1.0 - r, 1.6) * 0.8; }
  else if (uKind < 3.5) { a = smoothstep(0.55, 0.8, r) * (1.0 - smoothstep(0.85, 1.0, r)) + pow(max(0.0, 1.0 - length(c - vec2(-0.15, -0.15)) * 5.0), 1.5); }
  else if (uKind < 4.5) { a = 1.0 - smoothstep(0.55, 1.0, r); }
  else { float q = abs(c.x) * 3.2 + abs(c.y) * 2.1; a = 1.0 - smoothstep(0.8, 1.0, q); col = uCol * (c.x < 0.0 ? 1.15 : 0.7); }
  gl_FragColor = vec4(col, a * vA * uOp);
  #include <colorspace_fragment>
}`;
const KIND = { flame: 0, spark: 1, mist: 2, smoke: 2, bubble: 3, drip: 4, mote: 5 };
const SPEED = [1.1, 0.9, 0.28, 0.4, 0.7, 0.2];
const clock = () => performance.now() / 1000 % 1000;
const sizeV = new THREE.Vector2();

function emitter(e, origin) {
  const col = new THREE.Color(e.c);
  if (e.k === 'bolt') return bolts(e, origin, col);
  const kind = KIND[e.k] ?? 5, n = Math.max(4, Math.round(e.n)), g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), seed = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { pos.set(origin, i * 3); for (let k = 0; k < 4; k++) seed[i * 4 + k] = Math.random(); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  const solid = e.k === 'smoke' || e.k === 'drip';
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: solid ? THREE.NormalBlending : THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uSize: { value: e.s * (kind === 2 ? 2.4 : kind === 1 ? 1.5 : 1.2) }, uR: { value: e.r }, uPx: { value: 600 }, uKind: { value: kind }, uSpeed: { value: e.v || SPEED[kind] }, uCol: { value: col }, uOp: { value: kind === 2 ? 0.45 : 0.85 } } });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.userData.formFx = 1;
  pts.onBeforeRender = (r, scene, cam) => { r.getDrawingBufferSize(sizeV); const rt = r.getRenderTarget(); const h = rt ? rt.height : sizeV.y; m.uniforms.uT.value = clock(); m.uniforms.uPx.value = h / (2 * Math.tan((cam.fov || 50) * PI / 360)); };
  return pts;
}
function bolts(e, origin, col) {
  const strands = Math.max(2, Math.min(7, Math.round(e.n / 4))), seg = 5, g = new THREE.BufferGeometry(), pos = new Float32Array(strands * seg * 6);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
  const ln = new THREE.LineSegments(g, m); ln.frustumCulled = false; ln.userData.formFx = 1; let last = -1;
  ln.onBeforeRender = () => {
    const f = Math.floor(clock() * 14); if (f === last) return; last = f; let o = 0; const R = e.r;
    for (let s = 0; s < strands; s++) {
      const on = Math.random() < 0.7, dir = [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5], L = Math.hypot(...dir) || 1;
      let a = origin.map((v, i) => v + dir[i] / L * R * 0.35);
      for (let k = 1; k <= seg; k++) { const b = origin.map((v, i) => v + dir[i] / L * R * (0.35 + k / seg * 1.1) + (Math.random() - 0.5) * R * 0.45); pos.set(on ? a : origin, o); pos.set(on ? b : origin, o + 3); o += 6; a = b; }
    }
    g.attributes.position.needsUpdate = true;
  };
  return ln;
}
/* hang every emitter of a model header on its bone. Positions in the header are in bind pose. */
export function attachFx(B, list) {
  const M = B.model;
  for (const e of list || []) {
    const i = M.idx[e.b] ?? 0, b = M.bones[i];
    M.objs[i].add(emitter(e, e.off || [e.p[0] - b.h[0], e.p[1] - b.h[1], e.p[2] - b.h[2]]));
  }
}

/* ---------- the four hand-built favourites get their extra flair here ---------- */
const E = (k, b, c, s, n, r, off = [0, 0, 0]) => ({ k, b, c, s, n, r, off });
const KEPT_FX = {
  cobra: [E('mist', 'Head_M', '#8aff3a', 1.3, 14, 0.7, [0, 0, 1.5]), E('spark', 'Spine_10', '#c8ff6a', 0.35, 26, 2.2), E('mist', 'Spine_2', '#5ad81a', 2.2, 16, 2.4)],
  seaborg: [E('mote', 'Head', '#8afff0', 0.4, 22, 2.4), E('bubble', 'Spine_34', '#9ff8ff', 0.4, 22, 2.6), E('mist', 'Tail_28', '#3ad8d0', 2.0, 16, 2.6)],
  rooster: [E('bolt', 'Body2', '#d85aff', 0.4, 12, 1.7), E('spark', 'Body2', '#ff5ab8', 0.22, 24, 1.8), E('spark', 'T3', '#c07aff', 0.2, 14, 0.8)],
  eagle: ['L', 'R'].flatMap(s => [E('flame', 'W2_' + s, '#ff2a2a', 0.55, 18, 0.7, [s === 'L' ? 0.8 : -0.8, -0.1, -0.3]), E('flame', 'W3_' + s, '#ff5a3a', 0.6, 20, 0.8, [s === 'L' ? 1.2 : -1.2, -0.1, -0.2])]).concat([E('spark', 'Body2', '#ff6a5a', 0.2, 16, 1.4)])
};
/* a radiation sign on the middle cobra's brow and uranium crystals circling it */
function cobraFlair(B) {
  const M = B.model, head = M.objs[M.idx.Head_M]; if (!head) return;
  const glow = new THREE.MeshStandardMaterial({ color: '#10240a', emissive: '#c8ff2a', emissiveIntensity: 1.1, side: THREE.DoubleSide }), back = new THREE.MeshStandardMaterial({ color: '#0c0f0c', roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide });
  const sign = new THREE.Group(); sign.add(new THREE.Mesh(new THREE.CircleGeometry(0.36, 24), back));
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.065, 16), glow); dot.position.z = 0.012; sign.add(dot);
  for (let i = 0; i < 3; i++) { const blade = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.3, 10, 1, PI / 2 - PI / 6 + i * PI * 2 / 3, PI / 3), glow); blade.position.z = 0.012; sign.add(blade); }
  sign.position.set(0, 0.74, 0.5); sign.rotation.x = -0.75; sign.traverse(o => { o.userData.formFx = 1; }); head.add(sign);
  const gem = new THREE.OctahedronGeometry(0.34, 0), mat = new THREE.MeshStandardMaterial({ color: '#143a08', emissive: '#6aff1a', emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.4, flatShading: true });
  for (let i = 0; i < 7; i++) {
    const c = new THREE.Mesh(gem, mat); c.scale.set(0.7 + (i % 3) * 0.2, 1.7 + (i % 2) * 0.5, 0.7 + (i % 3) * 0.2); c.userData.formFx = 1; c.frustumCulled = false; M.holder.add(c);
    const put = () => { const t = clock(), a = i / 7 * PI * 2 + t * 0.55; c.position.set(cos(a) * 3.5, 8.3 + sin(t * 1.3 + i * 1.7) * 0.8 + (i % 2) * 1.2, sin(a) * 3.5); c.rotation.set(0.25 * sin(t + i), t * 1.4 + i, 0.2); c.updateMatrixWorld(); };
    put(); c.onBeforeRender = put;
  }
}
export function decorate(B, key) {
  if (!KEPT_FX[key]) return;
  attachFx(B, KEPT_FX[key]);
  if (key === 'cobra') cobraFlair(B);
}
