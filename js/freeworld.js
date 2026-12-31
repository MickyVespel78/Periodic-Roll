/* Free World button: loads the 3D world only when you press it. */
(function(){
'use strict';
var mod=null, busy=false;
function toast(t){ var d=document.createElement('div'); d.className='toastq'; d.setAttribute('role','status'); d.textContent=t; document.body.appendChild(d); setTimeout(function(){ d.remove(); },3200); }
function go(){
  if(!(window.PRAuth&&PRAuth.owner)){ toast('The Free World is closed for now.'); return; }
  if(!(window.PRAuth&&PRAuth.enabled&&PRAuth.user&&PRAuth.mode==='account')){ toast('Log in to an account to enter the Free World. Your crystals are saved on your account.'); return; }
  if(busy) return; busy=true; var b=document.getElementById('fwBtn'); if(b) b.classList.add('loading');
  (mod||(mod=import('./freeworld.mjs?v=70'))).then(function(m){ busy=false; if(b) b.classList.remove('loading'); m.openWorld(); },function(e){ busy=false; mod=null; if(b) b.classList.remove('loading'); console.error(e); toast('Could not load the Free World. Try again.'); });
}
function init(){ var b=document.getElementById('fwBtn'); if(b) b.addEventListener('click',go); }
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
