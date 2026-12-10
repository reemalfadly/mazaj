// sound.js: paper and metal, synthesized in the browser (no audio files). OFF by default.
// It starts only after the visitor presses the sound button; nothing ever autoplays.
// A short convolution "hall" (decaying noise impulse) is what makes small sounds feel expensive.
(function () {
  'use strict';
  let ctx = null, out = null, verb = null, on = false;
  function ac() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      out = ctx.createGain(); out.gain.value = 0.55; out.connect(ctx.destination);
      // A small hall: 2.2 s of noise with a cubic decay as the impulse response. Tune: length (room size), gain (wetness).
      verb = ctx.createConvolver();
      const len = ctx.sampleRate * 2.2, b = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
      verb.buffer = b; const vg = ctx.createGain(); vg.gain.value = 0.28; verb.connect(vg).connect(out);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const noise = (d) => { const c = ac(), b = c.createBuffer(1, Math.ceil(c.sampleRate * d), c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; const s = c.createBufferSource(); s.buffer = b; return s; };
  const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  const wet = (n) => { n.connect(out); n.connect(verb); return n; };

  window.IWD.sound = {
    get on() { return on; },
    set(v) { on = !!v; if (on) ac(); },
    // Wax pressed: a low thump falling 120 -> 48 Hz, plus a soft low-passed puff.  METAPHOR HOOK: the "arrival" sound
    seal() {
      if (!on) return; const c = ac(), t = c.currentTime;
      const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.25);
      env(g, t, 0.01, 0.9, 0.4); o.connect(g); wet(g); o.start(t); o.stop(t + 0.5);
      const n = noise(0.35), lp = c.createBiquadFilter(), ng = c.createGain(); lp.type = 'lowpass'; lp.frequency.value = 900; env(ng, t, 0.005, 0.35, 0.25); n.connect(lp).connect(ng); wet(ng); n.start(t);
    },
    // Wax cracking: five tiny band-passed clicks 35 ms apart at random pitches.
    crack() {
      if (!on) return; const c = ac(), t = c.currentTime;
      for (let i = 0; i < 5; i++) { const n = noise(0.05), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.frequency.value = 1800 + Math.random() * 2500; f.Q.value = 2; env(g, t + i * 0.035, 0.002, 0.3, 0.04); n.connect(f).connect(g); wet(g); n.start(t + i * 0.035); }
    },
    // Paper: band-passed noise sweeping 700 -> 2600 Hz (the letter rising, the card turning, a screen change).
    paper() {
      if (!on) return; const c = ac(), t = c.currentTime, n = noise(0.9), f = c.createBiquadFilter(), g = c.createGain();
      f.type = 'bandpass'; f.Q.value = 0.7; f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(2600, t + 0.5);
      env(g, t, 0.12, 0.22, 0.7); n.connect(f).connect(g); wet(g); n.start(t);
    },
    // A detent on the dial: a 2.6 kHz square blip through a high-pass, 25 ms, dry (no hall: it is close to the ear).
    tick() {
      if (!on) return; const c = ac(), t = c.currentTime, o = c.createOscillator(), g = c.createGain(), hp = c.createBiquadFilter();
      o.type = 'square'; o.frequency.value = 2600; hp.type = 'highpass'; hp.frequency.value = 1800; env(g, t, 0.001, 0.05, 0.025);
      o.connect(hp).connect(g); g.connect(out); o.start(t); o.stop(t + 0.04);
    },
    // A refused detent (a taken seat): two low, damped knocks.
    thud() {
      if (!on) return; const c = ac(), t = c.currentTime;
      [0, 0.09].forEach((d) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(190, t + d); o.frequency.exponentialRampToValueAtTime(90, t + d + 0.08); env(g, t + d, 0.004, 0.18, 0.09); o.connect(g).connect(out); o.start(t + d); o.stop(t + d + 0.12); });
    },
    // The burin: very high band-passed noise with a 23 Hz tremor (the tool chattering on metal).
    sizzle(d = 1.2) {
      if (!on) return; const c = ac(), t = c.currentTime, n = noise(d), f = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
      f.type = 'bandpass'; f.frequency.value = 5200; f.Q.value = 1.4;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.08); g.gain.setValueAtTime(0.07, t + d - 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      lfo.frequency.value = 23; lg.gain.value = 0.03; lfo.connect(lg).connect(g.gain); n.connect(f).connect(g); g.connect(out); n.start(t); lfo.start(t); lfo.stop(t + d);
    },
    // The light sweep / admission: a D-major add9 spread over 450 ms, slow swell, 4 s tail in the hall.
    shimmer() {
      if (!on) return; const c = ac(), t = c.currentTime;
      [587.3, 740, 880, 1108.7, 1318.5].forEach((fr, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = fr; g.gain.setValueAtTime(0.0001, t + i * 0.09); g.gain.exponentialRampToValueAtTime(0.06, t + i * 0.09 + 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 4); o.connect(g); wet(g); o.start(t + i * 0.09); o.stop(t + 4.2); });
    },
    // The room powering up before the ceremony: 55 + 82.4 Hz (A1 + E2) swelling and fading.
    hum(d = 3) {
      if (!on) return; const c = ac(), t = c.currentTime;
      [55, 82.4].forEach((fr) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = fr; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + d * 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); wet(g); o.start(t); o.stop(t + d + 0.1); });
    },
  };
})();
