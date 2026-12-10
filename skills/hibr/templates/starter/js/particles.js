// particles.js: ink particles that leave one shape and RE-FORM another. Two uses in the starter:
//  1. the hero: the calligraphic word the ink wrote breaks into particles that become the issue title;
//  2. the ceremony: particles scatter from the accepted step and gather into the author's name.
// Shapes are sampled from a canvas where WHOLE words were drawn (the browser shapes Arabic), never letter by letter.
// All motion runs on the GPU; the particles draw on the medium canvas, after the fluid.
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env;
  IWD.particles = { ok: false, sample: () => [], linesOf: () => [], morph: () => Promise.resolve(), fade: () => Promise.resolve(), stop() {} };
  if (env.noGL || !IWD.medium.ok) return;
  const THREE = window.THREE, R = IWD.medium.renderer;

  const vert = `attribute vec3 aFrom; attribute vec3 aTo; attribute vec4 aRand;
    uniform float uT; uniform float uScatter; uniform float uSize; uniform float uTime; uniform float uDpr; uniform float uFade;
    varying float vA; varying float vTone;
    vec3 swirl(vec3 p, float s){ return vec3(sin(p.y*0.011+s*6.28+uTime*0.7), cos(p.x*0.009+s*4.0-uTime*0.6), 0.0); }
    void main(){
      float t = clamp((uT - aRand.x * 0.35) / 0.65, 0.0, 1.0);                 // each particle starts up to 35% late
      float e = t < 0.5 ? 16.0*t*t*t*t*t : 1.0 - pow(-2.0*t + 2.0, 5.0) / 2.0; // quint in-out
      vec3 p = mix(aFrom, aTo, e); float bell = sin(3.14159 * t);                 // drift peaks mid-flight
      p += swirl(p, aRand.y) * uScatter * bell * (60.0 + aRand.z * 160.0);
      p.xy += (aRand.zw - 0.5) * uScatter * bell * 260.0;
      vA = (0.35 + 0.65 * aRand.w) * uFade; vTone = aRand.y;
      gl_PointSize = uSize * uDpr * (0.6 + aRand.z * 0.9) * (1.0 + bell * 0.6);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`;
  const frag = `uniform vec3 uA; uniform vec3 uB; varying float vA; varying float vTone;
    void main(){ vec2 c = gl_PointCoord - 0.5; float r = dot(c,c); if (r > 0.25) discard; float s = smoothstep(0.25, 0.0, r);
      gl_FragColor = vec4(mix(uA, uB, vTone) * s * vA, s * vA); }`;

  const count = env.small() ? 7000 : 17000; // budget: phone / desktop
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(0, innerWidth, 0, -innerHeight, -10, 10);
  const geo = new THREE.BufferGeometry();
  const from = new Float32Array(count * 3), to = new Float32Array(count * 3), rnd = new Float32Array(count * 4);
  for (let i = 0; i < rnd.length; i++) rnd[i] = Math.random();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geo.setAttribute('aFrom', new THREE.BufferAttribute(from, 3));
  geo.setAttribute('aTo', new THREE.BufferAttribute(to, 3));
  geo.setAttribute('aRand', new THREE.BufferAttribute(rnd, 4));
  const U = { uT: { value: 0 }, uScatter: { value: 1 }, uSize: { value: 2.2 }, uTime: { value: 0 }, uDpr: { value: R.getPixelRatio() }, uFade: { value: 0 }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color(1, 1, 1) } };
  const mat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: U, transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const points = new THREE.Points(geo, mat); points.frustumCulled = false; scene.add(points);
  let active = false, run = 0;
  IWD.medium.after.add((time) => { if (!active) return; U.uTime.value = time; R.render(scene, cam); });
  addEventListener('resize', () => { cam.right = innerWidth; cam.bottom = -innerHeight; cam.updateProjectionMatrix(); U.uDpr.value = R.getPixelRatio(); });

  // lines: [{ text, font, x, y }] in page pixels. Returns flat [x0, y0, x1, y1, ...] where the drawn text is opaque.
  function sample(lines, gap = env.small() ? 3 : 2) {
    const { g } = IWD.medium.textCanvas(lines), W = innerWidth, H = innerHeight, img = g.getImageData(0, 0, W, H).data, pts = [];
    for (let y = 0; y < H; y += gap) for (let x = 0; x < W; x += gap) if (img[(y * W + x) * 4 + 3] > 140) pts.push(x, y);
    return pts;
  }
  // Elements -> sampling lines, each element drawn whole in its own computed face, at its own place on screen.
  function linesOf(els) {
    return els.map((el) => {
      const cs = getComputedStyle(el), r = el.getBoundingClientRect();
      return { text: el.textContent.trim(), font: `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
  }
  function fill(arr, pts, fallback) {
    const n = pts.length / 2;
    for (let i = 0; i < count; i++) {
      if (!n) { arr[i * 3] = fallback.x; arr[i * 3 + 1] = -fallback.y; arr[i * 3 + 2] = 0; continue; }
      const k = (Math.random() * n) | 0;
      arr[i * 3] = pts[k * 2] + (Math.random() - 0.5) * 1.5; arr[i * 3 + 1] = -pts[k * 2 + 1] + (Math.random() - 0.5) * 1.5; arr[i * 3 + 2] = 0;
    }
  }
  function scatter(arr, c) { // a small cloud around a point (the moment's trigger)
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, rr = Math.pow(Math.random(), 0.6) * c.r;
      arr[i * 3] = c.x + Math.cos(a) * rr * 1.6; arr[i * 3 + 1] = -(c.y + Math.sin(a) * rr); arr[i * 3 + 2] = 0;
    }
  }

  // from: point array (re-form a shape) or {x, y, r} (gather from a point). to: point array.
  // o: { colors: [rgbA, rgbB] (0..1), dur (ms), scatter, size }. Resolves when the particles have landed.
  async function morph(src, dst, o = {}) {
    const id = ++run, mid = { x: innerWidth / 2, y: innerHeight / 2 };
    if (Array.isArray(src)) fill(from, src, mid); else scatter(from, src);
    fill(to, dst, Array.isArray(src) ? mid : src);
    geo.attributes.aFrom.needsUpdate = true; geo.attributes.aTo.needsUpdate = true;
    const [a, b] = o.colors || [[0.62, 0.72, 1], [1, 1, 1]];
    U.uA.value.setRGB(a[0], a[1], a[2]); U.uB.value.setRGB(b[0], b[1], b[2]);
    U.uScatter.value = o.scatter ?? 1; U.uSize.value = o.size ?? 2.2; U.uT.value = 0; U.uDpr.value = R.getPixelRatio();
    active = true;
    IWD.tween({ from: 0, to: 1, dur: 250, onUpdate: (v) => { if (id === run) U.uFade.value = v; } });
    await IWD.tween({ from: 0, to: 1, dur: o.dur || 2100, ease: IWD.ease.linear, onUpdate: (v) => { if (id === run) U.uT.value = v; } });
  }
  async function fade(dur = 900) {
    const id = run;
    await IWD.tween({ from: U.uFade.value, to: 0, dur, onUpdate: (v) => { if (id === run) U.uFade.value = v; } });
    if (id === run) active = false;
  }
  IWD.particles = { ok: true, count, sample, linesOf, morph, fade, stop() { run++; active = false; } };
})();
