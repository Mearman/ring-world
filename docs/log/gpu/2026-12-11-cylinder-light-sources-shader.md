# 2026-12-11: real GPU check — `cylinder-light-sources-shader`

- **Commit:** `7e8417d210a0`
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
| `cylinder-sources-banded-hero` | thread | `gpu.frame` | 161 | 2.87 | 4.90 | 5.13 | 5.13 | — |
| `cylinder-sources-banded-hero` | thread | `main.loaf` | 1 | 68.17 | 68.17 | 68.17 | 68.17 | — |
| `cylinder-sources-banded-hero` | thread | `render.frame` | 647 | 1.93 | 2.77 | 6.10 | 13.95 | — |
| `cylinder-sources-banded-hero` | thread | `render.interval` | 646 | 17.22 | 17.86 | 35.16 | 50.00 | — |
| `cylinder-sources-banded-hero` | thread | `sim.tick` | 660 | 0.03 | 0.05 | 0.08 | 0.93 | — |
| `cylinder-sources-banded-hero` | thread | `ui.update` | 22 | 0.17 | 3.65 | 3.77 | 3.80 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.ambient` | 155 | 0.08 | 0.12 | 0.12 | 0.12 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.atmo-hifi-apply` | 155 | 1.22 | 2.28 | 2.29 | 2.29 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.atmosphere-hifi` | 155 | 0.04 | 0.11 | 0.19 | 0.20 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.axial-beams` | 153 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.building` | 155 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.clouds` | 155 | 0.29 | 0.58 | 0.61 | 0.61 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.contact-shadows` | 155 | 0.06 | 0.10 | 0.11 | 0.11 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.craft` | 155 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.cylinder-cityglow` | 153 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.digging` | 155 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.endcap-veil` | 153 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.groundcover` | 155 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.habitat-lights` | 153 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.hifi-sky` | 155 | 0.00 | 0.00 | 0.00 | 0.00 | 0.5 ms (PASS) |
| `cylinder-sources-banded-hero` | pass | `gpu.horizon-skirt` | 155 | 0.45 | 0.85 | 0.88 | 0.89 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.micro-life` | 155 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.oneill-mirror-glint` | 153 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.post` | 155 | 0.14 | 0.25 | 0.26 | 0.26 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.prepass` | 155 | 0.13 | 0.32 | 0.35 | 0.35 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.reflections` | 155 | 0.03 | 0.05 | 0.12 | 0.12 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.resolve` | 155 | 0.35 | 0.68 | 0.71 | 0.72 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.scene-copy` | 155 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.shadows` | 155 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.sky-delighters` | 155 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.surfaces` | 155 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.tonemap` | 6 | 0.05 | 0.10 | 0.10 | 0.10 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.trees` | 155 | 0.05 | 0.20 | 0.25 | 0.25 | — |
| `cylinder-sources-banded-hero` | pass | `gpu.world-markings` | 155 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero` | pass | `render.encode` | 647 | 1.81 | 2.56 | 5.65 | 13.45 | — |
| `cylinder-sources-banded-hero` | pass | `render.read` | 647 | 0.03 | 0.05 | 0.09 | 0.17 | — |
| `cylinder-sources-banded-hero` | pass | `render.submit` | 647 | 0.03 | 0.05 | 0.06 | 0.10 | — |
| `cylinder-sources-banded-hero` | pass | `render.uniforms` | 647 | 0.08 | 0.20 | 0.51 | 1.77 | — |
| `cylinder-sources-banded-laptop` | thread | `gpu.frame` | 148 | 1.91 | 3.67 | 3.78 | 3.78 | — |
| `cylinder-sources-banded-laptop` | thread | `render.frame` | 595 | 0.96 | 1.42 | 4.13 | 12.85 | — |
| `cylinder-sources-banded-laptop` | thread | `render.interval` | 593 | 16.67 | 17.84 | 33.34 | 33.34 | — |
| `cylinder-sources-banded-laptop` | thread | `sim.tick` | 660 | 0.03 | 0.06 | 0.15 | 1.20 | — |
| `cylinder-sources-banded-laptop` | thread | `ui.update` | 22 | 0.18 | 4.95 | 4.95 | 4.95 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.ambient` | 144 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.atmo-hifi-apply` | 144 | 0.72 | 1.38 | 1.42 | 1.47 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.atmosphere-hifi` | 144 | 0.07 | 0.16 | 0.18 | 0.18 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.axial-beams` | 142 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.building` | 144 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.clouds` | 144 | 0.16 | 0.28 | 0.30 | 0.31 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.contact-shadows` | 144 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.craft` | 144 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.cylinder-cityglow` | 142 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.digging` | 144 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.endcap-veil` | 142 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.groundcover` | 144 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.habitat-lights` | 142 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.hifi-sky` | 144 | 0.00 | 0.05 | 0.12 | 0.12 | 0.5 ms (PASS) |
| `cylinder-sources-banded-laptop` | pass | `gpu.horizon-skirt` | 144 | 0.23 | 0.46 | 0.46 | 0.46 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.micro-life` | 144 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.oneill-mirror-glint` | 142 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.post` | 144 | 0.14 | 0.25 | 0.27 | 0.27 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.prepass` | 144 | 0.04 | 0.09 | 0.19 | 0.19 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.reflections` | 144 | 0.05 | 0.43 | 0.44 | 0.44 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.resolve` | 144 | 0.36 | 0.68 | 0.77 | 0.77 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.scene-copy` | 144 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.shadows` | 144 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.sky-delighters` | 144 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.surfaces` | 144 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.tonemap` | 4 | 0.11 | 0.11 | 0.11 | 0.11 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.trees` | 144 | 0.04 | 0.13 | 0.22 | 0.23 | — |
| `cylinder-sources-banded-laptop` | pass | `gpu.world-markings` | 144 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop` | pass | `render.encode` | 595 | 0.82 | 1.24 | 3.82 | 11.99 | — |
| `cylinder-sources-banded-laptop` | pass | `render.read` | 595 | 0.03 | 0.05 | 0.05 | 0.11 | — |
| `cylinder-sources-banded-laptop` | pass | `render.submit` | 595 | 0.03 | 0.05 | 0.09 | 0.22 | — |
| `cylinder-sources-banded-laptop` | pass | `render.uniforms` | 595 | 0.10 | 0.16 | 0.37 | 1.23 | — |
| `cylinder-sources-lamp-hero` | thread | `gpu.frame` | 163 | 2.26 | 3.97 | 4.05 | 4.05 | — |
| `cylinder-sources-lamp-hero` | thread | `main.loaf` | 1 | 57.24 | 57.24 | 57.24 | 57.24 | — |
| `cylinder-sources-lamp-hero` | thread | `render.frame` | 654 | 1.65 | 2.33 | 5.40 | 14.64 | — |
| `cylinder-sources-lamp-hero` | thread | `render.interval` | 653 | 17.22 | 17.84 | 33.31 | 50.00 | — |
| `cylinder-sources-lamp-hero` | thread | `sim.tick` | 600 | 0.03 | 0.06 | 0.11 | 1.11 | — |
| `cylinder-sources-lamp-hero` | thread | `ui.update` | 22 | 0.19 | 3.58 | 3.58 | 3.58 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.ambient` | 158 | 0.08 | 0.12 | 0.12 | 0.12 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.atmo-hifi-apply` | 158 | 0.61 | 1.15 | 1.15 | 1.15 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.atmosphere-hifi` | 158 | 0.05 | 0.09 | 0.10 | 0.10 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.axial-beams` | 156 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.building` | 158 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.clouds` | 158 | 0.47 | 0.83 | 0.86 | 0.86 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.contact-shadows` | 158 | 0.07 | 0.11 | 0.11 | 0.11 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.craft` | 158 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.cylinder-cityglow` | 156 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.digging` | 158 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.endcap-veil` | 156 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.groundcover` | 158 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.habitat-lights` | 156 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.hifi-sky` | 158 | 0.00 | 0.05 | 0.35 | 0.35 | 0.5 ms (PASS) |
| `cylinder-sources-lamp-hero` | pass | `gpu.horizon-skirt` | 158 | 0.35 | 0.64 | 0.66 | 0.66 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.micro-life` | 158 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.oneill-mirror-glint` | 156 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.post` | 158 | 0.14 | 0.25 | 0.26 | 0.26 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.prepass` | 158 | 0.08 | 0.16 | 0.26 | 0.27 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.reflections` | 158 | 0.00 | 0.05 | 0.06 | 0.06 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.resolve` | 158 | 0.35 | 0.64 | 0.83 | 0.84 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.scene-copy` | 158 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.shadows` | 158 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.sky-delighters` | 158 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.surfaces` | 158 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.tonemap` | 5 | 0.04 | 0.11 | 0.11 | 0.11 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.trees` | 158 | 0.05 | 0.20 | 0.32 | 0.32 | — |
| `cylinder-sources-lamp-hero` | pass | `gpu.world-markings` | 158 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-hero` | pass | `render.encode` | 654 | 1.53 | 2.13 | 5.21 | 14.10 | — |
| `cylinder-sources-lamp-hero` | pass | `render.read` | 654 | 0.03 | 0.05 | 0.06 | 0.10 | — |
| `cylinder-sources-lamp-hero` | pass | `render.submit` | 654 | 0.03 | 0.05 | 0.07 | 0.10 | — |
| `cylinder-sources-lamp-hero` | pass | `render.uniforms` | 654 | 0.08 | 0.15 | 0.38 | 1.20 | — |
| `cylinder-sources-lamp-laptop` | thread | `gpu.frame` | 142 | 1.45 | 2.54 | 2.56 | 2.56 | — |
| `cylinder-sources-lamp-laptop` | thread | `main.loaf` | 1 | 479.49 | 486.51 | 486.51 | 486.51 | — |
| `cylinder-sources-lamp-laptop` | thread | `render.frame` | 570 | 0.92 | 1.43 | 2.65 | 11.97 | — |
| `cylinder-sources-lamp-laptop` | thread | `render.interval` | 568 | 16.67 | 17.84 | 17.89 | 483.31 | — |
| `cylinder-sources-lamp-laptop` | thread | `sim.tick` | 600 | 0.03 | 0.05 | 0.11 | 0.90 | — |
| `cylinder-sources-lamp-laptop` | thread | `ui.update` | 20 | 0.24 | 4.26 | 4.39 | 4.39 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.ambient` | 137 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.atmo-hifi-apply` | 137 | 0.36 | 0.68 | 0.69 | 0.69 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.atmosphere-hifi` | 137 | 0.04 | 0.06 | 0.09 | 0.09 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.axial-beams` | 135 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.building` | 137 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.clouds` | 137 | 0.22 | 0.39 | 0.41 | 0.41 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.contact-shadows` | 137 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.craft` | 137 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.cylinder-cityglow` | 135 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.digging` | 137 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.endcap-veil` | 135 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.groundcover` | 137 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.habitat-lights` | 135 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.hifi-sky` | 137 | 0.00 | 0.05 | 0.42 | 0.43 | 0.5 ms (PASS) |
| `cylinder-sources-lamp-laptop` | pass | `gpu.horizon-skirt` | 137 | 0.21 | 0.39 | 0.66 | 0.67 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.micro-life` | 137 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.oneill-mirror-glint` | 135 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.post` | 137 | 0.14 | 0.25 | 0.33 | 0.33 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.prepass` | 137 | 0.04 | 0.11 | 0.16 | 0.17 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.reflections` | 137 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.resolve` | 137 | 0.35 | 0.68 | 0.76 | 0.76 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.scene-copy` | 137 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.shadows` | 137 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.sky-delighters` | 137 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.surfaces` | 137 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.tonemap` | 5 | 0.10 | 0.43 | 0.43 | 0.43 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.trees` | 137 | 0.04 | 0.15 | 0.22 | 0.22 | — |
| `cylinder-sources-lamp-laptop` | pass | `gpu.world-markings` | 137 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-lamp-laptop` | pass | `render.encode` | 570 | 0.78 | 1.17 | 2.65 | 11.43 | — |
| `cylinder-sources-lamp-laptop` | pass | `render.read` | 570 | 0.03 | 0.05 | 0.05 | 0.11 | — |
| `cylinder-sources-lamp-laptop` | pass | `render.submit` | 570 | 0.03 | 0.05 | 0.06 | 0.09 | — |
| `cylinder-sources-lamp-laptop` | pass | `render.uniforms` | 570 | 0.10 | 0.15 | 0.42 | 1.21 | — |
| `cylinder-sources-banded-hero-m1` | thread | `gpu.frame` | 164 | 2.61 | 4.84 | 5.11 | 5.11 | — |
| `cylinder-sources-banded-hero-m1` | thread | `render.frame` | 658 | 1.91 | 2.42 | 4.81 | 14.88 | — |
| `cylinder-sources-banded-hero-m1` | thread | `render.interval` | 657 | 17.22 | 17.83 | 17.88 | 33.34 | — |
| `cylinder-sources-banded-hero-m1` | thread | `sim.tick` | 660 | 0.03 | 0.06 | 0.13 | 0.86 | — |
| `cylinder-sources-banded-hero-m1` | thread | `ui.update` | 23 | 0.15 | 4.60 | 4.76 | 4.79 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.ambient` | 159 | 0.07 | 0.12 | 0.13 | 0.13 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.atmosphere` | 159 | 1.13 | 2.16 | 2.27 | 2.34 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.axial-beams` | 157 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.building` | 159 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.clouds` | 159 | 0.26 | 0.57 | 0.61 | 0.61 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.contact-shadows` | 159 | 0.06 | 0.10 | 0.11 | 0.12 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.craft` | 159 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.cylinder-cityglow` | 157 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.digging` | 159 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.endcap-veil` | 157 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.groundcover` | 159 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.habitat-lights` | 157 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.horizon-skirt` | 159 | 0.44 | 0.87 | 0.89 | 0.89 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.micro-life` | 159 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.oneill-mirror-glint` | 157 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.post` | 159 | 0.14 | 0.29 | 0.32 | 0.32 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.prepass` | 159 | 0.09 | 0.33 | 0.38 | 0.39 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.reflections` | 159 | 0.00 | 0.05 | 0.10 | 0.10 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.resolve` | 159 | 0.35 | 0.69 | 0.73 | 0.73 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.scene-copy` | 159 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.shadows` | 159 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.sky` | 159 | 0.00 | 0.05 | 1.05 | 1.09 | 0.5 ms (PASS) |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.sky-delighters` | 159 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.surfaces` | 159 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.tonemap` | 5 | 0.10 | 0.14 | 0.14 | 0.14 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.trees` | 159 | 0.05 | 0.14 | 0.28 | 0.28 | — |
| `cylinder-sources-banded-hero-m1` | pass | `gpu.world-markings` | 159 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-hero-m1` | pass | `render.encode` | 658 | 1.79 | 2.27 | 4.81 | 14.40 | — |
| `cylinder-sources-banded-hero-m1` | pass | `render.read` | 658 | 0.03 | 0.05 | 0.05 | 0.10 | — |
| `cylinder-sources-banded-hero-m1` | pass | `render.submit` | 658 | 0.03 | 0.05 | 0.06 | 0.07 | — |
| `cylinder-sources-banded-hero-m1` | pass | `render.uniforms` | 658 | 0.08 | 0.15 | 0.32 | 1.19 | — |
| `cylinder-sources-banded-laptop-m1` | thread | `gpu.frame` | 163 | 1.50 | 3.04 | 3.28 | 3.28 | — |
| `cylinder-sources-banded-laptop-m1` | thread | `render.frame` | 655 | 0.95 | 1.35 | 3.82 | 11.69 | — |
| `cylinder-sources-banded-laptop-m1` | thread | `render.interval` | 653 | 17.22 | 17.83 | 17.89 | 49.99 | — |
| `cylinder-sources-banded-laptop-m1` | thread | `sim.tick` | 660 | 0.03 | 0.07 | 0.21 | 0.86 | — |
| `cylinder-sources-banded-laptop-m1` | thread | `ui.update` | 22 | 0.19 | 3.94 | 3.94 | 3.94 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.ambient` | 159 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.atmosphere` | 159 | 0.59 | 1.32 | 1.38 | 1.38 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.axial-beams` | 157 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.building` | 159 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.clouds` | 159 | 0.15 | 0.28 | 0.31 | 0.31 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.contact-shadows` | 159 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.craft` | 159 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.cylinder-cityglow` | 157 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.digging` | 159 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.endcap-veil` | 157 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.groundcover` | 159 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.habitat-lights` | 157 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.horizon-skirt` | 159 | 0.21 | 0.45 | 0.66 | 0.68 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.micro-life` | 159 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.oneill-mirror-glint` | 157 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.post` | 159 | 0.13 | 0.25 | 0.31 | 0.31 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.prepass` | 159 | 0.04 | 0.08 | 0.56 | 0.59 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.reflections` | 159 | 0.03 | 0.05 | 0.11 | 0.11 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.resolve` | 159 | 0.29 | 0.69 | 0.73 | 0.74 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.scene-copy` | 159 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.shadows` | 159 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.sky` | 159 | 0.00 | 0.05 | 0.26 | 0.26 | 0.5 ms (PASS) |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.sky-delighters` | 159 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.surfaces` | 159 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.tonemap` | 4 | 0.11 | 0.12 | 0.12 | 0.12 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.trees` | 159 | 0.04 | 0.21 | 0.61 | 0.63 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `gpu.world-markings` | 159 | 0.00 | 0.00 | 0.00 | 0.00 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `render.encode` | 655 | 0.80 | 1.15 | 3.54 | 11.18 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `render.read` | 655 | 0.03 | 0.05 | 0.05 | 0.14 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `render.submit` | 655 | 0.03 | 0.06 | 0.08 | 0.21 | — |
| `cylinder-sources-banded-laptop-m1` | pass | `render.uniforms` | 655 | 0.10 | 0.16 | 0.38 | 1.22 | — |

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
