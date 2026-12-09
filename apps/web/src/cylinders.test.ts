import { formatAddress, parseAddress } from '@arcward/address';
import { shellOf } from '@arcward/core';
import { presets } from '@arcward/ringspec';
import { describe, expect, it } from 'vitest';
import { computeSlabThicknessM } from './flags/audio-ambience.ts';
import { computeHotSwapTransform } from './instant-class-switch/transform.ts';
import { computeTransitAirDensity } from './transit/audio.ts';
import { addressFromView, buildRing, placeFromAddress, timeForT } from './world.ts';

describe('apps/web cylinder address, hot-swap clamp, and audio atmosphere integration', () => {
  it('round-trips cylinder classes and windowDeck modes through buildRing, placeFromAddress, addressFromView, and URL formatting', () => {
    for (const cfg of [
      { ringClass: 'oneill', windowDeck: 'walkable' as const },
      { ringClass: 'oneill', windowDeck: 'walled' as const },
      { ringClass: 'colony-closed', windowDeck: undefined },
      { ringClass: 'rama', windowDeck: undefined },
      { ringClass: 'topopolis', windowDeck: undefined },
    ]) {
      const preset = presets[cfg.ringClass];
      expect(preset).toBeDefined();
      const overrides = {
        ...preset,
        ...(cfg.windowDeck ? { windowDeck: cfg.windowDeck } : {}),
      };
      const { spec } = buildRing(`${cfg.ringClass}-hub`, overrides);
      const initialPlace = placeFromAddress(spec, {
        ring: `${cfg.ringClass}-hub`,
        overrides,
        flags: [],
      });
      expect(initialPlace).not.toBeNull();
      if (!initialPlace) throw new Error('expected initial placement');

      const addr = addressFromView(
        spec,
        { ring: `${cfg.ringClass}-hub`, overrides, flags: [] },
        {
          pos: initialPlace.pos,
          look: initialPlace.look,
          timeS: timeForT(spec, initialPlace.pos, 0.5),
        },
      );
      const url = formatAddress(addr);
      const parsed = parseAddress(url);
      expect('error' in parsed).toBe(false);
      if (!('error' in parsed)) {
        expect(parsed.overrides.ringClass).toBe(cfg.ringClass);
        if (cfg.windowDeck) {
          expect(shellOf(spec).windowDeck).toBe(cfg.windowDeck);
          if (cfg.windowDeck === 'walled') {
            expect(url).toContain('windowdeck=walled');
            expect(parsed.overrides.windowDeck).toBe('walled');
          }
        }
      }
    }
  });

  it('clamps 50 km open-ring fly height inside enclosed cylinder cavities during hot-swap', () => {
    const { spec: great } = buildRing('sky-bridge', { ringClass: 'great' });

    for (const id of ['oneill', 'rama'] as const) {
      const { spec: cyl } = buildRing('sky-bridge', { ringClass: id });
      const res = computeHotSwapTransform({
        oldSpec: great,
        newSpec: cyl,
        pos: { ts0: 10, s: 0, u: 0, h: 50_000 },
        look: [0.3, -0.2],
        lastTimeS: 100,
        mode: 'fly',
        oldGroundH: 0,
        newGroundH: 20,
      });
      expect(res.altM).toBeDefined();
      expect(res.altM).toBeLessThanOrEqual(cyl.radiusM * 0.92 + 1e-6);
      expect(res.altM).toBeGreaterThan(20);
    }

    const { spec: topo } = buildRing('sky-bridge', { ringClass: 'topopolis' });
    const topoRes = computeHotSwapTransform({
      oldSpec: great,
      newSpec: topo,
      pos: { ts0: 10, s: 0, u: 0, h: 120_000 },
      look: [0.3, -0.2],
      lastTimeS: 100,
      mode: 'fly',
      oldGroundH: 0,
      newGroundH: 20,
    });
    expect(topoRes.altM).toBeDefined();
    expect(topoRes.altM).toBeLessThanOrEqual(topo.radiusM * 0.92 + 1e-6);
    expect(topoRes.altM).toBeGreaterThan(20);
  });

  it('treats enclosed cylinder air as pressurized full-radius volume in audio-ambience and transit audio', () => {
    for (const id of ['oneill', 'rama', 'topopolis'] as const) {
      const { spec } = buildRing('air-check', { ringClass: id });
      expect(spec.rimWallHeightM).toBe(0);
      expect(computeSlabThicknessM(spec, 30_000)).toBeCloseTo(spec.radiusM, 6);
      expect(computeTransitAirDensity(spec, 200)).toBeGreaterThan(0.7);
      expect(computeTransitAirDensity(spec, 2_000)).toBeGreaterThan(0.1);
      expect(computeTransitAirDensity(spec, spec.radiusM)).toBe(0);
    }
  });

  it('preserves ?spin= override across addressFromView/formatAddress/parseAddress while keeping geological baseline spec intact', () => {
    const parsed = parseAddress('/r/oneill-spin?class=oneill&spin=100');
    expect('error' in parsed).toBe(false);
    if ('error' in parsed) throw new Error('unexpected parse error');

    const baseline = buildRing('oneill-spin', { ringClass: 'oneill' }).spec;
    const { spec, corrected } = buildRing(parsed.ring, parsed.overrides);
    expect(corrected.spinMps).toBe(100);
    expect(spec.spinMps).toBe(baseline.spinMps);
    expect(spec.gravityG).toBe(baseline.gravityG);

    const place = placeFromAddress(spec, { ...parsed, overrides: corrected });
    expect(place).not.toBeNull();
    if (!place) throw new Error('expected placement');

    const addr = addressFromView(
      spec,
      { ...parsed, overrides: corrected },
      { pos: place.pos, look: place.look, timeS: timeForT(spec, place.pos, 0.25) },
    );
    const formatted = formatAddress(addr);
    expect(formatted).toContain('spin=100');
    const reparsed = parseAddress(formatted);
    expect('error' in reparsed).toBe(false);
    if (!('error' in reparsed)) {
      expect(reparsed.overrides.spinMps).toBe(100);
    }
  });
});
