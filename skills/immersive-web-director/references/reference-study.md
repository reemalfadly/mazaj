# Reference study procedure

Goal: turn "I like these reels" into measured, reusable decisions. You extract principles (palette logic, weight contrast, timings, patterns), never a brand, logo, layout copy or text.

## 1. Collect

- Ask for the files or links, and what the person likes in each ("the colors", "how the title appears", "the transition"). Their sentence tells you which frames matter.
- Local video files: use them directly. Links: ask the person to download the files themselves, or use a video-reading tool the host already provides. Do not log in anywhere to fetch them.
- Sites: read them with the browser tools you have. Note load order, scroll behavior, and transitions by recording the screen (the mockup recorder works on any URL: `node tools/record.mjs --url https://...`).

## 2. Extract with the script

```
python scripts/study_reference.py <video-or-folder> --out study --every 1 --at 4.2 --at 11 --transcribe --lang en
```

| Output | Use it to |
|---|---|
| `sheet_NN.jpg` (4x3, one cell per `--every` s) | See the whole piece at once. Find the moments worth timing. |
| `strip_<t>.jpg` (30 fps, `--window` s) | Time a motion: count cells from the first changed frame to the settled frame. 6 cells = 200 ms. |
| `palette.txt` / `palette.png` | A reduced palette (not ranked by area). Approximate: phone and screen recordings shift color. Prefer hex codes written on screen when the video shows them. |
| `transcript.txt` | What the creator says the trick is ("add one bright color", "as you scroll it opens the second hero"). Speech only. |

Read the images with your image-reading tool. First the sheets, then the strips for the moments you will reuse.

## 3. What to write down, per reference

```
### <short name> (<duration>s, <orientation>)
- Idea: one sentence on what it shows
- Palette: base, neutral, ONE accent (hex). Where exactly does the accent appear? (count the places)
- Type: weights used, light/heavy contrast, sizes, case, spacing
- Shape: radius of buttons and cards, glass only where?
- Motion (measured): element, frames at 30 fps -> ms, easing feel (accelerating, settling, springy), stagger
- Layout pattern: hero structure, chips, CTA pair, stats, storytelling chapters
- Why it feels premium: 1-3 reasons
- Take: what we adopt. Leave: what does not fit our product and why
```

Then a summary table "From the references -> into our tokens", for example:

| From the references | Becomes |
|---|---|
| Card pops in 6 frames at 30 fps | `--dur-base: 200ms`, scale 0.96 -> 1, spring |
| Title lines rise and lose blur, ~300-500 ms each | reveal pattern: 12px, blur 8px, 500 ms, stagger 60 ms, whole lines |
| Two calm colors + one loud one | 60/30/10: accent only on the primary action and one title word |
| Hero image grows to full screen on scroll | scroll-linked expand, no scroll-jacking |
| Sliding tab indicator, edges at different speeds | elastic pill: leading edge 360 ms power3.out, trailing 550 ms power3.inOut |

## 4. Patterns that recur in premium reels (check for them)

1. **Three-color rule**: base + clean neutral + one living accent. The accent marks the primary action and one word, nothing else.
2. **Weight contrast, not size**: a very light line against a very heavy line in the same headline.
3. **Short, calm motion**: pops near 200 ms, line reveals 300-500 ms, transitions under 1.5 s.
4. **Blur-to-focus line reveals**, line after line.
5. **Scroll storytelling**: numbered chapters, one hero element transforming between them, a dot indicator.
6. **Visual forms**: big option cards instead of fields, a progress bar, an object that builds itself as the visitor answers.
7. **Dashboards**: dark deep background, KPI cards counting up, staggered panel entry, a cohort heatmap filling diagonally.
8. **Particles**: assemble and scatter in 1-1.5 s per shape. Beautiful for one moment, wrong for a work surface.

## 5. Accuracy notes to include in the summary

- Colors measured from a filmed screen are approximate; hex codes printed on screen are exact.
- Frame counting at 30 fps is accurate to about 33 ms.
- If a tool or library name is not visible on screen, say that naming it is an inference.
- Write what you did NOT take, and why (too loud for the product, off-brand palette, dialect copy, money talk, generic AI look).
