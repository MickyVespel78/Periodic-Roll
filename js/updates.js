/* Update log: every release, newest first. The newest one opens once for each player; the Updates button in the menu bar opens it any time. */
(function(){
'use strict';
var UPDATES=[
 {id:'2.7',date:'2026-12-16',title:'Frenzy and Finishers',tag:'Atomix update',
  sum:'Ultimate is now a timed Frenzy you cannot cancel, every creature has its own Finisher cutscene, and Chess gets a Brilliant Sacrifice that spends every piece on the board.',
  sec:[
   {h:'Frenzy',li:['Ultimate is now a timed Frenzy. Once it starts it runs until it ends, and the button becomes a countdown. A new battle round also ends it.','While Frenzy lasts, your moves recharge much faster.']},
   {h:'Finisher cutscenes',li:['All 15 creatures have their own Finisher with their own camera work and signature attack: a silk web, a rockfall, a stampede, a prism of tongues, a roar, a triple venom sting, a gold inferno, a baguette barrage and more.','The title card is crisp and sits in a lower third.']},
   {h:'Chess',li:['The Chess special is now Brilliant Sacrifice: pawns, knights, bishops, rooks, the queen and finally the king are all spent to deliver the !!.']},
   {h:'Attacks',li:['Basic attacks now throw golden stars as they land.']}
  ]},
 {id:'2.5',date:'2026-12-15',title:'Awakening, for real',tag:'Atomix update',
  sum:'Every mutation now changes the world around your Atomix, the Awakening is a true evolution with its own cutscene, Chess looks the part, and the Finisher cutscene is bigger.',
  sec:[
   {h:'Finisher',li:['The Finisher cutscene now plays whenever it lands. You no longer need to avoid damage.','A longer, more cinematic cutscene: a low hero shot, an orbit, the strike, a slow-motion impact with a camera punch-in, and a crane shot away.']},
   {h:'Mutation worlds',li:['Every mutation changes the whole arena: planets, suns, meteors, a black hole with a glowing disc, a rift, a galaxy, portals, crystals, light beams, a giant heart, an eclipse, glitch panels and a chessboard.','Awakened Atomix stand in a golden sanctum.']},
   {h:'Awakening',li:['The evolved body now has real new parts: gold armour, a double crown, spiked pauldrons, solid wings of gold feathers, a wheel of blades, a halo, a rune circle and glowing gold veins.','When you buy Awakening, a full evolution cutscene plays: the Atomix gathers light, turns white and bursts into its new form.','Watch the evolution again, or switch between the base and awakened forms, from the Forge panel under the viewer.']},
   {h:'Chess',li:['The Chess form is redesigned with real chess pieces circling it, rook turrets on its back, a golden queen above its head, a board under its feet and a beam of brilliance.']}
  ]},
 {id:'2.4',date:'2026-12-15',title:'The Deep Lab',tag:'Biggest update yet',
  sum:'A full redesign of the whole game, Chess becomes a 1% perfect roll on every roll, a new Atomix Forge with cheaper upgrades, and a true Awakening evolution.',
  sec:[
   {h:'Redesign',li:['The whole game was redesigned: a floating glass header, glowing element tiles, a new roll readout, HUD-style stats, new cards, tabs, buttons, leaderboards and windows in light and dark.','Atomix animations and the roll cutscenes are unchanged.']},
   {h:'Chess',li:['Chess is now a 1% perfect roll on every single roll. It still pays the same as Absolute per tile.','Preview Chess from the mutation previews, and Atomix now has a Chess form with a checkerboard body, orbiting chess pieces and a floating "!!" badge.']},
   {h:'Atomix Forge',li:['A new upgrade panel on every Atomix, with level pips, damage, health and defence chips and a clear progress button.','Upgrades are much cheaper: 25K shards for the first, rising to 3M for the tenth.','AWAKENING now costs 10M shards, and the Atomix truly evolves: a bigger body, golden armour, a crown, a halo, light wings and a rune circle, plus +50% damage, +60% health and +25% defence.']},
   {h:'Fixes',li:['Seaborgium\'s head is truly solid now. Its faces were turned inside out, which made it look see-through.','Resetting your progress keeps your Atomix upgrades.']}
  ]},
 {id:'2.3',date:'2026-12-13',title:'Upgrades, Awakening and a real brilliant move',tag:'Update',
  sum:'Spend shards to upgrade any Atomix, awaken it at the top, earn far more shards, and a Chess cutscene built on a real brilliant move.',
  sec:[
   {h:'Atomix upgrades',li:['Shards now upgrade your Atomix. Ten upgrades cost from 1 million shards up to 250 million, and each one adds damage, health and defence.','After ten upgrades you can pay 1 billion shards for AWAKENING: the Atomix evolves with a golden aura, a bigger body, +50% damage and +60% health.','A new dragon icon for Atomix.']},
   {h:'Shards',li:['Every achievement now pays 500,000 shards.','Rolls with a mutation pay shards too, from 10,000 up to 1,000,000 depending on how rare the roll is.']},
   {h:'Chess',li:['The Chess cutscene now replays a real brilliant move: the queen sacrifice from Morphy\'s Opera Game, Paris 1858, ending in checkmate.']},
   {h:'Fixes',li:['Seaborgium\'s head is solid again.']}
  ]},
 {id:'2.2',date:'2026-12-13',title:'Cutscenes reborn, and a very brilliant joke',tag:'Big update',
  sum:'Roll cutscenes now play out in full before the reels arrive, the new Chess mutation joins the game, Seaborgium finally stands still, and Atomix moves better.',
  sec:[
   {h:'New',li:['Chess, a joke mutation: a 1% perfect roll. A queen is sacrificed, so is your time, and the move is brilliant. It pays the same as Absolute per tile. The cutscene cannot be skipped.','Chess tiles appear in the Rolls guide, the payout list and your mutation collection.']},
   {h:'Cutscenes',li:['Every roll cutscene now plays the whole scene clean first, with only a quiet caption at the bottom. The odds and the reels arrive after it finishes.','New wording across all of them, and a dimmed glass console for the reels so the numbers stay readable.','The ??? cutscene keeps its music and gets a slower, brighter title.']},
   {h:'Atomix',li:['A labeled Full screen button sits at the top right of every Atomix view and fills the entire page. G and Esc still work.','Better animation: attacks now wind up, strike and recover, creatures breathe and shift their weight, and now and then they look around, yawn, flick their tails or stretch their wings. Hits make them recoil.','Seaborgium now stays completely still when idle: the camera, the arena and the creature all hold.']}
  ]},
 {id:'2.0',date:'2026-12-12',title:'The Atomix Awakening',tag:'Biggest update yet',
  sum:'Every Atomix is now a fully rigged 3D creature with its own skeleton and animations, the Ultimate has its own moveset and a cinematic Finisher, and the whole game got a new look.',
  sec:[
   {h:'New creatures',li:['15 hand-built, rigged models replace the old procedural beasts: spider, rock frog, metal mammoth, chameleon, moss golem, grass dino, lionfish scorpion, ancient tortoise, flame qilin, three-headed cobra, bald eagle, Gallic rooster, sea serpent, rotting vulture and zombie bat.','Alkali metals are spiders, alkaline earths frogs, metals mammoths, metalloids chameleons, non-metals golems and dinos, halogens scorpions, noble gases tortoises, lanthanides qilins and actinides cobras.','Superheavy elements 104-118 are zombie bats. Seaborgium keeps its sea serpent, and Nihonium, Moscovium and Tennessine are rotting vultures with an anglerfish lure. Francium is the Gallic rooster and Americium the bald eagle.']},
   {h:'Animations',li:['Real skeleton animation: breathing, head and neck sway, tails and trunks that wave, jaws that open, wings that flap, legs that shift.','Attacks and specials rear, lunge and strike with the creature’s own bones.','Mutation forms (Planetary, Star, Impact, Solar System, Black Hole and the rest) apply to the new models: tints, auras and attached effects follow every body part.']},
   {h:'Ultimate',li:['While an Ultimate is active your moves change: Attack becomes Ultimate Combo (three fast hits), Block becomes Aegis Counter (blocks and strikes back), and the special becomes its Ultimate version.','New Finisher (R): the strongest move of every creature. If it connects and you took no damage during the Ultimate, it plays a full model cutscene and deals massive damage.','One Finisher per Ultimate. Take a hit, or have it blocked, and it falls back to a normal heavy strike.']},
   {h:'Atomix',li:['Atomix now opens in Inspect first. Battle is one tap away.','Thumbnails and the viewer load each model on demand.']},
   {h:'Look and feel',li:['Renewed interface: glass header, new menu pills, gradient roll button and softer cards.','All mutation and rebirth cutscenes have a new cinematic look with letterbox bars, film grain and a drifting light leak.','This update log, with every earlier update.','The page number on the logo and tab icon is now 0.']}
  ]},
 {id:'1.4',date:'2026-11-30',title:'Atomix Battle Arena',
  sum:'Atomix got a practice battle arena with animal and myth beasts.',
  sec:[{h:'Added',li:['Battle arena against random opponents with Attack, Block, special and Ultimate.','Animal and myth beasts for every element, a cobra for Uranium and a sea dragon for Seaborgium.','Unique mutation forms, the True Rebirth cutscene, a new tab icon, and login text fixes.','Seaborgium rebuilt with a gold diamond crown and its own water jet.']}]},
 {id:'1.3',date:'2026-11-28',title:'Redesign and Atomix viewer',
  sum:'New layout, the first 3D Atomix and True Rebirth.',
  sec:[{h:'Added',li:['Redesigned layout and shard icon.','Skippable cutscenes and True Rebirth.','3D Atomix viewer with forms, moves and key binds, plus the eagle Americium and a new logo.']}]},
 {id:'1.2',date:'2026-11-27',title:'Shards and quests',
  sum:'Daily, weekly and all-time quests with shards and achievements.',
  sec:[{h:'Added',li:['Shards, daily, weekly and all-time quests, and achievements.','Quest EXP rewards from 100 million up to 1 trillion.']}]},
 {id:'1.1',date:'2026-11-24',title:'The Index',
  sum:'The Index and a new light theme.',
  sec:[{h:'Added',li:['Index modal for discoveries.','Stricter unique usernames.','Beyond Space renamed to Rift, plus a redesigned light theme.']}]},
 {id:'1.0',date:'2026-11-23',title:'Launch',
  sum:'Periodic Roll went live.',
  sec:[{h:'Added',li:['Six-tile rolling, mutations and rebirth.','Accounts with cloud save and a worldwide leaderboard on Supabase.','Server-side rolling so results can’t be faked, light and dark theme, game icon and web manifest.']}]}
];
/* Notice log: small fixes and tweaks. Only big updates go in UPDATES above. Newest first. */
var NOTICES=[
 {d:'2026-12-15',t:'Every creature now fights its own way with basic attacks: claw rakes, horn sweeps, ground slams, tongue lashes, venom bites, stinger stabs and beak flurries. In AI battles the stronger mutation takes the arena, and a draw splits it in half. Awakened Atomix keep their mutation world and special move, with gold added. Seaborgium\'s Black Hole ultimate no longer puts a black hole on its head.'},
 {d:'2026-12-15',t:'Light mode has a new crisper look, the Black Hole form is brighter so Seaborgium\'s head is easy to see, and the yellow star on the Atomix tiles is gone.'},
 {d:'2026-12-15',t:'Every mutation now has its own named special attack on the F button, including a new Brilliant Move for Chess. Americium\'s Freedom Blast throws feather shards instead of stars.'},
 {d:'2026-12-15',t:'Rift and Universe forms no longer have star textures, the Awakening has no floating star dots, and the Finisher and Awakening cutscenes zoom out further.'},
 {d:'2026-12-15',t:'The ??? cutscene now builds up the chains before they break, the One appears only after, and its star dots are gone.'},
 {d:'2026-12-12',t:'Full screen button for Atomix (or press G), roll cutscenes got a new look, Seaborgium stays still when idle, and the floating dots left the arena.'}
];
var KEY='periodic-roll-seen-update';
function esc(s){ return String(s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function secs(u){ return u.sec.map(function(s){ return '<div class="log-sec"><h3>'+esc(s.h)+'</h3><ul>'+s.li.map(function(l){ return '<li>'+esc(l)+'</li>'; }).join('')+'</ul></div>'; }).join(''); }
function build(){
  var L=UPDATES[0], el=document.createElement('div'); el.id='logPanel'; el.className='rar'; el.hidden=true; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-labelledby','logTitle');
  el.innerHTML='<div class="rar-card log-card"><button type="button" class="log-x" id="logClose" aria-label="Close update log">×</button>'
   +'<div class="log-hero"><small>Update '+esc(L.id)+' · '+esc(L.date)+' · '+esc(L.tag)+'</small><h2 id="logTitle">'+esc(L.title)+'</h2><p>'+esc(L.sum)+'</p></div>'
   +'<div class="log-body">'+secs(L)+'<p class="log-h2">Previous updates</p>'
   +UPDATES.slice(1).map(function(u){ return '<details class="log-prev"><summary><span class="ver">v'+esc(u.id)+'</span>'+esc(u.title)+'<span class="dt">'+esc(u.date)+'</span></summary><div class="log-in"><p style="margin:0;color:var(--muted);font-size:13.5px">'+esc(u.sum)+'</p>'+secs(u)+'</div></details>'; }).join('')+'</div>'
   +'<p class="log-h2">Notice log</p><div class="log-notes">'+NOTICES.map(function(n){ return '<p><span class="dt">'+esc(n.d)+'</span>'+esc(n.t)+'</p>'; }).join('')+'</div>'
   +'<div class="log-foot"><button type="button" class="gbtn" id="logOk">Close</button></div></div>';
  document.body.appendChild(el); return el;
}
var panel, btn, opener=null;
function seen(){ try{ localStorage.setItem(KEY,UPDATES[0].id); }catch(e){} var d=document.getElementById('logDot'); if(d) d.hidden=true; if(btn) btn.classList.remove('news'); }
function isNew(){ try{ var v=localStorage.getItem(KEY); if(v===UPDATES[0].id) return false; if(v&&!UPDATES.some(function(u){ return u.id===v; })) return false; return true; }catch(e){ return true; } }
function open(o){
  if(!panel) panel=build(); panel.hidden=!o; if(btn) btn.setAttribute('aria-expanded',String(!!o));
  if(o){ opener=document.activeElement; var c=document.getElementById('logClose'); if(c) c.focus(); panel.querySelector('.log-card').scrollTop=0; }
  else { seen(); if(opener&&opener.focus) try{ opener.focus(); }catch(e){} }
}
function init(){
  btn=document.getElementById('logBtn'); if(!btn) return;
  if(isNew()){ var d=document.getElementById('logDot'); if(d) d.hidden=false; btn.classList.add('news'); }
  btn.addEventListener('click',function(){ open(!panel||panel.hidden); });
  document.addEventListener('click',function(e){ if(!panel||panel.hidden) return; if(e.target===panel||e.target.id==='logClose'||e.target.id==='logOk') open(false); });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&panel&&!panel.hidden){ e.stopPropagation(); open(false); } },true);
  if(isNew()) setTimeout(function(){ var cut=document.getElementById('cut'); if(!cut||cut.hidden) open(true); },900);
}
window.PRUpdates={list:UPDATES,notices:NOTICES,open:open};
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
