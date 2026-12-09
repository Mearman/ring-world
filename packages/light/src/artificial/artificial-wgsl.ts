// WGSL functions for Scheme C artificial lighting (axis-line, track-sun, axial-rod,
// linear-strips, and mirrors).
// Kept beside its line-for-line float32 TypeScript mirror in `./artificial-mirror.ts`.
// Takes individual vec4<f32> rows (Apple Metal 3 safe: avoids array-by-value MTLCompiler crash).

export const artificialLightWgsl: string = /* wgsl */ `
const ART_TWO_PI: f32 = 6.283185307179586;
const ART_SEG_FEATHER: f32 = 0.1;
const ART_AXIS_LO: f32 = -0.35;
const ART_AXIS_HI: f32 = 0.45;
const ART_MIRROR_LO: f32 = -0.32;
const ART_MIRROR_HI: f32 = 0.38;
const ART_TRACK_LO: f32 = -0.15;
const ART_TRACK_HI: f32 = 0.65;
const ART_DEAD_RAIL_EMBER: f32 = 0.08;

fn artificialSegValueWgsl(idx: u32, deadMask: u32, dimMask: u32, dimGain: f32) -> f32 {
  if (idx < 32u) {
    if (((deadMask >> idx) & 1u) != 0u) {
      return 0.0;
    }
    if (((dimMask >> idx) & 1u) != 0u) {
      return dimGain;
    }
  }
  return 1.0;
}

fn artificialSegmentHealthWgsl(
  sNorm: f32,
  segCountF: f32,
  deadMaskF: f32,
  dimMaskF: f32,
  dimGain: f32,
) -> f32 {
  let segCount = max(u32(max(round(segCountF), 1.0)), 1u);
  let deadMask = u32(round(max(deadMaskF, 0.0)));
  let dimMask = u32(round(max(dimMaskF, 0.0)));
  let scaled = fract(sNorm) * f32(segCount);
  let idx = u32(floor(scaled)) % segCount;
  let local = fract(scaled);
  let cur = artificialSegValueWgsl(idx, deadMask, dimMask, dimGain);

  if (local < ART_SEG_FEATHER) {
    let prevIdx = (idx + segCount - 1u) % segCount;
    let prev = artificialSegValueWgsl(prevIdx, deadMask, dimMask, dimGain);
    let t = smoothstep(0.0, 1.0, 0.5 + 0.5 * (local / ART_SEG_FEATHER));
    return prev + (cur - prev) * t;
  }
  if (local > 1.0 - ART_SEG_FEATHER) {
    let nextIdx = (idx + 1u) % segCount;
    let next = artificialSegValueWgsl(nextIdx, deadMask, dimMask, dimGain);
    let t = smoothstep(0.0, 1.0, 0.5 + 0.5 * ((1.0 - local) / ART_SEG_FEATHER));
    return next + (cur - next) * t;
  }
  return cur;
}

fn linearStripTrenchGainWgsl(k: f32, dayPhase: f32, cycleCode: f32) -> f32 {
  if (cycleCode > 1.5) {
    return 1.0;
  }
  if (cycleCode > 0.5) {
    return smoothstep(ART_AXIS_LO, ART_AXIS_HI, -cos(ART_TWO_PI * dayPhase));
  }
  let onStart = 0.04 + k * 0.032;
  let offEnd = 0.96 - k * 0.032;
  return smoothstep(onStart, onStart + 0.06, dayPhase) * (1.0 - smoothstep(offEnd - 0.06, offEnd, dayPhase));
}

// Evaluates Scheme C artificial lighting at (sNorm in [0, 1), uNorm in [-1, 1]) from the
// 4 vec4 rows of FrameUniforms.light packed by artificialPackUniforms().
fn artificialLightSampleAtVec4(
  l0: vec4<f32>,
  l1: vec4<f32>,
  l2: vec4<f32>,
  l3: vec4<f32>,
  sNorm: f32,
  uNorm: f32,
) -> LightSampleWgsl {
  let halfWidthOverR = l0.z;
  let nightFloor = l0.w;

  let artKind = l1.x;
  let dayPhase = l1.y;
  let cond = l1.z;
  let q = l1.w;

  let globalFlicker = l2.x;
  let segCountF = max(l2.y, 1.0);
  let deadMaskF = l2.z;
  let dimMaskF = l2.w;
  let dimGain = l3.x;

  if (artKind < 0.5) {
    // Axis-line: cycles brightness over dayLengthS, light straight overhead.
    let cycle = smoothstep(ART_AXIS_LO, ART_AXIS_HI, -cos(ART_TWO_PI * dayPhase));
    let segHealth = artificialSegmentHealthWgsl(sNorm, segCountF, deadMaskF, dimMaskF, dimGain);
    let sunVisible = clamp(cycle * segHealth * globalFlicker, 0.0, 1.0);

    let invSeg = 1.0 / segCountF;
    let nLeft = artificialSegmentHealthWgsl(fract(sNorm - invSeg), segCountF, deadMaskF, dimMaskF, dimGain);
    let nRight = artificialSegmentHealthWgsl(fract(sNorm + invSeg), segCountF, deadMaskF, dimMaskF, dimGain);
    let spill = (nLeft + nRight) * 0.5 * cycle * globalFlicker;
    let skyLight = nightFloor + (1.0 - nightFloor) * clamp(0.85 * sunVisible + 0.15 * spill, 0.0, 1.0);
    return LightSampleWgsl(vec3<f32>(0.0, 0.0, 1.0), sunVisible, skyLight);
  }

  if (artKind < 1.5) {
    // Track-sun: moving shrouded sun on inner track at radius q * R.
    let localFrac = fract(dayPhase - sNorm);
    let delta = (localFrac - 0.5) * ART_TWO_PI;
    let uOverR = uNorm * halfWidthOverR;
    let vx = q * sin(delta);
    let vy = -uOverR;
    let vz = 1.0 - q * cos(delta);
    let v = vec3<f32>(vx, vy, vz);
    let vLen2 = dot(v, v);
    let sunDirLocal = select(
      vec3<f32>(0.0, 0.0, 1.0),
      v * inverseSqrt(max(vLen2, 1e-12)),
      vLen2 > 1e-12,
    );

    let cosD = cos(delta);
    let beam = smoothstep(ART_TRACK_LO, ART_TRACK_HI, cosD);
    let sunSNorm = fract(dayPhase + 0.5);
    let rawRailHealth = artificialSegmentHealthWgsl(sunSNorm, segCountF, deadMaskF, dimMaskF, dimGain);
    let railHealth = ART_DEAD_RAIL_EMBER + (1.0 - ART_DEAD_RAIL_EMBER) * rawRailHealth;
    let sunVisible = clamp(beam * railHealth * globalFlicker, 0.0, 1.0);

    let tw = smoothstep(-0.35, 0.35, cosD) * railHealth * globalFlicker;
    let skyLight = nightFloor + (1.0 - nightFloor) * clamp(0.75 * sunVisible + 0.25 * tw, 0.0, 1.0);
    return LightSampleWgsl(sunDirLocal, sunVisible, skyLight);
  }

  if (artKind < 2.5) {
    // Axial-rod (Side 3 closed colony): central axis column running along u in [-q, +q].
    let rodEnd = select(0.88, q, q > 0.01);
    let clampU = clamp(uNorm, -rodEnd, rodEnd);
    let dy = (clampU - uNorm) * halfWidthOverR;
    let invLen = inverseSqrt(1.0 + dy * dy);
    let sunDirLocal = vec3<f32>(0.0, dy * invLen, invLen);

    let cycle = smoothstep(ART_AXIS_LO, ART_AXIS_HI, -cos(ART_TWO_PI * dayPhase));
    let uSeg = clamp(0.5 + 0.5 * uNorm, 0.0, 0.9999);
    let segHealth = artificialSegmentHealthWgsl(uSeg, segCountF, deadMaskF, dimMaskF, dimGain);
    let sunVisible = clamp(cycle * segHealth * globalFlicker * invLen, 0.0, 1.0);
    let skyLight = nightFloor + (1.0 - nightFloor) * clamp(0.88 * sunVisible + 0.12 * cycle * globalFlicker, 0.0, 1.0);
    return LightSampleWgsl(sunDirLocal, sunVisible, skyLight);
  }

  if (artKind < 3.5) {
    // Linear-strips (Rama): 2 * nPairs recessed longitudinal wall trenches with lip shielding.
    let nPairs = clamp(i32(round(l2.y)), 1, 6);
    let nPairsF = f32(nPairs);
    let gapHalf = clamp(q, 0.0, 0.8) * 0.5;
    let cycleCode = l2.w;
    let phaseRad = l3.z;
    let theta = ART_TWO_PI * fract(sNorm);

    let duN = (clamp(uNorm, gapHalf, 0.92) - uNorm) * halfWidthOverR;
    let duS = (clamp(uNorm, -0.92, -gapHalf) - uNorm) * halfWidthOverR;
    let wN = inverseSqrt(1.0 + duN * duN);
    let wS = inverseSqrt(1.0 + duS * duS);

    var sumDir = vec3<f32>(0.0, 0.0, 0.0);
    var totalW: f32 = 0.0;
    for (var i: i32 = 0; i < nPairs; i = i + 1) {
      let iF = f32(i);
      let thetaI = phaseRad + (iF / nPairsF) * ART_TWO_PI;
      let d = (fract((thetaI - theta) / ART_TWO_PI + 0.5) - 0.5) * ART_TWO_PI;
      let absD = abs(d);
      let halfD = absD * 0.5;
      let cz = sin(halfD);
      let signD = select(-1.0, 1.0, d >= 0.0);
      let cx = signD * cos(halfD);
      let vf = cz * smoothstep(0.03, 0.18, absD);

      let gN = linearStripTrenchGainWgsl(iF, dayPhase, cycleCode);
      let wn = vf * wN * gN;
      let vN = vec3<f32>(cx, duN, cz);
      let lenN2 = dot(vN, vN);
      if (lenN2 > 1e-12) {
        sumDir = sumDir + vN * (wn * inverseSqrt(lenN2));
      }
      totalW = totalW + wn;

      let gS = linearStripTrenchGainWgsl(nPairsF + iF, dayPhase, cycleCode);
      let ws = vf * wS * gS;
      let vS = vec3<f32>(cx, duS, cz);
      let lenS2 = dot(vS, vS);
      if (lenS2 > 1e-12) {
        sumDir = sumDir + vS * (ws * inverseSqrt(lenS2));
      }
      totalW = totalW + ws;
    }

    let dirLen2 = dot(sumDir, sumDir);
    let sunDirLocal = select(
      vec3<f32>(0.0, 0.0, 1.0),
      sumDir * inverseSqrt(max(dirLen2, 1e-10)),
      dirLen2 > 1e-10,
    );

    let normScale = 3.95 * (nPairsF / 3.0);
    let rawVis = clamp(totalW / normScale, 0.0, 1.0);
    let sunVisible = clamp(rawVis * cond * globalFlicker, 0.0, 1.0);
    let skyLight = nightFloor + (1.0 - nightFloor) * clamp(0.65 * sunVisible + 0.35 * rawVis * cond * globalFlicker, 0.0, 1.0);
    return LightSampleWgsl(sunDirLocal, sunVisible, skyLight);
  }

  // Mirrors (O'Neill / Gundam open-type): 3+ exterior hinged mirrors reflecting axial sunlight.
  let strips = max(round(q), 1.0);
  let phaseRad = l2.z;
  let sunSign = select(1.0, -1.0, l2.w < 0.0);
  let tiltMin = l3.x;
  let tiltMax = l3.y;

  let dayWave = -cos(ART_TWO_PI * dayPhase);
  let sinDay = sin(ART_TWO_PI * dayPhase);
  let mirrorOpen = smoothstep(ART_MIRROR_LO, ART_MIRROR_HI, dayWave);
  let beta = clamp(0.7853981633974483 - (tiltMax - tiltMin) * 1.4 * sinDay, 0.18, 1.39);
  let twoBeta = 2.0 * beta;
  let sin2B = sin(twoBeta);
  let cos2B = cos(twoBeta);

  let period = ART_TWO_PI / strips;
  let theta = ART_TWO_PI * fract(sNorm);
  let phi = fract((theta - phaseRad + period * 0.5) / ART_TWO_PI) * ART_TWO_PI;
  let idx = min(strips - 1.0, max(0.0, floor(phi / period)));
  let delta = phi - idx * period - period * 0.5;

  let dv = vec3<f32>(-sin2B * sin(delta), sunSign * cos2B, sin2B * cos(delta));
  let dLen2 = dot(dv, dv);
  let sunDirLocal = select(
    vec3<f32>(0.0, 0.0, 1.0),
    dv * inverseSqrt(max(dLen2, 1e-12)),
    dLen2 > 1e-12,
  );

  let sunVisible = clamp(mirrorOpen * cond * globalFlicker * smoothstep(0.0, 0.15, sunDirLocal.z), 0.0, 1.0);
  let skyLight = nightFloor + (1.0 - nightFloor) * clamp(0.78 * sunVisible + 0.22 * smoothstep(-0.45, 0.25, dayWave) * cond * globalFlicker, 0.0, 1.0);
  return LightSampleWgsl(sunDirLocal, sunVisible, skyLight);
}
`;
