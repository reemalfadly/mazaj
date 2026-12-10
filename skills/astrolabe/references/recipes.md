# Astrolabe recipes

The techniques behind the starter, generalised and trimmed. Each one names the file it lives in and what to tune. All code is classic script (no modules) and reads `window.THREE` from `vendor/three.global.js`.

## 1. One renderer, many slots

A single `WebGLRenderer` serves every screen. Its canvas lives in `#stageHost`, which is moved into whichever `[data-slot]` the current screen has (hero, beside the dial, full screen for the ceremony). Rendering stops when the host is off screen.

```js
function mount(slotName, mode) {
  const slot = $(`[data-slot="${slotName}"]`); slot.appendChild(host); host.style.display = 'block';
  const r = host.getBoundingClientRect(); stage.size(r.width, r.height); stage.setMode(mode);
}
new IntersectionObserver((es) => es.forEach((e) => (hostVisible = e.isIntersecting))).observe(host);
IWD.ticker.add((t, dt) => { stage.visible = hostVisible && host.offsetParent !== null; stage.render(dt); });
```

Tune: the camera framing per mode in `Stage.layout()`: `fitDist(width, height, margin)` returns the distance that fits a box in the view, and `setViewOffset` lifts the card above the copy in the ceremony (0.16 of the height on desktop, 0.12 on phones).

## 2. The studio environment (why the metal looks like metal)

Metal reflects its surroundings; with no surroundings it is black. Build a tiny studio scene of bright planes over darkness and bake it into a PMREM environment map once (`js/card3d.js`, `studioEnv`).

```js
const s = new THREE.Scene(); s.background = new THREE.Color(0x050307);
const box = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
  new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
  m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
// a broad graded panel above the camera (lights the face), plus strips that become streaks on the metal
box(2.2, 9, -9, 1, 7, 0xd8dcff, 4.5);   // cool edge
box(2.2, 9, 10, 0, 5, 0xffd2a8, 5);     // warm edge
box(16, 0.8, 0, 9, -2, 0xffffff, 5);    // top strip
const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.02).texture; pm.dispose();
```

Then **move the light, not the object**: `scene.environmentRotation.y = envRot` slides every reflection across the card. A light sweep is just a tween of `envRot`. Tune: the multipliers (3 to 5 make streaks, 1.2 a bounce), the colors (your brand's lamp), `toneMappingExposure` 1.2 with ACES.

## 3. The card: geometry and a physical material

A CR80 slab: rounded-rectangle `Shape`, `ExtrudeGeometry` depth 0.07 with a 4-segment bevel (the bevel is what catches the light on the edge). Planar UVs for the caps, the back mirrored, and three material groups (front, side, back).

```js
const g = new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.022, bevelSegments: 4, curveSegments: 18 });
for (let i = 0; i < pos.count; i++) { const u = (pos.getX(i) + W / 2) / W, v = (pos.getY(i) + H / 2) / H;
  if (Math.abs(n.getZ(i)) > 0.5) uv.setXY(i, pos.getZ(i) > 0 ? u : 1 - u, v); }

new THREE.MeshPhysicalMaterial({
  metalness: 1, roughness: 1,                 // both scaled by the ORM texture
  map: color, bumpMap: height, bumpScale: 3.2, // the engraving
  roughnessMap: orm, metalnessMap: orm,        // G = roughness, B = metalness
  anisotropy: 0.5,                             // brushed streaks
  clearcoat: 0.3, clearcoatRoughness: 0.2,     // lacquer
  iridescence: 1, iridescenceMap: foil, iridescenceIOR: 1.9, iridescenceThicknessRange: [360, 640], // foil emblem
});
```

Tune: `bumpScale` (engraving depth, 2 to 4), `anisotropy` (0 = polished, 0.8 = heavily brushed), the foil thickness range (shifts the hues), and per tier `bodyRough`/`inkRough` (a matte cut in shiny metal reads best: founders 0.3 body, 0.14 ink).

## 4. Procedural card art on canvases (`js/card-art.js`)

No images. Each card is four canvases: **color**, **height** (mid grey = surface, darker = cut), **ORM**, and a **foil** mask. Guilloche rosettes, brushed strokes and the emblem are drawn into all of them with matching geometry so color, relief and shine line up.

```js
// guilloche: 46 rings of a petal curve, the security-print pattern of banknotes
for (let k = 0; k < 46; k++) { g.beginPath();
  for (let t = 0; t <= 360; t++) { const a = t / 360 * Math.PI * 2;
    const rr = R * (0.55 + 0.12 * Math.sin(n * a + k * 0.137) + 0.05 * Math.sin(3 * a - k * 0.2)) * (0.45 + k / 80);
    t ? g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  g.stroke(); }
// brushed metal: 2600 long faint strokes, half light, half dark
const v = (r() - 0.5) * strength; g.strokeStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
```

Tune: petals `n` (14 to 18), rosette radius, brushing `strength` (0.05 satin, 0.12 rough), and the `TIERS` table (one material per membership level).

## 5. Engraving text with a burin of light

The text is drawn whole (so Arabic stays shaped) into the three layers, but clipped to a rectangle that grows with progress `p`. Numbers grow from the left; words from the reading start. A small additive disc (the "hot point") is placed at the clip's leading edge and its screen position throws 2D sparks.

```js
text(key, p, ctxs) {
  const b = this.measure(key), fromLeft = L.ltr || !rtl, span = b.x1 - b.x0 + 20;
  const clipX = fromLeft ? b.x0 - 10 : b.x1 + 10 - span * p;
  for (const [g, kind] of ctxs) { g.save(); g.beginPath(); g.rect(clipX, b.y - b.size * 1.1, span * p, b.size * 1.5); g.clip();
    if (kind === 'height') { g.filter = 'blur(1.4px)'; g.fillStyle = '#262626'; }   // soft walls: the bump reads as a V-cut
    g.fillText(L.text, L.x, L.y); g.restore(); }
}
// per frame during the ceremony
c.art.prog.num = p; c.refresh(); const q = stage.headAt('num', p); if (Math.random() < 0.6) IWD.dust.burst(q.x, q.y, 3, 2.5);
```

`refresh()` recomposes the canvases and sets `needsUpdate` on the three textures: about 1 ms per frame at 1024 x 646. Tune: the blur (1 to 2 px: sharper cut vs softer), duration (number 1300 ms, name 1000 ms, both linear: a tool moves at constant speed), spark probability.

The same idea in the DOM for headings: each `.ln` is uncovered with an animated `clip-path` while a 2 px glowing line (`.burin`) travels with it.

```js
const hidden = rtl ? 'inset(-10% 0% -10% 100%)' : 'inset(-10% 100% -10% 0%)';
ln.animate([{ clipPath: hidden }, { clipPath: 'inset(-10% 0% -10% 0%)' }], { duration: 1100, delay: i * 320, easing: 'cubic-bezier(0.45, 0, 0.55, 1)', fill: 'both' });
burin.animate([{ [rtl ? 'right' : 'left']: '0%' }, { [rtl ? 'right' : 'left']: '100%' }], { duration: 1100, delay: i * 320, fill: 'both' });
```

## 6. The astrolabe in SVG (`js/astrolabe.js`)

The viewBox is centred on the dial (`-520 -560 1040 1080`), so the rete and the alidade rotate around `0 0` with `transform-origin: 0 0`. Every line is **engraved**: drawn twice, a dark copy offset up-left (the shadowed wall of the cut) and a brass copy (the lit wall).

```js
const engraved = (d, w) => `<path d="${d}" class="e-sh" stroke-width="${w}"/><path d="${d}" class="e-ln" stroke-width="${w}"/>`;
// .e-sh { stroke: rgb(0 0 0 / .75); transform: translate(-0.9px, -0.9px) }   .e-ln { stroke: var(--brass) }
const A = (i) => (i / 100) * Math.PI * 2 - Math.PI / 2;   // seat 1 at the top, clockwise
const seatAngle = (n) => A(n - 1) * 180 / Math.PI + 90;    // degrees for the alidade
```

Parts, in order: throne and ring, limb rings with 100 ticks (long every 10, medium every 5) and numerals, almucantars (8 offset circles), 12 azimuth lines, the rete (ecliptic ring, a 16-point star, 9 flame-shaped star pointers), the seats (hit circle 17, ring 10.5, core 5.5), the alidade. The metal disc under it is CSS: a radial gradient body, a `repeating-conic-gradient` for lathe marks, stacked `box-shadow` rings for the rim, and a second disc with a `conic-gradient` highlight whose start angle (`--sa`) turns with scroll.

Tune: `N` (seat count), radii, the TAKEN/HELD arrays (real data in production), the lathe-mark angles (0.6 and 1.3 deg).

## 7. The dial as an input

Pointer: `atan2` from the dial centre gives the angle; the nearest seat is `round(a / 360 * N) % N + 1`. While dragging, the alidade follows the pointer exactly and every new seat under it ticks (a detent). On release the alidade swings to the seat centre along the shortest arc, power3.out 600 ms. Keyboard: the SVG is a `radiogroup`; arrows step, Home and End jump, roving `tabindex` keeps one tab stop.

```js
const ang = (e) => { const r = svg.getBoundingClientRect(), cx = r.left + r.width * 520 / 1040, cy = r.top + r.height * 560 / 1080;
  return (Math.atan2(e.clientY - cy, e.clientX - cx) * 180 / Math.PI + 90 + 360) % 360; };
const swing = (deg) => { const d = ((deg - cur + 540) % 360) - 180, from = cur;   // shortest way round
  IWD.tween({ to: 1, dur: 600, ease: IWD.ease.out3, onUpdate: (p) => setAli(from + d * p) }); };
```

## 8. Scroll-driven instrument (no ScrollTrigger)

The club screen pins the astrolabe (`position: sticky` inside a 240vh section) and maps scroll progress to the rete angle, the sheen angle and how many taken seats are lit; your seat lights past 72% with sparks and a shimmer.

```js
const r = majlis.getBoundingClientRect(), p = clamp(-r.top / (r.height - innerHeight));
rete.style.transform = `rotate(${p * 140}deg)`; sheen.style.setProperty('--sa', `${30 + p * 260}deg`);
taken.forEach((t, i) => t.classList.toggle('lit', i < Math.floor(p * 1.5 * taken.length)));
```

On phones the section is not pinned; progress is measured as the element passes through the viewport instead.

## 9. A timeline without GSAP (`js/core.js`)

The approved build used GSAP; the starter replaces it with ~40 lines: tweens of object properties and calls at absolute times, overlapping freely, on the page's single ticker. Start values are read when each tween starts. Reduced motion runs everything to the end at once.

```js
IWD.timeline()
  .to(trace.uniforms.uP, { value: 1 }, { at: 400, dur: 1500, ease: E.inOut2 })
  .to(card.rotation, { x: -0.06, y: 0.32, z: 0 }, { at: 1000, dur: 2600, ease: E.inOut3 })
  .to(cam, { x: 0.7, y: 0.25, z: d * 1.02 }, { at: 900, dur: 2800, ease: E.inOut3, onUpdate: camUp })
  .call(() => engraveButton.hidden = false, 3600)
  .play();
```

DOM motion uses WAAPI (`el.animate`) with `fill: 'both'`; cancel with `el.getAnimations().forEach(a => a.cancel())` when a screen is re-entered.

## 10. The transition: a line of light (`js/transition.js`)

A full-screen layer in `--bg` is uncovered and covered with `clip-path: inset()`; a 2 px glowing line rides its edge and drops a few sparks. Pass A (500 ms, power2.in) covers from the reading start; the screen swaps; pass B (600 ms, power3.out) uncovers in the same direction.

```js
// RTL pass A: the covered band grows from the right
beam.style.clipPath = `inset(0 0 0 ${100 - p}%)`; line.style.left = `calc(${100 - p}% - 1px)`;
```

Tune: the line's glow (`box-shadow` 18 px and 80 px), the durations (keep the total near 1.1 s), the spark rate.

## 11. The ceremony (screen 4)

Two parts, so the member performs the admission:

1. **Arrival** (automatic, 3.6 s): card starts edge-on and dark (`rotation 0.25, 1.45, 0.12`, light 0), camera off-axis at 1.55 x distance. Light traces the edge (a `TubeGeometry` whose fragment shader discards beyond `uP`, with a bright Gaussian head), the card turns to the lamp, the camera dollies in, the environment rotates from -2.4 to 0.5 rad, the room hum swells. Then the "engrave" button appears.
2. **Engraving** (on press, 5.8 s): number (1.3 s) then name (1.0 s) with the hot point and sparks; the number and name appear in the copy as they finish; a sweep of light (`envRot` 0.95 then 0.3, card yaw -0.22 then 0) shifts the iridescent foil, with the shimmer chord; finally the line, the next action and the flip hint.

Tune: keep the arrival under 4 s and the whole under 10 s; do not loop it; let replay restart it.

## 12. The wall: engraved plates and a raking light

Plates are CSS: a brass gradient, a 1 px highlight on top and a shadow below (raised edge), and engraved text made of two text-shadows (dark above, light below = a cut). A fixed radial gradient in `mix-blend-mode: screen` follows the pointer at plate level, so the cuts catch it. On touch it sweeps by itself (sine over 12 s). Names engrave in seat order 120 ms apart; plates arrive from the far corner by grid distance (30 ms per step).

## 13. Sound (`js/sound.js`)

Everything is Web Audio, created only after the sound button. The trick is the hall: a 2.2 s convolver whose impulse is noise with a cubic decay, mixed at 0.28. Dry sounds (the dial tick) skip it so they feel close.

```js
for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
// burin: band-passed noise at 5.2 kHz, Q 1.4, amplitude wobbling at 23 Hz
lfo.frequency.value = 23; lg.gain.value = 0.03; lfo.connect(lg).connect(g.gain);
```

Tune: hall length (room size) and gain (wetness); the tick frequency (2.6 kHz is precise, 1.8 kHz softer); the shimmer chord (D major add9 here) to your brand's key.

## 14. Budgets measured on the approved build

Pixel ratio cap 2 (1.6 on phones, 1.25 then 1 when the adaptive quality steps down); 1400 dust points (500 on phones); 80 2D motes (36 on phones); card canvases 1024 x 646; one PMREM bake at load. Own code about 130 KB, three.js 674 KB, two font families 447 KB.
