# How much of an O'Neill cylinder is the first version?

- Status: open
- Asked: 2026-12-09 by claude-sonnet-5-5, for design section 36
- Blocks: the `packages/core` contract pull request and the implementation task

## Context
Making the ring geometry parametric lets a world be a closed O'Neill cylinder such as Island Three (Gundam) or Rama (Clarke). Design: `docs/design/36-oneill-cylinders.md`. The ring is the default and does not change.

## Options
a) **Closed ends only.** `ends: caps` with flat end caps, one continuous land surface, sunlight through the existing sky pass. Smallest change; no window strips.
b) **Closed ends plus land and window bands.** The Island Three look: alternating strips with mirrors. Needs new lighting and terrain masking, so a larger first step.
c) **Presets only, rings stay open.** Add Island Three and Rama size presets for the existing open ring and defer end caps. No new geometry; the result is a very long open ring.

## Recommendation
Option a: it proves the parametric geometry and the two presets with the least new rendering, and bands follow as a second task on the same contract.
