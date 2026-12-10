---
name: astrolabe
description: "Build an immersive mockup whose medium is engraving and brass: a 3D astrolabe whose rete turns and whose alidade points at a numbered place, metal cards in three.js (brushed, engraved, iridescent foil) that tilt while a studio light sweeps across them, a sealed letter of invitation, a founders' wall of brass plates, an admission ceremony where a burin of light engraves the name, and synthesized paper and metal sounds. Ships a working starter (5 screens, day/night, phone, no-WebGL and reduced-motion stills). Use it for luxury memberships and anything numbered, limited or earned: private clubs, founding-member programs, numbered editions, waitlists by invitation, premium cards, ateliers, watch or jewelry houses, alumni and patron circles. Not for playful, fast or mass-market products, dashboards for daily work, or anything that must feel open to all. Arabic triggers: نادي فاخر، عضوية مميزة، دعوة خاصة، بطاقة عضوية معدنية، أسطرلاب، نقش، جدار المؤسسين، مقاعد مرقمة، إصدار محدود، مراسم الانضمام."
---

# Astrolabe · أسطرلاب — engraving and brass for luxury

A concept skill of the immersive method (`immersive-web-director`). Reach for it at phase 4 when the chosen metaphor is engraving, or directly when the product is a membership that should feel earned. It brings a tested starter, the recipes behind it, and a worked case study.

## The metaphor

Luxury is what lasts, and what lasts is cut into metal. Every place in the club is a numbered division on the limb of an astrolabe; joining means the alidade, the sighting rule, comes to rest on your number. Your name is not printed, it is engraved: a point of hot light travels along the letters and leaves a cut that catches the studio lamp. Screens change the way an engraver works, a single line of light crossing the surface. Paper and wax carry the human part (the invitation), metal carries the permanent part (the card, the wall). Nothing bounces or pops; objects are heavy, light does the moving.

## Fits, and does not fit

Fits: private and founders' clubs; numbered limited editions (prints, watches, pens, whisky casks); invitation-only waitlists; premium or metal membership cards; patron and donor circles; ateliers and craft guilds; alumni societies; reserved seating, tables or berths; certificates and awards that are "earned".

Does not fit: products that must feel open, free-flowing or playful; fast consumer apps; daily work tools where weight slows people down; children's products; anything where scarcity would be a lie (if there are no real numbered places, do not draw a hundred seats).

## Medium map

| Moment | What the medium does |
|---|---|
| Load | Room light rises; the envelope lands out of blur; the wax seal drops and is pressed (thump, splash, sparks). |
| Idle | Gold dust drifts upward; cards float a few millimetres; the studio light drifts so reflections slide on the metal. |
| Hover / pointer | Cards tilt toward the pointer; a raking lamp follows the pointer across the founders' wall; the accent button gets a band of light. |
| Screen transition | A vertical line of light crosses in the reading direction like a burin, covering the old page and re-cutting the new one (1.1 s). |
| Success / ceremony | Admission: light traces the card's edge, the card turns to the lamp, the burin engraves number then name, a last sweep shifts the foil. |
| Empty state | Unclaimed plates on the wall show only their number, unengraved, with one line: they wait for their holders. |
| Loading | The rete turns slowly and seats light one by one, like an instrument being set. |
| Error | A taken seat: the readout says so in the danger color, two low knocks, a short sideways refusal of the readout (360 ms). |

## Signature moments (one per screen)

| Screen | Signature |
|---|---|
| Invitation | The wax seal cracks in two halves, the flap turns, the letter rises out of the envelope. |
| The club | Two metal cards in depth under a rising light; then a sticky astrolabe whose rete turns with scroll and lights the taken seats, yours last with sparks. |
| Seat | Dragging the alidade around 100 seats, each one a detent tick; on release the card on the side engraves the new number. |
| Card | The admission ceremony (above), started by the member's own press. |
| Founders' wall | 100 brass plates arrive from the far corner; names engrave in order; the raking lamp follows the pointer. |

## Tokens

The room changes with day and night; the objects (astrolabe, cards, plates, seal) keep their material in both.

| Token | Night | Day |
|---|---|---|
| `--bg` | `#0c0911` oklch(14.8% 0.018 302) | `#f4f1ec` oklch(95.9% 0.007 81) |
| `--surface` | `#151020` oklch(18.8% 0.033 298) | `#fffdf9` oklch(99.4% 0.006 85) |
| `--text` | `#f4eef0` oklch(95.4% 0.007 355) | `#1c1620` oklch(21.2% 0.021 312) |
| `--text-muted` | `#bbb1c6` oklch(77.5% 0.031 307) | `#544a5c` oklch(42.6% 0.032 310) |
| `--accent` (copper) | `#e9b48e` oklch(80.9% 0.080 57) | `#8f5124` oklch(49.9% 0.102 54) |
| `--danger` | `#f2a7a0` oklch(79.9% 0.090 25) | `#a3362c` oklch(49.0% 0.146 29) |
| `--brass` (material) | `#c9a56e` oklch(74.2% 0.084 78) | same |
| `--brass-hi` / `--brass-lo` | `#f4dcaa` / `#6b4a24` | same |

- **Type**: a display face with a real 200 and 800 (Zain for Arabic) against a calm text face (IBM Plex Sans Arabic). Big numerals in 200, names in 700, one heavy headline line in 800 against a 300 line. Latin: a high-contrast serif or a wide grotesk for display.
- **Radii**: `6 / 12 / 20 / 28 / full`; the card itself is CR80 (ratio 1.586, corner radius 0.36 of 8.56).
- **Motion**: 80 / 120 / 200 / 320 / 600 ms, `--dur-engrave` 1100 ms per line, stagger 80 ms. Engraving uses power2.inOut (`cubic-bezier(0.45, 0, 0.55, 1)`), heavy arrivals expo.out, card turns and camera power3.inOut over 2.6-2.8 s, the alidade power3.out 600 ms. One spring (damping 0.82) for chips and checks. No bouncy ease on metal.

## Build it from the starter

1. Copy `templates/starter/` to the project folder (or use the umbrella generator with `--concept astrolabe`).
2. Fill the placeholders from `templates/content.ar.json` or `content.en.json`, or from your own JSON with the same keys (the copy the scripts need lives in `data-*` attributes of `#copy`).
3. Run `python tools/vendor.py --font ibm-plex-sans-arabic:400,500,600,700 --font zain:200,300,700,800` (Latin: swap the faces, then set `--font-body` and `--font-display` in `css/tokens.css`).
4. Search for `METAPHOR HOOK`: seat count and states (`js/astrolabe.js`), card tiers and layout (`js/card-art.js`), the studio light (`js/card3d.js`), the ceremony choreography (`js/main.js`), the cut shape (`js/transition.js`), the seal (`css/app.css`, `js/main.js`), sounds (`js/sound.js`), tokens.
5. Run `python tools/check.py`, then `node tools/record.mjs --headed`, and read the stills (umbrella phase 5).

Recipes behind every moment, with the numbers to tune: `references/recipes.md`.

## Sound

Synthesized with Web Audio, off by default, on only after the sound button: wax press (falling sine 120 to 48 Hz), wax crack (five band-passed clicks), paper (noise sweeping 700 to 2600 Hz), dial detent (2.6 kHz blip, dry), refusal (two low knocks), burin (5.2 kHz band with a 23 Hz tremor), admission shimmer (five sines, 4 s tail), room hum (55 + 82.4 Hz). A 2.2 s convolution hall makes small sounds feel expensive.

## Fallbacks must be beautiful stills

- **No WebGL** (`?nogl` or no three.js): the card is the same procedural art on a CSS 3D plane with a moving sheen and a CSS flip; the astrolabe, seal, letter and wall are SVG and CSS and stay complete.
- **Reduced motion** (`?static` or the OS setting): everything arrives finished: letter shown, all seats lit, rete set at 40 degrees, card fully engraved with copy visible, plates named. Dust and sparks are off; pointer tilt is reduced to a third.

## Accessibility

- AA contrast in both modes (check.py measures the tokens). Engraved plate text relies on a text-shadow cut: keep plate text at 7:1 or more against the plate.
- Keyboard: the seal is a button; the dial is a `radiogroup` of 100 `radio`s with roving tabindex (arrows, Home, End); the card flip has a button; Escape closes the phone preview.
- RTL: engraving and the transition run from the reading start (right in Arabic, left in English); the card layout mirrors; numerals stay LTR islands. Never engrave Arabic letter by letter: the clip uncovers a whole shaped line.

## Anti-patterns

- Gold everything. Brass is a material on objects; the accent (copper) is one button and one word.
- Fake scarcity: numbered seats, "held" states or countdowns that do not exist in the product.
- Letter-by-letter typewriter engraving, or a glyph-by-glyph Arabic reveal.
- Bouncy springs on heavy objects; a card that wobbles reads as plastic.
- Skeuomorphic clutter: leather textures, rivets, fake screws. Keep the room dark and plain so the metal is the only rich thing.
- Running the ceremony automatically every time; the member presses to engrave.
- Sparks on a work surface (forms, tables). They belong to arrivals and the ceremony.

## Adapting it

- **A numbered print edition** («إصدار مرقّم» for an art studio): the limb shows 250 prints, the card becomes a certificate of authenticity in bone and silver foil, the wall is the collectors' register.
- **A private dining table program**: the astrolabe becomes the table plan seen from above (rete = the room's seating ring), the invitation is a menu card under wax, the ceremony engraves the guest's name on a napkin ring.
- **A university patrons' circle**: degrees of patronage as concentric rings, a brass medal instead of a card, the wall as the hall of benefactors with years engraved.

## Reference files

| File | Read it when |
|---|---|
| `references/recipes.md` | Building or tuning any moment: the scene, the card material, engraving, the dial, the transition, the ceremony, sound |
| `references/case-study.md` | You want the approved build told end to end, with what the client reacted to and the measured results |
| `templates/starter/` | Always: start from it, never from scratch |
| `templates/content.ar.json`, `content.en.json` | Filling the placeholders |
| `../immersive-web-director/SKILL.md` | The method around this concept (references, metaphor workshop, gate, delivery) |
