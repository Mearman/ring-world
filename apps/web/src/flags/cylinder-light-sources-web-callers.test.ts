// Guard for ?flags=cylinder-light-sources on the main thread (log 2026-12-11-cylinder-light-sources-web-effects): an apps/web source file that samples the ring's light scheme (`lightAt`, `lightAtInto`) must be listed here with the reason it stays on the scheme. A file whose result is drawn in the frame (sent to a render pass) samples `frameLightAtInto` with the page flag instead, so it follows a closed cylinder's own sources as the frame light does.
import { describe, expect, it } from 'vitest';

// Every non-test source under `apps/web/src`, keyed by its path relative to `apps/web/src` (Vite keys files in this folder `./<file>.ts`, the rest `../<dir>/<file>.ts`).
const RAW_SOURCES: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>(['../**/*.ts', '!../**/*.test.ts', '!../**/*.d.ts'], {
      eager: true,
      query: '?raw',
      import: 'default',
    }),
  ).map(([key, text]) => [key.replace(/^\.\//, 'flags/').replace(/^\.\.\//, ''), text]),
);

/** The source of `apps/web/src/<path>`; throws when the glob did not find it. */
function source(path: string): string {
  const text = RAW_SOURCES[path];
  if (text === undefined) throw new Error(`no source at apps/web/src/${path}`);
  return text;
}

const NOT_RENDERED = 'its result is not drawn by the renderer';

/** Files under `apps/web/src` allowed to sample the scheme directly, each with why. */
const SCHEME_CALLERS: Readonly<Record<string, string>> = {
  'arch-lens/model.ts': `DOM overlay readout; ${NOT_RENDERED}`,
  'arch-sightlines/math.ts': `DOM overlay label (noon, dusk, night); ${NOT_RENDERED}`,
  'audio-director/boot.ts': `audio; ${NOT_RENDERED}`,
  'audio/soundscape-boot.ts': `audio; ${NOT_RENDERED}`,
  'audio/stings-boot.ts': `audio; ${NOT_RENDERED}`,
  'eclipse-watch/model.ts': `HUD predictor of the scheme's shadow-plate eclipses; ${NOT_RENDERED}`,
  'fallback/horizon.ts':
    'the 2D-canvas horizon shown only when WebGPU is missing, so no render worker or frame light exists for the flag to select',
  'flags/ui-adaptive-scrim.ts': `UI contrast scrim driven by an estimate of scene luminance; ${NOT_RENDERED}`,
  'perf-profiler/boot.ts': `profiler HUD context (sun elevation); ${NOT_RENDERED}`,
  'rim-lightning/activity.ts':
    "skips every closed cylinder (`spec.ends === 'caps'`) before sampling, so the flag never applies",
  'sky-patrol/simulation.ts': `SVG overlay of patrol flyers and their glints; ${NOT_RENDERED}`,
  'star-compass/model.ts': `DOM compass rose; ${NOT_RENDERED}`,
  'survival/boot.ts': `gameplay exposure state and HUD; ${NOT_RENDERED}`,
};

/** Models whose result reaches a render pass through a bridge: each must ask the frame light, and its boot must hand it the page flag. */
const FRAME_LIGHT_CALLERS: readonly { model: string; fn: string; boot: string }[] = [
  { model: 'arch-sunbeams/rays.ts', fn: 'computeArchSunbeamShafts', boot: 'arch-sunbeams/boot.ts' },
  {
    model: 'meteor-shower/radiant.ts',
    fn: 'buildMeteorRadiantSample',
    boot: 'meteor-shower/boot.ts',
  },
  { model: 'rim-aurora/activity.ts', fn: 'computeRimAuroraActivity', boot: 'rim-aurora/boot.ts' },
  {
    model: 'starwell-beams/shafts.ts',
    fn: 'computeStarwellBeamField',
    boot: 'starwell-beams/boot.ts',
  },
];

/** Samplers in `@arcward/sim` whose result an apps/web boot sends to a render pass: the sampler asks the frame light itself (guarded by `packages/sim/src/frame-light-callers.test.ts`), so the boot must hand it the page flag. */
const SIM_FRAME_LIGHT_CALLERS: readonly { fn: string; boot: string }[] = [
  { fn: 'sampleShadowFlickerInto', boot: 'transit/boot.ts' },
];

// A call of the scheme sampler, including through a namespace (`lightMod.lightAtInto(`); `frameLightAtInto(` does not match (capital L).
const SCHEME_CALL = /(?<![\w$#])(?:[\w$]+\.)?(lightAtInto|lightAt)\(/;

/** Lines of `text` that call the scheme, ignoring comment lines and trailing `//` comments. */
function schemeCalls(text: string): string[] {
  return text
    .split('\n')
    .filter((line) => !/^\s*(\*|\/\/|\/\*)/.test(line))
    .map((line) => line.replace(/\/\/.*$/, ''))
    .filter((line) => SCHEME_CALL.test(line) && !/^\s*import\b/.test(line));
}

describe('apps/web light samplers follow the frame light where they are drawn', () => {
  it('finds the web sources', () => {
    expect(source('arch-sunbeams/rays.ts')).toContain('computeArchSunbeamShafts');
  });

  it('samples the scheme only from the listed files', () => {
    const offenders: string[] = [];
    const used = new Set<string>();
    for (const [r, text] of Object.entries(RAW_SOURCES)) {
      if (schemeCalls(text).length === 0) continue;
      if (Object.hasOwn(SCHEME_CALLERS, r)) used.add(r);
      else offenders.push(r);
    }
    expect(offenders).toEqual([]);
    // A listed file that no longer samples the scheme leaves the list.
    expect([...used].sort()).toEqual(Object.keys(SCHEME_CALLERS).sort());
  });

  it('has every bridged model ask frameLightAtInto with the flag its boot reads from the page', () => {
    for (const { model, fn, boot } of FRAME_LIGHT_CALLERS) {
      expect(source(model), model).toMatch(/\bframeLightAtInto\([^)]*\bcylinderSources\s*,?\s*\)/);
      const bootText = source(boot);
      expect(bootText, boot).toMatch(/const cylinderSources = cylinderLightSourcesOn\(app\);/);
      // The model call in the boot passes that value, not a literal.
      expect(bootText, boot).toMatch(new RegExp(`\\b${fn}\\([^)]*\\bcylinderSources\\b`));
    }
  });

  it('has every boot of a bridged @arcward/sim sampler hand it the page flag', () => {
    for (const { fn, boot } of SIM_FRAME_LIGHT_CALLERS) {
      const bootText = source(boot);
      expect(bootText, boot).toMatch(/const cylinderSources = cylinderLightSourcesOn\(app\);/);
      // The arguments nest calls (`absS(pos)`), so the match runs to the end of the statement.
      expect(bootText, boot).toMatch(new RegExp(`\\b${fn}\\([^;]*?\\bcylinderSources,`));
    }
  });
});
