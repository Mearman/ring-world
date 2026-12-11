// WebGPU tests for `?flags=cylinder-light-sources` in SkyPass and HifiSkyPass (task cylinder-light-sources-shader): the Renderer hands the flag to both passes; with it off, or on an open ring, the frame is bit-identical to a renderer without the flag; with it on, a closed cylinder's arch follows its sources (window mirrors, axial lamp) and the two tiers agree.
import { floorMod, type RenderPass, type RingSpec } from '@arcward/core';
import { afterEach, describe, expect, it } from 'vitest';
import { HifiSkyPass } from '../atmosphere-hifi/hifi-sky-pass.ts';
import { createAtmosphereHifiPass } from '../atmosphere-hifi/pass.ts';
import { Renderer } from '../frame/renderer.ts';
import { captureFrame, FakeView } from '../frame/testing.ts';
import { CYLINDER_LIGHT_SOURCES_FLAG } from './cylinder-sources.ts';
import { buildOneillCylinderRingSpec } from './oneill.ts';
import { createSkyPass, flag as skyFlag } from './pass.ts';
import { skyPresetById, withLightKind } from './presets.ts';

const W = 96;
const H = 54;
const made: Renderer[] = [];

afterEach(() => {
  for (const r of made.splice(0)) r.destroy();
});

async function waitFor(cond: () => boolean, ms = 60_000): Promise<void> {
  const end = Date.now() + ms;
  while (!cond()) {
    if (Date.now() > end) throw new Error('timed out');
    await new Promise((res) => setTimeout(res, 2));
  }
}

async function hasWebGpu(): Promise<boolean> {
  return Boolean(await navigator.gpu?.requestAdapter());
}

type Kind = 'sky' | 'hifi';

async function makeRenderer(
  kind: Kind,
  ring: RingSpec,
  flagOn: boolean,
  quality: 'low' | 'high',
): Promise<{ r: Renderer; view: FakeView; passes: RenderPass[] }> {
  const passes: RenderPass[] =
    kind === 'sky'
      ? [createSkyPass()]
      : (() => {
          const prepare = createAtmosphereHifiPass();
          return [prepare, new HifiSkyPass(prepare)];
        })();
  const view = new FakeView();
  const flags = new Set<string>(kind === 'sky' ? [skyFlag] : ['atmo-hifi']);
  if (flagOn) flags.add(CYLINDER_LIGHT_SOURCES_FLAG);
  const r = new Renderer({
    size: { width: W, height: H },
    flags,
    quality,
    view,
    input: null,
    passes: passes.map((p) => ({ id: p.name, module: { default: () => p } })),
  });
  made.push(r);
  await r.start();
  r.setRing(ring);
  await waitFor(() => r.stats.passes.length === passes.length);
  return { r, view, passes };
}

/** Game time at which the ring's first source is at day fraction `f`. */
function timeAtSourceFraction(ring: RingSpec, f: number): number {
  const src = ring.lightSources?.[0];
  if (!src) throw new Error('ring has no light sources');
  return floorMod(f - src.phase, 1) * src.dayLengthS;
}

async function frameAt(
  h: { r: Renderer; view: FakeView },
  timeS: number,
  pose: { s: number; h: number; pitch: number },
): Promise<Uint8Array> {
  h.view.set(
    { ts0: 0, s: pose.s, u: 0, h: pose.h, yaw: Math.PI / 2, pitch: pose.pitch, fovRad: 1.3, timeS },
    true,
  );
  return (await captureFrame(h.r)).rgba;
}

function meanLuma(rgba: Uint8Array): number {
  let sum = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    sum += 0.2126 * (rgba[i] ?? 0) + 0.7152 * (rgba[i + 1] ?? 0) + 0.0722 * (rgba[i + 2] ?? 0);
  }
  return sum / (rgba.length / 4);
}

function diffFraction(a: Uint8Array, b: Uint8Array, threshold: number): number {
  let n = 0;
  for (let i = 0; i < a.length; i += 4) {
    const d = Math.max(
      Math.abs((a[i] ?? 0) - (b[i] ?? 0)),
      Math.abs((a[i + 1] ?? 0) - (b[i + 1] ?? 0)),
      Math.abs((a[i + 2] ?? 0) - (b[i + 2] ?? 0)),
    );
    if (d > threshold) n++;
  }
  return n / (a.length / 4);
}

const base = skyPresetById('orbital').spec;
const banded = buildOneillCylinderRingSpec(base, 'island-three-banded');
const threeStrip = buildOneillCylinderRingSpec(base, 'rama');
// Land strip 0 of the banded preset (sNorm = 1/12), looking along +u and up at the far strips.
const bandedPose = { s: banded.circumferenceM / 12, h: 1_400, pitch: 0.9 };
// A lamp-lit cylinder on an axis-line base ring, and the same ring with the scheme's clock half a day
// out from the lamp's (phase in radians), so at the lamp's night the scheme's hoop would be at full.
const axisBase = withLightKind(base, 'artificial', { kind: 'axis-line', condition: 1 });
// Airless, so the hifi pass's scheme-lit sky-view LUT (outside this task) does not veil the axis.
const hoopRing = buildOneillCylinderRingSpec(
  { ...axisBase, atmosphere: { ...axisBase.atmosphere, density: 0, haze: 0 } },
  'island-three',
);
/** `ring` with its scheme's clock half a day out (phase in radians); its sources keep their own clock. */
function shiftSchemeClock(ring: RingSpec): RingSpec {
  return ring.light.kind === 'artificial'
    ? {
        ...ring,
        light: {
          kind: 'artificial',
          artificial: { ...ring.light.artificial, phase: ring.light.artificial.phase + Math.PI },
        },
      }
    : ring;
}
const hoopShifted = shiftSchemeClock(hoopRing);
const hoopPose = { s: 0, h: 600, pitch: 0.9 };

function brightPixels(rgba: Uint8Array, luma: number): number {
  let n = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    const l = 0.2126 * (rgba[i] ?? 0) + 0.7152 * (rgba[i + 1] ?? 0) + 0.0722 * (rgba[i + 2] ?? 0);
    if (l >= luma) n++;
  }
  return n;
}
const threeStripPose = { s: 0, h: 600, pitch: 0.9 };

for (const kind of ['sky', 'hifi'] as const) {
  describe(`${kind === 'sky' ? 'SkyPass' : 'HifiSkyPass'} under ?flags=cylinder-light-sources (WebGPU)`, () => {
    it('receives the flag from the Renderer and leaves the open ring bit-identical', async (t) => {
      if (!(await hasWebGpu())) return t.skip();
      const off = await makeRenderer(kind, base, false, 'high');
      const on = await makeRenderer(kind, base, true, 'high');
      const skyOn = on.passes.at(-1) as RenderPass & { cylinderLightSources: boolean };
      const skyOff = off.passes.at(-1) as RenderPass & { cylinderLightSources: boolean };
      expect(skyOn.cylinderLightSources).toBe(true);
      expect(skyOff.cylinderLightSources).toBe(false);
      const pose = { s: 0, h: 320, pitch: 0.5 };
      for (const f of [0, 0.5]) {
        const a = await frameAt(off, f * 86_400, pose);
        const b = await frameAt(on, f * 86_400, pose);
        expect(diffFraction(a, b, 0)).toBe(0);
      }
    });

    it('lights the banded cylinder from its window mirrors: day differs from the scheme, night is dark', async (t) => {
      if (!(await hasWebGpu())) return t.skip();
      const off = await makeRenderer(kind, banded, false, 'high');
      const on = await makeRenderer(kind, banded, true, 'high');
      const noon = timeAtSourceFraction(banded, 0.5);
      const night = timeAtSourceFraction(banded, 0.95);
      const onNoon = await frameAt(on, noon, bandedPose);
      const onNight = await frameAt(on, night, bandedPose);
      const offNoon = await frameAt(off, noon, bandedPose);
      expect(diffFraction(onNoon, offNoon, 6)).toBeGreaterThan(0.02);
      expect(meanLuma(onNoon)).toBeGreaterThan(meanLuma(onNight) + 4);
    });

    it('lights the three-strip preset from its axial lamp, following the lamp cycle, and the tiers agree', async (t) => {
      if (!(await hasWebGpu())) return t.skip();
      const hero = await makeRenderer(kind, threeStrip, true, 'high');
      const laptop = await makeRenderer(kind, threeStrip, true, 'low');
      const noon = timeAtSourceFraction(threeStrip, 0.5);
      const night = timeAtSourceFraction(threeStrip, 0);
      const heroNoon = await frameAt(hero, noon, threeStripPose);
      const heroNight = await frameAt(hero, night, threeStripPose);
      expect(meanLuma(heroNoon)).toBeGreaterThan(meanLuma(heroNight) + 4);
      // The lamp, not the ring's scheme, draws it: the visible lamp line and its light differ.
      const off = await makeRenderer(kind, threeStrip, false, 'high');
      expect(diffFraction(heroNoon, await frameAt(off, noon, threeStripPose), 6)).toBeGreaterThan(
        0.01,
      );
      // A lamp-only list has no strip loop, so the tiers draw the same frame; quality may still change other settings of the pass, so allow a small tolerance.
      const laptopNoon = await frameAt(laptop, noon, threeStripPose);
      expect(Math.abs(meanLuma(laptopNoon) - meanLuma(heroNoon))).toBeLessThan(6);
    });

    it('draws no scheme hoop beside the lamp on an axis-line base ring', async (t) => {
      if (!(await hasWebGpu())) return t.skip();
      expect(hoopShifted).not.toBe(hoopRing);
      const lampNight = timeAtSourceFraction(hoopRing, 0);
      // Flag off, the shifted scheme's hoop is lit at the lamp's night: the pose sees it.
      const off = await makeRenderer(kind, hoopShifted, false, 'high');
      expect(brightPixels(await frameAt(off, lampNight, hoopPose), 120)).toBeGreaterThan(20);
      // Flag on, only the (dark) lamp is drawn on the axis: the frame does not depend on the
      // scheme's own clock, so the hoop at full and the hoop dark give the same pixels.
      const shifted = await frameAt(
        await makeRenderer(kind, hoopShifted, true, 'high'),
        lampNight,
        hoopPose,
      );
      const aligned = await frameAt(
        await makeRenderer(kind, hoopRing, true, 'high'),
        lampNight,
        hoopPose,
      );
      expect(diffFraction(shifted, aligned, 0)).toBe(0);
      expect(brightPixels(shifted, 120)).toBe(0);
    });

    if (kind === 'hifi') {
      it('leaves the air dark at the lamp night whatever the scheme clock says (prepare pass, lookup tables)', async (t) => {
        if (!(await hasWebGpu())) return t.skip();
        // The same pose and rings as above, with air: the hifi prepare pass's sky-view table and froxels are lit from the frame light, so the scheme's hoop at full does not light the air.
        const airAligned = buildOneillCylinderRingSpec(axisBase, 'island-three');
        const airShifted = shiftSchemeClock(airAligned);
        expect(airShifted).not.toBe(airAligned);
        const lampNight = timeAtSourceFraction(airAligned, 0);
        const off = meanLuma(
          await frameAt(await makeRenderer(kind, airShifted, false, 'high'), lampNight, hoopPose),
        );
        const shifted = meanLuma(
          await frameAt(await makeRenderer(kind, airShifted, true, 'high'), lampNight, hoopPose),
        );
        const aligned = meanLuma(
          await frameAt(await makeRenderer(kind, airAligned, true, 'high'), lampNight, hoopPose),
        );
        console.log(`hifi air at lamp night: flag off ${off}, on ${shifted}, aligned ${aligned}`);
        // Software WebGPU: flag off 222 (the scheme's noon air), flag on 5.1; without the multiple-
        // scattering scale (hifiMultiScatterScale) the lamp-off air still reached 31.7.
        expect(off).toBeGreaterThan(100);
        expect(shifted).toBeLessThan(12);
        expect(Math.abs(shifted - aligned)).toBeLessThan(1);
      });
    }
  });
}
