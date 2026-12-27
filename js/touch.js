/* Phone controls: an on-screen thumb stick and tap buttons, shared by the Free World and Atomix inspect. */
(function () {
  const is = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || (navigator.maxTouchPoints > 0 && window.innerWidth < 1100);

  /* stick(host) returns { el, v:{x,y}, reset }. x is right, y is down, both -1..1. v.mag is the length. */
  function stick(host, cls) {
    const el = document.createElement('div'); el.className = 'tc-stick ' + (cls || ''); el.innerHTML = '<i></i>';
    el.setAttribute('aria-label', 'Move');
    const knob = el.firstChild, v = { x: 0, y: 0, mag: 0 };
    let id = null;
    const set = (dx, dy) => {
      const R = el.clientWidth * 0.36 || 40, d = Math.hypot(dx, dy), k = d > R ? R / d : 1;
      knob.style.transform = 'translate(' + (dx * k) + 'px,' + (dy * k) + 'px)';
      v.x = dx * k / R; v.y = dy * k / R; v.mag = Math.min(1, d / R);
    };
    const move = e => { if (e.pointerId !== id) return; const r = el.getBoundingClientRect(); set(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2); e.preventDefault(); };
    const reset = () => { id = null; el.classList.remove('on'); set(0, 0); };
    el.addEventListener('pointerdown', e => { id = e.pointerId; try { el.setPointerCapture(id); } catch (x) { } el.classList.add('on'); move(e); e.stopPropagation(); });
    el.addEventListener('pointermove', move);
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => el.addEventListener(t, e => { if (e.pointerId === id) reset(); }));
    window.addEventListener('blur', reset);
    host.appendChild(el);
    return { el, v, reset, destroy() { window.removeEventListener('blur', reset); el.remove(); } };
  }

  /* button(host, html, onTap) — fires on press so it feels instant and works while the stick is held */
  function button(host, html, onTap, cls) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tc-btn ' + (cls || ''); b.innerHTML = html;
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('on'); onTap(b); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => b.addEventListener(t, () => b.classList.remove('on')));
    host.appendChild(b); return b;
  }
  window.PRTouch = { is, stick, button };
  if (is) document.documentElement.classList.add('touch');
})();
