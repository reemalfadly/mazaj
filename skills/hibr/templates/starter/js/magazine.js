// magazine.js: the issue as an object. A 3D cover bends around a moving cylinder like a real sheet and turns open
// with scroll. Arabic books open with the spine on the RIGHT (the cover turns from left to right); in LTR the whole
// shape is mirrored in the vertex shader, so the textures still read the right way.
// Its own small WebGL canvas (#magGl), because it sits between DOM layers (the HTML spread is under it).
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env;

  const vert = `uniform float uS; uniform float uR; uniform float uAng; uniform float uFlip;
    varying vec2 vUv; varying float vShade; varying float vBend;
    void main(){
      vUv = vec2(uFlip < 0.0 ? 1.0 - uv.x : uv.x, uv.y);
      vec2 dir = vec2(-cos(uAng), sin(uAng)), perp = vec2(-dir.y, dir.x);
      vec2 A = dir * uS, q = position.xy - A;
      float d = dot(q, dir), t = dot(q, perp);
      vec3 p = vec3(position.xy, 0.0); vShade = 1.0; vBend = 0.0;
      if (d > 0.0) {
        float th = d / uR;
        if (th < 3.14159) {   // on the cylinder
          p.xy = A + dir * (uR * sin(th)) + perp * t; p.z = uR * (1.0 - cos(th));
          vShade = 0.72 + 0.28 * abs(cos(th)); vBend = exp(-pow((th - 1.25) * 2.4, 2.0));
        } else {              // past the cylinder: flat again, on the far side
          p.xy = A - dir * (d - 3.14159 * uR) + perp * t; p.z = 2.0 * uR; vShade = 0.97;
        }
      }
      p.z += 0.6; p.x *= uFlip;   // RTL space -> LTR mirror
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`;
  const frag = `uniform sampler2D uFront; uniform sampler2D uBack; uniform float uFlip; varying vec2 vUv; varying float vShade; varying float vBend;
    void main(){
      bool front = uFlip < 0.0 ? !gl_FrontFacing : gl_FrontFacing;   // mirroring flips the triangle winding
      vec4 c = front ? texture2D(uFront, vUv) : texture2D(uBack, vec2(1.0 - vUv.x, vUv.y));
      gl_FragColor = vec4(c.rgb * vShade + vBend * 0.10, 1.0); }`;

  // Text for the cover and the back comes from the DOM (data attributes and the note page), so it is filled like any other copy.
  function wrap(g, text, maxW) {
    const ws = text.split(/\s+/), out = []; let cur = '';
    for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }
    if (cur) out.push(cur); return out;
  }
  const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  // METAPHOR HOOK: the cover. Ink rings with one ember ring, the calligraphic name, the issue title in heavy weight.
  function drawCover(W, H, d) {
    const s = Math.min(2, 1100 / W), c = document.createElement('canvas'); c.width = W * s; c.height = H * s;
    const g = c.getContext('2d', { willReadFrequently: true }), w = c.width, h = c.height;
    IWD.art.inkRings(g, w, h, { seed: 14, drops: 2, rings: 22, tones: ['#2a46c4', '#132058', '#5d7bf0', '#0f1a45'], bg: '#0a0f1e', ember: css('--accent') || '#fe9140' });
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, 'rgba(10,15,30,.8)'); grd.addColorStop(0.32, 'rgba(10,15,30,0)'); grd.addColorStop(0.6, 'rgba(10,15,30,0)'); grd.addColorStop(1, 'rgba(10,15,30,.92)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    const m = w * 0.08, x = env.rtl ? w - m : m;
    g.direction = env.rtl ? 'rtl' : 'ltr'; g.textAlign = 'start'; g.textBaseline = 'alphabetic'; g.fillStyle = '#f3f6ff';
    g.font = `700 ${w * 0.25}px ${css('--font-callig')}`; g.fillText(d.word, x, h * 0.24);
    g.font = `500 ${w * 0.036}px ${css('--font-body')}`; g.fillStyle = 'rgba(236,240,255,.86)'; g.fillText(d.issue, x, h * 0.31);
    g.fillStyle = '#fff'; g.font = `800 ${w * 0.11}px ${css('--font-display')}`;
    g.fillText(d.title1, x, h * 0.79); g.fillText(d.title2, x, h * 0.79 + w * 0.12);
    g.font = `400 ${w * 0.034}px ${css('--font-body')}`; g.fillStyle = 'rgba(236,240,255,.86)'; g.fillText(d.sub, x, h * 0.95);
    return tex(c);
  }
  function drawBack(W, H, d) {
    const s = Math.min(2, 1100 / W), c = document.createElement('canvas'); c.width = W * s; c.height = H * s;
    const g = c.getContext('2d'), w = c.width, h = c.height, m = w * 0.1, x = env.rtl ? w - m : m;
    g.fillStyle = '#eef1f8'; g.fillRect(0, 0, w, h);
    const sh = env.rtl ? g.createLinearGradient(0, 0, w * 0.12, 0) : g.createLinearGradient(w, 0, w * 0.88, 0); // the gutter shadow at the spine side
    sh.addColorStop(0, 'rgba(20,30,70,.16)'); sh.addColorStop(1, 'rgba(20,30,70,0)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
    g.direction = env.rtl ? 'rtl' : 'ltr'; g.textAlign = 'start';
    g.fillStyle = '#16244f'; g.font = `800 ${w * 0.085}px ${css('--font-display')}`; g.fillText(d.noteH, x, h * 0.14);
    g.fillStyle = '#1a1e25'; g.font = `400 ${w * 0.04}px ${css('--font-body')}`;
    let y = h * 0.24; for (const l of wrap(g, d.note, w - m * 2)) { g.fillText(l, x, y); y += w * 0.078; }
    g.fillStyle = '#5f636b'; g.font = `500 ${w * 0.036}px ${css('--font-body')}`; g.fillText(d.sig, x, y + w * 0.06);
    g.strokeStyle = '#2d4fd6'; g.lineWidth = w * 0.004; g.beginPath(); // a signature stroke in ink
    const k = env.rtl ? -1 : 1; g.moveTo(x, y + w * 0.1); g.bezierCurveTo(x + k * w * 0.08, y + w * 0.16, x + k * w * 0.16, y + w * 0.06, x + k * w * 0.26, y + w * 0.12); g.stroke();
    return tex(c);
  }
  function tex(c) { const t = new window.THREE.CanvasTexture(c); t.colorSpace = window.THREE.NoColorSpace; t.anisotropy = 4; return t; }
  const inOutCubic = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  IWD.magazine = function (canvas, spread, section) {
    const THREE = window.THREE;
    const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    r.setClearColor(0x000000, 0); r.outputColorSpace = THREE.LinearSRGBColorSpace;
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(18, 1, 1, 10000), group = new THREE.Group(); scene.add(group);
    const flip = env.rtl ? 1 : -1;
    const mat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide,
      uniforms: { uS: { value: 0 }, uR: { value: 40 }, uAng: { value: 0.3 }, uFlip: { value: flip }, uFront: { value: null }, uBack: { value: null } } });
    const note = spread.querySelector('.page-note');
    const data = () => ({ word: section.dataset.word, issue: section.dataset.issue, title1: section.dataset.title1, title2: section.dataset.title2, sub: section.dataset.sub,
      noteH: note.querySelector('h2').textContent, note: note.querySelector('p').textContent, sig: note.querySelector('.sig').textContent });
    const M = { p: 0, px: 0, py: 0, visible: false, mesh: null, block: null, W: 0, H: 0 };

    M.layout = function () {
      const vw = innerWidth, vh = innerHeight; M.mobile = vw < 760;
      const W = M.mobile ? Math.min(vw * 0.78, (vh * 0.64) / 1.32) : Math.min(vw * 0.3, (vh * 0.74) / 1.32, 430), H = W * 1.32; M.W = W; M.H = H;
      r.setPixelRatio(Math.min(devicePixelRatio, M.mobile ? 1.5 : 2)); r.setSize(vw, vh, false);
      cam.aspect = vw / vh; const dist = vh / 2 / Math.tan(THREE.MathUtils.degToRad(9)); // one world unit = one CSS pixel at z = 0
      cam.position.set(0, 0, dist); cam.near = dist * 0.55; cam.far = dist * 1.6; cam.updateProjectionMatrix();
      if (M.mesh) { M.mesh.geometry.dispose(); group.remove(M.mesh); mat.uniforms.uFront.value.dispose(); mat.uniforms.uBack.value.dispose(); }
      const geo = new THREE.PlaneGeometry(W, H, 64, 40); geo.translate(-W / 2, 0, 0); // the spine sits at x = 0 (RTL space)
      M.mesh = new THREE.Mesh(geo, mat); group.add(M.mesh);
      if (M.block) { M.block.geometry.dispose(); group.remove(M.block); }
      const side = new THREE.MeshBasicMaterial({ color: 0xdfe4ee }), top = new THREE.MeshBasicMaterial({ color: 0xf3f5fa });
      M.block = new THREE.Mesh(new THREE.BoxGeometry(W - 2, H - 2, 7), [side, side, side, side, top, side]); // the pages under the cover
      M.block.position.set((-W / 2) * flip, 0, -5); group.add(M.block);
      const d = data(); mat.uniforms.uFront.value = drawCover(W, H, d); mat.uniforms.uBack.value = drawBack(W, H, d);
      spread.style.setProperty('--pw', W + 'px'); spread.style.setProperty('--ph', H + 'px');
      M.set(M.p);
    };
    // p: 0..1 scroll progress. 0-0.28 the closed issue settles toward the reader; 0.3-0.92 the cover turns.
    M.set = function (p) {
      M.p = p; const W = M.W, H = M.H;
      const tiltP = Math.min(1, p / 0.28), openP = Math.max(0, Math.min(1, (p - 0.3) / 0.62)), e = inOutCubic(openP);
      const ang = 0.38 * (1 - e), R = Math.max(1.2, W * 0.12 * Math.sin(Math.PI * Math.min(1, openP * 1.05)) + 1.2); // the bend is strongest mid-turn
      const s0 = W * Math.cos(ang) + (H / 2) * Math.sin(ang) + 4, s1 = (-Math.PI * R) / 2;
      const u = mat.uniforms; u.uAng.value = ang; u.uR.value = R; u.uS.value = s0 + (s1 - s0) * e;
      const gx = (M.mobile ? W / 2 : (W / 2) * (1 - e)) * flip, settle = 1 - inOutCubic(tiltP);
      group.position.set(gx, -H * 0.02 * settle, 0);
      group.rotation.set(0.55 * settle + M.py * 0.06 * settle, (-0.35 * settle + M.px * 0.1 * settle) * flip, 0.06 * settle * flip);
      spread.style.setProperty('--spine', `calc(50% + ${gx}px)`); spread.style.setProperty('--open', e.toFixed(3));
      spread.style.opacity = tiltP >= 1 ? 1 : 0; M.block.visible = tiltP < 1;
    };
    M.pointer = (x, y) => { M.px = x; M.py = y; M.set(M.p); };
    M.render = () => { if (M.visible) r.render(scene, cam); };
    M.layout();
    return M;
  };

  // No WebGL: the HTML spread is the still. On a phone only the contents page shows, centered.
  IWD.magazine.still = function (spread) {
    const small = env.small(), pw = Math.min(380, innerWidth * 0.84), ph = Math.min(pw * 1.32, innerHeight * 0.8);
    spread.style.setProperty('--pw', pw + 'px'); spread.style.setProperty('--ph', ph + 'px');
    spread.style.setProperty('--spine', small ? `calc(50% + ${(pw / 2) * (env.rtl ? 1 : -1)}px)` : '50%');
    spread.querySelector('.page-note').hidden = small;
  };
})();
