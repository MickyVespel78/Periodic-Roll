/* The bosses: eight dragons in their lairs and a guardian Atomix on every island. A boss wanders its ground, chases
   you if you come close, and the first hit seals the arena until one of you goes down. The server decides the loot. */
import * as THREE from './vendor/three.module.min.js';
import { makeDragon, loadDragons, dragonMove, STRIKE } from './dragon.mjs';
import { buildBeast, animateBeast } from './atomix-beasts.mjs';
import { applyForm, tickForm, preloadFor, CRYSTAL } from './atomix3d.mjs';

const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/* one dragon per element, each in its own lair on the map. Ids match the server. */
export const LAIRS = [
  { id: 'meadow', el: 'earth', name: 'Gaiarok, the Earth Dragon', tier: 1, place: 'Verdant Meadows' },
  { id: 'ember', el: 'fire', name: 'Ignarath, the Fire Dragon', tier: 2, place: 'Ember Caldera' },
  { id: 'tide', el: 'water', name: 'Maelyss, the Water Dragon', tier: 3, place: 'Tide Island' },
  { id: 'storm', el: 'thunder', name: 'Raijen, the Thunder Dragon', tier: 3, place: 'Stormspire Peaks' },
  { id: 'frost', el: 'ice', name: 'Skadrun, the Ice Dragon', tier: 4, place: 'Frozen Reach' },
  { id: 'marsh', el: 'dark', name: 'Umbraxis, the Dark Dragon', tier: 4, place: 'Gloom Marsh' },
  { id: 'sun', el: 'light', name: 'Seraphel, the Light Dragon', tier: 5, place: 'Sunrise Island' },
  { id: 'rift', el: 'void', name: 'Nihilorn, the Void Dragon', tier: 5, place: 'Void Rift' }
];
export const ISLES = [
  { id: 'dojo', z: 26, tier: 1, place: 'Old Dojo' }, { id: 'skull', z: 88, tier: 2, place: 'Skull Isle' }, { id: 'jungle', z: 91, tier: 2, place: 'Jungle Isle' },
  { id: 'wreck', z: 93, tier: 2, place: 'Shipwreck Isle' }, { id: 'eclipse', z: 102, tier: 2, place: 'Eclipse Shrine' }, { id: 'ruins', z: 90, tier: 3, place: 'Sunken Ruins' },
  { id: 'prism', z: 83, tier: 3, place: 'Prism Isle' }, { id: 'glacier', z: 115, tier: 3, place: 'Glacier Isle' }, { id: 'volcano', z: 94, tier: 4, place: 'Volcano Isle' },
  { id: 'worldtree', z: 56, tier: 4, place: 'World Tree' }, { id: 'jade', z: 59, tier: 4, place: 'Jade Arena' }, { id: 'bone', z: 104, tier: 4, place: 'Bone Arena' },
  { id: 'obsidian', z: 74, tier: 5, place: 'Obsidian Arena' }, { id: 'maelstrom', z: 54, tier: 5, place: 'Maelstrom' },
  /* the three machines of Gearhaven: the only source of gears */
  { id: 'gear1', z: 105, tier: 4, place: 'Gearhaven', gear: 1, name: 'The Brass Colossus' },
  { id: 'gear2', z: 42, tier: 4, place: 'Gearhaven', gear: 1, name: 'The Iron Stampede' },
  { id: 'gear3', z: 70, tier: 5, place: 'Gearhaven', gear: 2, name: 'The Clockwork Tyrant' }
];
const HP_D = [0, 7000, 9000, 11000, 13000, 16000], HP_I = [0, 5000, 6500, 8000, 9500, 11000], ATK = [0, 0.8, 0.95, 1.05, 1.2, 1.35];
const DUR = { bite: 1.7, breath: 2.6, slam: 2.1, sweep: 1.8, rain: 1.7 };
const RING = ['jade', 'bone', 'obsidian', 'maelstrom'];

export function makeBosses(C) {
  const { fx, map, you, scene } = C, list = [];
  let lock = null;
  const ground = (x, z) => Math.max(map.sea + 0.3, map.heightAt(x, z));
  const colOf = el => (CRYSTAL[el] || { c: '#ffffff' }).c;

  function add(d, x, z, arena) {
    const g = new THREE.Group(); g.position.set(x, ground(x, z), z); scene.add(g);
    const col = d.el ? colOf(d.el) : d.gear ? '#ffb347' : '#ffd76a';
    const rg = new THREE.Mesh(fx.G.ring, fx.fxMat(col, 0.35)); rg.rotation.x = -Math.PI / 2; rg.position.y = 0.4; rg.scale.setScalar(arena); g.add(rg);
    const seal = new THREE.Mesh(fx.G.wall, fx.fxMat(col, 0.22)); seal.scale.set(arena, 22, arena); seal.position.y = 9; seal.visible = false; g.add(seal);
    const hp = d.el ? HP_D[d.tier] : HP_I[d.tier];
    list.push({ ...d, kind: d.el ? 'dragon' : 'beast', col, home: V(x, g.position.y, z), arena, ring: rg, seal, mark: g, obj: null, dg: null, B: null, hp, max: hp, st: 'idle', engaged: false, cd: 2, rad: 6, atk: ATK[d.tier], tele: null, act: null, wander: null, slow: 0, deadT: 0, walk: 0, wt: 0, loading: false, pos: V(x, g.position.y, z), yaw: 0 });
  }
  LAIRS.forEach(d => { const l = map.lairs[d.id]; if (l) add(d, l.x, l.z, 46); });
  /* the map says where each guardian stands (map axes are x, y; the world's z is -y) */
  const named = map.head.named || {}, spots = map.head.spots || {};
  ISLES.forEach(d => {
    const at = spots[d.id]; if (!at) return; const x = at[0], z = -at[1];
    if (!d.gear) d.name = (window.PRAtomix ? window.PRAtomix.SIG[d.z - 1][0] : 'Guardian');
    add(d, x, z, d.gear ? 27 : RING.includes(d.id) ? 34 : Math.min(30, Math.max(22, (named[d.id] || [0, 0, 60])[2] * 0.36)));
  });

  /* a brass cog, and the set that turns around each Gearhaven machine */
  let cogG = null;
  function cogGeo() {
    if (cogG) return cogG; const s = new THREE.Shape(), n = 12;
    for (let i = 0; i <= n * 4; i++) { const a = i / (n * 4) * TAU, q = (i % 4 === 1 || i % 4 === 2) ? 1 : 0.8; i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(q, 0); }
    s.holes.push(new THREE.Path().absarc(0, 0, 0.34, 0, TAU, true));
    return (cogG = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: false, curveSegments: 10 }).center());
  }
  function cogsFor(b) {
    const g = new THREE.Group(), brass = fx.mat('#c9933f', { metalness: 0.75, roughness: 0.35 }), copper = fx.mat('#b5653a', { metalness: 0.7, roughness: 0.4 });
    for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(cogGeo(), i % 2 ? copper : brass); c.scale.setScalar(i % 2 ? 1 : 1.5); g.add(c); }
    scene.add(g); return g;
  }
  function turnCogs(b, dt, T) {
    const g = b.cogs; g.visible = b.obj.visible && b.st !== 'dead'; if (!g.visible) return;
    g.position.set(b.pos.x, b.pos.y, b.pos.z); const rage = b.hp / b.max < 0.4;
    g.children.forEach((c, i) => { const a = T * (rage ? 1.4 : 0.5) + i * TAU / 4; c.position.set(Math.cos(a) * (b.rad + 1.8), 3 + (i % 2) * 2.6 + Math.sin(T * 2 + i) * 0.4, Math.sin(a) * (b.rad + 1.8)); c.rotation.y = -a + Math.PI / 2; c.rotation.z += dt * (i % 2 ? -2.6 : 1.8); });
    if (Math.random() < dt * (rage ? 14 : 4)) fx.mote(V(b.pos.x + rnd(-1.5, 1.5), b.pos.y + b.rad * 1.3, b.pos.z + rnd(-1.5, 1.5)), '#d9d2c4', rnd(0.5, 1), V(rnd(-0.5, 0.5), rnd(2, 4), rnd(-0.5, 0.5)), 1.2, 0.35);
  }

  /* models are only brought in when you get near */
  async function load(b) {
    b.loading = true;
    try {
      if (b.kind === 'dragon') {
        const data = await loadDragons([b.el]); if (C.dead()) return;
        const dg = makeDragon(data, b.el); dg.root.scale.setScalar(0.8); b.dg = dg; b.obj = dg.root; b.rad = clamp(dg.size && dg.size.z ? dg.size.z * 0.8 * 0.26 : 6, 5, 7.5);
      } else {
        const A = window.PRAtomix, inf = A.infoOf(b.z); try { await preloadFor(b.z, inf); } catch (e) { }
        if (C.dead()) return;
        const B = buildBeast(b.z, inf); applyForm(B, 0, false); B.root.scale.setScalar(b.gear ? 3.3 : 2.6); B.pose = Object.assign({ jaw: 0, rear: 0, lunge: 0, walk: 0, wt: 0, hit: 0 }, B.pose); b.B = B; b.obj = B.root;
        const sz = B.size || V(4, 3, 4); b.rad = clamp(Math.max(sz.x, sz.z) * 1.3, 2.6, 6);
      }
      if (b.gear) b.cogs = cogsFor(b);
      b.obj.position.copy(b.pos); b.yaw = Math.atan2(-b.home.x, -b.home.z); b.obj.rotation.y = b.yaw; scene.add(b.obj);
    } catch (e) { console.warn('boss', b.id, e); b.loading = false; }
  }

  const left = b => { const fw = window.PRFW; if (!fw || !fw.boss[b.id]) return 0; return Math.max(0, fw.boss[b.id] - (Date.now() - (window.PRFWAt || Date.now()))); };
  function clearTele(b) { if (!b.tele) return; b.tele.forEach(fx.drop); b.tele = null; }
  function reset(b) {
    clearTele(b); b.engaged = false; b.st = 'idle'; b.hp = b.max; b.cd = 2; b.act = null; b.slow = 0; b.deadT = 0; b.seal.visible = false; if (lock === b) lock = null;
    b.pos.copy(b.home); if (b.obj) { b.obj.rotation.z = 0; b.obj.position.copy(b.home); }
  }
  function engage(b) {
    if (lock && lock !== b) return false;
    b.engaged = true; b.t0 = performance.now(); b.st = 'chase'; lock = b; b.seal.visible = true; b.cd = 1;
    C.say('The arena seals! Bring down ' + b.name + '.', 4200); C.sfx('charge'); fx.ringFx(V(you.pos.x, you.pos.y, you.pos.z), b.col, 10);
    C.call('fwboss', { phase: 'start', region: b.id }).catch(er => { if (lock === b) { reset(b); C.say(er.message); } });
    return true;
  }
  function beaten(b) {
    b.st = 'dead'; b.deadT = 0; clearTele(b); b.seal.visible = false; if (lock === b) lock = null; b.engaged = false; C.shake(0.9);
    const p = b.pos; fx.ringFx(p, b.col, 22, 1.2); fx.pillarFx(p, '#ffffff', 50, 3, 1.1); fx.burst(V(p.x, p.y + 4, p.z), b.col, 60, 10, 8, 2); C.sfx('finisher');
    C.call('fwboss', { phase: 'end', region: b.id, win: true }).then(r => C.won(b, r), er => C.say(er.message));
  }
  /* damage from you or your Atomix */
  function deal(b, d, cls, at) {
    if (b.st === 'dead' || !b.obj || left(b) > 0 || (lock && lock !== b)) return false;
    d = Math.max(1, Math.round(d * rnd(0.92, 1.08))); b.hp = Math.max(0, b.hp - d); b.flinch = 1;
    if (b.B) b.B.pose.hit = 1;
    /* the server won't count a fight shorter than eight seconds */
    if (b.hp <= 0 && (!b.engaged || performance.now() - b.t0 < 9000)) b.hp = 1;
    fx.num(at || V(b.pos.x + rnd(-2, 2), b.pos.y + b.rad * 0.9, b.pos.z + rnd(-2, 2)), d, cls);
    if (!b.engaged) engage(b);
    if (b.hp <= 0) beaten(b);
    return true;
  }
  function target() {
    if (lock) return lock; let best = null, bd = 1e9;
    for (const b of list) { if (!b.obj || b.st === 'dead' || left(b) > 0) continue; const d = Math.hypot(you.pos.x - b.pos.x, you.pos.z - b.pos.z); if (d < b.arena + 14 && d < bd) { bd = d; best = b; } }
    return best;
  }

  /* ----- what each boss does ----- */
  function pick(b, dp) {
    const r = Math.random(), rage = b.hp / b.max < 0.4;
    if (b.kind === 'dragon') { if (dp < b.rad + 9) return r < 0.4 ? 'bite' : r < 0.65 ? 'slam' : r < 0.85 ? 'sweep' : 'breath'; if (dp < 30) return r < 0.6 ? 'breath' : rage ? 'rain' : 'breath'; return rage ? 'rain' : null; }
    if (dp < b.rad + 7) return r < 0.45 ? 'swipe' : r < 0.8 ? 'slam' : 'charge'; if (dp < 28) return r < 0.5 ? 'charge' : r < 0.8 ? 'orb' : 'rain'; return rage ? 'rain' : 'orb';
  }
  function start(b, kind, dp) {
    const p = b.pos, tg = C.bossTarget(), dir = V(tg.x - p.x, 0, tg.z - p.z); if (dir.lengthSq() < 0.01) dir.set(0, 0, 1); dir.normalize();
    const rage = b.hp / b.max < 0.4, sp = rage ? 0.8 : 1, y = p.y;
    const dur = (b.kind === 'dragon' ? DUR[kind] : { swipe: 1.3, slam: 1.7, charge: 1.5, orb: 1.2, rain: 1.9 }[kind]) * sp;
    const su = b.kind === 'dragon' ? STRIKE[kind === 'rain' ? 'breath' : kind] : 0.55;
    const a = b.act = { kind, t: 0, dur, su, dir, done: false, spots: [], tick: 0, len: 0, hit: {} }, m = [];
    if (kind === 'bite') m.push(fx.teleCone(p.x, y, p.z, b.rad + 9, dir, 1.3));
    if (kind === 'breath') m.push(fx.teleCone(p.x, y, p.z, 32, dir, 0.75));
    if (kind === 'sweep') m.push(fx.teleDisc(p.x, y, p.z, b.rad + 11));
    if (kind === 'swipe') m.push(fx.teleCone(p.x, y, p.z, b.rad + 5.5, dir, 1.75));
    if (kind === 'slam') m.push(fx.teleDisc(p.x, y, p.z, b.rad + (b.kind === 'dragon' ? 9 : 7.5)));
    if (kind === 'charge') { a.len = clamp(dp + 5, 12, 34); m.push(fx.teleLine(p, y, dir, a.len, 4.6)); }
    if (kind === 'rain') for (let i = 0; i < 5; i++) {
      const an = rnd(0, TAU), d = i ? rnd(4, 14) : 0; let x = tg.x + Math.cos(an) * d, z = tg.z + Math.sin(an) * d; const dd = Math.hypot(x - b.home.x, z - b.home.z), lim = b.arena - 3;
      if (dd > lim) { x = b.home.x + (x - b.home.x) * lim / dd; z = b.home.z + (z - b.home.z) * lim / dd; }
      a.spots.push([x, z]); m.push(fx.teleDisc(x, ground(x, z), z, 4.6));
    }
    b.tele = m; b.st = 'act'; C.sfx(kind === 'breath' || kind === 'rain' ? 'charge' : 'growl');
  }
  const hitAll = (test, dmg, from) => C.victims().forEach(v => { if (test(v.pos)) v.hit(dmg, from); });
  function mouthPos(b) { if (b.dg) { b.dg.root.updateWorldMatrix(true, true); return b.dg.mouth.getWorldPosition(V(0, 0, 0)); } return V(b.pos.x + Math.sin(b.yaw) * b.rad, b.pos.y + 2.5, b.pos.z + Math.cos(b.yaw) * b.rad); }
  function strike(b) {
    const a = b.act, p = b.pos, dir = a.dir, col = b.col, atk = b.atk;
    clearTele(b);
    const inCone = (v, r, half) => { const dx = v.x - p.x, dz = v.z - p.z, d = Math.hypot(dx, dz); return d < r && (dx * dir.x + dz * dir.z) / (d || 1) > Math.cos(half); };
    const within = r => v => Math.hypot(v.x - p.x, v.z - p.z) < r;
    if (a.kind === 'bite') { hitAll(v => inCone(v, b.rad + 9, 0.65), 26 * atk, p); const q = V(p.x + dir.x * (b.rad + 4), p.y + 2.5, p.z + dir.z * (b.rad + 4)); fx.slashFx(q, b.yaw, '#ffffff', 5, 0.9); fx.slashFx(q, b.yaw, col, 6, -0.9); fx.burst(q, col, 24, 6, 4); C.shake(0.5); C.sfx('hit'); }
    else if (a.kind === 'sweep') { hitAll(within(b.rad + 11), 20 * atk, p); fx.ringFx(p, col, b.rad + 13); fx.ringFx(p, '#ffffff', b.rad + 9, 0.5); C.shake(0.4); C.sfx('slash'); }
    else if (a.kind === 'swipe') { hitAll(v => inCone(v, b.rad + 5.5, 0.875), 20 * atk, p); fx.slashFx(V(p.x + dir.x * (b.rad + 1.5), p.y + 1.8, p.z + dir.z * (b.rad + 1.5)), b.yaw, col, 4); C.sfx('slash'); }
    else if (a.kind === 'slam') { const r = b.rad + (b.kind === 'dragon' ? 9 : 7.5); hitAll(within(r), 28 * atk, p); fx.ringFx(p, col, r + 2); fx.burst(V(p.x, p.y + 0.5, p.z), '#b9a98a', 40, 10, 5, 1.6); C.shake(0.8); C.sfx('hit'); }
    else if (a.kind === 'orb') for (let i = -1; i <= 1; i++) { const an = Math.atan2(dir.x, dir.z) + i * 0.26, d = V(Math.sin(an), 0, Math.cos(an)), o = fx.mesh('sph', fx.glow(col, 2), [p.x + d.x * b.rad, p.y + 1.7, p.z + d.z * b.rad], 0.6); scene.add(o); projs.push({ m: o, v: d.multiplyScalar(16), life: 3, dmg: 16 * atk }); }
    else if (a.kind === 'rain') { a.spots.forEach(([x, z]) => { const q = V(x, ground(x, z), z); fx.meteor(q, col, 0.3, 1.3, () => { hitAll(v => Math.hypot(v.x - x, v.z - z) < 4.6, 22 * atk, q); C.shake(0.35); }); fx.pillarFx(q, col, 24, 2, 0.6); }); C.sfx('slam'); }
  }
  const projs = [];
  function update(b, dt, T) {
    const d = Math.hypot(you.pos.x - b.home.x, you.pos.z - b.home.z), recover = left(b);
    if (!b.obj) { if (d < 260 && !b.loading) load(b); return; }
    const show = d < 520 && (recover <= 0 || b.st === 'dead'); b.obj.visible = show; b.mark.visible = d < 520;
    if (!show) return;
    const root = b.obj, p = b.pos, rage = b.hp / b.max < 0.4;
    b.flinch = Math.max(0, (b.flinch || 0) - dt * 3); b.cd -= dt; b.slow = Math.max(0, b.slow - dt);
    let move = 0, want = null, face = null, pose = {};
    if (b.st === 'dead') {
      b.deadT += dt; root.rotation.z = Math.min(1.3, b.deadT * 1.1); root.position.y = b.home.y - Math.min(4, b.deadT * 1.6);
      if (b.deadT > 2.6) root.visible = false; if (recover <= 0 && b.deadT > 4) reset(b);
    } else {
      const tg = b.engaged ? C.bossTarget() : you.pos, to = V(tg.x - p.x, 0, tg.z - p.z), dp = to.length(), inside = d < b.arena + 6;
      const spd = (b.kind === 'dragon' ? 5.5 : 6.5) * (rage ? 1.3 : 1) * (b.slow > 0 ? 0.55 : 1);
      if (b.st === 'idle') {
        if (b.hp < b.max) b.hp = Math.min(b.max, b.hp + b.max * 0.05 * dt);
        if (!C.youDead() && !lock && inside && dp < b.arena * 0.8) { b.st = 'chase'; C.say(b.name + ' notices you!', 2200); C.sfx('growl'); }
        else { if (!b.wander || Math.hypot(b.wander.x - p.x, b.wander.z - p.z) < 1.5) { const a = rnd(0, TAU), q = rnd(0, b.arena * 0.3); b.wander = V(b.home.x + Math.cos(a) * q, 0, b.home.z + Math.sin(a) * q); } want = b.wander; move = 2; }
      } else if (b.st === 'chase') {
        if (!b.engaged && (!inside || C.youDead())) b.st = 'idle';
        else {
          face = to; if (dp > b.rad + 4) { want = tg; move = spd; }
          if (b.cd <= 0 && dp < 42 && !C.youDead()) { const k = pick(b, dp); if (k) { if (!b.engaged) engage(b); if (b.engaged) start(b, k, dp); } }
        }
      } else if (b.st === 'act') {
        const a = b.act; a.t += dt; const u = a.t / a.dur;
        if (b.tele) b.tele.forEach(m => { m.material.opacity = 0.16 + 0.4 * Math.min(1, u / a.su) + Math.sin(T * 22) * 0.04; });
        if (a.kind !== 'bite' && a.kind !== 'sweep' && a.kind !== 'rain') face = V(a.dir.x, 0, a.dir.z); else if (a.kind !== 'sweep') face = V(a.dir.x, 0, a.dir.z);
        if (!a.done && u >= a.su) { a.done = true; if (a.kind !== 'breath' && a.kind !== 'charge') strike(b); else clearTele(b); }
        if (a.kind === 'breath' && u >= a.su && u < 0.84) {
          const from = mouthPos(b);
          for (let i = 0; i < 4; i++) { const an = Math.atan2(a.dir.x, a.dir.z) + rnd(-0.32, 0.32), sp = rnd(26, 42); fx.mote(from, i % 3 ? b.col : '#ffffff', rnd(0.6, 1.8), V(Math.sin(an) * sp, (p.y + 1 - from.y) * rnd(0.8, 1.6), Math.cos(an) * sp), rnd(0.5, 0.8), 0.75); }
          a.tick -= dt; if (a.tick <= 0) { a.tick = 0.28; hitAll(v => { const dx = v.x - p.x, dz = v.z - p.z, q = Math.hypot(dx, dz); return q < 32 && (dx * a.dir.x + dz * a.dir.z) / (q || 1) > Math.cos(0.38); }, 9 * b.atk, p); C.shake(0.2); }
        }
        if (a.kind === 'charge' && u >= a.su && u < 0.9) {
          const v = a.len / (a.dur * (0.9 - a.su)); p.x += a.dir.x * v * dt; p.z += a.dir.z * v * dt; move = 20;
          C.victims().forEach((vc, i) => { if (!a.hit[i] && Math.hypot(vc.pos.x - p.x, vc.pos.z - p.z) < b.rad + 1.8) { a.hit[i] = 1; vc.hit(28 * b.atk, p); } });
        }
        if (b.kind === 'dragon') pose = dragonMove(a.kind === 'rain' ? 'breath' : a.kind, u);
        else pose = { act: { k: a.kind === 'swipe' || a.kind === 'charge' ? 'attack' : 'special', u: Math.min(1, u) }, rear: a.kind === 'slam' || a.kind === 'rain' ? (u < a.su ? 1 : 0) : 0, jaw: u < 0.7 ? 1 : 0, lunge: u > a.su && u < 0.8 ? 1 : 0 };
        if (u >= 1) { b.act = null; b.st = 'chase'; b.cd = (rage ? 0.5 : 1.2) + rnd(0, 0.6); }
      }
      if (want && move) { const q = V(want.x - p.x, 0, want.z - p.z), L = q.length(); if (L > 0.1) { q.normalize(); p.x += q.x * Math.min(L, move * dt); p.z += q.z * Math.min(L, move * dt); if (!face) face = q; } }
      const dh = Math.hypot(p.x - b.home.x, p.z - b.home.z), lim = b.arena - 4; if (dh > lim) { p.x = b.home.x + (p.x - b.home.x) * lim / dh; p.z = b.home.z + (p.z - b.home.z) * lim / dh; }
      if (face) { let ry = Math.atan2(face.x, face.z) - b.yaw; ry = Math.atan2(Math.sin(ry), Math.cos(ry)); b.yaw += ry * Math.min(1, dt * (b.st === 'act' ? 5 : 3.5)); }
      root.rotation.y = b.yaw; p.y += (ground(p.x, p.z) - p.y) * Math.min(1, dt * 8); root.position.copy(p);
    }
    b.walk += ((move ? 1 : 0) - b.walk) * Math.min(1, dt * 6); b.wt += dt * (2.2 + move * 0.7);
    if (b.dg) b.dg.animate(T, dt, Object.assign({ walk: b.walk, wt: b.wt }, pose, { hit: (pose.hit || 0) + (b.flinch || 0) * 0.5 }));
    else { const q = b.B.pose; q.walk = b.walk; q.wt = b.wt * 1.6; q.act = pose.act || null; q.rear = pose.rear || 0; q.jaw = pose.jaw || 0; q.lunge = pose.lunge || 0; q.hit = b.flinch || 0; animateBeast(b.B, T, dt); tickForm(b.B, T); }
  }
  function tick(dt, T) {
    for (const b of list) { update(b, dt, T); if (b.cogs) turnCogs(b, dt, T); }
    for (let i = projs.length - 1; i >= 0; i--) {
      const q = projs[i]; q.life -= dt; q.m.position.addScaledVector(q.v, dt); if (Math.random() < 0.5) fx.burst(q.m.position, '#ffffff', 1, 0.3, 0.2);
      for (const vc of C.victims()) if (Math.hypot(q.m.position.x - vc.pos.x, q.m.position.z - vc.pos.z) < 1.8) { vc.hit(q.dmg, q.m.position); q.life = 0; fx.burst(q.m.position, '#ff6a5a', 12, 3, 2); break; }
      if (q.life <= 0) { scene.remove(q.m); projs.splice(i, 1); }
    }
    if (lock) lock.seal.material.opacity = 0.1 + Math.sin(T * 4) * 0.035;
  }
  return { list, tick, target, deal, reset, left, get lock() { return lock; } };
}
