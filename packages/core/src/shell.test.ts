import { describe, expect, it } from 'vitest';
import type { RingShell } from './ring-spec.ts';
import {
  DEFAULT_OPEN_SHELL,
  hasWindowStrips,
  isEnclosedShell,
  shellOf,
  stripInfoAt,
} from './shell.ts';

const ONEILL_SHELL: RingShell = {
  enclosure: 'enclosed',
  endcapShape: 'hemisphere',
  endcapFeatures: 'docking-hub',
  stripCount: 3,
  windowFraction: 0.5,
  stripPhaseRad: 0,
  windowDeck: 'walkable',
  macroLayout: 'standard',
  reliefScale: 0.25,
};

describe('shell helpers', () => {
  it('resolves default open shell when spec.shell is omitted', () => {
    expect(shellOf({})).toBe(DEFAULT_OPEN_SHELL);
    expect(isEnclosedShell({})).toBe(false);
    expect(hasWindowStrips(DEFAULT_OPEN_SHELL)).toBe(false);
    expect(hasWindowStrips(undefined)).toBe(false);

    expect(shellOf({ shell: ONEILL_SHELL })).toBe(ONEILL_SHELL);
    expect(isEnclosedShell({ shell: ONEILL_SHELL })).toBe(true);
    expect(hasWindowStrips(ONEILL_SHELL)).toBe(true);
  });

  it('always classifies open or stripCount=0 shells as land', () => {
    for (const s of [0, 0.25, 0.5, 0.99, -0.3, Number.NaN]) {
      const info = stripInfoAt(s, DEFAULT_OPEN_SHELL);
      expect(info.zone).toBe('land');
      expect(info.landBlend).toBe(1);
    }
    const closedShell: RingShell = { ...ONEILL_SHELL, stripCount: 0, windowFraction: 0 };
    expect(hasWindowStrips(closedShell)).toBe(false);
    expect(stripInfoAt(0.5, closedShell).zone).toBe('land');
  });

  it("classifies 3-strip 50% window O'Neill layout accurately across wraparound", () => {
    for (let i = 0; i < 3; i++) {
      const landCenter = stripInfoAt(i / 3, ONEILL_SHELL);
      expect(landCenter.zone).toBe('land');
      expect(landCenter.stripIndex).toBe(i);
      expect(landCenter.deltaRad).toBeCloseTo(0, 12);
      expect(landCenter.landBlend).toBe(1);

      const windowCenter = stripInfoAt((i + 0.5) / 3, ONEILL_SHELL);
      expect(windowCenter.zone).toBe('window');
      expect(windowCenter.landBlend).toBe(0);
    }

    // Wraparound at sNorm = 1 and negative sNorm matches sNorm = 0.
    const wrapHigh = stripInfoAt(1.0, ONEILL_SHELL);
    const wrapNeg = stripInfoAt(-1 / 3, ONEILL_SHELL);
    expect(wrapHigh.zone).toBe('land');
    expect(wrapHigh.stripIndex).toBe(0);
    expect(wrapNeg.zone).toBe('land');
    expect(wrapNeg.stripIndex).toBe(2);

    // Sill transition just inside +-30 deg (pi/6 rad) edge of strip 0:
    // period = 2*pi/3, halfLand = pi/6, sillWidth = 0.04 * pi.
    // Pick deltaRad inside the sill band (deltaRad = pi/6 - 0.02*pi => sNorm = (pi/6 - 0.02*pi)/(2*pi)).
    const edgeSNorm = (Math.PI / 6 - 0.02 * Math.PI) / (2 * Math.PI);
    const sillInner = stripInfoAt(edgeSNorm, ONEILL_SHELL);
    const sillOuter = stripInfoAt(edgeSNorm + 0.005, ONEILL_SHELL);
    expect(sillInner.zone).toBe('sill');
    expect(sillInner.landBlend).toBeGreaterThan(0);
    expect(sillInner.landBlend).toBeLessThan(1);
    expect(sillOuter.zone).toBe('sill');
    expect(sillOuter.landBlend).toBeLessThan(sillInner.landBlend);
  });

  it('respects stripPhaseRad offset and guards non-finite sNorm', () => {
    const shifted: RingShell = { ...ONEILL_SHELL, stripPhaseRad: Math.PI / 3 };
    // Centre of strip 0 moved to theta = pi/3 => sNorm = 1/6.
    const center = stripInfoAt(1 / 6, shifted);
    expect(center.zone).toBe('land');
    expect(center.stripIndex).toBe(0);
    expect(center.deltaRad).toBeCloseTo(0, 12);
    // At sNorm = 0 we are now at a window centre.
    expect(stripInfoAt(0, shifted).zone).toBe('window');

    const bad = stripInfoAt(Number.NaN, ONEILL_SHELL);
    expect(bad.zone).toBe('land');
    expect(bad.landBlend).toBe(1);
  });
});
