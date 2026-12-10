# Fork sync: cylinder generators on upstream's shared helpers

Tool: Claude (Sonnet 5.5).

Merged upstream/main into the fork. Upstream added shared cylinder helpers to `packages/worldgen/src/generators/wasm/runtime.ts` (`wrapBaseTileS0`, `wrapCylindricalMeters`, `resolveOverviewBand`, `buildCylinderGround`) and moved the O'Neill generator onto them, which conflicted with the fork's `createCylinderGenerator` factory.

The factory now calls those helpers for the point lookup wrap, the overview band and the capsule ground, and the O'Neill and topopolis tile generators use `wrapBaseTileS0`, so the factory keeps its single implementation of each and picks up upstream's non-power-of-two and non-finite input fixes.

Other conflicts: the craft step keeps the craft axis clearance with upstream's sub-step bookkeeping, the craft system keeps the spin frame ring with upstream's energy check, free-fly passes the player ground and then sets the effective spin gravity, and the web vite config keeps the Pages telemetry switch on upstream's service worker plugin.
