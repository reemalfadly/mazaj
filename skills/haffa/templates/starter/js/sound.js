// sound.js: paper sounds synthesized in the browser (no audio files). OFF by default:
// nothing plays until the visitor presses the sound button. All four sounds are filtered noise bursts.
(function () {
  'use strict';
  let ctx = null, master = null, noise = null, on = false, lastTick = 0;

  function ac() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
      // Half a second of white noise, reused by every sound with a random start offset.
      const len = Math.ceil(ctx.sampleRate * 0.5);
      noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // One burst: noise -> filter -> fast attack (4 ms) -> exponential release.
  function burst({ dur = 0.03, freq = 3200, q = 1.2, gain = 0.08, type = 'bandpass', at = 0 }) {
    if (!on) return;
    const c = ac(), t = c.currentTime + at;
    const src = c.createBufferSource(); src.buffer = noise;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(master);
    src.start(t, Math.random() * 0.3); src.stop(t + dur + 0.02);
  }

  window.IWD.sound = {
    get on() { return on; },
    set(v) { on = !!v; if (on) ac(); },
    // One page flicking past the thumb. Rate-limited to one every 28 ms so a fast riffle stays a purr, not a roar.
    tick() {
      const now = performance.now();
      if (now - lastTick < 28) return;
      lastTick = now;
      burst({ dur: 0.025, freq: 2600 + Math.random() * 1800, q: 1.6, gain: 0.05 });
    },
    // A whole leaf turning: a long soft swish, then the small snap of the sheet landing.
    turn() { burst({ dur: 0.32, freq: 1400, q: 0.5, gain: 0.07 }); burst({ dur: 0.05, freq: 3800, q: 2, gain: 0.04, at: 0.22 }); },
    // The ownership stamp: a low thud and a dry contact click.
    stamp() { burst({ dur: 0.12, freq: 180, q: 0.7, gain: 0.35, type: 'lowpass' }); burst({ dur: 0.04, freq: 2400, q: 1, gain: 0.05, at: 0.01 }); },
    // A quiet confirmation (sound on, tab change).
    soft() { burst({ dur: 0.08, freq: 900, q: 0.8, gain: 0.04 }); },
  };
})();
