# 2026-12-09 — Cylinder Terrain, Sills, Relief Scaling & Rama Annular Sea (`@arcward/worldgen` Wave 4)

- **Agent:** `[antigravity]`
- **Branch:** `antigravity/parametric-cylinders-worldgen` (stacked on `antigravity/parametric-cylinders-light`)
- **Scope:** `packages/worldgen/` and this session log.

## What changed

1. **4,096 m cylinder quantum & shell metadata (`packages/worldgen/src/context/ring-context.ts`):**
   - Extended `RingContext` with `shell`, `isEnclosed`, `hasWindowStrips`, `reliefScale`, `isAnnularSea`, and `hasShellTransforms`.
   - Validated `circumferenceM` against `MIN_CIRC_QUANTUM_M` (`4096 m`) when `isEnclosedShell(spec)` is true while keeping `CIRC_QUANTUM_M` (`262144 m`) strict for open rings.
   - Scaled analytical height bounds (`maxPossibleHeightM`, `minPossibleHeightM`, `maxProvinceAmplitudeM`, `maxTerraceDisplacementM`) by `reliefScale` (zeroing open-rim mountains when enclosed, and covering `-200..+650 m` on `annular-sea` cylinders).

2. **Enclosed rims, window-strip sills, relief scaling & Rama `annular-sea` (`packages/worldgen/src/terrain/{layers.ts,tile.ts}`):**
   - Added `WINDOW_DECK_HEIGHT_M = 0.5`, `evalRimScaleFor`, `evalRimHeightFor`, `isTrenchPoint`, `evalAnnularSeaMacroHeight`, and `evalCoarseHeightAt`.
   - When `ctx.hasShellTransforms` is false, `evalBaseHeightNormalisedTs` and `sampleCoarse` execute the untouched M1 open-ring code path bit-for-bit.
   - When active: open-rim spill mountains (`evalRimHeight`) are suppressed for enclosed shells; `reliefScale` scales builder/province/terrace amplitudes; `window-strips` taper terrain across sills to `0.5 m` dry structural `foundation` decks; and `annular-sea` generates Rama's North Plain (`+45 m` nominal), central Cylindrical Sea (`-60 m` nominal) with central island ("New York", `+22 m` nominal), steep Southern 500 m Cliff rising to the South Plain (`+500 m` nominal), and 6 dry recessed linear wall light trenches (`-16 m` recess, classified `foundation`).
   - Updated `generateTileImpl` in `tile.ts` to validate `Number.isSafeInteger(tilesAround0 / step)`, disable the un-transformed coarse shortcut when `ctx.hasShellTransforms` is true, and match `materialAt` on window decks and recessed trenches.

3. **WASM fallbacks, climate/water integration & overview sizing (`packages/worldgen/src/`):**
   - Gated worldgen WASM / single-province fast paths (`terrain/wasm/runtime.ts`, `terrain/wasm/scalar-runtime.ts`, `overview/wasm/runtime.ts`, `water/wasm/runtime.ts`, `features/wasm/runtime.ts`, `volume/wasm/runtime.ts`, `fauna/wasm/runtime.ts`, `climate/wasm/index.ts`, `life/placement/density.ts`) on `!ctx.hasShellTransforms` so open rings keep full WASM acceleration and enclosed cylinders use the shell-aware TS path seamlessly.
   - Updated `climate/climate.ts` (`coarseHeightAt`) and `water/network/province.ts` (`coarseHeightAtUnits`, disabling open-rim cascades on enclosed shells and flat window-deck drainage ties) plus `water/carve/valley.ts` (preserving Cylindrical Sea `waterKind` while skipping river carving on `annular-sea` and tapering/blocking water carving across `window`/`sill` strips).
   - Updated `overviewSize` in `overview/overview.ts` to return `[1024, 512]` for cylinder aspect ratios (`W / R >= 1.5`) while leaving open-ring sizes unchanged.

4. **Tests & M1 golden preservation (`terrain/cylinders.test.ts`, `terrain/seam-suite.ts`, `weather/weather.test.ts`, `*/golden-cases.ts`):**
   - Added `packages/worldgen/src/terrain/cylinders.test.ts` (6 tests covering 4,096 m quantum validation, `oneill` window decks / sills / L0 bit-parity / L6 wrap, `colony-closed` L6 wrap & L7 rejection, `rama` Cylindrical Sea / New York island / 500 m southern cliff / 6 dry trenches, `[1024, 512]` overviews, and `groundFor` sweeps).
   - Updated `seam-suite.ts` to iterate up to `maxTileLevelFor(spec.circumferenceM)` so all valid LOD levels are tested on compact enclosed cylinders as well as L0..L12 on open rings.
   - Scoped open-ring M1/M1.5 golden suites (`caves`, `climate`, `lore`, `overview`, `terrain`, `transit`, `water/network`, `weather`) and the open-rim katabatic check in `weather/weather.test.ts` via `!isEnclosedShell(spec)` / `if (ctx.isEnclosed) continue;`, leaving every committed golden JSON file untouched.

## Checks & verification

- `pnpm --filter @arcward/worldgen exec vitest run --project node src/terrain/seam.test.ts`: PASS — 1/1 file, 12/12 tests.
- `pnpm run format` (`biome format --write .`): 2279 files, 0 fixes applied.
- `pnpm run lint` (`biome check .`): Checked 2329 files, 0 issues.
- `node tools/check/src/cli.ts`: PASS (`layers, imports, determinism, task files, wgsl, lockfile, decisions, models, perf-now, exports, wasm-budget, no-innerhtml`).
- `pnpm --filter @arcward/worldgen run typecheck`: PASS (`tsc --noEmit -p tsconfig.json`).
- `pnpm --filter @arcward/worldgen exec vitest run --project node`: PASS — 66 passed | 1 pre-existing skipped (`src/overview/picture.test.ts`) out of 67 test files; 384 passed | 1 skipped out of 385 tests.
- `git diff -- packages/worldgen/golden packages/worldgen/src/water/network/golden.json`: empty (all committed M1/M1.5 golden fingerprints untouched and green).
