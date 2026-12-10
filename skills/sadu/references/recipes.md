# Sadu recipes

The techniques behind the approved console, generalised. Every excerpt is trimmed from the working starter (`templates/starter/js/`), so the full version is one file away. Each one ends with **Tune**: the numbers worth changing first.

The starter uses no animation library: entries are Web Animations (`IWD.enter`, `IWD.anim` in `fx.js`), numbers tween on the one shared ticker (`IWD.tween`, `IWD.ticker` in `core.js`), and three.js comes from `vendor/three.global.js` as a classic global. The original build used GSAP; the mapping of eases is in `fx.js` (`IWD.E`).

## 1. The loom grammar (data first)

Everything on the loom screen, the day's weave chart and the legend is generated from two lists in `js/data.js`.

```js
lanes: [ { k: 'makers', n: 'الصنّاع' }, { k: 'studio', n: 'الاستوديو' }, { k: 'members', n: 'الأعضاء' },
         { k: 'hub', n: null, core: true },   // the product itself: thicker pillar, accent colour, name = <title>
         { k: 'partners', n: 'المتاجر الشريكة' }, /* ... up to 9 */ ],
paths: [ { t: 'make',  n: 'طلب تصنيع',          c: 'madder', hops: ['makers', 'studio', 'hub', 'workshop'] },
         { t: 'refer', n: 'إحالة صانع إلى متجر', c: 'ochre',  hops: ['studio', 'hub', 'partners'] } ],
```

A lane is a warp thread; a path is a kind of event; `hops` is the route a shuttle takes; `c` names a `--t-*` dye.

**Tune**: 6-9 lanes (fewer looks empty, more crowds a phone); put the core lane near the middle so most paths cross it; give each path 2-4 hops.

## 2. The 3D colonnade (three.js scene)

The pillars stand on an arc that opens toward the camera, so the loom reads as architecture rather than a chart.

```js
const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
r.setClearColor(0, 0); r.toneMapping = THREE.ACESFilmicToneMapping;   // transparent: the panel behind shows
this.R = 11; this.H = 9; this.span = Math.PI * 0.86; this.sign = env.rtl ? -1 : 1;
angle(lane) { const i = this.lanes.indexOf(lane), n = this.lanes.length; return Math.PI / 2 + this.span / 2 - (i * this.span) / (n - 1); }
pos(lane, y = 0, dr = 0) {            // dr pushes a point in or out of the arc (used by the weft)
  const a = this.angle(lane), R = this.R + dr;
  return new THREE.Vector3(this.sign * Math.cos(a) * R, y, -Math.sin(a) * R + this.R * 0.55);
}
```

Pillars are thin cylinders (the core one thicker, emissive in the accent), with a cap and a base in a stone material; arches are one `TubeGeometry` per gap along a half-sine:

```js
for (let k = 0; k <= 24; k++) { const t = k / 24, p = a.clone().lerp(b, t); p.y = a.y + Math.sin(Math.PI * t) * half * 0.62; pts.push(p); }
world.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.07, 8, false), archMaterial));
```

Lights: one ambient (1.4) and one directional key from the upper front (2.2). Materials read `--stone`, `--arch`, `--pillar` and `--accent` from CSS, so `theme()` recolours everything when the mode changes.

`this.sign` mirrors the colonnade so lane 1 stands at the reading start: right in Arabic, left in English.

**Tune**: `span` (0.7-0.95 pi: wider is more theatrical, narrower fits phones), arch height factor `0.62`, pillar radius 0.075 / core 0.13.

## 3. The weft: over one pillar, under the next

The row is a tube along a curve that alternates its radius at each inner pillar, which is what makes it read as woven, not drawn.

```js
path(p, y) {
  const idx = p.hops.map((h) => this.lanes.indexOf(h)), lo = Math.min(...idx), hi = Math.max(...idx), pts = [];
  const dr = (i) => (i === lo || i === hi ? 0 : i % 2 ? 0.22 : -0.22);   // over, under, over...
  for (let i = lo; i <= hi; i++) {
    pts.push(this.pos(this.lanes[i], y, dr(i)));
    if (i < hi) pts.push(this.pos(this.lanes[i], y, dr(i)).lerp(this.pos(this.lanes[i + 1], y, dr(i + 1)), 0.5));
  }
  return new THREE.CatmullRomCurve3(pts);
}
weave(p) {
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(this.path(p, this.weftY), 48, 0.085, 6, false), material);
  for (const r of this.rows) r.target -= this.step;   // the beater: every older row drops one step
  mesh.geometry.setDrawRange(0, 0);                    // the new row draws itself along its length
  this.rows.unshift({ p, mesh, target: 0, grow: 0 });
  if (this.rows.length > 30) { /* remove and dispose the oldest */ }
}
// per frame:
r.mesh.position.y += (r.target - r.mesh.position.y) * Math.min(1, dt * 5);   // damped settle, no overshoot
if (r.grow < 1) { r.grow = Math.min(1, r.grow + dt * 2.4); r.mesh.geometry.setDrawRange(0, Math.floor(r.mesh.geometry.index.count * r.grow / 3) * 3); }
r.mesh.material.opacity = Math.max(0, 0.95 - Math.max(0, -r.mesh.position.y - 5) * 0.16);   // older rows fade with depth
```

The draw range must stay a multiple of 3 (whole triangles). Cap the row count and dispose geometry and material: a console stays open for hours.

**Tune**: over/under offset `0.22`, `step` 0.34 (row spacing), damping `5`, growth `2.4` (about 0.4 s), max rows 30, fade start depth 5.

## 4. Shuttles that glow

A capsule lying on its side, emissive in its dye, with an additive sprite for the glow. One 64 px radial gradient texture is shared by all.

```js
const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.42, 6, 12),
  new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.7, roughness: 0.3 }));
m.rotation.z = Math.PI / 2;
const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
glow.scale.set(1.8, 1.8, 1); m.add(glow);
// per frame: ease between two lanes, with a small hop over the shed
s.k += dt * 1.05;
const e = Math.min(1, s.k < 0.5 ? 2 * s.k * s.k : 1 - Math.pow(-2 * s.k + 2, 2) / 2);
s.m.position.copy(this.pos(from, y).lerp(this.pos(to, y), e)); s.m.position.y += Math.sin(e * Math.PI) * 0.5;
if (s.k >= 1) { s.k = 0; s.hop++; sound.shuttle(); if (s.hop >= s.p.hops.length - 1) { this.weave(s.p); sound.beat(); onEvent(s.p); } }
```

`onEvent` is how the page learns that an event finished (the legend counts go up). In a real product, a server event would call `launch(path)` instead of the random spawner.

**Tune**: spawn interval 1.3-2.5 s (calmer is better), speed `1.05`, hop height `0.5`, glow scale 1.8.

## 5. Camera, labels and isolating a party

The camera sways slowly and follows the pointer a little; it never orbits.

```js
const ang = Math.sin(this.t * 0.12) * 0.1 + this.px * 0.16;
this.cam.position.set(this.base.x + Math.sin(ang) * this.base.z * 0.5, this.base.y - this.py * 1.6, this.base.z * Math.cos(ang * 0.6));
this.cam.lookAt(0, this.narrow ? 0.4 : 1.2, this.R * 0.1);
```

On narrow canvases (aspect below 1) the field of view widens to 62 and the camera moves back (`base` 0, 1.4, 31), and every other label steps up a row so neighbours do not collide.

Labels are real `<button>`s laid over the canvas (focusable, readable, translatable), moved every frame to the projected pillar top:

```js
const v = this.pos(el.dataset.l, this.H - 3.4).project(this.cam);
el.style.transform = `translate(${(v.x * 0.5 + 0.5) * b.width}px, ${(-v.y * 0.5 + 0.5) * b.height - 34}px) translateX(-50%)`;
```

Isolating a party fades every row that does not touch it to 0.08 and makes its shuttles blink; clicking the pillar itself does the same via a raycast on the pillar meshes:

```js
setFocus(l) { this.focus = l; for (const r of this.rows) r.mesh.material.opacity = !l || r.p.hops.includes(l) ? r.alpha : 0.08; }
```

**Tune**: sway amplitude `0.1` and speed `0.12`, pointer gains `0.16` / `1.6`, isolated opacity `0.08`.

## 6. The still version and quality steps

In reduced motion the 3D loom is built the same way but never ticks: `still: true` renders one frame with a fixed camera angle (0.04) after `resize()`, on theme change and on focus. Adaptive quality (`IWD.quality`, from the umbrella `core.js`) lowers the pixel-ratio cap from 1.75 to 1.25 to 1 when the page holds under 45 fps for 3 seconds.

## 7. The 2D loom (no-WebGL)

Same data, flat drawing on a canvas: warp lines with 2 px knots every row, weft bands 6 px tall with diamonds cut in the panel colour, dots on each hop, and a lozenge shuttle with a bright eye dragging its thread.

```js
x(lane) { const i = this.lanes.indexOf(lane), n = this.lanes.length, pad = Math.min(70, this.w * 0.07), step = (this.w - pad * 2) / (n - 1);
          return env.rtl ? this.w - pad - i * step : pad + i * step; }
g.fillStyle = bg;                                    // Sadu diamonds cut into the band
for (let d = 8; d < len - 6; d += 12) { const xx = a + dir * d; g.beginPath(); g.moveTo(xx, y - 3); g.lineTo(xx + 4, y); g.lineTo(xx, y + 3); g.lineTo(xx - 4, y); g.closePath(); g.fill(); }
```

Colours are read from CSS on every draw, so day/night needs no extra code. If the 3D constructor throws, the page replaces the canvas element with a fresh clone before drawing in 2D (a canvas that already has a WebGL context cannot give a 2D one).

## 8. The Sadu motif as a reusable overlay

One translucent SVG tile (light lines top and bottom, a light diamond, a dark half diamond, two triangles) goes on top of any dye with `background-image: var(--sadu)`. The full band (four dyed blocks, two diamonds each) is painted from the current thread tokens and repainted on theme change.

```js
IWD.saduURL = (h = 14) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${h * 2}' height='${h}'>
  <rect y='0' width='${h * 2}' height='1.2' fill='rgba(255,255,255,.45)'/> ... </svg>`)}")`;
html.style.setProperty('--sadu', IWD.saduURL(14));
```
```css
.fabric i { height: 9px; background: var(--c); background-image: var(--sadu); background-size: auto 100%; }
```

**Tune**: tile height (10 for progress, 14 for bands, 18 for covers, 26 for funnel bars); the opacities of the light and dark shapes, so the motif reads on both the lightest dye (wool) and the darkest (indigo).

## 9. The brief that assembles itself

Whole words, never letters: `IWD.words(el)` wraps each word in an inline-block span, then each one flies in from depth.

```js
IWD.enter(IWD.words($('#todayH')),
  { opacity: 0, transform: 'perspective(700px) translate3d(0, 30px, -220px) rotateX(50deg)', filter: 'blur(10px)' },
  { opacity: 1, transform: 'perspective(700px) translate3d(0, 0, 0) rotateX(0deg)', filter: 'blur(0px)' },
  { dur: 1100, stagger: 70 });   // expo.out
IWD.enter($('#todayBand'), { clipPath: env.rtl ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }, { dur: 1400, delay: 500 });
```

Keep the `perspective()` inside both keyframes: interpolating to `none` would flatten the depth mid-flight. Keep punctuation inside the same word as the bold phrase (`5 قرارات،`), or the comma can wrap to the start of the next line on its own.

## 10. KPI count-ups and small 3D bars

```js
IWD.tween({ from: 0, to, dur: 1500, delay: delay + i * 80, ease: IWD.ease.expoOut,
  onUpdate: (v) => (el.textContent = v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec })) });
```
```css
.b3   { width: 7px; height: calc(6px + var(--v) * 26px); transform-origin: bottom; }
.b3 .s { left: 100%; width: 4px; background: color-mix(in oklab, var(--c) 62%, black); transform-origin: left; transform: skewY(-40deg); }   /* side face */
.b3 .t { bottom: 100%; height: 4px; background: color-mix(in oklab, var(--c) 70%, white); transform-origin: bottom left; transform: skewX(-50deg); } /* top face */
```

The last bar (today) takes the accent; the others sit at 55 % opacity. Bars grow with `scaleY(0) -> 1`, 1.1 s, 40 ms stagger, starting 100 ms after the numbers. Latin digits with `tabular-nums` keep the width steady while counting.

## 11. Press-and-hold, the stamp, undo

The hold runs on the shared ticker, so it fills in 700 ms, drains in 300 ms if released, and pauses with the tab.

```js
const step = (t, dt) => {
  p = holding ? Math.min(1, p + dt / 0.7) : Math.max(0, p - dt / 0.3);
  b.style.setProperty('--hp', p.toFixed(3));                  // .hold::before { transform: scaleX(var(--hp)) }
  if (p >= 1) { IWD.ticker.remove(step); decide('ok'); } else if (!holding && p <= 0) IWD.ticker.remove(step);
};
b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); start(); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => b.addEventListener(ev, stop));
b.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) start(); });
```

The A key (and its legend chip) calls the same `start()`; Esc calls `stop()`.

The ceremony is a short timeline:

```js
await IWD.anim(stamp, [{ opacity: 0, transform: 'translateY(-80px) scale(2.4) rotate(-24deg)', filter: 'blur(6px)' },
                       { opacity: 1, transform: 'translateY(0) scale(1) rotate(-9deg)',     filter: 'blur(0px)' }], { dur: 320, ease: E.p4in });
sound.stamp(); if (kind === 'ok') sound.chime();
card.animate([{ scale: '1 1' }, { scale: '1.006 0.985' }, { scale: '1 1' }], { duration: 140 });                 // the hit
inner.animate([{ boxShadow: '0 0 0 0 currentColor' }, { boxShadow: '0 0 0 14px transparent' }], { duration: 500 }); // ink ring
await IWD.wait(600);                                                     // let it be seen
cardsBehind.forEach((c, i) => setCardPose(c, i));                        // the stack advances underneath (CSS transition)
const lifted = 'perspective(1200px) translateY(-56px) rotateX(20deg) scale(0.92)';
await IWD.anim(card, [{ transform: 'perspective(1200px) translateY(0) rotateX(0deg) scale(1)', opacity: 1 },
                      { transform: lifted, opacity: 1, offset: 0.75 }, { transform: lifted, opacity: 0 }], { dur: 520, ease: E.p3in });
// lift while opaque, fade only at the end: a translucent card over the next one reads as a smudge
```

The stamp itself is CSS: a 168 px circle with a `5px double` border, a dashed inner ring, a 9 % tint of `currentColor`, and a radial mask with a slightly lighter crescent so the ink looks pressed unevenly. Its colour comes from the decision (`--ok`, `--warn`, `--bad`); the label is a whole word, 30 px Zain 800, with the date below.

Undo: every decision registers a closure that puts the item back at the head of the queue and removes its fabric row; the toast button and Ctrl/Cmd+Z both call it while the toast is up (5.2 s).

**Tune**: hold 700 ms (600-900), stamp fall 320 ms, start scale 2.4, final rotation -9 deg, linger 600 ms.

## 12. Reject needs a reason

```js
if (r && !txt) { err.textContent = S.errR; err.hidden = false; textarea.focus(); return; }   // role="alert"
if (!r && !txt && !reqs.length) { err.textContent = S.errE; err.hidden = false; return; }
```

The requirement chips are toggle buttons (`aria-pressed`) and travel with the message, so the sender knows exactly what to fix before resubmitting.

## 13. Pipeline board: drag and keys

Pointer drag clones the card into a fixed "ghost" (rotated -3 deg, scaled 1.04), hit-tests columns with `elementFromPoint`, highlights the one under the pointer, then moves the real card and flies the ghost to its new rect (350 ms power3.out). The keyboard does the same with the arrows, mirrored by `env.fwd` so the right arrow moves "back" in Arabic:

```js
const dir = (e.key === 'ArrowRight' ? 1 : -1) * env.fwd, target = cols()[ci + dir];
target.appendChild(pc); pc.focus();
```

Dropping on the last two stages writes a ledger toast: the board and the ledger are threads of the same fabric.

## 14. Capsules that slot in and pop out

```js
// in: rise toward the viewer, drop into the socket with a small overshoot
IWD.enter(card, { transform: 'perspective(900px) translateZ(60px) rotateX(-14deg)', opacity: 0.72 },
                { transform: 'perspective(900px) translateZ(0) rotateX(0deg)', opacity: 1 }, { dur: 500, ease: E.backOut });
// out: pop up a little, settle back dimmer
card.animate([{ transform: 'perspective(900px) translateZ(0) rotateX(0deg)', opacity: 1 },
              { transform: 'perspective(900px) translateZ(40px) rotateX(10deg)', opacity: 1, offset: 0.33 },
              { transform: 'perspective(900px) translateZ(0) rotateX(0deg)', opacity: 0.72 }], { duration: 750, easing: E.p3out });
```

The capsule's woven top strip is `transform: scaleX(var(--on))` from the inline start, so switching off unravels it. Rail links carry `data-mod="<module>"`; `IWD.syncRail()` hides them with a class and re-places the rail indicator, and the toast says which link appeared or left.

## 15. The elastic pill (rail and segmented controls)

Two tweens, one per edge: the edge in the direction of travel leads (360 ms power3.out), the other follows (550 ms power3.inOut). A token cancels stale tweens. The rail runs it vertically on desktop and horizontally when the rail moves to the bottom on phones. The rail indicator carries a 3 px woven strip, painted from the same band as the logo mark.

## 16. Day and night as a spreading circle

```js
document.startViewTransition(apply);   // apply() flips data-theme, repaints the bands, recolours the loom
```
```css
::view-transition-old(root), ::view-transition-new(root) { animation: none; mix-blend-mode: normal; }
::view-transition-new(root) { animation: spread .7s cubic-bezier(.2,0,0,1); }
@keyframes spread { from { clip-path: circle(0 at var(--vx) var(--vy)); } to { clip-path: circle(150vmax at var(--vx) var(--vy)); } }
```

`--vx`/`--vy` are the toggle's centre. Without View Transitions, or in reduced motion, the swap is instant. Every colour, including the 3D materials and the 2D loom, comes from tokens, so one attribute flip recolours the whole console.

## 17. Command palette

Diacritic- and variant-insensitive matching, so people type the way they type:

```js
const norm = (s) => s.toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
```

Groups (sections, actions, results), `aria-activedescendant` on the input, arrows and Enter, Esc returns focus to where it came from, and Ctrl/Cmd+K also listens for the Arabic layout's key on the same position (`ن`).

## 18. The woven ledger months

Each month is a column of stacked bands, one per party, with a side face and a top face made by skew, so the stack reads as a 3D prism without WebGL:

```css
.mo .stk i::after { content: ""; position: absolute; top: 0; left: 100%; width: 10px; height: 100%;
                    background: color-mix(in oklab, var(--c) 60%, black); transform-origin: left; transform: skewY(-40deg); }
.mo .stk i:last-child::before { content: ""; position: absolute; bottom: 100%; left: 0; width: 100%; height: 10px;
                    background: color-mix(in oklab, var(--c) 70%, white); transform-origin: bottom left; transform: skewX(-50deg); }
```

Stacks grow with `scaleY(0) -> 1` (900 ms, 60 ms stagger). Every amount column header says "(example)", and the share column states its example rate.

## 19. Sound

```js
shuttle() { /* band-passed noise 1.8 kHz, Q 6, 70 ms */ tone('triangle', 420, 300, t, 0.06, 0.08); },
beat()    { tone('sine', 110, 55, t, 0.35, 0.22); },          // a row beaten in
stamp()   { tone('sine', 150, 60, t, 0.5, 0.25); /* + low-passed noise slap 120 ms */ },
chime()   { [659.25, 987.77].forEach((f, i) => tone('sine', f, 0, t + i * 0.09, 0.12, 0.9)); },  // approve only
```

Everything is created lazily after the sound button; nothing plays before it. Master gain 0.45.
