// loom3d.js: the loom as a 3D colonnade (three.js, classic global build from tools/vendor.py).
// Pillars are the warp threads, arches join them, and each event is a glowing shuttle that crosses
// between pillars and leaves a weft tube passing over one pillar and under the next, as in real
// weaving. Rows sink as new ones are beaten in, and fade with depth.
// In reduced motion it renders one composed still (no shuttles, no camera drift).
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env;
  if (typeof window.THREE === 'undefined') return; // no-WebGL version: js/loom2d.js draws the loom
  const THREE = window.THREE;
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const col = (v) => new THREE.Color(css(v) || '#888888');

  class Loom3D {
    constructor(canvas, labelsEl, { onEvent, still = false } = {}) {
      const D = IWD.data;
      this.lanes = D.lanes.map((l) => l.k); this.core = (D.lanes.find((l) => l.core) || {}).k; this.paths = D.paths;
      this.c = canvas; this.labels = labelsEl; this.onEvent = onEvent; this.still = still;
      const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }));
      r.setClearColor(0, 0); r.toneMapping = THREE.ACESFilmicToneMapping;
      this.scene = new THREE.Scene();
      this.cam = new THREE.PerspectiveCamera(34, 1, 0.1, 200);
      this.world = new THREE.Group(); this.scene.add(this.world);
      // METAPHOR HOOK: R = colonnade radius, H = pillar height, step = row spacing, span = arc of the colonnade.
      this.R = 11; this.H = 9; this.step = 0.34; this.span = Math.PI * 0.86; this.weftY = this.H - 5.2;
      this.sign = env.rtl ? -1 : 1; // the first lane stands at the reading start
      this.pillars = {}; this.rows = []; this.shuttles = []; this.t = 0; this.spawn = 0.4; this.focus = null; this.px = 0; this.py = 0;
      this.fabric = new THREE.Group(); this.world.add(this.fabric);
      this.scene.add(new THREE.AmbientLight(0xffffff, 1.4));
      const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 10, 12); this.scene.add(key);
      this.build(); this.resize();
      for (let i = 0; i < 18; i++) this.weave(this.paths[(i * 3 + 1) % this.paths.length], true);
      IWD.quality.onChange((lv) => { this.prCap = lv >= 2 ? 1.75 : lv === 1 ? 1.25 : 1; this.resize(); });
      // Clicking a pillar isolates its threads, same as its label button.
      this.ray = new THREE.Raycaster();
      canvas.addEventListener('click', (e) => {
        const b = canvas.getBoundingClientRect(), v = new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
        this.ray.setFromCamera(v, this.cam);
        const hit = this.ray.intersectObjects(Object.values(this.pillars).map((p) => p.thread))[0];
        if (hit) this.setFocus(this.focus === hit.object.userData.lane ? null : hit.object.userData.lane);
      });
    }
    angle(lane) { const i = this.lanes.indexOf(lane), n = this.lanes.length; return Math.PI / 2 + this.span / 2 - (i * this.span) / (n - 1); }
    pos(lane, y = 0, dr = 0) { const a = this.angle(lane), R = this.R + dr; return new THREE.Vector3(this.sign * Math.cos(a) * R, y, -Math.sin(a) * R + this.R * 0.55); }
    build() {
      const H = this.H, thin = new THREE.CylinderGeometry(0.075, 0.075, H, 10), thick = new THREE.CylinderGeometry(0.13, 0.13, H, 12);
      const capG = new THREE.CylinderGeometry(0.26, 0.2, 0.24, 18), baseG = new THREE.CylinderGeometry(0.3, 0.34, 0.28, 18);
      this.stone = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0.1 });
      for (const l of this.lanes) {
        const grp = new THREE.Group(); grp.position.copy(this.pos(l, 0));
        const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
        const thread = new THREE.Mesh(l === this.core ? thick : thin, m); thread.position.y = H / 2 - 4.2; thread.userData.lane = l; grp.add(thread);
        const cap = new THREE.Mesh(capG, this.stone); cap.position.y = H - 4.2 + 0.1; grp.add(cap);
        const base = new THREE.Mesh(baseG, this.stone); base.position.y = -4.3; grp.add(base);
        this.world.add(grp); this.pillars[l] = { grp, m, thread };
      }
      // Arches over the pillars: a half-sine between each pair, as one tube. METAPHOR HOOK: the architecture.
      this.archM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
      for (let i = 0; i < this.lanes.length - 1; i++) {
        const a = this.pos(this.lanes[i], H - 4.0), b = this.pos(this.lanes[i + 1], H - 4.0), half = a.distanceTo(b) / 2, pts = [];
        for (let k = 0; k <= 24; k++) { const t = k / 24, p = a.clone().lerp(b, t); p.y = a.y + Math.sin(Math.PI * t) * half * 0.62; pts.push(p); }
        this.world.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.07, 8, false), this.archM));
      }
      this.shutG = new THREE.CapsuleGeometry(0.12, 0.42, 6, 12);
      // A soft radial sprite for the shuttle glow (additive), drawn once on a 64px canvas.
      this.glowTex = (() => {
        const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
        return new THREE.CanvasTexture(c);
      })();
      this.theme();
      // Pillar labels are page buttons (real text, focusable), placed on the projected pillar tops each frame.
      const names = Object.fromEntries(IWD.data.lanes.map((l) => [l.k, l.n || document.title]));
      this.labels.innerHTML = this.lanes.map((l) => `<button class="lane${l === this.core ? ' core' : ''}" type="button" data-l="${l}" aria-pressed="false">${IWD.esc(names[l])}</button>`).join('');
      IWD.$$('.lane', this.labels).forEach((b) => (b.onclick = () => this.setFocus(this.focus === b.dataset.l ? null : b.dataset.l)));
    }
    theme() {
      const night = document.documentElement.dataset.theme === 'night';
      this.stone.color = col('--stone'); this.archM.color = col('--arch');
      for (const l of this.lanes) {
        const p = this.pillars[l], core = l === this.core;
        p.m.color = core ? col('--accent') : col('--pillar');
        p.m.emissive = core ? col('--accent').multiplyScalar(night ? 0.5 : 0.15) : new THREE.Color(0);
      }
      for (const r of this.rows) r.mesh.material.color = col('--t-' + r.p.c);
      this.r.toneMappingExposure = night ? 1.1 : 1.0;
      if (this.still && this.base) this.render();
    }
    setFocus(l) {
      this.focus = l;
      IWD.$$('.lane', this.labels).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.l === l)));
      for (const r of this.rows) r.mesh.material.opacity = !l || r.p.hops.includes(l) ? r.alpha : 0.08;
      IWD.sound.tick();
      if (this.still && this.base) this.render();
    }
    // The weft path: over one pillar, under the next (radius +/-0.22), between the outermost hops.
    path(p, y) {
      const idx = p.hops.map((h) => this.lanes.indexOf(h)), lo = Math.min(...idx), hi = Math.max(...idx), pts = [];
      const dr = (i) => (i === lo || i === hi ? 0 : i % 2 ? 0.22 : -0.22);
      for (let i = lo; i <= hi; i++) {
        pts.push(this.pos(this.lanes[i], y, dr(i)));
        if (i < hi) pts.push(this.pos(this.lanes[i], y, dr(i)).lerp(this.pos(this.lanes[i + 1], y, dr(i + 1)), 0.5));
      }
      return new THREE.CatmullRomCurve3(pts);
    }
    weave(p, instant) {
      const m = new THREE.MeshStandardMaterial({ color: col('--t-' + p.c), roughness: 0.65, transparent: true, opacity: 0.95 });
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(this.path(p, this.weftY), 48, 0.085, 6, false), m);
      for (const r of this.rows) r.target -= this.step; // the beater pushes every older row down one step
      const row = { p, mesh, target: 0, alpha: 0.95, grow: instant ? 1 : 0 };
      mesh.geometry.setDrawRange(0, instant ? Infinity : 0); // a new row draws itself along its curve
      if (instant) for (const r of this.rows) { r.mesh.position.y = r.target; r.alpha = this.alphaAt(r.target); r.mesh.material.opacity = r.alpha; }
      this.fabric.add(mesh); this.rows.unshift(row);
      if (this.rows.length > 30) { const o = this.rows.pop(); this.fabric.remove(o.mesh); o.mesh.geometry.dispose(); o.mesh.material.dispose(); }
      if (this.focus) m.opacity = p.hops.includes(this.focus) ? 0.95 : 0.08;
    }
    alphaAt(y) { return Math.max(0, 0.95 - Math.max(0, -y - 5) * 0.16); }
    launch() {
      const p = this.paths[(Math.random() * this.paths.length) | 0], c = col('--t-' + p.c);
      const m = new THREE.Mesh(this.shutG, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.7, roughness: 0.3 }));
      m.rotation.z = Math.PI / 2;
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      glow.scale.set(1.8, 1.8, 1); m.add(glow);
      this.world.add(m); this.shuttles.push({ p, m, hop: 0, k: 0 });
    }
    resize() {
      const b = this.c.getBoundingClientRect(); if (!b.width) return;
      this.r.setPixelRatio(Math.min(devicePixelRatio || 1, this.prCap || 1.75)); this.r.setSize(b.width, b.height, false);
      this.cam.aspect = b.width / b.height;
      this.narrow = this.cam.aspect < 1; this.cam.fov = this.narrow ? 62 : 34; this.cam.updateProjectionMatrix();
      this.base = this.narrow ? new THREE.Vector3(0, 1.4, 31) : new THREE.Vector3(0, 3.6, 25.5);
      if (this.still) this.render();
    }
    pointer(x, y) { this.px = x; this.py = y; }
    tick(dt) {
      this.t += dt;
      this.spawn -= dt; if (this.spawn <= 0) { this.launch(); this.spawn = 1.3 + Math.random() * 1.2; }
      for (const s of this.shuttles) {
        s.k += dt * 1.05;
        const e = Math.min(1, s.k < 0.5 ? 2 * s.k * s.k : 1 - Math.pow(-2 * s.k + 2, 2) / 2);
        s.m.position.copy(this.pos(s.p.hops[s.hop], this.weftY).lerp(this.pos(s.p.hops[s.hop + 1], this.weftY), e));
        s.m.position.y += Math.sin(e * Math.PI) * 0.5; // a small hop over the shed
        const on = !this.focus || s.p.hops.includes(this.focus); s.m.visible = on || Math.sin(this.t * 6) > 0.6;
        if (s.k >= 1) {
          s.k = 0; s.hop++; IWD.sound.shuttle();
          if (s.hop >= s.p.hops.length - 1) { s.done = true; this.weave(s.p); IWD.sound.beat(); this.onEvent && this.onEvent(s.p); }
        }
      }
      for (const s of this.shuttles) if (s.done) { this.world.remove(s.m); s.m.material.dispose(); s.m.children[0].material.dispose(); }
      this.shuttles = this.shuttles.filter((s) => !s.done);
      for (const r of this.rows) {
        r.mesh.position.y += (r.target - r.mesh.position.y) * Math.min(1, dt * 5);
        if (r.grow < 1) { r.grow = Math.min(1, r.grow + dt * 2.4); r.mesh.geometry.setDrawRange(0, Math.floor((r.mesh.geometry.index.count * r.grow) / 3) * 3); }
        r.alpha = this.alphaAt(r.mesh.position.y);
        if (!this.focus || r.p.hops.includes(this.focus)) r.mesh.material.opacity = r.alpha;
      }
      this.render();
    }
    render() {
      // A calm camera: a slow sway plus a little pointer parallax. Frozen in the still version.
      const ang = this.still ? 0.04 : Math.sin(this.t * 0.12) * 0.1 + this.px * 0.16, py = this.still ? 0 : this.py;
      this.cam.position.set(this.base.x + Math.sin(ang) * this.base.z * 0.5, this.base.y - py * 1.6, this.base.z * Math.cos(ang * 0.6));
      this.cam.lookAt(0, this.narrow ? 0.4 : 1.2, this.R * 0.1);
      this.r.render(this.scene, this.cam);
      const b = this.c.getBoundingClientRect();
      IWD.$$('.lane', this.labels).forEach((el) => {
        // On narrow screens neighbouring labels would collide: every other one steps up a row.
        const v = this.pos(el.dataset.l, this.H - 3.4).project(this.cam), lift = this.narrow && this.lanes.indexOf(el.dataset.l) % 2 ? 26 : 0;
        el.style.transform = `translate(${(v.x * 0.5 + 0.5) * b.width}px, ${(-v.y * 0.5 + 0.5) * b.height - 34 - lift}px) translateX(-50%)`;
      });
    }
  }
  IWD.Loom3D = Loom3D;
})();
