# Case study: «رفّ» (Raff), a digital library

The approved build this skill was distilled from, retold under an invented product name. People, private details and the original product are omitted; book titles and authors in the starter are new inventions. Numbers are from the build and its recordings.

## Brief

An Arabic-first digital library: readers browse, read the first chapter, add a book to their own shelf, and keep reading. Six screens were asked for: home, book page, "get it" (an email step and a six-digit code), reader, search, and "my library", plus a teaser for books still being written. RTL first, day mode, phone as important as desktop. It also had to look nothing like the other concepts approved in the same family, which were night-toned, so it needed its own material and its own daylight.

## Metaphor candidates

| Candidate | Moves | Carries state | Transition | Ceremony | Still frame |
|---|---|---|---|---|---|
| Bookplate (ex-libris) | weak | yes (client) | weak | strong | strong |
| Library card and date stamp | weak | yes | weak | strong | medium |
| Bookmark ribbon | medium | yes (progress) | weak | weak | medium |
| Page turn | strong | yes | strong | weak | medium |
| Shelf of spines | medium | yes | medium | weak | strong |
| **Fore-edge** | strong (riffle) | yes (name, progress, hidden painting) | strong (riffled strips) | strong (name inscribed) | strong (a closed book) |

The fore-edge won because it contains the others: the bookplate becomes the inscription on the edge, the page turn lives in the reader, the progress bar becomes an edge of read and unread sheets, and it has a built-in secret (the painting that shows only when fanned) that rewards touching. It is also the one face of a book no other library interface had used.

## Screens and signature moments

| Screen | Signature moment |
|---|---|
| Home | The WebGL fore-edge in the hero: riffle, fan, the library's name painted under the edge; a scroll-scrubbed "book of the week" section on a dark band |
| Book page | The big 3D book: turned square by scroll, then its cover opens on an ex-libris |
| Get it | Email, then a six-digit code (Arabic-Indic digits accepted), then the ceremony |
| Ceremony | The reader's name inscribed on the edge page by page, a stamp thud, the book flies into the page |
| Reader | A leaf turns left to right; the page stacks on both sides track progress; a tapped word is kept |
| Search | Spines step forward and reorder as you type (the starter turns this into edges riffling) |
| My library | A pile of edges with the client's name printed across all of them |

## Tokens and type

Cool daylight `#f3f5f9`, lapis `#3459c5` for the one primary action, gilt `#c99a3e` only on page edges, a deep `#0f1838` band for the featured section. Zain 300/900 for display, IBM Plex Sans Arabic for UI, Amiri for the book text at line height 2. The starter adds a night mode ("the reading room after hours") that the original did not need.

## What the client reacted to

The direction was approved from the recordings, the stills and a five-point concept note. The note is what the approval rested on, so it is the best record of what mattered:

- **The thumb riffles the pages and a hidden painting appears on the edge** that cannot be seen while the book is closed. The four stills handed over were built around it: the thumb on the edge, the painting on the edge, the name printed on the edge, the page turn.
- **Screens change as pages riffled from left to right**, the way an Arabic book is turned. Direction was a requirement, not a detail.
- **Ownership as a printed name**: the reader's name is stamped on the edge page by page, then sits in the ex-libris inside the cover and runs across the pile in "my library".
- **Its own world**: cool clean daylight, lapis for the primary action alone, gold only on the paper edges, so it could not be mistaken for the night-toned concepts beside it.
- **The basics**: Zain for headings, IBM Plex Sans Arabic for text, Amiri for the book; words move whole; a still version for no WebGL and reduced motion; everything local.

The starter keeps all five and changes one thing on purpose: the approved button carried a price word, while the starter's button says what happens to the book ("add to my shelf"), which travels better across products.

## Measured results

From the approved build:

- Own code about 148 KB (HTML 18 KB, CSS 54 KB, JS 75 KB); fonts 13 woff2 files, all local; no network at runtime.
- WebGL 1 directly, one fragment shader per edge, pixel ratio capped at 2; drawn only while something moves.
- Recorded at 1440 x 900 and 375 wide; four key stills (thumb riffling the edge, the painting on the edge, the name inscribed, the page turn).

From the starter in this skill (filled with the default Arabic content, three.js r170 vendored, fonts Zain, IBM Plex Sans Arabic and Amiri):

- `tools/check.py`: 20 PASS, 0 FAIL (AA contrast 6.2:1 to 17.4:1 in both modes); own code 136 KB, three.js 674 KB, fonts 462 KB.
- `tools/record.mjs` (headless Chromium): desktop, phone, day, reduced-motion and no-WebGL runs, 0 page or console errors; WebGL active in every run except the no-WebGL one. Headless frame rates (61 fps) only reflect the browser's frame loop, not GPU load: record with `--headed` on real hardware for numbers you hand over.
- The same checks on the English build (LTR): 0 errors, page strips, leaf and book all mirrored.

## What made it work

1. A face of the object nobody designs, made into the whole interface.
2. One secret (the painting) and one gift (the name), both living in the same shader through two different sampling spaces.
3. Stillness by default: the edge draws nothing until touched, so the moments where it moves feel earned.
4. The reading direction respected everywhere: strips, leaves, spine, cover, swipe and arrow keys.
