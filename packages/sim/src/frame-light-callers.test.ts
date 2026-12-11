// Guard for ?flags=cylinder-light-sources in `@arcward/sim` (log 2026-12-11-cylinder-light-sources-transit-flicker): a sim source file that samples the ring's light scheme (`lightAt`, `lightAtInto`, `lightUniforms`, `dayFractionAt`) must be listed here with the reason it stays on the scheme. A sampler whose result a render pass draws asks the frame light (`frameLightAtInto`, `frameDayFractionAt`) with the flag instead, so it follows a closed cylinder's own sources as the frame light does.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const srcRoot = dirname(fileURLToPath(import.meta.url));

const NOT_RENDERED = 'its result is not drawn by the renderer';

/** Files under `packages/sim/src` allowed to sample the scheme directly, each with why. */
const SCHEME_CALLERS: Readonly<Record<string, string>> = {
  'agent-api/observe.ts': `observation text for agents (day fraction, sun visibility); ${NOT_RENDERED}`,
  'fauna/state.ts': `fauna behaviour (night and twilight states); ${NOT_RENDERED}`,
  'upcoming/light-events.ts': `the eclipse and first-light forecast for the HUD; ${NOT_RENDERED}`,
  'survival/system.ts': `gameplay exposure state; ${NOT_RENDERED}`,
  'thermals/field.ts': `soaring lift and its variometer HUD; ${NOT_RENDERED}`,
  'vista-hunts/check.ts':
    'the shared daily vista hunt: whether a subject is sunlit must come out identical for every player, so a local render flag must not change it',
  'weather-terminator/field.ts': `microclimate for the HUD and audio captions (its render bridge sends only the repaired-segment mask); ${NOT_RENDERED}`,
};

/** Samplers whose result reaches a render pass (through an apps/web bridge): each must ask the frame light with its `cylinderSources` argument. */
const FRAME_LIGHT_CALLERS: readonly { file: string; fn: string }[] = [
  { file: 'transit/kinematics.ts', fn: 'sampleShadowFlickerInto' },
];

const SCHEME_CALL = /(?<![\w$.#])(lightAtInto|lightAt|lightUniforms|dayFractionAt)\(/;

function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules') out.push(...sourceFiles(path));
    } else if (
      entry.name.endsWith('.ts') &&
      !entry.name.endsWith('.test.ts') &&
      !entry.name.endsWith('.d.ts')
    ) {
      out.push(path);
    }
  }
  return out;
}

/** Lines of `text` that call the scheme, ignoring comment lines, trailing `//` comments and imports. */
function schemeCalls(text: string): string[] {
  return text
    .split('\n')
    .filter((line) => !/^\s*(\*|\/\/|\/\*)/.test(line))
    .map((line) => line.replace(/\/\/.*$/, ''))
    .filter((line) => SCHEME_CALL.test(line) && !/^\s*import\b/.test(line));
}

function rel(file: string): string {
  return relative(srcRoot, file).split('\\').join('/');
}

describe('sim light samplers follow the frame light where they are drawn', () => {
  const files = sourceFiles(srcRoot);

  it('finds the sim sources', () => {
    expect(files.map(rel)).toContain('transit/kinematics.ts');
  });

  it('samples the scheme only from the listed files', () => {
    const offenders: string[] = [];
    const used = new Set<string>();
    for (const file of files) {
      if (schemeCalls(readFileSync(file, 'utf8')).length === 0) continue;
      const r = rel(file);
      if (Object.hasOwn(SCHEME_CALLERS, r)) used.add(r);
      else offenders.push(r);
    }
    expect(offenders).toEqual([]);
    // A listed file that no longer samples the scheme leaves the list.
    expect([...used].sort()).toEqual(Object.keys(SCHEME_CALLERS).sort());
  });

  it('has every drawn sampler ask the frame light with its flag argument', () => {
    for (const { file, fn } of FRAME_LIGHT_CALLERS) {
      const text = readFileSync(join(srcRoot, file), 'utf8');
      expect(text, file).toMatch(
        new RegExp(`export function ${fn}\\([^)]*\\bcylinderSources: boolean`),
      );
      expect(text, file).toMatch(/\bframeLightAtInto\([^)]*\bcylinderSources,?\s*\)/);
      expect(text, file).toMatch(/\bframeDayFractionAt\([^)]*\bcylinderSources\)/);
    }
  });
});
