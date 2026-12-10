# Case study: «سَطْر» (Satr), an Arabic literary newsletter

An account of the project that this method was distilled from. The product name is invented; people's names, personal data and private details are omitted. The numbers are the ones used in the mockup.

## Brief

A monthly Arabic magazine that publishes short stories, poems and essays by a community of authors. Seven screens: the archive (home), an article, an author page, "write for us" (submission form), "where is my text?" (submission status), the editorial desk (dashboard), and the monthly email. RTL first, night and day.

## Phase 1: References

Twelve short reels of premium websites and dashboards were studied with contact sheets (one frame per second) and 30 fps strips. What was measured and kept:

- **Three-color rule**: base + neutral + one living accent; the accent appears only on the primary action and one title word.
- **Weight contrast**: a 300 line against an 800 line.
- **Timings**: a card popping in 6 frames at 30 fps (~200 ms); title lines rising out of blur in ~300-500 ms; a dashboard's old view leaving in ~100 ms while KPI cards count up in ~800 ms.
- **The elastic pill**: a tab indicator whose two edges move at different speeds (360 ms and 550 ms), read directly from code shown in one reel.
- **Scroll storytelling** in numbered chapters, **visual forms** where an object builds itself as you answer, and **particles** that are lovely once and wrong on a work surface.

Left out on purpose: loud condensed display type, cream "old paper" backgrounds, dialect copy, generic AI imagery.

## Phase 2: The metaphor

Candidates: ink, paper fold, lamp light, a nib, a postal stamp, a margin. **Ink** scored highest: it flows (motion), it accumulates (a submission card fills with ink as the form is answered), it floods (transitions), it gathers (the acceptance ceremony), and a single drop on a dark page is beautiful as a still.

Medium map: a drop falls and writes «سَطْر» in living ink, which dissolves into particles that become the issue title; the cursor leaves a faint ink trail; scrolling into each chapter tints the ink (city blue, sea teal, home amber); every navigation is an ink blot flooding the screen from the click; on the article page the paper drinks the ink instead of letting it glow; the clap button releases a small ink burst; the acceptance moment gathers ember-colored particles into the author's name.

## Phase 3: Tokens and plan

Ink-blue night (`#0a0f1e`, never pure black) and a cool near-white paper, one accent, Zain for display (300/800) and IBM Plex Sans Arabic for text; durations 80/120/200/320/500 ms, two springs as `linear()`, stagger 60 ms.

## Phase 4: The build (signature move per screen)

| Screen | Signature move |
|---|---|
| Archive | drop -> ink writes the name -> particles form the title; kinetic word rows smearing with scroll velocity; a 3D magazine cover that page-curls open on scroll (spine on the right, turning left to right); a draggable stack of procedural "ink rings" cards |
| Article | paper mode; the title resolves word by word; a reading thread of ink fills down the margin; the pull quote lights up word by word |
| Author | the name forms from an ink mask; stats count up; a preview follows the cursor over each work |
| Write for us | one question per step; the submission card on the side fills with ink rings with every answer and tilts under the pointer |
| Where is my text? | an ink line flows down the timeline to the current step; "keep as is" triggers the acceptance ceremony |
| Editorial desk | elastic pill sidebar, KPI count-ups, staggered panels, a cohort heatmap filling diagonally, a live feed |
| Monthly email | the email rises into place with a slight 3D tilt; desktop/phone preview pill |

Synthesized sounds (drop, page, pen scratch, chime, tick) were off by default.

## Phase 5: Discipline

A Stable Fluids solver at 128/640 (96/384 on phones), pixel ratio capped at 1.5/1.25, 17,000/7,000 particles, one ticker; WebGL feature detection with a designed CSS fallback; a full reduced-motion version (`?static`) where the ink is a composed still; no CDN (fonts and libraries local); Arabic moved only by whole words and lines.

## Phase 6: Delivery

A self-contained folder with a screen switcher dock, sound toggle and replay; two recordings (desktop 1440 and phone 375; the starter now records the phone at 390) and four key stills: the drop writing the name, the cover turning, the card stack, the acceptance moment. The direction was reviewed from the recordings and the live folder before any production work started.

## What made it work

1. One medium, many intensities: the same ink is loud in the hero, quiet behind reading, decisive in transitions.
2. Measured, not guessed: every duration traces back to a counted reference or a token.
3. Restraint: one accent, one signature move per screen.
4. The still versions were designed, not left over.
