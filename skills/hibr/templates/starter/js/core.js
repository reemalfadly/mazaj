// core.js: environment, motion tokens, one ticker for the whole page, tweens, adaptive quality.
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
    small: () => innerWidth < 760,
    embed: params.has('embed'),
    debug: params.has('debug'),
    noGL: params.has('nogl') || typeof window.THREE === 'undefined',
    rtl,
    fwd: rtl ? -1 : 1, // x-sign of "forward" motion: next moves left in Arabic, right in English
  });
  if (env.RM) html.classList.add('rm');
  if (env.embed) html.classList.add('embed');
  html.style.setProperty('--fwd', String(env.fwd));
  if (typeof window.THREE === 'undefined' && !params.has('nogl')) {
    console.warn('[mockup] vendor/three.global.js not found: run  python tools/vendor.py  (showing the no-WebGL version).');
  }

  // Motion tokens mirrored from css/tokens.css (ms).
  const css = getComputedStyle(html);
  IWD.motion = {
    instant: 80, fast: 120, base: 200, slow: 320, hero: 500, stagger: 60,
    ease: {
      standard: 'cubic-bezier(0.2, 0, 0, 1)',
      enter: 'cubic-bezier(0.05, 0.7, 0.1, 1)',
      exit: 'cubic-bezier(0.3, 0, 0.8, 0.15)',
      spring: css.getPropertyValue('--ease-spring').trim() || 'cubic-bezier(0.2, 0, 0, 1)',
      bounce: css.getPropertyValue('--ease-bounce').trim() || 'cubic-bezier(0.2, 0, 0, 1)',
    },
  };
  // Duration helper: zero in reduced motion.
  IWD.D = (ms) => (env.RM ? 0 : ms);

  // Easing functions for JS tweens (names follow the GSAP family they approximate).
  IWD.ease = {
    linear: (t) => t,
    in2: (t) => t * t * t,                                   // power2.in
    out2: (t) => 1 - Math.pow(1 - t, 3),                     // power2.out
    out3: (t) => 1 - Math.pow(1 - t, 4),                     // power3.out
    inOut3: (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2), // power3.inOut
    inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    expoInOut: (t) => (t === 0 ? 0 : t === 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2),
  };

  // ---- One ticker. Pauses while the tab is hidden. dt is clamped so a stall never explodes a simulation.
  const subs = new Set();
  let last = 0, frames = 0, fpsT = 0;
  IWD.fps = 60;
  IWD.ticker = { add: (fn) => subs.add(fn), remove: (fn) => subs.delete(fn) };
  function loop(now) {
    requestAnimationFrame(loop);
    if (document.hidden) { last = now; return; }
    const t = now / 1000;
    const dt = Math.min((now - (last || now)) / 1000, 1 / 30);
    last = now;
    frames++;
    if (t - fpsT >= 1) { IWD.fps = frames / (t - fpsT); frames = 0; fpsT = t; quality.sample(IWD.fps); if (fpsEl) fpsEl.textContent = IWD.fps.toFixed(0) + ' fps / q' + quality.level; }
    subs.forEach((fn) => fn(t, dt || 1 / 60));
  }
  requestAnimationFrame(loop);

  // ---- Tween numbers on the shared ticker. Returns a promise. In reduced motion it jumps to the end.
  IWD.tween = function (o) {
    const { from = 0, to = 1, dur = 300, delay = 0, ease = IWD.ease.out3, onUpdate } = o;
    return new Promise((resolve) => {
      if (env.RM || dur <= 0) { onUpdate && onUpdate(to); resolve(); return; }
      let t0 = null;
      const step = (t) => {
        if (t0 === null) t0 = t + delay / 1000;
        const p = Math.min(1, Math.max(0, (t - t0) / (dur / 1000)));
        if (t < t0) return;
        onUpdate && onUpdate(from + (to - from) * ease(p));
        if (p >= 1) { IWD.ticker.remove(step); resolve(); }
      };
      IWD.ticker.add(step);
    });
  };
  IWD.wait = (ms) => new Promise((r) => setTimeout(r, env.RM ? 0 : ms));

  // ---- Adaptive quality: if the page holds under 45 fps for 3 seconds, step the medium down.
  const quality = (IWD.quality = {
    level: 2, // 2 full, 1 reduced, 0 minimal
    low: 0,
    listeners: [],
    onChange(fn) { this.listeners.push(fn); },
    sample(fps) {
      if (fps < 45) this.low++; else this.low = Math.max(0, this.low - 1);
      if (this.low >= 3 && this.level > 0) { this.level--; this.low = 0; this.listeners.forEach((f) => f(this.level)); }
    },
  });

  // Debug overlay: add ?debug to the address.
  let fpsEl = null;
  if (env.debug) {
    fpsEl = document.createElement('div');
    fpsEl.style.cssText = 'position:fixed;top:8px;inset-inline-start:8px;z-index:999;padding:4px 8px;font:12px/1 monospace;background:#000a;color:#9f9;border-radius:6px;direction:ltr';
    addEventListener('DOMContentLoaded', () => document.body.appendChild(fpsEl));
  }

  IWD.$ = (s, r = document) => r.querySelector(s);
  IWD.$$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  // Read a "r g b" token (0..1 floats) from CSS for the WebGL layer.
  IWD.tone = (name, el = document.body) => getComputedStyle(el).getPropertyValue(name).trim().split(/\s+/).map(Number);
})();
