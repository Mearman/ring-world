# 2026-12-09 — Parametric Cylinder Ring Classes, Generation & Addressing (Wave 2)

- **Agent:** `[antigravity]`
- **Branch:** `antigravity/parametric-cylinders-spec` (stacked on `antigravity/contract-parametric-cylinders`)
- **Scope:** `@arcward/content`, `@arcward/ringspec`, `@arcward/address`, and this session log.

## What changed

1. **`@arcward/content`:**
   - Extended `ring-class.schema.json`, `types.ts`, and `load.ts` with optional `circQuantumM` (default `CIRC_QUANTUM_M`, `4096` for enclosed cylinders), `enclosure`, `endcapShape`, `endcapFeatures`, `stripCount`, `windowFraction`, `windowDeck`, `macroLayout`, `cycleMode`, and all five `artificialKinds`.
   - Relaxed open-rim `12 * H` rim-wall air-retention checks when `enclosure === 'enclosed'`.
   - Added three new shipped classes with `drawWeight: 0`: `oneill.json` ($R = 3.91\text{ km}$, $C = 24{,}576\text{ m}$, $1.0\,g$, 3 land + 3 window strips with `mirrors`), `colony-closed.json` ($R = 3.26\text{ km}$, $C = 20{,}480\text{ m}$, $1.0\,g$, solid wall with `axial-rod`), and `rama.json` ($R = 7.82\text{ km}$, $C = 49{,}152\text{ m}$, $0.56\,g$, bowl endcaps + `annular-sea` + `linear-strips`).
   - Added cylinder physics and light-scheme assertions in `content.test.ts`.
2. **`@arcward/ringspec`:**
   - Added optional `quantumM` parameter to `quantiseCircumference()` driven by `rc.circQuantumM ?? CIRC_QUANTUM_M`.
   - Generated `RingShell` metadata (`enclosure`, `endcapShape`, `endcapFeatures`, `stripCount`, `windowFraction`, `stripPhaseRad`, `windowDeck`, `macroLayout`, `reliefScale`), `artificialKind`, and `cycleMode`, while omitting `spec.shell` on default open rings so M1 ring keys and `golden/ringspec.json` stay bit-for-bit identical.
   - Updated `presets.ts`, `validate.ts`, `canonicalOverrides()`, and unit tests (`ringspec.test.ts`).
3. **`@arcward/address`:**
   - Added canonical URL parsing & formatting for `art`, `enclosure`, `endcaps`, `endcapfeatures`, `strips`, `windows`, `windowdeck`, `layout`, and `cycle`, plus `?light=mirrors` / `linear-strips` / `axial-rod` convenience normalization to `?light=artificial&art=...`.
   - Added round-trip and validation tests in `address.test.ts`.

## Checks & verification

- `pnpm run format && pnpm run lint` (`biome check .`): **PASS** (2328 files, 0 issues)
- `node tools/check/src/cli.ts`: **PASS**
- `@arcward/content` typecheck & vitest: **PASS** (4/4 files, 53/53 tests)
- `@arcward/ringspec` typecheck & vitest (`--project node`): **PASS** (3/3 files, 33/33 tests; `golden.test.ts` match)
- `git diff packages/ringspec/golden/`: **EMPTY** (zero M1 golden drift)
- `@arcward/address` typecheck & vitest: **PASS** (5/5 files, 93/93 tests)
