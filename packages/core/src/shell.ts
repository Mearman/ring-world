// Pure structural helpers for alternating land/window cylinder strips and enclosure queries.
import { floorMod } from './coords.ts';
import type { RingShell, RingSpec } from './ring-spec.ts';

const TWO_PI = 2 * Math.PI;

/** Default hull contract for classic open-rim rings when `spec.shell` is omitted. */
export const DEFAULT_OPEN_SHELL: Readonly<RingShell> = Object.freeze({
  enclosure: 'open-rim',
  endcapShape: 'flat',
  endcapFeatures: 'none',
  stripCount: 0,
  windowFraction: 0,
  stripPhaseRad: 0,
  windowDeck: 'walkable',
  macroLayout: 'standard',
  reliefScale: 1,
});

export type StripZone = 'land' | 'sill' | 'window';

export interface StripInfo {
  zone: StripZone;
  /** Zero-based index of the nearest land+window strip pair. */
  stripIndex: number;
  /** Signed circumferential offset from the centre of land strip `stripIndex`, radians. */
  deltaRad: number;
  /** Signed angular distance inside the land strip edge (`> 0` on land, `< 0` on window), radians. */
  signedLandRad: number;
  /** Smooth relief mask: 1 on interior land, smoothstep 0..1 across sill, 0 on window strips. */
  landBlend: number;
  /** Angular period of one land+window strip pair, radians. */
  stripPeriodRad: number;
  /** Half-width of a land strip, radians. */
  stripHalfLandRad: number;
  /** Normalised s in [0, 1) of the centre of land strip `stripIndex`. */
  nearestLandCenterSNorm: number;
}

/** Returns `spec.shell` when present or `DEFAULT_OPEN_SHELL` for classic open-rim rings. */
export function shellOf(spec: Pick<RingSpec, 'shell'>): RingShell {
  return spec.shell ?? DEFAULT_OPEN_SHELL;
}

/** Returns `true` when the habitat is an enclosed cylinder (`enclosure === 'enclosed'`). */
export function isEnclosedShell(spec: Pick<RingSpec, 'shell'>): boolean {
  return spec.shell?.enclosure === 'enclosed';
}

/** Returns `true` when the shell has alternating glazed window strips around the circumference. */
export function hasWindowStrips(shell: RingShell | undefined): boolean {
  return (
    shell !== undefined &&
    Number.isFinite(shell.stripCount) &&
    shell.stripCount > 0 &&
    Number.isFinite(shell.windowFraction) &&
    shell.windowFraction > 0
  );
}

/**
 * Classifies normalised ring coordinate `sNorm` within alternating land/window strips.
 * Shells without window strips always return `'land'` with `landBlend = 1`.
 */
export function stripInfoAt(sNorm: number, shell: RingShell | undefined): StripInfo {
  if (!hasWindowStrips(shell) || !shell || !Number.isFinite(sNorm)) {
    return {
      zone: 'land',
      stripIndex: 0,
      deltaRad: 0,
      signedLandRad: Math.PI,
      landBlend: 1,
      stripPeriodRad: TWO_PI,
      stripHalfLandRad: Math.PI,
      nearestLandCenterSNorm: 0,
    };
  }

  const count = Math.max(1, Math.round(shell.stripCount));
  const winFrac = Math.min(0.7, Math.max(0, shell.windowFraction));
  const period = TWO_PI / count;
  const halfLand = ((1 - winFrac) * period) / 2;
  const sillWidth = Math.min(0.06 * period, halfLand * 0.25);

  const sWrapped = floorMod(sNorm, 1);
  const theta = sWrapped * TWO_PI;
  const phase = Number.isFinite(shell.stripPhaseRad) ? shell.stripPhaseRad : 0;
  const phi = floorMod(theta - phase + period * 0.5, TWO_PI);
  const rawIdx = Math.floor(phi / period);
  const stripIndex = Math.min(count - 1, Math.max(0, rawIdx));
  const deltaRad = phi - stripIndex * period - period * 0.5;
  const signedLandRad = halfLand - Math.abs(deltaRad);
  const nearestLandCenterSNorm = floorMod((phase + stripIndex * period) / TWO_PI, 1);

  if (signedLandRad < 0) {
    return {
      zone: 'window',
      stripIndex,
      deltaRad,
      signedLandRad,
      landBlend: 0,
      stripPeriodRad: period,
      stripHalfLandRad: halfLand,
      nearestLandCenterSNorm,
    };
  }

  if (sillWidth > 0 && signedLandRad < sillWidth) {
    const t = signedLandRad / sillWidth;
    const landBlend = t * t * (3 - 2 * t);
    return {
      zone: 'sill',
      stripIndex,
      deltaRad,
      signedLandRad,
      landBlend,
      stripPeriodRad: period,
      stripHalfLandRad: halfLand,
      nearestLandCenterSNorm,
    };
  }

  return {
    zone: 'land',
    stripIndex,
    deltaRad,
    signedLandRad,
    landBlend: 1,
    stripPeriodRad: period,
    stripHalfLandRad: halfLand,
    nearestLandCenterSNorm,
  };
}
