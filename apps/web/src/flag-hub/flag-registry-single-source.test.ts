// One source for URL flags and the settings UI (the Flag Hub). Every `?flags=` name the code reads must be registered in one of the two places the Flag Hub is built from: a page flag file under `src/flags/` (`allFlags()`) or a render pass (`PASS_METADATA`, mirrored by `RENDER_PASS_FLAGS`). A name read in code but registered in neither works from a hand-typed link and appears nowhere in the settings UI, so it is hidden, and a rename of one side silently orphans the other.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { PASS_METADATA } from '@arcward/render';
import { describe, expect, it } from 'vitest';
import { allFlags } from '../skeleton/flags.ts';
import { RENDER_PASS_FLAGS } from './render-pass-flags.ts';

const REPO_ROOT = join(import.meta.dirname, '../../../..');
const SCANNED_DIRS = ['apps/web/src', 'packages/render/src'] as const;

/** `export const X_FLAG = 'name'`: the one form a module uses to name a flag it reads. */
const FLAG_CONSTANT =
  /\b(?:export\s+)?const\s+[A-Z][A-Z0-9_]*_FLAG\s*(?::\s*[\w<>[\]| ]+)?=\s*'([a-z0-9-]+)'/g;
/** `flags.includes('name')` / `flags.has('name')`: a literal read of the resolved flag list. */
const FLAG_READ = /\b[a-zA-Z]*[fF]lags\??\.(?:includes|has)\(\s*'([a-z0-9-]+)'\s*\)/g;

/**
 * Names read in code that are deliberately not settings: each is a URL-only or umbrella switch with its own documented control, never a feature the Flag Hub should list. Keep this empty unless a name truly has no settings surface; the reason goes beside the entry.
 */
const NOT_A_SETTING: Readonly<Record<string, string>> = {
  'scenery-high-only':
    'worker-only sentinel `startSkeleton` adds itself; a user never sets it (#5008)',
  'wb-trees-only': 'read only by the trees workbench worker, a developer tool with no page',
  'no-internal-pixel-cap':
    'an opt-out for an always-on pixel budget; the Flag Hub models opt-outs as `no-<listed flag>` and the cap is not a listed flag, tracked for the registry refactor',
};

function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules') continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...sourceFiles(path));
    else if (entry.name.endsWith('.ts') && !/\.(test|browser\.test|bench)\.ts$/.test(entry.name)) {
      out.push(path);
    }
  }
  return out;
}

function flagsReadInCode(): Map<string, string[]> {
  const readBy = new Map<string, string[]>();
  for (const dir of SCANNED_DIRS) {
    for (const file of sourceFiles(join(REPO_ROOT, dir))) {
      const text = readFileSync(file, 'utf8');
      for (const re of [FLAG_CONSTANT, FLAG_READ]) {
        for (const m of text.matchAll(re)) {
          const name = m[1];
          if (name === undefined) continue;
          const files = readBy.get(name) ?? [];
          files.push(relative(REPO_ROOT, file));
          readBy.set(name, files);
        }
      }
    }
  }
  return readBy;
}

describe('URL flags and the Flag Hub share one registry', () => {
  const registered = new Set<string>([
    ...allFlags().map((f) => f.name),
    ...Object.values(PASS_METADATA).map((m) => m.flag),
    ...RENDER_PASS_FLAGS.map(([, flag]) => flag),
  ]);

  it('finds the flag reads it is meant to police', () => {
    const read = flagsReadInCode();
    // A scan that matched nothing would let every unregistered flag through.
    expect(read.size).toBeGreaterThan(50);
    expect(read.has('cylinder-light-sources') || read.has('weather')).toBe(true);
  });

  it('lists every flag the code reads in the Flag Hub', () => {
    const hidden: string[] = [];
    for (const [name, files] of flagsReadInCode()) {
      if (registered.has(name) || Object.hasOwn(NOT_A_SETTING, name)) continue;
      hidden.push(`${name} (read in ${[...new Set(files)].join(', ')})`);
    }
    expect(
      hidden,
      'These flag names are read in code but registered neither as a page flag file (apps/web/src/flags/<task>.ts) nor as a render pass flag (PASS_METADATA), so the Flag Hub cannot show them. Register the flag or remove the read.',
    ).toEqual([]);
  });

  it('has no stale exemption', () => {
    const read = flagsReadInCode();
    for (const name of Object.keys(NOT_A_SETTING)) {
      expect(read.has(name), `${name} is exempt but no longer read`).toBe(true);
      expect(registered.has(name), `${name} is registered, drop its exemption`).toBe(false);
    }
  });
});
