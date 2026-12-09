# 2026-12-09 — Cylinder Luminaire & Mirror Optics (`@arcward/light` Wave 3)

- **Agent:** `[antigravity]`
- **Branch:** `antigravity/parametric-cylinders-light` (stacked on `antigravity/parametric-cylinders-spec`)
- **Scope:** `packages/light/` (`artificial/`, `wasm/`, `spectacle.ts`) and this session log.
- **Note on fork-sync workflow:** Added `.github/workflows/sync-upstream.yml` on independent branch `antigravity/sync-upstream` (off `origin/main`) and opened [Mearman/ring-world PR #2](https://github.com/Mearman/ring-world/pull/2).

## What changed

1. **Uniform packing & WASM bypass (`packages/light/src/wasm/{runtime,batch}.ts`, `artificial/artificial.ts`):**
   - Bypassed the synchronous WASM kernel (which only encodes `axis-line` / `track-sun`) when `art.kind` is `axial-rod`, `linear-strips`, or `mirrors` so both scalar and batch calls use the exact TypeScript implementation cleanly.
   - Packed `ART_KIND_CODE` (`0..4`) into `FrameUniforms.light[1].x` and per-topology optic/trench/mirror parameters into slots `[7..15]` while keeping `axis-line` (`0`), `track-sun` (`1`), and `LIGHT_BLOCK_FLOATS = 16` unchanged.
2. **Three enclosed-cylinder lighting topologies (`artificial.ts`, `artificial-wgsl.ts`, `artificial-mirror.ts`):**
   - **`axial-rod` (`artKind = 2`):** Side 3 central axis column along `|uNorm| <= 0.88`, azimuthally symmetric with axial endcap tilt.
   - **`linear-strips` (`artKind = 3`):** Rama 6 recessed longitudinal trenches (3 North + 3 South at 120°), 2D inner-cylinder view factor `|sin(delta / 2)|` with recessed-lip self-occlusion fade near `delta = 0`, and configurable `'raman-ramp'` (staggered North-then-South awakening), `'diurnal'`, and `'steady'` cycles.
   - **`mirrors` (`artKind = 4`):** O'Neill / Gundam external hinged mirror reflection law (`sunDirLocal = (-sin(2*beta)*sin(delta), sunSign*cos(2*beta), sin(2*beta)*cos(delta))`), driving axial dawn/noon/dusk sweeps around `beta ~ 45 deg` and symmetric strip-edge lighting.
3. **Spectacle almanac, workbench & tests (`spectacle.ts`, `workbench/model.ts`, `artificial.test.ts`):**
   - Extended `spectacleOnsetFraction` and `artificialDuskDurationS` across all five `ArtificialLightKind` topologies.
   - Updated `RING_PRESET_ORDER` in `packages/light/workbench/model.ts` to include `oneill`, `colony-closed`, and `rama` alongside the five open-ring presets.
   - Added unit tests proving CPU vs float32 WGSL mirror agreement `< 1e-4`, `lightAtBatch` parity, mirror dawn/noon/dusk optics, Rama staggered `raman-ramp` and `< 15%` circumferential uniformity, and Side 3 `axial-rod` axial symmetry & endcap tilt.

## Checks & verification

- `pnpm run format` (`biome format --write .`): 2278 files, 0 fixes applied.
- `pnpm run lint` (`biome check .`): Checked 2328 files, 0 issues.
- `node tools/check/src/cli.ts`: PASS (layers, imports, determinism, task files, wgsl, lockfile, decisions, models, perf-now, exports, wasm-budget, no-innerhtml).
- `pnpm --filter @arcward/light run typecheck`: PASS (`tsc --noEmit -p tsconfig.json`).
- `pnpm --filter @arcward/light run test`: PASS — 8/8 test files, 50/50 tests (`artificial.test.ts` 14/14, `light.test.ts` 17/17, `wasm.test.ts` 4/4, `workbench.test.ts` 4/4, `spectacle.test.ts` 6/6, `inspect.test.ts` 2/2, `workbench/model.test.ts` 2/2, `index.test.ts` 1/1).
