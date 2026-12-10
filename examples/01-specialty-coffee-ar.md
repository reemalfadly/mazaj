# Example 1: Specialty coffee roastery (Arabic, RTL)

## The prompt

```
/mazaj:mockup موقع لمحمصة قهوة مختصة، عربي أولًا، ثلاث شاشات: الرئيسية، وصفحة محصول، والطلب. أريده فخمًا وهادئًا.
```

## What the skill produces

**Phase 2, metaphor candidates (the person picks one):**

| Candidate | Signature move | Ceremony |
|---|---|---|
| **Steam** (recommended) | steam rises from the bottom and condenses into the roastery's name | the order number drawn by a curl of steam over the cup |
| Crema | a crema swirl forms the title, then breaks into the tagline | a latte-art leaf blooms around "your order is on its way" |
| Roast curve | a warm line draws the roast profile and becomes the navigation | the line peaks and glows amber |

**Medium map (steam):** load: steam condenses into the name; idle: a slow rise behind the hero; pointer: a faint warm wake; reading screens: steam fades to 30% and pauses; transition: the screen fogs from the click point and clears; feedback: a small puff on "add"; progress: the cup fills as the order is completed; ceremony: steam draws the order number; sound (off by default): a soft pour and a cup set on a saucer.

**Phase 4, starter changes (the METAPHOR HOOKs):**
- `css/tokens.css`: night `#14100d` roasted brown-black, day `#f4f5f7` cool porcelain (not cream), one accent: a warm copper on the order button and one title word; `--medium-tone` warm white.
- `js/ink-fluid.js`: dye dissipation 1.4, curl 12, splats with upward velocity; additive display.
- `js/transition.js`: a soft round fog blot with a blurred rim instead of droplets.
- Content: `--content coffee.json` with the Arabic copy, `--title` the brand word the steam writes.

**Delivery:** desktop and phone videos, stills of the steam writing the name, the single-origin page, the cup filling, and the reduced-motion hero.
