// transition.js: the cut between screens. A vertical line of light crosses the screen in the reading direction
// like a burin, covering the old page; the screen swaps under it; a second pass re-cuts the new page into view,
// throwing a few sparks along the edge. Pure CSS clip-path: works with or without WebGL. Reduced motion: a plain swap.
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env;
  const beam = document.getElementById('beam'), line = beam.querySelector('i');
  let busy = false;

  // p: 0..100. Pass A covers from the reading start; pass B uncovers in the same direction. METAPHOR HOOK: the shape of the cut.
  function setA(p) {
    if (env.rtl) { beam.style.clipPath = `inset(0 0 0 ${100 - p}%)`; line.style.left = `calc(${100 - p}% - 1px)`; }
    else { beam.style.clipPath = `inset(0 ${100 - p}% 0 0)`; line.style.left = `calc(${p}% - 1px)`; }
    if (Math.random() < 0.5) IWD.dust.burst(innerWidth * (env.rtl ? 1 - p / 100 : p / 100), Math.random() * innerHeight, 2, 2);
  }
  function setB(p) {
    if (env.rtl) { beam.style.clipPath = `inset(0 ${p}% 0 0)`; line.style.left = `calc(${100 - p}% - 1px)`; }
    else { beam.style.clipPath = `inset(0 0 0 ${p}%)`; line.style.left = `calc(${p}% - 1px)`; }
  }

  // swap(): the caller's function that changes the screen while it is covered. 500 ms in (accelerating), 600 ms out (settling).
  IWD.transition = async function (swap) {
    if (busy) return; busy = true;
    try {
      if (env.RM) { swap(); return; }
      IWD.sound.paper();
      beam.style.visibility = 'visible';
      await IWD.tween({ from: 0, to: 100, dur: 500, ease: IWD.ease.in2, onUpdate: setA });
      swap();
      await IWD.tween({ from: 0, to: 100, dur: 600, ease: IWD.ease.out3, onUpdate: setB });
    } finally { beam.style.visibility = 'hidden'; busy = false; }
  };
})();
