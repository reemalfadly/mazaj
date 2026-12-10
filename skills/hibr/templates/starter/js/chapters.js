// chapters.js: scroll storytelling in numbered chapters, and the ink takes each chapter's tint.
// The section is tall (330vh) with a sticky stage; progress through it picks the chapter. The number column rolls
// (CSS, 900ms expo in-out), incoming lines rise out of blur, outgoing lines leave faster, and two splats of the new
// tone bloom behind the text. Leaving the section gives the ink back its own tone.
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env;

  IWD.chapters = function (section) {
    const chs = IWD.$$('.ch', section), dots = IWD.$$('.ch-dots li', section), num = section.querySelector('.ch-num');
    if (!chs.length) return () => {};
    const med = IWD.medium, base = () => IWD.tone('--medium-tone');
    if (env.RM || env.noGL) return () => {}; // the static layout is pure CSS (html.rm / html.no-gl)
    let idx = -1, inside = false;

    function setCh(i, instant) {
      if (i === idx) return; const prev = idx; idx = i; const dir = prev < i ? 1 : -1;
      num.style.setProperty('--ch', String(i));
      dots.forEach((d, k) => d.classList.toggle('on', k === i));
      chs.forEach((c, k) => {
        const kids = Array.from(c.children);
        kids.forEach((el, j) => {
          el.getAnimations().forEach((a) => a.cancel());
          if (k === i) el.animate([{ opacity: 0, transform: `translateY(${40 * dir}px)`, filter: 'blur(12px)' }, { opacity: 1, transform: 'none', filter: 'blur(0px)' }],
            { duration: instant ? 0 : 800, delay: instant ? 0 : j * 70, easing: 'cubic-bezier(0.165, 0.84, 0.44, 1)', fill: 'both' });
          else if (k === prev) el.animate([{ opacity: 1, transform: 'none', filter: 'blur(0px)' }, { opacity: 0, transform: `translateY(${-30 * dir}px)`, filter: 'blur(8px)' }],
            { duration: instant ? 0 : 350, easing: 'cubic-bezier(0.55, 0.055, 0.675, 0.19)', fill: 'both' });
        });
        c.inert = k !== i; c.setAttribute('aria-hidden', k === i ? 'false' : 'true');
      });
      // METAPHOR HOOK: the ink takes the chapter's tint (--ch-tone on each .ch).
      if (med.ok) {
        const tone = IWD.tone('--ch-tone', chs[i]); med.S.tone = tone;
        if (!instant) {
          const side = env.rtl ? 0.3 : 0.7; // bloom on the side opposite the text
          med.splat(innerWidth * side, innerHeight * 0.5, -400 * env.fwd, -200, tone.map((v) => v * 1.4), 0.4);
          med.splat(innerWidth * (side + 0.12 * env.fwd), innerHeight * 0.62, 300 * env.fwd, 160, tone.map((v) => v * 0.9), 0.3);
          IWD.sound.scratch();
        }
      }
    }
    setCh(0, true);
    const onScroll = () => {
      const r = section.getBoundingClientRect(), span = r.height - innerHeight;
      const now = r.top <= 0 && r.bottom >= innerHeight * 0.5;
      if (now) setCh(Math.min(chs.length - 1, Math.floor((Math.min(1, Math.max(0, -r.top / span)) * chs.length) * 0.999)));
      if (inside && !now && med.ok) med.S.tone = base(); // give the ink its own tone back
      inside = now;
    };
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
    return () => { removeEventListener('scroll', onScroll); if (med.ok) med.S.tone = base(); };
  };
})();
