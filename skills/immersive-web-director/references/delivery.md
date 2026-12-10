# Delivery and approval

The mockup is a decision tool. Hand it over so the person can judge it in two minutes and approve or redirect it, and do not start production code before they approve.

## The package

```
<mockup-folder>/
  index.html            opens by double-click (no server, no internet)
  css/ js/ vendor/      everything local
  deliverables/
    desktop.mp4         1440 x 900 walk-through (record with --headed on a real GPU)
    phone.mp4           390 x 844 walk-through
    stills/             every screen x {desktop, phone, day, reduced-motion, no-webgl} + the signature moments
    report.json         errors, WebGL state, frame rate samples
```

Pick 4 to 6 **key stills** for the message: the signature moment of each screen (for example the medium writing the brand word, the transition mid-flood, the tactile object in motion, the ceremony) plus one reduced-motion still to show the static version is beautiful too. Name them by what they show.

Inside the mockup the dock gives the reviewer everything: screen switcher, day/night, phone preview, sound (off by default), replay the opening. Add `?static` to the address to see the reduced-motion version and `?nogl` to see the no-WebGL version; `?debug` shows the frame rate.

## The message (adapt the language; keep it short)

```
<Product>: interactive mockup, round <n>

Metaphor: <one sentence>. It carries <load / transitions / feedback / ceremony>.

Open: <path>/index.html (double-click; works offline)
Watch: deliverables/desktop.mp4, deliverables/phone.mp4
Key stills: <4-6 file names, one line each on what they show>

Screens:
1. <name>: <job> - signature: <move>
2. ...

Checked: no CDN; 60 fps target (<measured> fps headed on <device>); AA contrast in day and night;
reduced-motion and no-WebGL versions; Arabic moves word by word; sound off by default.
Mocked: <data, forms that do not send, numbers that are examples>.

Approve this direction, or tell me what to change. No production code until you approve.
```

Arabic version of the closing line: «اعتمد هذا الاتجاه، أو أخبرني بما تريد تغييره. لن أبدأ كتابة كود الإنتاج قبل اعتمادك.»

## After the answer

- **Changes requested**: change the mockup, re-run `tools/check.py` and `tools/record.mjs`, send round n+1 with a short "what changed" list.
- **Approved**: write down the approved tokens and the motion map as the spec for production (a short design-handoff note: tokens, patterns with their exact values, screen list, fallbacks). Only then plan components and a build setup.
- Never claim a frame rate you did not measure, and say where you measured it.
