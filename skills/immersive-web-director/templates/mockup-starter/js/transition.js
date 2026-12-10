// transition.js: the cinematic cut between screens. A blot of the medium grows from the click point,
// covers the screen, the screen swaps underneath, and the blot shrinks away toward the reading position.
// Pure CSS mask + one procedurally drawn shape: works with or without WebGL. Reduced motion: a plain swap.
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env;

  // An organic blot: a circle with layered sine wobble, plus a few satellite droplets. METAPHOR HOOK: change the shape.
  const blob = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.translate(256, 256);
    const N = 200; g.beginPath();
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2, r = 190 + Math.sin(a * 3) * 10 + Math.sin(a * 7 + 1) * 8 + Math.sin(a * 13 + 2) * 5 + Math.sin(a * 23) * 3;
      i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.fill();
    for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, d = 200 + Math.random() * 46, s = 2 + Math.random() * 9; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, s, 0, 7); g.fill(); }
    return `url(${c.toDataURL()})`;
  })();
  const wipe = document.getElementById('wipe'), rim = wipe.querySelector('.wipe-rim'), core = wipe.querySelector('.wipe-core');
  [rim, core].forEach((d) => { d.style.webkitMaskImage = d.style.maskImage = blob; });
  function set(x, y, s) {
    for (const [d, k] of [[rim, 1.12], [core, 1]]) { // the rim is 12% larger: a lighter edge leads the flood
      const z = s * k, pos = `${x - z / 2}px ${y - z / 2}px`, sz = `${z}px ${z}px`;
      d.style.webkitMaskPosition = d.style.maskPosition = pos; d.style.webkitMaskSize = d.style.maskSize = sz;
    }
  }

  let busy = false;
  // swap(): the caller's function that changes the screen while it is covered.
  IWD.transition = async function (swap, at) {
    if (busy) return; busy = true;
    try {
      if (env.RM) { swap(); return; }
      const x = at ? at.x : innerWidth / 2, y = at ? at.y : innerHeight / 2;
      IWD.sound && IWD.sound.page();
      if (IWD.medium.ok) IWD.medium.burst(x, y, IWD.tone('--medium-tone'), 10, 700, 0.1);
      const S = Math.hypot(innerWidth, innerHeight) * 2.9;
      wipe.style.visibility = 'visible';
      await IWD.tween({ from: 0, to: S, dur: 620, ease: IWD.ease.in2, onUpdate: (s) => set(x, y, s) });   // cover: accelerate in
      swap();
      await IWD.wait(60);
      await IWD.tween({ from: S, to: 0, dur: 850, ease: IWD.ease.out3, onUpdate: (s) => set(innerWidth / 2, innerHeight * 0.45, s) }); // reveal: settle out
      wipe.style.visibility = 'hidden';
    } finally { busy = false; }
  };
})();
