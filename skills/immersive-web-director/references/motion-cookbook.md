# Motion cookbook

Exact numbers. Use the tokens; do not invent per-component timings. Tokens live in the starter's `css/tokens.css` and `js/core.js`. Patterns marked *(starter)* are already implemented in the bundled starter; the others are recipes to build when a brief needs them.

## Contents
1. Durations
2. Easings and springs (CSS, JS, GSAP equivalents)
3. Stagger and rhythm
4. Named patterns with exact values
5. Scroll
6. Reduced motion mapping

## 1. Durations

| Token | ms | Use |
|---|---|---|
| `--dur-instant` | 80 | press (scale 0.97) |
| `--dur-fast` | 120 | hover, color change, toggle, tooltip |
| `--dur-base` | 200 | pop-in, menu, checkmark (measured from premium reels: 6 frames at 30 fps) |
| `--dur-slow` | 320 | cards, side panels, theme swap |
| `--dur-hero` | 500 | headline reveal, card expand, achievements |

Rules: **exit is ~30% shorter than enter** (enter 500 -> exit ~350). Most UI motion lives between 100 and 500 ms; long motion is the most common mistake. Nothing moves while the user is typing. Cinematic exceptions (only one at a time): hero intro 4-6 s once per visit, screen transition ~1.5 s, ceremony ~3 s.

## 2. Easings and springs

| Name | CSS | JS (`IWD.ease`) | GSAP | Use |
|---|---|---|---|---|
| standard | `cubic-bezier(0.2, 0, 0, 1)` | - | `power2.out`-ish | most motion, color |
| enter | `cubic-bezier(0.05, 0.7, 0.1, 1)` | - | `power3.out`-ish | something appears |
| exit | `cubic-bezier(0.3, 0, 0.8, 0.15)` | - | `power2.in`-ish | something leaves |
| in2 | `cubic-bezier(0.55, 0.055, 0.675, 0.19)` | `in2` (t^3) | `power2.in` | a drop falling, a flood covering |
| out2 | `cubic-bezier(0.215, 0.61, 0.355, 1)` | `out2` | `power2.out` | ripples, settling |
| out3 | `cubic-bezier(0.165, 0.84, 0.44, 1)` | `out3` (1-(1-t)^4) | `power3.out` | reveals, the flood receding, pill leading edge |
| inOut3 | `cubic-bezier(0.77, 0, 0.175, 1)` | `inOut3` | `power3.inOut` | pill trailing edge |
| expoInOut | `cubic-bezier(1, 0, 0, 1)` | `expoInOut` | `expo.inOut` | chapter numbers rolling |
| spring | `linear(...)` 41 points, damping 0.82, ~1% overshoot; suits ~450 ms | - | `back.out(1.2)`-ish | toggles, drag release, pill, card settle |
| bounce | `linear(...)` 41 points, damping 0.62, ~8% overshoot; suits ~500 ms | - | `elastic.out(1, 0.5)`-ish | checkmarks, celebrations ONLY |

Spatial motion (position, size) may overshoot slightly. Effects (opacity, color, blur) never overshoot. Curves never exceed ~1.1 except in a celebration.

Make your own spring as `linear()`: simulate x'' = -k(x-1) - c x' with k = stiffness, c = 2*damping*sqrt(k), sample 41 points over the duration, round to 4 decimals. Keep two or three springs total.

## 3. Stagger and rhythm

- Default stagger **60 ms** between siblings (lines, cards, list rows).
- Words of a headline: 120 ms (slower, more ceremonial).
- Panels in a dashboard: 50 ms. Table rows: 50 ms. Grid cells filling: 70 ms. Heatmap cells: diagonal, `delay = (row + col) * 50 ms`.
- Cap the total: if 12 items x 60 ms > 700 ms, lower the stagger, do not let a list take a second to appear.
- Per-particle start offset in a ceremony: random 0-35% of the timeline.

## 4. Named patterns

**Reveal with focus** *(starter)* (headlines, first paragraphs): opacity 0 -> 1, translateY 12px -> 0, blur 8px -> 0, 500 ms, enter curve, stagger 60 ms. Whole lines or words only.

**Pop** (chips, small cards, colors): opacity 0 -> 1, scale 0.96 -> 1, 200 ms, spring.

**Elastic pill** *(starter)* (active tab indicator): two edges animated separately. Moving toward the far side: leading edge 360 ms `power3.out`, trailing edge 550 ms `power3.inOut`. The indicator stretches then catches up. Moving back: swap them. If the tab row overflows, drop the pill and highlight the active tab statically.

**Medium flood transition** *(starter)* (screen to screen): blot grows from the click point to 2.9x the screen diagonal in 620 ms (`in2`), swap the screen underneath, wait 60 ms, blot shrinks toward the reading position (center, 45% height) in 850 ms (`out3`). A rim 12% larger and lighter leads the core. Plus a burst of the medium at the click point and a page sound.

**Hero intro** *(starter)* (once per visit): 350 ms pause -> a drop falls 800 ms (`in2`, scaleY 1 -> 1.5) -> impact: 3 ripples (1.6 s, each next one 0.3 s longer, starting 120 ms apart, `out2`) and a radial bloom -> 450 ms -> two side splats -> 350 ms -> the medium writes the brand word (mask in 900 ms, hold 350 ms, out 500 ms) -> title lines resolve from blur 10px (900 ms, stagger 120) -> the rest reveals (700 ms, stagger 80) -> chrome fades in (800 ms, delay 200).

**Card stack** *(starter)* (tactile): depth step 22 px down, scale -5.5% per card, rotation alternating -4 deg / +3.5 deg, brightness -18% per card, 3 cards visible; re-layout 600 ms `power3.out` (CSS: 320 ms spring). Fling when dragged past 110 px or released faster than 0.6 px/ms: 450 ms `in2` to 70% of the screen width, -60 px up, 24 deg. Hover tilt: rotateY up to 14 deg, rotateX up to 10 deg, through the card's 320 ms spring transition.

**Chapter switch** (scroll storytelling): number column rolls -100% per chapter, 900 ms `expo.inOut`; incoming items 800 ms from y 40 px with blur 12 px, stagger 70 ms; outgoing items 350 ms `power2.in` to y -30 px with blur 8 px.

**Count-up** *(starter helper: 900 ms `power3.out`, one number per call)*: 900-1400 ms, stagger 80 ms between numbers (add the delay yourself); Western digits unless the brief says otherwise.

**Form step** (one question per screen): outgoing 280 ms to y -30 px, blur 8; incoming 600 ms from y 40 px, blur 10, delay 220 ms; options stagger 60 ms; on a choice, auto-advance after 550 ms (not in reduced motion); the side card answers with a spring scale 0.97 -> 1 (700 ms).

**Ceremony** *(starter)* (particles become a word): scatter from the trigger point (radius 40 px), 2.1 s linear timeline with per-particle quint in-out and a swirl that peaks mid-flight; fade in 200 ms, the real text fades in from blur 8 px (600 ms) as particles fade out (900 ms); a three-note chime 120 ms apart.

**Press** *(starter)*: scale 0.97 in 80 ms. **Arrow nudge**: 3 px forward on hover (forward = left in RTL).

**Kinetic rows** *(starter)*: rows drift with scroll progress (0.9 x row width x speed), smear with scroll velocity: skewX up to 7 deg, bounded at +-40 units, smoothed 0.12 per frame.

## 5. Scroll

- Smooth scrolling libraries are optional; never hijack the scroll (no snapping the user to positions they did not choose).
- Scroll-linked: reading thread (scaleY with progress), words lighting up (opacity 0.16 -> 1 as the element crosses 85% -> 35% of the viewport), medium thinning (strength 1 -> 0.65 over the first screen).
- CSS scroll-driven animations (`animation-timeline: view()`) are fine for expand-on-scroll cards, with a static fallback.

## 6. Reduced motion mapping

| Normal | Reduced |
|---|---|
| any spatial move, blur, scale, tilt | 120-160 ms fade, or the final state at once |
| springs, bounce | standard curve |
| stagger | 0 |
| hero intro | a composed still of the medium + text present |
| flood transition | instant swap |
| kinetic rows, parallax, scroll smear | static |
| ceremony particles | the word fades in, the chime only if sound is on |
| progress indicators, focus rings | kept |
