# The ring is a parametric rotating cylinder

- Status: proposed
- Date: 2026-12-09
- Decided by: Claude Code (claude-sonnet-5-5), at Joe Mearman's request; awaiting Paul

## Context
Joe asked for O'Neill cylinders such as Island Three and Rama. The ring is already a rotating cylinder with rim walls (`docs/design/01-physics-and-scale.md`).

## Decision
Treat the end treatment as a parameter (`ends: rim | caps`, later `bands`) on `RingSpec`, so one world model covers rings and closed cylinders. Rings stay the default and unchanged. Scope of the first version is open until Paul answers `docs/questions/2026-12-09-oneill-cylinder-scope.md`; work proceeds on option a.

## Consequences
- The additive fields go into `packages/core` in a separate `contract` pull request.
- Preset sizes are cited in `docs/design/36-oneill-cylinders.md`; the Gundam diameter is the one figure to confirm.
