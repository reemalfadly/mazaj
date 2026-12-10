// pieces.js: the authors' pieces as a tactile stack. Each card carries its own seeded ink art and its own ink tone;
// dragging the top card leaves an ink smear in that tone, flinging it splashes the ink, links inside the card still work.
// Buttons and arrow keys too. In RTL "next" is ArrowLeft and the card leaves toward the reading direction.
// (Same layout numbers as the umbrella starter's stack.js; this one adds per-card art, tone and the drag smear.)
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env;
  const hexRGB = (h) => { const n = parseInt(h.replace('#', ''), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

  IWD.pieces = function (root, ctl) {
    const cards = IWD.$$('.card', root); if (!cards.length) return () => {};
    // METAPHOR HOOK: card art. data-seed / data-tones / data-bg on each card drive the procedural rings.
    cards.forEach((c) => {
      if (c._painted) return; c._painted = true;
      const tones = (c.dataset.tones || '#2d4fd6 #101a48 #8aa6ff').split(/\s+/), bg = c.dataset.bg || '#0e1638';
      c.style.setProperty('--card-bg', bg); if (c.dataset.hi) c.style.setProperty('--card-hi', c.dataset.hi);
      c.querySelector('.card-art').style.backgroundImage = `url(${IWD.art.ringsURL(520, 340, { seed: +c.dataset.seed || 7, tones, bg, drops: 2, rings: 18 })})`;
      c._tone = hexRGB(tones[0]).map((v) => v * 1.2);
    });
    let order = cards.map((_, i) => i);
    const OFFSET = 22, SCALE = 0.055, VISIBLE = 3; // depth: 22px down, 5.5% smaller, three cards visible

    function layout() {
      order.forEach((ci, pos) => {
        const c = cards[ci];
        c.style.zIndex = String(50 - pos); c.setAttribute('aria-hidden', pos ? 'true' : 'false'); c.inert = pos !== 0;
        const rot = pos === 0 ? 0 : pos % 2 ? -4 : 3.5;
        c.style.transform = `translate3d(0, ${pos * OFFSET}px, 0) scale(${1 - pos * SCALE}) rotate(${rot}deg)`;
        c.style.opacity = pos < VISIBLE ? String(1 - pos * 0.18) : '0';
        c.style.filter = `brightness(${1 - pos * 0.18})`;
      });
      ctl.count.textContent = `${order[0] + 1} / ${cards.length}`;
    }
    function next() {
      const c = cards[order[0]];
      IWD.sound.page();
      if (IWD.medium.ok) { const r = c.getBoundingClientRect(); IWD.medium.splat(r.left + r.width / 2, r.top + r.height / 2, env.fwd * 900, -120, c._tone.map((v) => v * 0.6), 0.3); }
      if (env.RM) { order.push(order.shift()); layout(); return; }
      c.classList.add('flung');
      c.style.transform = `translate3d(${env.fwd * innerWidth * 0.7}px, -60px, 0) rotate(${env.fwd * 24}deg)`; c.style.opacity = '0';
      setTimeout(() => { c.classList.remove('flung'); order.push(order.shift()); layout(); }, 450);
    }
    function prev() { order.unshift(order.pop()); IWD.sound.page(); layout(); }

    let drag = null;
    const onDown = (e) => {
      const c = e.target.closest('.card'); if (!c || c !== cards[order[0]] || e.target.closest('a, button')) return; // links stay links
      drag = { c, x0: e.clientX, y0: e.clientY, t: performance.now(), dx: 0, lx: e.clientX, ly: e.clientY }; c.classList.add('dragging'); c.setPointerCapture(e.pointerId);
    };
    const onMove = (e) => {
      if (drag) {
        drag.dx = e.clientX - drag.x0; const dy = (e.clientY - drag.y0) * 0.3;
        drag.c.style.transform = `translate3d(${drag.dx}px, ${dy}px, 0) rotate(${drag.dx * 0.05}deg)`;
        // The card drags ink behind it, in its own tone.
        if (IWD.medium.ok && !env.RM && Math.random() < 0.4) IWD.medium.splat(e.clientX, e.clientY, (e.clientX - drag.lx) * 12, (e.clientY - drag.ly) * 12, drag.c._tone.map((v) => v * 0.3), 0.12);
        drag.lx = e.clientX; drag.ly = e.clientY;
      } else if (!env.TOUCH && !env.RM) { // hover tilt: the card leans toward the pointer
        const c = cards[order[0]], r = c.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        if (Math.abs(px) < 0.7 && Math.abs(py) < 0.7) c.style.transform = `perspective(900px) rotateY(${(px * 14).toFixed(2)}deg) rotateX(${(-py * 10).toFixed(2)}deg)`;
      }
    };
    const onLeave = () => { if (!drag) layout(); };
    const end = () => {
      if (!drag) return; const v = drag.dx / Math.max(1, performance.now() - drag.t);
      drag.c.classList.remove('dragging');
      // Fling past 110px or faster than 0.6 px/ms: forward = next, backward = previous.
      if (drag.dx * env.fwd > 110 || v * env.fwd > 0.6) next(); else if (drag.dx * env.fwd < -110 || v * env.fwd < -0.6) prev(); else layout();
      drag = null;
    };
    const onKey = (e) => {
      const fwdKey = env.rtl ? 'ArrowLeft' : 'ArrowRight', backKey = env.rtl ? 'ArrowRight' : 'ArrowLeft';
      if (e.key === fwdKey) { next(); e.preventDefault(); } if (e.key === backKey) { prev(); e.preventDefault(); }
    };
    root.addEventListener('pointerdown', onDown); root.addEventListener('pointermove', onMove); root.addEventListener('pointerleave', onLeave);
    root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end); root.addEventListener('keydown', onKey);
    ctl.next.onclick = next; ctl.prev.onclick = prev;
    layout();
    return () => {
      root.removeEventListener('pointerdown', onDown); root.removeEventListener('pointermove', onMove); root.removeEventListener('pointerleave', onLeave);
      root.removeEventListener('pointerup', end); root.removeEventListener('pointercancel', end); root.removeEventListener('keydown', onKey);
    };
  };
})();
