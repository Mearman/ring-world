# GitHub Pages: a static copy of the game page

Production is Cloudflare (`docs/ops/cloudflare.md`) and stays that way. The Pages workflow (`.github/workflows/pages.yml`) publishes the same Vite build as plain static files, so a fork or the upstream repository can host a playable copy at `https://<owner>.github.io/<repository>/`.

## Building it locally

Install first (Node 22.18 or later, pnpm 10): `pnpm install --frozen-lockfile`. Then `GITHUB_REPOSITORY=<owner>/<repository> node apps/web/dev/build-pages.ts` writes `apps/web/dist`. Serve the parent folder of a directory named like the repository so the sub-path matches, for example `mkdir -p /tmp/site && ln -s "$PWD/apps/web/dist" /tmp/site/<repository> && npx serve /tmp/site`, and open `http://localhost:3000/<repository>/`. Set `PAGES_BASE=/` instead to serve `dist` at the root.

## Switching it on in a repository

1. Settings, Pages, Source: GitHub Actions.
2. Settings, Secrets and variables, Actions, Variables: add `PAGES_DEPLOY` with the value `true`. Without it the workflow's jobs are skipped.
3. Forks must first enable Actions (the Actions tab asks once). Push to `main`, or run the workflow by hand (Actions, Pages, Run workflow). A manual run from another branch also needs that branch allowed in Settings, Environments, `github-pages`, Deployment branches.

## How the build differs

`node apps/web/dev/build-pages.ts` runs `vite build --base /<repository>/` (the repository name comes from `GITHUB_REPOSITORY`; set `PAGES_BASE=/` for a custom domain at the root) and then:

- rewrites the root-relative URLs in `manifest.webmanifest` to the base path;
- copies `index.html` to `404.html`, so a deep link such as `/<repository>/r/<ring>` loads the game and the app reads the address from the URL (Pages serves `404.html` for unknown paths, with status 404);
- adds `.nojekyll`.

The app strips and adds the base path through `apps/web/src/base-path.ts` (`BASE_URL`), which is the identity at the site root.

## What Pages cannot do

- **No cross-origin isolation.** Pages cannot set `Cross-Origin-Opener-Policy` or `Cross-Origin-Embedder-Policy`, so `crossOriginIsolated` is false and the transport uses plain `ArrayBuffer` instead of `SharedArrayBuffer` (`packages/transport/src/snapshot.ts`). Expect the shared-memory budgets not to hold; real-GPU numbers come from the Cloudflare deployment.
- **No telemetry.** The build sets `ARCWARD_TELEMETRY=off`: there is no collector, so nothing is sent.
- **No `/admin` and no `/admin/api`.** Both are Worker routes behind Cloudflare Access.
- **No per-pull-request previews.** Cloudflare builds those.

## Checking a deployment

Open the Actions tab: the `Pages` run must show both `build` and `deploy` green. A run whose jobs are skipped means `PAGES_DEPLOY` is not set. The `github-pages` environment appears after the first run, and the deploy job prints the site URL (`https://<owner>.github.io/<repository>/`). Open it: the game must draw, and a deep link such as `/<repository>/r/amber-hollow` must load the game and rewrite the address in the bar. The browser console shows one failed request, the deep link's own 404 status; that is expected.
