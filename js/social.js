/* Profile and friends. Everything comes from the "social" function, so what you see about others is what the server says. */
(function(){
'use strict';
var $=function(id){ return document.getElementById(id); };
var acct=function(){ return !!(window.PRAuth&&PRAuth.enabled&&PRAuth.user&&PRAuth.mode==='account'); };
var esc=function(t){ return String(t==null?'':t).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); };
var fmt=function(n){ return window.PRGame&&PRGame.fmt?PRGame.fmt(n):Number(n).toLocaleString(); };
var tab='me', viewName=null, cache={};
function atxName(z){ var A=window.PRAtomix; return A&&z&&A.SIG[z-1]?A.SIG[z-1][0]:'None yet'; }
function stat(l,v){ return '<div class="pf-stat"><b>'+esc(v)+'</b><small>'+l+'</small></div>'; }
function card(p,status,rid){
  var h='<div class="pf-card"><div class="pf-top"><div class="pf-av">'+esc(p.name.slice(0,1).toUpperCase())+'</div><div><h3>'+esc(p.name)+'</h3><small>Level '+p.level+' · joined '+new Date(p.joined).toLocaleDateString()+'</small></div></div>'
   +'<div class="pf-stats">'+stat('Rolls',fmt(p.rolls))+stat('Elements found',p.found)+stat('Rebirths',p.rebirths)+stat('True rebirths',p.trb)+stat('Best roll','1 in '+fmt(p.best))+stat('Atomix',p.atomix)+stat('Awakened',p.awakened)+stat('Bosses beaten',p.kills)+'</div>'
   +'<p class="pf-fav">Strongest Atomix: <b>'+esc(atxName(p.topAtomix))+'</b>'+(p.topLevel?' · level '+Math.min(10,p.topLevel)+(p.topLevel>=11?' · Awakened':''):'')+'</p>';
  if(status==='none') h+=p.accepting?'<button type="button" class="buy" data-do="request" data-name="'+esc(p.name)+'">Add friend</button>':'<button type="button" class="buy" disabled>Not accepting requests</button>';
  else if(status==='sent') h+='<button type="button" class="gbtn" data-do="cancel" data-rid="'+rid+'">Request sent · cancel</button>';
  else if(status==='incoming') h+='<div class="pf-row"><button type="button" class="buy" data-do="accept" data-rid="'+rid+'">Accept</button><button type="button" class="gbtn" data-do="decline" data-rid="'+rid+'">Decline</button></div>';
  else if(status==='friends') h+='<button type="button" class="gbtn" data-do="remove" data-rid="'+rid+'">Friends · remove</button>';
  return h+'</div>';
}
function list(arr,kind){
  if(!arr.length) return '<p class="info">'+(kind==='in'?'No requests waiting.':kind==='out'?'No requests sent.':'No friends yet. Open someone\'s profile and press Add friend.')+'</p>';
  return arr.map(function(f){ return '<div class="pf-li"><button type="button" class="pf-name" data-view="'+esc(f.name)+'"><span class="pf-av sm">'+esc(f.name.slice(0,1).toUpperCase())+'</span><b>'+esc(f.name)+'</b><small>Level '+f.level+' · '+f.atomix+' Atomix</small></button>'
    +(kind==='in'?'<button type="button" class="buy" data-do="accept" data-rid="'+f.rid+'">Accept</button><button type="button" class="gbtn" data-do="decline" data-rid="'+f.rid+'">Decline</button>':kind==='out'?'<button type="button" class="gbtn" data-do="decline" data-rid="'+f.rid+'">Cancel</button>':'<button type="button" class="gbtn" data-do="remove" data-rid="'+f.rid+'">Remove</button>')+'</div>'; }).join('');
}
function render(){
  var box=$('pfBody'); if(!box) return;
  document.querySelectorAll('#pfTabs .gbtn').forEach(function(b){ b.classList.toggle('on',b.dataset.t===tab); });
  if(!acct()){ box.innerHTML='<p class="info">Log in to an account to have a profile and friends. Guests don\'t.</p>'; return; }
  box.innerHTML='<p class="info">Loading…</p>';
  if(tab==='me'||tab==='view'){
    PRAuth.social('profile',tab==='view'&&viewName?{name:viewName}:{}).then(function(r){ if(tab==='me'||tab==='view') box.innerHTML=(tab==='view'?'<button type="button" class="gbtn" data-t2="find">← Back</button>':'')+card(r.profile,r.status,r.rid); },function(e){ box.innerHTML='<p class="info">'+esc(e.message)+'</p>'; });
  } else if(tab==='friends'){
    PRAuth.social('friends').then(function(r){ if(tab!=='friends') return; box.innerHTML='<h3 class="set-h">Requests for you'+(r.incoming.length?' ('+r.incoming.length+')':'')+'</h3>'+list(r.incoming,'in')+'<h3 class="set-h">Friends</h3>'+list(r.friends,'fr')+(r.outgoing.length?'<h3 class="set-h">Sent by you</h3>'+list(r.outgoing,'out'):''); var d=$('pfDot'); if(d) d.hidden=!r.incoming.length; },function(e){ box.innerHTML='<p class="info">'+esc(e.message)+'</p>'; });
  } else {
    box.innerHTML='<input class="pf-search" id="pfQ" placeholder="Search a username…" autocomplete="off" maxlength="16"><div id="pfRes"></div>';
    var t; $('pfQ').addEventListener('input',function(){ clearTimeout(t); var q=this.value.trim(); t=setTimeout(function(){ if(q.length<2){ $('pfRes').innerHTML=''; return; } PRAuth.social('search',{q:q}).then(function(r){ $('pfRes').innerHTML=r.players.length?list(r.players.map(function(p){ return Object.assign({rid:0},p); }),'x').replace(/<button type="button" class="gbtn" data-do="remove"[^>]*>Remove<\/button>/g,''):'<p class="info">No players found.</p>'; },function(){}); },250); });
  }
}
function open(o,name){
  var el=$('pfPanel'); el.hidden=!o; var b=$('pfBtn'); if(b) b.setAttribute('aria-expanded',String(o));
  if(!o) return; if(name){ tab='view'; viewName=name; } render();
}
function act(btn){
  var d=btn.dataset.do; btn.disabled=true;
  var p=d==='request'?PRAuth.social('request',{name:btn.dataset.name}):PRAuth.social(d==='cancel'?'decline':d,{rid:btn.dataset.rid});
  p.then(function(){ render(); poll(); },function(e){ btn.disabled=false; var m=$('pfMsg'); if(m) m.textContent=e.message; });
}
function build(){
  var el=document.createElement('div'); el.id='pfPanel'; el.className='rar'; el.hidden=true; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-labelledby','pfTitle');
  el.innerHTML='<div class="rar-card pf-wrap"><div class="sec-head"><h2 id="pfTitle">Profile</h2><button type="button" class="gbtn" id="pfClose">Close</button></div>'
   +'<div class="q-tabs" id="pfTabs"><button type="button" class="gbtn on" data-t="me">My profile</button><button type="button" class="gbtn" data-t="friends">Friends<span class="qdot" id="pfDot" hidden></span></button><button type="button" class="gbtn" data-t="find">Find players</button></div>'
   +'<p class="info" id="pfMsg" role="status"></p><div id="pfBody"></div></div>';
  document.body.appendChild(el);
  el.addEventListener('click',function(e){
    if(e.target===el){ open(false); return; }
    var t=e.target.closest('#pfTabs .gbtn'); if(t){ tab=t.dataset.t; viewName=null; $('pfMsg').textContent=''; render(); return; }
    var b2=e.target.closest('[data-t2]'); if(b2){ tab=b2.dataset.t2; render(); return; }
    var v=e.target.closest('[data-view]'); if(v){ tab='view'; viewName=v.dataset.view; render(); return; }
    var a=e.target.closest('[data-do]'); if(a&&!a.disabled) act(a);
  });
  $('pfClose').addEventListener('click',function(){ open(false); });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&!el.hidden) open(false); });
}
/* a red dot on the Profile button when someone has sent you a request */
function poll(){ if(!acct()) return; PRAuth.social('friends').then(function(r){ var d=$('pfBtnDot'); if(d) d.hidden=!r.incoming.length; },function(){}); }
function init(){ build(); var b=$('pfBtn'); if(b) b.addEventListener('click',function(){ tab='me'; viewName=null; $('pfMsg').textContent=''; open($('pfPanel').hidden); });
  setTimeout(poll,2500); setInterval(poll,90000); }
window.PRSocial={view:function(n){ open(true,n); },open:open};
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
