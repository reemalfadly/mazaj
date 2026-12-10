// ink-fluid.js: the medium. A light Stable Fluids simulation on three.js (WebGL2 + half-float targets).
// Night: the medium glows. Day/paper: the paper drinks the pigment.
// METAPHOR HOOK: the same solver becomes smoke, water, light or sand by changing tones, dissipation and curl.
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env;
  IWD.medium = { ok: false, splat() {}, burst() {}, writeWord() {}, clear() {}, setScene() {}, renderer: null, after: new Set() };
  if (env.noGL) { document.documentElement.classList.add('no-gl'); return; }
  const THREE = window.THREE;
  THREE.ColorManagement.enabled = false; // colors here are raw shader values, not sRGB swatches

  const vert = `varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB; uniform vec2 texel;
    void main(){ vUv = position.xy * 0.5 + 0.5; vL = vUv - vec2(texel.x,0.); vR = vUv + vec2(texel.x,0.); vT = vUv + vec2(0.,texel.y); vB = vUv - vec2(0.,texel.y);
      gl_Position = vec4(position.xy, 0.0, 1.0); }`;
  const noise = `float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
    float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }`;
  const frag = {
    clear: `varying vec2 vUv; uniform sampler2D uTex; uniform float value; void main(){ gl_FragColor = value * texture2D(uTex, vUv); }`,
    splat: `varying vec2 vUv; uniform sampler2D uTarget; uniform float aspect; uniform vec3 color; uniform vec2 point; uniform float radius;
      void main(){ vec2 p = vUv - point; p.x *= aspect; vec3 s = exp(-dot(p,p)/radius) * color; gl_FragColor = vec4(texture2D(uTarget, vUv).xyz + s, 1.0); }`,
    // Dye in the shape of a word: an alpha mask drawn on a 2D canvas, with a grainy edge that bleeds like ink in paper.
    mask: `varying vec2 vUv; uniform sampler2D uTarget; uniform sampler2D uMask; uniform vec3 color; uniform float amount; uniform float time; ${noise}
      void main(){ float m = texture2D(uMask, vUv).a; float g = 0.65 + 0.7*n(vUv*90.0 + time*0.6);
        gl_FragColor = vec4(texture2D(uTarget, vUv).xyz + color * m * amount * g, 1.0); }`,
    advect: `varying vec2 vUv; uniform sampler2D uVelocity; uniform sampler2D uSource; uniform vec2 texel; uniform float dt; uniform float dissipation;
      void main(){ vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texel; gl_FragColor = vec4(texture2D(uSource, coord).xyz / (1.0 + dissipation * dt), 1.0); }`,
    divergence: `varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB; uniform sampler2D uVelocity;
      void main(){ float L = texture2D(uVelocity, vL).x; float R = texture2D(uVelocity, vR).x; float T = texture2D(uVelocity, vT).y; float B = texture2D(uVelocity, vB).y;
        vec2 C = texture2D(uVelocity, vUv).xy; if(vL.x < 0.0) L = -C.x; if(vR.x > 1.0) R = -C.x; if(vT.y > 1.0) T = -C.y; if(vB.y < 0.0) B = -C.y;
        gl_FragColor = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0); }`,
    curl: `varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB; uniform sampler2D uVelocity;
      void main(){ float L = texture2D(uVelocity, vL).y; float R = texture2D(uVelocity, vR).y; float T = texture2D(uVelocity, vT).x; float B = texture2D(uVelocity, vB).x;
        gl_FragColor = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0); }`,
    vorticity: `varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB; uniform sampler2D uVelocity; uniform sampler2D uCurl; uniform float curl; uniform float dt;
      void main(){ float L = texture2D(uCurl, vL).x; float R = texture2D(uCurl, vR).x; float T = texture2D(uCurl, vT).x; float B = texture2D(uCurl, vB).x; float C = texture2D(uCurl, vUv).x;
        vec2 f = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L)); f /= length(f) + 0.0001; f *= curl * C; f.y *= -1.0;
        vec2 v = texture2D(uVelocity, vUv).xy + f * dt; gl_FragColor = vec4(clamp(v, -1000.0, 1000.0), 0.0, 1.0); }`,
    pressure: `varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB; uniform sampler2D uPressure; uniform sampler2D uDivergence;
      void main(){ float L = texture2D(uPressure, vL).x; float R = texture2D(uPressure, vR).x; float T = texture2D(uPressure, vT).x; float B = texture2D(uPressure, vB).x;
        gl_FragColor = vec4((L + R + B + T - texture2D(uDivergence, vUv).x) * 0.25, 0.0, 0.0, 1.0); }`,
    gradient: `varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB; uniform sampler2D uPressure; uniform sampler2D uVelocity;
      void main(){ float L = texture2D(uPressure, vL).x; float R = texture2D(uPressure, vR).x; float T = texture2D(uPressure, vT).x; float B = texture2D(uPressure, vB).x;
        gl_FragColor = vec4(texture2D(uVelocity, vUv).xy - vec2(R - L, T - B), 0.0, 1.0); }`,
    display: `varying vec2 vUv; uniform sampler2D uDye; uniform float paper; uniform float strength; uniform vec3 pigment;
      void main(){ vec3 d = max(texture2D(uDye, vUv).rgb, 0.0) * strength; vec3 c = 1.0 - exp(-d * 1.35);
        float a = clamp(max(max(c.r, c.g), c.b), 0.0, 0.92);
        if (paper > 0.5) { vec3 hue = c / max(a, 0.0001); vec3 pig = mix(pigment, pigment * (0.55 + hue * 0.9), 0.55); float pa = pow(a, 0.85) * 0.8; gl_FragColor = vec4(pig * pa, pa); }
        else gl_FragColor = vec4(c, a); }`,
  };

  class Fluid {
    constructor(r, o) {
      this.r = r; this.simRes = o.simRes; this.dyeRes = o.dyeRes;
      this.params = { velDiss: 0.35, dyeDiss: 0.9, curl: 26, pressureIt: o.pressureIt || 16, pressureDecay: 0.8 };
      this.scene = new THREE.Scene(); this.cam = new THREE.Camera();
      const g = new THREE.BufferGeometry(); // one oversized triangle covers the screen (cheaper than a quad)
      g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
      this.mesh = new THREE.Mesh(g); this.mesh.frustumCulled = false; this.scene.add(this.mesh);
      const uniforms = () => ({
        texel: { value: new THREE.Vector2() }, uTex: { value: null }, value: { value: 0 }, uTarget: { value: null }, aspect: { value: 1 },
        color: { value: new THREE.Vector3() }, point: { value: new THREE.Vector2() }, radius: { value: 0.001 }, uMask: { value: null }, amount: { value: 0 },
        time: { value: 0 }, uVelocity: { value: null }, uSource: { value: null }, dt: { value: 0.016 }, dissipation: { value: 0 }, uCurl: { value: null },
        curl: { value: 0 }, uPressure: { value: null }, uDivergence: { value: null }, uDye: { value: null }, paper: { value: 0 }, strength: { value: 1 },
        pigment: { value: new THREE.Color(0x1f3a9a) },
      });
      this.m = {};
      for (const k in frag) this.m[k] = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag[k], depthTest: false, depthWrite: false, uniforms: uniforms() });
      Object.assign(this.m.display, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
      this.resize();
    }
    rt(w, h) { return new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false }); }
    pair(w, h) { const p = { a: this.rt(w, h), b: this.rt(w, h) }; p.swap = () => { const t = p.a; p.a = p.b; p.b = t; }; return p; }
    size(base) { const a = innerWidth / innerHeight; return a > 1 ? [Math.round(base * a), base] : [base, Math.round(base / a)]; }
    resize() {
      const [sw, sh] = this.size(this.simRes), [dw, dh] = this.size(this.dyeRes);
      if (this.vel) { [this.vel, this.dye, this.prs].forEach((p) => { p.a.dispose(); p.b.dispose(); }); this.div.dispose(); this.crl.dispose(); }
      this.vel = this.pair(sw, sh); this.prs = this.pair(sw, sh); this.dye = this.pair(dw, dh); this.div = this.rt(sw, sh); this.crl = this.rt(sw, sh);
      this.simTexel = new THREE.Vector2(1 / sw, 1 / sh); this.dyeTexel = new THREE.Vector2(1 / dw, 1 / dh); this.aspect = innerWidth / innerHeight;
    }
    pass(mat, target) { this.mesh.material = mat; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }
    splat(x, y, dx, dy, color, radius) { // x,y in 0..1 from bottom-left
      const m = this.m.splat, u = m.uniforms; u.aspect.value = this.aspect; u.point.value.set(x, y); u.radius.value = radius / 100;
      u.uTarget.value = this.vel.a.texture; u.color.value.set(dx, dy, 0); this.pass(m, this.vel.b); this.vel.swap();
      u.uTarget.value = this.dye.a.texture; u.color.value.set(color[0], color[1], color[2]); this.pass(m, this.dye.b); this.dye.swap();
    }
    maskDye(tex, color, amount, time) {
      const u = this.m.mask.uniforms; u.uTarget.value = this.dye.a.texture; u.uMask.value = tex; u.color.value.set(...color); u.amount.value = amount; u.time.value = time;
      this.pass(this.m.mask, this.dye.b); this.dye.swap();
    }
    clear() {
      const m = this.m.clear; m.uniforms.value.value = 0;
      m.uniforms.uTex.value = this.dye.a.texture; this.pass(m, this.dye.b); this.dye.swap();
      m.uniforms.uTex.value = this.vel.a.texture; this.pass(m, this.vel.b); this.vel.swap();
    }
    step(dt) {
      const M = this.m, P = this.params;
      for (const k of ['curl', 'vorticity', 'divergence', 'pressure', 'gradient', 'advect']) M[k].uniforms.texel.value.copy(this.simTexel);
      M.curl.uniforms.uVelocity.value = this.vel.a.texture; this.pass(M.curl, this.crl);
      M.vorticity.uniforms.uVelocity.value = this.vel.a.texture; M.vorticity.uniforms.uCurl.value = this.crl.texture;
      M.vorticity.uniforms.curl.value = P.curl; M.vorticity.uniforms.dt.value = dt; this.pass(M.vorticity, this.vel.b); this.vel.swap();
      M.divergence.uniforms.uVelocity.value = this.vel.a.texture; this.pass(M.divergence, this.div);
      M.clear.uniforms.uTex.value = this.prs.a.texture; M.clear.uniforms.value.value = P.pressureDecay; this.pass(M.clear, this.prs.b); this.prs.swap();
      M.pressure.uniforms.uDivergence.value = this.div.texture;
      for (let i = 0; i < P.pressureIt; i++) { M.pressure.uniforms.uPressure.value = this.prs.a.texture; this.pass(M.pressure, this.prs.b); this.prs.swap(); }
      M.gradient.uniforms.uPressure.value = this.prs.a.texture; M.gradient.uniforms.uVelocity.value = this.vel.a.texture; this.pass(M.gradient, this.vel.b); this.vel.swap();
      const A = M.advect.uniforms; A.dt.value = dt;
      A.uVelocity.value = this.vel.a.texture; A.uSource.value = this.vel.a.texture; A.dissipation.value = P.velDiss; this.pass(M.advect, this.vel.b); this.vel.swap();
      A.texel.value.copy(this.simTexel); A.uVelocity.value = this.vel.a.texture; A.uSource.value = this.dye.a.texture; A.dissipation.value = P.dyeDiss; this.pass(M.advect, this.dye.b); this.dye.swap();
    }
    display(o) {
      const u = this.m.display.uniforms; u.uDye.value = this.dye.a.texture; u.paper.value = o.paper; u.strength.value = o.strength; u.pigment.value.setRGB(...o.pigment);
      this.mesh.material = this.m.display; this.r.setRenderTarget(null); this.r.render(this.scene, this.cam);
    }
  }

  // ---- Boot: feature-detect, then size everything to a budget.
  let renderer, fluid;
  try {
    const cv = document.getElementById('medium');
    renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
    const gl = renderer.getContext();
    const ok = renderer.capabilities.isWebGL2 && (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    if (!ok) throw new Error('no float render targets');
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    // Pixel budget: never render the medium at full retina density; it is soft by nature.
    renderer.setPixelRatio(Math.min(devicePixelRatio, env.small() ? 1.25 : 1.5));
    renderer.setSize(innerWidth, innerHeight, false);
    fluid = new Fluid(renderer, env.small() ? { simRes: 96, dyeRes: 384 } : { simRes: 128, dyeRes: 640 });
    // Some mobile GPUs announce half-float targets and then render black: verify one target really works.
    renderer.setRenderTarget(fluid.vel.a);
    const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    renderer.setRenderTarget(null);
    if (!complete) throw new Error('half-float render target incomplete');
    // If the GPU drops the context (tab switch on phones, driver reset), fall back to the still version.
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); document.documentElement.classList.add('no-gl'); }, { once: true });
  } catch (e) {
    console.warn('[mockup] WebGL medium unavailable, using the still version:', e.message);
    document.documentElement.classList.add('no-gl'); env.noGL = true; return;
  }

  // Scene state, set per screen by main.js.
  const S = { paper: 0, strength: 1, trail: 1, ambient: false, tone: [0.1, 0.19, 0.82], pigment: [0.12, 0.23, 0.6], mask: null, maskAmt: 0, maskColor: [0.45, 0.62, 1.5] };
  const GAIN = 0.55; // the medium answers the action and never drowns the text

  // Pointer trail (desktop only; on touch the medium answers taps, not every finger move).
  const pending = []; let lastP = null;
  addEventListener('pointermove', (e) => {
    if (env.RM || env.TOUCH) return;
    if (lastP) { const dx = e.clientX - lastP.x, dy = e.clientY - lastP.y; if (Math.abs(dx) + Math.abs(dy) > 1) pending.push({ x: e.clientX / innerWidth, y: 1 - e.clientY / innerHeight, dx, dy }); }
    lastP = { x: e.clientX, y: e.clientY };
  }, { passive: true });

  IWD.ticker.add((time, dt) => {
    if (!env.RM) {
      if (pending.length && S.trail > 0) {
        let sx = 0, sy = 0, dx = 0, dy = 0; const n = pending.length;
        for (const p of pending) { sx += p.x; sy += p.y; dx += p.dx; dy += p.dy; }
        fluid.splat(sx / n, sy / n, dx * 8, -dy * 8, S.tone.map((c) => c * 0.2 * S.trail), env.small() ? 0.18 : 0.1);
      }
      pending.length = 0;
      if (S.mask && S.maskAmt > 0) fluid.maskDye(S.mask, S.maskColor, S.maskAmt, time);
      if (S.ambient && Math.random() < dt * 0.9) { // a slow breath so the hero is never dead
        const a = Math.random() * 6.28;
        fluid.splat(0.3 + Math.random() * 0.4, 0.3 + Math.random() * 0.4, Math.cos(a) * 140, Math.sin(a) * 140, S.tone.map((c) => c * 0.16), 0.4);
      }
      fluid.step(dt);
    }
    renderer.autoClear = true;
    fluid.display({ paper: S.paper, strength: S.strength, pigment: S.pigment });
    renderer.autoClear = false;
    IWD.medium.after.forEach((fn) => fn(time)); // ceremony particles draw on top, same canvas
  });

  IWD.quality.onChange((lvl) => { // step down: fewer pressure iterations, then smaller dye
    if (lvl === 1) fluid.params.pressureIt = 10;
    if (lvl === 0) { fluid.params.pressureIt = 6; fluid.dyeRes = Math.round(fluid.dyeRes * 0.6); fluid.resize(); }
  });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { renderer.setSize(innerWidth, innerHeight, false); fluid.resize(); }, 150); });

  // Draw text on a full-viewport 2D canvas. Whole words, RTL-aware: the browser shapes the Arabic for us.
  function textCanvas(lines) {
    const c = document.createElement('canvas'); c.width = innerWidth; c.height = innerHeight;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.direction = env.rtl ? 'rtl' : 'ltr'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
    for (const l of lines) { g.font = l.font; g.fillText(l.text, l.x, l.y); }
    return { c, g };
  }

  Object.assign(IWD.medium, {
    ok: true, renderer, fluid, S, textCanvas,
    // Pixel coordinates in, velocity in px/s.
    splat(px, py, vx, vy, color, r = 0.2) { fluid.splat(px / innerWidth, 1 - py / innerHeight, vx, -vy, color.map((c) => c * GAIN), r); },
    burst(px, py, color, n = 8, power = 520, r = 0.06) {
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + Math.random() * 0.4; this.splat(px + Math.cos(a) * 6, py + Math.sin(a) * 6, Math.cos(a) * power, Math.sin(a) * power, color.map((c) => c * 0.5), r); }
    },
    clear() { fluid.clear(); },
    // The signature move: the medium writes a word. Returns a promise that resolves when the word has dissolved.
    async writeWord(text, font, x, y, o = {}) {
      const { c } = textCanvas([{ text, font, x, y }]);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.NoColorSpace;
      S.mask = tex; S.maskColor = o.color || IWD.tone('--medium-glow'); fluid.params.velDiss = 2.6;
      await IWD.tween({ from: 0, to: o.amount || 0.075, dur: 900, ease: (t) => t * t, onUpdate: (v) => (S.maskAmt = v) });
      await IWD.wait(350);
      await IWD.tween({ from: S.maskAmt, to: 0, dur: 500, onUpdate: (v) => (S.maskAmt = v) });
      S.mask = null; fluid.params.velDiss = 0.35; tex.dispose();
    },
    // A still frame for reduced motion: bloom the medium in fixed steps, then stop stepping.
    still(x = 0.5, y = 0.62) {
      fluid.splat(x, y, 0, -260, [0.25, 0.4, 1.4], 0.42);
      for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.28; fluid.splat(x + Math.cos(a) * 0.02, y + Math.sin(a) * 0.02, Math.cos(a) * 300, Math.sin(a) * 300 - 120, [0.08, 0.15, 0.6], 0.15); }
      for (let i = 0; i < 70; i++) fluid.step(1 / 60);
    },
  });
})();
