# 2026-12-11: real GPU check — `cylinder-light-sources-shader`

- **Commit:** `947289bb793f`
- **Adapter:** apple · metal-3
- **GPU timestamp queries:** supported
- **Platform:** `darwin-arm64` · **Chrome:** `159.0.8154.6`
- **JSON summary:** `2026-12-11-cylinder-light-sources-shader.json`

## Task checklist ("Needs a real GPU")

The agent's own checks are the tests, the software-rendered goldens and parity kernels, and CPU time; numbers from software rendering are never reported as performance. The items below run with `pnpm bench --gpu-check cylinder-light-sources-shader` on Paul's computer, results committed to the pull request, which carries the `needs-gpu-check` label until then (decision `2026-12-08-rr4-real-gpu-checks`):

Full-resolution before and after screenshots (flag off, flag on) of the open ring's reference views and of the axis-line base ring at day, dusk and night, and of Island Three, banded Island Three, the three-strip preset and the topopolis at day, dusk and night, including ground views (terrain, trees, water under the frame light from the sources); sky pass GPU time (`gpu.hifi-sky`, and `gpu.sky` with `?flags=no-atmo-hifi`) on the hero and laptop tiers with the flag on.

## Frame-time and per-pass GPU histograms

| Scene | Group | Metric | n | p50 (ms) | p95 (ms) | p99 (ms) | max (ms) | Budget |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| `cylinder-sources-banded-hero` | thread | `gpu.frame` | 142 | 2.82 | 4.59 | 5.09 | 5.15 | — |
| `cylinder-sources-banded-hero` | thread | `main.loaf` | 1 | 380.17 | 392.82 | 392.82 | 392.82 | — |
| `cylinder-sources-banded-hero` | thread | `render.frame` | 569 | 1.38 | 2.58 | 4.91 | 15.11 | — |
| `cylinder-sources-banded-hero` | thread | `render.interval` | 568 | 17.22 | 17.86 | 35.12 | 366.65 | — |
| `cylinder-sources-banded-hero` | thread | `sim.tick` | 600 | 0.03 | 0.06 | 0.13 | 2.18 | — |
| `cylinder-sources-banded-hero` | thread | `ui.update` | 20 | 0.26 | 3.94 | 4.05 | 4.05 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.ambient` | 129 | 0.08 | 0.12 | 0.12 | 0.12 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.atmo-hifi-apply` | 129 | 1.22 | 2.29 | 2.60 | 2.60 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.atmosphere-hifi` | 129 | 0.05 | 0.13 | 0.19 | 0.19 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.axial-beams` | 127 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.building` | 129 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.clouds` | 129 | 0.29 | 0.58 | 0.60 | 0.60 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.contact-shadows` | 129 | 0.07 | 0.11 | 0.11 | 0.11 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.craft` | 129 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.cylinder-cityglow` | 127 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.digging` | 129 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.endcap-veil` | 127 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.groundcover` | 129 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.habitat-lights` | 127 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.hifi-sky` | 129 | 0.00 | 0.05 | 0.30 | 0.30 | 0.5 ms (PASS) |
| `cylinder-sources-banded-hero` | pass | `gpu.horizon-skirt` | 129 | 0.42 | 0.81 | 0.86 | 0.86 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.micro-life` | 129 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.oneill-mirror-glint` | 127 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.post` | 129 | 0.14 | 0.24 | 0.24 | 0.24 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.prepass` | 129 | 0.12 | 0.35 | 0.36 | 0.36 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.reflections` | 129 | 0.03 | 0.07 | 0.08 | 0.08 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.resolve` | 129 | 0.35 | 0.66 | 0.71 | 0.72 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.scene-copy` | 129 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.shadows` | 129 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.sky-delighters` | 129 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.surfaces` | 129 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.tonemap` | 13 | 0.10 | 0.18 | 0.18 | 0.18 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.trees` | 129 | 0.05 | 0.12 | 0.15 | 0.16 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.world-markings` | 129 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `render.encode` | 569 | 1.22 | 2.38 | 4.91 | 14.53 | — |
| `cylinder-sources-banded-hero` | pass | `render.read` | 569 | 0.03 | 0.05 | 0.05 | 0.14 | — |
| `cylinder-sources-banded-hero` | pass | `render.submit` | 569 | 0.03 | 0.05 | 0.07 | 0.80 | — |
| `cylinder-sources-banded-hero` | pass | `render.uniforms` | 569 | 0.09 | 0.17 | 0.52 | 1.38 | — |
| `cylinder-sources-banded-laptop` | thread | `gpu.frame` | 145 | 2.19 | 3.42 | 3.68 | 3.68 | — |
| `cylinder-sources-banded-laptop` | thread | `main.loaf` | 1 | 274.05 | 274.05 | 274.05 | 274.05 | — |
| `cylinder-sources-banded-laptop` | thread | `render.frame` | 581 | 0.93 | 1.66 | 3.31 | 13.47 | — |
| `cylinder-sources-banded-laptop` | thread | `render.interval` | 579 | 17.22 | 17.84 | 33.49 | 266.65 | — |
| `cylinder-sources-banded-laptop` | thread | `sim.tick` | 600 | 0.03 | 0.06 | 0.25 | 1.07 | — |
| `cylinder-sources-banded-laptop` | thread | `ui.update` | 20 | 0.33 | 4.22 | 4.22 | 4.22 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.ambient` | 139 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.atmo-hifi-apply` | 139 | 0.75 | 1.35 | 1.35 | 1.35 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.atmosphere-hifi` | 139 | 0.04 | 0.14 | 0.15 | 0.15 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.axial-beams` | 137 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.building` | 139 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.clouds` | 139 | 0.18 | 0.29 | 0.31 | 0.31 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.contact-shadows` | 139 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.craft` | 139 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.cylinder-cityglow` | 137 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.digging` | 139 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.endcap-veil` | 137 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.groundcover` | 139 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.habitat-lights` | 137 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.hifi-sky` | 139 | 0.00 | 0.05 | 0.41 | 0.43 | 0.5 ms (PASS) |
| `cylinder-sources-banded-laptop` | pass | `gpu.horizon-skirt` | 139 | 0.25 | 0.42 | 0.42 | 0.42 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.micro-life` | 139 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.oneill-mirror-glint` | 137 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.post` | 139 | 0.14 | 0.25 | 0.30 | 0.32 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.prepass` | 139 | 0.05 | 0.08 | 0.16 | 0.16 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.reflections` | 139 | 0.03 | 0.33 | 0.42 | 0.42 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.resolve` | 139 | 0.37 | 0.69 | 0.82 | 0.82 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.scene-copy` | 139 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.shadows` | 139 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.sky-delighters` | 139 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.surfaces` | 139 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.tonemap` | 6 | 0.05 | 0.11 | 0.11 | 0.11 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.trees` | 139 | 0.05 | 0.12 | 0.18 | 0.18 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.world-markings` | 139 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `render.encode` | 581 | 0.78 | 1.34 | 3.06 | 12.93 | — |
| `cylinder-sources-banded-laptop` | pass | `render.read` | 581 | 0.03 | 0.05 | 0.05 | 0.13 | — |
| `cylinder-sources-banded-laptop` | pass | `render.submit` | 581 | 0.03 | 0.05 | 0.28 | 0.80 | — |
| `cylinder-sources-banded-laptop` | pass | `render.uniforms` | 581 | 0.10 | 0.22 | 0.52 | 1.32 | — |
| `cylinder-sources-lamp-hero` | thread | `gpu.frame` | 143 | 2.27 | 3.95 | 4.08 | 4.09 | — |
| `cylinder-sources-lamp-hero` | thread | `main.loaf` | 1 | 325.67 | 330.46 | 330.46 | 330.46 | — |
| `cylinder-sources-lamp-hero` | thread | `render.frame` | 576 | 1.79 | 2.55 | 4.32 | 15.50 | — |
| `cylinder-sources-lamp-hero` | thread | `render.interval` | 575 | 16.67 | 17.85 | 34.94 | 316.65 | — |
| `cylinder-sources-lamp-hero` | thread | `sim.tick` | 660 | 0.03 | 0.06 | 0.18 | 0.88 | — |
| `cylinder-sources-lamp-hero` | thread | `ui.update` | 22 | 0.16 | 3.36 | 3.36 | 3.36 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.ambient` | 138 | 0.08 | 0.12 | 0.12 | 0.12 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.atmo-hifi-apply` | 138 | 0.60 | 1.16 | 1.16 | 1.16 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.atmosphere-hifi` | 138 | 0.04 | 0.09 | 0.11 | 0.12 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.axial-beams` | 136 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.building` | 138 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.clouds` | 138 | 0.46 | 0.83 | 0.88 | 0.88 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.contact-shadows` | 138 | 0.07 | 0.11 | 0.11 | 0.11 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.craft` | 138 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.cylinder-cityglow` | 136 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.digging` | 138 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.endcap-veil` | 136 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.groundcover` | 138 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.habitat-lights` | 136 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.hifi-sky` | 138 | 0.00 | 0.05 | 0.83 | 0.83 | 0.5 ms (PASS) |
| `cylinder-sources-lamp-hero` | pass | `gpu.horizon-skirt` | 138 | 0.35 | 0.65 | 0.66 | 0.66 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.micro-life` | 138 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.oneill-mirror-glint` | 136 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.post` | 138 | 0.14 | 0.25 | 0.26 | 0.27 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.prepass` | 138 | 0.08 | 0.16 | 0.18 | 0.18 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.reflections` | 138 | 0.00 | 0.05 | 0.09 | 0.09 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.resolve` | 138 | 0.35 | 0.67 | 0.68 | 0.68 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.scene-copy` | 138 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.shadows` | 138 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.sky-delighters` | 138 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.surfaces` | 138 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.tonemap` | 5 | 0.07 | 0.15 | 0.15 | 0.15 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.trees` | 138 | 0.05 | 0.13 | 0.14 | 0.14 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.world-markings` | 138 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `render.encode` | 576 | 1.66 | 2.41 | 4.00 | 14.96 | — |
| `cylinder-sources-lamp-hero` | pass | `render.read` | 576 | 0.03 | 0.05 | 0.05 | 0.20 | — |
| `cylinder-sources-lamp-hero` | pass | `render.submit` | 576 | 0.03 | 0.05 | 0.06 | 0.15 | — |
| `cylinder-sources-lamp-hero` | pass | `render.uniforms` | 576 | 0.09 | 0.19 | 0.44 | 1.30 | — |
| `cylinder-sources-lamp-laptop` | thread | `gpu.frame` | 145 | 1.31 | 2.52 | 2.56 | 2.56 | — |
| `cylinder-sources-lamp-laptop` | thread | `main.loaf` | 1 | 273.44 | 273.44 | 273.44 | 273.44 | — |
| `cylinder-sources-lamp-laptop` | thread | `render.frame` | 582 | 0.94 | 1.99 | 4.51 | 11.31 | — |
| `cylinder-sources-lamp-laptop` | thread | `render.interval` | 580 | 16.67 | 17.84 | 34.27 | 249.99 | — |
| `cylinder-sources-lamp-laptop` | thread | `sim.tick` | 600 | 0.03 | 0.05 | 0.32 | 1.47 | — |
| `cylinder-sources-lamp-laptop` | thread | `ui.update` | 20 | 0.28 | 3.94 | 4.05 | 4.05 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.ambient` | 140 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.atmo-hifi-apply` | 140 | 0.32 | 0.71 | 0.71 | 0.71 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.atmosphere-hifi` | 140 | 0.04 | 0.06 | 0.06 | 0.06 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.axial-beams` | 138 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.building` | 140 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.clouds` | 140 | 0.20 | 0.37 | 0.39 | 0.39 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.contact-shadows` | 140 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.craft` | 140 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.cylinder-cityglow` | 138 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.digging` | 140 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.endcap-veil` | 138 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.groundcover` | 140 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.habitat-lights` | 138 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.hifi-sky` | 140 | 0.00 | 0.00 | 0.00 | 0.00 | 0.5 ms (PASS) |
| `cylinder-sources-lamp-laptop` | pass | `gpu.horizon-skirt` | 140 | 0.19 | 0.39 | 0.39 | 0.40 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.micro-life` | 140 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.oneill-mirror-glint` | 138 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.post` | 140 | 0.12 | 0.25 | 0.32 | 0.32 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.prepass` | 140 | 0.04 | 0.09 | 0.16 | 0.17 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.reflections` | 140 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.resolve` | 140 | 0.29 | 0.68 | 0.68 | 0.68 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.scene-copy` | 140 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.shadows` | 140 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.sky-delighters` | 140 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.surfaces` | 140 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.tonemap` | 5 | 0.11 | 0.11 | 0.11 | 0.11 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.trees` | 140 | 0.04 | 0.13 | 0.18 | 0.18 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.world-markings` | 140 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `render.encode` | 582 | 0.80 | 1.66 | 3.86 | 10.80 | — |
| `cylinder-sources-lamp-laptop` | pass | `render.read` | 582 | 0.03 | 0.05 | 0.05 | 0.12 | — |
| `cylinder-sources-lamp-laptop` | pass | `render.submit` | 582 | 0.03 | 0.05 | 0.12 | 0.98 | — |
| `cylinder-sources-lamp-laptop` | pass | `render.uniforms` | 582 | 0.09 | 0.20 | 0.49 | 1.20 | — |
| `cylinder-sources-banded-hero-m1` | thread | `gpu.frame` | 142 | 2.67 | 4.90 | 5.05 | 5.05 | — |
| `cylinder-sources-banded-hero-m1` | thread | `main.loaf` | 1 | 322.04 | 322.04 | 322.04 | 322.04 | — |
| `cylinder-sources-banded-hero-m1` | thread | `render.frame` | 570 | 1.96 | 2.48 | 5.28 | 14.22 | — |
| `cylinder-sources-banded-hero-m1` | thread | `render.interval` | 569 | 17.23 | 17.86 | 34.86 | 316.65 | — |
| `cylinder-sources-banded-hero-m1` | thread | `sim.tick` | 600 | 0.03 | 0.05 | 0.09 | 0.92 | — |
| `cylinder-sources-banded-hero-m1` | thread | `ui.update` | 20 | 0.24 | 7.91 | 8.05 | 8.05 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.ambient` | 134 | 0.07 | 0.12 | 0.12 | 0.12 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.atmosphere` | 134 | 1.14 | 2.17 | 2.26 | 2.26 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.axial-beams` | 131 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.building` | 134 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.clouds` | 134 | 0.27 | 0.56 | 0.61 | 0.61 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.contact-shadows` | 134 | 0.07 | 0.10 | 0.11 | 0.11 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.craft` | 134 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.cylinder-cityglow` | 131 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.digging` | 134 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.endcap-veil` | 131 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.groundcover` | 134 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.habitat-lights` | 131 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.horizon-skirt` | 134 | 0.42 | 0.85 | 0.89 | 0.89 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.micro-life` | 134 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.oneill-mirror-glint` | 131 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.post` | 134 | 0.14 | 0.25 | 0.30 | 0.30 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.prepass` | 134 | 0.11 | 0.32 | 0.36 | 0.36 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.reflections` | 134 | 0.05 | 0.17 | 0.22 | 0.23 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.resolve` | 134 | 0.35 | 0.68 | 0.71 | 0.72 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.scene-copy` | 134 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.shadows` | 134 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.sky` | 134 | 0.00 | 0.05 | 0.19 | 0.19 | 0.5 ms (PASS) |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.sky-delighters` | 134 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.surfaces` | 134 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.tonemap` | 8 | 0.11 | 0.11 | 0.11 | 0.11 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.trees` | 134 | 0.05 | 0.13 | 0.19 | 0.20 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.world-markings` | 134 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `render.encode` | 570 | 1.86 | 2.33 | 5.28 | 13.13 | — |
| `cylinder-sources-banded-hero-m1` | pass | `render.read` | 570 | 0.03 | 0.05 | 0.05 | 0.17 | — |
| `cylinder-sources-banded-hero-m1` | pass | `render.submit` | 570 | 0.03 | 0.05 | 0.06 | 0.16 | — |
| `cylinder-sources-banded-hero-m1` | pass | `render.uniforms` | 570 | 0.09 | 0.19 | 0.36 | 1.28 | — |
| `cylinder-sources-banded-laptop-m1` | thread | `gpu.frame` | 145 | 1.63 | 2.95 | 3.02 | 3.02 | — |
| `cylinder-sources-banded-laptop-m1` | thread | `main.loaf` | 1 | 250.10 | 250.10 | 250.10 | 250.10 | — |
| `cylinder-sources-banded-laptop-m1` | thread | `render.frame` | 583 | 0.89 | 1.33 | 3.57 | 11.44 | — |
| `cylinder-sources-banded-laptop-m1` | thread | `render.interval` | 581 | 16.67 | 17.84 | 33.47 | 249.99 | — |
| `cylinder-sources-banded-laptop-m1` | thread | `sim.tick` | 600 | 0.03 | 0.05 | 0.11 | 0.87 | — |
| `cylinder-sources-banded-laptop-m1` | thread | `ui.update` | 20 | 0.17 | 3.38 | 3.49 | 3.50 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.ambient` | 141 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.atmosphere` | 141 | 0.68 | 1.27 | 1.30 | 1.30 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.axial-beams` | 139 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.building` | 141 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.clouds` | 141 | 0.15 | 0.29 | 0.30 | 0.30 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.contact-shadows` | 141 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.craft` | 141 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.cylinder-cityglow` | 139 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.digging` | 141 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.endcap-veil` | 139 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.groundcover` | 141 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.habitat-lights` | 139 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.horizon-skirt` | 141 | 0.20 | 0.42 | 0.61 | 0.64 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.micro-life` | 141 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.oneill-mirror-glint` | 139 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.post` | 141 | 0.14 | 0.25 | 0.32 | 0.32 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.prepass` | 141 | 0.04 | 0.09 | 0.52 | 0.53 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.reflections` | 141 | 0.03 | 0.05 | 0.18 | 0.18 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.resolve` | 141 | 0.35 | 0.69 | 0.73 | 0.73 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.scene-copy` | 141 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.shadows` | 141 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.sky` | 141 | 0.00 | 0.05 | 0.45 | 0.47 | 0.5 ms (PASS) |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.sky-delighters` | 141 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.surfaces` | 141 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.tonemap` | 4 | 0.07 | 0.11 | 0.11 | 0.11 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.trees` | 141 | 0.04 | 0.21 | 0.52 | 0.55 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.world-markings` | 141 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `render.encode` | 583 | 0.75 | 1.09 | 3.06 | 10.58 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `render.read` | 583 | 0.03 | 0.05 | 0.05 | 0.14 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `render.submit` | 583 | 0.03 | 0.05 | 0.06 | 0.08 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `render.uniforms` | 583 | 0.10 | 0.16 | 0.41 | 1.20 | — |

## Full-resolution screenshots

### open-ref-first-light-off — Open ring reference view ref-first-light: Reference view: open edge, star low behind you, arch climbing out of the haze., flag off (before)

![open-ref-first-light-off](2026-12-11-cylinder-light-sources-shader/open-ref-first-light-off.jpg)

### open-ref-first-light-on — Open ring reference view ref-first-light: Reference view: open edge, star low behind you, arch climbing out of the haze., flag on (after)

![open-ref-first-light-on](2026-12-11-cylinder-light-sources-shader/open-ref-first-light-on.jpg)

### open-ref-from-the-ridge-off — Open ring reference view ref-from-the-ridge: Reference view: ~1 km up over a valley and water, distant ridges fading to blue., flag off (before)

![open-ref-from-the-ridge-off](2026-12-11-cylinder-light-sources-shader/open-ref-from-the-ridge-off.jpg)

### open-ref-from-the-ridge-on — Open ring reference view ref-from-the-ridge: Reference view: ~1 km up over a valley and water, distant ridges fading to blue., flag on (after)

![open-ref-from-the-ridge-on](2026-12-11-cylinder-light-sources-shader/open-ref-from-the-ridge-on.jpg)

### open-ref-high-day-off — Open ring reference view ref-high-day: Reference view: noon on open downs, cumulus decks and cloud shadows crossing the land., flag off (before)

![open-ref-high-day-off](2026-12-11-cylinder-light-sources-shader/open-ref-high-day-off.jpg)

### open-ref-high-day-on — Open ring reference view ref-high-day: Reference view: noon on open downs, cumulus decks and cloud shadows crossing the land., flag on (after)

![open-ref-high-day-on](2026-12-11-cylinder-light-sources-shader/open-ref-high-day-on.jpg)

### open-ref-into-the-ground-off — Open ring reference view ref-into-the-ground: Reference view: valley approach facing a steep rocky mountain wall with digging active., flag off (before)

![open-ref-into-the-ground-off](2026-12-11-cylinder-light-sources-shader/open-ref-into-the-ground-off.jpg)

### open-ref-into-the-ground-on — Open ring reference view ref-into-the-ground: Reference view: valley approach facing a steep rocky mountain wall with digging active., flag on (after)

![open-ref-into-the-ground-on](2026-12-11-cylinder-light-sources-shader/open-ref-into-the-ground-on.jpg)

### open-ref-into-the-star-off — Open ring reference view ref-into-the-star: Reference view: same place turned round, backlit ground/hills, star low ahead., flag off (before)

![open-ref-into-the-star-off](2026-12-11-cylinder-light-sources-shader/open-ref-into-the-star-off.jpg)

### open-ref-into-the-star-on — Open ring reference view ref-into-the-star: Reference view: same place turned round, backlit ground/hills, star low ahead., flag on (after)

![open-ref-into-the-star-on](2026-12-11-cylinder-light-sources-shader/open-ref-into-the-star-on.jpg)

### open-ref-long-dusk-off — Open ring reference view ref-long-dusk: Reference view: the land in dusk shadow while the arch remains lit overhead., flag off (before)

![open-ref-long-dusk-off](2026-12-11-cylinder-light-sources-shader/open-ref-long-dusk-off.jpg)

### open-ref-long-dusk-on — Open ring reference view ref-long-dusk: Reference view: the land in dusk shadow while the arch remains lit overhead., flag on (after)

![open-ref-long-dusk-on](2026-12-11-cylinder-light-sources-shader/open-ref-long-dusk-on.jpg)

### open-ref-under-the-plate-off — Open ring reference view ref-under-the-plate: Reference view: great ring with the shadow-plate edge moving across the land., flag off (before)

![open-ref-under-the-plate-off](2026-12-11-cylinder-light-sources-shader/open-ref-under-the-plate-off.jpg)

### open-ref-under-the-plate-on — Open ring reference view ref-under-the-plate: Reference view: great ring with the shadow-plate edge moving across the land., flag on (after)

![open-ref-under-the-plate-on](2026-12-11-cylinder-light-sources-shader/open-ref-under-the-plate-on.jpg)

### open-axis-line-day-off — Open base ring (axis-line) at day, t=0.5, flag off (before)

![open-axis-line-day-off](2026-12-11-cylinder-light-sources-shader/open-axis-line-day-off.jpg)

### open-axis-line-day-on — Open base ring (axis-line) at day, t=0.5, flag on (after)

![open-axis-line-day-on](2026-12-11-cylinder-light-sources-shader/open-axis-line-day-on.jpg)

### open-axis-line-dusk-off — Open base ring (axis-line) at dusk, t=0.75, flag off (before)

![open-axis-line-dusk-off](2026-12-11-cylinder-light-sources-shader/open-axis-line-dusk-off.jpg)

### open-axis-line-dusk-on — Open base ring (axis-line) at dusk, t=0.75, flag on (after)

![open-axis-line-dusk-on](2026-12-11-cylinder-light-sources-shader/open-axis-line-dusk-on.jpg)

### open-axis-line-night-off — Open base ring (axis-line) at night, t=0, flag off (before)

![open-axis-line-night-off](2026-12-11-cylinder-light-sources-shader/open-axis-line-night-off.jpg)

### open-axis-line-night-on — Open base ring (axis-line) at night, t=0, flag on (after)

![open-axis-line-night-on](2026-12-11-cylinder-light-sources-shader/open-axis-line-night-on.jpg)

### island-three-day-off — Island Three, continuous land at day, t=0.5 (lamp at full output), flag off (before)

![island-three-day-off](2026-12-11-cylinder-light-sources-shader/island-three-day-off.jpg)

### island-three-day-on — Island Three, continuous land at day, t=0.5 (lamp at full output), flag on (after)

![island-three-day-on](2026-12-11-cylinder-light-sources-shader/island-three-day-on.jpg)

### island-three-dusk-off — Island Three, continuous land at dusk, t=0.28 (lamp rising, about 45%), flag off (before)

![island-three-dusk-off](2026-12-11-cylinder-light-sources-shader/island-three-dusk-off.jpg)

### island-three-dusk-on — Island Three, continuous land at dusk, t=0.28 (lamp rising, about 45%), flag on (after)

![island-three-dusk-on](2026-12-11-cylinder-light-sources-shader/island-three-dusk-on.jpg)

### island-three-night-off — Island Three, continuous land at night, t=0.9 (lamp off), flag off (before)

![island-three-night-off](2026-12-11-cylinder-light-sources-shader/island-three-night-off.jpg)

### island-three-night-on — Island Three, continuous land at night, t=0.9 (lamp off), flag on (after)

![island-three-night-on](2026-12-11-cylinder-light-sources-shader/island-three-night-on.jpg)

### island-three-banded-day-off — Island Three, three window strips at day, t=0.5 (mirrors open, beams square on), flag off (before)

![island-three-banded-day-off](2026-12-11-cylinder-light-sources-shader/island-three-banded-day-off.jpg)

### island-three-banded-day-on — Island Three, three window strips at day, t=0.5 (mirrors open, beams square on), flag on (after)

![island-three-banded-day-on](2026-12-11-cylinder-light-sources-shader/island-three-banded-day-on.jpg)

### island-three-banded-dusk-off — Island Three, three window strips at dusk, t=0.72 (mirrors closing at full tilt), flag off (before)

![island-three-banded-dusk-off](2026-12-11-cylinder-light-sources-shader/island-three-banded-dusk-off.jpg)

### island-three-banded-dusk-on — Island Three, three window strips at dusk, t=0.72 (mirrors closing at full tilt), flag on (after)

![island-three-banded-dusk-on](2026-12-11-cylinder-light-sources-shader/island-three-banded-dusk-on.jpg)

### island-three-banded-night-off — Island Three, three window strips at night, t=0.9 (mirrors shut), flag off (before)

![island-three-banded-night-off](2026-12-11-cylinder-light-sources-shader/island-three-banded-night-off.jpg)

### island-three-banded-night-on — Island Three, three window strips at night, t=0.9 (mirrors shut), flag on (after)

![island-three-banded-night-on](2026-12-11-cylinder-light-sources-shader/island-three-banded-night-on.jpg)

### rama-day-off — Three-strip cylinder (R = 8 km) at day, t=0.5 (lamp at full output), flag off (before)

![rama-day-off](2026-12-11-cylinder-light-sources-shader/rama-day-off.jpg)

### rama-day-on — Three-strip cylinder (R = 8 km) at day, t=0.5 (lamp at full output), flag on (after)

![rama-day-on](2026-12-11-cylinder-light-sources-shader/rama-day-on.jpg)

### rama-dusk-off — Three-strip cylinder (R = 8 km) at dusk, t=0.28 (lamp rising, about 45%), flag off (before)

![rama-dusk-off](2026-12-11-cylinder-light-sources-shader/rama-dusk-off.jpg)

### rama-dusk-on — Three-strip cylinder (R = 8 km) at dusk, t=0.28 (lamp rising, about 45%), flag on (after)

![rama-dusk-on](2026-12-11-cylinder-light-sources-shader/rama-dusk-on.jpg)

### rama-night-off — Three-strip cylinder (R = 8 km) at night, t=0.9 (lamp off), flag off (before)

![rama-night-off](2026-12-11-cylinder-light-sources-shader/rama-night-off.jpg)

### rama-night-on — Three-strip cylinder (R = 8 km) at night, t=0.9 (lamp off), flag on (after)

![rama-night-on](2026-12-11-cylinder-light-sources-shader/rama-night-on.jpg)

### topopolis-day-off — Topopolis at day, t=0.5 (lamp at full output), flag off (before)

![topopolis-day-off](2026-12-11-cylinder-light-sources-shader/topopolis-day-off.jpg)

### topopolis-day-on — Topopolis at day, t=0.5 (lamp at full output), flag on (after)

![topopolis-day-on](2026-12-11-cylinder-light-sources-shader/topopolis-day-on.jpg)

### topopolis-dusk-off — Topopolis at dusk, t=0.28 (lamp rising, about 45%), flag off (before)

![topopolis-dusk-off](2026-12-11-cylinder-light-sources-shader/topopolis-dusk-off.jpg)

### topopolis-dusk-on — Topopolis at dusk, t=0.28 (lamp rising, about 45%), flag on (after)

![topopolis-dusk-on](2026-12-11-cylinder-light-sources-shader/topopolis-dusk-on.jpg)

### topopolis-night-off — Topopolis at night, t=0.9 (lamp off), flag off (before)

![topopolis-night-off](2026-12-11-cylinder-light-sources-shader/topopolis-night-off.jpg)

### topopolis-night-on — Topopolis at night, t=0.9 (lamp off), flag on (after)

![topopolis-night-on](2026-12-11-cylinder-light-sources-shader/topopolis-night-on.jpg)
