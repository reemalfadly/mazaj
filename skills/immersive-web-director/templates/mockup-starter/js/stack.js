// stack.js: a tactile card stack. Drag or fling the top card, tilt it under the pointer, or use the
// buttons and arrow keys. In RTL "next" is ArrowLeft and the card leaves toward the reading direction.
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env;

  IWD.stack = function (root, ctl) {
    const cards = IWD.$$('.card', root); if (!cards.length) return () => {};
    let order = cards.map((_, i) => i);
    const OFFSET = 22, SCALE = 0.055, VISIBLE = 3; // depth: 22px down, 5.5% smaller, three cards visible

    function layout() {
      order.forEach((ci, pos) => {
        const c = cards[ci];
        c.style.zIndex = String(50 - pos);
        c.setAttribute('aria-hidden', pos ? 'true' : 'false');
        c.inert = pos !== 0;
        const rot = pos === 0 ? 0 : pos % 2 ? -4 : 3.5;
        c.style.transform = `translate3d(0, ${pos * OFFSET}px, 0) scale(${1 - pos * SCALE}) rotate(${rot}deg)`;
        c.style.opacity = pos < VISIBLE ? String(1 - pos * 0.18) : '0';
        c.style.filter = `brightness(${1 - pos * 0.18})`;
      });
      ctl.count.textContent = `${order[0] + 1} / ${cards.length}`;
    }

    // dir: +1 sends the top card away in the forward direction (next), -1 brings the last card back (previous).
    function next() {
      const c = cards[order[0]], x = env.fwd * innerWidth * 0.7;
      IWD.sound && IWD.sound.page();
      if (IWD.medium.ok) { const r = c.getBoundingClientRect(); IWD.medium.splat(r.left + r.width / 2, r.top + r.height / 2, env.fwd * 900, -120, IWD.tone('--medium-tone').map((v) => v * 0.6), 0.3); }
      if (env.RM) { order.push(order.shift()); layout(); return; }
      c.classList.add('flung');
      c.style.transform = `translate3d(${x}px, -60px, 0) rotate(${env.fwd * 24}deg)`; c.style.opacity = '0';
      setTimeout(() => { c.classList.remove('flung'); order.push(order.shift()); layout(); }, 450);
    }
    function prev() { order.unshift(order.pop()); IWD.sound && IWD.sound.page(); layout(); }

    let drag = null;
    root.addEventListener('pointerdown', (e) => {
      const c = e.target.closest('.card'); if (!c || c !== cards[order[0]]) return;
      drag = { c, x0: e.clientX, y0: e.clientY, t: performance.now(), dx: 0 }; c.classList.add('dragging'); c.setPointerCapture(e.pointerId);
    });
    root.addEventListener('pointermove', (e) => {
      if (drag) {
        drag.dx = e.clientX - drag.x0; const dy = (e.clientY - drag.y0) * 0.3;
        drag.c.style.transform = `translate3d(${drag.dx}px, ${dy}px, 0) rotate(${drag.dx * 0.05}deg)`;
      } else if (!env.TOUCH && !env.RM) { // hover tilt: the card leans toward the pointer
        const c = cards[order[0]], r = c.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        c.style.transform = `perspective(900px) rotateY(${(px * 14).toFixed(2)}deg) rotateX(${(-py * 10).toFixed(2)}deg)`;
      }
    });
    root.addEventListener('pointerleave', () => { if (!drag) layout(); });
    const end = () => {
      if (!drag) return; const v = drag.dx / Math.max(1, performance.now() - drag.t);
      drag.c.classList.remove('dragging');
      // Fling if dragged past 110px or released faster than 0.6 px/ms in the forward direction.
      if ((drag.dx * env.fwd > 110) || (v * env.fwd > 0.6)) next(); else if ((drag.dx * env.fwd < -110) || (v * env.fwd < -0.6)) prev(); else layout();
      drag = null;
    };
    root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
    root.addEventListener('keydown', (e) => {
      const fwdKey = env.rtl ? 'ArrowLeft' : 'ArrowRight', backKey = env.rtl ? 'ArrowRight' : 'ArrowLeft';
      if (e.key === fwdKey) { next(); e.preventDefault(); } if (e.key === backKey) { prev(); e.preventDefault(); }
    });
    ctl.next.onclick = next; ctl.prev.onclick = prev;
    layout();
    return () => {};
  };
})();
