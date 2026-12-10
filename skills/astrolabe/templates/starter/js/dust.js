// dust.js: the air of the room, on a light 2D canvas over every screen. Slow rising motes, and sparks
// thrown by the burin, the seal and the ceremony. Night: light adds ("lighter"). Day: dark brass filings.
// Reduced motion: nothing is drawn (sparks are decoration, never information).
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env;
  const cv = document.getElementById('dust'), g = cv.getContext('2d');
  let motes = [], sparks = [], rgb = [255, 214, 170], add = true;
  function size() { const k = Math.min(devicePixelRatio, 1.5); cv.width = innerWidth * k; cv.height = innerHeight * k; g.setTransform(k, 0, 0, k, 0, 0); }
  function seed() { // METAPHOR HOOK: density of the air (36 motes on phones, 80 on desktops)
    motes = Array.from({ length: env.small() ? 36 : 80 }, () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: Math.random() * 1.3 + 0.3, s: Math.random() * 0.25 + 0.05, p: Math.random() * 6.28 }));
  }
  function theme() { rgb = (IWD.cssVar('--glow') || '255 214 170').split(/\s+/).map(Number); add = IWD.cssVar('--glow-blend') !== 'multiply'; }
  size(); seed(); theme();
  addEventListener('resize', () => { size(); seed(); });

  // A burst of sparks at a screen point. n: count, power: speed in px/frame.
  function burst(x, y, n = 24, power = 3) {
    if (env.RM) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = (Math.random() * 0.8 + 0.2) * power; sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, life: 1, r: Math.random() * 1.6 + 0.4 }); }
  }
  IWD.ticker.add((t, dt) => {
    g.clearRect(0, 0, innerWidth, innerHeight);
    if (env.RM) return;
    const [r, gr, b] = rgb;
    g.globalCompositeOperation = add ? 'lighter' : 'source-over';
    for (const m of motes) {
      m.y -= m.s; m.x += Math.sin((m.p += 0.01)) * 0.15; if (m.y < -4) { m.y = innerHeight + 4; m.x = Math.random() * innerWidth; }
      const a = (0.25 + 0.35 * Math.sin(m.p * 3)) * (add ? 1 : 0.6); g.fillStyle = `rgba(${r},${gr},${b},${a.toFixed(3)})`; g.beginPath(); g.arc(m.x, m.y, m.r, 0, 7); g.fill();
    }
    for (const s of sparks) { // gravity 0.06, drag 0.98, life ~1.1 s
      s.x += s.vx; s.y += s.vy; s.vy += 0.06; s.vx *= 0.98; s.life -= dt * 0.9;
      if (s.life > 0) { g.fillStyle = add ? `rgba(255,${(200 + 40 * s.life) | 0},150,${s.life.toFixed(3)})` : `rgba(${r},${gr},${b},${s.life.toFixed(3)})`; g.beginPath(); g.arc(s.x, s.y, s.r * (0.5 + s.life), 0, 7); g.fill(); }
    }
    sparks = sparks.filter((s) => s.life > 0);
    g.globalCompositeOperation = 'source-over';
  });
  IWD.dust = { burst, theme };
})();
