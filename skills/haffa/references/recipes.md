# Haffa recipes

The techniques behind the fore-edge, taken from the approved build and generalised. Every excerpt is trimmed from `templates/starter/js/` or `css/`; open the file for the full version. Each recipe ends with what to tune.

## 1. One shader, one quad, one renderer per edge (three.js)

The whole book (page block, two boards, the top board seen from above, the contact shadow) is ONE fragment shader on a full-screen quad. No meshes, no lights, no textures except the painting and the inscription. It is cheap enough to give each edge canvas its own renderer (the starter uses three: hero, featured block, ceremony).

```js
// edge.js, initGL()
const r = new THREE.WebGLRenderer({ canvas, alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
r.setClearColor(0x000000, 0);
const mat = new THREE.ShaderMaterial({
  uniforms: this.u,                       // { uRes: {value: [w, h]}, uBlock: {value: [x0, y0, x1, y1]}, ... }
  vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: FRAG,
  depthTest: false, depthWrite: false, blending: THREE.NoBlending, // one draw onto a cleared canvas
});
const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
mesh.frustumCulled = false;
this.scene = new THREE.Scene(); this.scene.add(mesh);
this.cam = new THREE.Camera();            // identity: the quad is already in clip space
```

- `ShaderMaterial` (not `RawShaderMaterial`) lets you write GLSL 1 style (`gl_FragColor`, `texture2D`); three.js adds the WebGL 2 defines.
- The shader outputs **premultiplied** color (`vec4(c * a, a)`), so the page shows through around the book.
- Textures come from canvases. Set `flipY = false` (canvas row 0 = top page) and create a new `CanvasTexture` when the size changes (three.js allocates immutable storage).
- Size the drawing buffer yourself: `r.setPixelRatio(1); r.setSize(w * dpr, h * dpr, false)` with dpr capped at 2 (1.5 on touch).

Tune: the dpr cap first if a phone struggles; then `pagePx` (fewer, thicker pages).

## 2. Draw only while something moves

An edge has no loop. Anything that changes it calls `kick()`, which schedules one frame; the frame advances tweens and the pointer follow and re-kicks only while something is still moving. An idle library page draws zero frames.

```js
kick() { if (!this.raf) this.raf = requestAnimationFrame((t) => this.frame(t)); }
frame(now) {
  this.raf = 0; let active = false;
  /* advance tweens, set active while any runs */
  c.ptrY   += (tg.ptrY   - c.ptrY)   * 0.16;   // position: snappy
  c.ptrAmt += (tg.ptrAmt - c.ptrAmt) * 0.10;   // lift amount: softer, so the paper "settles"
  if (Math.abs(tg.ptrY - c.ptrY) > 0.0006 || Math.abs(tg.ptrAmt - c.ptrAmt) > 0.002) active = true;
  if (this.visible) this.draw();               // an IntersectionObserver clears `visible` off screen
  if (active) this.kick();
}
```

The two lerp factors are the "physics" of the thumb: a critically damped follow that never overshoots, because paper does not bounce. Tune: 0.12-0.2 for position, 0.06-0.12 for amount.

## 3. The riffle lens (the heart of the shader)

`t` runs down the page block (0 = top page). Pages near the pointer and near a travelling wave are pushed apart by remapping `t` through a Gaussian lens, then the pixel finds which page it is on.

```glsl
float bump(float d, float s){ return exp(-(d*d)/(s*s)); }
float win  = smoothstep(0.0, 0.07, t) * smoothstep(1.0, 0.93, t);           // no lens at the boards
float dP = t - uPtr.x,  dW = t - uWave.x;                                  // pointer and wave positions
float tSrc = t - win * (0.55 * uPtr.y * dP * bump(dP, 0.10) + 0.5 * uWave.y * dW * bump(dW, 0.075));
float F = clamp(uPtr.y * bump(dP, 0.115) + uWave.y * bump(dW, 0.094) + uFan, 0.0, 1.0); // how open here
float pi = floor(tSrc * uN), fr = fract(tSrc * uN);                         // page index, place inside it
float gap = 1.0 - smoothstep(0.0, 0.16 + 0.30 * F, fr);                     // dark gap widens as pages open
```

- `0.55` and `0.5` are lens strengths; `0.10` / `0.075` are the lens radii in block heights.
- Each page also slides sideways by `(…) * (0.55 + 0.9 * hash(pi))`: a per-page random factor that makes the riffle look like real, unevenly lifted sheets.
- `uFan` opens the whole block and adds a shear (`0.085 * uFan`), which reads as the book being bent open.

Tune: lens radius for a wider or tighter thumb; `uN` (from `pagePx`) for paper thickness.

## 4. Two sampling spaces: the painting and the inscription

This is the trick that makes the metaphor work.

```glsl
// The painting is sampled in UNSHIFTED block space: it only "lines up" while the pages fan.
float rev = smoothstep(0.14, 0.72, F) * uHasPaint;
vec3 paint = texture2D(uPaint, vec2(u, t)).rgb;
col = mix(col, paint * (0.80 + 0.28 * cyl) * (1.0 - gap * 0.5), rev);

// The inscription is sampled in SHIFTED page space: it is printed ON each page and moves with it,
// and it appears page by page as uBrand passes.
float m   = texture2D(uMark, vec2(uu, tc)).a;
float vis = smoothstep(pi / uN - 0.012, pi / uN, uBrand * 1.03);
col = mix(col, uInk * (0.86 + 0.22 * cyl), m * vis * (1.0 - 0.65 * rev));
```

A real fore-edge painting is made on the fanned edge, so it is visible only when fanned; an ownership stamp is made on the closed edge, so it is visible when closed and breaks up when fanned. The shader does the same.

Tune: `0.14 / 0.72` decide how far the pages must open before the painting resolves.

## 5. Timelines

All timelines are promise chains on the edge's own tweens (`tween(key, to, ms, ease, delay)` resolves at the end).

```js
// Hero opening (main.js): about 4.5 s once, never again until replay.
await IWD.wait(500);
await heroEdge.riffle(1250, 1);                       // wave top -> bottom, inOut
heroEdge.tween('light', 0.75, 1600, 'inOut');         // the light sweeps while...
await heroEdge.tween('fan', 1, 720, 'out');           // ...the pages fan: the painting shows
await IWD.wait(1300);
await heroEdge.tween('fan', 0, 760, 'inOut');

// riffle() and inscribe() (edge.js)
async riffle(dur = 1300, amt = 1) { this.cur.waveY = -0.15; this.tween('waveAmt', amt, 220, 'out');
  await this.tween('waveY', 1.15, dur, 'inOut'); await this.tween('waveAmt', 0, 260, 'out'); }
async inscribe(dur = 1600) { this.cur.brand = 0; this.cur.waveY = -0.15; this.tween('waveAmt', 0.85, 200, 'out');
  this.tween('waveY', 1.15, dur, 'lin'); await this.tween('brand', 1, dur, 'lin'); await this.tween('waveAmt', 0, 300, 'out'); }
```

The inscription is **linear** on purpose: a stamp passes at a constant speed; easing it makes the name look typed.

A paper tick fires every time 1/40 of the block passes the thumb or the wave (`onPage`), so the sound speed always matches the visual speed.

## 6. Scroll scrubbing (the featured block)

A 300vh section with a sticky stage. Progress `p` (0..1) drives the edge directly, no tweens, so scrolling back plays it backwards.

```js
const p = clamp(-r.top / (r.height - innerHeight));
c.waveY   = -0.2 + smooth(0.02, 0.36, p) * 1.4;
c.waveAmt = smooth(0.02, 0.08, p) * (1 - smooth(0.3, 0.38, p)) * 0.95;
c.fan     = smooth(0.38, 0.56, p) * (1 - smooth(0.74, 0.9, p));
c.light   = 0.15 + p * 0.7;
featureEdge.kick();
```

Tune: the bands; keep a still hold (56-74%) where the painting is fully readable.

## 7. The Canvas 2D fallback

Without WebGL every page is one `fillRect` of a horizontal gradient (the light stripe), then a slice of the painting (`drawImage` of one row band, alpha = how open), a slice of the tinted inscription, and a dark gap rect. Use 1.5x thicker pages than WebGL. It runs the same tweens and the same pointer, so the fallback is interactive.

Tune: the gap alpha (`0.34` gilt, `0.14` paper) so the sheets stay visible at rest.

## 8. The hidden painting

`paintCanvas()` draws a gradient field, an eight-point star lattice at 28% alpha in gilt, a vignette, then ONE word and one line, whole, with the display face. On a riffled edge only big shapes survive: one word at about 46% of the height, no small text but the line under it.

## 9. The CSS shelf of fore-edges

Books stand edge-out. Each is a three-column grid: board, pages, board. The sheets are a repeating gradient; the painting is a second layer masked by the same sheet lines.

```css
.fe-pages { background:
  linear-gradient(90deg, rgb(0 0 0 / .14), transparent 28%, transparent 72%, rgb(0 0 0 / .10)), /* concave edge */
  repeating-linear-gradient(90deg, var(--page-a) 0 1.4px, var(--page-b) 1.4px 2px); }        /* the sheets */
.fe-paint { opacity: 0; transition: opacity 360ms var(--e-out);
  background: /* gilt lattice */ …, linear-gradient(180deg, color-mix(in oklab, var(--cloth) 70%, white), var(--cloth));
  mask: repeating-linear-gradient(90deg, #000 0 1.4px, rgb(0 0 0 / .6) 1.4px 2px); }
.fe-title { writing-mode: vertical-rl; }  /* fore-edge titling */
.fe:hover .fe-paint, .fe.is-match .fe-paint { opacity: .96; }
```

Height and thickness follow the page count (`168 + k*92` and `26 + k*36` px). The entrance uses an animation with `fill: backwards` so it never overrides the hover transform afterwards.

## 10. Search riffles through the edges (FLIP)

On each keystroke: measure every edge, reorder (matches first), measure again, then animate from the old place with a lift, a beat apart per book, and flick the sheet lines.

```js
sorted.forEach((el, i) => {
  const dx = first.get(el).left - el.getBoundingClientRect().left;
  el.animate([{ transform: `translateX(${dx}px)` },
              { transform: `translateX(${dx * 0.1}px) translateY(${isMatch ? -16 : -6}px)`, offset: 0.7 },
              { transform: 'none' }], { duration: 620, delay: Math.min(i, 10) * 28, easing: 'cubic-bezier(.16,1,.3,1)' });
});
```

Matches keep `.is-match` (lifted, painting showing, a gilt line under them); the rest get `.is-out` (28% opacity, desaturated).

## 11. The riffle transition

Sixteen grid rows of paper, each animated across the screen with WAAPI: in 380 ms, 18 ms stagger, swap the screen, out 420 ms. Direction comes from `--fwd`: strips enter from `translateX(${102 * fwd}%)` and leave to the opposite side, so Arabic riffles left to right.

## 12. The book arrives edge-first

The 3D CSS book is six faces with `preserve-3d`. Every horizontal rotation is multiplied by `--fwd`, so the spine sits on the right of an Arabic book and the cover opens around it.

```css
.bigbook .b3-in { transform:
  translateX(calc(var(--open) * var(--w) * .5 * var(--fwd)))
  rotateX(calc((1 - var(--face)) * 6deg))
  rotateY(calc(var(--turn) * (1 - var(--face)) * var(--fwd) * -1)); }
.bb-cover { transform-origin: var(--start) center;
  transform: translateZ(calc(var(--d) / 2 + .5px)) rotateY(calc(var(--open) * 178deg * var(--fwd) * -1)); }
```

JS animates `--turn` from 88deg (fore-edge facing you) to 24deg in 1100 ms with eight ticks; scroll then drives `--face` (0-28% of the section) and `--open` (22-70%).

## 13. The reader leaf

The leaf sits on the inline-end half and hinges on the gutter (`transform-origin: var(--start)`). Forward is `rotateY(0 -> 180deg * -fwd)` with a `translateZ(18px)` lift at the midpoint and a shade layer peaking at 50%. On phones the leaf is the whole page and fades out after 55% of the turn.

## 14. One name across the whole pile

Each book in "my shelf" contains the SAME full-size name, positioned by its own offset in the pile, and clipped by its own edge. Together the slices print one name across all the edges.

```js
const top = edges[0].getBoundingClientRect().top, H = edges.at(-1).getBoundingClientRect().bottom - top;
edges.forEach((e) => e.querySelector('.pb-brand').style.cssText = `--off:${e.getBoundingClientRect().top - top}px;--pileH:${H}px`);
```
```css
.pb-edge { overflow: hidden; }
.pb-brand { position: absolute; inset-inline: 0; top: calc(-1 * var(--off)); height: var(--pileH); display: grid; place-content: center; }
```

Selecting a book slides it out by `44px * fwd`, which breaks the name exactly where that book is: a quiet way to say "this one".

## 15. Paper sound synthesis

One half-second buffer of white noise, reused with a random start offset; every sound is that noise through one biquad with a 4 ms attack and an exponential release.

```js
function burst({ dur, freq, q, gain, type = 'bandpass', at = 0 }) {
  const t = ctx.currentTime + at, src = ctx.createBufferSource(); src.buffer = noise;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master); src.start(t, Math.random() * 0.3); src.stop(t + dur + 0.02);
}
tick()  -> burst({ dur: 0.025, freq: 2600 + Math.random() * 1800, q: 1.6, gain: 0.05 })   // max one per 28 ms
turn()  -> burst({ dur: 0.32, freq: 1400, q: 0.5, gain: 0.07 }) + burst({ dur: 0.05, freq: 3800, q: 2, gain: 0.04, at: 0.22 })
stamp() -> burst({ dur: 0.12, freq: 180, q: 0.7, gain: 0.35, type: 'lowpass' }) + a 40 ms click at 2.4 kHz
```

The random frequency per tick is what turns a train of identical clicks into paper. Tune the 28 ms rate limit: lower is louder and harsher.
