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
  });

  it('treats enclosed cylinder air as pressurized full-radius volume in audio-ambience and transit audio', () => {
    for (const id of ['oneill', 'rama'] as const) {
      const { spec } = buildRing('air-check', { ringClass: id });
      expect(spec.rimWallHeightM).toBe(0);
      expect(computeSlabThicknessM(spec, 30_000)).toBeCloseTo(spec.radiusM, 6);
      expect(computeTransitAirDensity(spec, 200)).toBeGreaterThan(0.7);
      expect(computeTransitAirDensity(spec, 2_000)).toBeGreaterThan(0.1);
      expect(computeTransitAirDensity(spec, spec.radiusM)).toBe(0);
    }
  });
});
