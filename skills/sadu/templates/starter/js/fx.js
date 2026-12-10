// fx.js: small motion helpers on the Web Animations API, so the starter needs no animation library.
// Every helper is reduced-motion aware: in RM (or ?static) it jumps to the end state at once.
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env;
  const arr = (t) => (!t ? [] : typeof t === 'string' ? IWD.$$(t) : t.length != null && !t.tagName ? Array.from(t) : [t]);

  // CSS easing strings with the GSAP names they stand in for.
  IWD.E = {
    expoOut: 'cubic-bezier(0.16, 1, 0.3, 1)',      // expo.out: count-ups, card settles, entries
    p3out: 'cubic-bezier(0.22, 1, 0.36, 1)',       // power3.out
    p3in: 'cubic-bezier(0.55, 0.055, 0.675, 0.19)', // power3.in: things leaving
    p4in: 'cubic-bezier(0.5, 0, 0.75, 0)',          // power4.in: the stamp falling
    p2inOut: 'cubic-bezier(0.45, 0, 0.55, 1)',      // power2.inOut: the weft crossing, the band unrolling
    backOut: 'cubic-bezier(0.34, 1.56, 0.64, 1)',   // back.out: a capsule slotting into its socket
    standard: 'cubic-bezier(0.2, 0, 0, 1)',
  };
  IWD.ease.expoOut = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

  // enter(targets, from, to, opts): animate each element from `from` to `to`, where `to` is the element's
  // own CSS state (so nothing is left "filled" afterwards). from/to may be functions of (i, el).
  IWD.enter = function (targets, from, to, o = {}) {
    const els = arr(targets);
    if (env.RM || !els.length) return Promise.resolve();
    const { dur = 550, delay = 0, stagger = 0, ease = IWD.E.expoOut } = o;
    return Promise.all(els.map((el, i) => {
      const f = typeof from === 'function' ? from(i, el) : from, t = typeof to === 'function' ? to(i, el) : to;
      return el.animate([f, t], { duration: dur, delay: delay + i * stagger, easing: ease, fill: 'backwards' }).finished.catch(() => {});
    }));
  };

  // anim(el, keyframes, opts): one Web Animation that keeps its last frame (fill forwards) until cancelled.
  IWD.anim = function (el, frames, o = {}) {
    if (!el) return Promise.resolve();
    const a = el.animate(frames, { duration: env.RM ? 0 : (o.dur || 400), delay: env.RM ? 0 : (o.delay || 0), easing: o.ease || IWD.E.standard, fill: o.fill || 'forwards', iterations: o.iterations || 1, direction: o.direction || 'normal' });
    el._anims = (el._anims || []).concat(a);
    return a.finished.catch(() => {});
  };
  IWD.clearAnims = (el) => { (el._anims || []).forEach((a) => a.cancel()); el._anims = []; };

  // Count-up for every .count[data-to] inside root (expo.out, 1.5 s, staggered). Numbers stay Latin digits.
  IWD.countUp = function (root, delay = 0) {
    IWD.$$('.count', root).forEach((el, i) => {
      const to = +el.dataset.to, dec = +(el.dataset.dec || 0);
      const f = (v) => v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
      if (env.RM) { el.textContent = f(to); return; }
      el.textContent = f(0);
      IWD.tween({ from: 0, to, dur: 1500, delay: delay + i * 80, ease: IWD.ease.expoOut, onUpdate: (v) => (el.textContent = f(v)) });
    });
  };

  // Split an element's text into whole-word spans (never letters: Arabic letters join).
  IWD.words = function (el) {
    if (el._w) return el._w;
    const walk = (n) => Array.from(n.childNodes).forEach((ch) => {
      if (ch.nodeType !== 3) return walk(ch);
      const frag = document.createDocumentFragment();
      ch.textContent.split(/(\s+)/).forEach((t) => {
        if (!t) return;
        if (/^\s+$/.test(t)) frag.appendChild(document.createTextNode(t));
        else { const s = document.createElement('span'); s.className = 'w'; s.textContent = t; frag.appendChild(s); }
      });
      ch.replaceWith(frag);
    });
    walk(el);
    return (el._w = IWD.$$('.w', el));
  };

  // The elastic pill: leading edge 360 ms power3.out, trailing edge 550 ms power3.inOut.
  // Works vertically (desktop rail) and horizontally (segmented controls, phone rail).
  IWD.pill = function (box, target, { instant = false, vertical = false } = {}) {
    const ind = box && box.querySelector(':scope > .seg-ind, :scope > .rail-ind'); if (!ind || !target) return;
    const br = box.getBoundingClientRect(), tr = target.getBoundingClientRect();
    const a = vertical ? tr.top - br.top : tr.left - br.left + box.scrollLeft, b = a + (vertical ? tr.height : tr.width);
    const st = ind._st || (ind._st = { a, b, id: 0 });
    const apply = () => {
      if (vertical) { ind.style.top = st.a + 'px'; ind.style.height = st.b - st.a + 'px'; ind.style.left = ''; ind.style.width = ''; ind.style.right = ''; ind.style.insetInlineStart = ''; }
      else {
        ind.style.left = st.a + 'px'; ind.style.width = st.b - st.a + 'px'; ind.style.right = 'auto'; ind.style.insetInlineStart = 'auto';
        if (ind.classList.contains('rail-ind')) { ind.style.top = tr.top - br.top + 'px'; ind.style.height = tr.height + 'px'; }
      }
    };
    if (vertical !== ind._vert) { ind._vert = vertical; instant = true; }
    if (instant || env.RM) { st.a = a; st.b = b; apply(); return; }
    const id = ++st.id, grow = a > st.a; // moving toward the far edge: that edge leads
    const a0 = st.a, b0 = st.b;
    IWD.tween({ from: a0, to: a, dur: grow ? 550 : 360, ease: grow ? IWD.ease.inOut3 : IWD.ease.out3, onUpdate: (v) => { if (id === st.id) { st.a = v; apply(); } } });
    IWD.tween({ from: b0, to: b, dur: grow ? 360 : 550, ease: grow ? IWD.ease.out3 : IWD.ease.inOut3, onUpdate: (v) => { if (id === st.id) { st.b = v; apply(); } } });
  };

  // Tiny HTML escaper for sample data written with innerHTML.
  IWD.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // "{title} was approved" style templates from js/data.js.
  IWD.fmt = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m));
})();
