# GitHub Pages as an additional static deployment

- Status: proposed
- Date: 2026-12-09
- Decided by: Claude Code (claude-sonnet-5-5), at Joe Mearman's request; awaiting Paul

## Context

Decision `0006-cloudflare-hosting` makes Cloudflare the host. Forks and the upstream repository also want a playable copy without a Cloudflare account. GitHub Pages serves static files only, under `/<repository>/`, with no response headers and no Worker.

## Decision

Add an opt-in `pages.yml` workflow that publishes the Vite build to Pages with telemetry off, a base path from the repository name, and a `404.html` copy of `index.html` for deep links. Cloudflare stays the production host and is not changed. The app reads and builds address URLs through a base-path helper, which does nothing at the site root.

## Consequences

- What the Pages copy cannot do (isolation, telemetry, admin routes, previews) is listed once, in `docs/ops/github-pages.md`.
- Deep links load through Pages' `404.html`, with a 404 document status.
- New code that parses the page path or builds a link from an address must use `stripBase`, `withBase` or `addressPath` (`apps/web/src/base-path.ts`).
