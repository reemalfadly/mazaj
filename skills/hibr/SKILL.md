---
name: hibr
description: "Build an immersive mockup whose medium is living ink: a WebGL drop blooms and writes the product name in calligraphy, the ink breaks into particles that re-form as the title, the cursor leaves a live ink trail, screens change with an ink blot that floods from the click, a 3D magazine cover page-curls open with scroll (spine on the right in Arabic), chapters tint the ink, authors' pieces sit in a draggable card stack, and ember particles gather into an author's name on acceptance. Night-ink and paper reading modes. Ships a working starter (3 screens, phone, no-WebGL and reduced-motion stills). Use it for products made of writing: literary magazines, newsletters, publishing platforms, writing apps, poetry and calligraphy, editorial journals, author communities, book launches. Not for dashboards, fintech, sport or anything that must feel fast and loud. Arabic triggers: حبر، قطرة حبر تكتب الاسم، مجلة أدبية تفاعلية، نشرة بريدية فخمة، منصة نشر، غلاف ينقلب، خط عربي متحرك."
---

# Hibr · حِبْر — ink as the medium

A concept skill of the immersive method (`immersive-web-director`). Reach for it at phase 4 when the chosen metaphor is ink, or directly when the product is made of written words. It brings a tested starter, the recipes behind it, and a worked case study. The output is still a **mockup for approval**, never production code; the umbrella's phases 5 and 6 (engineering gate, delivery) apply unchanged.

## The metaphor

Ink is what writing is made of, so it can be the material of the whole interface instead of a picture in the hero. It **flows** (a live fluid behind the page and under the cursor), it **writes** (a drop lands and the ink draws the name in calligraphy), it **re-forms** (the same ink breaks into particles and becomes the next words), it **floods** (every screen change is a blot spreading from the click), it **soaks in** (on reading screens the paper drinks it instead of letting it glow), and it **gathers** (on acceptance, ember-colored particles assemble into the author's name). One drop on a dark page is also beautiful as a still frame, which makes the fallbacks easy to design.

## Fits / does not fit

Fits: literary magazines and newsletters; publishing and self-publishing platforms; writing, journaling and note apps; poetry, calligraphy and type foundries; editorial journals and long-form media; author communities and writing contests; book launches and pre-orders; translation studios; archives of letters or manuscripts.

Does not fit: dashboards and work tools used all day (the ink becomes noise; keep only the transition and one ceremony), fintech and checkout flows, sport and gaming, children's products, anything whose promise is speed. If the product is about owning books rather than writing them, a fore-edge or shelf metaphor is closer.

## Medium map

| Moment | What the ink does |
|---|---|
| Load | 350 ms pause, a drop falls (800 ms, accelerating), three ripples and a radial bloom, the ink writes the name in the calligraphic face (mask in 900 ms, hold 350, out 500), the written ink dissolves into particles that re-form as the title (1.9 s), the real title resolves from blur |
| Idle | a slow breath of ink in the hero (random soft splats, ~0.9 per second); thins to 65% as the visitor scrolls away |
| Hover / pointer | a live ink trail behind the cursor (desktop only); cards lean toward the pointer; the ember button holds a soft light under the pointer |
| Screen transition | an ink blot grows from the click point to 2.9x the diagonal (620 ms), the screen swaps, the blot recedes toward the reading position (850 ms), with a burst of ink at the click |
| Success / ceremony | ember particles leave the decided step and gather into the author's name (2.1 s), an ember bloom behind it, the real name resolves from blur, three-note chime if sound is on |
| Empty state | a single resting drop with one ring around it and one line of copy; no particles |
| Loading | a drop on a thread: the reading-thread line fills with ink, its head a drop; never a spinner |
| Error | the ink does not splash: the field's underline turns to a short dry stroke in the error color and the message appears in words; no shake, no red flood |

## Signature moments (one per screen pattern)

| Screen pattern | Signature | Starter file |
|---|---|---|
| Home / archive | calligraphic bloom -> particles re-form the issue title | `js/main.js` (intro), `js/particles.js` |
| Issue / collection | a 3D cover page-curls open with scroll, RTL spine | `js/magazine.js` |
| Chaptered story | the ink takes each chapter's tint, the number column rolls | `js/chapters.js` |
| Gallery of works | a draggable stack of pieces, each with seeded ink-ring art and its own ink tone | `js/pieces.js`, `js/art.js` |
| Reading | paper mode: a drop soaks beside the title, a reading thread fills, the quote lights word by word, the separator drop bursts | `js/main.js` (piece) |
| Status / journey | an ink line flows down the timeline to the current step | `js/main.js` (status) |
| Acceptance | ember particles gather into the author's name | `js/particles.js` |

## Tokens

| Token | Night (ink) | Day (paper) |
|---|---|---|
| `--bg` | `#0a0f1e` oklch(17.2% 0.032 269) | `#fcfdfe` oklch(99.4% 0.002 248) |
| `--surface` / `--surface-2` | `#101833` / `#172248` | `#ffffff` / `#f0f3f8` |
| `--line` | `#2a3560` oklch(34.2% 0.077 271) | `#d8dce2` oklch(89.3% 0.009 258) |
| `--text` | `#eef1fb` oklch(95.9% 0.014 273) | `#1a1e25` oklch(23.4% 0.015 262) |
| `--text-muted` | `#b4bfdc` oklch(80.6% 0.043 269) | `#5f636b` oklch(49.9% 0.014 264) |
| `--accent` (the ember) | `#fe9140` oklch(76.0% 0.161 54) on `#341301` | `#b04613` oklch(53.0% 0.150 42) on `#ffffff` |
| `--accent-text` | `#ffb57c` oklch(83.1% 0.113 58) | `#a3410f` oklch(50.2% 0.142 43) |
| Ink fills | `--ink-blue #2d4fd6` oklch(49.3% 0.210 267), `--ink-glow #a9c0ff` oklch(81.3% 0.093 269), `--paper-ink #16244f` oklch(27.5% 0.081 267) | same |

All text pairs pass AA in both modes (`tools/check.py` measures them: lowest 5.42:1). The ember is the only accent: the primary button, the accepted label and one ring on the cover. The medium itself is not an accent; it is blue ink (`--medium-tone 0.10 0.19 0.82`), retinted per chapter (city blue, sea teal `0.04 0.42 0.62`, home amber `0.75 0.38 0.08`).

Type: a calligraphic face only for the word the ink writes and the wordmark (Aref Ruqaa 700); a display face with a real light and heavy weight for headlines (Zain 200/300/800/900); a text face for reading (IBM Plex Sans Arabic 400/600/700, line height 1.85; 1.5-1.6 for Latin). Radii 10 / 16 / 22 / full.

Motion: durations 80 / 120 / 200 / 320 / 500 ms; stagger 60 ms (title words 120 ms); easings standard `cubic-bezier(0.2,0,0,1)`, enter `cubic-bezier(0.05,0.7,0.1,1)`, exit `cubic-bezier(0.3,0,0.8,0.15)`, expo in-out for the chapter numbers; one spring (damping 0.82, about 1% overshoot) for card settle and the pill, one bounce (damping 0.62) for the clap and the ceremony only. Both springs are `linear()` curves in `css/tokens.css`.

## Build it from the starter

1. Create the mockup with the umbrella's generator:
   `python "<mazaj>/skills/immersive-web-director/scripts/new_mockup.py" <folder> --concept hibr --lang ar --vendor --font ibm-plex-sans-arabic:400,600,700 --font zain:200,300,800,900 --font aref-ruqaa:700`
   (`--lang en` uses `templates/content.en.json` and mirrors everything, the page curl included; `--content my.json` overrides any placeholder; `--title` sets the word the ink writes.)
2. Write the product's copy into a content JSON (same keys as `templates/content.ar.json`): the name, the issue title in two lines (light then heavy), three chapters, five pieces, the reading text, the status steps, the accepted author.
3. Retint the ink at the `METAPHOR HOOK` comments: `--medium-*` in `css/tokens.css`, `.ch[data-tone]` in `css/app.css`, card `data-tones` / `data-bg` in `index.html`, the cover drawing in `js/magazine.js`.
4. Choose the calligraphic face for the name (`--font-callig`). For a Latin product pick a script or a high-contrast italic display face and vendor it the same way.
5. Remove what the product does not need before adding anything: a newsletter may drop the magazine and keep the chapters; an app may keep only the bloom, the stack and the ceremony.
6. Run the umbrella's phase 5: `python tools/check.py`, then `node tools/record.mjs --headed`; read the `intro-medium`, `reduced-motion_*` and `no-webgl_*` stills yourself.

`core.js`, `kinetic.js`, `sound.js`, `ink-fluid.js` and `transition.js` are the umbrella starter's files, byte for byte. Fix shared bugs there, not here.

## Sound

Synthesized in the browser, off by default, on only after a click on the sound button (`aria-pressed`). The set: a drop (falling sine 880 -> 140 Hz plus low noise) when the drop lands and on the clap; a page (band-passed noise sweep) on the screen flood, the card fling and the cover turn; a nib scratch (90 ms of high-passed noise, random pitch) on each chapter change (`js/ink-sound.js`); a tick on choices; a three-note chime (C5, G5, C6, 120 ms apart) for the ceremony. Nothing loops.

## Fallbacks

- **No WebGL** (`?nogl`, old GPU, missing vendor file): the page background becomes a still of the ink (two blue blooms and a faint ember glow), the magazine is shown open as HTML pages (contents page only on phones), chapters stack vertically, every screen works.
- **Reduced motion** (OS setting or `?static`): the hero shows a composed still of the bloom with the title present, the magazine is rendered open once, chapters stack, the stack changes in 120 ms fades, transitions swap instantly, the ceremony fades the name in. Check that every still looks designed, not left over.

## Accessibility

- AA contrast in both modes; the medium is dimmed behind text (global gain 0.55, thinning with scroll, paper absorption on reading screens).
- Every canvas is `aria-hidden`; the written name, the title, the cover and the author's name all exist as real text.
- Keyboard: the stack answers the arrow keys (ArrowLeft is next in RTL), buttons repeat every gesture, links inside cards stay links, Escape closes the ceremony and focus returns to its trigger; inactive chapters are `inert`.
- RTL: the spine is on the right and the cover turns left to right; the fling, the chapter bloom and the chevrons mirror; numbers and counts sit in `dir="ltr"` islands. Arabic moves only by whole words and lines; the calligraphy and the particle shapes are drawn whole on a canvas.

## Anti-patterns

- Ink everywhere at full strength: the medium must quiet down behind reading and rise only at the bloom, the flood and the ceremony.
- Writing the name letter by letter or "handwriting" Arabic with a stroke animation per glyph: the ink writes the whole word through a mask.
- Black ink on black: on night pages ink glows; on paper it is absorbed (multiply-like). Never invert one into the other.
- A second accent: the chapter tints are ink, not UI colors; buttons stay ember.
- Cream "old paper" textures, quill-and-parchment clipart, coffee stains. Paper here is cool and clean.
- Particles on every screen: they appear twice, at the bloom and at the ceremony.
- A cursor trail on touch devices, or while the visitor types.

## Adapting it (three invented products)

- **«دفتر» (Daftar), a journaling app**: the bloom writes the day's date in calligraphy; the stack holds the last seven entries with ink art seeded by mood; the ceremony gathers the streak count when a week is complete. Drop the magazine.
- **Qalam Type, a type foundry (LTR)**: the ink writes the specimen word in each typeface; particles re-form between two faces as the visitor switches; the page curl opens a specimen booklet with the spine on the left; chapters tint per family.
- **«عبور» (Ubur), a translation studio**: the ink writes a word in Arabic, the particles re-form it in English; chapters are language pairs with their own tints; the status timeline follows a document; the ceremony gathers the client's name on delivery.

## Reference files

| File | Read it when |
|---|---|
| `references/recipes.md` | building or tuning any signature: fluid, calligraphic bloom, particle re-forming, page curl, ink art, stack, chapters, ceremony, sound |
| `references/case-study.md` | you want the full worked example (brief, candidates, screens, client reactions, measured results) |
| `templates/starter/` | always: the working starter (classic scripts, opens by double-click) |
| `templates/content.ar.json`, `templates/content.en.json` | writing the copy for a new product |
| umbrella `references/shader-starter-kit.md` | the fluid parameters and the shader building blocks shared by every concept |
