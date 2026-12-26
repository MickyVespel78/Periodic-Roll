/* The eight element dragons: models/dg_<element>.bin, built with the same loader as the Atomix and animated here. */
import * as THREE from './vendor/three.module.min.js';
import { preload, buildModel } from './models.mjs';

export const DRAGONS = ['earth', 'water', 'fire', 'ice', 'thunder', 'light', 'dark', 'void'];
export function loadDragons(keys = DRAGONS) { return Promise.all(keys.map(k => preload('dg_' + k))).then(() => ({})); }

const sin = Math.sin, cos = Math.cos;

export function makeDragon(data, key) {
  const root = new THREE.Group(), inner = new THREE.Group(); root.add(inner);
  const B = { root, inner };
  if (!buildModel(B, 'dg_' + key)) throw new Error('Dragon not loaded: ' + key);
  inner.scale.setScalar(1); inner.position.set(0, 0, 0); B.model.holder.scale.setScalar(1); B.model.holder.position.set(0, 0, 0);
  const M = B.model, bones = {}; for (const n in M.idx) bones[n] = M.objs[M.idx[n]];
  const size = new THREE.Box3(new THREE.Vector3(), new THREE.Vector3(1, 1, 1));
  const set = (n, x = 0, y = 0, z = 0) => { const b = bones[n]; if (b) b.rotation.set(x, y, z); };
  let spread = 0, jawNow = 0;
  /* pose: walk (0..1), wt (stride phase), rear, lunge, jaw, hit, spread (wings), sweep (tail) */
  function animate(T, dt, p) {
    const w = p.walk || 0, t = p.wt || 0, rear = p.rear || 0, lunge = p.lunge || 0, jaw = p.jaw || 0, hit = p.hit || 0, br = sin(T * 1.5);
    spread += (Math.min(1, (p.spread || 0) + rear * 0.95) - spread) * Math.min(1, dt * 4);
    jawNow += (jaw - jawNow) * Math.min(1, dt * 14);
    const body = bones.body, rest = body.userData.rest;
    body.position.set(rest.x, rest.y + br * 0.07 + Math.abs(sin(t)) * 0.24 * w - rear * 0.15, rest.z + lunge * 1.3 - hit * 0.35);
    set('body', -rear * 0.28 + lunge * 0.07 - hit * 0.08, sin(t) * 0.04 * w, sin(t) * 0.045 * w);
    set('chest', br * 0.022, -sin(t) * 0.05 * w);
    /* a long S neck: a slow sway, pulled back for a wind-up and thrown forward to bite */
    const look = sin(T * 0.43) * 0.6 + sin(T * 0.19 + 2) * 0.4;
    ['neck1', 'neck2', 'neck3'].forEach((n, i) => set(n, sin(T * 1.5 - i * 0.55) * 0.028 + lunge * [0.46, 0.3, -0.06][i] - rear * [0.22, 0.16, 0.03][i] - hit * 0.08, (sin(T * 0.7 - i * 0.6) * 0.07 + look * 0.05) * (1 - lunge)));
    set('head', -lunge * 0.55 + rear * 0.45 + sin(T * 1.5 - 2) * 0.035 - hit * 0.2, look * 0.16 * (1 - lunge) * (1 - w), hit * 0.16 + sin(T * 0.31) * 0.05);
    set('jaw', 0.05 + jawNow * 0.62 + Math.max(0, br) * 0.025);
    for (let i = 1; i <= 6; i++) set('tail' + i, sin(T * 0.9 - i * 0.55) * 0.035 + (i < 4 ? rear * 0.1 : -rear * 0.05), sin(T * 1.25 - i * 0.68 + t * 0.5 * w) * (0.075 + 0.02 * i + 0.07 * w) + (p.sweep || 0) * 0.4);
    /* wings: tucked along the back until they spread, then a heavy beat with the fingers lagging */
    const fold = 1 - spread, beat = T * (1.3 + spread * 4.6), f = sin(beat + 0.4 * sin(beat)), amp = 0.07 + spread * 0.34;
    for (const [n, s, k] of [['wl', 1, 1], ['wr', -1, 1], ['vl', 1, 0.7], ['vr', -1, 0.7]]) {
      const lag = sin(beat - 0.8) * amp;
      set(n + '1', 0, s * 0.42 * fold * k, s * (f * amp + spread * 0.2 - fold * 0.02));
      set(n + '2', 0, s * 0.85 * fold, s * (lag * 0.7 - fold * 0.42));
      set(n + '3', 0, s * 0.62 * fold, s * (lag * 0.6 - fold * 0.35));
      set(n + '4', 0, s * 0.9 * fold, s * (lag * 0.75 - fold * 0.3));
    }
    /* diagonal gait; front feet lift for a pounce */
    for (const [n, ph, front] of [['fl', 0, 1], ['br', 0.25, 0], ['fr', Math.PI, 1], ['bl', Math.PI + 0.25, 0]]) {
      const a = t + ph, swing = sin(a) * w, lift = Math.max(0, cos(a)) * w;
      const th = -swing * 0.4 + (front ? -rear * 0.55 + lunge * 0.18 : rear * 0.3 - lunge * 0.12);
      const sh = (front ? -lift * 0.45 + rear * 0.55 : lift * 0.5);
      set(n + '1', th); set(n + '2', sh); set(n + '3', -(th + sh) * 0.85 + lift * 0.45 + (front ? rear * 0.4 : 0));
    }
  }
  animate(0, 1, {});
  return { root, animate, bones, size: new THREE.Vector3(10, 10, 19), mouth: B.anchors.mouth, model: M };
}
