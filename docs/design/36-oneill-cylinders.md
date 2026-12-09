# 36. O'Neill cylinders: making the ring parametric

## The idea

A ring is a short cylinder that is open at both ends and has rim walls. An O'Neill cylinder is the same spinning surface with two closed end caps and a much larger length. Both are one family: a rotating cylinder of radius `r` and length `w` (the ring's width), spun for gravity `g`, with an end treatment. So the geometry becomes a parameter, not a second world type: the ring stays the default, and a closed cylinder is a ring whose ends are closed.

All of section 01 holds for both: `v = sqrt(g * r)`, `T = 2 * pi * r / v`, `A = 2 * pi * r * w`. Only the ends differ.

## Parameters

| Parameter | Ring | Closed cylinder |
| --- | --- | --- |
| `radiusM`, `widthM` (length), `gravityG` | as today | as today, with `widthM` up to tens of kilometres |
| `ends` | `rim` (rim walls of `rimWallHeightM`) | `caps` (flat or domed end caps) |
| `bands` | one continuous surface | an even number of alternating land and window strips along the length (the classic island-three layout uses 3 and 3) |

A ring with `ends: rim` behaves exactly as now. `bands` is what makes the Island Three look: window strips are transparent and let in sunlight through mirrors; land strips carry terrain. A first version may keep `bands: 1` (all land, sunlight through the open sky pass) and add windows later.

## Reference sizes

Presets are named, cited and editable like any other override:

- **Island Three (O'Neill, 1976):** about 32 km long and 6.4 to 8 km in diameter; sources disagree on the Universal Century (Gundam) figure, 6.4 km in one world-building page and 8 km in the general fan references. Preset uses the diameter chosen in the decision record.
- **Rama (Arthur C. Clarke):** about 50 km long and 16 km in diameter (31 by 10 miles in one source).

Sources: https://www.wikipedia.com/wiki/Island_Three, https://gundamunofficial.com/archive/gundamucprologue.html, https://nss.org/o-neill-cylinder-space-settlement/, https://mcdemarco.net/blog/2017/09/13/rama. Web snapshots are to be added when the presets are implemented.

## What changes in the code

- `packages/core` gains additive optional fields on `RingSpec` and `RingOverrides` (`ends`, `bands`). This is a separate small `contract` pull request (`AGENTS.md`), additive, so it can merge at any time.
- `packages/ringspec` derives and validates them: closed ends need `widthM` and `radiusM` consistent with the existing coupling, and `rimWallHeightM` no longer applies when `ends` is `caps`.
- The sky pass already intersects the view ray with the cylinder (04); a closed cylinder adds two end-cap discs. This work is behind a feature flag.
- World addresses (07) gain a `?ends=` and `?bands=` override, and the sector grid stays along-length by around-circumference.

## Open questions

See `docs/questions/2026-12-09-oneill-cylinder-scope.md`.
