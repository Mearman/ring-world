# 2026-12-09: sub-path support in apps/web

Tool: Claude Code (claude-sonnet-5-5), at Joe Mearman's request. First of two stacked pull requests that let the game page deploy to GitHub Pages; the second adds the workflow.

## What I did

- Added `apps/web/src/base-path.ts`: `basePrefix`, `stripBase` and `withBase`, driven by Vite's `import.meta.env.BASE_URL`. At the site root (`/`) all three are the identity, so production behaves as before.
- World addresses are path URLs (`/r/<ring>/...`). Parsing the page's own path now strips the prefix (`app.ts`, the phone-report redirect in `main.ts`, the onboarding arrival check), and every link or navigation target built from an address adds it (the URL sync in `app.ts`, the flag hub, artifact and cairn permalinks, postcards, onboarding navigation, the bench runner's address, the models asset URL).
- Telemetry context addresses (`hub.setContext`) and in-app teleports stay unprefixed: they are logical addresses, not URLs.

## Left for later

The Pages workflow, the Pages build mode and the docs are the second pull request.
