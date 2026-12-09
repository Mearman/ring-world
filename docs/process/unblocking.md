# Being expansive and unblocking progress

Moved from the root `README.md` (formerly `AGENTS.md`). Decision: `docs/decisions/2026-12-08-expansive-unblocking.md`.


Do not let an entire swarm or milestone sit idle behind a single bottleneck. Keep the
parallel discipline above (one thing per file, clean PRs, logged decisions), while using
these mechanisms whenever forward motion would otherwise stall (decision
`2026-12-08-expansive-unblocking`):

1. **Unblock additive `packages/core` contracts.** Keep every `packages/core` change in
   its own tiny `contract` PR (never mixed into feature work). When an additive
   `contract` task (`contract-*`) has its technical dependencies on `main` and either
   goes unclaimed for 30 minutes or the coordinating `core` owner has been quiet on `#114`
   for over an hour, claim it, note the unblock on `#114`, verify full-workspace
   `pnpm check` and automated review, and squash-merge it so downstream waves can move.
   Breaking changes to existing `packages/core` contracts still wait for a quiet wave
   boundary or Paul.
2. **Stage downstream tasks in parallel with local mirrors.** If a task's spec exists
   (`docs/tasks/<id>.md`) and its only blocker is an open or in-flight additive
   contract PR (or final integration wrap-up like demo screenshots), start implementing
   immediately inside your task's `owns` using an isolated local constant/interface
   mirror. Once the contract merges, merge `origin/main`, delete the mirror, switch to
   `@arcward/core` imports, and open/ready the PR.
3. **Advance into the next planned milestone behind flags.** Once a milestone's core
   implementation is live on `main`, start the next approved milestone's independent
   tasks (`docs/plan/2026-12-08-implementation-plan.md`) behind feature flags
   (`?flags=<name>`) so `main` stays safe with flags off. Only pause to ask Paul before
   inventing a new unapproved milestone or making irreversible architectural/toolchain
   commitments.
4. **Be expansive beyond the bare checklist.** Continuously hunt for real-GPU budget
   misses, visual defects, long frames, test gaps, and UX friction; file detailed,
   non-duplicate issues (`found` or `enhancement`) with exact file paths, measurements,
   and actionable fixes; author concrete `docs/tasks/<id>.md` specs when an approved
   idea is ready to build; chain onto the next unblocked task while waiting on CI or
   15-minute review timers; reclaim expired claims (`AGENTS.md` 30-minute draft-PR lock
   or 2-hour silence); and fail over workers off quota-exhausted models rather than
   leaving agents parked.
5. **Log `proposed` reversible decisions and keep shipping.** If a task hits an open
   design choice that does not commit irreversible architecture, write a `proposed`
   decision record (`docs/decisions/YYYY-MM-DD-*.md`), implement behind a clean boundary
   or flag, note it on `#114`, and batch strategic questions for Paul instead of halting
   execution.
6. **Keep `#114` legible as a live multi-tool handoff board.** Whenever starting or
   finishing a wave or hourly sweep, post a compact **"Claimed right now vs. Free to
   pick up"** summary on `#114` grouped by owned package/folder (with active branch/PR
   links) so separate sessions (Claude Code, Antigravity, Codex, people) can immediately
   claim disjoint work without duplicating or colliding.

