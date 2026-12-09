# 2026-12-09 — Parametric O'Neill & Rama Cylinder Contracts (`@arcward/core` Wave 1)

- **Agent:** `[antigravity]` (Wave 1 `contract` PR)
- **Branch:** `antigravity/contract-parametric-cylinders` (branched from `upstream/main` @ `e0526aa`)
- **Scope:** `packages/core/`, `packages/content/src/types.ts` (1-line `ArtificialLightKind` type import alignment for `ringspec` validation), and `docs/`.

## What changed

1. **Cylinder coordinate quanta & dynamic CDLOD root level (`packages/core/src/coords.ts`):**
   - Added `MIN_CIRC_QUANTUM_M = 4096` (`MIN_ROOT_TILE_LEVEL = 6`, matching `@arcward/worldgen`'s `LOCAL_CELL0_M`).
   - Added `maxTileLevelFor(circumferenceM)` returning the highest tile level dividing `circumferenceM` cleanly with `>= 4` tiles round (`12` for all classic open rings, `6` for `oneill` 24,576 m & `colony-closed` 20,480 m, `7` for `rama` 49,152 m).
2. **Additive cylinder shell & lighting contracts (`packages/core/src/ring-spec.ts`):**
   - Kept `KnownRingClass`, `RingClass = KnownRingClass | (string & {})`, and `LightKind = 'squares' | 'orbital' | 'artificial'` compatible with all existing downstream `Record<RingClass, ...>` and `LightKind` switches.
   - Added `KnownCylinderClass` (`'oneill' | 'colony-closed' | 'rama'`), `ArtificialLightKind` (`'axis-line' | 'track-sun' | 'axial-rod' | 'linear-strips' | 'mirrors'`), `LinearStripCycleMode`, `EnclosureKind`, `EndcapShape`, `EndcapFeatures`, `WindowDeckMode` (`'walkable' | 'walled'`), `MacroLayoutKind`, and optional `mirrors` / `linear-strips` fields on `ArtificialLight`.
   - Added `RingShell` and optional `RingSpec['shell']` plus corresponding optional `RingOverrides` fields.
3. **Pure shell strip classifier (`packages/core/src/shell.ts`, exported via `packages/core/src/index.ts`):**
   - Added `DEFAULT_OPEN_SHELL`, `shellOf`, `isEnclosedShell`, `hasWindowStrips`, and `stripInfoAt(sNorm, shell)`.
4. **Downstream type alignment (`packages/content/src/types.ts`):**
   - Typed `LightOption.artificialKinds` with `ArtificialLightKind` from `@arcward/core` so `@arcward/ringspec` compiles cleanly across the full workspace.
5. **Unit tests (`packages/core/src/coords.test.ts`, `packages/core/src/shell.test.ts`):**
   - Verified `MIN_CIRC_QUANTUM_M`, `MIN_ROOT_TILE_LEVEL`, `maxTileLevelFor` across open rings and O'Neill / colony-closed / Rama circumferences, plus `stripInfoAt` land/sill/window classification, wraparound, phase offset, and non-finite guards.
6. **Documentation (`docs/`):**
   - Added proposed decision record `docs/decisions/2026-12-09-parametric-cylinders.md`.
   - Updated `docs/design/01-physics-and-scale.md` with enclosed cylinder physics table & centrifugal air profile, `02-star-and-day-night.md` with all five Option C luminaire topologies, and `07-world-addresses.md` with cylinder classes and query overrides.

## Checks & verification

- `pnpm run format && pnpm run lint` (`biome check .`): **PASS** (2325 files, 0 issues)
- `node tools/check/src/cli.ts`: **PASS**
- `@arcward/core` typecheck & vitest: **PASS** (14/14 files, 112/112 tests)
- `@arcward/content` & `@arcward/ringspec` unit tests: **PASS**
- Full-workspace `typecheck` across all 27 packages/apps/tools: **PASS**
