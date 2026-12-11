// WGSL mirror of the cylinder light-source model in `../cylinder-sources/cylinder-sources.ts`
// (decision 2026-12-10-cylinder-light-sources). Each function takes one source's fields as scalar
// arguments, so the caller unpacks its own uniform layout and no struct or array is passed by value
// (Apple Metal 3 safe, like `artificial-wgsl.ts`). Constants and formulas match the CPU functions
// line for line; the browser parity test compares them in float32 against float64.

export const cylinderSourcesWgsl: string = /* wgsl */ `
const CYL_TWO_PI: f32 = 6.283185307179586;
const CYL_PI: f32 = 3.141592653589793;
const CYL_DAY_START: f32 = 0.25;
const CYL_DAY_END: f32 = 0.75;
const CYL_DAWN_FRACTION: f32 = 0.1;
const CYL_STRIP_EDGE_FRACTION: f32 = 0.05;
const CYL_LAMP_SMOOTH_HI: f32 = 0.4;

fn cylDayFraction(timeS: f32, dayLengthS: f32, phase: f32) -> f32 {
  return fract(phase + timeS / dayLengthS);
}

// Signed difference a - b wrapped to (-pi, pi]; floor-based because WGSL % truncates.
fn cylAngleDelta(a: f32, b: f32) -> f32 {
  let x = a - b;
  let d = x - CYL_TWO_PI * floor(x / CYL_TWO_PI);
  return select(d, d - CYL_TWO_PI, d > CYL_PI);
}

// Mirror state of a window source: x = beam tilt in radians, y = how open the mirror is.
fn windowMirrorStateWgsl(dayLengthS: f32, phase: f32, maxTiltRad: f32, timeS: f32) -> vec2<f32> {
  let f = cylDayFraction(timeS, dayLengthS, phase);
  if (f <= CYL_DAY_START || f >= CYL_DAY_END) {
    return vec2<f32>(0.0, 0.0);
  }
  let u = (f - CYL_DAY_START) / (CYL_DAY_END - CYL_DAY_START);
  let open = smoothstep(0.0, CYL_DAWN_FRACTION, u) * smoothstep(0.0, CYL_DAWN_FRACTION, 1.0 - u);
  return vec2<f32>((2.0 * u - 1.0) * maxTiltRad, open);
}

// Floor irradiance at thetaRad from the star through the windows, as a fraction of the flux sent in.
fn sunThroughWindowsIrradianceWgsl(
  bands: f32,
  dayLengthS: f32,
  phase: f32,
  maxTiltRad: f32,
  thetaRad: f32,
  timeS: f32,
) -> f32 {
  let state = windowMirrorStateWgsl(dayLengthS, phase, maxTiltRad, timeS);
  let tiltRad = state.x;
  let open = state.y;
  if (open == 0.0) {
    return 0.0;
  }
  let stripArc = CYL_TWO_PI / bands;
  let half = stripArc / 2.0;
  let edge = stripArc * CYL_STRIP_EDGE_FRACTION;
  var sum = 0.0;
  let count = u32(round(bands));
  for (var j: u32 = 1u; j < count; j = j + 2u) {
    let centre = (f32(j) + 0.5) * stripArc;
    let landing = centre + CYL_PI - 2.0 * tiltRad;
    let off = abs(cylAngleDelta(thetaRad, landing));
    sum = sum + (1.0 - smoothstep(half - edge, half + edge, off));
  }
  return sum * cos(tiltRad) * open;
}

// Irradiance in W/m^2 on a wall of radius radiusM from an axial line lamp.
fn axialLineIrradianceWgsl(
  powerWPerM: f32,
  dayLengthS: f32,
  phase: f32,
  radiusM: f32,
  timeS: f32,
) -> f32 {
  let f = cylDayFraction(timeS, dayLengthS, phase);
  let level = clamp(-cos(CYL_TWO_PI * f), 0.0, 1.0);
  return (powerWPerM / (CYL_TWO_PI * radiusM)) * smoothstep(0.0, CYL_LAMP_SMOOTH_HI, level);
}
`;
