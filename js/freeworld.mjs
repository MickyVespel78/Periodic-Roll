/* Free World: a singleplayer open world. You are a fighter with a scroll. You learn five fighting styles, earn the
   Sword Cloak, sail between islands, ride updrafts to the sky and take on eight dragons with your Atomix beside you.
   Crystals lend you moves, the machines of Gearhaven drop the gears that unlock more, and some nights the stars fall.
   Loot, learning, the story and every purchase are decided by the server. */
import * as THREE from './vendor/three.module.min.js';
import { buildBeast, animateBeast } from './atomix-beasts.mjs';
import { applyForm, tickForm, preloadFor, SFX } from './atomix3d.mjs';
import { loadMapData, buildMap } from './map.mjs';
import { loadFighter, makeFighter, STYLES } from './fighter.mjs';
import { makeFx } from './fw-fx.mjs';
import { makeBosses, LAIRS, ISLES } from './fw-boss.mjs';
import { makeCine } from './fw-cine.mjs';
import { makeMenus, CR, CRY_MOVES, STYLE_MOVES } from './fw-menu.mjs';
import { castCrystal } from './fw-crystal.mjs';
import { makeSky } from './fw-sky.mjs';

const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = n => (window.PRGame && PRGame.fmt ? PRGame.fmt(n) : String(n));
function hash(a) { a = Math.imul(a ^ a >>> 16, 0x45d9f3b); a = Math.imul(a ^ a >>> 16, 0x45d9f3b); return ((a ^ a >>> 16) >>> 0) / 4294967296; }

const FSC = 0.32;                  // the fighter model is 7 units tall; in the world he is a little over 2
const HP = 160, PET_HP = 100, PET_HIT = 0.35, LAST_STAND = 0.1, COMP_SC = 0.6, PET_RESPAWN = 60, SPAN = 900, EDGE = 932;
const GEM_CD = [15, 22, 35];
const SKY = { earth: '#cfeaff', fire: '#e08a5a', thunder: '#8d9bbd', dark: '#6a5a8a', ice: '#e3f4ff', void: '#43246e', water: '#bfe8ff', light: '#ffe6bd', none: '#a9d6ff' };

let W = null;
export function openWorld() { if (W) return; W = makeWorld(); }

function call(act, body) {
  return PRAuth.call(act, body).then(res => { try { PRGame.apply(res); } catch (e) { } if (res.FW) { window.PRFW = res.FW; window.PRFWAt = Date.now(); window.dispatchEvent(new Event('pr-fw')); } return res; });
}

function makeWorld() {
  const root = document.createElement('div'); root.id = 'fwRoot'; root.className = 'fw v5';
  const act = (k, key, name) => '<button type="button" data-k="' + k + '"><b>' + key + '</b><span>' + name + '</span><i></i></button>';
  root.innerHTML = '<canvas class="fw-cv"></canvas>'
    + '<div class="fw-hud"><div class="fw-top"><div class="fw-reg"><b id="fwRegN">Camp</b><small id="fwRegS"></small></div><div class="fw-chips" id="fwChips"></div>'
    + '<div class="fw-btns"><button type="button" class="gbtn" id="fwScrollB">Scroll <kbd>Q</kbd></button><button type="button" class="gbtn" id="fwGearB">Character <kbd>G</kbd></button><button type="button" class="gbtn" id="fwMapB">Map <kbd>M</kbd></button><button type="button" class="gbtn" id="fwExit">Leave</button></div></div>'
    + '<canvas class="fw-map" id="fwMap" width="150" height="150"></canvas><div class="fw-sense" id="fwSense" hidden><i></i><span></span></div>'
    + '<div class="fw-prompt" id="fwPrompt" hidden></div><div class="fw-keys"><kbd>WASD</kbd> move · <kbd>Shift</kbd> run · <kbd>Space</kbd> jump · <kbd>F</kbd> dodge · <kbd>J</kbd> or click to hit · <kbd>E</kbd> use</div><div class="fw-toast" id="fwToast" hidden></div></div>'
    + '<div class="fw-hp"><div class="fw-hpb"><i id="fwHpI"></i></div><span id="fwHpT"></span><div class="fw-fury"><i id="fwFuryI"></i></div></div>'
    + '<div class="fw-boss" id="fwBoss" hidden><b id="fwBossN"></b><div class="fw-bossb"><i id="fwBossI"></i></div><small id="fwBossS"></small></div>'
    + '<div class="fw-pet" id="fwPet" hidden><b id="fwPetN"></b><div class="fw-hpb"><i id="fwPetI"></i></div><small id="fwPetT"></small></div>'
    + '<div class="fw-abil" id="fwAbil">' + act('atk', 'J', 'Strike') + act('skill', 'K', 'Skill') + act('gem', '1', 'Crystal') + act('gem2', '2', '') + act('gem3', '3', '') + act('fin', 'R', 'Finisher') + act('dodge', 'F', 'Dodge') + '</div>'
    + '<div class="fw-nums" id="fwNums"></div><div class="fw-vig" id="fwVig"></div><div class="fw-dead" id="fwDead" hidden>Knocked out</div>'
    + '<div class="fw-modal" id="fwModal" hidden></div><div class="fw-load" id="fwLoad">Entering the Free World…</div>';
  document.body.appendChild(root); document.body.classList.add('fw-open');
  const $ = id => root.querySelector('#' + id);
  const cv = root.querySelector('.fw-cv');
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: false, powerPreference: 'high-performance' });
  const touch = !!(window.PRTouch && PRTouch.is);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, touch ? 1.3 : 1.6));
  let lights = null;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(SKY.none); scene.fog = new THREE.Fog(SKY.none, 200, 1100);
  const cam = new THREE.PerspectiveCamera(65, 1, 0.3, 2600);
  const hemi = new THREE.HemisphereLight('#eef4ff', '#5a6678', 1.25); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff0d2', 1.9); sun.position.set(60, 90, 35); scene.add(sun);
  const back = new THREE.DirectionalLight('#8fb0ff', 0.6); back.position.set(-50, 30, -60); scene.add(back);
  lights = { hemi, sun, back };
  const fx = makeFx(scene, cam, $('fwNums'));

  const state = { yaw: 0, pitch: 0.4, dist: 9, keys: new Set(), modal: null, T: 0, comp: null, nearest: null, shake: 0, ready: false, sea: false, run: false, digging: false };
  const P = { hp: HP, max: HP, inv: 0, dead: 0, hurt: 0, fury: 0, cd: { atk: 0, skill: 0, gem: 0, gem2: 0, gem3: 0, dodge: 0 }, move: 0, combo: 0, comboT: 0, cast: 0, dodge: 0, dodgeDir: V(0, 0, 1) };
  const you = { pos: V(0, 3, 14), vel: V(0, 0, 0), face: Math.PI, walk: 0, wt: 0, vy: 0, air: false, jumps: 0, fly: null };
  let raf = 0, last = performance.now(), M = null, bosses = null, cine = null, sky = null, pl = null, data = null, picture = null, boat = null;
  const npcs = [], later = [], tables = [];
  const after = (t, fn) => later.push({ t, fn });
  const SOUND = { slash: () => SFX.slash(), hit: () => SFX.hit(0.5), hurt: () => SFX.hit(1), step: () => SFX.step(), growl: () => SFX.fin('dino'), charge: () => SFX.charge(0.7), special: () => SFX.special(), frenzy: () => SFX.ult(), finisher: () => SFX.boom(), slam: () => SFX.boom() };
  const lastSfx = {};
  /* rapid-fire moves would otherwise stack the same noise many times over */
  const sfx = n => { const t = performance.now(); if (t - (lastSfx[n] || 0) < 70) return; lastSfx[n] = t; try { SOUND[n] && SOUND[n](); } catch (e) { } };
  const F = () => window.PRFW || { cr: {}, mv: {}, styles: {}, look: {}, won: {}, boss: {}, dug: [] };
  const armed = () => !!(F().cloak && F().wear);
  const styleNow = () => STYLES.find(s => s.id === F().style) || null;
  const shards = () => (window.PRGame && PRGame.shards ? PRGame.shards() : 0);

  /* ---------- ground, sky islands and sea ---------- */
  function floorAt(x, z, y = 1e9) {
    let h = M.walkable(x, z) ? M.heightAt(x, z) : M.sea + 0.3;
    for (const f of M.head.floats) { const dx = x - f[0], dz = z + f[1]; if (dx * dx + dz * dz < f[3] * f[3] && y >= f[2] - 1.8) h = Math.max(h, f[2]); }
    return h;
  }
  const onFloat = () => M.head.floats.some(f => Math.hypot(you.pos.x - f[0], you.pos.z + f[1]) < f[3] && you.pos.y > f[2] - 2);

  /* ---------- HUD and windows ---------- */
  const hint = $('fwPrompt'), toastEl = $('fwToast'), modal = $('fwModal'), abilEl = $('fwAbil');
  let toastT = 0;
  function say(t, ms = 3200) { toastEl.textContent = t; toastEl.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { toastEl.hidden = true; }, ms); }
  function chips() { const f = F(); if (sky) sky.sync(f); $('fwChips').innerHTML = Object.keys(CR).filter(k => (f.cr[k] || 0) > 0).map(k => '<span class="fw-chip" style="--cc:' + CR[k].c + '"><i></i>' + f.cr[k] + '</span>').join('') + (f.gears > 0 ? '<span class="fw-chip" style="--cc:#d9a04a">⚙ ' + f.gears + '</span>' : ''); }
  function openModal(html, onClick) { const fresh = modal.hidden; const sc = fresh ? 0 : (modal.firstChild ? modal.firstChild.scrollTop : 0); state.modal = true; state.keys.clear(); modal.classList.remove('side'); modal.innerHTML = '<div class="fw-card">' + html + '</div>'; modal.hidden = false; modal._h = onClick; modal.firstChild.scrollTop = sc; }
  function closeModal() { state.modal = null; modal.hidden = true; modal.classList.remove('side'); modal.innerHTML = ''; modal._h = null; if (menus) menus.closed(); }
  modal.addEventListener('click', e => { if (e.target === modal || e.target.closest('[data-x]')) { closeModal(); return; } if (modal._h) modal._h(e); });
  const lootHtml = l => { const bits = Object.keys(l.cr || {}).map(k => '<span class="fw-loot" style="--cc:' + CR[k].c + '"><span class="fw-gem" style="--cc:' + CR[k].c + '"></span>' + l.cr[k] + ' ' + CR[k].n + ' crystal</span>'); if (l.gears) bits.push('<span class="fw-loot" style="--cc:#d9a04a">⚙ ' + l.gears + (l.gears > 1 ? ' gears' : ' gear') + '</span>'); if (l.shards) bits.push('<span class="fw-loot">' + fmt(l.shards) + ' shards</span>'); return bits.join(''); };

  const menus = makeMenus({
    openModal, closeModal, esc, fmt, call, say, sfx, shards, you,
    changed: () => changed(),
    preview: look => { if (pl) pl.setLook(look); },
    summon: (z, form) => summon(z, form),
    get picture() { return picture; }, SPAN,
    bosses: () => bosses.list, left: b => bosses.left(b),
    home: () => goHome(), fallen: () => (sky ? sky.list() : []), previewStars: () => { if (sky && !bosses.lock) sky.show(); else say('Finish the fight first.'); }
  });
  /* something on the account changed: dress the fighter to match */
  function changed() {
    const f = F(); chips(); if (!pl) return;
    const s = styleNow();
    pl.setStyle(s ? s.id : 'sunforge'); pl.setCloak(armed()); pl.setLook(f.look || {});
    const was = P.max; P.max = Math.round(HP * (armed() ? 1.2 : 1)); P.hp = clamp(P.hp + (P.max - was), 1, P.max);
    abilEl.querySelector('[data-k="skill"] span').textContent = s ? STYLE_MOVES[s.id].skill : 'No style';
    const lv = f.gem ? (f.mv || {})[f.gem] || 0 : 0;
    ['gem', 'gem2', 'gem3'].forEach((k, i) => { const el = abilEl.querySelector('[data-k="' + k + '"]'); el.hidden = i > 0 && lv <= i; el.querySelector('span').textContent = lv > i ? CRY_MOVES[f.gem][i][0] : 'No crystal'; el.style.borderBottomColor = lv > i ? CR[f.gem].c : ''; });
    abilEl.style.setProperty('--fc', s ? s.color : '#9fe8ff');
    root.classList.toggle('nostyle', !s);
  }

  /* ---------- camp folk ---------- */
  function npc(x, z, look, label, kind) {
    const f = makeFighter(data, { world: true, lightK: 0 }); f.setLook(look); f.root.scale.setScalar(FSC * 1.04); f.root.position.set(x, floorAt(x, z), z); scene.add(f.root);
    const tag = fx.mesh('oct', fx.glow(kind === 'shop' ? '#ffd24a' : '#9fe8ff', 2), [x, f.root.position.y + 3.2, z], [0.18, 0.32, 0.18]); scene.add(tag);
    npcs.push({ f, x, z, label, kind, tag });
  }
  function runeTable(x, z) {
    const g = new THREE.Group(), y = floorAt(x, z), stone = fx.mat('#4a4660'), lit = fx.glow('#b58cff', 1.8);
    g.add(fx.mesh('cyl', stone, [0, 0.55, 0], [0.55, 1.1, 0.55])); g.add(fx.mesh('cyl', stone, [0, 1.18, 0], [1.6, 0.22, 1.6]));
    const ring = fx.mesh('tor', lit, [0, 1.31, 0], 1.25, [Math.PI / 2, 0, 0]); g.add(ring);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.add(fx.mesh('box', lit, [Math.cos(a) * 0.8, 1.32, Math.sin(a) * 0.8], [0.22, 0.05, 0.22], [0, -a, 0])); }
    const gem = fx.mesh('oct', fx.glow('#7ae8ff', 2), [0, 2.3, 0], [0.3, 0.5, 0.3]); g.add(gem);
    g.position.set(x, y, z); scene.add(g);
    tables.push(gem); npcs.push({ f: null, x, z, label: 'Use the Rune Table', kind: 'table', tag: gem });
  }
  function makeBoat() {
    const g = new THREE.Group();
    g.add(fx.mesh('box', fx.mat('#7a5232'), [0, 0, 0], [2.2, 0.55, 4.2])); g.add(fx.mesh('cone', fx.mat('#7a5232'), [0, 0, 2.9], [1.25, 1.8, 0.5], [Math.PI / 2, Math.PI / 4, 0]));
    g.add(fx.mesh('box', fx.mat('#a8794a'), [0, 0.32, 0], [1.9, 0.1, 3.8])); [-1.15, 1.15].forEach(s => g.add(fx.mesh('box', fx.mat('#5a3a22'), [s, 0.45, 0], [0.14, 0.4, 4.2])));
    g.add(fx.mesh('cyl', fx.mat('#5a3a22'), [0, 2.4, 0.7], [0.09, 4.2, 0.09])); g.add(fx.mesh('box', fx.mat('#f1e7d0', { side: THREE.DoubleSide }), [0, 3.1, 0.55], [2.2, 2, 0.06]));
    g.add(fx.mesh('box', fx.glow('#ff9a3a', 1), [0, 4.7, 0.7], [0.5, 0.25, 0.05])); g.visible = false; scene.add(g); return g;
  }

  /* ---------- your Atomix ---------- */
  const POSE0 = () => ({ jaw: 0, rear: 0, lunge: 0, walk: 0, wt: 0, hit: 0 });
  async function summon(z, form) {
    const A = window.PRAtomix; if (!A || !A.unlocked(z)) return;
    const inf = A.infoOf(z);
    try { await preloadFor(z, inf); } catch (e) { }
    if (!W) return;
    if (state.comp) { scene.remove(state.comp.B.root); state.comp = null; }
    const B = buildBeast(z, inf); applyForm(B, form || 0, false);
    B.root.scale.setScalar(COMP_SC); B.pose = Object.assign(POSE0(), B.pose);
    const p = you.pos; B.root.position.set(p.x - 2, p.y, p.z - 1.6); scene.add(B.root);
    const st = petStats(z), max = Math.round(PET_HP * st.hp);
    state.comp = { B, z, form: form || 0, pos: B.root.position, walk: 0, wt: 0, atk: null, cd: { atk: 1, spc: 4, mut: 12 }, max, hp: max, dead: 0, rt: 0, rage: false, shield: 0, calm: 0 };
    fx.burst(V(p.x, p.y + 1, p.z - 1.6), '#fff6c0', 26, 3, 3); fx.ringFx(B.root.position, '#fff6c0', 5); fx.pillarFx(B.root.position, '#fff6c0', 10, 1.2, 0.6); sfx('frenzy');
    say(A.SIG[z - 1][0] + ' answers the scroll.');
  }
  function petStats(z) {
    const lv = window.PRGame && PRGame.atxLevel ? PRGame.atxLevel(z) : 0, up = Math.min(10, lv), aw = lv >= 11;
    return { dm: (1 + 0.1 * up) * (aw ? 1.5 : 1), hp: (1 + 0.12 * up) * (aw ? 1.6 : 1), def: 1 - Math.min(0.6, 0.05 * up + (aw ? 0.25 : 0)) };
  }
  function setRage(c, on) {
    if (c.rage === on) return; c.rage = on; c.shield = on ? 4 : 0;
    c.B.awakeOn = on; c.B.awake = null; applyForm(c.B, c.form, false); c.B.root.scale.setScalar(on ? COMP_SC * 1.25 : COMP_SC);
    if (!on) return;
    fx.pillarFx(c.pos, '#ffd76a', 24, 2.2, 1); fx.ringFx(c.pos, '#ffd76a', 11, 1); fx.burst(V(c.pos.x, c.pos.y + 1.2, c.pos.z), '#ffd76a', 46, 6, 6); shake(0.8); sfx('finisher');
    say(window.PRAtomix.SIG[c.z - 1][0] + ' AWAKENS! Double damage, but it gets hurt more easily.', 4200);
  }
  function hurtPet(d) {
    const c = state.comp; if (!c || c.dead || c.shield > 0) return; c.calm = 4;
    d = Math.max(1, Math.round(d * PET_HIT * petStats(c.z).def * (c.rage ? 1.5 : 1)));
    const floor = Math.max(1, Math.round(c.max * LAST_STAND)), wake = !c.rage && c.hp - d <= floor;
    c.hp = wake ? Math.min(c.hp, floor) : Math.max(0, c.hp - d); c.B.pose.hit = 1;
    fx.num(V(c.pos.x, c.pos.y + 2.2, c.pos.z), '-' + d, 'hurt');
    if (wake) { setRage(c, true); return; }
    if (c.hp <= 0) { setRage(c, false); c.dead = 1; c.rt = PET_RESPAWN; c.atk = null; c.B.root.visible = false; fx.burst(V(c.pos.x, c.pos.y + 1.2, c.pos.z), '#ffffff', 40, 6, 5); say('Your Atomix was knocked out. It returns in ' + PET_RESPAWN + ' seconds.'); }
  }
  function restPet() { const c = state.comp; if (!c) return; setRage(c, false); c.dead = 0; c.hp = c.max; c.atk = null; c.B.pose.act = null; c.B.root.visible = true; c.pos.set(you.pos.x - 2, you.pos.y, you.pos.z - 1.6); }
  /* the Atomix is a pet: it picks its own fights and its own moves */
  function petAttack(c, dt) {
    const a = c.atk, b = a.tgt, bp = b.pos, pose = c.B.pose; a.t += dt; const u = a.t / a.dur;
    pose.act = { k: a.k === 'atk' ? 'attack' : 'special', u: Math.min(1, u) };
    const away = V(c.pos.x - bp.x, 0, c.pos.z - bp.z); if (away.lengthSq() < 0.01) away.set(0, 0, 1); away.normalize();
    const goal = V(bp.x, 0, bp.z).addScaledVector(away, b.rad + (a.k === 'atk' ? 1.6 : 9)), faceY = Math.atan2(bp.x - c.pos.x, bp.z - c.pos.z);
    const A = window.PRAtomix, col = a.k === 'mut' && c.form ? A.MUT_COL[c.form] || '#ff4ad9' : A.FAM[A.famOf(c.z)].c;
    const dm = petStats(c.z).dm * (c.rage ? 2 : 1), hp = V(bp.x, bp.y + 2, bp.z).addScaledVector(away, b.rad * 0.7);
    pose.lunge = a.k === 'atk' && u > 0.25 && u < 0.7 ? 1 : pose.lunge; if (a.k !== 'atk') { pose.rear = u < 0.55 ? 1 : 0.2; pose.jaw = u < 0.55 ? 1 : 0; }
    if (!a.hit && u >= (a.k === 'atk' ? 0.5 : 0.55)) {
      a.hit = true;
      if (a.k === 'atk') { fx.slashFx(hp, faceY, col, 2.6); fx.burst(hp, col, 12, 3, 2); bosses.deal(b, 36 * dm, '', hp); }
      else if (a.k === 'spc') { fx.beamFx(V(c.pos.x, c.pos.y + 2, c.pos.z), hp, col, 0.7, 0.4); fx.orbFx(hp, col, 0.5, 4, 0.5); fx.burst(hp, col, 22, 6, 4); bosses.deal(b, 105 * dm, 'big', hp); }
      else { for (let k = 0; k < 6; k++) { const an = k / 6 * TAU, o = V(bp.x + Math.cos(an) * (b.rad + 2), bp.y, bp.z + Math.sin(an) * (b.rad + 2)); fx.pillarFx(o, col, 26, 1, 0.8); fx.beamFx(V(bp.x, bp.y + 26, bp.z), o, col, 0.2, 0.6); } fx.orbFx(hp, col, 1, 7, 0.7); shake(0.5); bosses.deal(b, 270 * dm, 'big', hp); }
      sfx(a.k === 'atk' ? 'hit' : 'special');
    }
    const to = V(goal.x - c.pos.x, 0, goal.z - c.pos.z), dist = to.length(); if (dist > 0.05) { to.normalize(); c.pos.addScaledVector(to, Math.min(dist, (a.k === 'atk' ? 30 : 18) * dt)); }
    let ry = faceY - c.B.root.rotation.y; ry = Math.atan2(Math.sin(ry), Math.cos(ry)); c.B.root.rotation.y += ry * Math.min(1, dt * 14);
    c.walk = dist > 0.5 ? 1 : 0; c.wt += dt * 14;
    if (a.t >= a.dur) { c.atk = null; pose.act = null; }
  }
  function petTick(dt, T) {
    const c = state.comp; if (!c) return; c.shield = Math.max(0, c.shield - dt); c.calm = Math.max(0, c.calm - dt); for (const k in c.cd) c.cd[k] = Math.max(0, c.cd[k] - dt);
    if (c.dead) { c.rt -= dt; if (c.rt <= 0) { restPet(); fx.burst(V(c.pos.x, c.pos.y + 1, c.pos.z), '#fff6c0', 30, 4, 4); fx.ringFx(c.pos, '#fff6c0', 6); say('Your Atomix is back.'); } return; }
    if (!bosses.lock && c.calm <= 0 && c.hp < c.max) { c.hp = Math.min(c.max, c.hp + c.max * 0.08 * dt); if (c.rage && c.hp >= c.max * 0.5) setRage(c, false); }
    const pose = c.B.pose; pose.hit = Math.max(0, pose.hit - dt * 3); pose.lunge *= Math.exp(-dt * 6); pose.rear *= Math.exp(-dt * 5); pose.jaw *= Math.exp(-dt * 5);
    const b = bosses.lock;
    if (!c.atk && b && b === bosses.lock && !P.dead) for (const k of ['mut', 'spc', 'atk']) if ((k !== 'mut' || c.form) && c.cd[k] <= 0) { c.cd[k] = { atk: 1.1, spc: 7, mut: 30 }[k] * (c.rage ? 0.6 : 1); c.atk = { k, t: 0, tgt: b, hit: false, dur: k === 'atk' ? 0.6 : k === 'spc' ? 1.0 : 1.5 }; break; }
    if (c.atk) petAttack(c, dt);
    else {
      const a = pl.root.rotation.y, tgt = V(you.pos.x - Math.cos(a) * 2 - Math.sin(a) * 1.6, 0, you.pos.z + Math.sin(a) * 2 - Math.cos(a) * 1.6);
      const to = tgt.sub(c.pos); to.y = 0; const dist = to.length(), cs = Math.min(dist * 3.2, 30);
      if (dist > 80) c.pos.set(you.pos.x - 2, you.pos.y, you.pos.z);
      else if (dist > 0.06) { to.normalize(); c.pos.addScaledVector(to, Math.min(dist, cs * dt)); let ry = Math.atan2(to.x, to.z) - c.B.root.rotation.y; ry = Math.atan2(Math.sin(ry), Math.cos(ry)); if (dist > 0.4) c.B.root.rotation.y += ry * Math.min(1, dt * 7); }
      c.walk += (Math.min(1, cs / 4) * (dist > 0.3 ? 1 : 0) - c.walk) * Math.min(1, dt * 8); c.wt += dt * (3 + Math.min(cs, 12) * 0.9);
    }
    const fy = you.air || you.fly ? you.pos.y : floorAt(c.pos.x, c.pos.z, you.pos.y + 1); c.pos.y += (fy - c.pos.y) * Math.min(1, dt * 12);
    pose.walk = c.walk; pose.wt = c.wt; animateBeast(c.B, T, dt); tickForm(c.B, T);
  }

  /* ---------- your own fighting ---------- */
  const dmgK = () => (armed() ? 1.2 : 1);
  const gap = b => Math.hypot(b.pos.x - you.pos.x, b.pos.z - you.pos.z) - b.rad;
  const near = r => { const b = bosses.target(); return b && gap(b) < r ? b : null; };
  const faceTo = p => { you.face = Math.atan2(p.x - you.pos.x, p.z - you.pos.z); };
  const fwdV = () => V(Math.sin(you.face), 0, Math.cos(you.face));
  const hpOf = b => V(b.pos.x + (you.pos.x - b.pos.x) * 0.25, b.pos.y + 2.4, b.pos.z + (you.pos.z - b.pos.z) * 0.25);
  const busy = () => P.dead || state.modal || !pl || cine.on || you.fly || state.sea;
  const fury = n => { if (styleNow()) P.fury = Math.min(100, P.fury + n); };
  function attack() {
    if (busy() || P.cd.atk > 0 || P.cast > 0 || P.dodge > 0) return;
    P.combo = P.comboT > 0 ? P.combo % 3 + 1 : 1; const n = P.combo, dur = n === 3 ? 0.62 : 0.46;
    P.move = 1e-4; P.moveDur = dur; P.cd.atk = dur * 0.86; P.comboT = dur + 0.5;
    const b = near(14); if (b) faceTo(b.pos);
    const s = styleNow(); sfx('slash');
    after(dur * 0.42, () => {
      const t = near(armed() ? 5.5 : 4); if (!t) return;
      const d = fwdV(), to = V(t.pos.x - you.pos.x, 0, t.pos.z - you.pos.z).normalize(); if (d.dot(to) < 0.2) return;
      const dmg = (s ? [70, 80, 130][n - 1] : 32) * dmgK(), q = hpOf(t), col = s ? s.color : '#ffffff';
      q.copy(V(you.pos.x, you.pos.y + 1.6, you.pos.z)).addScaledVector(to, Math.min(5, gap(t) + 1.5));
      if (bosses.deal(t, dmg, n === 3 ? 'big' : '', q)) { fx.slashFx(q, you.face, col, n === 3 ? 3.2 : 2.2); fx.burst(q, col, n === 3 ? 20 : 9, 5, 3); if (n === 3) { fx.ringFx(V(q.x, you.pos.y, q.z), col, 5, 0.4); shake(0.35); } sfx('hit'); fury(n === 3 ? 10 : 6); }
    });
  }
  function dodge() {
    if (busy() || P.cd.dodge > 0 || you.air) return;
    P.cd.dodge = 0.9; P.dodge = 1e-4; P.inv = Math.max(P.inv, 0.5); P.move = 0;
    P.dodgeDir = you.vel.lengthSq() > 1 ? you.vel.clone().setY(0).normalize() : fwdV(); sfx('slash');
  }
  function skill() {
    const s = styleNow(); if (busy() || !s || P.cd.skill > 0 || P.cast > 0) { if (!s && !busy()) say('Master Ren in camp can teach you a style.'); return; }
    const b = near(45); if (!b) { say('No boss in range.'); return; }
    P.cd.skill = 10; P.cast = 1e-4; P.castDur = 1.1; P.move = 0; faceTo(b.pos); sfx('charge');
    const d = dmgK(), col = s.color, hot = s.hot;
    const dash = keep => after(0.33, () => { const g = gap(b) - keep; if (g > 0) { const to = V(b.pos.x - you.pos.x, 0, b.pos.z - you.pos.z).normalize(), from = you.pos.clone(); you.pos.addScaledVector(to, g); fx.beamFx(V(from.x, from.y + 1.2, from.z), V(you.pos.x, you.pos.y + 1.2, you.pos.z), col, 0.5, 0.35); } });
    const hit = (t, dmg, big) => after(t, () => { if (bosses.deal(b, dmg * d, big ? 'big' : '', hpOf(b))) fury(5); });
    if (s.id === 'sunforge') { dash(2.5); after(0.5, () => { const q = hpOf(b); fx.orbFx(q, hot, 0.5, 5, 0.45); fx.orbFx(q, col, 1, 9, 0.7, 0.6); fx.ringFx(b.pos, col, 16); fx.pillarFx(b.pos, col, 24, 3, 0.7); fx.burst(q, col, 40, 9, 6, 1.4); shake(0.7); sfx('special'); }); hit(0.52, 420, true); }
    if (s.id === 'moonveil') for (let i = 0; i < 3; i++) after(0.42 + i * 0.17, () => { const from = V(you.pos.x, you.pos.y + 1.4, you.pos.z); fx.crescent(from, hpOf(b), i === 1 ? hot : col, 2.6 + i * 0.6, 0.3, () => { fx.burst(hpOf(b), col, 16, 6, 3); sfx('slash'); if (bosses.deal(b, 140 * d, 'big', hpOf(b))) fury(4); }); });
    if (s.id === 'starfall') for (let i = 0; i < 8; i++) after(0.4 + i * 0.09, () => { const q = V(b.pos.x + rnd(-3, 3), b.pos.y, b.pos.z + rnd(-3, 3)); fx.meteor(q, i % 2 ? col : hot, 0.4, rnd(0.6, 1.1), () => { if (bosses.deal(b, 55 * d, '', V(q.x, q.y + 3, q.z))) fury(2); shake(0.2); }); });
    if (s.id === 'lodestone') { dash(2); for (let i = 0; i < 3; i++) after(0.45 + i * 0.15, () => { const q = hpOf(b); for (let k = 0; k < 4; k++) fx.beamFx(V(q.x + rnd(-8, 8), q.y + rnd(-2, 8), q.z + rnd(-8, 8)), q, k % 2 ? col : hot, 0.2, 0.22); fx.orbFx(q, col, 0.5, 3.5, 0.3); sfx('hit'); }); [0.46, 0.61, 0.76].forEach(t => hit(t, 140, true)); }
    if (s.id === 'voidflare') { after(0.45, () => { const q = () => V(b.pos.x, b.pos.y + 6, b.pos.z); fx.orbFx(q(), '#000000', 0.5, 3, 3.4, 0.95, true); fx.orbFx(q(), col, 1, 4.2, 3.4, 0.45); fx.hoopFx(q(), hot, 6, 3.6, 3, 1.2, 0); sfx('special'); for (let i = 0; i < 8; i++) after(0.2 + i * 0.38, () => { fx.beamFx(q(), hpOf(b), col, 0.35, 0.25); fx.burst(hpOf(b), col, 8, 4, 2); if (bosses.deal(b, 62 * d, '', hpOf(b))) fury(2); }); }); }
  }
  function crystal(n = 1) {
    const g = F().gem, key = n > 1 ? 'gem' + n : 'gem'; if (busy() || P.cd[key] > 0 || P.cast > 0) return;
    if (!g) { say('Pick a crystal ability in Character (G). Dragons drop crystals.'); return; }
    if (((F().mv || {})[g] || 0) < n) { say('Unlock that move at the Rune Table in camp.'); return; }
    const b = near(45); if (!b) { say('No boss in range.'); return; }
    const col = CR[g].c, d = dmgK();
    P.cd[key] = GEM_CD[n - 1]; P.cast = 1e-4; P.castDur = n === 3 ? 1.4 : 1; P.move = 0; faceTo(b.pos); sfx('charge');
    const kit = {
      fx, b, you, after, shake, sfx, hpOf: () => hpOf(b),
      foot: (r = 3) => V(b.pos.x + rnd(-r, r), b.pos.y, b.pos.z + rnd(-r, r)),
      hit: (dmg, big = true) => bosses.deal(b, dmg * d, big ? 'big' : '', hpOf(b)),
      heal: q => { if (!P.dead) P.hp = Math.min(P.max, P.hp + P.max * q); fx.pillarFx(you.pos, col, 6, 1, 0.6); },
      healPet: q => { const c = state.comp; if (c && !c.dead) c.hp = Math.min(c.max, c.hp + c.max * q); },
      freeze: (wait, slow) => { b.cd = Math.max(b.cd, wait); b.slow = slow; if (b.act) { b.act = null; b.st = 'chase'; if (b.tele) { b.tele.forEach(fx.drop); b.tele = null; } } }
    };
    after(0.4, () => { sfx('special'); castCrystal(g, n, kit, col); });
  }
  function finisher() {
    const s = styleNow(); if (busy() || !s) return;
    if (P.fury < 100) { say('Land more hits to charge your Finisher.'); return; }
    const b = near(40); if (!b) { say('No boss in range.'); return; }
    faceTo(b.pos); P.move = 0; P.cast = 0; P.dodge = 0; P.fury = 0; state.keys.clear(); you.vel.set(0, 0, 0); later.length = 0;
    const sword = armed();
    if (!b.engaged) bosses.deal(b, 1, '');
    cine.play(s.id + ':' + (sword ? 'sword' : 'bare'), s, b, () => { P.inv = 1.5; you.air = false; you.vy = 0; bosses.deal(b, (sword ? 1900 : 1500), 'crit', hpOf(b)); });
  }

  /* ---------- being hurt ---------- */
  function hurt(d, from) {
    if (P.inv > 0 || P.dead || (cine && cine.on)) return; d = Math.max(1, Math.round(d)); P.hp = Math.max(0, P.hp - d); P.hurt = 0.35; P.inv = 0.55; shake(0.4); fury(d * 0.4);
    fx.num(V(you.pos.x, you.pos.y + 2.6, you.pos.z), '-' + d, 'hurt'); fx.burst(V(you.pos.x, you.pos.y + 1.2, you.pos.z), '#ff6a5a', 10, 2.4, 2); sfx('hurt');
    if (from) { const k = V(you.pos.x - from.x, 0, you.pos.z - from.z); if (k.lengthSq() > 0.01) you.vel.addScaledVector(k.normalize(), 10); }
    if (P.hp <= 0) knockout();
  }
  const victims = () => { const v = []; if (!P.dead) v.push({ pos: you.pos, hit: hurt }); const c = state.comp; if (c && !c.dead) v.push({ pos: c.pos, hit: d => hurtPet(d) }); return v; };
  const bossTarget = () => { const c = state.comp; return c && !c.dead && Math.floor(state.T / 5) % 2 ? c.pos : you.pos; };
  function goHome() { if (bosses.lock) { say('You can\'t leave a sealed arena.'); return; } you.pos.set(0, floorAt(0, 14), 14); you.vel.set(0, 0, 0); you.air = false; you.fly = null; restPet(); fx.ringFx(you.pos, '#9fe8ff', 6); }
  function knockout() {
    const b = bosses.lock; P.dead = 1; state.keys.clear(); $('fwDead').hidden = false; P.move = 0; P.cast = 0; later.length = 0;
    if (b) call('fwboss', { phase: 'end', region: b.id, win: false }).catch(() => { });
    setTimeout(() => { if (!W) return; P.dead = 0; P.hp = P.max; P.inv = 1.5; P.fury = 0; $('fwDead').hidden = true; if (b) bosses.reset(b); goHome(); say('You wake up in camp. The boss healed back to full.'); }, 2400);
  }
  function giveUpModal() {
    const b = bosses.lock;
    openModal('<div class="sec-head"><h2>Give up the fight?</h2></div><p class="info">The arena stays sealed until ' + esc(b.name) + ' falls or you do. If you leave now it heals back to full and you get nothing.</p><button type="button" class="buy" data-give>Give up</button> <button type="button" class="gbtn" data-x>Keep fighting</button>', e => {
      if (e.target.closest('[data-give]')) { closeModal(); call('fwboss', { phase: 'end', region: b.id, win: false }).catch(() => { }); bosses.reset(b); later.length = 0; say('You gave up. The boss healed back to full.'); }
    });
  }
  function won(b, r) {
    P.hp = P.max; if (state.comp && !state.comp.dead) { setRage(state.comp, false); state.comp.hp = state.comp.max; }
    if (!W || !r.loot) return;
    const got = Object.keys(r.loot.cr || {}).length;
    const note = b.gear ? 'Gears unlock new crystal moves at the Rune Table in camp.' : b.kind === 'dragon' ? (got ? 'A crystal! That was a 12.5% drop.' : 'No crystal this time (12.5% chance). It returns in 2 minutes.') : 'Island guardians pay in shards. It returns in 2 minutes.';
    openModal('<div class="sec-head"><h2>' + esc(b.name) + ' falls!</h2></div><div class="fw-lootrow">' + lootHtml(r.loot) + '</div><p class="info">' + note + '</p><button type="button" class="buy" data-x>Take it</button>');
  }

  /* ---------- using things ---------- */
  function spotPos(day, l, i) { const a = hash(day * 977 + LAIRS.indexOf(l) * 131 + i * 17 + 1) * TAU, r = 10 + hash(day * 313 + LAIRS.indexOf(l) * 71 + i * 29 + 7) * 34, c = M.lairs[l.id]; return [c.x + Math.cos(a) * r, c.z + Math.sin(a) * r]; }
  function nearest() {
    const p = you.pos; let best = null, bd = 1e9;
    const cand = (kind, x, z, r, label, d2) => { const d = Math.hypot(p.x - x, p.z - z); if (d < r && d < bd) { bd = d; best = { kind, label, d: d2 }; } };
    for (const n of npcs) cand(n.kind, n.x, n.z, 4.5, n.label, n);
    const f = window.PRFW;
    if (f && !bosses.lock) for (const l of LAIRS) { const c = M.lairs[l.id]; if (!c || Math.hypot(p.x - c.x, p.z - c.z) > 60) continue; for (let i = 0; i < 2; i++) { if (f.dug.indexOf(f.day + ':' + l.id + ':' + i) >= 0) continue; const [x, z] = spotPos(f.day, l, i); cand('dig', x, z, 2.8, 'Dig here', { l, i }); } }
    if (sky && sky.night !== null && sky.night !== 'preview') for (const s of sky.list()) cand('star', s.x, s.z, 3.2, 'Pick up the fallen star', s);
    return best;
  }
  function interact() {
    if (state.modal || P.dead || cine.on) return; const n = state.nearest; if (!n) return;
    if (n.kind === 'shop') menus.bag(); else if (n.kind === 'ren') menus.ren('camp'); else if (n.kind === 'dojo') menus.ren('dojo'); else if (n.kind === 'dig') dig(n.d); else if (n.kind === 'table') menus.table(); else if (n.kind === 'star') take(n.d);
  }
  function dig(d) {
    if (state.digging) return; state.digging = true; say('Digging…', 900);
    fx.burst(V(you.pos.x, you.pos.y + 0.2, you.pos.z), '#a88a5a', 18, 2.2, 2);
    setTimeout(() => call('fwdig', { region: d.l.id, i: d.i }).then(r => {
      state.digging = false; chips(); fx.burst(V(you.pos.x, you.pos.y + 0.5, you.pos.z), '#fff6c0', 24, 3, 3.5);
      openModal('<div class="sec-head"><h2>Treasure!</h2></div><div class="fw-lootrow">' + lootHtml(r.loot) + '</div><button type="button" class="buy" data-x>Nice</button>');
    }, er => { state.digging = false; say(er.message); }), 900);
  }
  function take(s) {
    if (state.digging) return; state.digging = true; const n = sky.night;
    call('fwstar', { n, i: s.i }).then(r => {
      state.digging = false; sky.taken(s.i); chips(); sfx('frenzy');
      const got = Object.keys(r.loot.cr || {}).length;
      openModal('<div class="sec-head"><h2>Fallen star</h2></div><div class="fw-lootrow">' + lootHtml(r.loot) + '</div><p class="info">' + (got ? 'A sky crystal! That was a 12.5% drop.' : 'No crystal in this one (12.5% chance).') + '</p><button type="button" class="buy" data-x>Nice</button>');
    }, er => { state.digging = false; say(er.message); });
  }
  function shake(n) { state.shake = Math.max(state.shake, n); }
  function jump() { if (state.modal || P.dead || (cine && cine.on) || state.sea || you.fly || you.jumps >= 2) return; you.vy = you.jumps ? 10 : 11; you.jumps++; you.air = true; fx.ringFx(you.pos, '#ffffff', 1.8, 0.35); sfx('step'); }

  /* ---------- input: keys, mouse, touch and game pads ---------- */
  const open = { q: () => menus.scroll(), g: () => menus.gear(), m: () => menus.map() };
  const doAct = { atk: attack, skill, gem: () => crystal(1), gem2: () => crystal(2), gem3: () => crystal(3), fin: finisher, dodge };
  const down = e => {
    if (!W || !state.ready) return; const k = e.key.toLowerCase();
    const tag = document.activeElement && document.activeElement.tagName; if (tag === 'INPUT') { if (k === 'escape') document.activeElement.blur(); return; }
    if (k === 'escape') { if (state.modal) closeModal(); else if (bosses.lock) giveUpModal(); else exit(); e.preventDefault(); return; }
    if (k === ' ') { e.preventDefault(); if (!e.repeat && !state.modal) jump(); return; }
    if (state.modal) { if (k === 'm' || k === 'g' || k === 'q') closeModal(); return; }
    if (cine.on) return;
    if (k === 'e') { interact(); return; }
    if (open[k]) { open[k](); return; }
    const map = { j: 'atk', k: 'skill', l: 'gem', 1: 'gem', 2: 'gem2', 3: 'gem3', r: 'fin', f: 'dodge' }; if (map[k]) { doAct[map[k]](); return; }
    if (k.length === 1 && 'wasd'.includes(k)) { state.keys.add(k); e.preventDefault(); }
    if (k === 'shift') state.keys.add('shift');
  };
  const up = e => { state.keys.delete(e.key.toLowerCase()); };
  const blur = () => state.keys.clear();
  window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur); window.addEventListener('pr-fw', chips);
  let joy = null, useB = null, pinch = 0, drag = null;
  if (touch) {
    joy = PRTouch.stick(root, 'fw-stick');
    const box = document.createElement('div'); box.className = 'fw-tc'; root.appendChild(box);
    PRTouch.button(box, 'Jump', () => jump());
    useB = PRTouch.button(box, 'Use', () => { if (!state.modal) interact(); });
    PRTouch.button(box, 'Run', b => { state.run = !state.run; b.classList.toggle('lit', state.run); });
    useB.hidden = true; hint.addEventListener('click', () => { if (!state.modal) interact(); });
  }
  abilEl.addEventListener('pointerdown', e => { const b = e.target.closest('[data-k]'); if (b && state.ready) { e.preventDefault(); doAct[b.dataset.k](); } });
  const tp = new Map();
  cv.addEventListener('pointerdown', e => { tp.set(e.pointerId, e); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if (!tp.has(e.pointerId)) return; tp.set(e.pointerId, e);
    if (tp.size === 2) { const [a, b] = [...tp.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) state.dist = clamp(state.dist - (d - pinch) * 0.03, 4, 26); pinch = d; return; }
    if (!drag || drag.id !== e.pointerId) return;
    const s = (window.PRSettings ? PRSettings.get('sens') : 1) * 0.005, dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.moved += Math.abs(dx) + Math.abs(dy); state.yaw -= dx * s; state.pitch = clamp(state.pitch + dy * s, 0.02, 1.25); drag.x = e.clientX; drag.y = e.clientY;
  });
  ['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, e => { if (t === 'pointerup' && e.pointerType === 'mouse' && e.button === 0 && drag && drag.moved < 6 && state.ready) attack(); tp.delete(e.pointerId); pinch = 0; if (drag && drag.id === e.pointerId) drag = null; }));
  cv.addEventListener('wheel', e => { e.preventDefault(); state.dist = clamp(state.dist + e.deltaY * 0.01 * (window.PRSettings ? PRSettings.get('sens') : 1), 4, 26); }, { passive: false });
  $('fwScrollB').addEventListener('click', () => state.ready && menus.scroll()); $('fwGearB').addEventListener('click', () => state.ready && menus.gear()); $('fwMapB').addEventListener('click', () => state.ready && menus.map());
  $('fwExit').addEventListener('click', () => { if (bosses && bosses.lock) giveUpModal(); else exit(); });
  /* console controller: left stick moves, right stick looks, A jump, B dodge, X hit, Y skill, RB crystal, d-pad left and right for its second and third moves, RT finisher, LB use, Start map */
  const padHeld = {}; const pad = { x: 0, y: 0 };
  function padTick(dt) {
    pad.x = pad.y = 0; const g = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null; if (!g) return;
    const dz = v => Math.abs(v) > 0.18 ? v : 0; pad.x = dz(g.axes[0] || 0); pad.y = dz(g.axes[1] || 0);
    state.yaw -= dz(g.axes[2] || 0) * dt * 2.6; state.pitch = clamp(state.pitch + dz(g.axes[3] || 0) * dt * 1.8, 0.02, 1.25);
    const acts = { 0: jump, 1: () => (state.modal ? closeModal() : dodge()), 2: attack, 3: skill, 4: interact, 5: () => crystal(1), 14: () => crystal(2), 15: () => crystal(3), 7: finisher, 8: () => menus.gear(), 9: () => (state.modal ? closeModal() : menus.map()), 12: () => menus.scroll() };
    for (const i in acts) { const on = !!(g.buttons[i] && g.buttons[i].pressed); if (on && !padHeld[i]) acts[i](); padHeld[i] = on; }
    state.padRun = !!(g.buttons[10] && g.buttons[10].pressed) || !!(g.buttons[6] && g.buttons[6].pressed);
  }

  /* ---------- moving ---------- */
  function movePlayer(dt) {
    if (you.fly) {
      const f = you.fly; f.t += dt; const u = Math.min(1, f.t / f.dur);
      you.pos.lerpVectors(f.from, f.to, u); you.pos.y += Math.sin(u * Math.PI) * f.arc;
      if (Math.random() < 0.8) fx.mote(you.pos, '#bff4ff', 0.35, V(rnd(-1, 1), rnd(-3, -1), rnd(-1, 1)), 0.6, 0.7);
      if (u >= 1) { you.fly = null; you.air = false; you.vy = 0; you.jumps = 0; fx.ringFx(you.pos, '#bff4ff', 3, 0.4); }
      return 0;
    }
    let mx = 0, mz = 0; const K = state.keys;
    if (!state.modal && !P.dead) { if (K.has('w')) mz += 1; if (K.has('s')) mz -= 1; if (K.has('d')) mx += 1; if (K.has('a')) mx -= 1; if (joy && joy.v.mag > 0.18) { mx += joy.v.x; mz -= joy.v.y; } mx += pad.x; mz -= pad.y; }
    const fwd = V(-Math.sin(state.yaw), 0, -Math.cos(state.yaw)), rgt = V(Math.cos(state.yaw), 0, -Math.sin(state.yaw));
    const dir = V(0, 0, 0).addScaledVector(fwd, mz).addScaledVector(rgt, mx), moving = dir.lengthSq() > 0.01;
    const run = K.has('shift') || state.run || state.padRun ? 1 : 0, boost = armed() ? 1.2 : 1;
    let sp = moving ? (state.sea ? (run ? 34 : 22) : (run ? 12.5 : 6.6)) * boost : 0;
    if (P.move || P.cast) sp *= 0.25;
    if (moving) { dir.normalize(); if (!P.move && !P.cast) you.face = Math.atan2(dir.x, dir.z); }
    you.vel.lerp(dir.multiplyScalar(sp), 1 - Math.exp(-dt * (state.sea ? 3 : 12)));
    const px = you.pos.x, pz = you.pos.z;
    you.pos.x = clamp(px + you.vel.x * dt, -EDGE, EDGE); you.pos.z = clamp(pz + you.vel.z * dt, -EDGE, EDGE);
    if (P.dodge) { const k = Math.sin(Math.min(1, P.dodge / 0.42) * Math.PI) * 26 * dt; you.pos.x += P.dodgeDir.x * k; you.pos.z += P.dodgeDir.z * k; }
    const lock = bosses.lock;
    if (lock) { const dx = you.pos.x - lock.home.x, dz = you.pos.z - lock.home.z, dl = Math.hypot(dx, dz), lim = lock.arena - 1.5; if (dl > lim) { you.pos.x = lock.home.x + dx * lim / dl; you.pos.z = lock.home.z + dz * lim / dl; } }
    const high = onFloat();
    if (!high && you.pos.y < M.heightAt(you.pos.x, you.pos.z) + 4) M.collide(you.pos, state.sea ? 1.8 : 0.55);
    /* solid monsters: you slide around them instead of walking through */
    for (const b of bosses.list) if (b.obj && b.obj.visible && b.st !== 'dead' && Math.abs(you.pos.y - b.pos.y) < 6) { const dx = you.pos.x - b.pos.x, dz = you.pos.z - b.pos.z, d = Math.hypot(dx, dz), m = b.rad * 0.8; if (d < m && d > 0.01) { you.pos.x = b.pos.x + dx / d * m; you.pos.z = b.pos.z + dz / d * m; } }
    /* updrafts */
    for (const v of M.head.vents) { if (Math.hypot(you.pos.x - v[0], you.pos.z + v[1]) < 3 && Math.abs(you.pos.y - v[2]) < 3.5 && !bosses.lock) { you.fly = { t: 0, dur: 1.9, from: you.pos.clone(), to: V(v[3], v[5] + 0.1, -v[4]), arc: 16 }; you.face = Math.atan2(v[3] - v[0], -v[4] + v[1]); fx.pillarFx(you.pos, '#bff4ff', 14, 2.4, 0.8); fx.ringFx(you.pos, '#bff4ff', 6); sfx('charge'); return 0; } }
    const floor = floorAt(you.pos.x, you.pos.z, you.pos.y);
    /* mountains are too steep to stroll up */
    if (!you.air && floor > 16 && floor - you.pos.y > Math.hypot(you.pos.x - px, you.pos.z - pz) * 1.7 + 0.3) { you.pos.x = px; you.pos.z = pz; }
    const f2 = floorAt(you.pos.x, you.pos.z, you.pos.y);
    if (!you.air && you.pos.y - f2 > 1.8) { you.air = true; you.vy = 0; you.jumps = 1; }
    if (you.air) { you.vy -= 27 * dt; you.pos.y += you.vy * dt; if (you.pos.y <= f2 && you.vy <= 0) { you.pos.y = f2; you.air = false; you.vy = 0; you.jumps = 0; fx.ringFx(you.pos, '#d8cbb0', 1.6, 0.3); } }
    else you.pos.y += (f2 - you.pos.y) * Math.min(1, dt * 16);
    const wasSea = state.sea; state.sea = !you.air && !M.walkable(you.pos.x, you.pos.z) && !onFloat();
    if (state.sea !== wasSea) { fx.ringFx(you.pos, '#cfefff', 5, 0.6); if (state.sea) say('You set sail.', 1500); }
    return you.vel.length();
  }

  /* ---------- main loop ---------- */
  const mapCv = $('fwMap'), mctx = mapCv.getContext('2d');
  function drawMap() {
    const c = mctx, s = 150, R = 190, K = picture.width / (SPAN * 2); c.clearRect(0, 0, s, s);
    c.save(); c.beginPath(); c.arc(s / 2, s / 2, s / 2 - 2, 0, TAU); c.clip(); c.fillStyle = '#1d5a80'; c.fillRect(0, 0, s, s);
    c.drawImage(picture, (you.pos.x - R + SPAN) * K, (you.pos.z - R + SPAN) * K, R * 2 * K, R * 2 * K, 0, 0, s, s);
    const dot = (x, z, col, r) => { let dx = (x - you.pos.x) / R * s / 2, dz = (z - you.pos.z) / R * s / 2; const d = Math.hypot(dx, dz), lim = s / 2 - 7; if (d > lim) { dx *= lim / d; dz *= lim / d; } c.fillStyle = col; c.strokeStyle = '#000'; c.lineWidth = 1.5; c.beginPath(); c.arc(s / 2 + dx, s / 2 + dz, d > lim ? r * 0.7 : r, 0, TAU); c.fill(); c.stroke(); };
    dot(0, 0, '#ffffff', 3); for (const b of bosses.list) if (b.kind === 'dragon' || Math.hypot(b.home.x - you.pos.x, b.home.z - you.pos.z) < R) dot(b.home.x, b.home.z, bosses.left(b) > 0 ? '#777' : b.col, b.kind === 'dragon' ? 4 : 3);
    if (sky) for (const q of sky.list()) dot(q.x, q.z, CR[q.k].c, 3);
    c.translate(s / 2, s / 2); c.rotate(-state.yaw); c.fillStyle = '#ffd24a'; c.beginPath(); c.moveTo(0, -7); c.lineTo(5, 6); c.lineTo(-5, 6); c.closePath(); c.fill(); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2; c.beginPath(); c.arc(s / 2, s / 2, s / 2 - 2, 0, TAU); c.stroke();
  }
  let hudN = 0, regName = '';
  function hud(dt) {
    $('fwHpI').style.width = (P.hp / P.max * 100) + '%'; $('fwHpT').textContent = Math.ceil(P.hp) + ' / ' + P.max; $('fwFuryI').style.width = P.fury + '%';
    $('fwVig').style.opacity = P.hurt > 0 ? 0.65 * P.hurt / 0.35 : (P.hp / P.max < 0.25 && !P.dead ? 0.25 : 0);
    const b = bosses.lock, box = $('fwBoss'); box.hidden = !b; if (b) { $('fwBossN').textContent = b.name; $('fwBossI').style.width = (b.hp / b.max * 100) + '%'; $('fwBossS').textContent = Math.ceil(b.hp) + ' / ' + b.max + (b.hp / b.max < 0.4 ? ' · Enraged' : ''); box.classList.toggle('rage', b.hp / b.max < 0.4); }
    const cds = { atk: [P.cd.atk, 0.55], skill: [P.cd.skill, 10], gem: [P.cd.gem, 15], gem2: [P.cd.gem2, 22], gem3: [P.cd.gem3, 35], dodge: [P.cd.dodge, 0.9], fin: [100 - P.fury, 100] };
    abilEl.querySelectorAll('button').forEach(el => { const [left, all] = cds[el.dataset.k]; el.style.setProperty('--cd', Math.min(1, left / all)); el.classList.toggle('rdy', left <= 0); });
    const c = state.comp, pe = $('fwPet'); pe.hidden = !c; if (c) { $('fwPetN').textContent = window.PRAtomix.SIG[c.z - 1][0]; $('fwPetI').style.width = (c.dead ? 0 : c.hp / c.max * 100) + '%'; $('fwPetT').textContent = c.dead ? 'Knocked out · back in ' + Math.ceil(c.rt) + 's' : Math.ceil(c.hp) + ' / ' + c.max + (c.rage ? ' · AWAKENED' : ''); pe.classList.toggle('down', !!c.dead); pe.classList.toggle('rage', c.rage); }
    if (++hudN % 6) return;
    let near2 = null, nd = 1e9; for (const q of bosses.list) { const d = Math.hypot(you.pos.x - q.home.x, you.pos.z - q.home.z); if (d < nd) { nd = d; near2 = q; } }
    const lair = near2 && near2.kind === 'dragon' && nd < 130, place = near2 && nd < (near2.gear ? 190 : 100) ? [...LAIRS, ...ISLES].find(d => d.id === near2.id) : null;
    const name = Math.hypot(you.pos.x, you.pos.z) < 48 ? 'Camp' : onFloat() ? 'Sky Isles' : place ? place.place : state.sea ? 'Open sea' : 'The Wilds';
    if (name !== regName) { regName = name; $('fwRegN').textContent = name; }
    $('fwRegS').textContent = name === 'Camp' ? 'Master Ren, the shop and safe ground' : place && near2 ? near2.name + (bosses.left(near2) > 0 ? ' · returns in ' + Math.ceil(bosses.left(near2) / 1000) + 's' : near2.gear ? ' · drops gears' : near2.kind === 'dragon' ? ' · drops a crystal 12.5% of the time' : ' · pays in shards') : '';
    if (sky && sky.night !== null) $('fwRegS').textContent = (sky.night === 'preview' ? 'Starfall preview' : 'Starfall! ' + sky.list().length + ' stars still lying') + ($('fwRegS').textContent ? ' · ' + $('fwRegS').textContent : '');
    state.sky = lair ? SKY[near2.el] : SKY.none;
    drawMap();
  }
  function sense() {
    const f = window.PRFW, el = $('fwSense'); let l = null; for (const q of LAIRS) { const c = M.lairs[q.id]; if (c && Math.hypot(you.pos.x - c.x, you.pos.z - c.z) < 55) l = q; }
    if (!f || !l || bosses.lock) { el.hidden = true; return; }
    let best = 1e9; for (let i = 0; i < 2; i++) { if (f.dug.indexOf(f.day + ':' + l.id + ':' + i) >= 0) continue; const [x, z] = spotPos(f.day, l, i), d = Math.hypot(you.pos.x - x, you.pos.z - z); if (d < best) best = d; if (d < 14 && Math.random() < 0.05) fx.mote(V(x + rnd(-0.6, 0.6), floorAt(x, z) + 0.2, z + rnd(-0.6, 0.6)), '#fff0a0', 0.14, V(0, 1.6, 0), 1, 1); }
    el.hidden = false; const lv = best < 5 ? 'hot' : best < 14 ? 'warm' : best < 26 ? 'cool' : best < 1e8 ? 'cold' : 'all found'; el.className = 'fw-sense ' + lv; el.querySelector('span').textContent = best > 1e8 ? 'Every spot here is dug today' : 'Treasure sense: ' + lv;
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now; state.T += dt; const T = state.T;
    const w = innerWidth, h = innerHeight, pr = renderer.getPixelRatio(); if (cv.width !== Math.floor(w * pr) || cv.height !== Math.floor(h * pr)) { renderer.setSize(w, h, false); cam.aspect = w / h; }
    cam.fov = window.PRSettings ? PRSettings.get('wfov') : 65; cam.updateProjectionMatrix();
    state.shake = Math.max(0, state.shake - dt * 1.6);
    for (const g of tables) { g.rotation.y = T * 1.5; g.position.y = 2.3 + Math.sin(T * 2) * 0.15; }
    for (const n of npcs) { if (!n.f) continue; const d = Math.hypot(you.pos.x - n.x, you.pos.z - n.z); n.f.root.visible = d < 140; n.tag.visible = d < 140; n.tag.rotation.y = T * 2; if (d < 60) { if (d < 14) n.f.root.rotation.y = Math.atan2(you.pos.x - n.x, you.pos.z - n.z); n.f.animate(T + n.x, dt, { noFx: true }); } }
    if (cine.on) { cine.update(dt, T); fx.tick(dt); hud(dt); renderer.render(scene, cam); return; }
    padTick(dt);
    for (const k in P.cd) P.cd[k] = Math.max(0, P.cd[k] - dt); P.inv = Math.max(0, P.inv - dt); P.hurt = Math.max(0, P.hurt - dt); P.comboT = Math.max(0, P.comboT - dt);
    for (let i = later.length - 1; i >= 0; i--) { const a = later[i]; if (!a) continue; a.t -= dt; if (a.t <= 0) { later.splice(i, 1); a.fn(); } }
    const spd = movePlayer(dt);
    if (P.move) { P.move += dt / P.moveDur; if (P.move >= 1) P.move = 0; }
    if (P.cast) { P.cast += dt / P.castDur; if (P.cast >= 1) P.cast = 0; }
    if (P.dodge) { P.dodge += dt; if (P.dodge >= 0.42) P.dodge = 0; }
    you.walk += ((you.air || state.sea ? 0 : Math.min(1, spd / 5)) - you.walk) * Math.min(1, dt * 10); you.wt += dt * (3.6 + spd * 0.85);
    let dy = you.face - pl.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); pl.root.rotation.y += dy * Math.min(1, dt * 14);
    pl.root.position.copy(you.pos); if (state.sea) pl.root.position.y += 0.4 + Math.sin(T * 2) * 0.1;
    pl.animate(T, dt, { walk: you.walk, run: clamp((spd - 7) / 5, 0, 1), wt: you.wt, air: you.air || you.fly ? 1 : 0, move: P.move ? P.combo : 0, phase: P.move, cast: P.cast ? P.cast : null, dodge: P.dodge ? P.dodge / 0.42 : 0, hit: P.hurt > 0 ? P.hurt / 0.35 * 0.7 : 0, noFx: !styleNow() });
    pl.root.rotation.x += ((P.dead ? -1.4 : 0) - pl.root.rotation.x) * Math.min(1, dt * 8);
    boat.visible = state.sea; if (state.sea) { boat.position.set(you.pos.x, M.sea + 0.25 + Math.sin(T * 2) * 0.1, you.pos.z); boat.rotation.set(Math.sin(T * 1.7) * 0.03, pl.root.rotation.y, Math.sin(T * 1.3) * 0.04); if (spd > 6 && Math.random() < dt * 14) fx.ringFx(V(you.pos.x - Math.sin(you.face) * 3, M.sea, you.pos.z - Math.cos(you.face) * 3), '#d8f4ff', 3, 0.9); }
    petTick(dt, T);
    bosses.tick(dt, T);
    /* sky, the turning cogs of Gearhaven and its chimneys */
    M.tick(dt); sky.tick(dt, T, state.sky || SKY.none, lights, you);
    for (const s of M.head.smoke || []) if (Math.random() < dt * 1.6 && Math.hypot(you.pos.x - s[0], you.pos.z + s[1]) < 230) fx.mote(V(s[0] + rnd(-0.5, 0.5), s[2], -s[1] + rnd(-0.5, 0.5)), '#8d857c', rnd(0.9, 1.8), V(rnd(0.4, 1.6), rnd(2.5, 4.5), rnd(-0.4, 0.4)), rnd(2, 3.2), 0.4);
    /* camera */
    const lock = bosses.lock, far = state.dist + (lock ? 6 : 0) + (state.sea ? 5 : 0);
    const cp = V(Math.sin(state.yaw) * Math.cos(state.pitch), Math.sin(state.pitch), Math.cos(state.yaw) * Math.cos(state.pitch)).multiplyScalar(far);
    const shk = window.PRSettings && !PRSettings.get('shake') ? 0 : state.shake * 0.35;
    const cx = you.pos.x + cp.x + rnd(-1, 1) * shk, cz = you.pos.z + cp.z + rnd(-1, 1) * shk, cy = Math.max(floorAt(cx, cz, you.pos.y) + 0.9, you.pos.y + 1.5 + cp.y + rnd(-1, 1) * shk);
    cam.position.set(cx, cy, cz); cam.lookAt(you.pos.x, you.pos.y + (lock ? 2.6 : 1.6), you.pos.z);
    fx.tick(dt);
    /* the updraft pads breathe */
    for (const v of M.head.vents) if (Math.random() < dt * 4 && Math.hypot(you.pos.x - v[0], you.pos.z + v[1]) < 120) fx.mote(V(v[0] + rnd(-2, 2), v[2], -v[1] + rnd(-2, 2)), '#bff4ff', 0.25, V(0, rnd(5, 9), 0), 1.2, 0.8);
    state.nearest = state.modal ? null : nearest();
    if (useB) useB.hidden = !state.nearest;
    if (state.nearest) { hint.hidden = false; hint.innerHTML = '<kbd>E</kbd> ' + esc(state.nearest.label); } else hint.hidden = true;
    sense(); hud(dt); renderer.render(scene, cam);
  }

  function exit() {
    cancelAnimationFrame(raf); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); window.removeEventListener('pr-fw', chips);
    if (joy) joy.destroy && joy.destroy();
    renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss(); root.remove(); document.body.classList.remove('fw-open'); W = null;
  }

  /* start: the account's world state, the map and the fighter; dragons arrive as you get close */
  Promise.all([call('state'), loadMapData(), loadFighter()]).then(([, md, fd]) => {
    if (!W) return;
    M = buildMap(md); scene.add(M.group); data = fd;
    picture = M.picture(1024, SPAN);
    pl = makeFighter(data, { world: true, lightK: 0.3 }); pl.root.scale.setScalar(FSC); scene.add(pl.root);
    boat = makeBoat();
    you.pos.set(0, floorAt(0, 14), 14);
    bosses = makeBosses({ fx, map: M, you, scene, call, say, sfx, shake, won, victims, bossTarget, youDead: () => !!P.dead, dead: () => !W });
    sky = makeSky({ scene, map: M, fx, CR, F, say, sfx, floor: (x, z) => floorAt(x, z), get day() { return SKY.none; } }); sky.sync(F());
    runeTable(-12, 0);
    cine = makeCine({ root, fx, cam, you, floor: (x, z) => floorAt(x, z, you.pos.y + 2), player: () => pl, sfx, shake, shaking: () => { state.shake = Math.max(0, state.shake - 0.02); return state.shake; } });
    npc(9, -9, { hair: '#e8e8f0', gi: '#f1ede2', gi2: '#d9d2c2', belt: '#111114', skin: '#d79a6c', h: 0.95 }, 'Talk to Master Ren', 'ren');
    npc(-10, 9, { gi: '#c47a18', gi2: '#e8a32a', hair: '#4a2a18', belt: '#2450b0', w: 1.12 }, 'Open the crystal shop', 'shop');
    const dj = M.head.named.dojo; if (dj) npc(dj[0] + 10, -dj[1] + 22, { hair: '#e8e8f0', gi: '#f1ede2', gi2: '#d9d2c2', belt: '#111114', h: 0.95 }, 'Talk to Master Ren', 'dojo');
    changed(); state.ready = true; $('fwLoad').remove(); last = performance.now(); raf = requestAnimationFrame(loop);
    const f = F(); say(f.story && f.story.step === 0 ? 'Welcome. Master Ren is waiting by the plaza: walk up and press E.' : 'Welcome back to the Free World.', 5500);
    if (f.pet && window.PRAtomix && PRAtomix.unlocked(f.pet.z)) summon(f.pet.z, PRAtomix.formsOf(f.pet.z).indexOf(f.pet.form) < 0 ? 0 : f.pet.form);
  }).catch(er => { console.error(er); $('fwLoad').textContent = (er && er.message) || 'Could not load.'; setTimeout(exit, 2400); });

  const api = { exit, you, state, P, attack, skill, crystal, finisher, dodge, jump, summon, menus: () => menus, bosses: () => bosses, cine: () => cine, sky: () => sky, map: () => M,
    tp: (x, z) => { you.pos.set(x, floorAt(x, z), z); you.vel.set(0, 0, 0); you.air = false; },
    boss: id => bosses.list.find(b => b.id === id), pl: () => pl };
  if (location.hash === '#fwdebug') window.PRFWDebug = api;
  return api;
}
