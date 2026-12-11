// A closed cylinder's physical light sources in the sky passes (task cylinder-light-sources-shader, decisions 2026-12-10-cylinder-light-sources and 2026-12-11-cylinder-light-scenario-sources). Packs `RingSpec.lightSources` into three uniform rows, maps the source model of `@arcward/light` onto the sky's surface light (sun direction, sun visibility, sky light, warmth) on the CPU for the camera, and supplies the same mapping in WGSL for every arch, ground and end-cap pixel.
import type {
  AxialLine,
  CylinderLightSource,
  Quality,
  RingSpec,
  SunThroughWindows,
} from '@arcward/core';
import { floorMod } from '@arcward/core';
import {
  axialLineIrradiance,
  cylinderSourcesWgsl,
  sunThroughWindowsIrradiance,
  windowMirrorState,
} from '@arcward/light';
import { obs } from '@arcward/obs';
import { isCappedCylinder } from './oneill.ts';

/** `?flags=cylinder-light-sources`: light closed cylinders from `RingSpec.lightSources`. */
export const CYLINDER_LIGHT_SOURCES_FLAG = 'cylinder-light-sources';

/**
 * Specialisation index of the sky pipelines (`SKY_CYL_SOURCES`, `HSKY_CYL_SOURCES`): `0` the ring's own light scheme (every existing pipeline), `1` the hero tier (the window strip loop of `cylinderSourcesWgsl`, one pass per window strip), `2` the laptop tier (the nearest landing patch in closed form, constant work per pixel).
 */
export type CylinderSourcesMode = 0 | 1 | 2;

/** Hero setting: the strip loop, exactly the WGSL mirror of the CPU model. */
export const CYLINDER_SOURCES_HERO: CylinderSourcesMode = 1;
/** Laptop setting: the nearest landing patch only, the same value with constant per-pixel work. */
export const CYLINDER_SOURCES_LAPTOP: CylinderSourcesMode = 2;

/** The tier a render quality draws cylinder sources at: `high` is hero, `low` is laptop. */
export function cylinderSourcesTierForQuality(quality: Quality): CylinderSourcesMode {
  return quality === 'low' ? CYLINDER_SOURCES_LAPTOP : CYLINDER_SOURCES_HERO;
}

/**
 * Packed sources: at most one `sun-through-windows` and one `axial-line` source, the first of each kind in list order. Every cylinder preset has exactly one source (decision 2026-12-11-cylinder-light-scenario-sources), so the cap only bites on a hand-built list; the sources beyond it are not drawn and `reportCylinderSourcesOverCap` raises an `obs.error`.
 */
export const MAX_CYLINDER_WINDOW_SOURCES = 1;
/** See `MAX_CYLINDER_WINDOW_SOURCES`. */
export const MAX_CYLINDER_LAMP_SOURCES = 1;

/**
 * Floats in the packed block, three `vec4<f32>` rows:
 * - `win`: x strip count (0 = no window source), y day length s, z phase (day fraction), w max tilt rad
 * - `lamp`: x power W/m (0 = no lamp), y day length s (1 when absent), z phase, w wall radius m
 * - `clock`: x window time of day s, y lamp time of day s, zw 0
 *
 * Times are reduced modulo each source's day in float64 on the CPU, so the float32 shader sees a time below one day (`fract(phase + t / D)` is periodic in `t` with period `D`).
 */
export const CYLINDER_SOURCE_UNIFORM_FLOATS = 12;

/** Night floor of the sky light inside a closed cylinder: the habitat's own faint glow. */
export const CYLINDER_SKY_NIGHT_FLOOR = 0.02;

/**
 * Wall irradiance, W/m^2, that counts as full daylight for a lamp (`sunVisible = 1`): the full-output wall irradiance the presets size their lamps to (`AXIAL_LAMP_WALL_IRRADIANCE_W_M2` in oneill.ts).
 */
export const CYLINDER_LAMP_DAYLIGHT_W_M2 = 1_000;

/** True when `ring` is a closed cylinder that lists light sources. */
export function hasCylinderLightSources(ring: RingSpec): boolean {
  return isCappedCylinder(ring) && (ring.lightSources?.length ?? 0) > 0;
}

/** Sky pipeline specialisation for this ring and frame (`0` unless the flag is on and the ring qualifies). */
export function cylinderSourcesModeFor(
  enabled: boolean,
  ring: RingSpec,
  quality: Quality,
): CylinderSourcesMode {
  return enabled && hasCylinderLightSources(ring) ? cylinderSourcesTierForQuality(quality) : 0;
}

/**
 * Writes the packed block for `sources` at `timeS` into `out[offset .. offset + 12)` and returns the number of sources left out by the cap (0 when every source was packed). `radiusM` is the cylinder radius the lamp lights.
 */
export function packCylinderSourceUniforms(
  sources: readonly CylinderLightSource[],
  radiusM: number,
  timeS: number,
  out: Float32Array,
  offset: number,
): number {
  let win: SunThroughWindows | undefined;
  let lamp: AxialLine | undefined;
  let dropped = 0;
  for (const s of sources) {
    if (s.kind === 'sun-through-windows') {
      if (win === undefined) win = s;
      else dropped++;
    } else if (lamp === undefined) {
      lamp = s;
    } else {
      dropped++;
    }
  }
  out.fill(0, offset, offset + CYLINDER_SOURCE_UNIFORM_FLOATS);
  out[offset + 5] = 1;
  if (win !== undefined) {
    out[offset] = win.bands;
    out[offset + 1] = win.dayLengthS;
    out[offset + 2] = win.phase;
    out[offset + 3] = win.maxTiltRad;
    out[offset + 8] = floorMod(timeS, win.dayLengthS);
  }
  if (lamp !== undefined) {
    out[offset + 4] = lamp.powerWPerM;
    out[offset + 5] = lamp.dayLengthS;
    out[offset + 6] = lamp.phase;
    out[offset + 9] = floorMod(timeS, lamp.dayLengthS);
  }
  out[offset + 7] = radiusM;
  return dropped;
}

const reportedOverCap = new WeakSet<RingSpec>();

/** Raises one `obs.error` per ring spec whose source list exceeds the packing cap. */
export function reportCylinderSourcesOverCap(ring: RingSpec, dropped: number, pass: string): void {
  if (dropped <= 0 || reportedOverCap.has(ring)) return;
  reportedOverCap.add(ring);
  obs.error(new Error(`cylinder light sources over the cap: ${dropped} not drawn`), {
    kind: 'render.sky.cylinder-sources-over-cap',
    pass,
    dropped,
  });
}

/** The sky's surface light from a cylinder's sources at one place: CPU twin of `cylSkySurfaceLight`. */
export interface CylinderSkyLight {
  /** Direction toward the light in the local frame (+x spinward, +y across, +z up), unit length. */
  readonly sunDirLocal: [number, number, number];
  /** Direct light in [0, 1]: window flux fraction plus lamp irradiance over full daylight. */
  sunVisible: number;
  /** Sky (scattered) light in [CYLINDER_SKY_NIGHT_FLOOR, 1]. */
  skyLight: number;
  /** Dusk warmth in [0, 0.6]: highest halfway through a mirror or lamp transition. */
  warmth: number;
}

/** A zeroed `CylinderSkyLight` to fill with `cylinderSkyLightAt`. */
export function createCylinderSkyLight(): CylinderSkyLight {
  return { sunDirLocal: [0, 0, 1], sunVisible: 0, skyLight: CYLINDER_SKY_NIGHT_FLOOR, warmth: 0 };
}

/**
 * Fills `out` with the light at `sNorm` (fraction of the circumference, so theta = 2 pi sNorm, matching `isOneillWindowStrip`) from the packed first window and first lamp source of `sources`. The window beam arrives at incidence `tilt` from the spinward side for negative tilt, so the direction toward it is `(-sin tilt, 0, cos tilt)`; the lamp is overhead on the axis. Both add: direct light saturates at 1, sky light at 1, and the direction is their weighted mean.
 */
export function cylinderSkyLightAt(
  sources: readonly CylinderLightSource[],
  radiusM: number,
  sNorm: number,
  timeS: number,
  out: CylinderSkyLight,
): CylinderSkyLight {
  // A loop, not `find`: this runs in `encode`, which allocates no closures per frame.
  let win: SunThroughWindows | undefined;
  let lamp: AxialLine | undefined;
  for (const s of sources) {
    if (s.kind === 'sun-through-windows') win ??= s;
    else lamp ??= s;
  }
  const theta = 2 * Math.PI * sNorm;
  let winDirect = 0;
  let winSky = 0;
  let winWarm = 0;
  let tilt = 0;
  if (win !== undefined) {
    const state = windowMirrorState(win, timeS);
    tilt = state.tiltRad;
    winDirect = sunThroughWindowsIrradiance(win, theta, timeS);
    winSky = state.open * Math.cos(tilt);
    winWarm = 4 * state.open * (1 - state.open) * 0.6;
  }
  let lampLevel = 0;
  if (lamp !== undefined) {
    lampLevel = Math.min(
      axialLineIrradiance(lamp, radiusM, timeS) / CYLINDER_LAMP_DAYLIGHT_W_M2,
      1,
    );
  }
  const lampWarm = 4 * lampLevel * (1 - lampLevel) * 0.55;
  const dx = -Math.sin(tilt) * winDirect;
  const dz = Math.cos(tilt) * winDirect + lampLevel;
  const len = Math.hypot(dx, dz);
  out.sunDirLocal[0] = len > 1e-6 ? dx / len : 0;
  out.sunDirLocal[1] = 0;
  out.sunDirLocal[2] = len > 1e-6 ? dz / len : 1;
  out.sunVisible = Math.min(winDirect + lampLevel, 1);
  out.skyLight =
    CYLINDER_SKY_NIGHT_FLOOR + (1 - CYLINDER_SKY_NIGHT_FLOOR) * Math.min(winSky + lampLevel, 1);
  out.warmth = Math.max(winWarm, lampWarm);
  return out;
}

/**
 * WGSL for the sky passes: the source model (`cylinderSourcesWgsl`) plus the readers of the packed rows. `cylSkySurfaceLight` is the shader twin of `cylinderSkyLightAt`; `laptop` swaps the strip loop for the nearest landing patch, which is exact because landing patches never overlap: each covers `stripArc * 1.1` including its edge fade, and landings are `2 * stripArc` apart. `cylLampTube` draws the axial lamp itself as a thin glowing line on the spin axis. Rows are passed as separate `vec4<f32>` parameters (Apple Metal 3 safe, like the artificial light).
 */
export const CYLINDER_SOURCES_SKY_WGSL: string = /* wgsl */ `
${cylinderSourcesWgsl}
const CYL_SKY_NIGHT_FLOOR: f32 = ${CYLINDER_SKY_NIGHT_FLOOR.toFixed(4)};
const CYL_LAMP_DAYLIGHT_W_M2: f32 = ${CYLINDER_LAMP_DAYLIGHT_W_M2.toFixed(1)};
const CYL_LAMP_TUBE_RADIUS: f32 = 0.004;

struct CylSkyLight {
  sunDirLocal: vec3<f32>,
  sunVisible: f32,
  skyLight: f32,
  warmth: f32,
};

// Window irradiance at thetaRad from the nearest landing patch only: equal to the strip loop of
// sunThroughWindowsIrradianceWgsl, since at most one patch covers any theta.
fn cylWindowIrradianceNearest(bands: f32, tiltRad: f32, open: f32, thetaRad: f32) -> f32 {
  if (open == 0.0) {
    return 0.0;
  }
  let stripArc = CYL_TWO_PI / bands;
  let half = stripArc / 2.0;
  let edge = stripArc * CYL_STRIP_EDGE_FRACTION;
  let spacing = 2.0 * stripArc;
  // Landing of window j = 1 (centre 1.5 strips); the others follow every two strips.
  let x = thetaRad - (1.5 * stripArc + CYL_PI - 2.0 * tiltRad);
  let off = abs(x - spacing * round(x / spacing));
  return (1.0 - smoothstep(half - edge, half + edge, off)) * cos(tiltRad) * open;
}

fn cylSkySurfaceLight(
  win: vec4<f32>,
  lamp: vec4<f32>,
  clock: vec4<f32>,
  sNorm: f32,
  laptop: bool,
) -> CylSkyLight {
  let theta = CYL_TWO_PI * sNorm;
  var winDirect = 0.0;
  var winSky = 0.0;
  var winWarm = 0.0;
  var tilt = 0.0;
  if (win.x >= 2.0) {
    let state = windowMirrorStateWgsl(win.y, win.z, win.w, clock.x);
    tilt = state.x;
    if (laptop) {
      winDirect = cylWindowIrradianceNearest(win.x, state.x, state.y, theta);
    } else {
      winDirect = sunThroughWindowsIrradianceWgsl(win.x, win.y, win.z, win.w, theta, clock.x);
    }
    winSky = state.y * cos(tilt);
    winWarm = 4.0 * state.y * (1.0 - state.y) * 0.6;
  }
  var lampLevel = 0.0;
  if (lamp.x > 0.0) {
    lampLevel = min(axialLineIrradianceWgsl(lamp.x, lamp.y, lamp.z, lamp.w, clock.y) / CYL_LAMP_DAYLIGHT_W_M2, 1.0);
  }
  let lampWarm = 4.0 * lampLevel * (1.0 - lampLevel) * 0.55;
  let d = vec2<f32>(-sin(tilt) * winDirect, cos(tilt) * winDirect + lampLevel);
  let len = length(d);
  let dir = select(vec3<f32>(0.0, 0.0, 1.0), vec3<f32>(d.x / len, 0.0, d.y / len), len > 1e-6);
  return CylSkyLight(
    dir,
    min(winDirect + lampLevel, 1.0),
    CYL_SKY_NIGHT_FLOOR + (1.0 - CYL_SKY_NIGHT_FLOOR) * min(winSky + lampLevel, 1.0),
    max(winWarm, lampWarm),
  );
}

// Lamp level in [0, 1] (irradiance over full daylight) at the clock in the packed rows.
fn cylLampLevel(lamp: vec4<f32>, clock: vec4<f32>) -> f32 {
  if (lamp.x <= 0.0) {
    return 0.0;
  }
  return min(axialLineIrradianceWgsl(lamp.x, lamp.y, lamp.z, lamp.w, clock.y) / CYL_LAMP_DAYLIGHT_W_M2, 1.0);
}

// The axial lamp seen along a view ray: x = core coverage in [0, 1], y = halo glow, both scaled by
// nothing (the caller multiplies by the lamp level). The lamp is the spin axis, the line x = 0,
// z = rc in the local frame (units of R), spanning |u| <= halfWOverR; the ray's closest approach to
// it is at t = rc * dir.z / (dir.x^2 + dir.z^2), at perpendicular distance rc * |dir.x| / sqrt(a).
// Returns zero where the closest approach is behind the camera, beyond tEnd or past the end caps.
fn cylLampTube(
  dir: vec3<f32>,
  rc: f32,
  u0OverR: f32,
  halfWOverR: f32,
  tEnd: f32,
  pixAng: f32,
) -> vec2<f32> {
  let a = dir.x * dir.x + dir.z * dir.z;
  if (a <= 1e-12 || dir.z <= 0.0) {
    return vec2<f32>(0.0);
  }
  let tAxis = rc * dir.z / a;
  if (tAxis <= 0.0 || tAxis >= tEnd || abs(u0OverR + tAxis * dir.y) > halfWOverR) {
    return vec2<f32>(0.0);
  }
  let dist = rc * abs(dir.x) * inverseSqrt(a);
  let tubeRad = max(CYL_LAMP_TUBE_RADIUS, pixAng * tAxis * 1.25);
  let core = 1.0 - smoothstep(tubeRad * 0.55, tubeRad * 1.45, dist);
  let halo = select(0.0, exp(-dist / 0.018) * 0.46, dist < 0.32) + exp(-dist / 0.065) * 0.08;
  return vec2<f32>(core, halo);
}
`;
