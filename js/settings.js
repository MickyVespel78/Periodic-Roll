/* Settings: one place for sound, camera and comfort options. Stored in this browser only,
   except the friend-request switch, which lives on your account. */
(function(){
'use strict';
var KEY='periodic-roll-settings', D={sfx:true,vol:70,fov:40,wfov:65,sens:1,shake:true,flash:true};
var S=Object.assign({},D), subs=[];
try{ Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}')); if(!localStorage.getItem(KEY)&&localStorage.getItem('pr-sfx')==='0') S.sfx=false; }catch(e){}
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){} }
var P={ get:function(k){ return S[k]; }, set:function(k,v){ S[k]=v; save(); subs.forEach(function(f){ try{ f(k,v); }catch(e){} }); }, on:function(f){ subs.push(f); }, defaults:D };
window.PRSettings=P;
var $=function(id){ return document.getElementById(id); };
var ROWS=[
 ['h','Sound'],
 ['sw','sfx','Sound effects','Hits, blocks, footsteps and cutscene sounds.'],
 ['rg','vol','Volume',0,100,5,'%'],
 ['h','Camera'],
 ['rg','fov','Atomix field of view',30,80,1,'°'],
 ['rg','wfov','Free World field of view',50,100,1,'°'],
 ['rg','sens','Camera sensitivity',0.3,2,0.1,'×'],
 ['h','Comfort'],
 ['sw','shake','Screen shake','Camera kick on big hits.'],
 ['sw','flash','Flashing effects','Strobes and white flashes in cutscenes. Turn off if they bother you.']
];
function row(r){
  if(r[0]==='h') return '<h3 class="set-h">'+r[1]+'</h3>';
  if(r[0]==='sw') return '<label class="set-row"><span><b>'+r[2]+'</b><small>'+r[3]+'</small></span><input type="checkbox" class="set-sw" data-k="'+r[1]+'"'+(S[r[1]]?' checked':'')+'></label>';
  return '<label class="set-row"><span><b>'+r[2]+'</b><small class="set-val" data-v="'+r[1]+'">'+S[r[1]]+r[6]+'</small></span><input type="range" class="set-rg" data-k="'+r[1]+'" min="'+r[3]+'" max="'+r[4]+'" step="'+r[5]+'" value="'+S[r[1]]+'" data-u="'+r[6]+'"></label>';
}
function build(){
  var el=document.createElement('div'); el.id='setPanel'; el.className='rar'; el.hidden=true; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-labelledby','setTitle');
  el.innerHTML='<div class="rar-card set-card"><div class="sec-head"><h2 id="setTitle">Settings</h2><button type="button" class="gbtn" id="setClose">Close</button></div><div id="setBody"></div>'
   +'<div id="setAcct" hidden><h3 class="set-h">Social</h3><label class="set-row"><span><b>Allow friend requests</b><small>Turn this off and nobody new can send you a request. Friends you already have stay.</small></span><input type="checkbox" class="set-sw" id="setReq" checked></label></div>'
   +'<div class="set-foot"><button type="button" class="gbtn" id="setReset">Reset to defaults</button></div></div>';
  document.body.appendChild(el);
  paint();
  el.addEventListener('click',function(e){ if(e.target===el) open(false); });
  $('setClose').addEventListener('click',function(){ open(false); });
  $('setReset').addEventListener('click',function(){ Object.keys(D).forEach(function(k){ P.set(k,D[k]); }); paint(); });
  el.addEventListener('input',function(e){ var t=e.target; if(t.classList.contains('set-rg')){ var v=parseFloat(t.value); P.set(t.dataset.k,v); var o=el.querySelector('[data-v="'+t.dataset.k+'"]'); if(o) o.textContent=v+t.dataset.u; } });
  el.addEventListener('change',function(e){ var t=e.target;
    if(t.id==='setReq'){ t.disabled=true; PRAuth.social('setopt',{accept:t.checked}).then(function(){ t.disabled=false; },function(){ t.checked=!t.checked; t.disabled=false; }); return; }
    if(t.classList.contains('set-sw')){ P.set(t.dataset.k,t.checked); if(t.dataset.k==='sfx'&&t.checked&&window.PRSfxTest) window.PRSfxTest(); } });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&!el.hidden) open(false); });
}
function paint(){ $('setBody').innerHTML=ROWS.map(row).join(''); }
function open(o){
  var el=$('setPanel'); el.hidden=!o; var b=$('setBtn'); if(b) b.setAttribute('aria-expanded',String(o));
  if(!o) return; paint();
  var acct=!!(window.PRAuth&&PRAuth.enabled&&PRAuth.user&&PRAuth.mode==='account'); $('setAcct').hidden=!acct;
  if(acct) PRAuth.social('opts').then(function(r){ $('setReq').checked=!!r.accepting; },function(){});
}
function init(){ build(); var b=$('setBtn'); if(b) b.addEventListener('click',function(){ open($('setPanel').hidden); }); window.PRSettingsOpen=open; }
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
