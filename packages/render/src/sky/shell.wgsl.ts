// Shared WGSL helpers for parametric cylinder shells, glazed window strips,
// recessed linear light trenches, and enclosed sculpted endcaps (docking-hub, rama-poles).
// Expects SKY_LIGHT_WGSL (for `linearStripTrenchGainWgsl`) to precede it.
// Apple Metal 3 safe: passes only scalar/vec4 arguments by value and avoids WGSL reserved words.

export const SKY_SHELL_WGSL: string = /* wgsl */ `
const SKY_SHELL_PI: f32 = 3.141592653589793;
const SKY_SHELL_TWO_PI: f32 = 6.283185307179586;

// Classifies a surface point (sNorm in [0,1), uNorm in [-1,1]) on a cylinder shell with
// alternating land/window strips. Matches @arcward/core's stripInfoAt().
// Returns vec3(inWindow, mullionMask, edgeDistRad):
// - inWindow: 1.0 inside glazed window strip, 0.0 on land strip
// - mullionMask: 1.0 on steel sill/girder mullions, 0.0 on clear glazing
// - edgeDistRad: signed angular distance inside land (negative = inside window)
fn skyCylWindowInfo(
  sNorm: f32,
  uNorm: f32,
  stripCountF: f32,
  winFrac: f32,
  phaseRad: f32,
  halfWOverR: f32,
) -> vec3<f32> {
  if (stripCountF < 0.5 || winFrac <= 0.0) {
    return vec3<f32>(0.0, 0.0, SKY_SHELL_PI);
  }
  let count = max(round(stripCountF), 1.0);
  let clampedWin = clamp(winFrac, 0.0, 0.7);
  let period = SKY_SHELL_TWO_PI / count;
  let halfLand = 0.5 * (1.0 - clampedWin) * period;
  let halfWin = max(0.5 * clampedWin * period, 1e-4);

  let theta = fract(sNorm) * SKY_SHELL_TWO_PI;
  let phi = fract((theta - phaseRad + 0.5 * period) / SKY_SHELL_TWO_PI) * SKY_SHELL_TWO_PI;
  let stripIdx = min(count - 1.0, max(0.0, floor(phi / period)));
  let deltaRad = phi - stripIdx * period - 0.5 * period;
  let signedLandRad = halfLand - abs(deltaRad);

  if (signedLandRad >= 0.0) {
    // Structural rim curb right beside the glazing edge on land sill.
    let curb = select(0.0, 1.0, signedLandRad < 0.005 * period);
    return vec3<f32>(0.0, curb, signedLandRad);
  }

  let insideWinRad = -signedLandRad;
  // Border sill frame + 3 longitudinal mullions dividing each window bay into 4 panes.
  let bayU = fract((insideWinRad / halfWin) * 2.0);
  let bayEdge = min(bayU, 1.0 - bayU);
  let longRib = select(0.0, 1.0, insideWinRad < 0.012 * period || bayEdge < 0.032);
  // Transverse hoop girders spaced periodically along u.
  let hoopPos = abs(fract(uNorm * max(halfWOverR, 0.5) * 6.0) - 0.5);
  let hoopRib = select(0.0, 1.0, hoopPos < 0.018);
  let mullion = max(longRib, hoopRib);
  return vec3<f32>(1.0, mullion, signedLandRad);
}

// Evaluates emissive wall light trench glow for Rama-class 'linear-strips' lighting (artKind == 3).
fn skyCylTrenchGlow(
  sNorm: f32,
  uNorm: f32,
  l0: vec4<f32>,
  l1: vec4<f32>,
  l2: vec4<f32>,
  l3: vec4<f32>,
) -> f32 {
  if (l0.x < 1.5 || l1.x < 2.5 || l1.x > 3.5) {
    return 0.0;
  }
  let cond = clamp(l1.z, 0.0, 1.0);
  if (cond <= 0.0) {
    return 0.0;
  }
  let gapHalf = clamp(l1.w, 0.0, 0.8) * 0.5;
  let absU = abs(uNorm);
  if (absU <= gapHalf || absU > 0.925) {
    return 0.0;
  }

  let dayPhase = l1.y;
  let globalFlicker = clamp(l2.x, 0.0, 1.0);
  let nPairs = clamp(i32(round(l2.y)), 1, 6);
  let nPairsF = f32(nPairs);
  let halfW = clamp(l2.z, 0.004, 0.15);
  let cycleCode = l2.w;
  let phaseRad = l3.z;
  let theta = SKY_SHELL_TWO_PI * fract(sNorm);

  var maxGlow: f32 = 0.0;
  for (var i: i32 = 0; i < nPairs; i = i + 1) {
    let iF = f32(i);
    let thetaI = phaseRad + (iF / nPairsF) * SKY_SHELL_TWO_PI;
    let d = (fract((thetaI - theta) / SKY_SHELL_TWO_PI + 0.5) - 0.5) * SKY_SHELL_TWO_PI;
    let absD = abs(d);
    if (absD < halfW * 1.45) {
      let trenchIdx = select(nPairsF + iF, iF, uNorm >= 0.0);
      let gain = linearStripTrenchGainWgsl(trenchIdx, dayPhase, cycleCode);
      let core = 1.0 - smoothstep(halfW * 0.45, halfW * 1.25, absD);
      let uFade = smoothstep(gapHalf, gapHalf + 0.02, absU) * (1.0 - smoothstep(0.89, 0.925, absU));
      maxGlow = max(maxGlow, core * uFade * gain);
    }
  }
  return maxGlow * cond * globalFlicker;
}

// Intersects ray (cam-relative dir, unit R) with an enclosed cylinder endcap at plane u = +/-W/2
// (plane hit tp > 0) shaped as flat (capDepth == 0) or prolate/hemispherical ellipsoid dome
// x^2 + (z - rc)^2 + (qy / capDepth)^2 = 1 extending outward from yPlane.
// Returns vec4(tHit, 0.0, valid (1 or 0), qyCap).
fn skyCylIntersectEndcap(
  tp: f32,
  dir: vec3<f32>,
  rc: f32,
  a: f32,
  b: f32,
  cCyl: f32,
  capDepth: f32,
) -> vec4<f32> {
  if (tp <= 0.0) {
    return vec4<f32>(1e20, 0.0, 0.0, 0.0);
  }
  let oneMinusRq0 = cCyl + tp * (2.0 * b - a * tp);
  if (oneMinusRq0 < -1e-4) {
    return vec4<f32>(1e20, 0.0, 0.0, 0.0);
  }
  if (capDepth <= 1e-4) {
    return vec4<f32>(tp, 0.0, 1.0, 0.0);
  }
  // Substitute t = tp + dt so at dt = 0, qy = 0 and radial offset r0^2 = 1 - oneMinusRq0.
  let invD = 1.0 / capDepth;
  let invD2 = invD * invD;
  let ax = tp * dir.x;
  let az = tp * dir.z - rc;
  let qA = a + dir.y * dir.y * invD2;
  let qB = dir.x * ax + dir.z * az;
  let qC = max(oneMinusRq0, 0.0);
  let disc = qB * qB + qA * qC;
  if (disc < 0.0 || qA <= 1e-12) {
    return vec4<f32>(tp, 0.0, 1.0, 0.0);
  }
  let dt = (sqrt(disc) - qB) / qA;
  let tHit = tp + max(dt, 0.0);
  let qyCap = abs(dt * dir.y);
  return vec4<f32>(tHit, dt, 1.0, qyCap);
}

// Shades an enclosed cylinder endcap (docking-hub for O'Neill/Side 3, rama-poles for Rama, mountain-barrier for Topopolis segments, or clean dome).
fn skyCylShadeEndcap(
  qx: f32,
  qyCap: f32,
  qz: f32,
  capDepth: f32,
  sideSign: f32,
  capFeatureKind: f32,
  stripCountF: f32,
  tintRGB: vec3<f32>,
  starCol: vec3<f32>,
  sunVisible: f32,
  skyLight: f32,
  localSunDir: vec3<f32>,
  inAir: bool,
) -> vec3<f32> {
  let rq = clamp(sqrt(qx * qx + qz * qz), 0.0, 1.0);
  let phi = select(0.0, atan2(qx, -qz), rq > 1e-6);

  var capNLocal = vec3<f32>(0.0, -sideSign, 0.0);
  if (capDepth > 1e-4) {
    let yOff = sideSign * qyCap / (capDepth * capDepth);
    let rawN = vec3<f32>(0.0, -yOff, rq);
    let len2 = dot(rawN, rawN);
    if (len2 > 1e-10) {
      capNLocal = rawN * inverseSqrt(len2);
    }
  }

  let ndotl = max(dot(capNLocal, localSunDir), 0.0);
  let litDiff = sunVisible * (0.18 + 0.82 * ndotl) + skyLight * select(0.02, 0.14, inAir);
  let ambient = mix(vec3<f32>(0.008, 0.011, 0.018), tintRGB * 0.04, select(0.0, 1.0, inAir));

  // Terraced structural bulkhead panels and concentric rings.
  let rings = 0.5 + 0.5 * cos(rq * 38.0);
  let spokeCount = max(6.0, stripCountF * 4.0);
  let spokes = 0.5 + 0.5 * cos(phi * spokeCount);
  let terraceStep = smoothstep(0.0, 0.04, abs(fract(rq * 5.0) - 0.5));
  var baseCol = mix(vec3<f32>(0.15, 0.17, 0.20), vec3<f32>(0.24, 0.26, 0.30), rings * 0.5 + terraceStep * 0.5);
  baseCol *= 0.88 + 0.12 * spokes;
  var emissive = vec3<f32>(0.0);

  if (capFeatureKind > 2.5) {
    // Topopolis (Heaven's River): mountain-disguised segment barrier walls, 4 river lock portals, and fusion-shaft iris bulkhead.
    let bulkheadBase = mix(
      vec3<f32>(0.22, 0.27, 0.34),
      vec3<f32>(0.34, 0.40, 0.48),
      rings * 0.55 + terraceStep * 0.45,
    );
    let radialSeam = 0.92 + 0.08 * cos(phi * 12.0);
    baseCol = bulkheadBase * radialSeam;

    let barrierZone = smoothstep(0.84, 0.99, rq);
    let ridgeNoise =
      0.5 + 0.35 * cos(phi * 16.0 + rq * 18.0) + 0.15 * sin(phi * 36.0 - rq * 24.0);
    let mountainRock = mix(
      vec3<f32>(0.16, 0.21, 0.15),
      vec3<f32>(0.34, 0.36, 0.35),
      ridgeNoise,
    );
    let snowCap = smoothstep(0.88, 0.95, rq) * smoothstep(0.45, 0.85, ridgeNoise);
    let barrierCol = mix(mountainRock, vec3<f32>(0.78, 0.82, 0.86), snowCap * 0.72);
    let lockPortal = pow(max(1e-4, cos(phi * 4.0)), 24.0) * smoothstep(0.92, 0.99, rq);
    baseCol = mix(baseCol, barrierCol, barrierZone);
    baseCol = mix(baseCol, vec3<f32>(0.02, 0.03, 0.045), lockPortal * 0.9);

    let fusionCollar = smoothstep(0.14, 0.08, rq) * (1.0 - smoothstep(0.045, 0.03, rq));
    let coreAperture = 1.0 - smoothstep(0.03, 0.055, rq);
    baseCol = mix(baseCol, vec3<f32>(0.44, 0.48, 0.55), fusionCollar);
    baseCol = mix(baseCol, vec3<f32>(0.92, 0.86, 0.76), coreAperture);
    emissive += vec3<f32>(1.15, 0.96, 0.72) * coreAperture;
    let beaconRing = exp(-abs(rq - 0.072) * 85.0);
    emissive += vec3<f32>(0.45, 0.85, 1.0) * (beaconRing * 0.8);
  } else if (capFeatureKind > 1.5) {
    // Rama North (+u): central docking hub + 3 radial stairways; South (-u): Big Horn + 6 Little Horns.
    let hullMetal = mix(vec3<f32>(0.16, 0.19, 0.24), vec3<f32>(0.25, 0.29, 0.35), rings * 0.65 + terraceStep * 0.35);
    baseCol = hullMetal;
    if (sideSign > 0.0) {
      let hubRing = smoothstep(0.14, 0.12, rq) * (1.0 - smoothstep(0.04, 0.03, rq));
      let bayDark = 1.0 - smoothstep(0.03, 0.055, rq);
      let stairSector = pow(max(0.0, cos(phi * 3.0)), 18.0);
      let stairTreads = 0.5 + 0.5 * sin(rq * 140.0);
      baseCol = mix(baseCol, vec3<f32>(0.34, 0.38, 0.44) * (0.78 + 0.22 * stairTreads), stairSector * smoothstep(0.10, 0.20, rq));
      baseCol = mix(baseCol, vec3<f32>(0.42, 0.46, 0.52), hubRing);
      baseCol = mix(baseCol, vec3<f32>(0.03, 0.04, 0.06), bayDark);
      let beaconRing = exp(-abs(rq - 0.075) * 90.0);
      emissive += vec3<f32>(0.28, 0.55, 0.95) * (beaconRing * 0.65);
    } else {
      let bigHorn = smoothstep(0.20, 0.02, rq);
      let hornTheta = floor((phi + SKY_SHELL_PI / 6.0) / (SKY_SHELL_TWO_PI / 6.0) + 6.0) * (SKY_SHELL_TWO_PI / 6.0);
      let hx = 0.42 * sin(hornTheta);
      let hz = -0.42 * cos(hornTheta);
      let dLittle = length(vec2<f32>(qx - hx, qz - hz));
      let littleHorn = smoothstep(0.075, 0.015, dLittle);
      let hornMask = clamp(max(bigHorn, littleHorn), 0.0, 1.0);
      baseCol = mix(baseCol, vec3<f32>(0.36, 0.41, 0.48) * (0.75 + 0.25 * rings), hornMask);
      emissive += vec3<f32>(0.12, 0.18, 0.28) * hornMask * 0.25;
    }
  } else if (capFeatureKind > 0.5) {
    // O'Neill / Side 3: hemispherical concentric docking hub & zero-g port at r = 0.
    let slopeGrass = smoothstep(0.75, 0.98, rq);
    baseCol = mix(baseCol, vec3<f32>(0.18, 0.28, 0.16), slopeGrass * 0.55);
    let hubCollar = smoothstep(0.24, 0.16, rq) * (1.0 - smoothstep(0.045, 0.025, rq));
    let dockWell = 1.0 - smoothstep(0.028, 0.05, rq);
    baseCol = mix(baseCol, vec3<f32>(0.42, 0.45, 0.50), hubCollar);
    baseCol = mix(baseCol, vec3<f32>(0.025, 0.03, 0.045), dockWell);
    let navRing = exp(-abs(rq - 0.068) * 95.0);
    emissive += vec3<f32>(0.35, 0.72, 1.0) * (navRing * 0.85);
  }

  return baseCol * (starCol * litDiff + ambient) + emissive;
}
`;
