// riffle.js: the screen transition. Sixteen page strips sweep across the screen in the reading direction
// (left to right in Arabic, right to left in English), the screen swaps under them, and they sweep on out.
// Each strip ticks as it passes, so with sound on the cut is heard as a riffle of paper.
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env, $$ = IWD.$$;
  const el = document.getElementById('riffle');
  const STRIPS = 16;          // METAPHOR HOOK: more strips = finer paper, more draw calls
  const STAG = 18, IN = 380, OUT = 420;
  el.innerHTML = Array.from({ length: STRIPS }, () => '<i></i>').join('');
  let busy = false;

  IWD.riffle = async function (swap) {
    if (env.RM || busy) { swap(); return; }
    busy = true;
    const strips = $$('i', el), ease = 'cubic-bezier(.65,0,.35,1)';
    // Strips enter from the side the next page comes from (left in RTL, right in LTR) and leave on the other.
    const from = `translateX(${102 * env.fwd}%)`, mid = 'translateX(0)', to = `translateX(${-102 * env.fwd}%)`;
    const ins = strips.map((s, i) => s.animate([{ transform: from }, { transform: mid }], { duration: IN, delay: i * STAG, easing: ease, fill: 'forwards' }));
    strips.forEach((_, i) => setTimeout(() => IWD.sound.tick(), i * STAG));
    await Promise.all(ins.map((a) => a.finished));
    swap();
    scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 40));
    const outs = strips.map((s, i) => s.animate([{ transform: mid }, { transform: to }], { duration: OUT, delay: i * STAG, easing: ease, fill: 'forwards' }));
    await Promise.all(outs.map((a) => a.finished));
    outs.forEach((a) => a.cancel()); ins.forEach((a) => a.cancel());
    busy = false;
  };
  Object.defineProperty(IWD.riffle, 'busy', { get: () => busy });
})();
