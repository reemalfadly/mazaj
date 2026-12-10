// card-art.js: the membership card painted procedurally on canvases, no images.
// Four layers feed a physical material in card3d.js: color, height (for the engraving's bump),
// ORM (G = roughness, B = metalness, as glTF packs them) and a foil mask for the iridescent emblem.
// Text is ENGRAVED: drawn into all three layers at once, clipped to a progress 0..1 so a burin can "cut" it.
(function () {
  'use strict';
  const IWD = window.IWD, rtl = IWD.env.rtl;
  const CW = 1024, CH = 646; // CR80 ratio (85.60 x 53.98 mm)

  // Card tiers. METAPHOR HOOK: one material per membership tier (body gradient, guilloche tint, engraved ink,
  // how rough / metallic the body and the cut are). Founders: anodized violet with copper cuts. Members: brushed brass with dark cuts.
  const TIERS = {
    founder: { body: ['#3f2763', '#1d1132', '#36205a'], guil: 'rgba(220,190,255,0.045)', ink: '#f3c595', emb: '#4a3a66', emDisc: true, bodyRough: 0.3, inkRough: 0.14, bodyMetal: 0.94, inkMetal: 1, back: 'rgba(231,182,137,0.55)', backText: 'rgba(231,182,137,0.9)' },
    member:  { body: ['#d2ad6c', '#97703a', '#c39a5a'], guil: 'rgba(70,45,15,0.12)',   ink: '#2a211b', emb: '#3a2c1e', emDisc: false, bodyRough: 0.3, inkRough: 0.72, bodyMetal: 1, inkMetal: 0.15, back: 'rgba(42,33,27,0.6)', backText: 'rgba(42,33,27,0.85)' },
  };

  const fonts = () => ({ display: IWD.cssVar('--font-display') || 'serif', body: IWD.cssVar('--font-body') || 'sans-serif' });
  function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  const mk = (w = CW, h = CH) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const X = (x) => (rtl ? x : CW - x);                       // mirror a position for LTR
  const A = (a) => (rtl ? a : a === 'left' ? 'right' : a === 'right' ? 'left' : a);

  // The emblem: an astrolabe in a few strokes (limb with 100 ticks, throne and ring, rete star, offset ecliptic). METAPHOR HOOK
  function drawEmblem(g, cx, cy, r, color, lw = 2) {
    g.save(); g.strokeStyle = color; g.fillStyle = color; g.lineWidth = lw; g.lineCap = 'round';
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(cx, cy, r * 0.8, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 100; i++) {
      const a = (i / 100) * Math.PI * 2 - Math.PI / 2, l = i % 10 === 0 ? 0.13 : i % 5 === 0 ? 0.09 : 0.05;
      g.lineWidth = i % 10 === 0 ? lw : lw * 0.55;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.lineTo(cx + Math.cos(a) * r * (1 - l), cy + Math.sin(a) * r * (1 - l)); g.stroke();
    }
    g.lineWidth = lw;
    g.beginPath(); g.arc(cx, cy - r * 0.18, r * 0.5, 0, Math.PI * 2); g.stroke();
    g.beginPath();
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.22 : r * 0.62; const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.closePath(); g.stroke();
    g.beginPath(); g.arc(cx, cy, r * 0.06, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(cx - r * 0.16, cy - r * 0.99); g.quadraticCurveTo(cx, cy - r * 1.32, cx + r * 0.16, cy - r * 0.99); g.stroke();
    g.beginPath(); g.arc(cx, cy - r * 1.3, r * 0.09, 0, Math.PI * 2); g.stroke();
    g.restore();
  }
  function emblemURL(color, lw = 3) { const c = mk(128, 128); drawEmblem(c.getContext('2d'), 64, 72, 46, color, lw); return c.toDataURL(); }

  // Guilloche: two overlapping rosettes and a wave band, as on old banknotes. Tune: R, n (petals), 46 rings.
  function guilloche(g, w, h, color) {
    g.save(); g.strokeStyle = color; g.lineWidth = 0.9;
    for (const [cx, cy, R, n] of [[X(w * 0.2), h * 0.62, h * 0.62, 18], [X(w * 0.86), h * 0.2, h * 0.5, 14]]) {
      for (let k = 0; k < 46; k++) {
        g.beginPath();
        for (let t = 0; t <= 360; t++) {
          const a = (t / 360) * Math.PI * 2, rr = R * (0.55 + 0.12 * Math.sin(n * a + k * 0.137) + 0.05 * Math.sin(3 * a - k * 0.2)) * (0.45 + k / 80);
          const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; t ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.stroke();
      }
    }
    for (let i = 0; i < 26; i++) {
      g.beginPath(); const base = h * 0.7 + i * 3.2;
      for (let x = 0; x <= w; x += 6) { const y = base + Math.sin(x * 0.018 + i * 0.31) * 9 + Math.sin(x * 0.051) * 3; x ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }
    g.restore();
  }
  // Brushed metal: 2600 long, faint, horizontal strokes. strength 0.05 = satin, 0.12 = rough.
  function brushed(g, w, h, seed, strength) {
    const r = rng(seed); g.save();
    for (let i = 0; i < 2600; i++) {
      const y = r() * h, x = r() * w, l = 80 + r() * 400, v = (r() - 0.5) * strength;
      g.strokeStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; g.lineWidth = r() * 1.2 + 0.3;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + (r() - 0.5) * 0.6); g.stroke();
    }
    g.restore();
  }

  class CardArt {
    constructor(tier, data) {
      this.t = TIERS[tier]; this.tier = tier; this.data = data;
      this.color = mk(); this.height = mk(); this.orm = mk(); this.foil = mk(512, 323);
      this.base = { color: mk(), height: mk(), orm: mk() };
      this.back = { color: mk(), height: mk(), orm: mk() };
      this.prog = { num: 1, name: 1 };
      this.drawBase(); this.drawFoil(); this.drawBack(); this.compose();
    }
    get emX() { return X(132); }
    drawBase() {
      const { color: c, height: hgt, orm } = this.base, t = this.t, w = CW, h = CH, ex = this.emX;
      let g = c.getContext('2d');
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, t.body[0]); gr.addColorStop(0.55, t.body[1]); gr.addColorStop(1, t.body[2]);
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      brushed(g, w, h, this.tier === 'founder' ? 3 : 5, 0.05);
      guilloche(g, w, h, t.guil);
      if (t.emDisc) { const rg = g.createRadialGradient(ex - 14, 120, 10, ex, 140, 84); rg.addColorStop(0, '#f6f2ff'); rg.addColorStop(1, '#a9a2bb'); g.fillStyle = rg; g.beginPath(); g.arc(ex, 140, 80, 0, Math.PI * 2); g.fill(); }
      drawEmblem(g, ex, 140, 70, t.emb, 3.4);
      // Height: mid grey = surface; darker = cut into the metal.
      g = hgt.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
      brushed(g, w, h, 11, 0.06); guilloche(g, w, h, 'rgba(40,40,40,0.5)'); drawEmblem(g, ex, 140, 70, '#c8c8c8', 3.2);
      g = orm.getContext('2d'); g.fillStyle = `rgb(0,${Math.round(t.bodyRough * 255)},${Math.round(t.bodyMetal * 255)})`; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'lighter'; brushed(g, w, h, 13, 0.05); g.globalCompositeOperation = 'source-over';
      drawEmblem(g, ex, 140, 70, 'rgb(0,30,255)', 3.2);
    }
    drawFoil() { // white = iridescent foil (the emblem disc and a thin rule at the bottom edge)
      const g = this.foil.getContext('2d'), s = 512 / CW; g.fillStyle = '#000'; g.fillRect(0, 0, 512, 323);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(this.emX * s, 140 * s, 80 * s, 0, Math.PI * 2); g.fill(); g.fillRect(0, 323 - 10, 512, 4);
    }
    // Back: a ring of 100 ticks with the member's seat cut deeper, and two lines of copy.
    drawBack() {
      const t = this.t, w = CW, h = CH, F = fonts(), d = this.data; const { color: c, height: hgt, orm } = this.back;
      const ring = (gg, col, hi) => {
        gg.save(); gg.translate(w / 2, h * 0.44);
        for (let i = 0; i < 100; i++) {
          const a = (i / 100) * Math.PI * 2 - Math.PI / 2, mine = d.seat && i + 1 === d.seat;
          gg.strokeStyle = mine ? hi : col; gg.lineWidth = mine ? 6 : i % 10 === 9 ? 3 : 1.6;
          const r1 = 168, r2 = mine ? 128 : i % 10 === 9 ? 142 : 152;
          gg.beginPath(); gg.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); gg.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); gg.stroke();
        }
        gg.restore();
      };
      const lines = (gg, fill) => {
        gg.direction = rtl ? 'rtl' : 'ltr'; gg.textAlign = 'center'; gg.fillStyle = fill;
        gg.font = `700 30px ${F.display}`; gg.fillText(d.backLine || '', w / 2, h * 0.83);
        gg.font = `500 19px ${F.body}`; gg.fillText(d.backNote || '', w / 2, h * 0.9);
      };
      let g = c.getContext('2d');
      const gr = g.createLinearGradient(w, 0, 0, h); gr.addColorStop(0, t.body[0]); gr.addColorStop(0.5, t.body[1]); gr.addColorStop(1, t.body[2]);
      g.fillStyle = gr; g.fillRect(0, 0, w, h); brushed(g, w, h, 21, 0.05); guilloche(g, w, h, t.guil);
      ring(g, t.back, t.ink); lines(g, t.backText);
      g = hgt.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); brushed(g, w, h, 23, 0.06); guilloche(g, w, h, 'rgba(40,40,40,0.5)');
      ring(g, '#303030', '#202020'); lines(g, '#353535');
      g = orm.getContext('2d'); g.fillStyle = `rgb(0,${Math.round(t.bodyRough * 255)},${Math.round(t.bodyMetal * 255)})`; g.fillRect(0, 0, w, h);
    }
    // Where each line sits. Mirrored for LTR. METAPHOR HOOK: the card's typographic layout.
    get layout() {
      const d = this.data, m = 64, F = fonts();
      return {
        club:  { text: d.club, x: X(CW - m), y: 112, font: `800 58px ${F.display}`, align: A('right') },
        tier:  { text: d.tierLine, x: X(CW - m), y: 160, font: `500 25px ${F.body}`, align: A('right') },
        num:   { text: d.big, x: X(m - 6), y: 452, font: `${d.bigWeight || 700} ${d.bigSize || 230}px ${F.display}`, align: A('left'), ltr: true },
        of:    { text: d.small, x: X(m + 4), y: 506, font: `500 26px ${F.body}`, align: A('left'), ltr: true },
        name:  { text: d.name, x: X(CW - m), y: CH - 66, font: `700 50px ${F.display}`, align: A('right') },
        since: { text: d.since, x: X(m), y: CH - 66, font: `500 24px ${F.body}`, align: A('left') },
        note:  { text: d.note || '', x: CW / 2, y: CH - 22, font: `500 15px ${F.body}`, align: 'center' },
      };
    }
    measure(key) {
      const L = this.layout[key], g = this.color.getContext('2d'); g.font = L.font; g.direction = rtl ? 'rtl' : 'ltr';
      const w = g.measureText(L.text || '').width, x0 = L.align === 'left' ? L.x : L.align === 'right' ? L.x - w : L.x - w / 2;
      return { x0, x1: x0 + w, y: L.y, size: parseFloat(L.font.split(' ')[1]) };
    }
    // Engrave one line into the three layers, clipped to progress p. Numbers are cut left to right;
    // words follow the reading direction. Whole shaped text is drawn and clipped: letters are never split.
    text(key, p, ctxs) {
      const L = this.layout[key]; if (!L.text || p <= 0) return;
      const b = this.measure(key), fromLeft = L.ltr || !rtl, span = b.x1 - b.x0 + 20;
      const clipX = fromLeft ? b.x0 - 10 : b.x1 + 10 - span * p, t = this.t;
      for (const [g, kind] of ctxs) {
        g.save(); g.beginPath(); g.rect(clipX, b.y - b.size * 1.1, span * p, b.size * 1.5); g.clip();
        g.font = L.font; g.direction = rtl ? 'rtl' : 'ltr'; g.textAlign = L.align; g.textBaseline = 'alphabetic';
        if (kind === 'color') { g.fillStyle = key === 'note' ? t.backText : t.ink; g.fillText(L.text, L.x, L.y); }
        if (kind === 'height') { g.filter = 'blur(1.4px)'; g.fillStyle = '#262626'; g.fillText(L.text, L.x, L.y); }  // the cut: darker = deeper
        if (kind === 'orm') { g.fillStyle = `rgb(0,${Math.round(t.inkRough * 255)},${Math.round(t.inkMetal * 255)})`; g.fillText(L.text, L.x, L.y); }
        g.restore();
      }
    }
    compose() {
      const c = this.color.getContext('2d'), hh = this.height.getContext('2d'), o = this.orm.getContext('2d');
      c.drawImage(this.base.color, 0, 0); hh.drawImage(this.base.height, 0, 0); o.drawImage(this.base.orm, 0, 0);
      const all = [[c, 'color'], [hh, 'height'], [o, 'orm']];
      for (const k of ['club', 'tier', 'since', 'note']) this.text(k, 1, all);
      this.text('num', this.prog.num, all); this.text('of', this.prog.num, all); this.text('name', this.prog.name, all);
    }
    head(key, p) { // where the burin is on the card (0..1 uv) at progress p
      const L = this.layout[key], b = this.measure(key), fromLeft = L.ltr || !rtl;
      const x = fromLeft ? b.x0 + (b.x1 - b.x0) * p : b.x1 - (b.x1 - b.x0) * p;
      return { u: x / CW, v: 1 - (b.y - b.size * 0.32) / CH };
    }
  }

  // The card data, read from the page copy. seat: the member's seat number (0 = none).
  function cardData(tier, seat) {
    const C = IWD.copy, code = String(seat).padStart(3, '0');
    return tier === 'founder'
      ? { club: C('club'), big: code, small: C('of'), name: C('member'), since: C('since'), tierLine: C('tier'), note: C('sample'), seat, backLine: C('back'), backNote: C('backNote') }
      : { club: C('club'), big: C('year'), small: C('yearLine'), name: C('member-2') || C('member2'), since: C('until'), tierLine: C('tier-2') || C('tier2'), bigWeight: 300, bigSize: 210, note: '', seat: 0, backLine: C('back'), backNote: C('backNote') };
  }

  IWD.art = { CardArt, CW, CH, TIERS, drawEmblem, emblemURL, cardData };
})();
