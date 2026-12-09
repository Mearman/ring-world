# 2026-12-09 — Heaven's River (`topopolis`) Class

**Tool / Model**: `[antigravity]` on branch `antigravity/topopolis-heavens-river` (stacked on `antigravity/spin-gravity-simulation` at `609ece6`).

## Summary

Added Dennis E. Taylor's *Heaven's River* Bobiverse megastructure as the configurable `topopolis` habitat class with generic shell/macro-layout traits (`endcapFeatures: 'mountain-barrier'`, `macroLayout: 'topopolis-rivers'`) across contract, design docs, content, address encoding, ring spec validation, worldgen terrain/water, WebGPU shaders, sim physics/containment, UI controls/tour, and web integration tests.

### Physical & Visual Specification

- **Circumference**: `C = 557,056 m` (`17 * 32,768 m`, `circQuantumM = 32768`, level-9 CDLOD root)
- **Radius**: `r = 88,658.22 m` (`88.66 km`)
- **Segment length**: `w = 901,120 m` (`halfWidthM = 450,560 m`)
- **Gravity & spin**: `0.86 g` (`spinMps = 864.71 m/s`, `periodS = 644.2 s`, `areaKm2 = 501,974`)
- **Enclosure & lighting**: 360° enclosed terrain (`stripCount = 0`, `windowFraction = 0`, `endcapShape = 'flat'`, `endcapFeatures = 'mountain-barrier'`, `macroLayout = 'topopolis-rivers'`), `axial-rod` fusion spine, hazy cerulean sky profile (`tintRGB = [0.21, 0.55, 1]`), full Earth-scale cloud layers (`radiusM >= 20,000 m`).
- **Terrain & rivers (`worldgen`)**: Four alternating meandering longitudinal rivers (`k = 0..3`, flow along `+u` / `-u`) using deterministic `@arcward/detmath` (`dsin`, `dcos`, `dhypot`, `smoothstep`, `lerp`, `clamp`) and `@arcward/rng` (`hash2`, `toUnit`), dry inter-river uplands, and mountain-disguised segment barrier walls rising near `|uNorm| -> 1` with submerged canal lock notches along each river centerline.
- **Endcap bulkhead shader (`render`)**: Added `capFeatureKind = 3` (`mountain-barrier`) and `macroLayoutKind = 2` (`topopolis-rivers`) in `writeSkyShellUniforms` and `skyCylShadeEndcap` (`shell.wgsl.ts`) featuring snow-capped outer mountain ridges punctured by 4 river lock portals, flat segmented iris bulkhead plates, and a warm-core central fusion-shaft collar.

## Commit Structure

1. **Commit 1 (`eebf3e6`)** — `@arcward/core` contract (`KnownCylinderClass`, `EndcapFeatures`, `MacroLayoutKind`) and design docs (`docs/design/01-physics-and-scale.md`, `docs/design/07-world-addresses.md`).
2. **Commit 2 (this session)** — `content`, `address`, `ringspec`, `light/workbench`, `worldgen`, `render`, `sim`, `ui`, `apps/web`, tests, and session log.

## What Was Checked

- `@arcward/core` (Commit 1): `pnpm --filter @arcward/core run typecheck` (passed); `pnpm --filter @arcward/core exec vitest run` (15 passed files, 115 passed tests).
- `@arcward/content`: `pnpm --filter @arcward/content run typecheck` + `vitest run` -> 4 passed files, 53 passed tests (includes `topopolis` physics table check).
- `@arcward/address`: `pnpm --filter @arcward/address run typecheck` + `vitest run` -> 5 passed files, 93 passed tests.
- `@arcward/ringspec`: `pnpm --filter @arcward/ringspec run typecheck` + `vitest run` -> 4 passed files (`chromium-isolated` `golden.browser.test.ts` + node suites), 35 passed tests.
- `@arcward/light`: `pnpm --filter @arcward/light run typecheck` -> passed.
- `@arcward/worldgen`: `pnpm --filter @arcward/worldgen run typecheck` + `vitest run --project node src/terrain/cylinders.test.ts src/overview/overview.test.ts` -> 2 passed files, 13 passed tests (verifies 4 alternating meandering rivers, dry uplands, `>1,400 m` end barriers + submerged lock notches, level-9 tile wrap `ts=17`, TS/WASM fallback parity, `omittedOctaveBound`, and `1024x512` overview parity).
- `@arcward/render`: `pnpm --filter @arcward/render run typecheck` + `vitest run --project node src/sky/cylinders.test.ts src/sky/geometry.test.ts` -> 2 passed files, 20 passed tests; `vitest run --project chromium-isolated src/wgsl/wgsl-compile.browser.test.ts src/sky/pass.browser.test.ts src/atmosphere-hifi/pass.browser.test.ts` -> 3 passed files, 19 passed tests.
- `@arcward/sim`: `pnpm --filter @arcward/sim run typecheck` + `vitest run --project node src/player/cylinders.test.ts` -> 1 passed file, 5 passed tests.
- `@arcward/ui`: `pnpm --filter @arcward/ui run typecheck` + `vitest run --project node src/panels/ring-picker/shell.test.ts src/panels/ring-picker/tour.test.ts` -> 2 passed files, 5 passed tests; `vitest run --project chromium-isolated src/panels/ring-picker/panel.browser.test.ts src/a11y.browser.test.ts src/layout-overlap.browser.test.ts src/mobile-layout.browser.test.ts` -> 4 passed files, 39 passed tests.
- `@arcward/web`: `pnpm --filter @arcward/web run typecheck` + `vitest run --project node src/cylinders.test.ts src/app.test.ts src/integration/start-view.test.ts` -> 3 passed files, 38 passed tests; `vitest run --project chromium-isolated src/flags/ui-onboarding-and-privacy.browser.test.ts src/flags/instant-class-switch.browser.test.ts` -> 2 passed files, 12 passed tests.
- Workspace checks & build: `pnpm run format` (`Formatted 2289 files in 3s`), `pnpm run lint` (`Checked 2339 files in 8s`), `node tools/check/src/cli.ts` (`repo checks passed`), all 10 workspace package typechecks (`core`, `content`, `address`, `ringspec`, `light`, `worldgen`, `sim`, `render`, `ui`, `web`), and `pnpm --filter @arcward/web run build` (`vite build` 791 modules transformed, exited 0).
