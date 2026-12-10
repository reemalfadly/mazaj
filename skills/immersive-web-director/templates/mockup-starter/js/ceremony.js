// ceremony.js: a once-per-journey moment. Particles scatter from a point and assemble into a word
// (sampled from a canvas where the whole word was drawn, so Arabic keeps its joins). All motion runs on the GPU.
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env;
  IWD.ceremony = { ok: false };
  if (env.noGL || !IWD.medium.ok) return;
  const THREE = window.THREE, R = IWD.medium.renderer;

  const vert = `attribute vec3 aFrom; attribute vec3 aTo; attribute vec4 aRand;
    uniform float uT; uniform float uScatter; uniform float uSize; uniform float uTime; uniform float uDpr; uniform float uFade;
    varying float vA; varying float vTone;
    vec3 swirl(vec3 p, float s){ return vec3(sin(p.y*0.011+s*6.28+uTime*0.7), cos(p.x*0.009+s*4.0-uTime*0.6), 0.0); }
    void main(){
      float t = clamp((uT - aRand.x * 0.35) / 0.65, 0.0, 1.0);         // each particle starts up to 35% late
      float e = t < 0.5 ? 16.0*t*t*t*t*t : 1.0 - pow(-2.0*t + 2.0, 5.0) / 2.0; // quint in-out
      vec3 p = mix(aFrom, aTo, e); float bell = sin(3.14159 * t);         // strongest drift mid-flight
      p += swirl(p, aRand.y) * uScatter * bell * (60.0 + aRand.z * 160.0);
      p.xy += (aRand.zw - 0.5) * uScatter * bell * 260.0;
      vA = (0.35 + 0.65 * aRand.w) * uFade; vTone = aRand.y;
      gl_PointSize = uSize * uDpr * (0.6 + aRand.z * 0.9) * (1.0 + bell * 0.6);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`;
  const frag = `uniform vec3 uA; uniform vec3 uB; varying float vA; varying float vTone;
    void main(){ vec2 c = gl_PointCoord - 0.5; float r = dot(c,c); if (r > 0.25) discard; float s = smoothstep(0.25, 0.0, r);
      gl_FragColor = vec4(mix(uA, uB, vTone) * s * vA, s * vA); }`;

  const count = env.small() ? 7000 : 17000; // particle budget: phone / desktop
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(0, innerWidth, 0, -innerHeight, -10, 10);
  const geo = new THREE.BufferGeometry();
  const from = new Float32Array(count * 3), to = new Float32Array(count * 3), rnd = new Float32Array(count * 4);
  for (let i = 0; i < rnd.length; i++) rnd[i] = Math.random();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geo.setAttribute('aFrom', new THREE.BufferAttribute(from, 3));
  geo.setAttribute('aTo', new THREE.BufferAttribute(to, 3));
  geo.setAttribute('aRand', new THREE.BufferAttribute(rnd, 4));
  const mat = new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag, transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uT: { value: 0 }, uScatter: { value: 1.3 }, uSize: { value: 2.2 }, uTime: { value: 0 }, uDpr: { value: R.getPixelRatio() }, uFade: { value: 0 }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color(1, 1, 1) } },
  });
  const points = new THREE.Points(geo, mat); points.frustumCulled = false; scene.add(points);
  let active = false;
  const draw = (time) => { if (!active) return; mat.uniforms.uTime.value = time; R.render(scene, cam); };
  IWD.medium.after.add(draw);
  addEventListener('resize', () => { cam.right = innerWidth; cam.bottom = -innerHeight; cam.updateProjectionMatrix(); });

  function sample(el, gap) {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    const { g } = IWD.medium.textCanvas([{ text: el.textContent.trim(), font: `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, x: r.left + r.width / 2, y: r.top + r.height / 2 }]);
    const W = innerWidth, H = innerHeight, img = g.getImageData(0, 0, W, H).data, pts = [];
    for (let y = 0; y < H; y += gap) for (let x = 0; x < W; x += gap) if (img[(y * W + x) * 4 + 3] > 140) pts.push(x, y);
    return pts;
  }

  // Play: particles leave (x,y) and become the text of `el`. Resolves when the real text has taken over.
  async function play(el, x, y, colorA, colorB = [1, 1, 1]) {
    const pts = sample(el, env.small() ? 3 : 2), n = pts.length / 2;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, rr = Math.pow(Math.random(), 0.6) * 40;
      from[i * 3] = x + Math.cos(a) * rr * 1.6; from[i * 3 + 1] = -(y + Math.sin(a) * rr); from[i * 3 + 2] = 0;
      const k = n ? (Math.random() * n) | 0 : 0;
      to[i * 3] = n ? pts[k * 2] + (Math.random() - 0.5) * 1.5 : x; to[i * 3 + 1] = n ? -pts[k * 2 + 1] + (Math.random() - 0.5) * 1.5 : -y; to[i * 3 + 2] = 0;
    }
    geo.attributes.aFrom.needsUpdate = true; geo.attributes.aTo.needsUpdate = true;
    mat.uniforms.uA.value.setRGB(...colorA); mat.uniforms.uB.value.setRGB(...colorB); mat.uniforms.uT.value = 0; mat.uniforms.uDpr.value = R.getPixelRatio();
    active = true;
    IWD.tween({ from: 0, to: 1, dur: 200, onUpdate: (v) => (mat.uniforms.uFade.value = v) });
    await IWD.tween({ from: 0, to: 1, dur: 2100, ease: IWD.ease.linear, onUpdate: (v) => (mat.uniforms.uT.value = v) });
    await IWD.tween({ from: 1, to: 0, dur: 900, onUpdate: (v) => (mat.uniforms.uFade.value = v) });
    active = false;
  }
  IWD.ceremony = { ok: true, play, stop: () => (active = false) };
})();
