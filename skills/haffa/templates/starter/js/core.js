// core.js: environment, copy strings, small helpers shared by every module. Loaded right after three.js.
(function () {
  'use strict';
  const IWD = (window.IWD = window.IWD || {});
  const html = document.documentElement;
  const params = new URLSearchParams(location.search);
  const mq = (q) => matchMedia(q).matches;
  const rtl = getComputedStyle(html).direction === 'rtl';

  const env = (IWD.env = {
    // ?static forces the reduced-motion version so you can review it without changing OS settings.
    RM: mq('(prefers-reduced-motion: reduce)') || params.has('static'),
    TOUCH: mq('(pointer: coarse)'),
    phone: () => matchMedia('(max-width: 900px)').matches,
    embed: params.has('embed'),
    // ?nogl shows the Canvas 2D edge (what a browser without WebGL gets).
    noGL: params.has('nogl') || typeof window.THREE === 'undefined',
    rtl,
    fwd: rtl ? -1 : 1, // x-sign of "forward": in Arabic the next page comes from the left, in English from the right
  });
  if (env.RM) html.classList.add('rm');
  if (env.embed) html.classList.add('embed');
  if (env.noGL) html.classList.add('no-gl');
  html.style.setProperty('--fwd', String(env.fwd));
  if (typeof window.THREE === 'undefined' && !params.has('nogl')) {
    console.warn('[mockup] vendor/three.global.js not found: run  python tools/vendor.py  (every edge is drawn in Canvas 2D).');
  }

  // Copy strings from <i id="copy" data-*>, so every word the visitor reads comes from content.<lang>.json.
  const el = document.getElementById('copy');
  IWD.copy = el ? Object.assign({}, el.dataset) : {};
  // fill('Page {n} of {t}', {n: 3, t: 212})
  IWD.fill = (s, vars) => String(s || '').replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  IWD.num = (n) => { try { return Number(n).toLocaleString(IWD.copy.numLocale || undefined); } catch (e) { return String(n); } };

  IWD.comma = rtl ? '، ' : ', ';
  IWD.$ = (s, r = document) => r.querySelector(s);
  IWD.$$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  IWD.wait = (ms) => new Promise((r) => setTimeout(r, env.RM ? 0 : ms));
  IWD.clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  IWD.smooth = (a, b, v) => { const t = IWD.clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }; // smoothstep, for scroll scrubbing
  IWD.esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  IWD.ease = {
    lin: (x) => x,
    out: (x) => 1 - Math.pow(1 - x, 3),                                            // power2.out
    inOut: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),     // power2.inOut
    expo: (x) => (x === 1 ? 1 : 1 - Math.pow(2, -10 * x)),                         // expo.out
  };
  // Font stacks from css/tokens.css, for text drawn into canvases (the hidden painting, the inscription).
  const cs = getComputedStyle(html);
  IWD.font = { display: cs.getPropertyValue('--font-display').trim() || 'sans-serif', body: cs.getPropertyValue('--font-body').trim() || 'sans-serif' };

  // Words rise whole out of the gap between two pages. Never letters: Arabic letters join.
  IWD.splitWords = function (node) {
    if (!node || node.dataset.split) return;
    const parts = [];
    node.childNodes.forEach((n) => {
      if (n.nodeType === 3) n.textContent.split(/\s+/).filter(Boolean).forEach((w) => parts.push(IWD.esc(w)));
      else if (n.nodeType === 1) parts.push(n.outerHTML); // an <em> accent word stays one unit
    });
    node.innerHTML = parts.map((w, i) => `<span class="w" style="--i:${i}"><span>${w}</span></span>`).join(' ');
    node.dataset.split = '1';
  };
  // Reveal on scroll: one observer for the whole page.
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }, { threshold: 0.2, rootMargin: '0px 0px -6% 0px' });
  IWD.reveal = (root) => IWD.$$('[data-words], .rise, .edges', root).forEach((n) => {
    if (env.RM) { n.classList.add('is-in'); return; }
    n.classList.remove('is-in'); io.observe(n);
  });

  // A shared fps reading for tools/record.mjs. The edges draw only while something moves, so idle costs nothing.
  IWD.fps = 60; IWD.quality = { level: 2 };
  let frames = 0, t0 = performance.now();
  (function loop(now) { frames++; if (now - t0 >= 1000) { IWD.fps = (frames * 1000) / (now - t0); frames = 0; t0 = now; } requestAnimationFrame(loop); })(t0);

  IWD.screens = {}; // filled by book.js, reader.js, search.js, mine.js and main.js
})();
