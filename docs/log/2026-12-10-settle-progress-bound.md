# 2026-12-10: bound the shot settle wait by work, not by the clock

Tool: Claude (Sonnet 5.5), working with the fork owner.

The software-render visual comparison (`tools/bench/visual`) failed on a loaded runner with "terrain tiles did not finish streaming within 240000 ms" while uploads were still arriving (for example 110 uploaded of the 112 the software renderer needs). The shot settle tracker in `apps/web/src/bench/settle.ts` stopped waiting at a 240 s wall-clock hard cap, so a slow runner failed a capture that was converging.

The wait is now bounded by work done: it keeps going while uploads make forward progress inside the progress grace window, fails on a stall with no upload progress for that window (unchanged), and fails if total uploads pass `SHOT_SETTLE_MAX_UPLOADS` (four times the software upload floor), which means the streamer is churning and not converging. `SHOT_SETTLE_HARD_CAP_MS` and the `hardCapMs` option are removed; nothing else used them.

The suite's own test timeout is derived from the work as well: `visualSuiteTimeoutMs` gives each round of concurrent scenes one first-frame wait, one settle budget and one screenshot readback, and the test sizes its timeout from the number of committed software baselines, instead of a fixed 600 s that a slow runner exhausted as soon as the settle wait stopped aborting at its cap.

Not changed: the first-frame timeout (a separate cold shader compile wait, already retried once), and the software baseline pixel comparison. A separate failure in the same run, `ref-into-the-star` changed by about 6.5% against its software baseline, is rendering drift against the committed image and is not a timing issue.

Not checked here: a local `pnpm check` (no install this session); the settle tests and the visual comparison run in the fork's CI.
