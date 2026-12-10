// ink-sound.js: the one sound ink adds to the shared set in sound.js (drop, page, tick, chime): a pen nib scratching.
// Synthesized, off by default like the rest: it plays only after the visitor turned sound on.
(function () {
  'use strict';
  const S = window.IWD.sound;
  let ctx = null;
  // A very short band of high noise, a slightly different pitch each time so repeats never sound mechanical.
  S.scratch = function () {
    if (!S.on) return;
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime, len = Math.ceil(ctx.sampleRate * 0.09), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    n.buffer = b; f.type = 'highpass'; f.frequency.value = 2600 + Math.random() * 1800;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.035, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    n.connect(f).connect(g).connect(ctx.destination); n.start(t);
  };
})();
