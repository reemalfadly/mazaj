# Example 2: Analytics dashboard for a logistics SaaS (English, LTR)

## The prompt

```
We need a concept for our shipment-tracking dashboard that makes investors go "wow" but stays usable.
Screens: overview, one shipment, alerts. Here are 4 reels I like: ./refs
```

## What the skill produces

**Phase 1:** `study_reference.py ./refs --every 1 --at 3.2 --at 7.5` -> sheets, two 30 fps strips, palettes. Summary: deep navy dashboards with one electric accent, KPI count-ups ~800 ms, panels staggered 50 ms, an elastic tab pill (edges 360/550 ms), a cohort heatmap filling diagonally.

**Phase 2, metaphor:** **currents** (shipments as flowing lines on a calm sea). Other candidates: "constellation" (routes as star lines), "conveyor" (too literal, scored 6/10).

**Restraint for a work surface:** the medium is loud only in the overview hero strip and in transitions; inside tables and charts it is off. The ceremony is a single moment: "all shipments delivered today" gathers the flowing lines into a check.

**Phase 4:** `--lang en`; the fluid becomes thin flowing currents (low curl 8, long dye life 0.5, splats along routes); the card stack becomes a stack of shipment cards; the flood transition is a horizontal current sweeping the screen in the reading direction.

**Phase 5 notes:** charts animate `transform` only; the heatmap's diagonal delay is `(row + col) * 50 ms`; reduced motion shows final numbers at once; contrast is checked for the muted text on the panel color, the most common failure in dark dashboards.
