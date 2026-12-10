# Shader starter kit (three.js, WebGL2)

Building blocks behind the signature moves. The fluid and the particles are complete in the starter (`js/ink-fluid.js`, `js/ceremony.js`); the page curl and procedural art below are drop-in recipes.

## Contents
1. Feature detection and budgets
2. Full-screen pass (one triangle)
3. Stable Fluids: passes, parameters, recipes per metaphor
4. "The medium writes a word" (mask dye)
5. Night glow vs. paper absorption (display)
6. Noise and fbm
7. Particle morph (scatter -> word)
8. Page curl (a real sheet bending around a cylinder, RTL-aware)
9. Procedural art without image files
10. Sharing one canvas, pausing, disposing

## 1. Feature detection and budgets

```js
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
const gl = renderer.getContext();
const ok = renderer.capabilities.isWebGL2 && (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
if (!ok) throw new Error('fallback');               // -> html.no-gl, a designed CSS still
renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.25 : 1.5)); // soft media never need full retina
THREE.ColorManagement.enabled = false;               // shader colors are raw values
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
```

Wrap the whole WebGL boot in `try/catch`. Anything that throws -> the no-WebGL version, never a blank page.

## 2. Full-screen pass

One oversized triangle covers the screen with fewer fragment-shader seams than a quad:

```js
const g = new THREE.BufferGeometry();
g.setAttribute('position', new THREE.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0], 3));
const mesh = new THREE.Mesh(g, material); mesh.frustumCulled = false;
// vertex: vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0., 1.);
```

## 3. Stable Fluids

Order per frame: **curl -> vorticity -> divergence -> pressure (clear with decay, then N Jacobi iterations) -> gradient subtract -> advect velocity -> advect dye**. Render targets are ping-pong pairs, `HalfFloatType`, linear filtering, no depth.

| Parameter | Desktop | Phone | Effect |
|---|---|---|---|
| sim resolution (short side) | 128 | 96 | velocity grid: cost and swirl detail |
| dye resolution (short side) | 640 | 384 | color sharpness |
| pressure iterations | 16 (10, then 6 if fps drops) | same | incompressibility; the main cost |
| curl (vorticity) | 26 (32 in the intro) | same | small swirls; higher = more turbulent |
| velocity dissipation | 0.35 | same | how long motion lasts |
| dye dissipation | 0.9 night, 0.7 paper; 0.12 during the intro bloom, 1.6 to clear | same | how long the medium stays |
| pressure decay | 0.8 | same | stability |

Splat (add velocity and dye at a point): Gaussian `exp(-dot(p,p)/radius)` with `p.x *= aspect`; radius 0.06-0.4 (divided by 100 in the shader). Pointer trail: average the pointer deltas of the frame, one splat with velocity x8, dye x0.2. Scale all dye by a global gain (0.55) so the medium answers the action and never drowns the text.

Recipes per metaphor (same solver):

| Medium | Tones | Dye diss. | Curl | Display |
|---|---|---|---|---|
| ink | deep blue, glow white-blue | 0.9 | 26 | night glow / paper absorb |
| smoke / steam | warm grey to white | 1.4 | 12 | additive, low alpha, upward splats |
| water / tide | teal to deep blue | 0.5 | 8 | refract text slightly by sampling with velocity offset |
| light | warm white, amber | 2.0 | 4 | additive, bloom-like (1 - exp(-d)) |
| sand / dust | ochre, umber | 1.2 | 2 | paper mode only, grainy noise on alpha |

## 4. The medium writes a word

Draw the WHOLE word on a 2D canvas the size of the viewport (`ctx.direction = 'rtl'` for Arabic, `textAlign = 'center'`, after `document.fonts.ready`), upload it as a texture, and add dye where its alpha is set, with a grainy edge:

```glsl
uniform sampler2D uTarget, uMask; uniform vec3 color; uniform float amount, time;
void main(){
  float m = texture2D(uMask, vUv).a;
  float g = 0.65 + 0.7 * n(vUv * 90.0 + time * 0.6);      // value noise: ink bleeding into paper
  gl_FragColor = vec4(texture2D(uTarget, vUv).xyz + color * m * amount * g, 1.0);
}
```

Raise velocity dissipation (2.6) while writing so the word holds its shape, ramp `amount` 0 -> 0.075 in 900 ms (ease-in), hold 350 ms, ramp out 500 ms, then restore 0.35 so it dissolves into living fluid.

## 5. Night glow vs. paper absorption

```glsl
vec3 d = max(texture2D(uDye, vUv).rgb, 0.) * strength;
vec3 c = 1.0 - exp(-d * 1.35);                    // soft tone-map: never clips
float a = clamp(max(max(c.r, c.g), c.b), 0., 0.92);
if (paper > 0.5) {                                 // light page: pigment, multiplied feel
  vec3 hue = c / max(a, 1e-4);
  vec3 pig = mix(pigment, pigment * (0.55 + hue * 0.9), 0.55);
  float pa = pow(a, 0.85) * 0.8; gl_FragColor = vec4(pig * pa, pa);
} else gl_FragColor = vec4(c, a);                  // dark page: the medium glows
```

Blend with `OneFactor, OneMinusSrcAlpha` (premultiplied). On paper raise `strength` (1.9) and lower the trail (0.55).

## 6. Noise and fbm

```glsl
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a*n(p); p *= 2.03; a *= .5; } return s; }
```

Use fbm for organic edges (a wipe whose border breathes: `r = length(p) + fbm(uv*3.2 + t*.15) * .42`).

## 7. Particle morph (scatter -> word)

Sample the canvas-drawn word every 2-3 px where alpha > 140 -> target points. Each particle has `aFrom`, `aTo`, `aRand(vec4)`. All motion on the GPU:

```glsl
float t = clamp((uT - aRand.x * 0.35) / 0.65, 0., 1.);                    // staggered start
float e = t < .5 ? 16.*t*t*t*t*t : 1. - pow(-2.*t + 2., 5.) / 2.;        // quint in-out
vec3 p = mix(aFrom, aTo, e); float bell = sin(3.14159 * t);
p += swirl(p, aRand.y) * uScatter * bell * (60. + aRand.z * 160.);       // drift peaks mid-flight
gl_PointSize = uSize * uDpr * (0.6 + aRand.z * 0.9) * (1. + bell * 0.6);
```

Fragment: round soft point (`discard` outside r 0.5, smoothstep falloff), color mixed between two tones by `aRand.y`. Budget: 17,000 points desktop, 7,000 phone. On a light page use dark pigment tones, or the particles vanish.

## 8. Page curl (recipe)

A plane (64 x 40 segments) bends around a cylinder of radius R whose axis moves across the sheet. The spine is on the RIGHT for Arabic books (the page turns from left to right); mirror `dir` for Latin.

```glsl
uniform float uS, uR, uAng;            // axis position, radius, axis angle
varying vec2 vUv; varying float vShade;
void main(){
  vUv = uv;
  vec2 dir = vec2(-cos(uAng), sin(uAng)), perp = vec2(-dir.y, dir.x);
  vec2 A = dir * uS, q = position.xy - A;
  float d = dot(q, dir), t = dot(q, perp);
  vec3 p = vec3(position.xy, 0.); vShade = 1.;
  if (d > 0.) {
    float th = d / uR;
    if (th < 3.14159) { p.xy = A + dir * (uR * sin(th)) + perp * t; p.z = uR * (1. - cos(th)); vShade = .72 + .28 * abs(cos(th)); }
    else { p.xy = A - dir * (d - 3.14159 * uR) + perp * t; p.z = 2. * uR; vShade = .97; }   // flat on the far side
  }
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}
// fragment: gl_FrontFacing ? front texture : back texture with uv.x mirrored; color *= vShade.
```

Drive it with scroll (`p` 0..1): first 30% tilts the closed object toward the viewer, then `uS` goes from beyond the sheet to `-PI*R/2` with ease-in-out-cubic while the angle eases from 0.38 rad to 0 and `R = W*0.12*sin(PI*open) + 1.2` (the bend is strongest mid-turn). Draw the cover and back on canvases (whole Arabic lines, `direction = 'rtl'`). Reduced motion: show the open spread, no curl. No WebGL: the HTML spread with a CSS shadow at the spine.

## 9. Procedural art without image files

"Rings on water" covers, card art and avatars, seeded so every card differs but stays on palette:

```js
function rng(seed){ let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
// for each of 1-3 drop centers: draw 18-26 concentric rings from large to small, alternating tone/background,
// each ring a closed path of 160 points displaced by a shared sine "breath" warp; optional single accent ring;
// finish with +-7 grain noise on the pixels. Export with canvas.toDataURL('image/jpeg', 0.86).
```

This keeps image weight near zero and avoids generic stock or AI imagery.

## 10. One canvas, pausing, disposing

- One full-screen canvas for the medium; the ceremony renders into it after the fluid (`autoClear = false`). A second canvas only for an object that must sit between DOM layers (the page curl).
- One `requestAnimationFrame` loop; skip work when the tab is hidden and when the section is off screen.
- Adaptive quality: if fps stays under 45 for 3 s, step down (pressure iterations 16 -> 10 -> 6, dye resolution x0.6).
- On resize, debounce 150 ms, then resize the renderer and recreate render targets (dispose the old ones).
