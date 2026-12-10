// sound.js: every sound is synthesized in the browser (no audio files). OFF by default.
// It starts only after the visitor presses the sound button; nothing ever autoplays.
(function () {
  'use strict';
  let ctx = null, master = null, on = false;
  function ac() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function noise(dur) {
    const c = ac(), b = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(); s.buffer = b; return s;
  }
  const env = (g, t, peak, attack, release) => {
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + release);
  };
  window.IWD.sound = {
    get on() { return on; },
    set(v) { on = !!v; if (on) ac(); },
    // A drop landing: falling sine + soft low noise. METAPHOR HOOK: retune for your medium.
    drop() {
      if (!on) return; const c = ac(), t = c.currentTime;
      const o = c.createOscillator(), g = c.createGain(); o.type = 'sine';
      o.frequency.setValueAtTime(880, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.18);
      env(g, t, 0.5, 0.01, 0.35); o.connect(g).connect(master); o.start(t); o.stop(t + 0.4);
      const n = noise(0.6), f = c.createBiquadFilter(), ng = c.createGain(); f.type = 'lowpass'; f.frequency.value = 700;
      env(ng, t + 0.05, 0.12, 0.01, 0.6); n.connect(f).connect(ng).connect(master); n.start(t + 0.05);
    },
    // A page turning: band-passed noise sweeping up then down.
    page() {
      if (!on) return; const c = ac(), t = c.currentTime, n = noise(0.7), f = c.createBiquadFilter(), g = c.createGain();
      f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(3200, t + 0.35); f.frequency.exponentialRampToValueAtTime(600, t + 0.65);
      env(g, t, 0.32, 0.12, 0.68); n.connect(f).connect(g).connect(master); n.start(t);
    },
    // A tiny tick for selections.
    tick() {
      if (!on) return; const c = ac(), t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = 1900;
      env(g, t, 0.05, 0.005, 0.05); o.connect(g).connect(master); o.start(t); o.stop(t + 0.06);
    },
    // The ceremony chord: C5, G5, C6, 120ms apart.
    chime() {
      if (!on) return; const c = ac(), t = c.currentTime;
      [523.25, 783.99, 1046.5].forEach((fr, i) => {
        const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = fr;
        env(g, t + i * 0.12, 0.18, 0.02, 1.6); o.connect(g).connect(master); o.start(t + i * 0.12); o.stop(t + i * 0.12 + 1.7);
      });
    },
  };
})();
