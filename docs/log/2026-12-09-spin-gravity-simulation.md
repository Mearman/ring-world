# Session log — 2026-12-09 — Spin gravity simulation & live spin controls

- **Agent / tool:** Antigravity
- **Branch:** `antigravity/spin-gravity-simulation` (stacked on `antigravity/parametric-cylinders-sim-ui` at `a9a2cae`)
- **Commits:**
  - `3fc15ae` — `@arcward/core` spin physics helpers, contract updates, and design doc updates (`01-physics-and-scale.md`, `07-world-addresses.md`)
  - Commit 2 — `feat(sim,render,ui,web): simulate rotating-frame spin gravity and add live spin rate controls`

## Goal

Ensure centrifugal gravity on spinning habitats is physically derived from the spin rate rather than treated as an independent static constant, and make spin rate live-controllable from URL, simulation, WebGPU renderer, and ring-picker UI.

## Summary of Changes

### 1. `@arcward/core` & design docs (`3fc15ae`)
- Added `packages/core/src/spin.ts` and `packages/core/src/spin.test.ts` implementing rotating-frame spin helpers (`spinSpeedForGravity`, `spinGravityG`, `spinRpmFromSpeed`, `spinRotationPeriodS`, clamped gravity range `[0, 4 g]`, and effective altitude scaling).
- Extended `RingSpec` / `RingOverrides` and worker messages (`setSpin`, spin telemetry fields) in `packages/core/src/ring-spec.ts`, `packages/core/src/messages.ts`, and `packages/core/src/index.ts`.
- Documented the physics and `?spin=` address parameter in `docs/design/01-physics-and-scale.md` and `docs/design/07-world-addresses.md`.

### 2. `@arcward/address` & `@arcward/ringspec`
- Added `?spin=` URL parameter parsing and formatting in `packages/address/src/address.ts` and `packages/address/src/address.test.ts`.
- Updated `packages/ringspec/src/generate.ts` and `packages/ringspec/src/ringspec.test.ts` to apply clamped `spinMps` overrides in canonical order while preserving the underlying geological terrain baseline.

### 3. `@arcward/sim`
- Added `SpinState`, `setSpin`, and chained phase tracking (`activeSpinRing` via `prev` chain) in `packages/sim/src/core/types.ts`, `packages/sim/src/core/world.ts`, and `packages/sim/src/index.ts`.
- Wired `setSpin` handling and `spinMps` / `gravityG` / `effectiveG` view telemetry in `packages/sim/src/worker.ts`.
- Implemented rotating-frame airborne integration in `packages/sim/src/player/capsule.ts` and `packages/sim/src/player/system.ts` (`SpinFrame` RK2 integration covering centrifugal gravity $g = v^2 / (R g_0)$, linear altitude drop-off $r_{\text{eff}} = R - h$, Coriolis deflection $a_s = 2 \omega v_h + v_s v_h / r_{\text{eff}}$, Eötvös tangential cancellation $v_\theta = \omega r_{\text{eff}} + v_s$, true `0 g` linear coast, and axis clearance cap $\max(2, R - 2)$), plus altitude `effectiveG` in `packages/sim/src/fly/system.ts`.
- Updated `packages/sim/src/craft/{physics,state,system}.ts`, `packages/sim/src/thermals/system.ts`, `packages/sim/src/transit/{kinematics,state}.ts`, and `packages/sim/src/system-space/{orbit,state,system}.ts` with `activeSpinRing` resolution, `isZeroSpinRing` guards preventing `rotS = 1` fallback spin when `spinMps === 0`, `0 g` WASM bypasses, and continuous orbital flight across live spin adjustments.
- Added `packages/sim/src/player/spin-gravity.test.ts` (7 tests) verifying quadratic `g`, `0 g` coast + 20 s spin-up chord capture, Coriolis deflection, Eötvös spinward/anti-spinward cancellation, altitude falloff, chained orbital phase continuity, worker `setSpin`, craft, and system-space.

### 4. `@arcward/render`
- Added `spinRing?: RingSpec` and `spinPhaseOffsetRad?: number` on `HifiFrameContext` in `packages/render/src/frame/hifi-hooks.ts`, keeping immutable `ctx.ring` on terrain/tree/groundcover passes so live spin adjustments trigger zero geometry or ground-cache rebuilds.
- Extended `packages/render/src/sky/geometry.ts`, `packages/render/src/sky/pass.ts`, and `packages/render/src/atmosphere-hifi/hifi-sky-pass.ts` with `spinPhaseOffsetRad` and `spinRing` support for continuous starfield & orbital sun phase.
- Added `isZeroSpinRing` smooth `0.1` lower bound in `packages/render/src/atmosphere-hifi/model.ts` and expanded `#lastStaticKey` in `packages/render/src/atmosphere-hifi/pass.ts` (`rayScaleHeightM` rebuild check).
- Implemented `Renderer.setSpin(spinMps)` in `packages/render/src/frame/renderer.ts` and worker coalescing/eviction in `packages/render/src/worker.ts`.
- Extended `packages/render/src/sky/cylinders.test.ts` covering continuous inertial phase and atmosphere scale height scaling.

### 5. `@arcward/ui` & `apps/web`
- Extended `UiRing` and `UiApi` (`packages/ui/src/types.ts`) and formatters (`formatSpinSpeed`, `formatRpm` in `packages/ui/src/format.ts` and `format.test.ts`).
- Added the compact `Spin` toggle button in `packages/ui/src/panels/ring-picker/panel.ts` opening a collapsible `Spin and gravity` drawer (`0..4 g` range slider, `0 g` / `0.17 g` / `0.5 g` / `1 g` / `2 g` / `Reset` presets, and `Rim speed`, `Spin rate`, `Period`, `Rim g`, `Local g` readouts), `Escape` focus restore, and preservation of `overrides.spinMps` in `shellApplyBtn`.
- Added `setSpin` spy recording in `packages/ui/src/testing.ts`, unit tests in `packages/ui/src/panels/ring-picker/spin.test.ts`, and Chromium browser test coverage in `packages/ui/src/panels/ring-picker/panel.browser.test.ts`.
- Exposed `App.spin`, `setSpin`, and `onSpinChange` in `apps/web/src/app.ts` with `?spin=` initial boot/swap forwarding to render & sim workers and URL history sync; wired UI bridge & live `view` telemetry in `apps/web/src/flags/ui-onboarding-and-privacy.ts`; guarded zero-spin starfield rotation in `apps/web/src/system-space/boot.ts`; and added tests in `apps/web/src/app.test.ts` and `apps/web/src/cylinders.test.ts`.

## Verification

- **Formatting, lint, and repo checks:**
  - `pnpm run format` -> `Formatted 2288 files in 3s. No fixes applied.`
  - `pnpm run lint` -> `Checked 2338 files in 8s. No fixes applied.`
  - `node tools/check/src/cli.ts` -> `repo checks passed: layers, imports, determinism, task files, wgsl, lockfile, decisions, models, perf-now, exports, wasm-budget, no-innerhtml`
- **Typechecks & production build:**
  - `pnpm --filter @arcward/{core,address,ringspec,sim,render,ui,web} run typecheck` -> all 7 passed.
  - `pnpm --filter @arcward/web run build` -> Vite build passed (`790 modules transformed`, `7.04s`).
- **Node test suites (`vitest run`):**
  - `@arcward/core`: `15` passed files, `115` passed tests.
  - `@arcward/address`: `5` passed files, `93` passed tests.
  - `@arcward/ringspec`: `4` passed files, `35` passed tests.
  - `@arcward/sim` (`--project node`): `48` passed | `1` skipped (`src/water/capture.test.ts`) (`49` files), `392` passed | `1` skipped (`393` tests).
  - `@arcward/render` (`--project node`): `151` passed (`151` files), `972` passed (`972` tests).
  - `@arcward/ui` (`--project node`): `52` passed (`52` files), `178` passed (`178` tests).
  - `@arcward/web` (`--project node`): `128` passed (`128` files), `621` passed (`621` tests).
- **Chromium browser test suites (`vitest run --project chromium-isolated`):**
  - `@arcward/render`:
    - `src/sky/pass.browser.test.ts` (`10`) + `src/atmosphere-hifi/pass.browser.test.ts` (`8`) -> `2` passed files, `18` passed tests (`82.85s`).
    - `src/wgsl/wgsl-compile.browser.test.ts` (`1`) + `src/frame/renderer.browser.test.ts` (`9`) -> `2` passed files, `10` passed tests (`6.68s`).
  - `@arcward/ui`:
    - `src/panels/ring-picker/panel.browser.test.ts` (`10`), `src/a11y.browser.test.ts` (`6`), `src/layout-overlap.browser.test.ts` (`4`), `src/mobile-layout.browser.test.ts` (`19`) -> `4` passed files, `39` passed tests (`6.69s`).
  - `@arcward/web`:
    - `src/flags/ui-onboarding-and-privacy.browser.test.ts` (`10`) + `src/flags/instant-class-switch.browser.test.ts` (`2`) -> `2` passed files, `12` passed tests (`23.55s`).
