# 2026-12-09: unify README.md, AGENTS.md and CLAUDE.md

Tool: Claude Code (claude-sonnet-5-5), at Joe Mearman's request, for a pull request to PaulKinlan/ring-world.

## What I did

- Made the root `README.md` the single source for project documentation and working rules. It now holds the former root `AGENTS.md` text plus the former `README.md` text, with new Getting started, Build/test/lint and Architecture sections.
- Replaced root `AGENTS.md` and `CLAUDE.md` (a one-line pointer) with symlinks to `README.md`, so every tool reads the same file.
- Moved the long process text out of the root file into `docs/process/pull-requests.md` (the pull request lifecycle, the "when something is in the way" cases and the rule for reporting problems found) and `docs/process/unblocking.md` (the expansive-unblocking mechanisms). The text is unchanged.
- Shortened "Reading production telemetry" to the essentials and pointed it at `docs/ops/admin.md`.
- Pointed the architecture section at each package's own `AGENTS.md` instead of restating layers and purposes.

## Left for later

- About 24 package `AGENTS.md` files repeat the same Contract, Test, Budgets and Do-not-touch boilerplate (the generator is `tools/new-package`). Moving that to one place needs a change to the generator and its test, so it is a separate pull request.
- Per-package `CLAUDE.md` symlinks are not added.

## Notes

This changes root `AGENTS.md`, which the rules say waits for Paul. The pull request is a proposal; no auto-merge or `ready` label.
