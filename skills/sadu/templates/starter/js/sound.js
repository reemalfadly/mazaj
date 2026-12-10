// sound.js: the loom's sounds, all synthesized in the browser (no audio files). OFF by default.
// Nothing plays until the visitor presses the sound button. Keep every sound short and low: this is a work tool.
(function () {
  'use strict';
  let ctx = null, master = null, on = false;
  function ac() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.45; master.connect(ctx.destination);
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
  function tone(type, f0, f1, t, peak, rel) {
    const c = ac(), o = c.createOscillator(), g = c.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + rel * 0.6);
    env(g, t, peak, 0.004, rel); o.connect(g).connect(master); o.start(t); o.stop(t + rel + 0.05);
  }
  window.IWD.sound = {
    get on() { return on; },
    set(v) { on = !!v; if (on) ac(); },
    // The shuttle passing between two warp threads: a dry wooden clack. METAPHOR HOOK: retune per product.
    shuttle() {
      if (!on) return; const c = ac(), t = c.currentTime, n = noise(0.08), f = c.createBiquadFilter(), g = c.createGain();
      f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 6; env(g, t, 0.18, 0.002, 0.07); n.connect(f).connect(g).connect(master); n.start(t);
      tone('triangle', 420, 300, t, 0.06, 0.08);
    },
    // The beater pressing a new weft row into the fabric: a soft low thud.
    beat() { if (!on) return; const t = ac().currentTime; tone('sine', 110, 55, t, 0.35, 0.22); },
    // The stamp hitting the card: thud + paper slap.
    stamp() {
      if (!on) return; const c = ac(), t = c.currentTime; tone('sine', 150, 60, t, 0.5, 0.25);
      const n = noise(0.15), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.frequency.value = 1400;
      env(g, t, 0.22, 0.002, 0.12); n.connect(f).connect(g).connect(master); n.start(t);
    },
    // Approval: two warm notes, a fifth apart (only for "approved", never for reject).
    chime() {
      if (!on) return; const t = ac().currentTime + 0.12;
      [659.25, 987.77].forEach((fr, i) => tone('sine', fr, 0, t + i * 0.09, 0.12, 0.9));
    },
    // Toggles, palette moves, a capsule clicking into place.
    tick() { if (!on) return; tone('triangle', 1900, 0, ac().currentTime, 0.05, 0.05); },
  };
})();
