# 2026-12-10: derived generators are deltas over their parent in the display maps

Tool: Claude (Sonnet 5.5), working with the fork owner.

The `apps/web` maps hold display text, so a derived generator cannot simply be served from its parent: it must say "Topopolis", not "O'Neill Habitat". `withDerived` (in `generators/lineage.ts`, exported from `@arcward/worldgen`) adds an entry for each derived generator as its nearest ancestor's entry with only a delta overridden and the id field set. Ten maps that held a full copy of the habitat entry now hold the habitat entry plus a delta of the fields that differ (usually only the name): agent-explorer personas, building biome hints, cave mineralogy, fauna habitat flavour, gear biome tuning, scenic tour routes, soaring thermals, survival progression, transit flavour and world markings.

Maps that are one string per generator (labels) have no shared fields to inherit and keep their one-line entry. Maps whose entries carry no id field, and the two collector and webmcp catalogues, are handled separately.

Checked locally: `tsc` and `biome` clean, the lineage tests and the 34 test files of the affected web modules pass.

Superseded the same day: upstream merged its own generator lineage with an empty parent table and no `withDerived`, so this fork now uses upstream versions of these maps and the delta entries described above no longer exist in the code.
