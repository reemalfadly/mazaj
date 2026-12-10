# Kinetic typography: Arabic and Latin

## The one rule

**Animate words and lines, never letters.** Arabic letters change shape depending on their neighbors (initial, medial, final, isolated). Put each letter in its own element and the browser shapes each one alone: the word breaks into disconnected glyphs. In Latin, letter-by-letter motion now reads as dated and slows reading. So in this skill the unit is the word or the line, in both scripts.

Forbidden for Arabic: per-character split (`split('')`, `Array.from(text)`, `[...text]`, SplitText `chars`), typewriter effects, letter-spacing / tracking, italic (use weight for emphasis), Latin capitals inside an Arabic sentence. `tools/check.py` fails a mockup whose JS uses the common letter-splitting patterns; read new code by eye too.

Allowed: whole words in `inline-block` spans (each word keeps its joins), whole lines, the whole block; masks and clip-paths that reveal a whole line; text drawn whole on a canvas (the browser shapes it), then sampled into particles or a fluid mask.

## Word and line wrapping that keeps shaping

```js
// one span per word, real spaces between them
el.textContent.trim().split(/\s+/).forEach((w, i, a) => {
  const s = document.createElement('span'); s.textContent = w; s.style.display = 'inline-block';
  el.append(s); if (i < a.length - 1) el.append(' ');
});
```

Do not wrap partial words (a prefix, a suffix, a diacritic). Diacritics (harakat) belong to their word. Tatweel (kashida) must not be inserted for animation.

## Patterns

| Pattern | Arabic | Latin | Values |
|---|---|---|---|
| Line reveal with focus | yes, line by line | yes | 12 px, blur 8 px, 500 ms, stagger 60-120 ms |
| Word cascade | yes, word by word | yes | same, stagger 80-120 ms |
| Scroll-lit words (pull quote) | yes | yes | opacity 0.16 -> 1 as the block crosses the viewport |
| Weight contrast headline | light 300 line + heavy 800 line | same | static, no extra motion |
| Kinetic rows (big words drifting with scroll) | yes, whole words, alternating weights | yes | drift 0.9 x row width; smear by velocity, bounded |
| Medium writes a word (fluid mask) | yes: draw the whole word on a canvas with `ctx.direction = 'rtl'` | yes | mask in 900 ms, hold 350, out 500 |
| Particles assemble into a word | yes: sample the canvas-drawn whole word | yes | 2.1 s, per-particle delay 0-35% |
| Count-up numbers | Western digits by default; Arabic-Indic only if the brief asks | - | 900-1400 ms |
| Letter shuffle / scramble / typewriter | NO | avoid | - |

## Direction (RTL)

- Reading starts at the right. Staggers run in reading order (DOM order already is).
- "Forward" moves left: kinetic rows drift left as you scroll down, the next card leaves to the left, a progress thread can sit at the inline-end.
- Use logical CSS (`inset-inline-start`, `margin-inline-end`, `padding-block`) and multiply horizontal offsets by a direction variable (`--fwd: -1` in RTL, `1` in LTR).
- Mirror directional icons (arrows, back/next, page curl). Do not mirror clocks, checkmarks, play, download, or logos.
- Numbers, emails, URLs, codes: wrap in `dir="ltr"` or `unicode-bidi: isolate`.

## Arabic typography that makes motion look expensive

- Line height 1.7-1.9 for body text (Arabic has tall ascenders and deep descenders; Latin is fine at 1.5-1.6).
- Headline weight contrast: a light line (300) over a heavy line (800) in a display face with a real light weight.
- Display sizes clamp from ~2.6rem (phone) to ~6.4rem (desktop); never letter-space.
- Load the Arabic subset as local woff2 (`tools/vendor.py --font name:weights`), `font-display: swap`, and wait for `document.fonts.ready` before measuring text or drawing it on a canvas: a canvas drawn before the font loads uses the fallback face and the particles form the wrong shapes.
- Mixed Arabic/Latin lines: give each script a face designed for it, or one family that covers both (for example IBM Plex Sans Arabic covers Arabic and Latin).

## Latin specifics

- Tracking only on small caps labels (0.04-0.08em). Never on headlines in motion.
- Optical sizes and variable weight axes are welcome for weight-contrast headlines.
- Split by word with `Intl.Segmenter(locale, { granularity: 'word' })` when the language does not use spaces (Japanese, Thai).
