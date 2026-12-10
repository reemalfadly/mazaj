// loom2d.js: the loom drawn flat on a 2D canvas. It is the no-WebGL version and the still for reduced
// motion, so it is designed, not left over: vertical warp threads with small knots, weft rows with a
// Sadu diamond motif, and shuttles that cross between lanes.
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env;
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

  class Loom2D {
    constructor(canvas, { reduced = false, onEvent } = {}) {
      const D = IWD.data;
      this.lanes = D.lanes.map((l) => l.k); this.core = (D.lanes.find((l) => l.core) || {}).k; this.paths = D.paths;
      this.c = canvas; this.g = canvas.getContext('2d'); this.reduced = reduced; this.onEvent = onEvent;
      this.rows = []; this.shuttles = []; this.t = 0; this.spawn = 0; this.focus = null;
      this.resize();
      // Start with a full morning of fabric already woven.
      for (let i = 0; i < 26; i++) this.addRow(this.paths[(i * 7 + 3) % this.paths.length], true);
    }
    resize() {
      const r = this.c.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2);
      this.w = r.width; this.h = r.height; this.c.width = Math.max(1, r.width * k); this.c.height = Math.max(1, r.height * k); this.g.setTransform(k, 0, 0, k, 0, 0);
      this.narrow = this.w < 560; // phones: labels sit on two staggered rows
      this.top = this.narrow ? 84 : 64; this.rowH = Math.max(14, Math.min(20, this.h / 30));
      if (this.reduced) this.draw();
    }
    // Lane i sits at the reading start (right in RTL, left in LTR) and runs toward the end.
    x(lane) {
      const i = this.lanes.indexOf(lane), n = this.lanes.length, pad = Math.min(70, this.w * 0.07), step = (this.w - pad * 2) / (n - 1);
      return env.rtl ? this.w - pad - i * step : pad + i * step;
    }
    addRow(p, done) {
      this.rows.unshift({ p, age: done ? 1 : 0 });
      if (this.rows.length > 60) this.rows.pop();
    }
    setFocus(l) { this.focus = l; if (this.reduced) this.draw(); }
    tick(dt) {
      this.t += dt;
      if (!this.reduced) {
        this.spawn -= dt;
        if (this.spawn <= 0) { this.shuttles.push({ p: this.paths[(Math.random() * this.paths.length) | 0], hop: 0, k: 0 }); this.spawn = 1.6 + Math.random() * 1.4; }
        for (const s of this.shuttles) {
          s.k += dt * 1.15;
          if (s.k >= 1) {
            s.k = 0; s.hop++; IWD.sound.shuttle();
            if (s.hop >= s.p.hops.length - 1) { s.done = true; this.addRow(s.p); IWD.sound.beat(); this.onEvent && this.onEvent(s.p); }
          }
        }
        this.shuttles = this.shuttles.filter((s) => !s.done);
        for (const r of this.rows) r.age = Math.min(1, r.age + dt * 1.6);
      }
      this.draw();
    }
    draw() {
      const g = this.g, w = this.w, h = this.h, top = this.top, rh = this.rowH, bg = css('--surface'), faint = css('--line'), warp = css('--warp');
      g.clearRect(0, 0, w, h);
      // Warp threads: one per party, with small knots so they read as fibre, not as grid lines.
      for (const l of this.lanes) {
        const x = this.x(l), on = !this.focus || this.focus === l, core = l === this.core;
        g.strokeStyle = core ? css('--accent') : on ? warp : faint; g.lineWidth = core ? 3 : 1.5;
        g.beginPath(); g.moveTo(x, top); g.lineTo(x, h - 8); g.stroke();
        g.fillStyle = g.strokeStyle;
        for (let y = top + 10; y < h; y += rh) g.fillRect(x - (core ? 2.5 : 1.5), y, core ? 5 : 3, 2);
      }
      // Weft: one row per finished event, newest on top. METAPHOR HOOK: the motif inside each row.
      let y = top + 22 + rh * 1.2;
      for (const r of this.rows) {
        if (y > h) break;
        const p = r.p, col = css('--t-' + p.c), xs = p.hops.map((hp) => this.x(hp));
        const a = env.rtl ? Math.max(...xs) : Math.min(...xs), b = env.rtl ? Math.min(...xs) : Math.max(...xs), dir = env.rtl ? -1 : 1;
        const on = !this.focus || p.hops.includes(this.focus), len = Math.abs(b - a) * r.age;
        g.globalAlpha = (on ? 0.95 : 0.12) * (0.25 + 0.75 * r.age);
        g.fillStyle = col; g.fillRect(dir > 0 ? a : a - len, y - 3, len, 6);
        g.fillStyle = bg; // small Sadu diamonds cut into the band
        for (let d = 8; d < len - 6; d += 12) { const xx = a + dir * d; g.beginPath(); g.moveTo(xx, y - 3); g.lineTo(xx + 4, y); g.lineTo(xx, y + 3); g.lineTo(xx - 4, y); g.closePath(); g.fill(); }
        g.fillStyle = col; for (const xx of xs) { g.beginPath(); g.arc(xx, y, 4.2, 0, 7); g.fill(); }
        y += rh;
      }
      g.globalAlpha = 1;
      // Shuttles: a lozenge with a bright eye, easing between two lanes and dragging its thread behind.
      const sy = top + 20, eye = css('--text');
      for (const s of this.shuttles) {
        const a = this.x(s.p.hops[s.hop]), b = this.x(s.p.hops[s.hop + 1]), e = s.k < 0.5 ? 2 * s.k * s.k : 1 - Math.pow(-2 * s.k + 2, 2) / 2;
        const x = a + (b - a) * e, col = css('--t-' + s.p.c), on = !this.focus || s.p.hops.includes(this.focus);
        g.globalAlpha = on ? 1 : 0.2;
        g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.moveTo(a, sy); g.lineTo(x, sy); g.stroke();
        g.fillStyle = col; g.beginPath(); g.ellipse(x, sy, 13, 5.5, 0, 0, 7); g.fill();
        g.fillStyle = eye; g.globalAlpha = on ? 0.9 : 0.2; g.beginPath(); g.ellipse(x, sy, 4, 2, 0, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
    }
    // Lane label positions in canvas pixels (the page puts real buttons there).
    labelAt(l) { return { x: this.x(l), y: this.narrow && this.lanes.indexOf(l) % 2 ? 44 : 14 }; }
    dispose() {}
  }
  IWD.Loom2D = Loom2D;
})();
