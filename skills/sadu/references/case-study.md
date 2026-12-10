# Case study: «سَدى» (Sada), an operations console

The build this concept was distilled from, told under an invented product name. People, shops, partners and products in it are invented too; every money figure in the mockup was marked as an example and shown in dinars with three decimals («612.750 د.ك»).

## Brief

Sada is the back office of a small network: makers send products and stories, partner shops and a market sell them, a workshop makes to order, couriers deliver, and the platform takes a broker's share. One person runs it every morning, often from a phone. The brief asked for seven things: "what needs me today", a decision queue (approve, ask for changes, reject), referrals from maker to shop to commission, a map of the whole system, switching modules on and off, a ledger by party, and a command palette. Arabic first, day and night, keyboard friendly. Two lines from the client set the tone: it must be **calm and fast for daily use, yet alive**, and **a rejection always carries a reason and what is needed**.

## Metaphor candidates

| Candidate | Moves | Carries state | Transition | Ceremony | Still frame | Verdict |
|---|---|---|---|---|---|---|
| A control tower (radar sweep) | yes | weak | yes | weak | yes | Too alarm-like for calm daily work |
| A ledger book (pages, ink) | yes | yes | yes | yes | yes | Close to the reading products already in the family |
| A garden (plants grow with activity) | slow | yes | weak | yes | yes | Growth is too slow to show one event |
| A switchboard (cables, plugs) | yes | yes | yes | weak | yes | Industrial; Arabic culture link missing |
| Prayer-bead counter | yes | weak | weak | weak | yes | Wrong register for business |
| **The Sadu loom** | yes: shuttles | yes: the fabric is the record | yes: a weft thread crosses | yes: a decision is beaten into the fabric | yes: a woven band is beautiful still | **Chosen** |

## Why the loom won

A network of parties is literally a warp: threads that stay, held apart. Events cross them, and the history of the day becomes fabric you can read by colour. Sadu brought a local, recognisable pattern language (dyed bands, diamonds, triangles) that is graphic enough to survive at 9 px high, and a rhythm (shuttle, beat, shuttle) that is calm by nature. It also gave the decision a physical end: a stamp on the card and a row added to the day's cloth.

## Screens and signature moments

| Screen | Signature moment |
|---|---|
| Today | The greeting assembles word by word from depth over a Sadu band that unrolls; five KPI tiles tip up, count up and grow small 3D bars; the day's weave shows six threads by hour with a "now" line; the feed adds an event every 4.5 s |
| Awaiting decision | A deck of cards; hold "approve" for 0.7 s and a round «معتمد» stamp falls, the card squashes, an ink ring spreads, the next card rises; "needs changes" and "reject" open a reason panel with requirement chips; A/E/R; undo from the toast or Ctrl Z |
| Referrals | A woven funnel; six stages from referral to commission due; cards drag with a tilted ghost or move with the arrow keys; a contract timeline below |
| The loom | A colonnade of nine pillars under arches; glowing shuttles cross and leave weft tubes that go over one pillar and under the next; rows sink and fade; clicking a party isolates its threads |
| Modules | Nine capsules; switching one on drops it into its socket with a small overshoot, off pops it and unravels its woven strip; the sidebar link appears or disappears |
| Ledger | Six months as stacked woven prisms by party; statements "weave" in a Sadu progress strip; a filterable table where every amount says "example" |

Shared: a Ctrl K palette, a sidebar whose indicator is a woven strip with an elastic two-speed slide, and a day/night switch that spreads as a circle from the toggle.

## What the client reacted to

- **Approved** as one of a set of five concept mockups, from the recordings and the live folder, before any production code.
- **Shaped by the client's standing rules**: every rejection carries a reason and the requirements to resubmit (hence the reason panel and the requirement chips); nothing is approved by accident (hence the hold, the keys and undo); every money figure is visibly an example (hence the dashed chips and the ledger banner); the console keeps its own calm look rather than borrowing a marketing site's.
- **Iterated**: the first pass drew the loom flat in 2D; the approved round turned it into the 3D colonnade, and the 2D drawing became the no-WebGL and reduced-motion version. The decision keys gained their Arabic-layout equivalents (the same physical keys).
- **Kept out on purpose**: particles, bloom, an orbiting camera; the accent stays on the primary action, the core thread and "now".

## Measured results

The approved build was a bundled module app; the starter in this skill is the same design rebuilt as classic scripts (no animation library, no bundler) so it opens by double-click.

| Check | Result |
|---|---|
| `tools/check.py` | 0 FAIL: no CDN; three.js vendored; AA contrast in both modes (text 15.5:1 day / 16.2:1 night; muted 7.4:1 / 10.1:1; accent text 5.6:1 / 10.9:1; text on the accent 6.8:1 / 7.5:1); no letter splitting; reduced motion in CSS and JS |
| Weight | own code about 150 KB unminified (HTML, CSS, JS); three.js 674 KB (vendored, classic global); fonts 285 KB (IBM Plex Sans Arabic 400/500/700 and Zain 300/800, Arabic and Latin subsets). The original bundle was 680 KB of JS with GSAP and three.js inside |
| Recorder (`tools/record.mjs`) | desktop, phone, day, reduced-motion and no-WebGL runs: no page or console errors; WebGL on in the WebGL runs |
| Interactions (scripted, Arabic and English) | Ctrl K opens the palette and runs a result; switching a module off hides its sidebar link and Ctrl Z brings it back; an arrow key moves a pipeline card one stage (mirrored in RTL); clicking a party isolates its threads; reject refuses to send without a reason, then stamps; undo restores the queue; the theme toggles |
| Frame rate | 60 fps in every run headless (software GPU, not representative); the target on hardware is 60 fps with the pixel ratio capped at 1.75, stepping down to 1.25 and 1 under load |
| Scene budget | 9 pillars, 8 arches, at most 30 weft tubes (48 x 6 segments) and 2-3 shuttles at once; one draw per frame on the shared ticker, paused when the screen is left or the tab is hidden |
| Stills reviewed | Today (day and night), the stamp mid-ceremony, the 3D loom, the 2D loom (no WebGL), the reduced-motion loom still, phone Today / Decide / Loom / Ledger |

## What made it work

1. One metaphor with many intensities: loud on the loom screen, a single strip in the sidebar, one band on Today, nothing on the tables.
2. Ceremony where a decision is made, and only there.
3. Every interaction has a key, and every destructive one has undo.
4. The still versions were designed: the 2D loom and the frozen 3D frame are finished pictures, not leftovers.
