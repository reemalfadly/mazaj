// core.js: environment, one ticker for the whole page, tweens, a small timeline, adaptive quality.
// No GSAP: the timeline below covers what the approved build used GSAP for (overlapping tweens at absolute times).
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
    fwd: rtl ? -1 : 1, // x-sign of "forward": next moves left in Arabic, right in English
  });
  if (env.RM) html.classList.add('rm');
  if (env.embed) html.classList.add('embed');
  html.style.setProperty('--fwd', String(env.fwd));
  if (typeof window.THREE === 'undefined' && !params.has('nogl')) {
    console.warn('[mockup] vendor/three.global.js not found: run  python tools/vendor.py  (showing the no-WebGL version).');
  }

  IWD.D = (ms) => (env.RM ? 0 : ms);
  IWD.ease = {
    linear: (t) => t,
    in2: (t) => t * t * t,                                                                   // power2.in
    out2: (t) => 1 - Math.pow(1 - t, 3),                                                     // power2.out
    out3: (t) => 1 - Math.pow(1 - t, 4),                                                     // power3.out
    inOut2: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),              // power2.inOut (the burin)
    inOut3: (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2),          // power3.inOut (camera, card turns)
    expoOut: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),                                // arrivals of heavy objects
    backOut: (t) => { const c = 2.2, x = t - 1; return 1 + (c + 1) * x * x * x + c * x * x; }, // a seat or seal settling
  };

  // ---- One ticker. Pauses while the tab is hidden. dt is clamped so a stall never explodes a simulation.
  const subs = new Set();
  let last = 0, frames = 0, fpsT = 0;
  IWD.fps = 60;
  IWD.ticker = { add: (fn) => subs.add(fn), remove: (fn) => subs.delete(fn) };
  function loop(now) {
    requestAnimationFrame(loop);
    if (document.hidden) { last = now; return; }
    const t = now / 1000, dt = Math.min((now - (last || now)) / 1000, 1 / 20);
    last = now; frames++;
    if (t - fpsT >= 1) { IWD.fps = frames / (t - fpsT); frames = 0; fpsT = t; quality.sample(IWD.fps); if (fpsEl) fpsEl.textContent = IWD.fps.toFixed(0) + ' fps / q' + quality.level; }
    subs.forEach((fn) => fn(t, dt || 1 / 60));
  }
  requestAnimationFrame(loop);

  // ---- One number. Returns a promise. In reduced motion it jumps to the end.
  IWD.tween = function (o) {
    const { from = 0, to = 1, dur = 300, delay = 0, ease = IWD.ease.out3, onUpdate } = o;
    return new Promise((resolve) => {
      if (env.RM || dur <= 0) { onUpdate && onUpdate(to); resolve(); return; }
      let t0 = null;
      const step = (t) => {
        if (t0 === null) t0 = t + delay / 1000;
        if (t < t0) return;
        const p = Math.min(1, (t - t0) / (dur / 1000));
        onUpdate && onUpdate(from + (to - from) * ease(p));
        if (p >= 1) { IWD.ticker.remove(step); resolve(); }
      };
      IWD.ticker.add(step);
    });
  };
  IWD.wait = (ms) => new Promise((r) => setTimeout(r, env.RM ? 0 : ms));

  // ---- Timeline: tweens of object properties and calls, placed at absolute times (ms), overlapping freely.
  //   IWD.timeline().to(obj, { x: 1 }, { at: 600, dur: 2600, ease }).call(fn, 3200).play()  -> promise
  // A property's start value is read when its tween starts (like GSAP .to). kill() stops it where it is.
  IWD.timeline = function () {
    const items = []; let end = 0, step = null, done = null;
    const api = {
      to(target, props, o = {}) {
        const at = o.at || 0, dur = o.dur || 0;
        items.push({ target, props, at, dur, ease: o.ease || IWD.ease.out3, onUpdate: o.onUpdate, onStart: o.onStart, from: null });
        end = Math.max(end, at + dur); return api;
      },
      call(fn, at = 0) { items.push({ fn, at }); end = Math.max(end, at); return api; },
      play() {
        return new Promise((resolve) => {
          done = resolve;
          if (env.RM) { items.sort((a, b) => a.at - b.at).forEach((it) => run(it, Infinity)); resolve(); return; }
          let t0 = null;
          step = (t) => {
            if (t0 === null) t0 = t;
            const ms = (t - t0) * 1000;
            items.forEach((it) => run(it, ms));
            if (ms >= end) api.kill();
          };
          IWD.ticker.add(step);
        });
      },
      kill() { if (step) IWD.ticker.remove(step); step = null; if (done) { done(); done = null; } },
    };
    function run(it, ms) {
      if (it.finished || ms < it.at) return;
      if (it.fn) { it.finished = true; it.fn(); return; }
      if (!it.from) { it.from = {}; for (const k in it.props) it.from[k] = Number(it.target[k]) || 0; it.onStart && it.onStart(); }
      const p = it.dur > 0 ? Math.min(1, (ms - it.at) / it.dur) : 1, e = it.ease(p);
      for (const k in it.props) it.target[k] = it.from[k] + (it.props[k] - it.from[k]) * e;
      it.onUpdate && it.onUpdate(p);
      if (p >= 1) it.finished = true;
    }
    return api;
  };

  // ---- Adaptive quality: under 45 fps for 3 seconds steps the stage down (pixel ratio, dust count).
  const quality = (IWD.quality = {
    level: 2, low: 0, listeners: [],
    onChange(fn) { this.listeners.push(fn); },
    sample(fps) {
      if (fps < 45) this.low++; else this.low = Math.max(0, this.low - 1);
      if (this.low >= 3 && this.level > 0) { this.level--; this.low = 0; this.listeners.forEach((f) => f(this.level)); }
    },
  });

  let fpsEl = null; // ?debug shows the frame rate
  if (env.debug) {
    fpsEl = document.createElement('div');
    fpsEl.style.cssText = 'position:fixed;top:8px;inset-inline-start:8px;z-index:999;padding:4px 8px;font:12px/1 monospace;background:#000a;color:#9f9;border-radius:6px;direction:ltr';
    addEventListener('DOMContentLoaded', () => document.body.appendChild(fpsEl));
  }

  IWD.$ = (s, r = document) => r.querySelector(s);
  IWD.$$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  // The copy the scripts need lives in data-* attributes of #copy (filled with the rest of the placeholders).
  IWD.copy = (key) => { const el = document.getElementById('copy'); return (el && el.dataset[key]) || ''; };
  IWD.cssVar = (name) => getComputedStyle(html).getPropertyValue(name).trim();
})();
