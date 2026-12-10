// art.js: procedural ink art, no image files. "Ink rings on water" (the marbling technique): concentric rings
// from one to three drops, warped by one shared breath, finished with paper grain. Seeded, so every card and every
// cover differs and still stays on palette. METAPHOR HOOK: change the drawing, keep the seeded idea.
(function () {
  'use strict';
  const IWD = window.IWD;

  // Small LCG: the same seed always gives the same art.
  function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

  // o: { seed, drops (1-3), rings (6-26), tones: [hex...], bg: hex, ember: hex|null (one accent ring) }
  function inkRings(g, w, h, o = {}) {
    const r = rng(o.seed || 7), tones = o.tones || ['#2d4fd6', '#18266a', '#6f8cff'], bg = o.bg || '#0a0f1e';
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    const centers = [];
    for (let d = 0; d < (o.drops || 3); d++) centers.push([w * (0.2 + r() * 0.6), h * (0.2 + r() * 0.6), (0.35 + r() * 0.5) * Math.max(w, h)]);
    const k = (o.seed || 1) * 0.37;
    // One flow moves every ring, as if a breath passed over the water.
    const warp = (x, y) => [x + Math.sin(y * 0.012 + k) * w * 0.035 + Math.sin(y * 0.031 + k * 2) * w * 0.012, y + Math.cos(x * 0.01 + k * 1.3) * h * 0.03];
    const ring = (cx, cy, rad) => {
      g.beginPath();
      for (let s = 0; s <= 160; s++) {
        const a = (s / 160) * Math.PI * 2, p = warp(cx + Math.cos(a) * rad * 1.08, cy + Math.sin(a) * rad);
        s ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]);
      }
      g.closePath();
    };
    const rings = o.rings || 22;
    for (const [cx, cy, R] of centers) {
      for (let i = rings; i > 0; i--) { ring(cx, cy, (i / rings) * R); g.globalAlpha = 0.85; g.fillStyle = i % 2 ? tones[i % tones.length] : bg; g.fill(); }
    }
    g.globalAlpha = 1;
    if (o.ember) { const [cx, cy, R] = centers[0]; ring(cx, cy, R * 0.31); g.strokeStyle = o.ember; g.lineWidth = Math.max(2, w * 0.006); g.stroke(); }
    // Paper grain: +-7 per channel.
    const img = g.getImageData(0, 0, w, h), px = img.data;
    for (let i = 0; i < px.length; i += 4) { const n = (r() - 0.5) * 14; px[i] += n; px[i + 1] += n; px[i + 2] += n; }
    g.putImageData(img, 0, 0);
  }

  function ringsURL(w, h, o) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    inkRings(c.getContext('2d', { willReadFrequently: true }), w, h, o);
    return c.toDataURL('image/jpeg', 0.86);
  }

  IWD.art = { rng, inkRings, ringsURL };
})();
