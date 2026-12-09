// Pure deterministic world function: layers 1..4 of M1 (plan section 7, design 03).
// Only exact arithmetic and @arcward/detmath: no Math.sin/cos/exp/log/pow/atan2 or **.
import {
  type CoarseSample,
  floorMod,
  type MaterialId,
  stripInfoAt,
  TILE_BASE_M,
  TILE_LEVELS,
} from '@arcward/core';
import { clamp, dcos, dhypot, dsin, lerp, smoothstep } from '@arcward/detmath';
import { fbm2, ridged2 } from '@arcward/noise';
import { hash2, toUnit } from '@arcward/rng';
import {
  BUILDER_HEIGHT_SCALE_M,
  createProvinceBlend,
  evalBuilderRaw,
  LOCAL_CELL0_M,
  LOCAL_GAIN,
  LOCAL_TILES_PER_CELL0,
  type ProvinceStyleEntry,
  type RingContext,
  sampleProvinceInto,
  TERRACE_STRENGTH,
  TERRAIN_OCTAVES,
} from '../context/ring-context.ts';
import { GULLY_DEPTH_M } from '../water/carve/streams.ts';
import { carvePoint, type WaterInfo } from '../water/carve/valley.ts';
import { evalBaseHeightScalarWasm } from './wasm/scalar-runtime.ts';

const TWO_PI = 2 * Math.PI;
const INV_TWO_PI = 1 / TWO_PI;
const INV_TILE_BASE = 1 / TILE_BASE_M; // 2^-6, exact
const INV_LOCAL_TILES = 1 / LOCAL_TILES_PER_CELL0; // 2^-6, exact
const INV_LOCAL_CELL0 = 1 / LOCAL_CELL0_M; // 2^-12, exact

const RIM_START = 0.78;
const RIM_BASE_HEIGHT_M = 2600;
const RIM_MOD_HEIGHT_M = 600;

// Precomputed total weight sum of all TERRAIN_OCTAVES octaves (exact arithmetic, no Math.pow).
const TOTAL_OCTAVE_NORM = (() => {
  let norm = 0;
  let amp = 1;
  for (let i = 0; i < TERRAIN_OCTAVES; i++) {
    norm += amp;
    amp *= LOCAL_GAIN;
  }
  return norm;
})();

// Module-level transient scratch for allocation-free per-sample province blending & normalisation.
const scratchBlend = createProvinceBlend();
const normCoord = { ts0: 0, s: 0 };

function assertValidContext(ctx: RingContext): void {
  if (
    !ctx ||
    typeof ctx !== 'object' ||
    !Number.isFinite(ctx.tilesAround0) ||
    ctx.tilesAround0 <= 0 ||
    !Number.isFinite(ctx.invTilesAround0) ||
    ctx.invTilesAround0 <= 0 ||
    !Number.isFinite(ctx.invHalfWidthM) ||
    ctx.invHalfWidthM <= 0
  ) {
    throw new RangeError('terrain: invalid or degenerate RingContext');
  }
}

function normaliseTsS(ctx: RingContext, ts0: number, s: number): void {
  assertValidContext(ctx);
  const tilesAround0 = ctx.tilesAround0;
  let nTs0 = Number.isFinite(ts0) ? ts0 : 0;
  let nS = Number.isFinite(s) ? s : 0;
  if (nS < 0 || nS >= TILE_BASE_M) {
    let carry = Math.floor(nS / TILE_BASE_M);
    nS -= carry * TILE_BASE_M;
    if (nS >= TILE_BASE_M) {
      nS = 0;
      carry += 1;
    } else if (nS < 0) {
      nS = 0;
    }
    if (carry < 0 || carry >= tilesAround0) {
      carry = floorMod(carry, tilesAround0);
    }
    if (nTs0 < 0 || nTs0 >= tilesAround0) {
      nTs0 = floorMod(nTs0, tilesAround0);
    }
    nTs0 += carry;
  }
  if (nTs0 < 0 || nTs0 >= tilesAround0) {
    nTs0 = floorMod(nTs0, tilesAround0);
  }
  normCoord.ts0 = nTs0;
  normCoord.s = nS;
}

/**
 * Tile levels whose octave count is at least this get the small gullies (levels 0 to 2, at
 * most 4 m between samples); coarser samples would only alias them.
 */
export const GULLY_MIN_OCTAVES = TERRAIN_OCTAVES - 2;

/** Number of local terrain octaves evaluated for a tile of `level` (0..12: 12 down to 0). */
export function octavesForLevel(level: number): number {
  if (Number.isNaN(level)) return 0;
  const o = TERRAIN_OCTAVES - Math.floor(level);
  if (o < 0) return 0;
  if (o > TERRAIN_OCTAVES) return TERRAIN_OCTAVES;
  return o;
}

/**
 * Exact upper bound on the height difference between `coarseLevel` and `fineLevel`
 * (default 0, full detail) from the omitted local terrain octaves, in metres.
 */
export function omittedOctaveBound(ctx: RingContext, coarseLevel: number, fineLevel = 0): number {
  assertValidContext(ctx);
  const start = octavesForLevel(coarseLevel);
  const end = octavesForLevel(fineLevel);
  if (end <= start) return 0;
  let amp = 1;
  for (let i = 0; i < start; i++) amp *= LOCAL_GAIN;
  let omitted = 0;
  for (let i = start; i < end; i++) {
    omitted += amp;
    amp *= LOCAL_GAIN;
  }
  const maxTerrace =
    Number.isFinite(ctx.maxTerraceDisplacementM) && ctx.maxTerraceDisplacementM > 0
      ? ctx.maxTerraceDisplacementM
      : 0;
  const maxAmp =
    Number.isFinite(ctx.maxProvinceAmplitudeM) && ctx.maxProvinceAmplitudeM > 0
      ? ctx.maxProvinceAmplitudeM
      : 0;
  const terraceMargin = start === 0 ? maxTerrace : 0;
  // Carving to the water changes the ground with slope at most 1 in the base height, so it
  // keeps this bound, except the gullies, which only fine levels draw.
  const gullyMargin = start < GULLY_MIN_OCTAVES && end >= GULLY_MIN_OCTAVES ? GULLY_DEPTH_M : 0;
  return maxAmp * (omitted / TOTAL_OCTAVE_NORM) + terraceMargin + gullyMargin;
}

/** Row-invariant quadratic rim blend weight for `|uNorm|`. */
export function evalRimScale(uAbs: number): number {
  if (!(uAbs > RIM_START)) return 0;
  if (!Number.isFinite(uAbs)) return 1;
  const rimT = smoothstep(RIM_START, 1.0, uAbs);
  return rimT * rimT;
}

/** Layer 3: rising spill mountains of returned sediment near the rim walls (|uNorm| -> 1). */
export function evalRimHeight(uAbs: number, builderRaw: number): number {
  const scale = evalRimScale(uAbs);
  if (scale === 0) return 0;
  const clamped = Number.isFinite(builderRaw) ? clamp(builderRaw, -1, 1) : 0;
  return scale * (RIM_BASE_HEIGHT_M + RIM_MOD_HEIGHT_M * clamped);
}

/** Structural glazed window-strip deck height above datum (always above 0 m sea level). */
export const WINDOW_DECK_HEIGHT_M = 0.5;

/** Rim blend weight aware of enclosure (`0` on enclosed cylinders). */
export function evalRimScaleFor(ctx: RingContext, uAbs: number): number {
  return ctx.isEnclosed ? 0 : evalRimScale(uAbs);
}

/** Rim spill height aware of enclosure (`0` on enclosed cylinders). */
export function evalRimHeightFor(ctx: RingContext, uAbs: number, builderRaw: number): number {
  return ctx.isEnclosed ? 0 : evalRimHeight(uAbs, builderRaw);
}

/** Smooth 0..1 mask inside longitudinal wall light trenches for `linear-strips` cylinders. */
export function isTrenchPoint(ctx: RingContext, sNorm: number, uNorm: number): number {
  if (ctx.spec.light.kind !== 'artificial' || ctx.spec.light.artificial.kind !== 'linear-strips') {
    return 0;
  }
  const art = ctx.spec.light.artificial;
  const trenchPairs = Math.max(1, Math.min(6, Math.round((art.trenchCount ?? 6) / 2)));
  const rawGap = art.midbandGapNorm;
  const gapHalf = clamp(rawGap !== undefined && Number.isFinite(rawGap) ? rawGap : 0, 0, 0.8) * 0.5;
  const rawPhase = art.stripPhaseRad;
  const phaseRad = rawPhase !== undefined && Number.isFinite(rawPhase) ? rawPhase : 0;
  const rawHalfW = art.stripHalfWidthRad;
  const halfW = clamp(
    rawHalfW !== undefined && Number.isFinite(rawHalfW) ? rawHalfW : 0.018,
    0.004,
    0.12,
  );

  const uAbs = uNorm < 0 ? -uNorm : uNorm;
  const axialMask =
    smoothstep(gapHalf + 0.005, gapHalf + 0.02, uAbs) * (1 - smoothstep(0.905, 0.925, uAbs));
  if (axialMask <= 0) return 0;

  const sWrap = sNorm >= 0 && sNorm < 1 ? sNorm : floorMod(sNorm, 1);
  const theta = sWrap * TWO_PI;
  const period = TWO_PI / trenchPairs;
  const phi = floorMod(theta - phaseRad + period * 0.5, period) - period * 0.5;
  const minD = phi < 0 ? -phi : phi;
  const angMask = 1 - smoothstep(halfW * 0.75, halfW * 1.35, minD);
  return axialMask * angMask;
}

function evalAnnularSeaMacroHeight(
  ctx: RingContext,
  sNorm: number,
  uNorm: number,
  builderRaw: number,
): number {
  const art =
    ctx.spec.light.kind === 'artificial' && ctx.spec.light.artificial.kind === 'linear-strips'
      ? ctx.spec.light.artificial
      : null;
  const seaHalfU =
    art &&
    art.midbandGapNorm !== undefined &&
    Number.isFinite(art.midbandGapNorm) &&
    art.midbandGapNorm > 0
      ? clamp(art.midbandGapNorm * 0.5, 0.06, 0.35)
      : 0.12;
  const clampedRaw = Number.isFinite(builderRaw) ? clamp(builderRaw, -1, 1) : 0;
  const northPlain = 45 + clampedRaw * 18;
  const seaBedBase = -60 + clampedRaw * 12;
  const southPlain = 500 + clampedRaw * 24;

  // Central island ("New York") around (sNorm = 0.5, uNorm = 0) inside the Cylindrical Sea.
  const dsRaw = floorMod(sNorm - 0.5 + 0.5, 1) - 0.5;
  const ds = dsRaw < 0 ? -dsRaw : dsRaw;
  const du = uNorm < 0 ? -uNorm : uNorm;
  const islR = dhypot(ds / 0.032, du / (seaHalfU * 0.42));
  const isl = 1 - smoothstep(0.65, 1.0, islR);
  const seaBed = lerp(seaBedBase, 22, isl);

  // North plain tapers into sea around +seaHalfU; South plain drops sharply down a 500 m cliff at -seaHalfU.
  const northMask = smoothstep(seaHalfU - 0.015, seaHalfU + 0.025, uNorm);
  const southMask = 1 - smoothstep(-seaHalfU - 0.016, -seaHalfU + 0.004, uNorm);
  const macro = seaBed + northMask * (northPlain - seaBed) + southMask * (southPlain - seaBed);
  return macro - 16 * isTrenchPoint(ctx, sNorm, uNorm);
}

/** Four longitudinal alternating-flow rivers spaced evenly around the topopolis circumference. */
export const TOPOPOLIS_RIVER_COUNT = 4;
/** Half-width of each topopolis river's main submerged channel in normalised circumference units. */
export const TOPOPOLIS_RIVER_HALF_W = 0.008;
/** Half-width of each river's floodplain corridor (water classification & noise suppression). */
export const TOPOPOLIS_FLOODPLAIN_W = 0.022;
/** Half-width from river centerline to the dry inter-river upland plateau. */
export const TOPOPOLIS_UPLAND_W = 0.058;
/** Normalised |uNorm| threshold where mountain-disguised segment barrier walls begin rising. */
export const TOPOPOLIS_BARRIER_START_U = 0.945;

export interface TopopolisRiverInfo {
  riverIndex: number;
  flowDirU: number;
  centerS: number;
  distS: number;
  signedDistS: number;
  slopeSPerU: number;
}

const TAU = 2 * Math.PI;
const TOPO_SEED_SALT = 0x544f_504f;
const TOPO_FREQ_1 = 3 * TAU;
const TOPO_FREQ_2 = 7 * TAU;

/** Deterministic nearest meandering river metadata at `(sNorm, uNorm)` on a topopolis-rivers habitat. */
export function topopolisRiverInfoInto(
  ctx: RingContext,
  sNorm: number,
  uNorm: number,
  out: TopopolisRiverInfo,
): TopopolisRiverInfo {
  const sWrap = floorMod(sNorm, 1);
  const uClamp = clamp(uNorm, -1, 1);
  let bestK = 0;
  let bestAbs = 1;
  let bestSigned = 0;
  let bestCenter = 0;
  let bestSlope = 0;
  for (let k = 0; k < TOPOPOLIS_RIVER_COUNT; k++) {
    const ph0 = toUnit(hash2(ctx.builderSeed ^ TOPO_SEED_SALT, k, 1)) * TAU;
    const ph1 = toUnit(hash2(ctx.builderSeed ^ TOPO_SEED_SALT, k, 2)) * TAU;
    const a1 = uClamp * TOPO_FREQ_1 + ph0;
    const a2 = uClamp * TOPO_FREQ_2 + ph1;
    const center = floorMod(k / TOPOPOLIS_RIVER_COUNT + 0.016 * dsin(a1) + 0.006 * dsin(a2), 1);
    let delta = sWrap - center;
    if (delta >= 0.5) delta -= 1;
    else if (delta < -0.5) delta += 1;
    const dAbs = Math.abs(delta);
    if (dAbs < bestAbs) {
      bestAbs = dAbs;
      bestSigned = delta;
      bestK = k;
      bestCenter = center;
      bestSlope = 0.016 * TOPO_FREQ_1 * dcos(a1) + 0.006 * TOPO_FREQ_2 * dcos(a2);
    }
  }
  out.riverIndex = bestK;
  out.flowDirU = (bestK & 1) === 0 ? 1 : -1;
  out.centerS = bestCenter;
  out.distS = bestAbs;
  out.signedDistS = bestSigned;
  out.slopeSPerU = bestSlope;
  return out;
}

/** Convenience allocating wrapper around `topopolisRiverInfoInto`. */
export function topopolisRiverInfoAt(
  ctx: RingContext,
  sNorm: number,
  uNorm: number,
): TopopolisRiverInfo {
  return topopolisRiverInfoInto(ctx, sNorm, uNorm, {
    riverIndex: 0,
    flowDirU: 1,
    centerS: 0,
    distS: 1,
    signedDistS: 0,
    slopeSPerU: 0,
  });
}

const topopolisInfoScratch: TopopolisRiverInfo = {
  riverIndex: 0,
  flowDirU: 1,
  centerS: 0,
  distS: 1,
  signedDistS: 0,
  slopeSPerU: 0,
};

function topopolisChannelMaskInto(ctx: RingContext, sNorm: number, uNorm: number): number {
  const info = topopolisRiverInfoInto(ctx, sNorm, uNorm, topopolisInfoScratch);
  return 1 - smoothstep(TOPOPOLIS_RIVER_HALF_W * 0.75, TOPOPOLIS_FLOODPLAIN_W, info.distS);
}

/** Macro elevation for topopolis-rivers: 4 meandering rivers, dry uplands, and notched end barriers. */
export function evalTopopolisRiversMacroHeight(
  ctx: RingContext,
  sNorm: number,
  uNorm: number,
  raw: number,
): number {
  const info = topopolisRiverInfoInto(ctx, sNorm, uNorm, topopolisInfoScratch);
  const d = info.distS;

  const bankT = smoothstep(TOPOPOLIS_RIVER_HALF_W * 0.55, TOPOPOLIS_RIVER_HALF_W * 1.15, d);
  const floodT = smoothstep(TOPOPOLIS_RIVER_HALF_W * 1.15, TOPOPOLIS_FLOODPLAIN_W, d);
  const uplandT = smoothstep(TOPOPOLIS_FLOODPLAIN_W, TOPOPOLIS_UPLAND_W, d);

  const rawTerrain = clamp(raw, -0.5, 1.5);
  const riverBed = -45;
  const bankHeight = 14 + rawTerrain * 12;
  const floodplainHeight = 56 + rawTerrain * 55;
  const uplandHeight = 320 + rawTerrain * 240;

  let macro = lerp(riverBed, bankHeight, bankT);
  macro = lerp(macro, floodplainHeight, floodT);
  macro = lerp(macro, uplandHeight, uplandT);

  const uAbs = Math.abs(clamp(uNorm, -1, 1));
  if (uAbs > TOPOPOLIS_BARRIER_START_U) {
    const barrierRamp = smoothstep(TOPOPOLIS_BARRIER_START_U, 0.992, uAbs);
    const notchPass =
      1 - smoothstep(TOPOPOLIS_RIVER_HALF_W * 0.65, TOPOPOLIS_RIVER_HALF_W * 1.85, d);
    const barrierRidge = 2100 + clamp(raw, 0, 1.4) * 520;
    macro += barrierRamp * barrierRidge * (1 - notchPass);
  }

  return macro * ctx.reliefScale;
}

/** Coarse height (macro layout, rim/annular-sea, and window-strip sill taper) at normalised `(sNorm, uNorm)`. */
export function evalCoarseHeightAt(
  ctx: RingContext,
  sNorm: number,
  uNorm: number,
  builderRaw?: number,
): number {
  const sWrap = sNorm >= 0 && sNorm < 1 ? sNorm : floorMod(sNorm, 1);
  const uAbs = uNorm < 0 ? -uNorm : uNorm;
  const raw =
    builderRaw ??
    evalBuilderRaw(
      ctx.builderSeed,
      ctx.builderPeriodS,
      ctx.builderSkew,
      ctx.builderBandPhase,
      ctx.builderBandAmp,
      ctx.builderOctaves,
      sWrap,
      uNorm,
    );
  if (!ctx.hasShellTransforms) {
    return (raw - ctx.builderSeaOffset) * BUILDER_HEIGHT_SCALE_M + evalRimHeight(uAbs, raw);
  }
  let h = ctx.isAnnularSea
    ? evalAnnularSeaMacroHeight(ctx, sWrap, uNorm, raw)
    : ctx.isTopopolisRivers
      ? evalTopopolisRiversMacroHeight(ctx, sWrap, uNorm, raw)
      : (raw - ctx.builderSeaOffset) * BUILDER_HEIGHT_SCALE_M * ctx.reliefScale +
        evalRimHeightFor(ctx, uAbs, raw) * ctx.reliefScale;
  if (ctx.hasWindowStrips) {
    const strip = stripInfoAt(sWrap, ctx.shell);
    h = WINDOW_DECK_HEIGHT_M + (h - WINDOW_DECK_HEIGHT_M) * strip.landBlend;
  }
  return h;
}

/** Snowline elevation in metres for a given normalised across-ring distance `|uNorm|` in [0, 1]. */
export function snowLineForUAbs(uAbs: number): number {
  if (!Number.isFinite(uAbs)) return uAbs === Number.POSITIVE_INFINITY ? 650 : 1100;
  return 1100 - 450 * smoothstep(0.75, 1.0, uAbs);
}

/** Classify M1 surface material using a precomputed row snowline elevation. */
export function classifyMaterialAtSnowLine(
  ctx: RingContext,
  heightM: number,
  slope: number,
  snowLineM: number,
  waterSurfaceM = Number.NaN,
): MaterialId {
  const ids = ctx.materialIds;
  if (!Number.isFinite(heightM)) return ids.water;
  if (heightM <= ctx.waterLevelM || heightM < waterSurfaceM) return ids.water;
  if (!Number.isFinite(slope)) return ids.rock;
  if (ctx.foundationBandM > 0 && heightM <= ctx.foundationBandM && (slope < 0.05 || slope > 1.4)) {
    return ids.foundation;
  }
  if (heightM >= snowLineM && slope < 1.15) return ids.snow;
  if (slope >= 0.55 || heightM >= 700) return ids.rock;
  if (heightM <= 18 && slope < 0.35) return ids.sand;
  return ids.grass;
}

/**
 * Classify M1 surface material from height (m), rise/run slope, and |uNorm| in [0, 1].
 * `waterSurfaceM` is the local water surface (rivers, lakes), NaN where there is none.
 */
export function classifyMaterial(
  ctx: RingContext,
  heightM: number,
  slope: number,
  uAbs: number,
  waterSurfaceM = Number.NaN,
): MaterialId {
  return classifyMaterialAtSnowLine(ctx, heightM, slope, snowLineForUAbs(uAbs), waterSurfaceM);
}

/**
 * Fast-path base height for coarse (`octaveEnd <= 0`) rows using hoisted column `xB`
 * and row `yB` / `bands` / `rimScale` terms; bit-exact with `evalBaseHeightNormalised`.
 */
export function evalCoarseBaseAtHoisted(
  ctx: RingContext,
  xB: number,
  yB: number,
  bands: number,
  rimScale: number,
): number {
  const builderRaw = fbm2(ctx.builderSeed, xB, yB, ctx.builderOctaves) + bands;
  const macroH = (builderRaw - ctx.builderSeaOffset) * BUILDER_HEIGHT_SCALE_M;
  if (rimScale === 0) return macroH;
  const clamped = clamp(builderRaw, -1, 1);
  return macroH + rimScale * (RIM_BASE_HEIGHT_M + RIM_MOD_HEIGHT_M * clamped);
}

/**
 * Ground elevation in metres at an already-normalised coordinate (`ts0` integer in
 * `[0, tilesAround0)`, `s` in `[0, 64)`), stopping local terrain at `octaveEnd` octaves
 * (`0..TERRAIN_OCTAVES`), carved to the rivers and lakes (task worldgen-water-carve).
 */
export function evalHeightNormalised(
  ctx: RingContext,
  ts0: number,
  s: number,
  u: number,
  octaveEnd: number,
): number {
  const base = evalBaseHeightNormalised(ctx, ts0, s, u, octaveEnd);
  return carvePoint(ctx, ts0, s, u, base, octaveEnd >= GULLY_MIN_OCTAVES, null);
}

/**
 * As `evalHeightNormalised`, without the carving: the ground the water network is grown on
 * (rivers first, terrain to fit). Allocates nothing; uses the synchronous WAT scalar kernel
 * when available and falls back to `evalBaseHeightNormalisedTs`.
 */
export function evalBaseHeightNormalised(
  ctx: RingContext,
  ts0: number,
  s: number,
  u: number,
  octaveEnd: number,
): number {
  const wasmH = evalBaseHeightScalarWasm(ctx, ts0, s, u, octaveEnd);
  if (wasmH !== null) return wasmH;
  return evalBaseHeightNormalisedTs(ctx, ts0, s, u, octaveEnd);
}

/** Pure-TypeScript reference implementation of `evalBaseHeightNormalised`. */
export function evalBaseHeightNormalisedTs(
  ctx: RingContext,
  ts0: number,
  s: number,
  u: number,
  octaveEnd: number,
): number {
  assertValidContext(ctx);
  const ts0Safe = Number.isFinite(ts0) ? ts0 : 0;
  const sSafe = Number.isFinite(s) ? s : 0;
  const uSafe = Number.isFinite(u) ? u : 0;
  const tilePosS = ts0Safe + sSafe * INV_TILE_BASE;
  let sNorm = tilePosS * ctx.invTilesAround0;
  if (sNorm >= 1) sNorm = 0;
  const uNorm = uSafe * ctx.invHalfWidthM;
  const uAbs = uNorm < 0 ? -uNorm : uNorm;

  // Layer 1: builder layout (ocean and land bands).
  const builderRaw = evalBuilderRaw(
    ctx.builderSeed,
    ctx.builderPeriodS,
    ctx.builderSkew,
    ctx.builderBandPhase,
    ctx.builderBandAmp,
    ctx.builderOctaves,
    sNorm,
    uNorm,
  );

  if (!ctx.hasShellTransforms) {
    const macroH = (builderRaw - ctx.builderSeaOffset) * BUILDER_HEIGHT_SCALE_M;

    // Layer 3: rim spill mountains.
    const rimH = evalRimHeight(uAbs, builderRaw);

    // Level 12 (262 km tiles) uses 0 local octaves, matching sampleCoarse directly.
    if (octaveEnd <= 0) return macroH + rimH;

    // Layer 2: ring-wide jittered-grid provinces with smooth border weights.
    sampleProvinceInto(ctx, sNorm, uNorm, scratchBlend);
    const amp = scratchBlend.heightAmplitudeM;
    const ridgeW = scratchBlend.ridgeWeight;

    // Layer 4: local terrain (fbm + ridged, octaves cut by tile level).
    let xL = tilePosS * INV_LOCAL_TILES;
    if (xL >= ctx.localPeriodS) xL = 0;
    const yL = uSafe * INV_LOCAL_CELL0;

    // Check whether any active province in the blend applies terracing.
    const styles = ctx.provinceStyles;
    const count = scratchBlend.count;
    const weights = scratchBlend.weights;
    const styleIndices = scratchBlend.styleIndices;
    let hasTerrace = false;
    for (let i = 0; i < count; i++) {
      const style = styles[styleIndices[i] as number] as ProvinceStyleEntry | undefined;
      if (style && style.terraceStepM > 0) {
        hasTerrace = true;
        break;
      }
    }

    if (!hasTerrace) {
      const fbmVal = fbm2(ctx.fbmSeed, xL, yL, ctx.localOctaves, 0, octaveEnd);
      const ridgedVal =
        ridgeW > 0 ? ridged2(ctx.ridgedSeed, xL, yL, ctx.localOctaves, 0, octaveEnd) : 0;
      return macroH + rimH + amp * ((1 - ridgeW) * fbmVal + ridgeW * ridgedVal);
    }

    // Apply terracing strictly to the coarse octave-0 base (which every tile level 0..12
    // evaluates), then add higher octaves linearly so coarse-vs-fine octave additivity
    // holds exact everywhere without nonlinear distortion.
    const fbm0 = fbm2(ctx.fbmSeed, xL, yL, ctx.localOctaves, 0, 1);
    const ridged0 = ridgeW > 0 ? ridged2(ctx.ridgedSeed, xL, yL, ctx.localOctaves, 0, 1) : 0;
    const baseH = macroH + rimH + amp * ((1 - ridgeW) * fbm0 + ridgeW * ridged0);

    let terraceDelta = 0;
    for (let i = 0; i < count; i++) {
      const style = styles[styleIndices[i] as number] as ProvinceStyleEntry | undefined;
      const step = style ? style.terraceStepM : 0;
      if (step > 0) {
        const w = weights[i] as number;
        terraceDelta +=
          w * (-TERRACE_STRENGTH * (step * INV_TWO_PI) * dsin((TWO_PI * baseH) / step));
      }
    }

    if (octaveEnd <= 1) return baseH + terraceDelta;

    const fbmRest = fbm2(ctx.fbmSeed, xL, yL, ctx.localOctaves, 1, octaveEnd);
    const ridgedRest =
      ridgeW > 0 ? ridged2(ctx.ridgedSeed, xL, yL, ctx.localOctaves, 1, octaveEnd) : 0;
    return baseH + terraceDelta + amp * ((1 - ridgeW) * fbmRest + ridgeW * ridgedRest);
  }

  if (octaveEnd <= 0) {
    return evalCoarseHeightAt(ctx, sNorm, uNorm, builderRaw);
  }

  const baseMacro = ctx.isAnnularSea
    ? evalAnnularSeaMacroHeight(ctx, sNorm, uNorm, builderRaw)
    : ctx.isTopopolisRivers
      ? evalTopopolisRiversMacroHeight(ctx, sNorm, uNorm, builderRaw)
      : (builderRaw - ctx.builderSeaOffset) * BUILDER_HEIGHT_SCALE_M * ctx.reliefScale +
        evalRimHeightFor(ctx, uAbs, builderRaw) * ctx.reliefScale;

  sampleProvinceInto(ctx, sNorm, uNorm, scratchBlend);
  const trenchMask = ctx.isAnnularSea ? isTrenchPoint(ctx, sNorm, uNorm) : 0;
  const channelMask = ctx.isTopopolisRivers ? topopolisChannelMaskInto(ctx, sNorm, uNorm) : 0;
  const detailScale =
    ctx.reliefScale * (ctx.isAnnularSea ? 0.25 * (1 - trenchMask) : 1) * (1 - 0.95 * channelMask);
  const amp = scratchBlend.heightAmplitudeM * detailScale;
  const ridgeW = scratchBlend.ridgeWeight;

  let xL = tilePosS * INV_LOCAL_TILES;
  if (xL >= ctx.localPeriodS) xL = 0;
  const yL = uSafe * INV_LOCAL_CELL0;

  const styles = ctx.provinceStyles;
  const count = scratchBlend.count;
  const weights = scratchBlend.weights;
  const styleIndices = scratchBlend.styleIndices;
  let hasTerrace = false;
  if (detailScale > 0) {
    for (let i = 0; i < count; i++) {
      const style = styles[styleIndices[i] as number] as ProvinceStyleEntry | undefined;
      if (style && style.terraceStepM > 0) {
        hasTerrace = true;
        break;
      }
    }
  }

  let h: number;
  if (!hasTerrace) {
    const fbmVal = fbm2(ctx.fbmSeed, xL, yL, ctx.localOctaves, 0, octaveEnd);
    const ridgedVal =
      ridgeW > 0 ? ridged2(ctx.ridgedSeed, xL, yL, ctx.localOctaves, 0, octaveEnd) : 0;
    h = baseMacro + amp * ((1 - ridgeW) * fbmVal + ridgeW * ridgedVal);
  } else {
    const fbm0 = fbm2(ctx.fbmSeed, xL, yL, ctx.localOctaves, 0, 1);
    const ridged0 = ridgeW > 0 ? ridged2(ctx.ridgedSeed, xL, yL, ctx.localOctaves, 0, 1) : 0;
    const baseH = baseMacro + amp * ((1 - ridgeW) * fbm0 + ridgeW * ridged0);

    let terraceDelta = 0;
    for (let i = 0; i < count; i++) {
      const style = styles[styleIndices[i] as number] as ProvinceStyleEntry | undefined;
      const step = style ? style.terraceStepM * detailScale : 0;
      if (step > 0) {
        const w = weights[i] as number;
        terraceDelta +=
          w * (-TERRACE_STRENGTH * (step * INV_TWO_PI) * dsin((TWO_PI * baseH) / step));
      }
    }

    if (octaveEnd <= 1) {
      h = baseH + terraceDelta;
    } else {
      const fbmRest = fbm2(ctx.fbmSeed, xL, yL, ctx.localOctaves, 1, octaveEnd);
      const ridgedRest =
        ridgeW > 0 ? ridged2(ctx.ridgedSeed, xL, yL, ctx.localOctaves, 1, octaveEnd) : 0;
      h = baseH + terraceDelta + amp * ((1 - ridgeW) * fbmRest + ridgeW * ridgedRest);
    }
  }

  if (ctx.hasWindowStrips) {
    const strip = stripInfoAt(sNorm, ctx.shell);
    h = WINDOW_DECK_HEIGHT_M + (h - WINDOW_DECK_HEIGHT_M) * strip.landBlend;
  }
  return h;
}

/**
 * Full-detail ground height in metres above sea level (datum = 0 m), without river/lake
 * carving. Allocates nothing and never builds province water networks; equals `heightAt`
 * away from carved water features.
 */
export function baseHeightAt(ctx: RingContext, ts0: number, s: number, u: number): number {
  normaliseTsS(ctx, ts0, s);
  const uSafe = Number.isFinite(u) ? u : 0;
  return evalBaseHeightNormalised(ctx, normCoord.ts0, normCoord.s, uSafe, TERRAIN_OCTAVES);
}

/**
 * Full-detail ground height in metres above sea level (datum = 0 m).
 * `Math.fround(heightAt(ctx, ts0, s, u))` equals the level-0 tile sample bit for bit.
 */
export function heightAt(ctx: RingContext, ts0: number, s: number, u: number): number {
  normaliseTsS(ctx, ts0, s);
  const uSafe = Number.isFinite(u) ? u : 0;
  return evalHeightNormalised(ctx, normCoord.ts0, normCoord.s, uSafe, TERRAIN_OCTAVES);
}

const scratchInfo: WaterInfo = { kind: 0, surfaceM: Number.NaN, flowS: 0, flowU: 0 };

/**
 * Full-detail ground height at `(ts0, s, u)` (any s; normalised here), with the water there
 * written to `info` (kind id, surface, flow), judged against that ground.
 */
export function groundAndWaterAt(
  ctx: RingContext,
  ts0: number,
  s: number,
  u: number,
  info: WaterInfo,
): number {
  normaliseTsS(ctx, ts0, s);
  const uSafe = Number.isFinite(u) ? u : 0;
  const base = evalBaseHeightNormalised(ctx, normCoord.ts0, normCoord.s, uSafe, TERRAIN_OCTAVES);
  return carvePoint(ctx, normCoord.ts0, normCoord.s, uSafe, base, true, info ?? null);
}

/**
 * Evaluate full-detail surface material at `(ts0, s, u)` using a 1 m central-difference
 * slope matching level-0 tiles.
 */
export function materialAt(ctx: RingContext, ts0: number, s: number, u: number): MaterialId {
  normaliseTsS(ctx, ts0, s);
  const nTs0 = normCoord.ts0;
  const nS = normCoord.s;
  const uSafe = Number.isFinite(u) ? u : 0;
  if (ctx.hasWindowStrips || ctx.isAnnularSea) {
    let sNorm = (nTs0 + nS * INV_TILE_BASE) * ctx.invTilesAround0;
    if (sNorm >= 1) sNorm = 0;
    if (ctx.hasWindowStrips && stripInfoAt(sNorm, ctx.shell).zone === 'window') {
      return ctx.materialIds.foundation;
    }
    if (ctx.isAnnularSea && isTrenchPoint(ctx, sNorm, uSafe * ctx.invHalfWidthM) > 0.5) {
      return ctx.materialIds.foundation;
    }
  }
  const h = groundAndWaterAt(ctx, nTs0, nS, uSafe, scratchInfo);
  const surface = scratchInfo.surfaceM;
  const uAbs = Math.abs(uSafe * ctx.invHalfWidthM);
  if (h <= ctx.waterLevelM || h < surface) return ctx.materialIds.water;
  const dhds = (heightAt(ctx, nTs0, nS + 1, uSafe) - heightAt(ctx, nTs0, nS - 1, uSafe)) * 0.5;
  const dhdu = (heightAt(ctx, nTs0, nS, uSafe + 1) - heightAt(ctx, nTs0, nS, uSafe - 1)) * 0.5;
  const sq = dhds * dhds + dhdu * dhdu;
  const slope = Number.isFinite(sq) ? Math.sqrt(sq) : dhypot(dhds, dhdu);
  return classifyMaterial(ctx, h, slope, uAbs, surface);
}

/**
 * Low-detail world function for the arch in the sky and whole-ring overview maps.
 *
 * - `sNorm`: normalised position round the ring in `[0, 1)` (wraps modulo 1).
 * - `uNorm`: normalised position across the ring in `[-1, 1]` (`0` on the centre line,
 *   `-1` at `-W/2` rim, `+1` at `+W/2` rim).
 */
export function sampleCoarse(ctx: RingContext, sNorm: number, uNorm: number): CoarseSample {
  assertValidContext(ctx);
  const sIn = Number.isFinite(sNorm) ? sNorm : 0;
  const uIn = Number.isFinite(uNorm) ? uNorm : 0;
  const sWrap = sIn >= 0 && sIn < 1 ? sIn : floorMod(sIn, 1);
  const uAbs = uIn < 0 ? -uIn : uIn;

  const builderRaw = evalBuilderRaw(
    ctx.builderSeed,
    ctx.builderPeriodS,
    ctx.builderSkew,
    ctx.builderBandPhase,
    ctx.builderBandAmp,
    ctx.builderOctaves,
    sWrap,
    uIn,
  );

  let heightM: number;
  let rimSlope: number;
  if (!ctx.hasShellTransforms) {
    const macroH = (builderRaw - ctx.builderSeaOffset) * BUILDER_HEIGHT_SCALE_M;
    const rimH = evalRimHeight(uAbs, builderRaw);
    heightM = macroH + rimH;
    rimSlope = uAbs > RIM_START ? smoothstep(RIM_START, 1.0, uAbs) * 0.45 : 0;
  } else {
    heightM = evalCoarseHeightAt(ctx, sWrap, uIn, builderRaw);
    if (ctx.hasWindowStrips && stripInfoAt(sWrap, ctx.shell).zone === 'window') {
      return {
        heightM: WINDOW_DECK_HEIGHT_M,
        albedo: [0.05, 0.09, 0.16],
        water: false,
        material: ctx.materialIds.foundation,
      };
    }
    if (ctx.isAnnularSea && isTrenchPoint(ctx, sWrap, uIn) > 0.5) {
      return {
        heightM,
        albedo: [0.88, 0.92, 0.98],
        water: false,
        material: ctx.materialIds.foundation,
      };
    }
    rimSlope = ctx.isEnclosed ? 0 : uAbs > RIM_START ? smoothstep(RIM_START, 1.0, uAbs) * 0.45 : 0;
    if (ctx.isAnnularSea) {
      const uP = Math.min(1, uIn + 0.002);
      const uM = Math.max(-1, uIn - 0.002);
      const hP = evalCoarseHeightAt(ctx, sWrap, uP);
      const hM = evalCoarseHeightAt(ctx, sWrap, uM);
      const denom = (uP - uM) * ctx.halfWidthM;
      rimSlope = denom > 0 ? Math.abs(hP - hM) / denom : 0;
    } else if (ctx.isTopopolisRivers) {
      const du = 0.002;
      const uP = Math.min(1, uIn + du);
      const uM = Math.max(-1, uIn - du);
      const hUP = evalCoarseHeightAt(ctx, sWrap, uP);
      const hUM = evalCoarseHeightAt(ctx, sWrap, uM);
      const denomU = (uP - uM) * ctx.halfWidthM;
      const slopeU = denomU > 0 ? (hUP - hUM) / denomU : 0;

      const ds = 0.001;
      const hSP = evalCoarseHeightAt(ctx, sWrap + ds, uIn);
      const hSM = evalCoarseHeightAt(ctx, sWrap - ds, uIn);
      const denomS = 2 * ds * (TILE_BASE_M / ctx.invTilesAround0);
      const slopeS = denomS > 0 ? (hSP - hSM) / denomS : 0;
      rimSlope = dhypot(slopeS, slopeU);
    }
  }

  sampleProvinceInto(ctx, sWrap, uIn, scratchBlend);

  const matId = classifyMaterial(ctx, heightM, rimSlope, uAbs);
  const mat = ctx.materialsById[matId];
  const base = mat ? mat.baseColorRGB : ([0.5, 0.5, 0.5] as const);

  let dr = 0;
  let dg = 0;
  let db = 0;
  const styles = ctx.provinceStyles;
  const count = scratchBlend.count;
  const weights = scratchBlend.weights;
  const styleIndices = scratchBlend.styleIndices;
  for (let i = 0; i < count; i++) {
    const w = weights[i] as number;
    const entry = styles[styleIndices[i] as number] as ProvinceStyleEntry | undefined;
    if (!entry) continue;
    const oR = entry.offsetR[matId];
    const oG = entry.offsetG[matId];
    const oB = entry.offsetB[matId];
    if (oR !== undefined) dr += w * oR;
    if (oG !== undefined) dg += w * oG;
    if (oB !== undefined) db += w * oB;
  }

  return {
    heightM,
    albedo: [clamp(base[0] + dr, 0, 1), clamp(base[1] + dg, 0, 1), clamp(base[2] + db, 0, 1)],
    water: heightM <= ctx.waterLevelM,
    material: matId,
  };
}

/** Validate a TileKey's level is in [0, TILE_LEVELS). */
export function assertTileLevel(level: number): void {
  if (!Number.isInteger(level) || level < 0 || level >= TILE_LEVELS) {
    throw new RangeError(`tile level ${level} out of range [0, ${TILE_LEVELS})`);
  }
}
