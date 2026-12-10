// card3d.js: the membership card as a metal object. A physical material (MeshPhysicalMaterial) with
// directional brushing (anisotropy), a real engraving (bump from the height layer), an iridescent foil emblem
// that shifts with the viewing angle, a bevelled edge that catches light, a light studio that turns around it,
// and gold dust in the air. One WebGL renderer for the whole page; the canvas moves between slots.
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env;
  if (env.noGL) { IWD.Stage = null; return; }
  const THREE = window.THREE, art = IWD.art;
  const W = 8.56, H = 5.4, R = 0.36, DEPTH = 0.07; // centimetres of a real card: the camera numbers stay readable

  // A product-photography studio rendered once into an environment map (PMREM): bright soft boxes over darkness.
  // Their reflections are what make metal look like metal. METAPHOR HOOK: the studio's colors are the brand's light.
  function studioEnv(renderer) {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x050307);
    const box = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    // The broad graded panel above the camera lights the face; it slides across the card when the studio turns.
    const grad = document.createElement('canvas'); grad.width = 8; grad.height = 256; const gg = grad.getContext('2d');
    const lg = gg.createLinearGradient(0, 0, 0, 256); lg.addColorStop(0, '#fff8ee'); lg.addColorStop(0.5, '#d8b898'); lg.addColorStop(1, '#5a3a48'); gg.fillStyle = lg; gg.fillRect(0, 0, 8, 256);
    const gt = new THREE.CanvasTexture(grad); gt.colorSpace = THREE.SRGBColorSpace;
    const front = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), new THREE.MeshBasicMaterial({ map: gt, color: new THREE.Color(1, 1, 1).multiplyScalar(3.2), side: THREE.DoubleSide }));
    front.position.set(0.8, 1.6, 11); front.lookAt(0, 0, 0); s.add(front);
    box(2.2, 9, -9, 1, 7, 0xd8dcff, 4.5); // cool edge strip
    box(2.2, 9, 10, 0, 5, 0xffd2a8, 5);   // warm edge strip
    box(16, 0.8, 0, 9, -2, 0xffffff, 5);  // top strip
    box(6, 3, -4, -7, 6, 0xb88cff, 1.2);  // faint violet bounce from below
    box(3, 3, 10, -3, -6, 0xffc89a, 3);   // copper kick from behind
    const pm = new THREE.PMREMGenerator(renderer), tex = pm.fromScene(s, 0.02).texture; pm.dispose(); return tex;
  }

  // A rounded CR80 slab, extruded with a small bevel. Front and back caps get their own UVs and material groups.
  function cardGeometry() {
    const sh = new THREE.Shape(), x = -W / 2, y = -H / 2;
    sh.moveTo(x + R, y); sh.lineTo(x + W - R, y); sh.quadraticCurveTo(x + W, y, x + W, y + R); sh.lineTo(x + W, y + H - R);
    sh.quadraticCurveTo(x + W, y + H, x + W - R, y + H); sh.lineTo(x + R, y + H); sh.quadraticCurveTo(x, y + H, x, y + H - R);
    sh.lineTo(x, y + R); sh.quadraticCurveTo(x, y, x + R, y);
    const g = new THREE.ExtrudeGeometry(sh, { depth: DEPTH, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.022, bevelSegments: 4, curveSegments: 18 });
    g.translate(0, 0, -DEPTH / 2);
    const pos = g.attributes.position, uv = g.attributes.uv, n = g.attributes.normal;
    for (let i = 0; i < pos.count; i++) { // planar UVs from position; the back is mirrored so its art reads correctly
      const u = (pos.getX(i) + W / 2) / W, v = (pos.getY(i) + H / 2) / H;
      if (Math.abs(n.getZ(i)) > 0.5) uv.setXY(i, pos.getZ(i) > 0 ? u : 1 - u, v);
    }
    const caps = g.groups[0], sides = g.groups[1], half = caps.count / 2;
    g.clearGroups(); g.addGroup(caps.start, half, 2); g.addGroup(caps.start + half, half, 0); g.addGroup(sides.start, sides.count, 1);
    if (pos.getZ(g.index ? g.index.getX(caps.start) : caps.start) > 0) { g.clearGroups(); g.addGroup(caps.start, half, 0); g.addGroup(caps.start + half, half, 2); g.addGroup(sides.start, sides.count, 1); }
    return g;
  }
  const tex = (canvas, color) => { const t = new THREE.CanvasTexture(canvas); t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; return t; };

  class Card {
    constructor(tier, data, geo) {
      const a = (this.art = new art.CardArt(tier, data)); this.tier = tier;
      this.tx = { color: tex(a.color, true), height: tex(a.height), orm: tex(a.orm), foil: tex(a.foil) };
      this.bx = { color: tex(a.back.color, true), height: tex(a.back.height), orm: tex(a.back.orm) };
      const founder = tier === 'founder';
      // Tune: anisotropy (brushing streak), clearcoat (lacquer), bumpScale (engraving depth), iridescence IOR/thickness (foil hues).
      const common = { metalness: 1, roughness: 1, anisotropy: 0.5, anisotropyRotation: 0, clearcoat: founder ? 0.3 : 0.12, clearcoatRoughness: 0.2, bumpScale: 3.2 };
      this.front = new THREE.MeshPhysicalMaterial({ ...common, map: this.tx.color, bumpMap: this.tx.height, roughnessMap: this.tx.orm, metalnessMap: this.tx.orm,
        iridescence: 1, iridescenceMap: this.tx.foil, iridescenceIOR: 1.9, iridescenceThicknessRange: [360, 640] });
      this.back = new THREE.MeshPhysicalMaterial({ ...common, map: this.bx.color, bumpMap: this.bx.height, roughnessMap: this.bx.orm, metalnessMap: this.bx.orm });
      this.side = new THREE.MeshPhysicalMaterial({ color: founder ? 0xd9a77c : 0xe8d2a6, metalness: 1, roughness: 0.16, clearcoat: 0.4 });
      this.mesh = new THREE.Mesh(geo, [this.front, this.side, this.back]);
      this.group = new THREE.Group(); this.group.add(this.mesh);
    }
    refresh() { this.art.compose(); this.tx.color.needsUpdate = this.tx.height.needsUpdate = this.tx.orm.needsUpdate = true; }
    refreshBack() { this.art.drawBack(); this.bx.color.needsUpdate = this.bx.height.needsUpdate = this.bx.orm.needsUpdate = true; }
    redrawAll() { this.art.drawBase(); this.art.drawFoil(); this.tx.foil.needsUpdate = true; this.refreshBack(); this.refresh(); }
  }

  // Gold dust: points drifting upward, twinkling, brighter where the studio light sweeps (uSweep).
  function dust(n) {
    const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), r = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - 0.5) * 30; p[i * 3 + 1] = (Math.random() - 0.5) * 18; p[i * 3 + 2] = (Math.random() - 0.5) * 16 - 2; for (let k = 0; k < 4; k++) r[i * 4 + k] = Math.random(); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 4));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uT: { value: 0 }, uK: { value: 1 }, uDpr: { value: 1 }, uSweep: { value: 0 } },
      vertexShader: `attribute vec4 aR; uniform float uT; uniform float uDpr; uniform float uSweep; varying float vA;
        void main(){ vec3 p = position; p.y = mod(p.y + uT * (0.12 + aR.x * 0.25) + 9.0, 18.0) - 9.0;
          p.x += sin(uT * 0.3 + aR.y * 6.28) * 0.5; p.z += cos(uT * 0.21 + aR.z * 6.28) * 0.4;
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
          float tw = 0.45 + 0.55 * sin(uT * (1.0 + aR.w * 2.0) + aR.x * 40.0);
          float sw = exp(-pow((p.x - uSweep) * 0.35, 2.0)) * 1.6;
          vA = tw * (0.25 + sw); gl_PointSize = (1.2 + aR.z * 2.6) * uDpr * (16.0 / -mv.z); }`,
      fragmentShader: `uniform float uK; varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float d = dot(c,c); if (d > 0.25) discard;
          float s = smoothstep(0.25, 0.0, d); gl_FragColor = vec4(vec3(1.0, 0.78, 0.48) * s * vA * uK, s * vA * uK); }` });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; return pts;
  }

  // The trace: a tube around the card whose drawn length is uP, with a bright head. It draws the edge first.
  function trace() {
    const pts = [], x = -W / 2 - 0.03, y = -H / 2 - 0.03, w = W + 0.06, h = H + 0.06, r = R + 0.02;
    const seg = (cx, cy, a0) => { for (let i = 0; i <= 8; i++) { const a = a0 + (i / 8) * (Math.PI / 2); pts.push(new THREE.Vector3(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0.05)); } };
    seg(x + w - r, y + r, -Math.PI / 2); seg(x + w - r, y + h - r, 0); seg(x + r, y + h - r, Math.PI / 2); seg(x + r, y + r, Math.PI); pts.push(pts[0].clone());
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.05), 400, 0.02, 6, false);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uP: { value: 0 }, uFade: { value: 1 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform float uP; uniform float uFade; varying vec2 vUv; void main(){ if (vUv.x > uP) discard; float head = exp(-pow((uP - vUv.x) * 60.0, 2.0));
        vec3 c = mix(vec3(1.0, 0.72, 0.45), vec3(1.0), head); gl_FragColor = vec4(c * (0.55 + head * 3.0) * uFade, 1.0); }` });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; return mesh;
  }

  class Stage {
    constructor(canvas) {
      this.canvas = canvas;
      const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }));
      r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.2; r.setClearColor(0, 0);
      this.dprMax = env.small() ? 1.6 : 2;
      this.scene = new THREE.Scene(); this.scene.environment = studioEnv(r);
      this.cam = new THREE.PerspectiveCamera(26, 1, 0.1, 100); this.cam.position.set(0, 0, 14);
      const geo = cardGeometry();
      this.cards = { founder: new Card('founder', art.cardData('founder', IWD.astro.MINE), geo), member: new Card('member', art.cardData('member', 0), geo) };
      this.scene.add(this.cards.founder.group, this.cards.member.group);
      this.key = new THREE.DirectionalLight(0xfff0dc, 2.6); this.key.position.set(5, 6, 9); this.scene.add(this.key);
      this.rim = new THREE.DirectionalLight(0xc9d2ff, 1.6); this.rim.position.set(-8, 2, 3); this.scene.add(this.rim);
      this.dust = dust(env.small() ? 500 : 1400); this.scene.add(this.dust);
      this.trace = trace(); this.trace.visible = false; this.cards.founder.group.add(this.trace);
      // The burin's hot point: a small additive disc that rides the engraving head.
      this.hot = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform float uK; varying vec2 vUv; void main(){ float d = length(vUv - 0.5) * 2.0; float a = exp(-d * d * 7.0) * uK; gl_FragColor = vec4(vec3(1.0, 0.85, 0.6) * a * 2.2, a); }` }));
      this.hot.position.z = DEPTH / 2 + 0.03; this.hot.visible = false; this.cards.founder.group.add(this.hot);
      this.pointer = { x: 0, y: 0, tx: 0, ty: 0 };
      this.mode = 'hero'; this.t = 0; this.envRot = 0; this.light = 1; this.flip = 0; this.visible = false; this.dirty = true;
      IWD.quality.onChange((lv) => { this.dprMax = lv === 0 ? 1 : 1.25; this.dust.visible = lv > 0; const c = this.r.domElement; this.size(c.clientWidth, c.clientHeight); });
      this.layout();
    }
    size(w, h) {
      if (!w || !h) return;
      this.r.setPixelRatio(Math.min(devicePixelRatio, this.dprMax)); this.r.setSize(w, h, false);
      this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.dust.material.uniforms.uDpr.value = this.r.getPixelRatio(); this.layout();
    }
    fitDist(width, height, margin = 1.12) {
      const t = Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2));
      return Math.max(height / (2 * t), width / (2 * t * this.cam.aspect)) * margin;
    }
    setMode(m) { this.mode = m; this.layout(); }
    // Framing per slot. hero: two cards in depth; tilt: one card filling its slot; reveal: one card above the copy.
    layout() {
      const F = this.cards.founder.group, M = this.cards.member.group;
      M.visible = this.mode === 'hero'; this.trace.visible = false; this.hot.visible = false;
      if (this.mode === 'hero') {
        this.cam.clearViewOffset(); this.baseDist = this.fitDist(W * 1.18, H * 1.55);
        F.position.set(0.4 * -env.fwd, -0.55, 0.6); M.position.set(-0.9 * -env.fwd, 0.95, -1.4);
      } else {
        const rv = this.mode === 'reveal' || this.mode === 'rtilt';
        this.baseDist = rv ? (this.cam.aspect < 1 ? this.fitDist(W * 1.08, H * 1.6) : this.fitDist(W * 1.75, H * 2.35)) : this.fitDist(W, H, 1.08);
        F.position.set(0, 0, 0);
        if (rv) { const fw = 1000 * this.cam.aspect; this.cam.setViewOffset(fw, 1000, 0, 1000 * (this.cam.aspect < 1 ? 0.12 : 0.16), fw, 1000); } // lift the card above the copy
        else this.cam.clearViewOffset();
      }
      this.cam.position.set(0, 0, this.baseDist); this.cam.lookAt(0, 0, 0); this.dirty = true;
    }
    setLight(k) { this.light = k; this.scene.environmentIntensity = k; this.key.intensity = 2.6 * k; this.rim.intensity = 1.6 * k; this.dirty = true; }
    setPointer(x, y) { this.pointer.tx = x; this.pointer.ty = y; }
    headAt(key, p) { // place the hot point at the engraving head; returns its position on screen (for the 2D sparks)
      const h = this.cards.founder.art.head(key, p); this.hot.visible = true;
      this.hot.position.set((h.u - 0.5) * W, (h.v - 0.5) * H, DEPTH / 2 + 0.03);
      const v = this.hot.getWorldPosition(new THREE.Vector3()).project(this.cam), r = this.canvas.getBoundingClientRect();
      return { x: r.left + (v.x * 0.5 + 0.5) * r.width, y: r.top + (-v.y * 0.5 + 0.5) * r.height };
    }
    render(dt) {
      if (!this.visible) return;
      const p = this.pointer, still = env.RM;
      if (!still) this.t += dt;
      p.x += (p.tx - p.x) * Math.min(1, dt * 4); p.y += (p.ty - p.y) * Math.min(1, dt * 4);
      const F = this.cards.founder.group, M = this.cards.member.group, s = still ? 0 : Math.sin(this.t * 0.35), k = still ? 0.4 : 1; // reduced motion: smaller tilt, no idle sway
      if (this.mode === 'hero') { // METAPHOR HOOK: idle life of the objects (slow float, studio drifting)
        const m = -env.fwd; // the resting angles are mirrored in LTR; the pointer is not (it is physical)
        F.rotation.set(-0.12 + p.y * 0.25 * k + s * 0.03, (-0.32 + s * 0.08) * m + p.x * 0.45 * k, 0.07 * m);
        M.rotation.set(-0.18 + p.y * 0.15 * k, (-0.55 - s * 0.05) * m + p.x * 0.25 * k, -0.1 * m);
        F.position.y = -0.55 + (still ? 0 : Math.sin(this.t * 0.8) * 0.08); M.position.y = 0.95 + (still ? 0 : Math.sin(this.t * 0.7 + 1) * 0.1);
        this.envRot = (still ? 0.4 : Math.sin(this.t * 0.22) * 0.9) + p.x * 0.8 * k;
      } else if (this.mode === 'tilt' || this.mode === 'rtilt') {
        F.rotation.set(p.y * 0.16 * k + (still ? 0 : Math.sin(this.t * 0.6) * 0.02), p.x * 0.4 * k + this.flip, 0);
        this.envRot = (still ? 0.3 : Math.sin(this.t * 0.25) * 0.6) + p.x * 0.9 * k;
      }
      this.scene.environmentRotation.set(0, this.envRot, 0);
      this.key.position.set(Math.sin(this.envRot) * 9, 6, Math.cos(this.envRot) * 9);
      this.dust.visible = !still && IWD.quality.level > 0;
      this.dust.material.uniforms.uT.value = this.t; this.dust.material.uniforms.uSweep.value = Math.sin(this.envRot) * -10;
      this.r.render(this.scene, this.cam);
    }
  }
  IWD.Stage = Stage;
})();
