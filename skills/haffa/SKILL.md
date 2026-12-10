---
name: haffa
description: "Build a digital library or reading-product mockup whose medium is the fore-edge of a book: shelves show books by their page edges with titles inked on them, a riffle of pages runs under the pointer with a synthesized paper sound, a painting hidden on the edge appears only while the pages fan, screens change with a riffle of page strips, a book arrives edge-first and opens, search riffles along the edges, and the owner's name is inscribed on the edge page by page as the ceremony. Ships a working three.js starter (one fragment shader, Canvas 2D fallback, RTL page turns, day/night, phone, reduced-motion stills). Use it for e-book stores, digital libraries, reading apps, publisher catalogues, journal archives, notebook apps, or any product about owning and reading texts. Not for products with no volume to open (dashboards, payments, chat) or a plain blog. Arabic triggers: حافّة الكتاب، مكتبة رقمية تفاعلية، تقليب الصفحات، رفّ كتب، تطبيق قراءة فخم، موك أب مكتبة، صفحات تنفرج."
---

# Haffa · حافّة — the fore-edge

A concept skill of the immersive-web-director method. Reach for it at phase 4 when the chosen metaphor is the fore-edge, or directly when the product is a library, a bookstore or a reader. The output is still a **mockup for approval**, never production code; phases 5 and 6 of the umbrella (engineering gate, delivery) apply unchanged.

## The metaphor

Every closed book shows one face that nobody designs: the fore-edge, the block of page ends opposite the spine. Early libraries shelved books edge-out and inked titles on it; binders painted scenes on the fanned edge and gilded them shut, so the picture shows only when a thumb riffles the pages. Haffa makes that face the interface. The library is browsed by edges, the pointer is a thumb that lifts pages, the hidden painting is the reward for touching, screens change by riffling, and owning a copy means your name is printed across its edge page by page. It is calm by nature (a closed book is a still object) and comes alive only under the hand.

## Fits, and does not fit

Fits: e-book stores and digital libraries; reading apps and e-readers; publisher and imprint catalogues; literary journal or magazine archives; manuscript, map or record collections; notebook and journaling apps (the edge grows with entries); bookbinding, stationery or print shops; audiobook libraries (the edge as chapters); recipe or knowledge collections that people "own".

Does not fit: dashboards and analytics, payments and banking, chat and live feeds, short video, maps and travel booking, anything without a volume to open or a thing to own. A single long-read blog is better served by the umbrella's paper mode.

## Medium map

| Moment | What the fore-edge does |
|---|---|
| Load | The hero book riffles top to bottom (1250 ms), fans open while the light sweeps (720 ms) to show the hidden painting, holds (1300 ms), closes (760 ms) |
| Idle | Nothing moves. A closed book; a small hint line breathes beside it. Zero frames drawn |
| Hover / pointer | The pages under the pointer lift and spread (a lens around the thumb); the specular stripe follows x; one paper tick per page passing. Shelf books lift 14 px and show their painting |
| Screen transition | 16 page strips sweep across in the reading direction (380 ms in, 18 ms stagger, 420 ms out), each one ticking |
| Success / ceremony | The owner's name is inscribed on the edge page by page as a wave passes (1700 ms linear), a stamp thud, then the book flies into place and the ex-libris fills in |
| Empty state | A bare shelf board with one sentence; a pile with no edges |
| Loading | A riffle wave that loops along the edge (the same `riffle()`), never a spinner |
| Error | The pages close flat and the edge stays white: no painting, a plain sentence under it |

## Signature moments, one per screen pattern

- **Home / hero**: the WebGL fore-edge with the brand painted underneath; the opening riffle and fan.
- **Catalogue shelf**: books stand edge-out, titles inked vertically on the edge; hover riffles one book and reveals its painting through the page lines.
- **Featured block (scroll)**: a sticky section where scroll scrubs the medium: the wave runs down the edge (0-36%), the pages fan (38-56%), close (74-90%), three numbered steps change with it.
- **Product / book page**: the book arrives showing its fore-edge (88 deg), turns to three-quarter (24 deg) with ticks, and scrolling squares it and opens the cover on an ex-libris.
- **Reader**: a leaf turns in the reading direction (from the left in Arabic, from the right in English); page stacks on both sides thicken and thin with progress; a tapped word is kept.
- **Search**: each keystroke sends a riffle along the shelf; matches step forward with their painting showing and slide to the front (FLIP); the rest dim.
- **Collection ("my shelf")**: the owned books lie in a pile, edges out, with ONE name printed across all the edges at once; selecting a book slides it out.
- **Ownership ceremony**: the inscription. This is the only moment with a full-screen overlay.

## Tokens

| Token | Day (default) | Night (reading room) |
|---|---|---|
| `--bg` | `#f3f5f9` `oklch(97.0% 0.006 265)` | `#0d1330` `oklch(20.0% 0.058 271)` |
| `--surface` | `#ffffff` `oklch(100% 0 0)` | `#151c3c` `oklch(23.9% 0.062 272)` |
| `--surface-2` | `#e9edf5` `oklch(94.5% 0.012 265)` | `#1c2550` `oklch(28.2% 0.079 272)` |
| `--text` | `#161a26` `oklch(22.0% 0.024 270)` | `#eef1fa` `oklch(95.8% 0.012 271)` |
| `--text-muted` | `#4a5163` `oklch(43.6% 0.031 268)` | `#aab5d8` `oklch(77.6% 0.051 271)` |
| `--accent` (lapis) | `#3459c5` `oklch(50.1% 0.174 266)` | `#8fa6ff` `oklch(74.4% 0.131 272)` |
| `--accent-text` | `#2443a6` `oklch(42.4% 0.164 266)` | `#a9bbff` `oklch(80.3% 0.099 273)` |
| `--gilt` (edges only) | `#c99a3e` `oklch(71.4% 0.121 81)` | `#d6aa52` `oklch(76.1% 0.118 83)` |
| `--paper` | `#fbfbfc` `oklch(98.8% 0.001 286)` | `#e9e8e2` `oklch(93.0% 0.008 99)` |
| `--page-b` (gap between sheets) | `#d5dae4` `oklch(88.7% 0.015 264)` | `#b9bdc8` `oklch(79.9% 0.016 270)` |
| `--band` (featured block) | `#0f1838` `oklch(22.1% 0.063 269)` | `#070b1f` `oklch(15.9% 0.043 272)` |

Rules: lapis is the accent (primary action, one title word); gilt lives only on page edges, never on buttons; pages stay paper at night, dimmed, so the book is still a book.

- **Type**: display Zain 300/800/900 (a 300 line against a 900 line), body IBM Plex Sans Arabic 400/600, book text Amiri 400 at line height 2. English: swap the display and body for a Latin pair and set `--font-book` to a text serif.
- **Radii**: 10 / 16 / 20 px, pills 999 px; books keep 2-4 px (cloth corners are not round).
- **Durations**: 160 hover, 220 press, 380/420 transition strips, 760 word rise (48 ms stagger), 900 page turn, 1100 edge-to-cover turn, 1250 hero riffle, 1700 inscription.
- **Easings**: out `cubic-bezier(.16,1,.3,1)`, in-out `(.65,0,.35,1)`, turn `(.45,.05,.25,1)`, spring `(.34,1.36,.5,1)` (~8% overshoot, buttons and the stamp only). The thumb follow is a damped lerp: position 0.16 per frame, amount 0.10.

## Build it from the starter

1. Create the mockup through the umbrella generator: `python "<mazaj>/skills/immersive-web-director/scripts/new_mockup.py" <target> --concept haffa --lang ar --vendor --font ibm-plex-sans-arabic:400,600,700 --font zain:300,800,900 --font amiri:400`. By hand: copy `templates/starter/`, replace every `{{NAME}}` in `index.html` from `templates/content.<lang>.json` (HTML-escaped), run `python tools/vendor.py` with the same fonts.
2. Replace the catalogue in `js/data.js` (books, cloths, featured id, sample pages, the owner's library). Keep the field names.
3. Retune the hero book at the `METAPHOR HOOK` in `js/main.js`: `block` (where the page block sits), `board` (cloth), `gilt` (0 or 1), `pagePx` (sheet thickness on screen, 1.9-2.6), and the hidden painting from `paintCanvas()` in `js/edge.js`.
4. Pick what the edge hides for this product (a landscape, a map, a monogram, the first line of the book) and what gets inscribed (a name, a date, a membership number).
5. Re-proportion the shelf in `js/shelf.js` (`feHTML`: height and thickness follow page count) and decide which books are gilt.
6. Leave the motion alone at first; change copy and palette, then look at the stills before touching timings.
7. Gate: `python tools/check.py`, then `node tools/record.mjs --headed`. Read the `*_intro-medium`, `*_book_ceremony`, every `reduced-motion_*` and `no-webgl_*` still.

## Sound (synthesized, off by default)

`js/sound.js` makes four paper sounds from one buffer of white noise through a biquad filter: `tick` (25 ms band-pass at 2.6-4.4 kHz, rate-limited to one per 28 ms so a fast riffle purrs), `turn` (320 ms soft swish plus a 50 ms snap), `stamp` (120 ms low-pass thud at 180 Hz plus a dry click), `soft` (80 ms at 900 Hz). Nothing plays until the visitor presses the sound button; the button's icon shows the state.

## Fallbacks

- **No WebGL** (`?nogl`, or three.js missing): every edge draws in Canvas 2D, one strip per page, with the same riffle, fan, painting and inscription. It is interactive, not a picture.
- **Reduced motion** (OS setting or `?static`): the hero is composed fanned at 0.62 with the painting half revealed; the featured edge jumps between three still states; the book stands at 24 deg; the riffle transition is a cut; the inscription appears complete. Design these stills; never leave a closed white block where the painting should be.

## Accessibility

- AA contrast is checked for both modes by `tools/check.py`; the edge canvases carry `role="img"` with a sentence that says what the painting is.
- Keyboard: the hero edge is focusable (Enter or Space riffles it); shelf books are buttons (focus lifts and reveals them, like hover); the reader turns with the arrow keys (mirrored in RTL); tabs move with arrows; Ctrl/Cmd K opens search.
- RTL: forward is leftward. The page strips sweep left to right in Arabic, the leaf turns from the left page to the right, the spine sits on the right and the cover opens around it; all of it reads `--fwd` (-1 in RTL), so English mirrors without new code.
- Arabic is never animated letter by letter: words rise whole, canvas text is drawn as whole strings.

## Anti-patterns for this metaphor

- Riffling all the time. The book is still until touched; ambient wobble makes it look like a loading glitch.
- Gilt on buttons or headings. Gold belongs to the paper edge; elsewhere it turns cheap.
- Cream "old paper" and stains. The look is a modern book object on a clean surface.
- A 3D bookcase scene. The fore-edge is a flat, frontal face: that restraint is the idea.
- Painting a busy picture with small text: on a riffled edge only big shapes and one word survive.
- Page-curl transitions on every screen. One page turn lives in the reader; screens riffle.
- Turning the wrong way in RTL, or keeping the spine on the left of an Arabic book.

## Adapting it

- **«مِحبرة» (Mihbara), a journaling app**: the notebook's edge thickens with each entry; the painting under the edge is the month's mood colors; the ceremony inscribes the year on a finished notebook.
- **"Atlas Row", a map-print shop**: each folded map stands edge-out; riffling reveals the terrain printed across the folds; checkout stamps the buyer's coordinates on the edge.
- **«سِجلّ» (Sijill), a family-records archive**: ledgers in a pile, a family name printed across all their edges; search riffles along the ledgers and lifts the years that match.

## Reference files

| File | Read it when |
|---|---|
| `references/recipes.md` | Building or retuning: three.js setup, the edge shader, riffle and inscription timelines, the CSS shelf, the transition, the reader turn, sound |
| `references/case-study.md` | You want the full worked example: brief, candidates, screens, reactions, measured results |
| `templates/starter/` | Always: the working mockup to adapt (filled from `templates/content.ar.json` or `content.en.json`) |
| Umbrella `immersive-web-director` | Phases 1-3 and 5-6, budgets, the kinetic-type rules |
