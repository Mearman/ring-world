---
id: cylinder-light-sources-shader
title: "Closed cylinders lit by their own light sources in the sky passes"
milestone: M6
wave: 6
package: packages/render
owns:
  - packages/render/src/sky/cylinder-sources.ts
  - packages/render/src/sky/cylinder-sources.test.ts
  - packages/render/src/sky/cylinder-sources.browser.test.ts
  - packages/render/src/sky/cylinder-sources-wgsl.browser.test.ts
  - packages/render/src/sky/pass.ts           # packing, pipeline variants, render-flags hook only
  - packages/render/src/sky/sky.wgsl          # SKY_CYL_SOURCES branch and lamp line only
  - packages/render/src/sky/oneill.ts         # cylinderDayClock phase units only
  - packages/render/src/sky/oneill.test.ts    # cylinderDayClock tests only
  - packages/render/src/atmosphere-hifi/hifi-sky-pass.ts   # as sky/pass.ts
  - packages/render/src/atmosphere-hifi/hifi-sky.wgsl      # HSKY_CYL_SOURCES branch and lamp line only
  - packages/render/src/frame/renderer.ts     # additive setRenderFlags hook only
  - packages/render/src/index.ts              # additive exports only
  - apps/web/src/flags/cylinder-light-sources.ts
  - apps/web/src/flags/cylinder-light-sources.test.ts
  - README.md                                 # generated flags table row only
  - tools/bench/gpu-checks/cylinder-light-sources-shader.ts
depends_on: [contract-cylinder-light-sources]
critical_path: false
size: M
design: [02-star-and-day-night.md, 33-visual-target.md, 34-rendering-pipeline.md, 36-oneill-cylinders.md]
---

## Goal

Every ring and cylinder scenario is lit in the render path by its own physical sources (decisions `2026-12-10-cylinder-light-sources` and `2026-12-11-cylinder-light-scenario-sources`), behind `?flags=cylinder-light-sources`, with a hero and a laptop setting. The open ring keeps its light scheme. Island Three, the three-strip preset and the topopolis (continuous land) are lit by an axial lamp; the banded Island Three by the star through its window strips via mirrors. Both sky passes take part: `HifiSkyPass` (the default page, `atmo-hifi`) and the M1 `SkyPass` (`?flags=no-atmo-hifi`).

## Consumes

- `RingSpec.lightSources`, `CylinderLightSource`, `SunThroughWindows`, `AxialLine` from `@arcward/core`.
- `windowMirrorState`, `sunThroughWindowsIrradiance`, `axialLineIrradiance` and `cylinderSourcesWgsl` from `@arcward/light`.
- `buildOneillCylinderRingSpec`, `cylinderDayClock` and `isCappedCylinder` from `packages/render/src/sky/oneill.ts`.

## Produces

- `packages/render/src/sky/cylinder-sources.ts`: `CYLINDER_LIGHT_SOURCES_FLAG`, `packCylinderSourceUniforms(sources, radiusM, timeS, out, offset)` (three `vec4` rows, at most one window and one lamp source), `cylinderSkyLightAt(...)` (the CPU mapping), `cylinderSourcesModeFor(enabled, ring, quality)` and `CYLINDER_SOURCES_SKY_WGSL` (`cylSkySurfaceLight`, `cylLampLevel`, `cylLampTube`).
- Pipeline override `SKY_CYL_SOURCES` in `sky.wgsl` and `HSKY_CYL_SOURCES` in `hifi-sky.wgsl`: `0` the ring's scheme, `1` hero, `2` laptop.
- `Renderer` calls `setRenderFlags(flags)` on any mounted pass that has it.
- Page flag `cylinder-light-sources` (`apps/web/src/flags/cylinder-light-sources.ts`), off by default.

## Steps

1. Tests first: packing layout, the cap and its `obs.error`, mode selection by flag, ring and quality, and the CPU mapping against the light package's model (`cylinder-sources.test.ts`); `cylinderDayClock` reading the scheme phase in radians (`oneill.test.ts`).
2. Pack the sources into both sky passes' uniforms after the existing rows; scheme-lit pipelines upload the same bytes as before.
3. Branch the surface light of both shaders on the override; draw the axial lamp as a line on the spin axis; override the camera-local light on the CPU from the same mapping.
4. Hand the flag to the passes through the Renderer; register the page flag.
5. Parity: the packed-uniform path in WGSL against `cylinderSkyLightAt`, both tiers (`cylinder-sources-wgsl.browser.test.ts`).
6. The real-GPU check definition.

## Definition of done

- With the flag off, or on an open ring, every sky output is bit-identical (`src/sky/__golden__` unchanged, `cylinder-sources.browser.test.ts` compares frames exactly).
- With the flag on, the banded preset's arch follows its mirrors (day differs from the scheme, night is dark) and the lamp presets follow the lamp cycle, in both sky passes; hero and laptop agree within the parity tolerance.
- Laptop tier: constant per-pixel work for the window strips (nearest landing patch); hero tier: the strip loop. Sky row budget from design 34: 0.5 ms laptop, 0.6 ms hero.
- `pnpm check` passes.

## Needs a real GPU

The agent's own checks are the tests, the software-rendered goldens and parity kernels, and CPU time; numbers from software rendering are never reported as performance. The items below run with `pnpm bench --gpu-check cylinder-light-sources-shader` on Paul's computer, results committed to the pull request, which carries the `needs-gpu-check` label until then (decision `2026-12-08-rr4-real-gpu-checks`):

Full-resolution before and after screenshots (flag off, flag on) of the open ring's reference views and of the axis-line base ring at day, dusk and night, and of Island Three, banded Island Three, the three-strip preset and the topopolis at day, dusk and night; sky pass GPU time (`gpu.hifi-sky`, and `gpu.sky` with `?flags=no-atmo-hifi`) on the hero and laptop tiers with the flag on.

## Out of scope

- Terrain, trees, water and other lit passes still take their light from `frame.light` (the ring's scheme); lighting them from the sources needs the sources in the shared light block (a `packages/light` and `packages/core` change).
- The star disc and the scheme's own light source (for an artificial base ring, its axis-line hoop) are still drawn from the scheme.
- Separate lamps for the three strips of the three-strip preset (decision `2026-12-11-cylinder-light-scenario-sources`).
