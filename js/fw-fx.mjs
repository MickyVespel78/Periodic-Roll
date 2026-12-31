/* Free World effects: sparks, rings, pillars, slashes, beams, orbs, attack warnings and damage numbers. */
import * as THREE from './vendor/three.module.min.js';

const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a);

export function makeFx(scene, cam, numsEl) {
  const G = {
    box: new THREE.BoxGeometry(1, 1, 1), cone: new THREE.ConeGeometry(1, 1, 6), cyl: new THREE.CylinderGeometry(1, 1, 1, 8), oct: new THREE.OctahedronGeometry(1, 0),
    ico: new THREE.IcosahedronGeometry(1, 1), sph: new THREE.SphereGeometry(1, 20, 14), disc: new THREE.CircleGeometry(1, 40), ring: new THREE.RingGeometry(0.9, 1, 64),
    arc: new THREE.TorusGeometry(1, 0.07, 5, 24, Math.PI * 0.85), moon: new THREE.TorusGeometry(1, 0.16, 4, 32, Math.PI * 1.15), tor: new THREE.TorusGeometry(1, 0.06, 6, 56),
    wall: new THREE.CylinderGeometry(1, 1, 1, 56, 1, true)
  };
  const mats = {};
  const mat = (c, o) => { const k = c + JSON.stringify(o || {}); return mats[k] || (mats[k] = new THREE.MeshStandardMaterial(Object.assign({ color: c, flatShading: true, roughness: 0.8, metalness: 0.05 }, o || {}))); };
  const glow = (c, i = 1.4) => mat(c, { emissive: c, emissiveIntensity: i, roughness: 0.4 });
  const mesh = (g, m, p, s, r) => { const o = new THREE.Mesh(G[g], m); if (p) o.position.set(p[0], p[1], p[2]); if (s !== undefined) (typeof s === 'number') ? o.scale.setScalar(s) : o.scale.set(s[0], s[1], s[2]); if (r) o.rotation.set(r[0], r[1], r[2]); return o; };
  const fxMat = (c, op = 1, add = true) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false });

  const parts = [];
  const add = (m, u, life) => { Object.assign(m.userData, u); m.userData.l = m.userData.l0 = life; scene.add(m); parts.push(m); return m; };
  function burst(p, c, n = 14, sp = 3, up = 2, size = 1) {
    for (let i = 0; i < n && parts.length < 700; i++) {
      const s = rnd(0.07, 0.18) * size, m = mesh('oct', glow(c, 1.8), [p.x, p.y, p.z], s);
      add(m, { bit: s, v: V(rnd(-1, 1) * sp, rnd(0.2, 1) * up + 0.8, rnd(-1, 1) * sp), g: 7 }, rnd(0.45, 1.1));
    }
  }
  /* slow rising motes: fire, mist, void dust */
  function mote(p, c, s, v, life, op = 0.8) { if (parts.length > 700) return; const m = new THREE.Mesh(G.oct, fxMat(c, op)); m.position.copy(p); m.scale.setScalar(s); add(m, { bit: s, v, g: 0, own: 1, op }, life); }
  function ringFx(p, c, big = 4, life = 0.8) {
    const m = new THREE.Mesh(G.ring, fxMat(c, 0.9)); m.rotation.x = -Math.PI / 2; m.position.set(p.x, p.y + 0.12, p.z); m.scale.setScalar(0.3); add(m, { ring: big, own: 1 }, life);
    const d = new THREE.Mesh(G.disc, fxMat(c, 0.3)); d.rotation.x = -Math.PI / 2; d.position.set(p.x, p.y + 0.1, p.z); add(d, { ring: big * 0.85, own: 1, dim: 0.35 }, life * 0.7);
  }
  function pillarFx(p, c, h = 16, r = 1.6, life = 0.7) { const m = new THREE.Mesh(G.wall, fxMat(c, 0.6)); m.position.set(p.x, p.y + h / 2, p.z); m.scale.set(r, h, r); add(m, { pil: [r, h], own: 1 }, life); }
  function slashFx(p, yaw, c, s = 2.6, roll) { const m = new THREE.Mesh(G.arc, fxMat(c, 0.95)); m.position.copy(p); m.rotation.set(Math.PI / 2 + rnd(-0.5, 0.5), 0, -yaw + (roll ?? rnd(-0.4, 0.4))); add(m, { arc: s, own: 1 }, 0.3); }
  function beamFx(a, b, c, w = 0.45, life = 0.35) {
    const d = V().subVectors(b, a), L = d.length(), m = new THREE.Mesh(G.cyl, fxMat(c, 0.9)); if (L < 0.01) return;
    m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.scale.set(w, L, w); add(m, { beam: [w, L], own: 1 }, life);
  }
  /* a ball that swells and fades; dark ones block the light behind them */
  function orbFx(p, c, r0, r1, life, op = 0.8, dark = false) { const m = new THREE.Mesh(G.sph, fxMat(c, op, !dark)); m.position.copy(p); m.scale.setScalar(r0); add(m, { orb: [r0, r1], own: 1, op }, life); return m; }
  function hoopFx(p, c, r0, r1, life, rx = 0, ry = 0) { const m = new THREE.Mesh(G.tor, fxMat(c, 0.95)); m.position.copy(p); m.rotation.set(rx, ry, 0); m.scale.setScalar(r0); add(m, { orb: [r0, r1], own: 1, op: 0.95, spin: rnd(-6, 6) }, life); return m; }
  /* anything that flies from a to b and calls back when it lands */
  function shot(obj, from, to, dur, done, arc = 0) { obj.position.copy(from); add(obj, { fly: [from.clone(), to.clone(), arc], done }, dur); return obj; }
  const meteor = (to, c, dur = 0.55, size = 1, done) => { const from = V(to.x + rnd(-10, 10), to.y + 26, to.z + rnd(-10, 10)), m = mesh('ico', glow(c, 2), null, size); return shot(m, from, to, dur, () => { ringFx(to, c, 4 * size, 0.5); burst(to, c, 10, 4, 3); done && done(); }); };
  const crescent = (from, to, c, size = 2, dur = 0.45, done) => { const m = new THREE.Mesh(G.moon, fxMat(c, 0.95)); m.scale.setScalar(size); m.rotation.set(Math.PI / 2, 0, -Math.atan2(to.x - from.x, to.z - from.z) - Math.PI / 2 + Math.PI * 0.425); m.userData.own = 1; return shot(m, from, to, dur, done); };

  function tick(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const m = parts[i], u = m.userData; u.l -= dt;
      if (u.l <= 0) { scene.remove(m); if (u.own) m.material.dispose(); parts.splice(i, 1); if (u.done) u.done(); continue; }
      const a = u.l / u.l0;
      if (u.ring) { m.scale.setScalar(0.3 + (1 - a) * u.ring); m.material.opacity = a * (u.dim || 0.9); }
      else if (u.pil) { const w = u.pil[0] * (0.4 + 0.6 * a); m.scale.set(w, u.pil[1], w); m.material.opacity = a * 0.6; }
      else if (u.arc) { m.scale.setScalar(u.arc * (1.3 - a * 0.55)); m.material.opacity = a; }
      else if (u.beam) { const w = u.beam[0] * (0.3 + 0.7 * a); m.scale.set(w, u.beam[1], w); m.material.opacity = a; }
      else if (u.orb) { m.scale.setScalar(u.orb[0] + (u.orb[1] - u.orb[0]) * (1 - a * a)); m.material.opacity = u.op * Math.min(1, a * 2.2); if (u.spin) m.rotation.z += dt * u.spin; }
      else if (u.fly) { const k = 1 - a; m.position.lerpVectors(u.fly[0], u.fly[1], k); m.position.y += Math.sin(k * Math.PI) * u.fly[2]; }
      else { u.v.y -= u.g * dt; m.position.addScaledVector(u.v, dt); m.scale.setScalar(Math.max(0.01, a) * u.bit); if (u.op) m.material.opacity = a * u.op; }
    }
  }
  function num(p, n, cls) {
    const v = p.clone().project(cam); if (v.z > 1) return;
    const d = document.createElement('i'); d.className = 'fw-num ' + (cls || ''); d.textContent = n; d.style.left = ((v.x + 1) / 2 * innerWidth + rnd(-18, 18)) + 'px'; d.style.top = ((1 - v.y) / 2 * innerHeight) + 'px';
    numsEl.appendChild(d); setTimeout(() => d.remove(), 950);
  }

  /* red warnings on the ground before a boss strikes */
  const teleMat = () => new THREE.MeshBasicMaterial({ color: '#ff3b3b', transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const lay = (m, x, y, z) => { m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.2, z); m.renderOrder = 3; scene.add(m); return m; };
  function teleDisc(x, y, z, r) { const m = lay(new THREE.Mesh(G.disc, teleMat()), x, y, z); m.scale.setScalar(r); return m; }
  function teleCone(x, y, z, r, dir, arc) { const th = Math.atan2(-dir.z, dir.x), m = lay(new THREE.Mesh(new THREE.CircleGeometry(1, 28, th - arc / 2, arc), teleMat()), x, y, z); m.scale.setScalar(r); m.userData.ownG = 1; return m; }
  function teleLine(pos, y, dir, L, w) { const m = new THREE.Mesh(G.box, teleMat()); m.position.set(pos.x + dir.x * L / 2, y + 0.2, pos.z + dir.z * L / 2); m.scale.set(w, 0.05, L); m.rotation.y = Math.atan2(dir.x, dir.z); scene.add(m); return m; }
  const drop = m => { scene.remove(m); m.material.dispose(); if (m.userData.ownG) m.geometry.dispose(); };

  return { G, mat, glow, mesh, fxMat, burst, mote, ringFx, pillarFx, slashFx, beamFx, orbFx, hoopFx, shot, meteor, crescent, tick, num, teleDisc, teleCone, teleLine, drop };
}
