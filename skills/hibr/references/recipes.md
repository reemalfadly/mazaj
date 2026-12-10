# Hibr recipes: how the ink is built

The techniques behind every signature moment of the starter, generalised and commented. Each excerpt is trimmed from working code in `templates/starter/`; the file is named so you can read it whole. Every recipe ends with what to tune.

## Contents
1. One canvas, one ticker, feature detection
2. The fluid and its three moods (hero, reading, ceremony)
3. The calligraphic bloom (drop -> ripple -> the ink writes the name)
4. Particles that re-form words
5. The live cursor trail
6. The ink-blot transition (CSS mask, and an in-shader variant)
7. The magazine page curl (RTL spine, LTR mirror)
8. Procedural ink-ring art
9. The piece stack with an ink smear
10. Chapters that tint the ink
11. Reading on paper: soak, thread, quote, separator drop
12. The status ink line and the acceptance ceremony
13. Empty, loading and error states in ink
14. Synthesized sound
15. Porting from ES modules and GSAP to classic scripts
16. Budgets and measured numbers

## 1. One canvas, one ticker, feature detection

The ink, the cursor trail and the particles share one full-screen canvas (`#medium`); the magazine has its own small canvas because it sits between DOM layers. Everything runs on the umbrella's single ticker (`IWD.ticker`, paused while the tab is hidden, `dt` clamped to 1/30 s).

```js
// ink-fluid.js (umbrella file, unchanged): boot, budget, and a real check that half-float targets work
renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
const ok = renderer.capabilities.isWebGL2 && (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
if (!ok) throw new Error('no float render targets');
renderer.setPixelRatio(Math.min(devicePixelRatio, env.small() ? 1.25 : 1.5)); // ink is soft: never full retina
fluid = new Fluid(renderer, env.small() ? { simRes: 96, dyeRes: 384 } : { simRes: 128, dyeRes: 640 });
renderer.setRenderTarget(fluid.vel.a);                                       // some phones announce half-float and render black
if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('incomplete');
```

Anything that throws sets `html.no-gl` and the page shows its designed still. Draw order per frame: fluid step -> fluid display -> `IWD.medium.after` callbacks (the particles render there with `autoClear = false`).

Tune: pixel-ratio caps; `simRes` / `dyeRes`; the adaptive step-down in the umbrella (`IWD.quality`).

## 2. The fluid and its three moods

The solver is the umbrella's Stable Fluids (`js/ink-fluid.js`, read `shader-starter-kit.md` section 3 for the passes). Hibr changes only its parameters per moment:

| Moment | `dyeDiss` | `velDiss` | `curl` | `strength` | Notes |
|---|---|---|---|---|---|
| Hero intro (bloom) | 0.12 | 0.5 | 32 | 1 | ink stays long and swirls |
| While the ink writes the name | 0.12 | 2.6 (set by `writeWord`) | 32 | 1 | velocity dies fast so the word holds its shape |
| After the word dissolves | 1.6 | 0.35 | 32 | 1 | clears the stage for the title |
| Hero idle | 0.5 | 0.35 | 26 | 1 -> 0.65 with scroll | ambient breath on |
| Night screens | 0.9 | 0.35 | 26 | 1 | trail 1 |
| Paper (reading, day theme) | 0.7 | 0.35 | 26 | 1.9 | trail 0.55, pigment display |
| Closing the ceremony | 2.5 for 1.2 s | 0.35 | 26 | as screen | wipes the ember away |

```js
// main.js: one function sets the mood of the ink for the current screen
function applyScene(name) {
  const paper = modeOf(name) === 'paper' || html.dataset.theme === 'day';
  Object.assign(med.S, { paper: paper ? 1 : 0, strength: paper ? 1.9 : 1, trail: paper ? 0.55 : 1,
    tone: IWD.tone('--medium-tone'), pigment: IWD.tone('--medium-paper') });
  med.fluid.params.dyeDiss = paper ? 0.7 : 0.9;
}
```

The display shader glows on night pages (`1 - exp(-d * 1.35)`, never clips) and on paper becomes a pigment the page drinks (premultiplied, `pow(a, 0.85) * 0.8`). Every splat passes through a global gain of 0.55 so the ink answers the action and never drowns the text.

Tune: `--medium-tone`, `--medium-glow`, `--medium-paper` in `tokens.css` (0..1 RGB, glow may exceed 1); `strength` on paper (1.6-2.2).

## 3. The calligraphic bloom

The hero intro in `main.js`. The whole word is drawn on a 2D canvas in the calligraphic face (the browser shapes the Arabic), uploaded as a mask, and the fluid adds dye where the mask is set, with a grainy edge that bleeds like ink in paper. The same canvas is sampled into points so the particles start exactly where the ink wrote.

```js
await IWD.wait(350);
drop.style.opacity = '1';                                       // 1) the drop falls and stretches
await drop.animate([{ transform: 'translateY(0) scaleY(1)' }, { transform: `translateY(${hitY + 40}px) scaleY(1.5)` }],
  { duration: 800, easing: 'cubic-bezier(0.55, 0.055, 0.675, 0.19)', fill: 'forwards' }).finished;
// 2) impact: three CSS ripples + one strong downward splat + a ring of ten small splats
F.splat(x, y, 0, -1100, glow.map((v) => v * 0.7), 0.32);
for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.28;
  F.splat(x + Math.cos(a) * 0.012, y + Math.sin(a) * 0.012, Math.cos(a) * 520, Math.sin(a) * 260 - 200, [0.06, 0.12, 0.55], 0.08); }
await IWD.wait(400); /* two side splats */ await IWD.wait(300);
// 3) the ink writes the name: whole word, calligraphic face, as large as fits 80% of the width
let size = Math.min(innerWidth * (env.small() ? 0.5 : 0.3), innerHeight * 0.36);
probe.font = `700 ${size}px ${CALLIG()}`; const w = probe.measureText(BRAND_WORD).width;
if (w > innerWidth * 0.8) size *= (innerWidth * 0.8) / w;
const word = { text: BRAND_WORD, font: `700 ${size}px ${CALLIG()}`, x: innerWidth / 2, y: innerHeight * 0.47 };
const wordPts = P.sample([word], env.small() ? 4 : 3);           // the particles will start from these points
await med.writeWord(word.text, word.font, word.x, word.y, { color: glow }); // mask in 900, hold 350, out 500
```

Two details make it work: wait for the calligraphic face before drawing (`document.fonts.load('700 80px ' + family, word)`; a canvas drawn with the fallback face writes the wrong shape), and keep the word centred slightly above the visual centre (47%) so the bloom below it reads as the ink pooling.

Tune: the face (`--font-callig`); the hold (350 ms); `amount` in `writeWord` (0.06-0.09: higher is brighter, smears sooner); the ring of splats (count, power) for a wider or tighter bloom.

## 4. Particles that re-form words

`js/particles.js`. Up to 17,000 points (7,000 on phones), each with a start, a target and four random numbers. The CPU only fills two arrays; all motion is in the vertex shader.

```js
function sample(lines, gap = env.small() ? 3 : 2) {          // whole words drawn on a canvas -> opaque pixels
  const { g } = IWD.medium.textCanvas(lines), W = innerWidth, H = innerHeight, img = g.getImageData(0, 0, W, H).data, pts = [];
  for (let y = 0; y < H; y += gap) for (let x = 0; x < W; x += gap) if (img[(y * W + x) * 4 + 3] > 140) pts.push(x, y);
  return pts;
}
function linesOf(els) {                                        // each element drawn in its own computed face and place
  return els.map((el) => { const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    return { text: el.textContent.trim(), font: `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
}
// hero: the written name becomes the two title lines
const landed = P.morph(wordPts, P.sample(P.linesOf(lines)), { colors, dur: 1900 });
await IWD.wait(1550); title.style.opacity = '1'; K.reveal(lines, { y: 0, blur: 10, dur: 900, stagger: 120 });
landed.then(() => P.fade(900));
```

```glsl
float t = clamp((uT - aRand.x * 0.35) / 0.65, 0.0, 1.0);                 // staggered start, up to 35% late
float e = t < 0.5 ? 16.0*t*t*t*t*t : 1.0 - pow(-2.0*t + 2.0, 5.0) / 2.0; // quint in-out
vec3 p = mix(aFrom, aTo, e); float bell = sin(3.14159 * t);                 // drift is strongest mid-flight
p += swirl(p, aRand.y) * uScatter * bell * (60.0 + aRand.z * 160.0);
p.xy += (aRand.zw - 0.5) * uScatter * bell * 260.0;
gl_PointSize = uSize * uDpr * (0.6 + aRand.z * 0.9) * (1.0 + bell * 0.6);   // particles swell in flight
```

Hand-over rule: the real DOM text appears (from blur) while the last particles are still landing, then the particles fade over 900 ms. The real text is what remains; the canvas is `aria-hidden`.

Colors: night = glow blue to white; paper = `--medium-paper` to near-black, or the particles vanish on the light page; ceremony = ember to white (night) or deep ember to ink (paper).

Tune: `dur` (1.6-2.4 s), `scatter` (0.8 calm, 1.3 ceremonial), `uSize` (2.2), the sample `gap` (2 desktop, 3-4 phone).

## 5. The live cursor trail

In the umbrella's `ink-fluid.js`. Pointer moves are queued, then averaged into ONE splat per frame (many tiny splats per frame cost more and look grainy):

```js
if (pending.length && S.trail > 0) {
  let sx = 0, sy = 0, dx = 0, dy = 0; const n = pending.length;
  for (const p of pending) { sx += p.x; sy += p.y; dx += p.dx; dy += p.dy; }
  fluid.splat(sx / n, sy / n, dx * 8, -dy * 8, S.tone.map((c) => c * 0.2 * S.trail), env.small() ? 0.18 : 0.1);
}
```

Off on touch devices and in reduced motion. The trail uses the current tone, so in the chapters it is tinted too.

Tune: velocity x8, dye x0.2, radius 0.1; `S.trail` per screen (1 night, 0.55 paper, 0.45 on dense work screens).

## 6. The ink-blot transition

The starter uses the umbrella's `transition.js`: a procedurally drawn blot (a circle with four layered sine wobbles and 26 satellite droplets) used as a CSS mask on two layers, a rim 12% larger in `--ink-blue` leading a core in ink night. Cover 620 ms accelerating from the click, swap, wait 60 ms, recede 850 ms toward the reading position (centre, 45% height). It works without WebGL.

The approved build also had an in-shader variant inside the fluid's display pass, with an edge that breathes (use it when you want the flood to mix with the live ink):

```glsl
if (wipe > 0.0) {
  vec2 p = vUv - wipeAt; p.x *= aspect;
  float edge = fbm(vUv * vec2(aspect, 1.0) * 3.2 + time * 0.15) * 0.42;   // the border is never a circle
  float r = length(p) + edge, t = wipe * 2.15;
  float cover = smoothstep(t, t - 0.018, r);
  float rim = smoothstep(t - 0.16, t - 0.02, r) * cover;                    // a lighter blue just behind the front
  col = mix(col, vec4(mix(night, vec3(0.16, 0.27, 0.78), rim * 0.85), 1.0), cover);
}
```

Tune: the blot's wobble amplitudes (10, 8, 5, 3 px at radius 190 of 512), the droplet count, cover and recede durations.

## 7. The magazine page curl

`js/magazine.js`. A plane of 64 x 40 segments, spine at x = 0, bends around a cylinder whose axis slides across the sheet. Arabic: the spine is on the right and the cover turns from left to right. For LTR the whole shape is mirrored in the vertex shader (`p.x *= uFlip`), the UVs are flipped so the textures still read correctly, and the front/back test is inverted because mirroring flips the triangle winding.

```glsl
vUv = vec2(uFlip < 0.0 ? 1.0 - uv.x : uv.x, uv.y);
vec2 dir = vec2(-cos(uAng), sin(uAng)), perp = vec2(-dir.y, dir.x);
vec2 A = dir * uS, q = position.xy - A; float d = dot(q, dir), t = dot(q, perp);
if (d > 0.0) { float th = d / uR;
  if (th < 3.14159) { p.xy = A + dir * (uR * sin(th)) + perp * t; p.z = uR * (1.0 - cos(th)); vShade = 0.72 + 0.28 * abs(cos(th)); }
  else { p.xy = A - dir * (d - 3.14159 * uR) + perp * t; p.z = 2.0 * uR; vShade = 0.97; } }
p.x *= uFlip;
// fragment: bool front = uFlip < 0.0 ? !gl_FrontFacing : gl_FrontFacing;  back face samples (1 - u, v)
```

The scroll driver (`p` = progress through a 340vh section with a sticky stage):

```js
const tiltP = Math.min(1, p / 0.28), openP = Math.max(0, Math.min(1, (p - 0.3) / 0.62)), e = inOutCubic(openP);
const ang = 0.38 * (1 - e);                                                      // the fold starts diagonal, ends vertical
const R = Math.max(1.2, W * 0.12 * Math.sin(Math.PI * Math.min(1, openP * 1.05)) + 1.2); // tightest bend mid-turn
u.uS.value = s0 + (s1 - s0) * e;                                                 // axis from beyond the sheet to -PI*R/2
const settle = 1 - inOutCubic(tiltP);                                            // first 28%: the closed issue turns to face you
group.rotation.set(0.55 * settle, -0.35 * settle * flip, 0.06 * settle * flip);
group.position.x = (W / 2) * (1 - e) * flip;                                     // slides so the spine ends at the centre
```

The camera is placed so one world unit equals one CSS pixel at z = 0 (`dist = (vh / 2) / tan(9deg)` with a 18deg FOV), so the 3D sheet lines up exactly with the HTML pages under it. The cover and its back are drawn on canvases from the DOM's copy (whole lines, `direction` set). Under the canvas, an HTML spread (contents page and editor's note) becomes visible once the cover has settled; its pages use `--spine` and `--open` set by the driver. Reduced motion renders the open state once; no WebGL shows the HTML spread (contents page only on phones).

Tune: the 0.28 / 0.3 / 0.62 split of the scroll; `ang` start (0.38 rad); bend radius factor (0.12 W); the cover drawing (`drawCover`).

## 8. Procedural ink-ring art

`js/art.js`, after the marbling technique of dropping ink on water: one to three centres, 18-26 concentric rings filled alternately with tone and background, every point displaced by one shared "breath" warp, an optional single accent ring, then +-7 grain. Seeded LCG, so a card's art is stable across reloads and every card differs.

```js
const warp = (x, y) => [x + Math.sin(y * 0.012 + k) * w * 0.035 + Math.sin(y * 0.031 + k * 2) * w * 0.012,
                        y + Math.cos(x * 0.01 + k * 1.3) * h * 0.03];
for (let i = rings; i > 0; i--) { ring(cx, cy, (i / rings) * R); g.fillStyle = i % 2 ? tones[i % tones.length] : bg; g.fill(); }
```

The grain pass touches every pixel, so draw each card once when its screen opens and keep the result on the element (`c._painted`); never redraw per frame.

Tune: `tones` (three per card, darkest second), `drops`, `rings`, warp amplitudes (0.035 / 0.012 / 0.03 of the size).

## 9. The piece stack with an ink smear

`js/pieces.js`: the umbrella's stack layout (22 px depth step, 5.5% scale, alternating -4 / +3.5 deg, 3 visible, fling past 110 px or 0.6 px/ms) plus three ink behaviours: each card paints its own ink-ring art from `data-seed` / `data-tones` / `data-bg`; dragging leaves a smear in that card's tone; the fling splashes it.

```js
if (IWD.medium.ok && !env.RM && Math.random() < 0.4)   // about every second move: enough to read as a smear
  IWD.medium.splat(e.clientX, e.clientY, (e.clientX - drag.lx) * 12, (e.clientY - drag.ly) * 12, drag.c._tone.map((v) => v * 0.3), 0.12);
```

A pointerdown on a link or button inside the card is ignored by the drag, so "Read" stays a link. Keyboard: ArrowLeft is next in RTL, ArrowRight in LTR; the count lives in an `aria-live` region.

Tune: smear probability (0.4), velocity x12, dye x0.3; card tones.

## 10. Chapters that tint the ink

`js/chapters.js`: a 330vh section with a sticky stage; the chapter index is `floor(progress * n)`. On change: the number column rolls (CSS transition 900 ms `cubic-bezier(1,0,0,1)`), incoming lines rise from 40 px and blur 12 px (800 ms, stagger 70 ms), outgoing lines leave faster (350 ms), the ink tone switches to the chapter's `--ch-tone`, two splats of that tone bloom on the side opposite the text, and the nib scratches. Leaving the section gives the ink its own tone back.

```js
const tone = IWD.tone('--ch-tone', chs[i]); med.S.tone = tone;     // the trail and the ambient breath follow
med.splat(innerWidth * side, innerHeight * 0.5, -400 * env.fwd, -200, tone.map((v) => v * 1.4), 0.4);
```

Tune: the tones in `.ch[data-tone]`; the splat strength (x1.4 / x0.9). Keep the tints in the same lightness band so none of them outshines the text.

## 11. Reading on paper

On the piece screen the page is paper (`data-mode="paper"`): the ink display switches to absorption, strength 1.9, trail 0.55.
- **Soak**: 500 ms after entering, one drop lands below the title and a smaller one beside it (`splat(..., [0.3, 0.38, 0.9], 0.12)`), with the drop sound.
- **Reading thread**: a 2 px line at the inline end fills with `scaleY(progress)` in `--paper-ink`.
- **Quote**: words light from 0.16 to 1 opacity as the block crosses the viewport (umbrella `kinetic.scrubWords`).
- **Separator drop**: an ink-drop shape between paragraphs; when it enters the view (IntersectionObserver, -30% bottom margin) it shrinks to nothing in 250 ms while nine tiny splats burst from its place into the paper.
- **Clap**: a toggle button whose drop fills, a small burst, a 500 ms bounce.

Tune: the soak colors (they are pigment on paper, so blue-violet reads as iron-gall ink); the separator burst size (0.03).

## 12. The status ink line and the acceptance ceremony

The timeline's line fills from the top to the current step over 1.8 s (`inOutCubic`, 900 ms delay), and a drop rides its head. The primary action marks the decision step in ember and, 400 ms later, plays the ceremony:

```js
const d = $('#tlDecide .tl-dot').getBoundingClientRect();
const from = { x: d.left + 12, y: d.top + 12, r: 40 };                    // the particles leave the decided step
med.S.tone = IWD.tone('--medium-ember');
const landed = P.morph(from, P.sample(P.linesOf([name])), { colors: [[1, 0.57, 0.25], [1, 1, 1]], scatter: 1.3, dur: 2100 });
setTimeout(() => med.burst(innerWidth / 2, innerHeight / 2, ember.map((v) => v * 0.6), 12, 700, 0.06), 1600);
await IWD.wait(1900); /* the real name resolves from blur, the label and the button follow */
await landed; P.fade(900);
```

The dialog is `role="dialog"` with `aria-modal`, labelled by the name; the ink canvas is raised above it (`#medium.top`) only while particles fly. Escape and the button close it, the ink is washed (dyeDiss 2.5 for 1.2 s) and focus returns to the trigger. Reduced motion: the name fades in with the label; the chime plays only if sound is on.

Tune: the source point (any element the action belongs to), `scatter`, the burst delay (1.6 s, just before the landing).

## 13. Empty, loading and error states in ink

Not in the starter's screens; build them from the same parts:
- **Empty**: one still drop (the `.sep span` shape at 2x) with one ring around it (`.ripples i`, static, 30% opacity) and one sentence. No particles, no fluid splat.
- **Loading**: reuse the reading thread: a 2 px line whose fill runs with progress and whose head is a drop. For indeterminate waits, let the drop travel the line in 1.6 s and fade, never a spinner.
- **Error**: no splash, no shake. The field's underline (a 1 px line) becomes a short dry stroke in the error color drawn in 200 ms, and the message appears as text. Ink that "fails" should look dry, not angry.

## 14. Synthesized sound

Off by default (umbrella `sound.js` plus `ink-sound.js`). Each sound is a few nodes:

```js
// the nib: 90 ms of white noise, high-passed at a random 2.6-4.4 kHz, a 10 ms attack and a 70 ms decay
f.type = 'highpass'; f.frequency.value = 2600 + Math.random() * 1800;
g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.035, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
// the drop: sine 880 -> 140 Hz in 180 ms, plus 600 ms of low-passed noise at 700 Hz
// the page: band-pass noise (Q 0.8) sweeping 900 -> 3200 -> 600 Hz over 650 ms
// the chime: C5, G5, C6 sines, 120 ms apart, 1.6 s decay
```

Tune: keep every sound under 0.7 s and the chime the only tonal one; randomise the nib so repeats never sound mechanical.

## 15. Porting from ES modules and GSAP to classic scripts

The approved build used ES modules, GSAP, ScrollTrigger and a smooth-scroll library. The starter needs none of them, so it opens by double-click:

| Original | Starter |
|---|---|
| `import * as THREE from 'three'` | `window.THREE` from `vendor/three.global.js` (`tools/vendor.py`) |
| `export class Fluid` in a module | an IIFE that sets `IWD.medium`, `IWD.particles`, `IWD.magazine` |
| `gsap.ticker.add` | `IWD.ticker.add` (one rAF, paused when hidden) |
| `gsap.to(obj, { v, duration, ease })` | `IWD.tween({ from, to, dur, ease, onUpdate })` (returns a promise) |
| `gsap.timeline().add(...)` with offsets | `async` functions with `await IWD.wait(ms)` and awaited tweens |
| `power2.in` / `power3.out` / `power3.inOut` / `expo.inOut` | `IWD.ease.in2` / `out3` / `inOut3` / `expoInOut` |
| `ScrollTrigger.create({ trigger, start: 'top top', end: 'bottom bottom', onUpdate })` | a passive scroll listener computing `-rect.top / (rect.height - innerHeight)` |
| `elastic.out(1, 0.5)` | the `--ease-bounce` `linear()` curve via WAAPI |
| smooth-scroll library | native scrolling (never hijack the scroll in a mockup) |

## 16. Budgets and measured numbers

| Item | Value |
|---|---|
| Fluid sim / dye | 128 / 640 desktop, 96 / 384 phone; 16 pressure iterations (10, then 6 under load) |
| Particles | 17,000 desktop, 7,000 phone |
| Pixel ratio | ink 1.5 / 1.25; magazine 2 / 1.5 (it carries text) |
| Own code (HTML + CSS + JS) | about 125 KB |
| three.js r170, classic build | 674 KB |
| Fonts (Plex Arabic 3 weights, Zain 4 weights, Aref Ruqaa 700; Arabic + Latin subsets) | about 443 KB |
| Hero intro | about 6 s once per visit, then 0 |
| Images | none: all art is procedural |
