// The deployment sub-path. The game is served from the site root in production, but a GitHub
// Pages project site serves it under `/<repository>/`. World addresses are path URLs
// (`/r/<ring>/...`), so every place that reads the page's own path must drop the prefix and
// every place that builds a link or navigation target must add it. Vite sets
// `import.meta.env.BASE_URL` to `/` or to a path with a leading and trailing slash.

/** The prefix without a trailing slash: `''` at the site root, `'/ring-world'` under a sub-path. */
export function basePrefix(baseUrl: string = import.meta.env.BASE_URL): string {
  return baseUrl.replace(/\/+$/, '');
}

/** Drops the deployment prefix from a page pathname, so `/ring-world/r/x` reads as `/r/x`. */
export function stripBase(pathname: string, prefix: string = basePrefix()): string {
  if (prefix === '') return pathname;
  if (pathname === prefix) return '/';
  return pathname.startsWith(`${prefix}/`) ? pathname.slice(prefix.length) : pathname;
}

/** Adds the deployment prefix to a root-relative path or path with query or fragment. */
export function withBase(path: string, prefix: string = basePrefix()): string {
  return prefix === '' || !path.startsWith('/') ? path : `${prefix}${path}`;
}
