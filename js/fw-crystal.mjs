/* Crystal moves. Each crystal lends the fighter three: the first comes with the crystal, the second and third are
   unlocked at the Rune Table. K is the fight as it stands: the target, the effects kit and what the move can do. */
import * as THREE from './vendor/three.module.min.js';

const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a);

/* a jagged bolt from the sky to a point */
function bolt(K, q, col, w = 0.45) {
  let p0 = V(q.x + rnd(-6, 6), q.y + 40, q.z + rnd(-6, 6));
  for (let n = 1; n <= 4; n++) { const p1 = V(q.x + rnd(-2, 2) * (4 - n), q.y + 40 - n * 10, q.z + rnd(-2, 2) * (4 - n)); K.fx.beamFx(p0, p1, col, w, 0.25); p0 = p1; }
  K.fx.ringFx(q, col, 5, 0.4);
}
const around = (p, r, a, y = 0) => V(p.x + Math.cos(a) * r, p.y + y, p.z + Math.sin(a) * r);
/* a spike that bursts up out of the ground */
function spike(K, q, col, h) {
  const m = K.fx.mesh('cone', K.fx.mat('#8a7458'), null, [rnd(0.7, 1.4), h, rnd(0.7, 1.4)]);
  K.fx.shot(m, V(q.x, q.y - h, q.z), V(q.x, q.y + h * 0.4, q.z), 0.32); K.fx.burst(q, col, 5, 3, 4);
}
/* a lance that flies point first */
function lance(K, from, to, col, dur, done) {
  const m = K.fx.mesh('cone', K.fx.glow(col, 1.6), null, [0.35, 2.8, 0.35]);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), to.clone().sub(from).normalize()); K.fx.shot(m, from, to, dur, done);
}

const MOVES = {
  earth: [
    (K, col) => { for (let i = 0; i < 12; i++) K.after(i * 0.04, () => spike(K, K.foot(6), col, rnd(3, 6))); K.after(0.3, () => { K.fx.ringFx(K.b.pos, col, 14); K.shake(0.7); K.hit(500); }); },
    (K, col) => { [4, 8, 12].forEach((r, n) => K.after(n * 0.28, () => { for (let i = 0; i < 6 + n * 4; i++) spike(K, around(K.b.pos, r, i / (6 + n * 4) * TAU), col, 3 + n * 0.8); K.fx.ringFx(K.b.pos, col, r + 3, 0.5); K.shake(0.45); K.sfx('hit'); K.hit(240); })); },
    (K, col) => {
      const q = K.b.pos.clone(), m = K.fx.mesh('ico', K.fx.mat('#77634a'), null, 7);
      K.fx.shot(m, V(q.x + 6, q.y + 46, q.z + 6), V(q.x, q.y + 3, q.z), 0.95, () => { K.fx.ringFx(q, col, 26, 0.9); K.fx.ringFx(q, '#ffffff', 16, 0.6); K.fx.burst(V(q.x, q.y + 2, q.z), '#8a7458', 80, 14, 9, 2.4); for (let i = 0; i < 10; i++) spike(K, around(q, rnd(6, 11), i / 10 * TAU), col, rnd(3, 7)); K.shake(1.1); K.sfx('finisher'); K.hit(1250); });
    }
  ],
  water: [
    (K, col) => { const from = K.you.pos.clone(); for (let i = 1; i <= 8; i++) K.after(i * 0.07, () => { const q = from.clone().lerp(K.b.pos, i / 8); K.fx.ringFx(q, col, 3 + i * 0.6, 0.5); K.fx.burst(q, i % 2 ? col : '#ffffff', 14, 3, 6); }); K.after(0.6, () => { K.fx.orbFx(K.hpOf(), col, 1, 7, 0.6, 0.6); K.hit(400); K.heal(0.2); }); },
    (K, col) => { for (let i = 0; i < 6; i++) K.after(i * 0.3, () => { const q = K.b.pos; K.fx.hoopFx(V(q.x, q.y + 0.6 + i * 0.5, q.z), col, 11 - i, 2, 0.8, Math.PI / 2); for (let k = 0; k < 10; k++) K.fx.mote(around(q, rnd(3, 9), k + i, 1), k % 2 ? col : '#ffffff', 0.6, V(rnd(-6, 6), rnd(1, 4), rnd(-6, 6)), 0.8); K.b.slow = 1; K.hit(120); K.heal(0.025); }); },
    (K, col) => {
      const to = V(K.b.pos.x - K.you.pos.x, 0, K.b.pos.z - K.you.pos.z), L = to.length() || 1; to.multiplyScalar(1 / L); const side = V(-to.z, 0, to.x);
      for (let i = 0; i < 11; i++) K.after(i * 0.09, () => { const d = (L + 10) * i / 9 - 4; for (let k = -5; k <= 5; k++) { const q = V(K.you.pos.x + to.x * d + side.x * k * 2.4, K.you.pos.y, K.you.pos.z + to.z * d + side.z * k * 2.4); K.fx.pillarFx(q, k % 2 ? col : '#cfefff', 9 - Math.abs(k) * 0.7, 1.5, 0.45); } if (i % 3 === 0) K.sfx('slash'); });
      K.after(0.8, () => { K.fx.orbFx(K.hpOf(), col, 2, 13, 0.8, 0.55); K.fx.burst(K.hpOf(), '#ffffff', 60, 10, 10, 1.6); K.shake(0.9); K.hit(1150); K.heal(0.3); });
    }
  ],
  fire: [
    (K, col) => { const m = K.fx.mesh('sph', K.fx.glow(col, 2.4), null, 1.2); K.fx.shot(m, V(K.you.pos.x, K.you.pos.y + 2, K.you.pos.z), K.hpOf(), 0.45, () => { K.fx.orbFx(K.hpOf(), col, 1, 8, 0.6); K.fx.burst(K.hpOf(), col, 40, 9, 7, 1.4); K.shake(0.6); K.hit(350); for (let i = 1; i <= 5; i++) K.after(i * 0.4, () => { K.fx.burst(K.hpOf(), col, 10, 2, 5); K.hit(50, false); }); }, 3); },
    (K, col) => { for (let i = 0; i < 48; i++) K.after(i * 0.035, () => { const a = i * 0.7, r = 3 + (i % 12) * 0.35, q = around(K.b.pos, r, a, (i % 16) * 0.55); K.fx.mote(q, i % 3 ? col : '#ffd24a', rnd(0.8, 1.8), V(-Math.sin(a) * 9, 5, Math.cos(a) * 9), 0.55, 0.8); if (i % 8 === 0) { K.fx.hoopFx(V(K.b.pos.x, q.y, K.b.pos.z), col, r + 1, r + 3, 0.5, Math.PI / 2); K.hit(125); K.sfx('charge'); } }); },
    (K, col) => {
      const q = K.b.pos.clone(), m = K.fx.mesh('sph', K.fx.glow('#ffb02a', 2.6), null, 5);
      K.fx.shot(m, V(q.x, q.y + 36, q.z), V(q.x, q.y + 3, q.z), 1.15, () => { K.fx.orbFx(K.hpOf(), '#ffffff', 2, 12, 0.45, 0.9); K.fx.orbFx(K.hpOf(), col, 4, 19, 0.9, 0.6); K.fx.ringFx(q, col, 28, 1); K.fx.pillarFx(q, '#ffd24a', 40, 5, 0.9); K.fx.burst(K.hpOf(), col, 90, 16, 12, 2); K.shake(1.2); K.sfx('finisher'); K.hit(1300); });
      for (let i = 0; i < 10; i++) K.after(i * 0.11, () => K.fx.ringFx(q, col, 12 - i, 0.3));
    }
  ],
  ice: [
    (K, col) => { K.fx.orbFx(K.hpOf(), col, 1, K.b.rad + 2, 2.6, 0.45); for (let i = 0; i < 14; i++) K.fx.meteor(K.foot(K.b.rad), col, rnd(0.25, 0.5), 0.6); K.after(0.45, () => { K.freeze(3, 3.5); K.hit(400); }); },
    (K, col) => { for (let i = 0; i < 14; i++) K.after(i * 0.08, () => lance(K, around(K.b.pos, 16, i * 2.4, rnd(3, 11)), K.hpOf(), i % 2 ? col : '#ffffff', 0.28, () => { K.fx.burst(K.hpOf(), col, 8, 5, 3); K.b.slow = 2; K.sfx('hit'); K.hit(55, i % 4 === 0); })); },
    (K, col) => {
      const R = K.b.rad + 9, q = K.b.pos.clone();
      K.fx.orbFx(K.hpOf(), col, 2, R, 1.6, 0.35); K.fx.ringFx(q, '#ffffff', R + 6, 1.4); K.freeze(5, 5);
      for (let i = 0; i < 18; i++) { const p = around(q, rnd(4, R), i / 18 * TAU); const m = K.fx.mesh('oct', K.fx.glow(col, 1.2), null, [rnd(0.5, 1), rnd(2, 4), rnd(0.5, 1)]); K.fx.shot(m, V(p.x, p.y - 2, p.z), V(p.x, p.y + 2, p.z), 1.3, () => K.fx.burst(p, col, 6, 5, 4)); }
      K.after(1.35, () => { K.fx.orbFx(K.hpOf(), '#ffffff', 2, R + 6, 0.5, 0.8); K.fx.burst(K.hpOf(), col, 110, 15, 12, 1.8); K.shake(1.1); K.sfx('finisher'); K.hit(1250); });
    }
  ],
  thunder: [
    (K, col) => { for (let i = 0; i < 5; i++) K.after(i * 0.14, () => { bolt(K, K.foot(2.5), col); K.shake(0.35); K.sfx('hit'); K.hit(110); }); },
    (K, col) => { for (let n = 0; n < 6; n++) K.after(n * 0.17, () => { const r = 13 - n * 2.1; for (let i = 0; i < 6; i++) bolt(K, around(K.b.pos, r, i / 6 * TAU + n * 0.5), i % 2 ? col : '#ffffff', 0.3); K.shake(0.3); K.sfx('hit'); K.hit(125); }); },
    (K, col) => {
      const q = K.b.pos; K.fx.orbFx(V(q.x, q.y + 30, q.z), '#141a33', 4, 15, 2.6, 0.85, true);
      for (let i = 0; i < 16; i++) K.after(0.3 + i * 0.09, () => { bolt(K, K.foot(7), i % 3 ? col : '#ffffff', 0.4); K.shake(0.25); K.hit(40, false); if (i % 3 === 0) K.sfx('hit'); });
      K.after(1.85, () => { for (let i = 0; i < 4; i++) bolt(K, K.foot(1), '#ffffff', 1.4); K.fx.beamFx(V(q.x, q.y + 44, q.z), V(q.x, q.y, q.z), col, 3.2, 0.6); K.fx.ringFx(q, col, 24, 0.9); K.fx.burst(K.hpOf(), col, 60, 14, 9, 1.5); K.shake(1.2); K.sfx('finisher'); K.hit(700); });
    }
  ],
  light: [
    (K, col) => { const from = V(K.you.pos.x, K.you.pos.y + 1.6, K.you.pos.z); K.fx.beamFx(from, K.hpOf(), col, 1.1, 0.6); K.fx.beamFx(from, K.hpOf(), '#ffffff', 0.4, 0.6); K.after(0.15, () => { K.fx.pillarFx(K.b.pos, col, 30, 2.4, 0.8); K.hit(450); K.heal(0.25); K.healPet(0.4); }); },
    (K, col) => { for (let n = 0; n < 4; n++) K.after(n * 0.26, () => { const q = K.hpOf(); K.fx.hoopFx(q, col, 1, 10 + n, 0.55, Math.PI / 2 + n * 0.5); K.fx.hoopFx(q, '#ffffff', 1, 7 + n, 0.45, n * 0.8, Math.PI / 2); K.fx.burst(q, col, 18, 8, 4); K.fx.ringFx(K.you.pos, col, 4, 0.4); K.sfx('slash'); K.hit(185); K.heal(0.07); K.healPet(0.1); }); },
    (K, col) => {
      const q = K.b.pos.clone(); K.fx.pillarFx(q, col, 55, 7, 2); K.fx.pillarFx(q, '#ffffff', 55, 2.6, 1.6);
      for (let i = 0; i < 24; i++) K.after(i * 0.05, () => { K.fx.mote(around(q, rnd(2, 10), i * 2.4), i % 2 ? col : '#ffffff', rnd(0.4, 1), V(0, rnd(10, 18), 0), 1.1); if (i % 4 === 0) { K.fx.ringFx(q, col, 7 + i * 0.6, 0.5); K.hit(100, false); } });
      K.after(1.3, () => { K.fx.orbFx(K.hpOf(), '#ffffff', 2, 15, 0.7, 0.75); K.fx.pillarFx(K.you.pos, col, 14, 2, 1); K.shake(0.8); K.sfx('finisher'); K.hit(650); K.heal(1); K.healPet(1); });
    }
  ],
  dark: [
    (K, col) => { const q = K.hpOf(); K.fx.orbFx(q, '#12081f', 1, 6, 1, 0.85, true); K.fx.orbFx(q, col, 2, 7, 1, 0.35); for (let i = 0; i < 6; i++) K.after(i * 0.12, () => { K.fx.shot(K.fx.mesh('ico', K.fx.glow(col, 2), null, 0.35), K.hpOf(), V(K.you.pos.x, K.you.pos.y + 1.2, K.you.pos.z), 0.4, null, rnd(2, 6)); K.hit(75, false); K.heal(0.05); }); },
    (K, col) => { for (let i = 0; i < 11; i++) K.after(i * 0.09, () => { const a = i * 2.2, q = around(K.b.pos, rnd(1.5, 3.5), a, rnd(1, 5)); K.fx.orbFx(q, '#0b0414', 1, 3, 0.35, 0.8, true); for (let k = -1; k <= 1; k++) K.fx.slashFx(V(q.x, q.y + k * 0.7, q.z), a, k ? col : '#e9d5ff', 4.2, 0.8); K.sfx('slash'); K.hit(68, i % 3 === 0); K.heal(0.018); }); },
    (K, col) => {
      const R = K.b.rad + 10, q = K.b.pos; K.fx.orbFx(K.hpOf(), '#07020f', 3, R, 3, 0.8, true); K.fx.hoopFx(K.hpOf(), col, R, R + 2, 3, Math.PI / 2);
      for (let i = 0; i < 10; i++) K.after(0.25 + i * 0.27, () => { const o = around(q, R, i * 2.4, rnd(2, 9)); K.fx.beamFx(o, K.hpOf(), col, 0.55, 0.3); K.fx.slashFx(K.hpOf(), i * 2, col, 5); K.hit(125); K.heal(0.05); K.shake(0.25); });
    }
  ],
  void: [
    (K, col) => { const q = V(K.b.pos.x, K.b.pos.y + 4, K.b.pos.z); K.fx.orbFx(q, '#000000', 0.5, 4.5, 2.4, 0.97, true); K.fx.orbFx(q, col, 1, 6, 2.4, 0.4); K.fx.hoopFx(q, col, 11, 4.6, 2.2, 1.35, 0); K.fx.hoopFx(q, '#ffffff', 9, 4.6, 2.2, 1.8, 0.5); for (let i = 0; i < 6; i++) K.after(0.3 + i * 0.3, () => { const o = V(q.x + rnd(-16, 16), q.y + rnd(-3, 9), q.z + rnd(-16, 16)); K.fx.beamFx(o, q, col, 0.25, 0.3); K.b.slow = 0.6; K.hit(100, false); }); },
    (K, col) => { for (let i = 0; i < 6; i++) K.after(i * 0.16, () => { const c = K.hpOf(), d = V(rnd(-1, 1), rnd(-0.6, 0.6), rnd(-1, 1)).normalize().multiplyScalar(13), a = c.clone().add(d), z = c.clone().sub(d); K.fx.beamFx(a, z, col, 0.8, 0.5); K.fx.beamFx(a, z, '#ffffff', 0.18, 0.5); K.fx.burst(c, col, 14, 7, 3); K.sfx('slash'); K.shake(0.25); K.hit(120); }); },
    (K, col) => {
      const q = V(K.b.pos.x, K.b.pos.y + 5, K.b.pos.z); K.freeze(3, 3);
      K.fx.orbFx(q, '#000000', 0.5, 9, 2, 0.98, true); K.fx.orbFx(q, col, 2, 12, 2, 0.35); [1.2, 1.55, 1.9].forEach((t, i) => K.fx.hoopFx(q, i % 2 ? '#ffffff' : col, 20 - i * 3, 9, 1.9, t, i));
      for (let i = 0; i < 30; i++) K.after(i * 0.06, () => { const o = V(q.x + rnd(-22, 22), q.y + rnd(-4, 14), q.z + rnd(-22, 22)); K.fx.mote(o, i % 3 ? col : '#ffffff', 0.7, q.clone().sub(o).multiplyScalar(1.6), 0.6); if (i % 6 === 0) K.hit(90, false); });
      K.after(2.05, () => { K.fx.orbFx(q, '#ffffff', 1, 20, 0.5, 0.85); K.fx.burst(q, col, 100, 17, 12, 1.8); K.fx.ringFx(K.b.pos, col, 30, 1); K.shake(1.2); K.sfx('finisher'); K.hit(850); });
    }
  ],
  space: [
    (K, col) => { for (let i = 0; i < 5; i++) K.after(i * 0.13, () => K.fx.meteor(K.foot(2.5), i % 2 ? col : '#c9d4e8', 0.42, rnd(0.8, 1.4), () => { K.shake(0.3); K.hit(100); })); },
    (K, col) => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, m = K.fx.mesh('sph', K.fx.mat(['#8fa7c9', '#d9895b', '#5ad1ff'][i % 3], { emissive: col, emissiveIntensity: 0.35 }), null, rnd(1.1, 2)); K.after(i * 0.12, () => { K.fx.hoopFx(K.hpOf(), col, 14, 4, 0.7, Math.PI / 2 + i * 0.3); K.fx.shot(m, around(K.hpOf(), 15, a, rnd(-1, 6)), K.hpOf(), 0.55, () => { K.fx.orbFx(K.hpOf(), col, 1, 5, 0.3); K.fx.burst(K.hpOf(), col, 14, 8, 4); K.shake(0.3); K.sfx('hit'); K.hit(120); }, rnd(-3, 5)); }); } },
    (K, col) => {
      const q = K.b.pos.clone(), from = V(q.x + 55, q.y + 45, q.z + 30), m = K.fx.mesh('ico', K.fx.glow(col, 2.2), null, 4.5), to = V(q.x, q.y + 3, q.z);
      K.fx.shot(m, from, to, 1.1, () => { K.fx.orbFx(K.hpOf(), '#ffffff', 2, 14, 0.5, 0.85); K.fx.orbFx(K.hpOf(), col, 3, 20, 0.9, 0.5); K.fx.ringFx(q, col, 30, 1); K.fx.burst(K.hpOf(), col, 90, 17, 11, 2); K.shake(1.25); K.sfx('finisher'); K.hit(1350); });
      for (let i = 1; i < 30; i++) K.after(i * 0.036, () => K.fx.mote(from.clone().lerp(to, i / 30), i % 2 ? col : '#ffffff', 2.4 - i * 0.04, V(rnd(-1, 1), rnd(0, 2), rnd(-1, 1)), 0.8));
    }
  ],
  celestial: [
    (K, col) => { K.fx.pillarFx(K.b.pos, col, 34, 3.4, 1.1); K.fx.pillarFx(K.you.pos, col, 8, 1.2, 0.8); for (let i = 0; i < 3; i++) K.after(i * 0.2, () => { K.fx.ringFx(K.b.pos, col, 9 + i * 3, 0.6); K.fx.orbFx(K.hpOf(), '#fff6fb', 1, 6 + i, 0.4, 0.5); K.hit(130); K.heal(0.07); }); },
    (K, col) => {
      const pts = []; for (let i = 0; i < 7; i++) pts.push(around(K.b.pos, 9 + (i % 2) * 4, i / 7 * TAU, 2 + (i * 5 % 7)));
      pts.forEach((p, i) => K.after(i * 0.09, () => { K.fx.orbFx(p, col, 0.3, 1.2, 1.2 - i * 0.05, 0.9); if (i) K.fx.beamFx(pts[i - 1], p, col, 0.16, 1.1 - i * 0.05); K.sfx('step'); }));
      K.after(0.75, () => { pts.forEach(p => K.fx.beamFx(p, K.hpOf(), '#ffffff', 0.4, 0.4)); K.fx.orbFx(K.hpOf(), col, 1, 9, 0.6, 0.7); K.shake(0.6); K.sfx('special'); K.hit(740); });
    },
    (K, col) => { for (let i = 0; i < 9; i++) K.after(i * 0.16, () => { const q = around(K.b.pos, i === 8 ? 0 : 7, i / 8 * TAU); K.fx.pillarFx(q, i % 2 ? col : '#fff6c0', 40, i === 8 ? 6 : 2, 1); K.fx.ringFx(q, col, 6, 0.6); K.fx.burst(q, col, 14, 4, 8); K.sfx(i === 8 ? 'finisher' : 'step'); K.shake(i === 8 ? 0.9 : 0.25); K.hit(i === 8 ? 520 : 100, i === 8); K.heal(0.03); K.healPet(0.05); }); }
  ],
  cosmic: [
    (K, col) => { const C = [col, '#b44aff', '#3aa0ff', '#ff6ad5']; for (let i = 0; i < 9; i++) K.after(i * 0.07, () => K.fx.orbFx(V(K.b.pos.x + rnd(-4, 4), K.b.pos.y + rnd(1, 6), K.b.pos.z + rnd(-4, 4)), C[i % 4], 0.5, rnd(3, 6), 0.9, 0.4)); K.after(0.7, () => { K.fx.burst(K.hpOf(), col, 40, 11, 8, 1.4); K.shake(0.6); K.sfx('hit'); K.hit(460); }); },
    (K, col) => { const C = [col, '#b44aff', '#5ad1ff']; for (let i = 0; i < 60; i++) K.after(i * 0.022, () => { const a = (i % 3) * TAU / 3 + i * 0.16, r = 12 - i * 0.17, q = around(K.b.pos, r, a, 3 + Math.sin(a) * 1.5); K.fx.mote(q, C[i % 3], rnd(0.7, 1.5), V(-Math.sin(a) * 7, 0, Math.cos(a) * 7), 0.6); if (i % 7 === 0) { K.fx.hoopFx(K.hpOf(), C[i % 3], r, r * 0.6, 0.45, Math.PI / 2 + 0.3); K.sfx('slash'); K.hit(95); } }); },
    (K, col) => {
      const c = V(K.b.pos.x, K.b.pos.y + 5, K.b.pos.z); K.freeze(3, 3);
      K.fx.orbFx(c, col, 14, 0.4, 1.1, 0.5); for (let i = 0; i < 20; i++) K.after(i * 0.045, () => { const o = V(c.x + rnd(-18, 18), c.y + rnd(-4, 12), c.z + rnd(-18, 18)); K.fx.beamFx(o, c, i % 2 ? col : '#b44aff', 0.2, 0.22); });
      K.after(1.25, () => { K.fx.orbFx(c, '#ffffff', 0.5, 16, 0.55, 0.95); K.fx.orbFx(c, col, 1, 26, 1, 0.55); K.fx.orbFx(c, '#b44aff', 1, 34, 1.3, 0.3); [0, 1.1, Math.PI / 2].forEach((t, i) => K.fx.hoopFx(c, i % 2 ? col : '#ffffff', 2, 30, 1, t, i)); K.fx.burst(c, col, 70, 20, 14, 2); K.fx.burst(c, '#b44aff', 60, 16, 10, 2); K.shake(1.35); K.sfx('finisher'); K.hit(1400); });
    }
  ]
};

export function castCrystal(kind, level, K, col) { const set = MOVES[kind]; if (set && set[level - 1]) set[level - 1](K, col); }
