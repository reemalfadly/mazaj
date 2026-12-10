---
name: sadu
description: "Build an operations console, admin panel or back office that is calm, fast and alive, with the Sadu loom as its medium: every party in the system is a warp thread and every event a shuttle that weaves a coloured row. Ships a working, offline starter: a morning brief that assembles itself, KPI count-ups beside small 3D bars, a live feed, decision cards with press-and-hold approve and a falling round stamp, reject with a reason and requirements, A/E/R keys and undo, a referral pipeline board, a three.js colonnade loom where clicking a party isolates its threads, modules that slot in and out of the sidebar, a woven 3D monthly ledger, a Ctrl K palette and a day/night switch that spreads as a circle, with 2D and reduced-motion stills, AA contrast and RTL. Use it for back offices, ops and admin dashboards, marketplaces, partner networks and approval queues. Not for marketing sites, landing pages or reading-first products. Arabic triggers: لوحة تحكم حيّة، مكتب خلفي، لوحة إدارة، نول، سدو، اعتماد بختم، لوحة عمليات."
---

# Sadu · سَدو — the loom for back offices

A concept skill of the Mazaj plugin. Use it at phase 4 of `immersive-web-director` when the chosen metaphor is the loom, or directly when the product is a console people open every morning. It gives you the metaphor already mapped, the tokens, a working starter and the recipes behind it. The output is still a **mockup for approval**, never production code.

## The metaphor

Sadu is the Bedouin weaving of the Arabian Peninsula: long warp threads held taut, a shuttle passing between them, and a beater pressing each new row into dyed bands of diamonds and triangles. A back office is the same machine. Each party (makers, shops, couriers, the product itself) is a warp thread that never moves; each event is a shuttle that crosses from one party to another and leaves a weft row in its thread colour; the day becomes a piece of fabric you can read. The metaphor carries the whole interface: the sidebar indicator is a woven strip, a decision adds a row to "today's fabric", a statement is "woven", a module is a thread you can pull out of the loom. It stays quiet because weaving is rhythmic, not spectacular: the console must be usable at 9 a.m. for the 400th time.

## Fits / does not fit

Fits: operations consoles; admin panels and back offices; marketplaces with sellers, buyers and couriers; partner or referral networks; approval and moderation queues; finance ledgers with several parties; logistics and fulfilment dashboards; CRMs; internal tools for small teams; multi-branch retail back ends.

Does not fit: marketing sites and landing pages (no daily rhythm to weave); reading-first products (a newsletter, a library: use an ink or paper metaphor); single-user consumer apps with one party (there is no warp to cross); games and entertainment, where the calm is a handicap.

## Medium map

| Moment | What the loom does |
|---|---|
| Load | The brief headline arrives word by word from depth; a Sadu band unrolls from the reading start; KPI tiles tip up, numbers count up, small 3D bars grow |
| Idle | The live feed adds one event every ~4.5 s; in the loom, a shuttle crosses every 1.3-2.5 s and beats a new row in; nothing else moves |
| Hover / pointer | Rows nudge toward the reading direction; the 3D loom camera follows the pointer a little (parallax, never a spin) |
| Screen transition | One bright weft thread crosses under the top bar (700 ms) while the screen's blocks rise out of a light blur, staggered 50 ms |
| Success / ceremony | Press and hold 700 ms: a round double-ring stamp «معتمد» falls (power4.in), the card squashes 1.5 %, an ink ring spreads, the card lifts away, one woven row is added to the day's fabric |
| Empty state | The deck says nothing waits; the fabric of the day's decisions stays as the record of work done |
| Loading | A Sadu strip fills (statements "being woven"); never a spinner |
| Error | The reason panel stays open with a plain sentence in `--bad-text`; the stamp never falls on an invalid decision |

## Signature moments (one per screen)

| Screen | Job | Signature |
|---|---|---|
| Today | What needs me, at a glance | The brief assembles itself, word by word, over a Sadu band; KPI count-ups beside 3D bars; the day's weave chart with a "now" line |
| Awaiting decision | Approve, ask for changes, reject | Press-and-hold approve brings the stamp down; reject demands a reason; E opens requirements chips; A/E/R keys, Ctrl Z and the toast undo |
| Pipeline | Referrals moving to commission | Drag a card (tilted ghost, the target column lights) or move it with the arrow keys; the funnel bars are woven |
| The loom | See the whole system breathe | A three.js colonnade: pillars are the warp, glowing shuttles leave tubes that pass over one pillar and under the next; clicking a party isolates its threads |
| Modules | Switch capabilities on and off | A capsule rises and drops into its socket with a small overshoot; its woven top strip unravels when off; the rail link appears or disappears |
| Ledger | Money by party, by month | Stacked 3D prisms per month, one dyed band per party; statements "weave" in a Sadu progress strip |

Shared: the Ctrl K palette (diacritic-insensitive search), the toast with undo, the day/night switch that spreads as a circle from the toggle (View Transitions).

## Tokens

Palette (one accent, saffron; nine thread dyes). Hex is the source of truth (`css/tokens.css`, read by `check.py`); OKLCH is for reasoning about lightness.

| Token | Day | Night |
|---|---|---|
| `--bg` | `#f5f6f9` oklch(97.3% 0.004 271) | `#0f1217` oklch(18.1% 0.011 261) |
| `--surface` / `--surface-2` | `#ffffff` / `#eef0f4` oklch(95.5% 0.006 265) | `#15181e` oklch(20.9% 0.013 264) / `#1b1f26` |
| `--text` | `#1a1e25` oklch(23.4% 0.015 262) | `#eceef3` oklch(94.9% 0.007 269) |
| `--text-muted` / `--text-faint` | `#4b515c` / `#646a75` oklch(52.3% 0.019 263) | `#bbbec2` / `#8f939b` oklch(66.3% 0.013 264) |
| `--accent` (saffron) | `#fa852f` oklch(73.4% 0.170 52) | `#fe9140` oklch(76.0% 0.161 54) |
| `--accent-text` | `#a8430f` oklch(51.3% 0.145 43) | `#ffb57c` oklch(83.1% 0.113 58) |
| `--ok` / `--warn` / `--bad` | `#1a813f` / `#b07a1e` / `#ce2739` | `#53be70` / `#fbba4a` / `#f36164` |
| Threads: madder, ochre, indigo | `#b6402f` oklch(53.5% 0.156 31), `#b07a1e`, `#3d4f99` oklch(45.2% 0.122 271) | `#e0675a`, `#e5b25c` oklch(79.3% 0.119 79), `#8496e0` |
| Threads: sage, sky, rose | `#4f7a5a`, `#2d7fa3` oklch(56.3% 0.095 231), `#b0506e` | `#84b590`, `#6bb8dc`, `#e07f9e` |
| Threads: plum, clay, wool | `#6f4a9a` oklch(48.7% 0.128 303), `#9a5b3a`, `#8f877a` | `#a888d8`, `#cf8a64`, `#e8e2d6` oklch(91.4% 0.017 85) |

Rules: the accent appears on the primary action, the core thread, the "now" line and the active rail strip only. Thread dyes mark parties, never states; states use ok/warn/bad. Dyes are lighter at night so they keep their contrast against graphite.

Type: Zain for display (300 for the brief, 800 for titles and the stamp), IBM Plex Sans Arabic for UI text (400/500/700), body 15px at line height 1.7. Numbers are Latin digits with `tabular-nums`; KPI numbers use the light display weight (300) against the 800 titles, for weight contrast. English: keep Zain for display only if you like its Latin; otherwise pair a light/heavy grotesk.

Radii: 6 (bars), 12 (inputs, buttons), 14 (rail items, cards in columns), 20 (panels), 24 (decision cards), full (chips, toggles, lane labels).

Motion: instant 80 ms, fast 120, base 200, slow 320, entry 550 with 50 ms stagger, hold 700. Easings: expo.out `cubic-bezier(0.16,1,0.3,1)` for entries and count-ups (1.5 s); power4.in `cubic-bezier(0.5,0,0.75,0)` for the stamp fall (320 ms); back.out `cubic-bezier(0.34,1.56,0.64,1)` for capsules and switch thumbs; power2.inOut for the weft and the band (700-1400 ms). The elastic pill: leading edge 360 ms power3.out, trailing edge 550 ms power3.inOut. Shuttle hop ~0.95 s with an in-out quad; a new weft tube draws itself in ~0.4 s and sinks one row step (0.34 units) at a damped rate of 5/s.

## Build it from the starter

1. Scaffold: `python "<mazaj>/skills/immersive-web-director/scripts/new_mockup.py" <folder> --concept sadu --lang ar --vendor --font ibm-plex-sans-arabic:400,500,700 --font zain:300,800` (`--lang en` for an LTR product; `--title` for the product name).
2. Copy: pass `--content my.json` with any keys of `templates/content.<lang>.json` (every static string in `index.html`); set `CURRENCY` to match `str.currency` in `js/data.js`. The sample uses Kuwaiti dinar («د.ك» / KWD) with three decimals (`data-dec="3"` on the KPI counters, `minimumFractionDigits: 3` in the ledger); match the decimals to your currency, and keep every figure marked «مثال».
3. World: rewrite `js/data.js` (one object per language; the page picks by `<html lang>`). Name 6-9 `lanes` (one `core: true` for the product), 4-6 `paths` with their `hops`, the decisions, pipeline stages, modules (with `data-mod` links in the rail), ledger rows. Keep every name invented and every money figure marked as an example.
4. Dyes: map each lane and path to a `--t-*` token; retune the nine dyes in `css/tokens.css` if the product has its own palette, then re-run `check.py` for contrast.
5. Adapt at every `METAPHOR HOOK` comment: the motif in `IWD.saduURL`, the colonnade geometry (`R`, `H`, `span`, `step`), the cover swatch, the KPI series, the sounds.
6. Gate: `python tools/check.py`, then `node tools/record.mjs` (headless) and `--headed` for the video you show. Read the stills: `*_today`, `*_decide_ceremony`, `*_loom`, `reduced-motion_*`, `no-webgl_*`.

## Sound

Synthesized with Web Audio, off by default, only after the sound button: a dry wooden clack for each shuttle hop (band-passed noise at 1.8 kHz plus a short triangle), a soft low thud when a row is beaten in (110 to 55 Hz), the stamp (150 Hz thud plus a paper slap), a two-note chime only on approval (E5 and B5), and a tick for toggles. Keep the master gain under 0.5: people work with this open all day.

## Fallbacks

- **No WebGL** (`?nogl`, no `vendor/three.global.js`, or a failed context): the loom is drawn on a 2D canvas (warp with knots, weft rows with cut diamonds, shuttles that still cross). Everything else is DOM and CSS and works unchanged.
- **Reduced motion** (OS setting or `?static`): no entries, count-ups land at once, bars stand at full height, the 3D loom renders one composed still with frozen camera (or the 2D still), the stamp appears without falling and rests 0.9 s so the decision is still felt, the day/night swap is instant. The press-and-hold stays: it is a safeguard, not decoration.

## Accessibility

- AA contrast in both modes. `check.py` measures text, muted text, accent text and text on the accent; the other pairs were measured by hand and must be re-measured when you retune: `--text-faint` on `--surface-2` 4.77:1 day / 5.36:1 night, status text on its soft fill 5.7-9.9:1, white on the approve green 4.93:1, the toast's undo link 9.67:1 / 5.21:1.
- Keyboard: every action has a key (A, E, R, Esc releases a hold, Ctrl Z undoes, Ctrl K opens the palette, arrows move pipeline cards and palette rows); the shortcut legend chips are real buttons; lane labels are real buttons over the canvas; the palette keeps focus inside and returns it on close.
- RTL: logical properties throughout; "forward" (`--fwd`) is leftward in Arabic; lane 1 stands at the reading start in 2D and 3D; the pill, the switch thumb, the band unroll and the fills all start from the inline start. Arabic moves by whole words only.
- Screen readers: the deck and the feed are `aria-live="polite"`; stacked cards behind the top one are `inert`; the canvas has a text label and the legend carries the counts.

## Anti-patterns for this metaphor

- Weaving everything: one loom screen, one fabric strip, one band. Do not texture panels, tables or buttons with Sadu.
- Using thread colours for status. Red madder is a party, not an error.
- Approving with a single click: the hold (or a deliberate key) is the point.
- A rejection without a reason, or "needs changes" without a note or requirement.
- An orbiting camera, bloom on every shuttle, or particles: the loom is calm.
- Letter-by-letter Arabic, typewriter briefs, or animated numbers in Arabic-Indic digits that jump width.
- Real names, real shops or real money in sample data.

## Adapting it to other products

- **«مَرسى» (Marsa), a port logistics desk**: lanes are ships, berths, customs, trucks and warehouses; paths are a container's journey; decisions are customs holds (the stamp says «مُفرَج»); the ledger is berth fees by month.
- **«دُكّانة» (Dukkana), a craft marketplace back office**: lanes are makers, curators, the market, couriers and buyers; decisions are listing approvals; modules are payment, delivery and gift wrapping; the pipeline is wholesale referrals.
- **«عيادتي» (Eyadati), a clinic network admin**: lanes are clinics, doctors, labs, insurers and patients (aggregated, never named); decisions are claim approvals with a «موافق» stamp; the brief counts the day's pending claims; keep the health data out of the loom's labels.

## Reference files

| File | Read it when |
|---|---|
| `references/recipes.md` | Building or changing any piece: three.js colonnade, weft tubes, 2D loom, hold-and-stamp, count-ups and 3D bars, pipeline drag, capsules, circular theme switch, palette, sound |
| `references/case-study.md` | You want the approved build as a worked example (brief, candidates, screens, reactions, measurements) |
| `templates/starter/` | Phase 4: the working starter (scaffold it with `new_mockup.py --concept sadu`) |
| `templates/content.ar.json`, `templates/content.en.json` | The static copy placeholders for each language |
| `../immersive-web-director/references/motion-cookbook.md` | Durations, easings and springs shared by all Mazaj concepts |
| `../immersive-web-director/references/accessibility-performance.md` | Budgets and the full engineering checklist |
