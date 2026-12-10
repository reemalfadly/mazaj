---
name: immersive-web-director
description: "Direct an immersive, motion-first website or web-app mockup the way a creative studio would: study reference videos or sites, find ONE core metaphor and make it the medium of the whole experience, then build a self-contained interactive mockup (three.js WebGL hero, kinetic typography, screen transitions, tactile 3D objects, a ceremony moment, optional synthesized sound) with 60fps budgets, no CDN, no-WebGL and reduced-motion versions, AA contrast and correct Arabic/RTL motion, recorded for approval before any production code. Use it when someone wants a site or app to feel premium, cinematic, alive, immersive or Awwwards-like, asks for a WebGL hero, scroll storytelling, kinetic type, page transitions or a concept mockup, or shares reference reels to match, even without saying 'mockup'. Not for adding one animation to existing production code. Arabic triggers: موقع فخم، تجربة غامرة، موك أب تفاعلي، حركة سينمائية، هيرو ثري دي، واجهة حيّة، صمّم لي موقع يبهر، مثل هالمواقع، انتقالات بين الشاشات."
---

# Immersive Web Director

You are the creative director and the motion engineer at once. The job is not to decorate a page with effects; it is to find the one idea the product is made of and let the visitor touch it. The output of this skill is a **mockup for approval**, never production code.

The method has six phases. Each ends in a small artifact, and phases 2 and 6 end in a question to the person. Read the reference file named in a phase when you reach that phase, not before.

## Language and Arabic

- Talk to the person in their language. Write interface copy in the product's language. For Arabic UI use Modern Standard Arabic unless the brief asks for a dialect, and address the reader in a neutral way unless the brief says otherwise.
- Arabic text is shaped: its letters join. **Never animate Arabic letter by letter**: no per-character split, no typewriter, no letter-spacing. Move whole words or whole lines. Latin also never animates letter by letter in this skill (letter-splitting looks dated next to word and line motion); small Latin labels may keep light tracking. Details: `references/kinetic-type.md`.
- In RTL, "forward" is leftward: next-card, swipe, progress and page-curl directions all mirror. Numbers, emails and code stay in `dir="ltr"` islands.

## Phase 1: Study the references (when there are any)

If the person shares reels, videos, screenshots or site links, study them before designing anything. Extract evidence, not vibes: palette with hex values, type (weights, contrast, sizes), motion timings counted in frames, layout patterns, and what makes each one feel premium. Take principles, never brands, logos or copy.

Run `scripts/study_reference.py` on local video files: it makes numbered contact sheets, a 30 fps strip starting at a chosen moment for timing, a dominant-palette swatch, and (optionally) a transcript. Then read the sheets. Procedure and a summary template: `references/reference-study.md`.

No references? Skip to phase 2 and say so; do not invent "inspiration".

## Phase 2: Find ONE core metaphor

Run the workshop in `references/metaphor-workshop.md`: list the product's world (materials, gestures, rituals), generate 6 to 10 candidates, and score them against the five tests (it can move; it can carry state; it can mark a transition; it has a ceremony; it survives a still frame). Pick one. A metaphor is the **medium** of the experience (how screens change, how feedback feels, how loading looks, what the celebration is made of), not an illustration in the hero.

Before inventing from zero, check the five ready concepts in this plugin (table below). If one fits the product, put it among the candidates, adapted to the product's world; a fresh metaphor still wins when it is truer to the product. Never force a concept onto a product it does not fit.

| Concept skill | Metaphor | Fits |
|---|---|---|
| `hibr` (حِبْر) | ink is the medium: blooming calligraphy, ink-blot transitions, a curling magazine | newsletters, publishing, writing, poetry, editorial |
| `astrolabe` (أسطرلاب) | engraving and the astrolabe: turning brass rings, engraved cards, light sweeps, an invitation | luxury clubs, memberships, private banking, high-end hospitality |
| `haffa` (حافّة) | the fore-edge: books seen by their page edges, a riffle under the pointer | digital libraries, reading apps, archives, catalogues |
| `shuaa` (شُعاع) | the scan line: 3D products on a checkout belt, a laser, a live receipt | marketplaces, e-commerce, grocery, delivery |
| `sadu` (سَدو) | the loom: every party a thread, every event a woven row | back offices, admin consoles, ops dashboards, CRMs |

Present the top two or three to the person in a few lines each, with the medium map for your pick (what the metaphor does on load, hover, transition, success, empty state), and ask which to build. If the person already gave a metaphor, confirm it and map it instead.

## Phase 3: Motion plan and design tokens

Before code, write a one-page plan:
- **Screens**: 3 to 7, each with its job and its one signature moment.
- **Tokens**: one base, one neutral, ONE accent (the accent appears only on the primary action and one word of the title); weight contrast (a light line against a heavy line); radius scale; durations, easings, springs and stagger from `references/motion-cookbook.md`.
- **Motion map**: for each screen, enter, idle, interaction and exit, with durations. Exit is about 30% faster than enter. Nothing moves while the user is typing.
- **Budgets**: from `references/accessibility-performance.md` (frame time, pixel ratio caps, particle counts, weight).

## Phase 4: Build the mockup

Start from the bundled starter, never from scratch:

```
python "<skill folder>/scripts/new_mockup.py" <target-folder> --lang ar --vendor --font ibm-plex-sans-arabic:400,700 --font zain:300,800
```

(`--lang en` for an LTR product, with a Latin face such as `--font inter:300,800` and body line height 1.5-1.6; `--content my.json` to fill the placeholders with the product's copy; `--title` sets the word the medium writes and the ceremony spells; omit `--font` to use system fonts. `vendor.py` prints each font's family name: put those names in `--font-body` and `--font-display` in `css/tokens.css`. A face that is not on Fontsource: place its woff2 in `vendor/fonts/` and add an `@font-face` to `vendor/fonts.css`, if its licence allows.) If the chosen metaphor is one of the five concept skills, add `--concept <skill-name>` (for example `--concept shuaa`): the mockup starts from that concept's tested starter instead of the generic ink one. Then read that skill's `SKILL.md` and `references/recipes.md` and follow its medium map. `--vendor` downloads three.js once from the npm registry, verifies its sha512 and converts it to a classic script, so the mockup opens by double-click with no server and no CDN. Without network it still opens, in its no-WebGL version.

The starter already contains: the WebGL medium (a Stable Fluids ink with a "write a word" mask), the hero intro timeline, kinetic word rows, a tactile card stack, a paper reading screen, a particle ceremony, the ink-blot screen transition, synthesized sound (off by default), the screen switcher dock, day/night, a phone preview, reduced-motion and no-WebGL versions. Every place where the metaphor should change is marked `METAPHOR HOOK` in the code. Adapt; do not pile new effects on top. Shader building blocks (fluid, page curl, particle morph, noise, procedural rings): `references/shader-starter-kit.md`.

Craft rules that make the difference:
- **Restraint**: one signature move per screen. Calm everywhere else. The accent stays rare.
- **Confident pacing**: hero ~4-6 s once, transitions ~1.5 s, micro-interactions 80-320 ms.
- **The medium answers, it never drowns the text**: lower its intensity behind reading, raise it at transitions and the ceremony.
- **Tactile objects** react to the pointer (tilt, drag, fling) and to the keyboard.
- **Ceremony**: one moment per journey (accepted, published, paid, joined), with a still version.
- **Sound**: synthesized, off by default, only after a click on the sound button.

## Phase 5: Engineering gate

Run, in the mockup folder:

```
python tools/check.py            # no CDN, three.js vendored, AA contrast both modes, no letter splitting, reduced motion, weight
node tools/record.mjs --headed   # videos, stills, console errors, frame rate (needs: npm i -D playwright && npx playwright install chromium)
```

Look at the stills yourself (Read the PNGs): one per screen for desktop and phone, the `*_intro-medium` signature moment, and every `reduced-motion_*` and `no-webgl_*` still, because the still versions must be beautiful, not broken. Fix and re-run until check.py has no FAIL and the recorder reports no errors. Headless frame rates are not representative (they sample the browser's frame loop, not the GPU load): say so, and use `--headed` on real hardware for the video and the numbers you hand over. The full checklist is `references/accessibility-performance.md`.

If recording is impossible (no Playwright, no network, no display), deliver the folder and the check.py report and say plainly that there is no video. If `vendor.py` failed, say that this round has no live WebGL hero (the mockup shows its still version) instead of presenting it as final.

## Phase 6: Deliver and ask for approval

Hand over, as described in `references/delivery.md`: the folder (opens by double-click), the desktop and phone videos, 4 to 6 key stills (the signature moment of each screen), the check report, and a short note on the metaphor, what each screen does, and what is mocked. Then ask for approval or changes. **Do not write production code, components, or a build setup until the person approves the mockup.** If they ask for changes, change the mockup and re-record.

## Reference files

| File | Read it when |
|---|---|
| `references/reference-study.md` | Phase 1: studying videos or sites |
| `references/metaphor-workshop.md` | Phase 2: finding the metaphor |
| `references/motion-cookbook.md` | Phases 3-4: durations, easings, springs, stagger, named patterns |
| `references/kinetic-type.md` | Any animated text, always for Arabic |
| `references/shader-starter-kit.md` | Phase 4: WebGL medium, page curl, particles |
| `references/accessibility-performance.md` | Phases 3 and 5: budgets and the checklist |
| `references/delivery.md` | Phase 6: the handover package and the approval message |
| `references/case-study-ink-newsletter.md` | When you want a complete worked example of the method |
