# Case study: «نادي الأسطرلاب» (The Astrolabe Circle)

The approved build this concept was distilled from, told as a worked example. The product name, every person, every member and every name on the wall are invented; private details of the real project are left out. Timings and sizes are the ones used in the build.

## Brief

A members' club opening by personal invitation in small waves. Numbered founders' seats, each number kept by its holder for good; a membership card (founders and annual members); a founders' wall; a waitlist for everyone not yet invited; and a dashboard for the person running the club. Arabic first, RTL, phone and desktop. The client had already decided three things: the cards must feel like premium bank cards, joining must have a welcome moment, and nothing may be sold with money words or fake urgency.

Eight screens were built: the invitation, the club page, choosing a seat, the card reveal, the member's home, the founders' wall, the waitlist, and the operator's dashboard. The starter keeps the five that carry the metaphor (invitation, club, seat, card, wall); the other three are ordinary product screens dressed in the same tokens.

## Metaphor candidates

| Candidate | Moves | Carries state | Transition | Ceremony | Still frame | Verdict |
|---|---|---|---|---|---|---|
| A key and a door | door opens | locked / open only | door swing | entering | strong | too binary: no numbers, no wall |
| A wax seal and letters | seal, paper | sealed / opened | paper fold | breaking the seal | strong | lovely, but stops after the first screen |
| A guest book signed in ink | pen, ink | signed / not | ink blot | signing | good | overlaps the platform's own ink language |
| **Engraving and the astrolabe** | rete turns, alidade swings, light sweeps | every seat has a state on the ring | a line of light like a burin | the name engraved on metal | very strong | **chosen** |
| Stars in a constellation | twinkle, connect | lit / unlit | zoom through stars | your star lights | good | pretty, but weightless; no object to hold |

Engraving won because it is about permanence, which is exactly what a numbered founders' seat promises, and because it gives three physical objects that each carry state: the astrolabe (where everyone sits), the card (what you hold), the wall (who came first). The wax seal survived as the opening act: paper for the human invitation, metal for what lasts.

## Screens and signature moments

| Screen | Signature | Details that mattered |
|---|---|---|
| Invitation | Envelope lands out of blur, the seal drops and is pressed (thump, splash, sparks, a 6 px bounce); pressing it cracks the wax in two, the flap turns, the letter rises and the envelope falls away. | The letter is personal: a real reason for the invitation, a date it stands until, an easy way to say no, and the line «يكفي ردٌّ بكلمة، ولا يتغير بذلك شيء بيننا». No price, no countdown. |
| Club | Two cards in depth (founder violet, member brass) under a light that rises from 0.3 to 1 over 2.2 s; a pinned astrolabe whose rete turns 140 degrees with scroll and lights the 13 taken seats one by one, the visitor's own seat last with sparks. | The ledger of benefits engraves a copper rule above each item as it scrolls in. |
| Seat | A full astrolabe as the input: drag the alidade or use the arrows; each seat passed is a detent tick; releasing on a free seat makes the burin engrave the new number on the side card (700 ms). A taken seat answers with two low knocks and a short refusal of the readout. | Seat categories (first numbers, round numbers) are named, not priced. |
| Card | The ceremony: the light traces the edge (1.5 s), the card turns from edge-on to the lamp while the camera dollies in, then the burin engraves the number and the name with a hot point and sparks, and a last sweep shifts the iridescent foil. | The card says «نموذج للبطاقة» (sample card) and its back says it is a membership card, not a payment card. |
| Wall | The plates arrive from the far corner; names engrave in seat order; a low raking lamp follows the pointer. | One founder chose to stay private: the plate shows the number and «محفوظ بطلب صاحبه». Empty plates are honest: just their number. |

## What the client reacted to

- **The cards.** The request was "like a premium bank card"; what landed was not a flat image but a lit object: brushed metal, guilloche, an engraved number you can see the light catch, foil that changes color as it turns. The two tiers (anodized violet with copper cuts for founders, brushed brass with dark cuts for members) set the club's whole palette.
- **The sample label and the numbers.** The card on every marketing surface is marked as a sample with the seat 047; live seat counts were kept out of marketing, and prices appear only as "announced before opening".
- **Less explaining.** A standing rule of the brief: no technical or defensive sentences on screen. Mechanics (waves, the 15-minute hold) get one small note each, and hints are short noun phrases («الختم يفتح الدعوة»).
- **The welcome.** A welcome moment on joining was part of the brief from the start, and the engraving ceremony is what answered it. In the approved build it ran on its own right after the seat was reserved; the starter splits it so the member presses to engrave, which keeps the moment theirs and makes it easy to replay for review.
- **Approval.** The direction was approved from the recordings and the live folder before any production work.

## Engineering and results

- **Stack of the approved build**: Vite, three.js, GSAP with ScrollTrigger, Lenis. **The starter** removes the bundler, GSAP and Lenis: classic scripts, a 40-line timeline on one ticker, WAAPI for the DOM, native scroll.
- **Weight**: the approved build shipped one 766 KB bundle (three.js, GSAP, Lenis and the app) plus 48 KB of CSS and 20 font files; the starter is about 130 KB of own code, plus three.js r170 (674 KB, vendored once) and 16 woff2 files (447 KB) from Fontsource.
- **Budgets**: pixel ratio capped at 2 (1.6 on phones, stepping to 1.25 then 1 under 45 fps), 1400 dust points (500 on phones), 80 2D motes (36), one PMREM bake at load, card canvases at 1024 x 646 recomposed only while engraving.
- **Checks on the starter** (`tools/check.py`): no remote URL; three.js vendored; AA contrast in both modes (night text 17.25:1, muted 9.61:1, copper on ink 10.20:1; day text 15.73:1, muted 7.42:1, white on copper 6.00:1); no letter splitting; reduced motion handled in CSS and JS; weight within budget.
- **Recording** (`tools/record.mjs`, headless Chromium, desktop 1440 x 900 and phone 390 x 844, plus day, reduced-motion and no-WebGL stills): no page or console errors; WebGL on in the desktop, phone and day runs; frame counts of 52 to 61 per second, which headless runs do not make representative. The approved build was reviewed from headed recordings at 1440 and 375 px wide.

## What made it work

1. Three objects, one material language: paper and wax for the human part, brass and anodized metal for the permanent part.
2. Light does the moving: objects are heavy and slow; reflections, the burin and the transition line carry the motion.
3. Honest scarcity: every number, state and name on screen corresponds to something the product really has.
4. The member performs the ceremony; the interface only prepares it.
