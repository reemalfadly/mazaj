// edge.js: THE MEDIUM. A closed book seen from its fore-edge (the side opposite the spine).
// The pointer riffles the pages; a painting hidden on the edge shows only while the pages fan apart;
// a reader's name can be inscribed on the edge page by page. three.js (WebGL) first, Canvas 2D fallback.
// The edge draws only while something moves: an idle edge costs no frames.
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env, E = IWD.ease;

  const VERT = 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }';

  // One full-screen fragment shader draws the whole book: page block, two boards, top board face, shadow.
  // Coordinates: u runs across the edge (0..1), t runs down the page block (0 = top page, 1 = bottom page).
  const FRAG = /* glsl */ `
uniform vec2 uRes;        // drawing-buffer size in pixels
uniform vec4 uBlock;      // page block rectangle in 0..1 canvas units (x0, y0, x1, y1)
uniform float uN;         // number of visible pages (from pagePx)
uniform vec2 uPtr;        // pointer riffle: (position along t, amount 0..1)
uniform vec2 uWave;       // travelling riffle wave: (position, amount)
uniform float uFan;       // whole-block fan 0..1 (pages shear apart; the painting shows)
uniform float uLight;     // specular stripe position across u
uniform float uBrand;     // inscription progress 0..1 (top page to bottom page)
uniform vec3 uBoard;      // cloth color of the boards
uniform vec3 uInk;        // inscription ink
uniform float uBoardT;    // board thickness, in block heights
uniform float uHasPaint;
uniform float uHasMark;
uniform float uGilt;      // 0 = white paper edge, 1 = gilt edge
uniform float uTopF;      // how much of the top board face is seen from above
uniform sampler2D uPaint; // the hidden fore-edge painting
uniform sampler2D uMark;  // the inscription (alpha only)

float hash(float n){ return fract(sin(n*127.1+3.7)*43758.5453); }
float hash2(vec2 q){ return fract(sin(dot(q, vec2(12.9898,78.233)))*43758.5453); }
float bump(float d, float s){ return exp(-(d*d)/(s*s)); }

void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 uv = px / uRes;
  float bw = uBlock.z - uBlock.x, bh = uBlock.w - uBlock.y;
  float u = (uv.x - uBlock.x) / bw;
  float t = (uv.y - uBlock.y) / bh;
  float pxU = 1.0 / (bw * uRes.x), pxT = 1.0 / (bh * uRes.y);

  // 1. Riffle: pages near the pointer and near the wave are pushed apart along t (a local lens).
  float win = smoothstep(0.0, 0.07, t) * smoothstep(1.0, 0.93, t);
  float dP = t - uPtr.x, dW = t - uWave.x;
  float sP = 0.10, sW = 0.075;
  float tSrc = t - win * (0.55 * uPtr.y * dP * bump(dP, sP) + 0.5 * uWave.y * dW * bump(dW, sW));
  float local = uPtr.y * bump(dP, sP * 1.15) + uWave.y * bump(dW, sW * 1.25);
  float F = clamp(local + uFan, 0.0, 1.0);   // how open the pages are here

  // 2. Which page is this pixel on, and where inside it (fr = 0 at its top, 1 at its bottom).
  float tc = clamp(tSrc, 0.0, 0.99999);
  float pi = floor(tc * uN);
  float fr = fract(tc * uN);
  float h = hash(pi);
  // Each page slides a little sideways when lifted (thumb drag) and the whole block shears when fanned.
  float shear = uFan * 0.085;
  float shift = (uPtr.y * bump(dP, sP) * 0.032 + uWave.y * bump(dW, sW) * 0.028) * (0.55 + 0.9 * h)
              + shear * (tSrc - 0.5) + (h - 0.5) * 0.0035;
  float uu = u + shift;

  // 3. Paper (or gilt) shading: each page is a tiny cylinder, a specular stripe follows uLight.
  float cyl = sin(fr * 3.14159);
  vec3 goldD = vec3(0.50, 0.36, 0.12), goldM = vec3(0.80, 0.62, 0.27), goldL = vec3(1.00, 0.91, 0.64);
  vec3 baseD = mix(vec3(0.80, 0.81, 0.85), goldD, uGilt);
  vec3 baseM = mix(vec3(0.985, 0.985, 0.99), goldM, uGilt);
  vec3 baseL = mix(vec3(1.0), goldL, uGilt);
  vec3 edge = mix(baseD, baseM, 0.30 + 0.70 * cyl);
  float spec = exp(-pow((u - uLight) / 0.17, 2.0));
  edge = mix(edge, baseL, spec * 0.6 * cyl + 0.06);
  edge *= 0.93 + 0.13 * h;
  float gapW = 0.16 + 0.30 * F;                      // the dark gap between two sheets widens as they open
  float gap = 1.0 - smoothstep(0.0, gapW, fr);
  vec3 col = edge * (1.0 - gap * (mix(0.09, 0.20, uGilt) + 0.55 * F));

  // 4. The hidden painting: sampled in UNSHIFTED block space, so it only resolves while the pages fan.
  float rev = smoothstep(0.14, 0.72, F) * uHasPaint;
  vec3 paint = texture2D(uPaint, vec2(clamp(u, 0.0, 1.0), clamp(t, 0.0, 1.0))).rgb;
  col = mix(col, paint * (0.80 + 0.28 * cyl) * (1.0 - gap * 0.5), rev);

  // 5. The inscription: sampled in SHIFTED page space (it moves with each page), revealed page by page by uBrand.
  float m = texture2D(uMark, vec2(clamp(uu, 0.0, 1.0), tc)).a * uHasMark;
  float vis = smoothstep(pi / uN - 0.012, pi / uN, uBrand * 1.03);
  col = mix(col, uInk * (0.86 + 0.22 * cyl), m * vis * (1.0 - 0.65 * rev));

  float aPage = smoothstep(-pxU, pxU, uu) * smoothstep(-pxU, pxU, 1.0 - uu)
              * smoothstep(-pxT, 0.0, tSrc) * smoothstep(-pxT, 0.0, 1.0 - tSrc);

  // 6. The boards: cloth above and below the pages, sheared with the fan.
  float bt = uBoardT;
  float uTop = u - shear * 0.5, uBot = u + shear * 0.5;
  float inTop = smoothstep(-bt - pxT, -bt, t) * (1.0 - smoothstep(-pxT, 0.0, t))
              * smoothstep(-0.012 - pxU, -0.012, uTop) * smoothstep(-0.012 - pxU, -0.012, 1.0 - uTop);
  float inBot = smoothstep(1.0, 1.0 + pxT, t) * (1.0 - smoothstep(1.0 + bt, 1.0 + bt + pxT, t))
              * smoothstep(-0.012 - pxU, -0.012, uBot) * smoothstep(-0.012 - pxU, -0.012, 1.0 - uBot);
  float weave = (hash2(floor(px * 0.8)) - 0.5) * 0.05;   // cloth grain
  vec3 boardTop = uBoard * (0.86 + 0.22 * (1.0 - smoothstep(-bt, -bt + 0.35 * bt, t)) + weave) + spec * 0.07;
  vec3 boardBot = uBoard * (0.70 + 0.12 * smoothstep(1.0 + bt, 1.0 + 0.4 * bt, t) + weave);

  // 7. The top board seen slightly from above, with a blind-stamped gilt frame.
  float tf = uTopF;
  float rr = (t + bt + tf) / tf;
  float insetU = mix(0.04, -0.012, rr);
  float inFace = smoothstep(-pxT / tf, 0.0, rr) * (1.0 - smoothstep(1.0 - pxT / tf, 1.0, rr))
               * smoothstep(insetU - pxU, insetU, uTop) * smoothstep(insetU - pxU, insetU, 1.0 - uTop) * step(0.001, tf);
  float sx = (uTop - insetU) / (1.0 - 2.0 * insetU);
  vec3 faceC = min(uBoard * (1.18 + 0.22 * rr) + weave * 0.6, vec3(1.0)) + spec * 0.06;
  float lx = (1.0 - smoothstep(0.0, 1.6 * pxU, abs(sx - 0.05))) + (1.0 - smoothstep(0.0, 1.6 * pxU, abs(sx - 0.95)));
  lx *= step(0.18, rr) * step(rr, 0.84);
  float ly = (1.0 - smoothstep(0.0, 1.6 * pxT / tf, abs(rr - 0.18))) + (1.0 - smoothstep(0.0, 1.6 * pxT / tf, abs(rr - 0.84)));
  ly *= step(0.05, sx) * step(sx, 0.95);
  faceC = mix(faceC, vec3(0.90, 0.79, 0.52), clamp(lx + ly, 0.0, 1.0) * 0.85);

  // 8. Contact shadow under the book. METAPHOR HOOK: the shadow tint.
  float ys = t - (1.0 + bt);
  float sh = (ys > 0.0 ? exp(-pow(ys / 0.10, 2.0)) : 0.0) * smoothstep(-0.06, 0.12, u) * smoothstep(-0.06, 0.12, 1.0 - u) * 0.30;

  float a = 0.0; vec3 c = vec3(0.0);
  c = mix(c, vec3(0.06, 0.09, 0.20), sh); a = max(a, sh);
  c = mix(c, col, aPage);       a = max(a, aPage);
  c = mix(c, faceC, inFace);    a = max(a, inFace);
  c = mix(c, boardTop, inTop);  a = max(a, inTop);
  c = mix(c, boardBot, inBot);  a = max(a, inBot);
  gl_FragColor = vec4(c * a, a);   // premultiplied alpha: the page shows through around the book
}`;

  const hexRGB = (hex) => { const n = parseInt(hex.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

  class Edge {
    constructor(canvas, opts = {}) {
      this.canvas = canvas;
      // METAPHOR HOOK: block = where the page block sits in the canvas; pagePx = on-screen thickness of one sheet.
      this.o = Object.assign({ block: { x0: 0.08, y0: 0.18, x1: 0.92, y1: 0.78 }, board: '#1d3f7a', ink: '#2443a6', gilt: 1, boardT: 0.07, pagePx: 2.3, topF: 0.16 }, opts);
      this.cur = { ptrY: 0.5, ptrAmt: 0, waveY: -0.3, waveAmt: 0, fan: 0, light: 0.35, brand: 0 };
      this.target = { ptrY: 0.5, ptrAmt: 0 };
      this.tweens = []; this.visible = true; this.raf = 0;
      this.onPage = null; this.lastPage = -1;  // called once per page passing the thumb (paper tick)
      this.r = null;
      if (!env.noGL && !opts.forceFallback) {
        try { this.initGL(); } catch (e) { console.warn('[edge] WebGL unavailable, drawing the edge in Canvas 2D.', e); this.r = null; }
      }
      if (!this.r) {
        this.ctx = this.canvas.getContext('2d');
        if (!this.ctx) { const c = this.canvas.cloneNode(); this.canvas.replaceWith(c); this.canvas = c; this.ctx = c.getContext('2d'); }
      }
      this.mode = this.r ? 'webgl' : '2d';
      this.canvas.dataset.renderer = this.mode;
      this.resize();
      this.ro = new ResizeObserver(() => { this.resize(); this.kick(); });
      this.ro.observe(this.canvas);
      this.io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) this.kick(); }, { rootMargin: '80px' });
      this.io.observe(this.canvas);
    }

    // ---- three.js: one renderer per edge canvas, an orthographic full-screen quad, one ShaderMaterial.
    initGL() {
      const T = window.THREE;
      const r = new T.WebGLRenderer({ canvas: this.canvas, alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
      r.setClearColor(0x000000, 0);
      const U = (v) => ({ value: v });
      this.u = {
        uRes: U([1, 1]), uBlock: U([0, 0, 1, 1]), uN: U(80), uPtr: U([0.5, 0]), uWave: U([-0.3, 0]), uFan: U(0), uLight: U(0.35),
        uBrand: U(0), uBoard: U([0, 0, 0]), uInk: U([0, 0, 0]), uBoardT: U(0.07), uHasPaint: U(0), uHasMark: U(0), uGilt: U(1), uTopF: U(0.16),
        uPaint: U(null), uMark: U(null),
      };
      const mat = new T.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false, blending: T.NoBlending });
      const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), mat);
      mesh.frustumCulled = false;
      this.scene = new T.Scene(); this.scene.add(mesh);
      this.cam = new T.Camera();
      this.r = r;
    }

    texture(key, source) {
      const T = window.THREE, old = this.u[key].value;
      if (old) old.dispose(); // three allocates immutable storage: a new size needs a new texture
      const t = new T.CanvasTexture(source);
      t.flipY = false;        // canvas row 0 = top of the block (t = 0)
      t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.magFilter = T.LinearFilter;
      t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
      this.u[key].value = t;
    }

    setPaint(source) {
      this.paint = source;
      if (this.r) this.texture('uPaint', source);
      this.kick();
    }
    setMark(source) {
      this.mark = source;
      if (this.r) this.texture('uMark', source); else this.markTinted = this.tint(source);
      this.kick();
    }
    setBoard(hex) { this.o.board = hex; this.kick(); }
    setGilt(g) { this.o.gilt = g; this.kick(); }

    resize() {
      const rc = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, env.TOUCH ? 1.5 : 2); // pixel-ratio cap
      this.w = Math.max(2, Math.round(rc.width * dpr));
      this.h = Math.max(2, Math.round(rc.height * dpr));
      const b = this.o.block;
      // Fewer, thicker pages in 2D (each page is one fillRect there).
      this.N = Math.max(40, Math.round(((b.y1 - b.y0) * rc.height) / (this.r ? this.o.pagePx : this.o.pagePx * 1.5)));
      if (this.r) { this.r.setPixelRatio(1); this.r.setSize(this.w, this.h, false); }
      else { this.canvas.width = this.w; this.canvas.height = this.h; }
    }

    // Tween one value of this.cur. Resolves when done.
    tween(key, to, dur = 600, e = 'out', delay = 0) {
      return new Promise((resolve) => {
        this.tweens = this.tweens.filter((tw) => tw.key !== key);
        this.tweens.push({ key, from: null, to, dur, e: E[e] || E.out, start: performance.now() + delay, resolve });
        this.kick();
      });
    }

    // Thumb on the edge: y in block units (0 top page, 1 bottom page), amt 0..1. Smoothed in frame().
    pointer(y, amt) { this.target.ptrY = y; this.target.ptrAmt = amt; this.kick(); }

    // A wave of lifted pages runs from the top page to the bottom one.
    async riffle(dur = 1300, amt = 1) {
      this.cur.waveY = -0.15;
      this.tween('waveAmt', amt, 220, 'out');
      await this.tween('waveY', 1.15, dur, 'inOut');
      await this.tween('waveAmt', 0, 260, 'out');
    }

    // The ceremony: the wave runs at constant speed and the inscription appears on each page as it passes.
    async inscribe(dur = 1600) {
      this.cur.brand = 0; this.cur.waveY = -0.15;
      this.tween('waveAmt', 0.85, 200, 'out');
      this.tween('waveY', 1.15, dur, 'lin');
      await this.tween('brand', 1, dur, 'lin');
      await this.tween('waveAmt', 0, 300, 'out');
    }

    kick() { if (!this.raf) this.raf = requestAnimationFrame((t) => this.frame(t)); }

    frame(now) {
      this.raf = 0;
      let active = false;
      for (const tw of this.tweens) {
        if (now < tw.start) { active = true; continue; }
        if (tw.from === null) tw.from = this.cur[tw.key];
        const k = Math.min(1, (now - tw.start) / tw.dur);
        this.cur[tw.key] = tw.from + (tw.to - tw.from) * tw.e(k);
        if (k >= 1) { tw.done = true; tw.resolve(); } else active = true;
      }
      this.tweens = this.tweens.filter((tw) => !tw.done);
      const c = this.cur, tg = this.target;
      // Critically damped follow: position snappy (0.16), amount softer (0.10), so the lift feels like paper.
      c.ptrY += (tg.ptrY - c.ptrY) * 0.16;
      c.ptrAmt += (tg.ptrAmt - c.ptrAmt) * 0.10;
      if (Math.abs(tg.ptrY - c.ptrY) > 0.0006 || Math.abs(tg.ptrAmt - c.ptrAmt) > 0.002) active = true;
      if (this.onPage) { // one tick per 1/40 of the block passing the thumb or the wave
        const y = c.waveAmt > 0.2 ? c.waveY : c.ptrAmt > 0.3 ? c.ptrY : -1;
        const p = Math.floor(y * 40);
        if (y >= 0 && y <= 1 && p !== this.lastPage) { this.onPage(); this.lastPage = p; }
      }
      if (this.visible) this.draw();
      if (active) this.kick();
    }

    draw() { if (this.r) this.drawGL(); else this.draw2D(); }

    drawGL() {
      const u = this.u, b = this.o.block, c = this.cur;
      u.uRes.value = [this.w, this.h];
      u.uBlock.value = [b.x0, b.y0, b.x1, b.y1];
      u.uN.value = this.N;
      u.uPtr.value = [c.ptrY, c.ptrAmt];
      u.uWave.value = [c.waveY, c.waveAmt];
      u.uFan.value = c.fan; u.uLight.value = c.light; u.uBrand.value = c.brand;
      u.uBoard.value = hexRGB(this.o.board); u.uInk.value = hexRGB(this.o.ink);
      u.uBoardT.value = this.o.boardT; u.uGilt.value = this.o.gilt; u.uTopF.value = this.o.topF;
      u.uHasPaint.value = this.paint ? 1 : 0; u.uHasMark.value = this.mark ? 1 : 0;
      this.r.render(this.scene, this.cam);
    }

    // ---- No-WebGL: the same book drawn as horizontal strips, one fillRect per page. Still interactive.
    draw2D() {
      const ctx = this.ctx, W = this.w, H = this.h, b = this.o.block, c = this.cur;
      ctx.clearRect(0, 0, W, H);
      const bx = b.x0 * W, by = b.y0 * H, bw = (b.x1 - b.x0) * W, bh = (b.y1 - b.y0) * H;
      const N = this.N, ph = bh / N, bt = this.o.boardT * bh, shear = c.fan * 0.085;
      const bump = (d, s) => Math.exp(-(d * d) / (s * s));
      const gilt = this.o.gilt > 0.5;
      // contact shadow
      const g = ctx.createRadialGradient(bx + bw / 2, by + bh + bt + 4, 2, bx + bw / 2, by + bh + bt + 4, bw * 0.55);
      g.addColorStop(0, 'rgba(16,24,52,.22)'); g.addColorStop(1, 'rgba(16,24,52,0)');
      ctx.save(); ctx.scale(1, 0.12); ctx.fillStyle = g; ctx.fillRect(bx - bw * 0.1, (by + bh + bt) / 0.12 - bw * 0.5, bw * 1.2, bw); ctx.restore();
      // edge gradient with the light stripe
      const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      const base = gilt ? ['#8a6424', '#cda04a', '#f6dc98'] : ['#d3d6dd', '#f6f7f9', '#ffffff'];
      const L = Math.min(0.95, Math.max(0.05, c.light));
      grad.addColorStop(0, base[0]); grad.addColorStop(Math.max(0, L - 0.25), base[1]);
      grad.addColorStop(L, base[2]); grad.addColorStop(Math.min(1, L + 0.25), base[1]); grad.addColorStop(1, base[0]);
      const pw = this.paint && this.paint.width, phh = this.paint && this.paint.height;
      const mk = this.markTinted;
      for (let i = 0; i < N; i++) {
        const t = (i + 0.5) / N, dP = t - c.ptrY, dW = t - c.waveY;
        const F = Math.min(1, c.ptrAmt * bump(dP, 0.115) + c.waveAmt * bump(dW, 0.094) + c.fan);
        const h = ((Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1 + 1) % 1;
        const shift = (c.ptrAmt * bump(dP, 0.1) * 0.032 + c.waveAmt * bump(dW, 0.075) * 0.028) * (0.55 + 0.9 * h) + shear * (t - 0.5);
        const x = bx - shift * bw, y = by + i * ph;
        ctx.fillStyle = grad; ctx.fillRect(x, y, bw, ph + 0.5);
        const rev = Math.max(0, Math.min(1, (F - 0.14) / 0.58));
        if (rev > 0 && this.paint) { ctx.globalAlpha = rev; ctx.drawImage(this.paint, 0, (i / N) * phh, pw, phh / N, bx, y, bw, ph + 0.5); ctx.globalAlpha = 1; }
        if (mk && i / N < c.brand * 1.03) { ctx.globalAlpha = 1 - 0.65 * rev; ctx.drawImage(mk, 0, (i / N) * mk.height, mk.width, mk.height / N, x, y, bw, ph + 0.5); ctx.globalAlpha = 1; }
        ctx.fillStyle = `rgba(40,30,10,${(gilt ? 0.34 : 0.14) + 0.45 * F})`; // the gap between two sheets
        ctx.fillRect(x, y + ph * 0.7, bw, Math.max(1, ph * (0.3 + 0.3 * F)));
      }
      // top board face
      const tfp = this.o.topF * bh, s0 = shear * -0.5 * bw;
      ctx.save(); ctx.fillStyle = this.o.board;
      ctx.beginPath();
      ctx.moveTo(bx - 0.012 * bw - s0, by - bt); ctx.lineTo(bx + 1.012 * bw - s0, by - bt);
      ctx.lineTo(bx + 0.96 * bw - s0, by - bt - tfp); ctx.lineTo(bx + 0.04 * bw - s0, by - bt - tfp); ctx.closePath();
      ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill();
      ctx.strokeStyle = 'rgba(230,200,130,.8)'; ctx.lineWidth = 1;
      ctx.strokeRect(bx + 0.09 * bw - s0, by - bt - tfp * 0.82, bw * 0.82, tfp * 0.64);
      ctx.restore();
      // the two boards
      ctx.fillStyle = this.o.board;
      ctx.fillRect(bx - 0.012 * bw + shear * 0.5 * bw, by - bt, bw * 1.024, bt);
      ctx.fillRect(bx - 0.012 * bw - shear * 0.5 * bw, by + bh, bw * 1.024, bt);
      ctx.fillStyle = 'rgba(0,0,0,.18)';
      ctx.fillRect(bx - 0.012 * bw - shear * 0.5 * bw, by + bh + bt * 0.55, bw * 1.024, bt * 0.45);
    }

    // 2D only: the mark is alpha; color it with the ink once.
    tint(m) {
      const c = document.createElement('canvas'); c.width = m.width; c.height = m.height;
      const x = c.getContext('2d'); x.drawImage(m, 0, 0);
      x.globalCompositeOperation = 'source-in'; x.fillStyle = this.o.ink; x.fillRect(0, 0, c.width, c.height);
      return c;
    }
  }

  // The hidden fore-edge painting. Old binders painted a landscape on the fanned edge, then gilded it shut.
  // METAPHOR HOOK: the painting. Here: a lapis field, a fine gilt lattice, a word and a line.
  function paintCanvas({ w = 1400, h = 560, word = '', line = '', bg = ['#3459C5', '#172a6b'], gold = '#e6c67a', size = 0.5 } = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, bg[0]); g.addColorStop(1, bg[1]);
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    // eight-point star lattice
    x.strokeStyle = gold; x.globalAlpha = 0.28; x.lineWidth = 1.4;
    const s = h / 3.2;
    for (let cy = -s; cy < h + s; cy += s) for (let cx = -s; cx < w + s; cx += s) {
      x.beginPath();
      for (let k = 0; k < 8; k++) {
        const a1 = (k / 8) * Math.PI * 2, a2 = ((k + 3) / 8) * Math.PI * 2;
        x.moveTo(cx + Math.cos(a1) * s * 0.5, cy + Math.sin(a1) * s * 0.5);
        x.lineTo(cx + Math.cos(a2) * s * 0.5, cy + Math.sin(a2) * s * 0.5);
      }
      x.stroke();
    }
    x.globalAlpha = 1;
    const vg = x.createRadialGradient(w / 2, h / 2, h * 0.1, w / 2, h / 2, w * 0.6);
    vg.addColorStop(0, 'rgba(20,32,90,0)'); vg.addColorStop(1, 'rgba(10,16,50,.55)');
    x.fillStyle = vg; x.fillRect(0, 0, w, h);
    // Whole words, shaped by the browser. Never draw Arabic letter by letter.
    x.direction = env.rtl ? 'rtl' : 'ltr'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffffff';
    let fs = Math.round(h * size);
    x.font = `800 ${fs}px ${IWD.font.display}`;
    const mw = x.measureText(word).width;
    if (mw > w * 0.84) { fs = Math.floor((fs * w * 0.84) / mw); x.font = `800 ${fs}px ${IWD.font.display}`; }
    x.fillText(word, w / 2, h * (line ? 0.44 : 0.5));
    if (line) { x.fillStyle = gold; x.font = `400 ${Math.round(h * 0.085)}px ${IWD.font.body}`; x.fillText(line, w / 2, h * 0.82); }
    return c;
  }

  // The ownership inscription: a small line and the reader's name, black on transparent (only alpha is used).
  function markCanvas({ w = 1400, h = 470, line = '', name = '' } = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.direction = env.rtl ? 'rtl' : 'ltr'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#000';
    x.font = `400 ${Math.round(h * 0.15)}px ${IWD.font.display}`;
    x.fillText(line, w / 2, h * 0.26);
    let fs = Math.round(h * 0.46);
    x.font = `900 ${fs}px ${IWD.font.display}`;
    const mw = x.measureText(name).width;
    if (mw > w * 0.86) { fs = Math.floor((fs * w * 0.86) / mw); x.font = `900 ${fs}px ${IWD.font.display}`; }
    x.fillText(name, w / 2, h * 0.6);
    x.fillRect(w * 0.3, h * 0.9, w * 0.4, Math.max(2, h * 0.012));
    return c;
  }

  IWD.Edge = Edge; IWD.paintCanvas = paintCanvas; IWD.markCanvas = markCanvas;
})();
