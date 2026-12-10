# Case study: «سَطْر» (Satr), round two: ink becomes the medium

The approved build behind this skill, told as a worked example. The product name, the authors and the texts are invented; no personal data is kept. It continues the umbrella's case study (`immersive-web-director/references/case-study-ink-newsletter.md`), which tells the method end to end; this file focuses on the ink itself and on the second round, the one that was approved.

## Brief

A monthly Arabic letter where authors publish signed pieces (short stories, poems, essays), with an archive, a reading page, an author page, a submission form, a "where is my piece?" status page, an editorial desk and the monthly email. RTL first, night and day. The brief asked for a modern, world-class digital product for writers, not a website dressed as old paper, with the writing itself as the hero.

## Round one, and why it was not enough

The first round was a single HTML file built with CSS, SVG and view transitions: the palette, the type and the screens were right, but ink only appeared as drawn shapes. Nothing was alive, so it read as a well-made site, not an experience. The direction for round two was to make ink the **material of every moment**, live on the GPU: how the page opens, how screens change, how the reader is answered, how an acceptance is celebrated.

## Metaphor candidates

| Candidate | Moves | Carries state | Marks a transition | Has a ceremony | Survives a still | Verdict |
|---|---|---|---|---|---|---|
| Ink | flows, swirls | fills, tints, soaks | floods | gathers into a name | one drop on a dark page | **chosen** |
| Paper fold | folds | creases accumulate | a fold-over | an envelope sealing | yes | too close to the "old paper" look the client wanted to leave |
| Nib | strokes | stroke length | a line crossing | a signature | weak | Arabic stroke-by-stroke writing breaks the letters' joins |
| Lamp light | flickers | brightness | a room going dark | a lamp lit | yes | moody, but says nothing about writing |
| Postal stamp | stamps | a sheet of stamps | a postmark | the stamp on acceptance | yes | good for the email only |
| Margin | annotations | notes accumulate | none | none | yes | an editing tool, not a medium |

Ink won because it is literally what the product is made of, it works at every intensity (a breath, a trail, a flood, a ceremony), and its quiet still frame makes the fallbacks easy.

## The screens and their signature moments (round two)

| Screen | Signature | Kept in the starter |
|---|---|---|
| Archive | a drop falls, the ink writes the name in calligraphy (Aref Ruqaa), the written ink breaks into particles that re-form as the issue title; kinetic word rows; a 3D cover that page-curls open with scroll; three chapters that tint the ink (city blue, sea teal, home amber); a draggable stack of six pieces with ink-ring art | yes (5 pieces) |
| Reading | paper mode: a drop soaks beside the title, a reading thread, the quote lights word by word, the separator drop bursts, the clap | yes |
| Author | the author's name forms from an ink mask; a ring monogram; stats count up; a preview of each work follows the cursor | recipe only |
| Write for us | one question per step; the submission card fills with ink rings as each answer arrives and tilts under the pointer | recipe only |
| Where is my piece? | an ink line flows to the current step; "keep it as it is" triggers the acceptance ceremony: ember particles gather into the author's name | yes |
| Editorial desk | elastic pill sidebar, count-ups, a diagonal cohort heatmap, a live feed; the ink trail lowered to 0.45 | no (umbrella patterns) |
| Monthly email | the email rises with a slight 3D tilt; desktop / phone pill | no |

The starter keeps the three screens that carry the ink's signatures; the others are ordinary screens of the method and are described in the umbrella's motion cookbook.

## What the client reacted to

The direction was reviewed from the two recordings, the four key stills and the live folder. The client approved it with enthusiasm, singled out the idea of ink as the medium (rather than any single effect), and asked that this round become the creative bar for sister products and that its method be packaged for other designers. This skill is that package. The four stills chosen for the review show what carried the decision:
- **The bloom**: the drop lands and the ink writes the name in calligraphy, then re-forms as the title, one continuous gesture instead of three effects.
- **The cover turning**: a real sheet bending around a cylinder, spine on the right, unmistakably an Arabic magazine.
- **The piece stack**: authors' work as objects you can hold, each with its own ink.
- **The acceptance**: the author's name gathering from ember particles.
The cool paper of the reading screen (not cream) and the ember used only on the primary action and the acceptance answered the "not old paper" request.

What was kept quiet on purpose: no particles outside the bloom and the ceremony, no trail on touch devices, the ink thinning as the visitor scrolls away from the hero.

## Measured results (round two build)

| Check | Result |
|---|---|
| Recordings | desktop 1440 x 900 and phone 375 x 812 (@2x), 44.6 s each, 25 fps capture |
| Key stills | the drop writing the name, the cover turning, the piece stack, the acceptance moment |
| Fluid | 128 / 640 desktop, 96 / 384 phone; pixel ratio 1.5 / 1.25 |
| Particles | 17,000 desktop, 7,000 phone |
| Weight | one bundled script of 741 KB (three.js, an animation library, smooth scrolling and the app), 87 KB of CSS, 39 KB of HTML, 607 KB of fonts in 20 woff2 files |
| Fallbacks | WebGL feature detection with a designed CSS still; a full reduced-motion version (`?static`) |
| Arabic | moved only by whole words and lines; the calligraphy and the particle shapes drawn whole on canvases |

The starter in this skill measures leaner because it drops the libraries: about 125 KB of own code, 674 KB for three.js and about 443 KB of fonts (three faces, eight files), with no page or console errors in the desktop, phone, day, reduced-motion and no-WebGL runs of `tools/record.mjs`, and every `tools/check.py` line passing (lowest text contrast 5.42:1). Headless frame rates are not representative; record with `--headed` on real hardware before quoting a number.

## Lessons

1. **Make the metaphor do the work, not decorate it.** Round one drew ink; round two made it move and gave it jobs.
2. **One gesture, not three effects.** The drop, the calligraphy and the particles share one timeline and one position on screen, so the eye never jumps.
3. **Two behaviours for one material.** Glowing ink at night and absorbed pigment on paper keep the medium alive on reading screens without hurting legibility.
4. **Spend the spectacle twice.** Particles appear at the opening and at the acceptance, nowhere else; that is why the acceptance lands.
