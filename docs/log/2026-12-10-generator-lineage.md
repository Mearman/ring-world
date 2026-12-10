# 2026-12-10: generators inherit from a parent

Tool: Claude (Sonnet 5.5), working with the fork owner.

Registering a derived generator (`topopolis-v1` on `oneill-habitat-v1`) cost an entry in every per-generator map, each a copy of the parent's that then drifts. `packages/worldgen/src/generators/lineage.ts` now holds `GENERATOR_PARENTS` (the one place a derived generator names its parent) and the lookups every map uses: `resolveByLineage` returns a generator's own entry, else its nearest ancestor's re-tagged with the derived id (cached, frozen), `hasByLineage` says whether any of the lineage has an entry, and `lineageKeys` and `lineageValues` list the derived generators in the maps' exported lists.

Fourteen worldgen maps (caves, climate, ecology, fauna, features, life placement, tree of life, lore, model sites, overview, transit, volume, water, weather) now resolve through it, and their copied `topopolis-v1` entries are gone: a derived generator has an entry only where it differs from its parent. The terrain side of the same idea is `createCylinderGenerator`. The `apps/web` and `apps/collector` maps are the next step.

Checked locally: `tsc` and `biome` clean, and the 15 profile, option-b and lineage test files (79 tests) pass. Two unrelated heavy tests (`features` density and `water` network) exceed their time on this loaded machine and are not touched by this change.
