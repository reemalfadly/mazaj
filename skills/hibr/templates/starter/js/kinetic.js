// kinetic.js: typography in motion. The unit is the WORD or the LINE, never the letter:
// splitting Arabic into letters breaks the joins between them, so this file has no letter splitter.
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env, M = IWD.motion;

  // Wrap each word of a plain-text element in a span. Spaces stay real text nodes so the line wraps naturally.
  function words(el, cls = 'qw') {
    if (el._words) return el._words;
    const parts = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    parts.forEach((w, i) => {
      const s = document.createElement('span');
      s.className = cls; s.textContent = w; s.style.display = 'inline-block';
      el.appendChild(s);
      if (i < parts.length - 1) el.appendChild(document.createTextNode(' '));
    });
    return (el._words = Array.from(el.querySelectorAll('.' + cls)));
  }

  // "Reveal with focus": rise 12px + blur 8px -> sharp, 500ms enter curve, 60ms apart.
  // Reduced motion: a 120ms fade, no movement, no blur, no stagger.
  function reveal(els, o = {}) {
    const list = Array.isArray(els) ? els : [els];
    const y = o.y ?? 12, blur = o.blur ?? 8, dur = o.dur ?? M.hero, stagger = o.stagger ?? M.stagger, delay = o.delay ?? 0;
    return Promise.all(list.map((el, i) => {
      const kf = env.RM
        ? [{ opacity: 0 }, { opacity: 1 }]
        : [{ opacity: 0, transform: `translateY(${y}px)`, filter: `blur(${blur}px)` }, { opacity: 1, transform: 'none', filter: 'blur(0px)' }];
      const a = el.animate(kf, { duration: env.RM ? 120 : dur, delay: env.RM ? 0 : delay + i * stagger, easing: M.ease.enter, fill: 'both' });
      return a.finished.catch(() => {});
    }));
  }

  // Words light up as the reader scrolls through an element (pull quotes, manifesto lines).
  function scrubWords(el) {
    const ws = words(el.querySelector('p') || el);
    if (env.RM) { ws.forEach((w) => w.classList.add('in')); return () => {}; }
    const onScroll = () => {
      const r = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight * 0.85 - r.top) / (innerHeight * 0.5)));
      ws.forEach((w, i) => w.classList.toggle('in', p * (ws.length + 1) > i + 0.5));
    };
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
    return () => removeEventListener('scroll', onScroll);
  }

  // Big rows of words that drift with scroll and smear with scroll velocity (bounded, so text stays readable).
  function marquee(section) {
    const rows = IWD.$$('.k-row', section);
    rows.forEach((r) => {
      const track = r.querySelector('.k-track');
      if (track.dataset.built) return;
      const ws = track.textContent.trim().split(/\s+/);
      track.textContent = '';
      for (let k = 0; k < 3; k++) { // three copies make a seamless loop
        ws.forEach((w, i) => { const s = document.createElement('span'); s.className = i % 2 ? 'w-l' : 'w-b'; s.textContent = w; track.appendChild(s); });
        const dot = document.createElement('span'); dot.className = 'k-dot'; track.appendChild(dot);
      }
      track.dataset.built = '1';
    });
    if (env.RM) return () => {};
    let lastY = scrollY, vel = 0;
    const tracks = rows.map((r) => ({ el: r.querySelector('.k-track'), sp: +r.dataset.speed || 1, sm: 0 }));
    const tick = () => {
      const r = section.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return; // off screen: do nothing
      const y = scrollY; vel += ((y - lastY) - vel) * 0.2; lastY = y;
      const prog = 1 - (r.bottom / (innerHeight + r.height));
      tracks.forEach((t) => {
        t.sm += (vel - t.sm) * 0.12;
        const w = t.el.scrollWidth / 3;
        const x = (prog - 0.5) * w * 0.9 * t.sp * env.fwd;
        const smear = Math.max(-40, Math.min(40, t.sm * 1.4 * Math.sign(t.sp)));
        t.el.style.transform = `translate3d(${x.toFixed(1)}px,0,0) skewX(${(-smear * 0.18).toFixed(2)}deg)`;
      });
    };
    IWD.ticker.add(tick);
    return () => IWD.ticker.remove(tick);
  }

  // Count up a number (statistics). Reduced motion shows the final value at once.
  function countUp(el, to, dur = 900) {
    // Western digits by default; use 'ar-EG' here if the brief asks for Arabic-Indic digits.
    const fmt = (v) => Math.round(v).toLocaleString('en-US');
    return IWD.tween({ from: 0, to, dur, ease: IWD.ease.out3, onUpdate: (v) => (el.textContent = fmt(v)) });
  }

  IWD.kinetic = { words, reveal, scrubWords, marquee, countUp };
})();
