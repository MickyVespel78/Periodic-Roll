/* Update log: every release, newest first. The newest one opens once for each player; the Updates button in the menu bar opens it any time. */
(function(){
'use strict';
var UPDATES=[
 {id:'5.0',date:'2026-12-31',title:'Martial arts, dragons and the open sea',tag:'Biggest update yet',
  sum:"You can finally fight for yourself. Learn five martial arts, earn the Sword Cloak, sail between islands and take on eight new dragons. The Free World is still closed while we finish it, so most of this shows up when it opens.",
  sec:[
   {h:'Your fighter',li:["Design your character: skin, hair, eyes, uniform and cloak colours.","Five martial arts, each with its own moves, skill and finisher cutscene. Master Ren in camp teaches them.","Follow his story to get the Sword Cloak. It turns your style into a weapon and adds 20% health, damage and speed."]},
   {h:'Dragons and bosses',li:["Eight dragons, one per element, each with a different body and its own attacks.","Island guardians out at sea, and three clockwork bosses on the new steampunk island, Gearhaven."]},
   {h:'Bigger world',li:["More islands, floating ones too. Step into an updraft to fly up, or sail across the water.","Jump and double jump with Space. It no longer rolls the table while you're in the Free World.","Touch buttons on phones, and controller support."]},
   {h:'Crystals',li:["Crystals now give abilities to you, not your Atomix.","One crystal gives one move. The Rune Table in camp unlocks a second and third using more crystals and gears from Gearhaven.","Drops are rarer: 12.5%.","Some nights the stars fall. It's very rare, and fallen stars can hold space, celestial or cosmic crystals."]},
   {h:'Also changed',li:["Chess mutation is gone.","Mutations have a new look.","Cobra and Seaborgium attacks are real bites now."]}
  ]},
 {id:'4.0',date:'2026-12-28',title:'118 Atomix, one each',tag:'Biggest update yet',
  sum:"No more sharing bodies. Every element has its own creature now, from a tiny plasma wisp for hydrogen to a prism titan for oganesson, and they finally move like they mean it.",
  sec:[
   {h:'A creature for every element',li:["Hydrogen to oganesson, each one built on its own: golems, knights, dragons, beetles, ghosts, owls, a zinc turtle, a tin knight and a lot more.","Flames, sparks, mist, bubbles and lightning come off the ones that should have them.","Uranium, francium, americium and seaborgium keep their old bodies, with new extras."]},
   {h:'Real attack moves',li:["Attacks now wind up, strike and settle. Knights swing, wolves lunge, dragons rear back and breathe, spiders stab.","They breathe, look around, walk and brace properly, and every new one has a finisher that matches how it fights."]},
   {h:'Phones',li:["There's a thumb stick and buttons on touch screens, so you can walk your Atomix without a keyboard."]}
  ]},
 {id:'3.2',date:'2026-12-26',title:'Fifteen new bodies',tag:'Biggest update yet',
  sum:"Every Atomix was rebuilt from scratch. Sharper shapes, many more scales, plates and feathers, and a soft glow on anything that should shine. Same creatures, same attacks, much nicer to look at.",
  sec:[
   {h:'All 15 rebuilt',li:["Every creature has a new model, from the sea serpent's scales and gold bands to the golem's rocks and the mammoth's armour.","They also download faster than the old ones."]},
   {h:'The rooster and the eagle',li:["The rooster kept its beret and baguette. It now struts with a head bob, pecks, crows and swings the baguette like a sword.","The eagle still wears the flag on its wings. It beats them properly now, glides, looks around and screeches."]},
   {h:'Glow and Awakening',li:["Eyes, crystals and other bright parts now glow softly.","Awakened forms keep more of their own colours, and the gear no longer covers their faces."]}
  ]},
 {id:'3.1',date:'2026-12-23',title:'A real world to fight in',tag:'Big update',
  sum:"The Free World got a lot bigger and better looking, and bosses are real fights now. They chase you, they lock you in, and your Atomix has to do the killing. Battle mode is gone.",
  sec:[
   {h:'A bigger world',li:["The map is about four times the size, with hills, forests, ponds, mountains in the distance and moving clouds. Paths lead from camp to each of the six regions.","Each region looks the part: meadow flowers, lava and a smoking volcano, lightning storms, glowing swamp wisps, snowfall and a frozen lake, and floating rocks around the Void Rift.","Camp has tents, a well, lamps, a fence and a couple of villagers by the fire. The people, you included, are redrawn with proper arms, legs, hair and a cape."]},
   {h:'Boss fights',li:["A boss wanders its arena. Step close and it spots you and chases you, but only inside its arena.","Hit it with your Atomix and the arena seals. You can't walk out until one of you goes down. If you really need out, press Esc to give up.","You can't hurt it yourself. Your Atomix is your pet and fights for you on its own, using its strike, special and mutation move. It has 400 health. If the boss knocks it out, it comes back after 60 seconds. The boss shows red warnings before every attack, so keep out of them.","Bosses get angrier under 40% health. Upgrades and Awakening make your Atomix hit harder and give you more health. Crystals add their own touch."]},
   {h:'Battle mode is gone',li:["The old battle mode was removed. Atomix fights now happen against bosses in the Free World."]},
   {h:'Profiles and friends',li:["Profiles have a new look, with a cover, bigger stats and your strongest Atomix.","You can accept or decline a friend request from the Friends list, or by opening the sender's profile. Both work."]}
  ]},
 {id:'3.0',date:'2026-12-22',title:'Free World',tag:'Biggest update yet',
  sum:"There's a whole world to walk around in now. You play as a person with a scroll, summon your Atomix from it, fight bosses, dig up treasure and collect crystals. Battle mode is gone, and profiles and friends are in.",
  sec:[
   {h:'Free World',li:["There's a new Free World button on the main screen. It's a singleplayer world where you walk around as a person with a scroll (WASD to move, Shift to run, drag to look).","Open the scroll (Q) and pick any Atomix you've unlocked, in its base form or with a mutation. It follows you around.","Atomix only come out through the scroll now. The old Battle mode is gone, and fights happen against bosses in the world."]},
   {h:'Regions and bosses',li:["Six regions, each with its own look and its own crystal odds: Verdant Meadows, Ember Wastes, Storm Plains, Murk Marsh, Frostfields and the Rift.","Every region has a boss. Beat it and it drops crystals, and sometimes a Harmony Crystal. Tougher regions have tougher bosses and better loot."]},
   {h:'Treasure hunting',li:["Each region hides a few dig spots that change every day. Walk around and the treasure sense tells you if you're cold or hot, then press E to dig."]},
   {h:'Crystals',li:["Earth, water, fire, ice, thunder, light, dark and void. Sell them in the shop at camp for shards, or attune one to an Atomix so it hits harder and gets that element's feel (fire burns, thunder zaps, light heals, dark steals life, and so on).","Attuning a mutation form needs a Harmony Crystal. Without one you'll get an 'unable to coexist' message."]},
   {h:'Profiles and friends',li:["Tap a name on a leaderboard to see their profile. You can add them as a friend from there, and see who sent you a request and accept or decline it.","Settings has a switch to stop getting friend requests."]},
   {h:'Settings',li:["A new Settings panel has sound and volume, field of view, camera sensitivity, and switches for screen shake and flashing effects. The old sound button inside Atomix is gone."]},
   {h:'Fixes',li:["Achievement shards can be claimed again. Go to Quests, then Achievements, and press Claim.","A and D were backwards when walking an Atomix. They're right now.","Snakes and Seaborgium no longer sag down when they slither."]}
  ]},
 {id:'2.8',date:'2026-12-16',title:'Walk, fight, hear it',tag:'Atomix update',
  sum:"You can finally walk your Atomix around, Frenzy has a real hourglass, every mutation has its own big move, the Finishers actually animate now, and the game has sound.",
  sec:[
   {h:'Walking',li:["In Inspect, WASD walks your Atomix around the arena. Legs step, tails sway, wings flap, and the snakes slither. Hold it down in Frenzy and you move faster.","The camera follows you as you go."]},
   {h:'Frenzy hourglass',li:["The Ultimate button now shows an hourglass with the sand running out, so you can tell how much time you have left at a glance. It flips when Frenzy starts."]},
   {h:'Mutation moves',li:["If your Atomix has a mutation, there's a new button (C) with that mutation's own move. Black Hole has Blackhole, Chess has Brilliant Sacrifice, and so on.","It hits harder than a normal special. Cooldown is 30 seconds in battle. The AI uses them too."]},
   {h:'Finisher cutscenes',li:["Before, the camera moved and the creature just stood there. Now the creature does something: it rears up, leaps, spins, coils or dives into its strike.","The camera pulls back so you can see the whole thing."]},
   {h:'Sound',li:["Hits, slashes, blocks, specials, Frenzy, the Finishers and the footsteps all have sound now. There's a speaker button in the corner if you want it off."]}
  ]},
 {id:'2.7',date:'2026-12-16',title:'Frenzy and Finishers',tag:'Atomix update',
  sum:"Ultimate is now a timed Frenzy you can't cancel, every creature got its own Finisher, and Chess has a Brilliant Sacrifice.",
  sec:[
   {h:'Frenzy',li:["Ultimate is a timed Frenzy now. Once it starts, it runs until it ends. A new battle round also ends it.","Your moves recharge a lot faster while it's on."]},
   {h:'Finishers',li:["All 15 creatures have their own Finisher with its own camera and attack: a silk web, a rockfall, a stampede, a roar, a triple sting, a baguette barrage and more.","The title card is sharper and sits along the bottom."]},
   {h:'Chess',li:["The Chess special is Brilliant Sacrifice. Pawns, knights, bishops, rooks and the queen all get thrown at the enemy, and the king finishes it off."]},
   {h:'Attacks',li:["Basic attacks throw gold stars when they land."]}
  ]},
 {id:'2.5',date:'2026-12-15',title:'Awakening, for real',tag:'Atomix update',
  sum:"Mutations change the whole arena, Awakening is a proper evolution with its own cutscene, and Chess looks the part.",
  sec:[
   {h:'Finisher',li:["It plays its cutscene every time it lands. You don't have to dodge damage anymore.","The cutscene is longer too: a low hero shot, an orbit, the hit in slow motion, and a pull-away."]},
   {h:'Mutation worlds',li:["Each mutation has its own arena: planets, suns, meteors, a spinning black hole, a rift, a galaxy, portals, crystals, light beams, a giant heart, an eclipse, glitch panels and a chessboard.","Awakened Atomix stand in a golden sanctum."]},
   {h:'Awakening',li:["The awakened body has new parts instead of a recolor: gold armour, a double crown, spiked shoulders, wings of gold feathers, a ring of blades, a halo and a rune circle.","Buying Awakening plays an evolution cutscene. You can watch it again, or flip between the base and awakened form, from the Forge."]},
   {h:'Chess',li:["The Chess form got redone. Real chess pieces circle it, it has rook turrets on its back, a golden queen over its head and a board under its feet."]}
  ]},
 {id:'2.4',date:'2026-12-15',title:'The Deep Lab',tag:'Biggest update yet',
  sum:"The whole game got a new look, Chess is now a 1% perfect roll on every roll, and Atomix has a Forge with cheaper upgrades.",
  sec:[
   {h:'New look',li:["Floating glass header, glowing element tiles, new stats, cards, tabs, buttons, leaderboards and windows, in light and dark.","Atomix animations and roll cutscenes are the same as before."]},
   {h:'Chess',li:["Every roll has a 1% chance to be a perfect roll, which turns into Chess. It pays the same as Absolute per tile.","You can preview it, and Atomix has a Chess form with a checkerboard body, orbiting pieces and a floating !! badge."]},
   {h:'Forge',li:["Every Atomix has an upgrade panel now, with level pips and damage, health and defence numbers.","Upgrades are cheaper: 25K shards for the first, 3M for the tenth. Awakening costs 10M and gives +50% damage, +60% health and +25% defence."]},
   {h:'Fixes',li:["Seaborgium's head is solid now. Its faces were flipped inside out, which is why you could see through it.","Resetting your progress no longer wipes your Atomix upgrades."]}
  ]},
 {id:'2.3',date:'2026-12-13',title:'Upgrades and a real brilliant move',tag:'Update',
  sum:"Shards can upgrade your Atomix, you earn a lot more of them, and the Chess cutscene uses a real chess game.",
  sec:[
   {h:'Upgrades',li:["Spend shards to upgrade an Atomix. Ten upgrades, from 1 million to 250 million shards, each adding damage, health and defence.","After ten, you can pay 1 billion for Awakening, which gives it a golden aura, a bigger body, +50% damage and +60% health.","New dragon icon for Atomix."]},
   {h:'Shards',li:["Each achievement pays 500,000 shards.","Mutation rolls pay 10,000 to 1,000,000, depending on how rare the roll was."]},
   {h:'Chess',li:["The cutscene now replays the real finish of Morphy's Opera Game (Paris, 1858): the queen sacrifice, then checkmate."]}
  ]},
 {id:'2.2',date:'2026-12-13',title:'Cutscenes and a joke mutation',tag:'Big update',
  sum:"Roll cutscenes play out fully before the reels show up, Chess joins the game, and Atomix moves better.",
  sec:[
   {h:'Chess',li:["A joke mutation: a 1% perfect roll where you sacrifice a queen, and your time, for a brilliant move. It pays the same as Absolute per tile. The cutscene can't be skipped.","Chess shows up in the Rolls guide, the payout list and your collection."]},
   {h:'Cutscenes',li:["Roll cutscenes play the whole scene first with just a small caption. The odds and the reels come in after it ends.","New wording everywhere, and a dimmer glass panel for the reels so the numbers are easier to read.","The ??? cutscene keeps its music and has a slower, brighter title."]},
   {h:'Atomix',li:["A Full screen button sits at the top right of every Atomix view (G works too, and Esc leaves).","Attacks wind up, hit and recover. Creatures breathe, shift their weight and now and then look around, yawn or stretch."]}
  ]},
 {id:'2.0',date:'2026-12-12',title:'The Atomix Awakening',tag:'Biggest update yet',
  sum:"Every Atomix is a rigged 3D creature with its own skeleton and animations, the Ultimate has its own moves and a Finisher, and the game got a new look.",
  sec:[
   {h:'Creatures',li:["15 hand-built rigged models replace the old procedural ones: spider, rock frog, metal mammoth, chameleon, moss golem, grass dino, lionfish scorpion, ancient tortoise, flame qilin, three-headed cobra, bald eagle, Gallic rooster, sea serpent, rotting vulture and zombie bat.","Alkali metals are spiders, alkaline earths are frogs, metals are mammoths, metalloids are chameleons, and so on through the table."]},
   {h:'Animation',li:["Real skeleton animation: breathing, swaying necks, waving tails and trunks, opening jaws, flapping wings and shifting legs.","Mutation forms work on the new models too."]},
   {h:'Ultimate',li:["While an Ultimate is on, Attack turns into Ultimate Combo, Block into Aegis Counter, and your special into its Ultimate version.","New Finisher (R) is the strongest move each creature has. One per Ultimate."]},
   {h:'Atomix',li:["Atomix opens in Inspect first now. Battle is one tap away.","Models load only when you look at them."]},
   {h:'Look and feel',li:["New glass header, menu pills, a gradient roll button and softer cards.","Mutation and rebirth cutscenes have a new cinematic look.","This update log, with every earlier update.","The number on the logo and tab icon is 0 now."]}
  ]},
 {id:'1.4',date:'2026-11-30',title:'Atomix Battle Arena',
  sum:"A practice battle arena with animal and myth beasts.",
  sec:[{h:'Added',li:["Battle arena against random opponents, with Attack, Block, special and Ultimate.","A beast for every element, a cobra for Uranium and a sea dragon for Seaborgium.","Unique mutation forms, the True Rebirth cutscene, a new tab icon and login text fixes.","Seaborgium got a gold diamond crown and its own water jet."]}]},
 {id:'1.3',date:'2026-11-28',title:'Redesign and Atomix viewer',
  sum:"New layout, the first 3D Atomix and True Rebirth.",
  sec:[{h:'Added',li:["New layout and shard icon.","Skippable cutscenes and True Rebirth.","3D Atomix viewer with forms, moves and key binds, plus the eagle Americium and a new logo."]}]},
 {id:'1.2',date:'2026-11-27',title:'Shards and quests',
  sum:"Daily, weekly and all-time quests, with shards and achievements.",
  sec:[{h:'Added',li:["Shards, daily, weekly and all-time quests, and achievements.","Quest EXP rewards from 100 million up to 1 trillion."]}]},
 {id:'1.1',date:'2026-11-24',title:'The Index',
  sum:"The Index and a new light theme.",
  sec:[{h:'Added',li:["Index window for your discoveries.","Stricter unique usernames.","Beyond Space is now called Rift, and the light theme was redone."]}]},
 {id:'1.0',date:'2026-11-23',title:'Launch',
  sum:"Periodic Roll went live.",
  sec:[{h:'Added',li:["Six-tile rolling, mutations and rebirth.","Accounts with cloud save and a worldwide leaderboard on Supabase.","Rolling happens on the server so results can't be faked. Light and dark theme, game icon and web manifest."]}]}
];
/* Notice log: small fixes and tweaks. Only big updates go in UPDATES above. Newest first. */
var NOTICES=[
 {d:'2026-12-31',t:"Took the gift label off the Atomix cards. Fixed the town square floating in the air, silent sounds in the Free World, and buttons piling up on small phone screens."},
 {d:'2026-12-24',t:"The Free World is closed for now while we work on it. Your crystals and progress are saved."},
 {d:'2026-12-23',t:"Snakes (the cobra and Seaborgium) now uncoil when they walk and slither along their whole body with the head in front, then curl back up when they stop. The block now raises a faceted shield in front of the Atomix while it braces. In the Free World your Atomix fights bosses by itself with 400 health and comes back 60 seconds after being knocked out. Space no longer does anything, and the dodge roll is gone."},
 {d:'2026-12-21',t:"Redid all the sound effects so they sound like hits, metal and air instead of beeps. Snakes and Seaborgium now slither when you walk instead of hopping. The mutation move cooldown is 30 seconds everywhere, and Frenzy doesn't speed it up. The Finisher has more flashes: strobes while it charges and a burst on impact."},
 {d:'2026-12-15',t:"Every creature has its own basic attack now: claw rakes, horn sweeps, ground slams, tongue lashes, venom bites, stinger stabs and beak flurries. In AI battles the stronger mutation takes the arena, and a tie splits it in half. Awakened Atomix keep their mutation's world and special, with gold on top. Seaborgium's Black Hole ultimate no longer puts the black hole on its head."},
 {d:'2026-12-15',t:"New light mode, a brighter Black Hole form so Seaborgium's head is easy to see, and the yellow star on the Atomix tiles is gone."},
 {d:'2026-12-15',t:"Every mutation has its own named special on the F button, including Brilliant Move for Chess. Americium's Freedom Blast throws feathers instead of stars."},
 {d:'2026-12-15',t:"Rift and Universe forms lost their star textures, the Awakening lost its floating star dots, and the Finisher and Awakening cutscenes zoom out more."},
 {d:'2026-12-15',t:"The ??? cutscene builds up the chains before they break, the One only shows up after, and the star dots are gone."},
 {d:'2026-12-12',t:"Full screen button for Atomix (or press G), a new look for roll cutscenes, Seaborgium stands still when idle, and the floating dots left the arena."}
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
