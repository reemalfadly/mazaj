# Accessibility and performance checklist

Tick every line before you hand the mockup over. `tools/check.py` and `tools/record.mjs` verify the lines marked (auto); look at the rest yourself.

## Performance budgets

| Budget | Desktop | Phone |
|---|---|---|
| Frame rate during motion | 60 fps (16.7 ms per frame) | 60 fps target, never under 45 sustained |
| WebGL pixel ratio cap | 1.5 | 1.25 |
| Fluid sim / dye resolution | 128 / 640 | 96 / 384 |
| Ceremony particles | 17,000 | 7,000 |
| Own code (HTML + CSS + JS) | 250 KB (auto) | same |
| three.js (vendored, one file) | 800 KB (auto) | same |
| Fonts (woff2, chosen subsets) | 600 KB (auto) | same |
| Images | procedural first; any photo under 200 KB, AVIF/WebP | same |
| Hero ready (first frame of the intro) | under 1.5 s on a local file | under 2.5 s |

- [ ] One rAF loop; work stops when the tab is hidden; off-screen effects stop updating.
- [ ] Adaptive quality steps down when fps stays under 45 (the starter does this).
- [ ] Animate only `transform`, `opacity`, `filter` on small elements; never layout properties.
- [ ] `filter: blur()` only on text-sized elements and only during a reveal (blur on large areas costs a lot on phones).
- [ ] No per-frame allocation in hot loops (reuse arrays, vectors).
- [ ] Render targets disposed on resize.
- [ ] Recorder shows no page or console errors (auto); frame rate checked with `--headed` on real hardware.

## Graceful degradation

- [ ] **No CDN, no remote URL at runtime** (auto for links in src, href, url(), quotes and template strings; also open the network panel once). All runtime files are local; three.js comes from `tools/vendor.py` (npm registry, sha512 verified) at build time only.
- [ ] **No WebGL** (old GPU, blocked WebGL, missing vendor file): a designed still (gradient of the medium), every screen usable (auto: `no-webgl_*` stills). Test with `?nogl`.
- [ ] **Reduced motion** (`prefers-reduced-motion: reduce`, or `?static`): a complete, beautiful static version, not a broken one (auto: `reduced-motion_*` stills; also look at them):
  - spatial motion -> 120-160 ms fade or final state; springs -> standard curve; stagger 0
  - the hero shows a composed still of the medium and the full text at once
  - transitions swap instantly; kinetic rows static; ceremony fades the word in
  - progress bars, focus rings and state changes are kept
- [ ] **Sound** is synthesized, off by default, starts only after a click on the sound control, has a visible on/off state (`aria-pressed`), and nothing autoplays.
- [ ] Touch devices: no pointer trail, no hover-only information, drag and buttons both work.

## Accessibility (WCAG 2.2 AA)

- [ ] Contrast 4.5:1 for text, 3:1 for large text and UI parts, in BOTH day and night (auto for the token pairs).
- [ ] Text never sits on the moving medium without a guaranteed contrast floor (dim the medium behind text, or keep text on a calm area).
- [ ] Every canvas is `aria-hidden="true"`; its meaning exists in real text.
- [ ] Animated text exists as real DOM text (kinetic rows have a screen-reader sentence; particle words are real headings shown after the particles).
- [ ] Keyboard: every action reachable; visible focus ring; the card stack answers arrow keys (mirrored in RTL); Escape closes the ceremony dialog; focus moves into a dialog and returns after.
- [ ] Dialogs: `role="dialog"`, `aria-modal`, labelled.
- [ ] Live counts (`aria-live="polite"`) for things that change without navigation (card count).
- [ ] No flashing more than 3 times a second; no full-screen strobe in the ceremony.
- [ ] Skip link to the main content.
- [ ] Touch targets at least 44 x 44 px (the starter: 48 for product buttons, 44 in the review dock).
- [ ] `lang` and `dir` on `<html>`; mixed-direction strings isolated.

## Arabic and RTL

- [ ] No letter-by-letter animation, no letter-spacing on Arabic, no italic Arabic (auto catches the common JS splitting patterns; also read the code).
- [ ] Logical CSS properties only; horizontal motion multiplied by the direction (`--fwd`).
- [ ] "Next" moves left; directional icons mirrored; clocks, checks and play icons not mirrored.
- [ ] Fonts loaded before text is measured or drawn on a canvas.
- [ ] Line height 1.7-1.9 for Arabic body text.
- [ ] Numbers: Western digits unless the brief asks for Arabic-Indic; codes and emails in `dir="ltr"`.

## Restraint check (the luxury test)

- [ ] One accent color, used only on the primary action and one word of the title (count the places on each screen).
- [ ] One signature move per screen; everything else calm.
- [ ] Weight contrast in headlines (light vs. heavy), not size alone.
- [ ] Nothing moves while the user types.
- [ ] No generic look: no purple-to-blue gradient, no identical shadowed cards, no stock 3D icons, no glass on long text.
