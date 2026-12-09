# 2026-12-09: GitHub Pages workflow

Tool: Claude Code (claude-sonnet-5-5), at Joe Mearman's request. Second of two stacked pull requests, on top of the base-path support.

## What I did

- `apps/web/dev/build-pages.ts` builds the Pages bundle: base path from `GITHUB_REPOSITORY` or `PAGES_BASE`, telemetry off, manifest rebased, `404.html`, `.nojekyll`; unit tests for the base and manifest logic.
- `ARCWARD_TELEMETRY` build constant (`vite.config.ts`, `env.d.ts`) read in `app.ts` to turn the hub's network sink off.
- `.github/workflows/pages.yml`: opt-in through the `PAGES_DEPLOY` Actions variable, so a repository without Pages never gets a red run, and `Main red` (which watches only `Main`) is unaffected.
- `docs/ops/github-pages.md` (what Pages cannot do, how to enable, build locally and verify) and a `proposed` decision record.

## Left for later

Nothing in this change. Pages cannot give cross-origin isolation; that limit is documented, not worked round.
