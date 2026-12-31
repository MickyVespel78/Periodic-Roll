/* The Free World's day and night, and the rare night the stars fall. A day lasts ten minutes and the last four are
   night. One night in a hundred brings a starfall: the server uses the same numbers and checks every pickup. */
import * as THREE from './vendor/three.module.min.js';

const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const CYCLE = 600000, NIGHT_AT = 360000, STARFALL = 0.01, STARS = 12;
const KINDS = ['space', 'celestial', 'cosmic'];
function hash(a) { a = Math.imul(a ^ a >>> 16, 0x45d9f3b); a = Math.imul(a ^ a >>> 16, 0x45d9f3b); return ((a ^ a >>> 16) >>> 0) / 4294967296; }
export const starNight = n => hash(n * 7919 + 31) < STARFALL;

export function makeSky(C) {
  const { scene, map, fx, CR } = C, stars = [];
  const NIGHT = new THREE.Color('#111a3c'), tmp = new THREE.Color();
  let k = 0, offset = 0, live = null, preview = 0, shooting = 0, told = -1;
  const now = () => Date.now() + offset;
  /* the server's clock decides when night falls */
  const sync = F => { if (F && F.now) offset = F.now - (window.PRFWAt || Date.now()); };

  function spot(n, i) {
    const a = hash(n * 31 + i * 7 + 3) * TAU, r = 45 + hash(n * 17 + i * 13 + 5) * 340;
    let x = Math.cos(a) * r, z = Math.sin(a) * r;
    for (let t = 1; t < 60 && !map.walkable(x, z); t++) { x *= 0.94; z *= 0.94; }
    return [x, z];
  }
  function clear() { for (const s of stars) { scene.remove(s.g); s.beam.material.dispose(); } stars.length = 0; live = null; }
  function fall(n, got) {
    clear(); live = n;
    for (let i = 0; i < STARS; i++) {
      if (got.includes(i)) continue;
      const [x, z] = spot(n === 'preview' ? 4242 : n, i), kind = KINDS[i % 3], col = CR[kind].c, g = new THREE.Group(), y = C.floor(x, z);
      const gem = fx.mesh('oct', fx.glow(col, 2.2), [0, 1.3, 0], [0.55, 1, 0.55]); g.add(gem);
      const beam = fx.mesh('wall', fx.fxMat(col, 0.3), [0, 20, 0], [0.55, 40, 0.55]); g.add(beam);
      g.add(fx.mesh('ico', fx.mat('#3a3248'), [0, 0.1, 0], [1.2, 0.4, 1.2]));
      g.position.set(x, y, z); scene.add(g); stars.push({ i, x, z, y, k: kind, g, gem, beam });
    }
  }
  const taken = i => { const at = stars.findIndex(s => s.i === i); if (at < 0) return; const s = stars[at]; fx.burst(V(s.x, s.y + 1.3, s.z), CR[s.k].c, 34, 5, 6); fx.ringFx(V(s.x, s.y, s.z), CR[s.k].c, 6); scene.remove(s.g); s.beam.material.dispose(); stars.splice(at, 1); };
  /* a look at what a starfall is like, with nothing to pick up */
  function show() { preview = 25; fall('preview', []); C.say('This is a starfall. A preview only: nothing here can be picked up.', 6000); }

  /* paints the sky for this moment and keeps the fallen stars in place; base is the day colour of where you stand */
  function tick(dt, T, base, lights, you) {
    const t = now(), n = Math.floor(t / CYCLE), into = t - n * CYCLE;
    preview = Math.max(0, preview - dt);
    const night = preview > 0 || into >= NIGHT_AT;
    k = clamp(k + (night ? dt : -dt) / (preview > 0 ? 1.5 : 12), 0, 1);
    tmp.set(base).lerp(NIGHT, k * (base === C.day ? 0.94 : 0.6));
    scene.background.lerp(tmp, Math.min(1, dt * 1.5)); scene.fog.color.copy(scene.background);
    lights.hemi.intensity = 1.25 - 0.6 * k; lights.sun.intensity = 1.9 - 1.3 * k; lights.back.intensity = 0.6 + 0.35 * k;

    const fallNow = preview > 0 ? 'preview' : (into >= NIGHT_AT && starNight(n) ? n : null);
    if (fallNow !== live) {
      if (fallNow === null) { const was = live; clear(); if (was !== 'preview') C.say('The fallen stars fade with the dawn.'); }
      else if (fallNow !== 'preview') { const F = C.F(); fall(n, F.stars && F.stars.n === n ? F.stars.got : []); if (told !== n) { told = n; C.say('STARFALL! Stars are landing across the island. Open the map (M).', 9000); C.sfx('finisher'); } }
    }
    if (live !== null) {
      shooting -= dt;
      if (shooting <= 0) {
        shooting = rnd(0.25, 0.7);
        const from = V(you.pos.x + rnd(-90, 90), you.pos.y + rnd(60, 95), you.pos.z + rnd(-90, 90)), dir = V(rnd(10, 30), -rnd(10, 25), rnd(-20, 20));
        const col = CR[KINDS[Math.floor(rnd(0, 3))]].c;
        fx.beamFx(from, from.clone().add(dir), col, 0.3, 0.7); fx.beamFx(from, from.clone().add(dir), '#ffffff', 0.09, 0.7);
      }
      for (const s of stars) { s.gem.rotation.y = T * 1.6; s.gem.position.y = 1.3 + Math.sin(T * 2 + s.i) * 0.2; s.beam.material.opacity = 0.22 + Math.sin(T * 3 + s.i) * 0.08; }
    }
    return night;
  }
  return { tick, sync, show, taken, clear, list: () => stars, get night() { return live; }, get dark() { return k; } };
}
