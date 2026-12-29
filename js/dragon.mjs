/* The eight element dragons: models/dg_<element>.bin, built with the same loader as the Atomix and animated here. */
import * as THREE from './vendor/three.module.min.js';
import { preload, buildModel } from './models.mjs';

export const DRAGONS = ['earth', 'water', 'fire', 'ice', 'thunder', 'light', 'dark', 'void'];
export function loadDragons(keys = DRAGONS) { return Promise.all(keys.map(k => preload('dg_' + k))).then(() => ({})); }

const sin = Math.sin, cos = Math.cos;

/* open: how far the wings are spread at rest. hover: floats above the ground. tail: how freely it swings. */
const BASE = { open: 0, hover: 0, tail: 1, step: 1, rear: 1, wave: false, arms: false, fins: false };
const KIND = {
  earth: { ...BASE, rear: 0.8 }, water: { ...BASE, fins: true, tail: 0.12, step: 0.3, rear: 0.5 }, fire: { ...BASE, open: 0.85 },
  ice: { ...BASE, open: 0.8 }, thunder: { ...BASE, hover: 1.6, wave: true, step: 0 }, light: { ...BASE, open: 0.9 },
  dark: { ...BASE, arms: true, rear: 0.7 }, void: { ...BASE, open: 0.55 }
};

/* Attack timelines. u runs 0..1 through the move; returns a pose for animate().
   bite: draw back with jaws wide, strike, snap and shake. breath: rear, then pour it out.
   slam: rise up and come crashing down. sweep: coil and whip the tail through. */
const ease = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
export const STRIKE = { bite: 0.46, breath: 0.42, slam: 0.55, sweep: 0.55 };
export function dragonMove(kind, u) {
  if (kind === 'bite') {
    const back = ease(0, 0.34, u) * (1 - ease(0.36, 0.46, u)), go = ease(0.36, 0.46, u) * (1 - ease(0.66, 1, u));
    return { lunge: go * 1.15 - back * 0.55, rear: back * 0.35, jaw: ease(0.05, 0.3, u) * (1 - ease(0.44, 0.48, u)) * 1.35 + (u > 0.5 && u < 0.72 ? Math.abs(sin(u * 70)) * 0.3 : 0), hit: u > 0.48 && u < 0.7 ? sin(u * 60) * 0.25 : 0 };
  }
  if (kind === 'breath') {
    const up = ease(0, 0.3, u) * (1 - ease(0.34, 0.45, u)), out = ease(0.34, 0.45, u) * (1 - ease(0.82, 1, u));
    return { rear: up * 0.8, lunge: out * 0.45 - up * 0.3, jaw: Math.max(up * 0.35, out * 1.3), spread: up * 0.8 + out * 0.4, hit: out * sin(u * 80) * 0.07 };
  }
  if (kind === 'slam') {
    const up = ease(0, 0.42, u) * (1 - ease(0.46, 0.56, u)), down = ease(0.46, 0.56, u) * (1 - ease(0.7, 1, u));
    return { rear: up * 1.25 - down * 0.35, lunge: down * 0.55, jaw: up * 0.8 + down * 0.5, spread: up };
  }
  if (kind === 'sweep') {
    const wind = ease(0, 0.38, u) * (1 - ease(0.4, 0.62, u)), whip = ease(0.4, 0.62, u) * (1 - ease(0.72, 1, u));
    return { sweep: whip * 1.6 - wind * 0.9, rear: wind * 0.2, jaw: whip * 0.7, hit: -wind * 0.3 };
  }
  return {};
}

export function makeDragon(data, key) {
  const root = new THREE.Group(), inner = new THREE.Group(); root.add(inner);
  const B = { root, inner };
  if (!buildModel(B, 'dg_' + key)) throw new Error('Dragon not loaded: ' + key);
  inner.scale.setScalar(1); inner.position.set(0, 0, 0); B.model.holder.scale.setScalar(1); B.model.holder.position.set(0, 0, 0);
  const M = B.model, bones = {}; for (const n in M.idx) bones[n] = M.objs[M.idx[n]];
  const has = n => !!bones[n];
  const set = (n, x = 0, y = 0, z = 0) => { const b = bones[n]; if (b) b.rotation.set(x, y, z); };
  let tailN = 0; while (bones['tail' + (tailN + 1)]) tailN++;
  const K = KIND[key] || KIND.earth;
  let spread = 0, flap = 0, jawNow = 0;
  /* one neck + head; pre is '' for the main head, 'a' / 'b' for the hydra's side heads */
  function neck(pre, T, ph, lunge, rear, hit, w, jaw) {
    const look = sin(T * 0.43 + ph * 2) * 0.6 + sin(T * 0.19 + 2 + ph) * 0.4;
    ['neck1', 'neck2', 'neck3'].forEach((n, i) => set(pre + n,
      sin(T * 1.5 - i * 0.55 + ph) * 0.03 + lunge * [0.46, 0.34, -0.04][i] - rear * [0.24, 0.18, 0.02][i] - hit * 0.08,
      (sin(T * 0.7 - i * 0.6 + ph) * (pre ? 0.11 : 0.07) + look * 0.05) * (1 - Math.abs(lunge)),
      pre ? sin(T * 0.9 + ph + i) * 0.04 : 0));
    set(pre + 'head', -lunge * 0.62 + rear * 0.5 + sin(T * 1.5 - 2 + ph) * 0.035 - hit * 0.2, look * 0.18 * (1 - Math.abs(lunge)) * (1 - w), hit * 0.16 + sin(T * 0.31 + ph) * 0.05);
    set(pre + 'jaw', 0.05 + jaw * 0.68 + Math.max(0, sin(T * 1.5 + ph)) * 0.025);
  }
  /* pose: walk (0..1), wt (stride phase), rear (-..1), lunge (-.6..1), jaw, hit, spread (wings beating), sweep (tail) */
  function animate(T, dt, p) {
    const w = p.walk || 0, t = p.wt || 0, rear = p.rear || 0, lunge = p.lunge || 0, jaw = p.jaw || 0, hit = p.hit || 0, br = sin(T * 1.5);
    const active = Math.max(0, Math.min(1, (p.spread || 0) + Math.max(0, rear) * 0.95));
    flap += (active - flap) * Math.min(1, dt * 4);
    spread += (Math.min(1, K.open + active) - spread) * Math.min(1, dt * 4);
    jawNow += (jaw - jawNow) * Math.min(1, dt * 14);
    inner.position.y = K.hover ? K.hover + sin(T * 1.1) * 0.45 : 0;
    const body = bones.body, rest = body.userData.rest;
    body.position.set(rest.x, rest.y + br * 0.07 + Math.abs(sin(t)) * 0.24 * w * K.step - rear * 0.15, rest.z + lunge * 1.3 - hit * 0.35);
    set('body', -rear * 0.28 * K.rear + lunge * 0.07 - hit * 0.08, sin(t) * 0.04 * w, sin(t) * 0.045 * w);
    set('chest', br * 0.022, -sin(t) * 0.05 * w);
    neck('', T, 0, lunge, rear, hit, w, jawNow);
    neck('a', T, 2.1, lunge * 0.75, rear, hit, w, jawNow);
    neck('b', T, 4.2, lunge * 0.6, rear, hit, w, jawNow);
    for (let i = 1; i <= tailN; i++) {
      const sweep = (p.sweep || 0) * 0.4 * K.tail * (6 / tailN);
      if (K.wave) set('tail' + i, sin(T * 1.9 - i * 0.8) * 0.13 + rear * 0.02, sin(T * 1.4 - i * 0.75 + t * 0.4 * w) * (0.12 + 0.05 * w) + sweep);
      else set('tail' + i, sin(T * 0.9 - i * 0.55) * 0.035 * K.tail + (i < 4 ? rear * 0.1 : -rear * 0.05) * K.tail,
        sin(T * 1.25 - i * 0.68 + t * 0.5 * w) * (0.075 + 0.02 * Math.min(i, 6) + 0.07 * w) * K.tail + sweep);
    }
    /* wings: folded back along the body until opened, then a heavy beat with the fingers lagging */
    const fold = 1 - spread, beat = T * (1.3 + flap * 4.6), f = sin(beat + 0.4 * sin(beat)), amp = 0.06 + flap * 0.36;
    if (K.arms) {   // wyvern: the wings are its front legs
      for (const [n, s, ph] of [['wl', 1, 0], ['wr', -1, Math.PI]]) {
        const swing = sin(t + ph) * w, lift = Math.max(0, cos(t + ph)) * w, up = flap;
        set(n + '1', -swing * 0.34 - rear * 0.2, s * 0.06 * sin(T * 0.8), s * (up * (0.55 + f * 0.25) + lift * 0.2 + br * 0.02));
        set(n + '2', lift * 0.2, 0, s * (up * (0.2 + sin(beat - 0.8) * 0.25) - lift * 0.15));
        set(n + '3', 0, 0, s * up * sin(beat - 1.2) * 0.2); set(n + '4', 0, 0, s * up * sin(beat - 1.5) * 0.2);
      }
    } else for (const [n, s, k, lagx] of [['wl', 1, 1, 0], ['wr', -1, 1, 0], ['vl', 1, 0.8, .5], ['vr', -1, 0.8, .5], ['xl', 1, 0.6, 1], ['xr', -1, 0.6, 1]]) {
      const ff = sin(beat - lagx + 0.4 * sin(beat - lagx)), lag = sin(beat - 0.8 - lagx) * amp;
      set(n + '1', 0, s * 0.42 * fold * k, s * (ff * amp * k + flap * 0.15 - fold * 0.02));
      set(n + '2', 0, s * 0.85 * fold, s * (lag * 0.7 - fold * 0.42));
      set(n + '3', 0, s * 0.62 * fold, s * (lag * 0.6 - fold * 0.35));
      set(n + '4', 0, s * 0.9 * fold, s * (lag * 0.75 - fold * 0.3));
    }
    /* diagonal gait; front feet lift for a pounce. Floating dragons paddle the air. */
    for (const [n, ph, front] of [['fl', 0, 1], ['br', 0.25, 0], ['fr', Math.PI, 1], ['bl', Math.PI + 0.25, 0]]) {
      if (!has(n + '1')) continue;
      const a = t + ph, swing = sin(a) * w, lift = Math.max(0, cos(a)) * w;
      if (K.fins) { const s = n[1] === 'l' ? 1 : -1, pad = sin(T * 1.6 + (s > 0 ? 0 : 0.5)); set(n + '1', swing * 0.3, s * pad * 0.1, s * (pad * 0.16 + rear * 0.4)); set(n + '2', 0, 0, s * sin(T * 1.6 - 0.7) * 0.14); set(n + '3', 0, 0, s * sin(T * 1.6 - 1.4) * 0.14); continue; }
      const float = K.hover ? sin(T * 2 + ph * 2) * 0.16 : 0;
      const th = -swing * 0.4 + float + (front ? -rear * 0.55 + lunge * 0.18 : rear * 0.3 - lunge * 0.12);
      const sh = (front ? -lift * 0.45 + rear * 0.55 : lift * 0.5) - float * 0.5;
      set(n + '1', th); set(n + '2', sh); set(n + '3', -(th + sh) * 0.85 + lift * 0.45 + (front ? rear * 0.4 : 0));
    }
  }
  animate(0, 1, {});
  const bb = M.data && M.data.bbox, size = bb ? new THREE.Vector3(bb[1][0] - bb[0][0], bb[1][1] - bb[0][1], bb[1][2] - bb[0][2]) : new THREE.Vector3(14, 11, 22);
  /* where breath comes out: the tip of the main head */
  const hd = M.data.bones.find(b => b.n === 'head'), mouth = new THREE.Group();
  mouth.position.set(hd.t[0] - hd.h[0], (hd.t[1] - hd.h[1]) - 0.3, (hd.t[2] - hd.h[2]) * 1.9); bones.head.add(mouth);
  return { root, animate, bones, size, mouth, model: M };
}
