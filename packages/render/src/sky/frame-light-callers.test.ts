// Guard for ?flags=cylinder-light-sources (decision 2026-12-11-cylinder-light-sources-in-the-frame-light): every render source file that samples the light on the CPU or packs its own light block asks the frame light (`frameLightAtInto`, `frameLightUniforms`, with the flag) instead of the ring's scheme (`lightAtInto`, `lightUniforms`, `packSkyLightBlock`), so a closed cylinder's passes all follow its own sources. A file may call the scheme directly only with a reason listed here.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { discoverPasses } from '../frame/passes.ts';
import { CYLINDER_LIGHT_SOURCES_FLAG } from './cylinder-sources.ts';

const srcRoot = dirname(dirname(fileURLToPath(import.meta.url)));

/** Files under `packages/render/src` allowed to call the scheme directly, each with why. */
const SCHEME_CALLERS: Readonly<Record<string, string>> = {
  'sky/light-compat.ts':
    'the block selection itself: skyLightFill and frameLightUniforms (the CPU sample selection, frameLightAtInto, is in @arcward/light and re-exported here)',
  'shadows/star.ts': 'starAt is the scheme half of frameStarAt',
  'sky/pass.ts':
    "the star's position, disc and glare stay on the scheme; the surface light is cylinderSkyLightAt under cylinderSourcesModeFor",
  'atmosphere-hifi/hifi-sky-pass.ts':
    "the star's position, disc and glare stay on the scheme; the surface light is cylinderSkyLightAt under cylinderSourcesModeFor",
  'arch-optics/model.ts':
    'ArchOpticsPass never draws on a closed cylinder (shouldSkipArchOptics), so its block is always the scheme',
  'atmosphere/lut.ts':
    'evalTerrainAtmosphereCpu is a CPU mirror of the M1 terrain atmosphere with no caller outside tests',
  'atmosphere-hifi/bench-isolated.ts': 'isolated benchmark, not mounted by the renderer',
};

const SCHEME_CALL = /(?<![\w$.#])(lightAtInto|lightUniforms|packSkyLightBlock)\(/;

function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && entry.name !== 'wasm') out.push(...sourceFiles(path));
    } else if (
      entry.name.endsWith('.ts') &&
      !entry.name.endsWith('.test.ts') &&
      !entry.name.endsWith('.d.ts') &&
      !/workbench/.test(entry.name)
    ) {
      out.push(path);
    }
  }
  return out;
}

/** Lines of `text` that call the scheme, ignoring comment lines and trailing `//` comments. */
function schemeCalls(text: string): string[] {
  return text
    .split('\n')
    .filter((line) => !/^\s*(\*|\/\/|\/\*)/.test(line))
    .map((line) => line.replace(/\/\/.*$/, ''))
    .filter((line) => SCHEME_CALL.test(line) && !/^\s*import\b/.test(line));
}

describe('render passes sample the frame light, not the ring scheme', () => {
  const files = sourceFiles(srcRoot);

  it('finds the render sources', () => {
    expect(
      files.some((f) => relative(srcRoot, f).split('\\').join('/') === 'sky/light-compat.ts'),
    ).toBe(true);
  });

  it('calls lightAtInto, lightUniforms or packSkyLightBlock only from the listed files', () => {
    const offenders: string[] = [];
    const used = new Set<string>();
    for (const file of files) {
      const rel = relative(srcRoot, file).split('\\').join('/');
      if (schemeCalls(readFileSync(file, 'utf8')).length === 0) continue;
      if (Object.hasOwn(SCHEME_CALLERS, rel)) used.add(rel);
      else offenders.push(rel);
    }
    expect(offenders).toEqual([]);
    // A listed file that no longer calls the scheme leaves the list.
    expect([...used].sort()).toEqual(Object.keys(SCHEME_CALLERS).sort());
  });

  it('hands the flag to every mounted pass whose source reads it', () => {
    // A pass that keeps the flag (`#cylinderSources`) must be the object the Renderer mounts, with
    // `setRenderFlags`, or the flag never reaches it and it stays on the scheme without a sign.
    const readers: string[] = [];
    for (const entry of discoverPasses()) {
      const text = readFileSync(join(srcRoot, entry.id, 'pass.ts'), 'utf8');
      if (!text.includes('#cylinderSources')) continue;
      readers.push(entry.id);
      const pass = entry.module.default() as {
        setRenderFlags?: (flags: ReadonlySet<string>) => void;
      };
      expect(typeof pass.setRenderFlags, `${entry.id} setRenderFlags`).toBe('function');
      pass.setRenderFlags?.(new Set([CYLINDER_LIGHT_SOURCES_FLAG]));
    }
    expect(readers).toContain('atmosphere-hifi');
  });
});
