/* Free World windows: Master Ren (story and styles), your gear and looks, the crystal shop, the Rune Table, the scroll and the big map. */
import { STYLES } from './fighter.mjs';
import { CRYSTAL } from './atomix3d.mjs';
import { LAIRS, ISLES } from './fw-boss.mjs';

export const CR = Object.assign({}, CRYSTAL, { space: { c: '#5ad1ff', n: 'Space' }, celestial: { c: '#ffc4f0', n: 'Celestial' }, cosmic: { c: '#7dffb0', n: 'Cosmic' }, harmony: { c: '#ff7ad9', n: 'Harmony' } });
const PRICE = { earth: 40000, water: 40000, fire: 60000, ice: 60000, thunder: 80000, light: 90000, dark: 90000, void: 150000, space: 200000, celestial: 250000, cosmic: 300000, harmony: 120000 };
/* crystals that lend you moves (harmony is only left over from before and can be sold) */
export const GEMS = Object.keys(CR).filter(k => k !== 'harmony');
export const MOVE_COST = [null, null, { c: 3, g: 2 }, { c: 5, g: 5 }];
/* three moves per crystal: the first comes with the crystal, the other two are unlocked at the Rune Table */
export const CRY_MOVES = {
  earth: [['Stone Fang', 'Spikes of rock erupt under the target.'], ['Quake Ring', 'Rings of rock burst outward, one after another.'], ['Mountain Fall', 'A boulder the size of a house drops from the sky.']],
  water: [['Tidal Surge', 'A wave crashes forward and heals you.'], ['Whirlpool', 'A spinning pool drags the target and grinds it.'], ['Leviathan Wave', 'A wall of water sweeps the whole arena.']],
  fire: [['Inferno Burst', 'A fireball that keeps burning.'], ['Flame Cyclone', 'A tornado of fire circles the target.'], ['Solar Collapse', 'A small sun falls and goes off.']],
  ice: [['Frost Prison', 'Freezes the boss in place for a moment.'], ['Glacier Lances', 'Spears of ice fly in from every side.'], ['Absolute Zero', 'Everything stops. Then it shatters.']],
  thunder: [['Heaven Bolt', 'Lightning strikes again and again.'], ['Storm Ring', 'A circle of bolts closes in.'], ['Judgement Storm', 'The sky empties itself on one spot.']],
  light: [['Radiant Lance', 'A spear of light that heals you and your Atomix.'], ['Halo Burst', 'Golden hoops cut outward and mend you.'], ['Dawn of Heaven', 'A column of sunrise. Full heal.']],
  dark: [['Night Devour', 'Drains the boss into you.'], ['Shadow Claws', 'Claws rip out of the dark from all sides.'], ['Endless Night', 'A dome of night that feeds you while it tears.']],
  void: [['Singularity', 'A black hole that crushes what it holds.'], ['Rift Tear', 'Cuts in space that close on the target.'], ['Event Horizon', 'Everything nearby falls in, then it lets go.']],
  space: [['Meteor Shard', 'Shards of a meteor hammer the target.'], ['Orbit Storm', 'Moons spin in and collide.'], ['Comet Crash', 'A comet. A big one.']],
  celestial: [['Blessing Light', 'Soft light that hits and heals.'], ['Constellation', 'Lines of light join up and snap shut.'], ['Heaven\'s Choir', 'Pillars sing down around the target.']],
  cosmic: [['Nebula Bloom', 'Coloured clouds bloom and burst.'], ['Galaxy Spin', 'Spiral arms of energy shred the target.'], ['Big Bang', 'It begins again, on top of the boss.']]
};
export const STYLE_MOVES = {
  sunforge: { bare: ['Ember Fist', 'Sun Jab', 'Dawn Uppercut'], sword: ['Rising Sun Cleave', 'Corona Sweep', 'Daybreak Slash'], skill: 'Solar Flare', say: 'Dash in and burst into flame.' },
  moonveil: { bare: ['Crescent Kick', 'Half-Moon Roundhouse', 'Falling Moon Heel'], sword: ['Pale Sweep', 'Tide Lift', 'Moonfall Cut'], skill: 'Crescent Wave', say: 'Three blades of moonlight from range.' },
  starfall: { bare: ['Dragon Uppercut', 'Twin Palm', 'Sky Dive'], sword: ['Comet Thrust', 'Tail of the Dragon', 'Star Drop'], skill: 'Meteor Call', say: 'Meteors fall on the target.' },
  lodestone: { bare: ['Snap Jab', 'Cross', 'Iron Knee'], sword: ['Tonfa Jab', 'Tonfa Cross', 'Polarity Knee'], skill: 'Polarity Pull', say: 'Snap to the target and discharge.' },
  voidflare: { bare: ['Void Palm', 'Black Knee', 'Eclipse Upper'], sword: ['Eclipse Cleave', 'Blue Needle', 'Total Drop'], skill: 'Eclipse Field', say: 'A black sun that keeps burning the target.' }
};
const LOOKS = {
  skin: ['Skin', ['#f6d0ae', '#e8b98a', '#d79a6c', '#b5744a', '#8a5233', '#5a3524']],
  hair: ['Hair', ['#14121a', '#4a2a18', '#8a5a2a', '#e8c25a', '#e8e8f0', '#c02a3a', '#2a63d6', '#7c3aed']],
  eye: ['Eyes', ['#171a22', '#1d6fd6', '#1f9a58', '#b4761e', '#c0262c', '#8a3ff0']],
  gi: ['Uniform', ['#232634', '#f1ede2', '#8c1f24', '#1d3a8a', '#1f5c43', '#5b2a86', '#c47a18', '#0c0c10']],
  gi2: ['Uniform accent', ['#333849', '#d9d2c2', '#b8323a', '#2f5bc4', '#2e8a63', '#8a4ac4', '#e8a32a', '#1a1a22']],
  trim: ['Trim', ['#c9ced8', '#ffd24a', '#ff7a1f', '#4ae0ff', '#ff5aa8', '#6b7280']],
  belt: ['Belt', ['#8c1f24', '#111114', '#f4f4f4', '#e0b020', '#1f6f3f', '#2450b0', '#6a2aa0']],
  wrap: ['Hand wraps', ['#ded6c4', '#2a2a32', '#c0262c', '#2a63d6', '#e8b84a']],
  cloak: ['Cloak', ['#10162e', '#2a0c12', '#0e2a20', '#22103a', '#0b0b0e', '#e8e4d8']],
  cloak2: ['Cloak inner', ['#1d2850', '#6a1a22', '#1f5c43', '#4a2080', '#2a2a32', '#b8aa88']]
};

export function makeMenus(C) {
  const { openModal, closeModal, esc, fmt } = C;
  const fw = () => window.PRFW || { cr: {}, mv: {}, styles: {}, look: {}, story: {} };
  const gem = k => '<span class="fw-gem" style="--cc:' + CR[k].c + '"></span>';
  const head = t => '<div class="sec-head"><h2>' + t + '</h2><button type="button" class="gbtn" data-x>Close</button></div>';
  const msg = t => { const m = document.querySelector('#fwMsg'); if (m) m.textContent = t; };
  const act = (btn, name, body, then) => { if (btn) btn.disabled = true; C.call(name, body).then(r => { C.changed(); then(r); }, er => { if (btn) btn.disabled = false; msg(er.message); }); };
  const reqs = l => (l || []).map(r => '<span class="fw-req' + (r.done ? ' ok' : '') + '">' + (r.done ? '✓ ' : '○ ') + esc(r.t) + '</span>').join('');

  function ren(where) {
    const F = fw(), st = F.story || {};
    let h = head('Master Ren');
    if (st.done) h += '<div class="fw-story done"><b>The Sword Cloak is yours</b><p>"Wear it and your art becomes a blade. Take it off and your art is your hands."</p></div>';
    else {
      const ready = (st.reqs || []).every(r => r.done), here = st.where === 'dojo' ? where === 'dojo' : true;
      h += '<div class="fw-story"><small>Chapter ' + (st.step + 1) + ' of ' + st.total + '</small><b>' + esc(st.t || '') + '</b><p>' + esc(st.d || '') + '</p>' + reqs(st.reqs)
        + (ready && here ? '<button type="button" class="buy" data-story>' + (st.step === 0 ? 'Teach me' : st.step === st.total - 1 ? 'Receive the Sword Cloak' : 'Continue') + '</button>' : !here ? '<p class="info">The dojo is on the island north of camp. Sail there (M shows the map).</p>' : '') + '</div>';
    }
    h += '<h3 class="set-h">Fighting styles</h3>';
    for (const s of STYLES) {
      const d = (F.styles || {})[s.id] || { reqs: [], cost: 0 }, mv = STYLE_MOVES[s.id], on = F.style === s.id;
      h += '<div class="fw-style' + (on ? ' on' : '') + '" style="--cc:' + s.color + '"><div><b>' + esc(s.name) + '</b><small>' + mv.bare.join(' · ') + '<br>Skill: ' + mv.skill + '. ' + mv.say + '<br>With the cloak: ' + esc(s.weapon) + '</small>' + (d.learned ? '' : reqs(d.reqs)) + '</div>'
        + (d.learned ? '<button type="button" class="gbtn" data-use="' + s.id + '"' + (on ? ' disabled' : '') + '>' + (on ? 'Using' : 'Use') + '</button>'
          : '<button type="button" class="gbtn" data-learn="' + s.id + '"' + ((d.reqs || []).every(r => r.done) && (st.step > 0 || st.done) ? '' : ' disabled') + '>' + (d.cost ? fmt(d.cost) + ' shards' : 'Story') + '</button>') + '</div>';
    }
    openModal(h + '<p class="info">Shards: <b>' + fmt(C.shards()) + '</b></p><p class="info" id="fwMsg" role="status"></p>', e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.story !== undefined) act(t, 'fwstory', {}, r => { if (r.gotCloak) { C.say('You received the Sword Cloak! +20% health, damage and speed.', 6000); C.sfx('finisher'); } ren(where); });
      else if (t.dataset.learn) act(t, 'fwlearn', { style: t.dataset.learn }, () => { C.sfx('frenzy'); ren(where); });
      else if (t.dataset.use) act(t, 'fwequip', { style: t.dataset.use }, () => ren(where));
    });
  }

  let tab = 'look', draft = null;
  function gear() {
    const F = fw(); if (!draft) draft = Object.assign({ h: 1, w: 1 }, F.look || {});
    let h = head('Your character') + '<div class="q-tabs">' + [['look', 'Looks'], ['fight', 'Style and cloak'], ['gem', 'Crystal ability']].map(t => '<button type="button" class="gbtn' + (tab === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>';
    if (tab === 'look') {
      for (const k in LOOKS) h += '<div class="fw-look"><b>' + LOOKS[k][0] + '</b><div>' + LOOKS[k][1].map(c => '<button type="button" class="fw-sw' + (draft[k] === c ? ' on' : '') + '" data-k="' + k + '" data-c="' + c + '" style="background:' + c + '" aria-label="' + LOOKS[k][0] + ' ' + c + '"></button>').join('') + '</div></div>';
      h += '<div class="fw-look"><b>Height</b><input type="range" min="0.85" max="1.15" step="0.01" value="' + draft.h + '" data-r="h"></div><div class="fw-look"><b>Build</b><input type="range" min="0.85" max="1.15" step="0.01" value="' + draft.w + '" data-r="w"></div>';
      h += '<button type="button" class="buy" data-save>Save look</button> <button type="button" class="gbtn" data-stock>Default</button>';
    } else if (tab === 'fight') {
      h += F.cloak ? '<p class="info">The Sword Cloak gives +20% health, damage and speed, and turns your style into its weapon.</p><button type="button" class="buy" data-wear="' + (F.wear ? 0 : 1) + '">' + (F.wear ? 'Take off the cloak (fight bare handed)' : 'Put on the Sword Cloak') + '</button>'
        : '<p class="info">You don\'t have the Sword Cloak yet. Master Ren in camp knows how to get it.</p>';
      h += '<h3 class="set-h">Style</h3><div class="fw-forms">' + STYLES.filter(s => ((F.styles || {})[s.id] || {}).learned).map(s => '<button type="button" class="af' + (F.style === s.id ? ' on' : '') + '" data-use="' + s.id + '" style="--mc:' + s.color + '">' + s.name + '</button>').join('') + '</div>';
      if (!STYLES.some(s => ((F.styles || {})[s.id] || {}).learned)) h += '<p class="info">You haven\'t learned a style. Talk to Master Ren.</p>';
    } else {
      h += '<p class="info">A crystal lends its moves to you, never to your Atomix. Keys 1, 2 and 3. Unlock more moves at the Rune Table in camp.</p>';
      const mv = F.mv || {}, own = GEMS.filter(k => mv[k] > 0);
      h += own.length ? own.map(k => '<div class="fw-row">' + gem(k) + '<div><b>' + CR[k].n + ' · ' + mv[k] + ' of 3 moves</b><small>' + CRY_MOVES[k].slice(0, mv[k]).map(m => m[0]).join(' · ') + '</small></div><button type="button" class="gbtn" data-gem="' + (F.gem === k ? '' : k) + '">' + (F.gem === k ? 'Remove' : 'Use') + '</button></div>').join('')
        : '<p class="info">No crystals yet. Dragons drop theirs 12.5% of the time.</p>';
    }
    openModal(h + '<p class="info" id="fwMsg" role="status"></p>', e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.tab) { tab = t.dataset.tab; gear(); }
      else if (t.dataset.c) { draft[t.dataset.k] = t.dataset.c; C.preview(draft); gear(); }
      else if (t.dataset.save !== undefined) act(t, 'fwlook', { look: draft }, () => { gear(); msg('Saved.'); });
      else if (t.dataset.stock !== undefined) { draft = { h: 1, w: 1 }; C.preview(draft); gear(); }
      else if (t.dataset.wear !== undefined) act(t, 'fwequip', { wear: +t.dataset.wear }, () => gear());
      else if (t.dataset.use) act(t, 'fwequip', { style: t.dataset.use }, () => gear());
      else if (t.dataset.gem !== undefined) act(t, 'fwequip', { gem: t.dataset.gem }, () => gear());
    });
    document.querySelector('.fw-modal').classList.add('side');
    document.querySelectorAll('.fw-modal [data-r]').forEach(r => r.addEventListener('input', () => { draft[r.dataset.r] = +r.value; C.preview(draft); }));
  }
  /* closing the wardrobe without saving puts the saved look back */
  function closed() { if (draft) { draft = null; C.preview(fw().look || {}); } }

  function bag() {
    const F = fw(), own = Object.keys(CR).filter(k => (F.cr[k] || 0) > 0);
    let h = head('Crystal shop') + '<p class="info">Shards: <b>' + fmt(C.shards()) + '</b>. Crystals are rare: a 12.5% drop. Keep a few for the Rune Table.</p>';
    h += own.length ? own.map(k => '<div class="fw-row">' + gem(k) + '<div><b>' + CR[k].n + ' crystal</b><small>' + F.cr[k] + ' owned · ' + fmt(PRICE[k]) + ' shards each</small></div><button type="button" class="gbtn" data-sell="' + k + '">Sell 1</button></div>').join('') : '<p class="info">You have no crystals to sell.</p>';
    openModal(h + '<p class="info" id="fwMsg" role="status"></p>', e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.sell) act(t, 'fwsell', { type: t.dataset.sell, n: 1 }, r => { bag(); msg('Sold for ' + fmt(r.sold) + ' shards.'); });
    });
  }

  function table() {
    const F = fw(), mv = F.mv || {}, gears = F.gears || 0;
    let h = head('Rune Table') + '<p class="info">Gears: <b>' + gears + '</b>. The three machines of Gearhaven drop them. Each crystal holds three moves.</p>';
    h += GEMS.map(k => {
      const lv = mv[k] || 0, cost = MOVE_COST[lv + 1], have = F.cr[k] || 0;
      const pips = CRY_MOVES[k].map((m, i) => '<span class="fw-move' + (i < lv ? ' on' : '') + '" title="' + esc(m[1]) + '">' + (i < lv ? '✓ ' : '○ ') + esc(m[0]) + '</span>').join('');
      const btn = !lv ? '<small class="fw-need">' + (k === 'space' || k === 'celestial' || k === 'cosmic' ? 'Falls only on a starfall night' : 'Find this crystal') + '</small>'
        : cost ? '<button type="button" class="gbtn" data-un="' + k + '"' + (have >= cost.c && gears >= cost.g ? '' : ' disabled') + '>' + cost.c + ' crystals + ' + cost.g + ' gears</button>' : '<small class="fw-need">All unlocked</small>';
      return '<div class="fw-rune' + (lv ? '' : ' off') + '" style="--cc:' + CR[k].c + '">' + gem(k) + '<div><b>' + CR[k].n + (lv ? ' · ' + have + ' owned' : '') + '</b><p>' + pips + '</p></div>' + btn + '</div>';
    }).join('');
    h += '<h3 class="set-h">Starfall</h3><p class="info">Every night there is a 1% chance the stars fall. Fallen stars can hold Space, Celestial or Cosmic crystals.</p><button type="button" class="gbtn" data-show>Watch a starfall (preview, no loot)</button>';
    openModal(h + '<p class="info" id="fwMsg" role="status"></p>', e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.un) act(t, 'fwunlock', { type: t.dataset.un }, () => { C.sfx('finisher'); table(); msg('A new move is yours.'); });
      else if (t.dataset.show !== undefined) { closeModal(); C.previewStars(); }
    });
  }

  let sel = null, q = '';
  function scroll() {
    const A = window.PRAtomix, F = fw(), list = []; for (let z = 1; z <= 118; z++) if (A.unlocked(z)) list.push(z);
    let h = head('Your scroll');
    if (!list.length) { openModal(h + '<p class="info">The scroll is blank. Get a mutation on any element to unlock its Atomix, then come back.</p>'); return; }
    if (!sel) sel = F.pet ? { z: F.pet.z, form: F.pet.form } : { z: list[0], form: 0 };
    if (A.formsOf(sel.z).indexOf(sel.form) < 0) sel.form = 0;
    const f = q.toLowerCase(), shown = list.filter(z => !f || A.SIG[z - 1][0].toLowerCase().includes(f) || String(z) === f || window.PRGame.SYM[z - 1].toLowerCase() === f);
    const swap = F.pet && F.pet.z !== sel.z;
    h += '<input class="pf-search" id="fwQ" placeholder="Search your Atomix…" value="' + esc(q) + '" maxlength="16"><div class="fw-grid">' + shown.map(z => '<button type="button" class="fw-ax' + (sel.z === z ? ' on' : '') + '" data-z="' + z + '" style="--gc:' + A.FAM[A.famOf(z)].c + '"><b>' + window.PRGame.SYM[z - 1] + '</b><small>' + esc(A.SIG[z - 1][0]) + '</small></button>').join('') + '</div>';
    h += '<h3 class="set-h">' + esc(A.SIG[sel.z - 1][0]) + '</h3><div class="fw-forms">' + A.formsOf(sel.z).map(m => '<button type="button" class="af' + (m === sel.form ? ' on' : '') + '" data-f="' + m + '" style="--mc:' + (A.MUT_COL[m] || '#8b6cff') + '">' + (m ? A.mname(m) : 'Base') + '</button>').join('') + '</div>';
    h += '<p class="info">' + (swap ? 'Changing to another Atomix costs <b>1,000,000 shards</b>. You have ' + fmt(C.shards()) + '.' : F.pet ? 'This is your Atomix. Changing its form is free.' : 'Your first Atomix is free. Changing later costs 1,000,000 shards.') + '</p>';
    openModal(h + '<button type="button" class="buy" data-summon>' + (swap ? 'Pay and summon' : 'Summon') + '</button><p class="info" id="fwMsg" role="status"></p>', e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.z) { sel = { z: +t.dataset.z, form: 0 }; scroll(); }
      else if (t.dataset.f !== undefined) { sel.form = +t.dataset.f; scroll(); }
      else if (t.dataset.summon !== undefined) { const s = sel; act(t, 'fwpet', { z: s.z, form: s.form }, () => { closeModal(); C.summon(s.z, s.form); }); }
    });
    const inp = document.querySelector('#fwQ'); if (inp) inp.addEventListener('input', () => { q = inp.value; const p = inp.selectionStart; scroll(); const n = document.querySelector('#fwQ'); if (n) { n.focus(); n.setSelectionRange(p, p); } });
  }

  function map() {
    const F = fw();
    openModal(head('World map') + '<div class="fw-bigmap"><canvas width="720" height="720"></canvas></div><p class="info">● dragon ◆ island guardian or machine ★ you. Grey means recovering. A ring means you have beaten it.</p><button type="button" class="buy" data-home>Return to camp</button>', e => {
      if (e.target.closest('[data-home]')) { closeModal(); C.home(); }
    });
    const cv = document.querySelector('.fw-bigmap canvas'); if (!cv) return; const c = cv.getContext('2d'), span = C.SPAN, k = 720 / (span * 2), P = (x, z) => [(x + span) * k, (z + span) * k];
    c.drawImage(C.picture, 0, 0, 720, 720);
    c.textAlign = 'center'; c.font = '600 12px system-ui,sans-serif';
    for (const st of C.fallen()) { const [x, y] = P(st.x, st.z); c.fillStyle = CR[st.k].c; c.strokeStyle = '#000'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y - 7); c.lineTo(x + 3, y); c.lineTo(x, y + 7); c.lineTo(x - 3, y); c.closePath(); c.fill(); c.stroke(); }
    const label = (t, x, y, col) => { c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.75)'; c.strokeText(t, x, y); c.fillStyle = col || '#fff'; c.fillText(t, x, y); };
    for (const b of C.bosses()) {
      const [x, y] = P(b.home.x, b.home.z), rec = C.left(b) > 0, dragon = b.kind === 'dragon';
      c.fillStyle = rec ? '#777' : b.col; c.strokeStyle = '#000'; c.lineWidth = 2; c.beginPath();
      if (dragon) c.arc(x, y, 7, 0, 7); else { c.moveTo(x, y - 8); c.lineTo(x + 7, y); c.lineTo(x, y + 8); c.lineTo(x - 7, y); c.closePath(); }
      c.fill(); c.stroke();
      if (F.won && F.won[b.id]) { c.strokeStyle = '#ffd24a'; c.beginPath(); c.arc(x, y, 11, 0, 7); c.stroke(); }
      const info = (dragon ? LAIRS : ISLES).find(d => d.id === b.id); if (!info || !info.gear || b.id === 'gear1') label(info ? info.place : b.id, x, y + 22);
    }
    label('Camp', ...P(0, 24), '#ffd24a');
    const [ux, uy] = P(C.you.pos.x, C.you.pos.z); c.font = '20px system-ui'; label('★', ux, uy + 7, '#ffd24a');
  }
  return { ren, gear, bag, table, scroll, map, closed };
}
