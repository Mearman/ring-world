# Parametric O'Neill and Rama-class Cylinders

- Status: proposed
- Date: 2026-12-09
- Decided by: proposed by antigravity; awaiting Paul

## Context

Arcward's geometry, world generation, lighting, and rendering pipelines were built for open-rim rings whose circumferences are multiples of `CIRC_QUANTUM_M = 262,144 m` (level-12 CDLOD tiles, minimum practical radius ~42 km, open vacuum overhead held in by rim walls of height >= 12H). Generating classic O'Neill cylinders (Gundam open-type Island Three / Side 7 with alternating land and glazed window strips lit by external hinged mirrors, and Gundam closed-type Side 3 with an axial light rod) as well as Rama-class enclosed cylinders (bowl endcaps, a central annular Cylindrical Sea, and 6 recessed linear wall light trenches) requires smaller quantised circumferences, full-volume atmospheric confinement, endcaps, and three additional artificial luminaire topologies.

## Decision

1. **Extend Scheme C (`ArtificialLightKind`) rather than adding a 4th top-level `LightKind`:**
   - Keep `LightKind = 'squares' | 'orbital' | 'artificial'` untouched and pack all cylinder lighting topologies under `ArtificialLight['kind']` (`'axis-line' | 'track-sun' | 'axial-rod' | 'linear-strips' | 'mirrors'`).
   - This keeps `@arcward/core` 100% strictly additive, preserves the `16`-float `FrameUniforms.light` block via `artKind` (`0..4`), and avoids breaking existing exhaustive `LightKind` switches.

2. **Circumference quantisation (`MIN_CIRC_QUANTUM_M = 4096`) and dynamic CDLOD root level (`maxTileLevelFor`):**
   - Retain `CIRC_QUANTUM_M = 262,144` for open rings and introduce `MIN_CIRC_QUANTUM_M = 4096` (`MIN_ROOT_TILE_LEVEL = 6`, matching `@arcward/worldgen`'s `LOCAL_CELL0_M = 4096`) for enclosed cylinders.
   - Add `maxTileLevelFor(circumferenceM)` so CDLOD selection adapts cleanly from root level `12` down to `6..7` for O'Neill and Rama scales.

3. **Parametric `RingShell` metadata and configurable `windowDeck`:**
   - Add optional `shell?: RingShell` on `RingSpec` (with `enclosure`, `endcapShape`, `endcapFeatures`, `stripCount`, `windowFraction`, `stripPhaseRad`, `windowDeck`, `macroLayout`, `reliefScale`).
   - Omit `spec.shell` on default open rings and ship new cylinder classes (`oneill`, `colony-closed`, `rama`) with `drawWeight: 0` so all existing M1 ring keys, seeded draws, and worldgen goldens remain bit-for-bit identical.
   - Make window-strip traversal explicitly configurable via `windowDeck: 'walkable' | 'walled'` (default `'walkable'` transparent structural deck at `h = 0`; optional `'walled'` retaining boundary for walkers while allowing flight/gliding across).

4. **Default reference cylinder scales and Rama lighting cycle:**
   - `oneill` (Gundam open-type Island Three): $C = 24{,}576\text{ m}$ ($R \approx 3.91\text{ km}$, $D \approx 7.82\text{ km}$), $W = 32{,}768\text{ m}$, $1.0\,g$, 3 land + 3 window strips with external `mirrors`.
   - `colony-closed` (Gundam Side 3 closed-type): $C = 20{,}480\text{ m}$ ($R \approx 3.26\text{ km}$, $D \approx 6.52\text{ km}$), $W = 32{,}768\text{ m}$, $1.0\,g$, solid $360^\circ$ land cylinder with `axial-rod`.
   - `rama` (Rama-class): $C = 49{,}152\text{ m}$ ($R \approx 7.82\text{ km}$, $D \approx 15.65\text{ km}$), $W = 50{,}000\text{ m}$, $0.56\,g$, enclosed `bowl` endcaps with `rama-poles`, `annular-sea` layout, and 6 recessed `linear-strips` defaulting to the staggered `'raman-ramp'` awakening cycle across `?t=`.

## Consequences

- Downstream packages can implement enclosed cylinder lighting, terrain (`annular-sea`, sills, scaled relief), dynamic CDLOD root levels, curved per-point lighting, endcaps, gravity gradient, and parametric UI controls across isolated waves without touching open-ring behavior or golden fixtures.
- Arbitrary parametric cylinders and open rings become configurable both programmatically via `RingOverrides` and shareably via URL query parameters (`art`, `enclosure`, `endcaps`, `strips`, `windows`, `windowdeck`, `layout`, `cycle`).
