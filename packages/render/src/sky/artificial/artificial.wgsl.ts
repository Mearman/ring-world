// WGSL for rendering Scheme C artificial light sources and their illumination on the arch
// (task light-artificial, design 02):
// - `axis-line`: luminous spine along the central axis with dark dead-segment gaps,
//   sputtering amber brownout segments, and volumetric glow.
// - `track-sun`: engineered inner guideway rail (with status beacons and dead-rail gaps)
//   plus a moving limb-darkened radiant disc + glow that dims to an ember over dead rails.
//
// All functions accept individual vec4<f32> uniform rows (Apple Metal 3 safe: avoids
// MTLCompiler internal error on array<vec4<f32>, 4>-by-value parameters).

export const SKY_ARTIFICIAL_WGSL: string = /* wgsl */ `
const SKY_ART_TWO_PI: f32 = 6.283185307179586;
const SKY_ART_INV_TWO_PI: f32 = 0.15915494309189535;
const SKY_ART_SEG_FEATHER: f32 = 0.1;
const SKY_ART_AXIS_LO: f32 = -0.35;
const SKY_ART_AXIS_HI: f32 = 0.45;
const SKY_ART_TRACK_LO: f32 = -0.15;
const SKY_ART_TRACK_HI: f32 = 0.65;
const SKY_ART_DEAD_RAIL_EMBER: f32 = 0.08;
const SKY_ART_AXIS_RADIUS: f32 = 0.72;

struct ArtificialSourceResult {
  col: vec3<f32>,
  glare: vec3<f32>,
  warmth: f32,
  sunCos: f32,
};

fn skyArtSafeAtan2(y: f32, x: f32) -> f32 {
  let ok = x * x + y * y > 1e-12;
  return select(0.0, atan2(y, select(1.0, x, ok)), ok);
}

fn skyArtSegValue(idx: u32, deadMask: u32, dimMask: u32, dimGain: f32) -> f32 {
  if (idx >= 32u) {
    return 1.0;
  }
  if (((deadMask >> idx) & 1u) != 0u) {
    return 0.0;
  }
  if (((dimMask >> idx) & 1u) != 0u) {
    return dimGain;
  }
  return 1.0;
}

fn skyArtSegHealth(
  sNorm: f32,
  segCountF: f32,
  deadMaskF: f32,
  dimMaskF: f32,
  dimGain: f32,
) -> f32 {
  if (deadMaskF < 0.5 && dimMaskF < 0.5) {
    return 1.0;
  }
  let segCount = max(u32(round(max(segCountF, 1.0))), 1u);
  let deadMask = u32(round(max(deadMaskF, 0.0)));
  let dimMask = u32(round(max(dimMaskF, 0.0)));
  let scaled = fract(sNorm) * f32(segCount);
  let idx = u32(max(floor(scaled), 0.0)) % segCount;
  let local = fract(scaled);
  let cur = skyArtSegValue(idx, deadMask, dimMask, dimGain);

  if (local < SKY_ART_SEG_FEATHER) {
    let prevIdx = (idx + segCount - 1u) % segCount;
    let prev = skyArtSegValue(prevIdx, deadMask, dimMask, dimGain);
    let t = smoothstep(0.0, 1.0, 0.5 + 0.5 * (local / SKY_ART_SEG_FEATHER));
    return prev + (cur - prev) * t;
  }
  if (local > 1.0 - SKY_ART_SEG_FEATHER) {
    let nextIdx = (idx + 1u) % segCount;
    let next = skyArtSegValue(nextIdx, deadMask, dimMask, dimGain);
    let t = smoothstep(0.0, 1.0, 0.5 + 0.5 * ((1.0 - local) / SKY_ART_SEG_FEATHER));
    return next + (cur - next) * t;
  }
  return cur;
}

fn skyArtLimb(rNorm: f32) -> f32 {
  let mu = sqrt(max(1.0 - rNorm * rNorm, 0.0));
  let om = 1.0 - mu;
  return max(0.2, 1.0 - 0.42 * om - 0.18 * om * om);
}

// Evaluates Scheme C artificial light on the arch surface (sNorm in [0, 1), uNorm in [-1, 1]).
// Bit-consistent with @arcward/light's artificialLightSampleAtVec4.
fn skyArtSurfaceLight(
  l0: vec4<f32>,
  l1: vec4<f32>,
  l2: vec4<f32>,
  l3: vec4<f32>,
  sNorm: f32,
  uNorm: f32,
) -> vec4<f32> {
  let nightFloor = l0.w;
  let artKind = l1.x;
  let dayPhase = l1.y;
  let q = l1.w;

  let globalFlicker = l2.x;
  let segCountF = max(l2.y, 1.0);
  let deadMaskF = l2.z;
  let dimMaskF = l2.w;
  let dimGain = l3.x;

  if (artKind < 0.5) {
    let cycle = smoothstep(SKY_ART_AXIS_LO, SKY_ART_AXIS_HI, -cos(SKY_ART_TWO_PI * dayPhase));
    if (cycle * globalFlicker <= 0.0) {
      return vec4<f32>(0.0, 1.0, 0.0, nightFloor);
    }
    let segHealth = skyArtSegHealth(sNorm, segCountF, deadMaskF, dimMaskF, dimGain);
    let sunVisible = clamp(cycle * segHealth * globalFlicker, 0.0, 1.0);
    let invSeg = 1.0 / segCountF;
    let nLeft = skyArtSegHealth(fract(sNorm - invSeg), segCountF, deadMaskF, dimMaskF, dimGain);
    let nRight = skyArtSegHealth(fract(sNorm + invSeg), segCountF, deadMaskF, dimMaskF, dimGain);
    let spill = (nLeft + nRight) * 0.5 * cycle * globalFlicker;
    let skyLight = nightFloor + (1.0 - nightFloor) * clamp(0.85 * sunVisible + 0.15 * spill, 0.0, 1.0);
    return vec4<f32>(0.0, 1.0, sunVisible, skyLight);
  }

  let localFrac = fract(dayPhase - sNorm);
  let delta = (localFrac - 0.5) * SKY_ART_TWO_PI;
  let uOverR = uNorm * l0.z;
  let cosD = cos(delta);
  let vx = q * sin(delta);
  let vy = -uOverR;
  let vz = 1.0 - q * cosD;
  let dVec = vec3<f32>(vx, vy, vz);
  let dLen = length(dVec);
  let dNorm = select(vec3<f32>(0.0, 0.0, 1.0), dVec / max(dLen, 1e-6), dLen > 1e-6);

  let beam = smoothstep(SKY_ART_TRACK_LO, SKY_ART_TRACK_HI, cosD);
  let sunSNorm = fract(dayPhase + 0.5);
  let rawRailHealth = skyArtSegHealth(sunSNorm, segCountF, deadMaskF, dimMaskF, dimGain);
  let railHealth = SKY_ART_DEAD_RAIL_EMBER + (1.0 - SKY_ART_DEAD_RAIL_EMBER) * rawRailHealth;
  let sunVisible = clamp(beam * railHealth * globalFlicker, 0.0, 1.0);
  let tw = smoothstep(-0.35, 0.35, cosD) * railHealth * globalFlicker;
  let skyLight = nightFloor + (1.0 - nightFloor) * clamp(0.75 * sunVisible + 0.25 * tw, 0.0, 1.0);
  return vec4<f32>(dNorm.x, dNorm.z, sunVisible, skyLight);
}

fn evalAxisLineCore(
  dir: vec3<f32>,
  rc: f32,
  u0OverR: f32,
  camSNorm: f32,
  tEnd: f32,
  surfaceCov: f32,
  pixAng: f32,
  starCol: vec3<f32>,
  masterBright: f32,
  duskFrac: f32,
  warmth: f32,
  segCountF: f32,
  deadMaskF: f32,
  dimMaskF: f32,
  dimGain: f32,
  baseCol: vec3<f32>,
) -> ArtificialSourceResult {
  var col = baseCol;
  var glare = vec3<f32>(0.0);
  let a = dir.x * dir.x + dir.z * dir.z;
  let b = rc * dir.z;
  if (b > 0.0 && a > 1e-12) {
    let qSpine = SKY_ART_AXIS_RADIUS;
    let cSpine = rc * rc - qSpine * qSpine;
    let dSpine = b * b - a * cSpine;
    if (dSpine > 0.0) {
      let sd = sqrt(dSpine);
      let tNear = (b - sd) / a;
      if (tNear > 0.0 && tNear < tEnd) {
        let distTube = abs(u0OverR + tNear * dir.y);
        // Outside +/-0.85 R the core is empty and halo exp(-0.85 / 0.065) < 2e-6: skip atan2 & segment checks.
        if (distTube < 0.85) {
          let limbFade = smoothstep(0.0, 0.22, sd / qSpine);
          let tubeRad = max(0.0045, pixAng * tNear * 1.25);
          let coreOuter = tubeRad * 1.45;
          // Skip atan2 + segment health across the outer glow band whenever the axis-line is off.
          if (masterBright * limbFade > 1e-5 || distTube < coreOuter) {
            let rpx = tNear * dir.x;
            let rpz = tNear * dir.z - rc;
            let th = skyArtSafeAtan2(rpx, -rpz);
            let sSeg = fract(camSNorm + th * SKY_ART_INV_TWO_PI);
            let segHealth = skyArtSegHealth(sSeg, segCountF, deadMaskF, dimMaskF, dimGain);

            let coreCov = (1.0 - smoothstep(tubeRad * 0.55, coreOuter, distTube)) * limbFade;
            let segBright = masterBright * segHealth * limbFade;

            let brownout = clamp(1.0 - segHealth, 0.0, 1.0);
            let emitTint = mix(starCol, vec3<f32>(1.0, 0.52, 0.18), brownout * 0.72 + duskFrac * 0.35);
            if (coreCov > 0.001) {
              let housingCol = vec3<f32>(0.014, 0.017, 0.022) * (0.4 + 0.6 * masterBright);
              let liveCol = mix(emitTint, vec3<f32>(1.0, 0.99, 0.97), 0.45 * segBright) * (35.0 * segBright);
              let tubeCol = mix(housingCol, liveCol, smoothstep(0.01, 0.12, segBright));
              col = mix(col, tubeCol, coreCov * (1.0 - surfaceCov * 0.18));
            }

            if (segBright > 1e-5) {
              let nearGlow = select(0.0, exp(-distTube / 0.018) * 0.46, distTube < 0.32);
              let halo = nearGlow + exp(-distTube / 0.065) * 0.08;
              glare = emitTint * halo * segBright;
            }
          }
        }
      }
    }
  }
  return ArtificialSourceResult(col, glare, warmth, clamp(dir.z, 0.0, 1.0));
}

fn evalTrackSunCore(
  dir: vec3<f32>,
  rc: f32,
  u0OverR: f32,
  camSNorm: f32,
  tEnd: f32,
  pixAng: f32,
  starCol: vec3<f32>,
  sunDir: vec3<f32>,
  sunDist: f32,
  effAlpha: f32,
  sunPower: f32,
  rawRailHealth: f32,
  warmth: f32,
  discTint: vec3<f32>,
  coneEdge: f32,
  q: f32,
  globalFlicker: f32,
  segCountF: f32,
  deadMaskF: f32,
  dimMaskF: f32,
  dimGain: f32,
  baseCol: vec3<f32>,
) -> ArtificialSourceResult {
  var col = baseCol;
  var glare = vec3<f32>(0.0);
  let cosStar = clamp(dot(dir, sunDir), -1.0, 1.0);

  // 1. Subtle engineered inner track guideway ring at radius q * R (in front of far arch).
  let a = dir.x * dir.x + dir.z * dir.z;
  let b = rc * dir.z;
  if (q > 0.0 && a > 1e-12) {
    let cTrack = rc * rc - q * q;
    let dTrack = b * b - a * cTrack;
    if (dTrack > 0.0) {
      let sd = sqrt(dTrack);
      let tHits = vec2<f32>((b - sd) / a, (b + sd) / a);
      for (var k = 0; k < 2; k = k + 1) {
        let tRail = select(tHits.y, tHits.x, k == 0);
        if (tRail > 0.0 && tRail < tEnd) {
          let rpY = abs(u0OverR + tRail * dir.y);
          let railHalfW = max(0.0022, pixAng * tRail * 0.9);
          let outerEdge = railHalfW * 1.6;
          if (rpY < outerEdge) {
            let railCov = 1.0 - smoothstep(railHalfW * 0.5, outerEdge, rpY);
            if (railCov > 0.001) {
              let rpx = tRail * dir.x;
              let rpz = tRail * dir.z - rc;
              let th = skyArtSafeAtan2(rpx, -rpz);
              let sRail = fract(camSNorm + th * SKY_ART_INV_TWO_PI);
              let rHealth = skyArtSegHealth(sRail, segCountF, deadMaskF, dimMaskF, dimGain);
              let railDark = vec3<f32>(0.018, 0.022, 0.03);
              let beacon = starCol * (0.14 * rHealth * globalFlicker);
              col = mix(col, railDark + beacon, railCov * 0.72);
            }
          }
        }
      }
    }
  }

  // 2. Moving track-sun disc (visible whenever closer than any ring/wall hit).
  let safeEffAlpha = max(effAlpha, 1e-5);
  let discOuter = safeEffAlpha + pixAng * 0.9;
  if (sunDist < tEnd && (sunPower > 1e-5 || cosStar > 0.985 || discOuter > 0.17)) {
    let ang = acos(cosStar);
    var gCore: f32 = 0.0;
    if (ang < coneEdge) {
      if (ang < discOuter) {
        let discCov = 1.0 - smoothstep(safeEffAlpha - pixAng * 0.9, discOuter, ang);
        if (discCov > 0.0) {
          let rNorm = clamp(ang / safeEffAlpha, 0.0, 1.0);
          let ld = skyArtLimb(rNorm);
          let shroudCol = vec3<f32>(0.014, 0.017, 0.022);
          let emitCol = mix(discTint, vec3<f32>(1.0), 0.45 * ld * rawRailHealth) * (36.0 * sunPower * ld);
          let coreCol = mix(shroudCol, emitCol, smoothstep(0.0, 0.04, sunPower));
          col = mix(col, coreCol, discCov);
        }
      }
      if (sunPower > 1e-5) {
        gCore = exp(-(ang * ang) / (safeEffAlpha * safeEffAlpha * 24.0)) * 1.9;
      }
    }
    if (sunPower > 1e-5) {
      let gTail = 0.014 / (ang + 0.014);
      glare = discTint * (gCore + gTail * 0.65) * sunPower;
    }
  }

  return ArtificialSourceResult(col, glare, warmth, cosStar);
}

fn evalAxialRodCore(
  dir: vec3<f32>,
  rc: f32,
  u0OverR: f32,
  halfWOverR: f32,
  tEnd: f32,
  pixAng: f32,
  starCol: vec3<f32>,
  masterBright: f32,
  duskFrac: f32,
  warmth: f32,
  endNorm: f32,
  segCountF: f32,
  deadMaskF: f32,
  dimMaskF: f32,
  dimGain: f32,
  baseCol: vec3<f32>,
) -> ArtificialSourceResult {
  var col = baseCol;
  var glare = vec3<f32>(0.0);
  let rodEnd = select(0.88, endNorm, endNorm > 0.05);
  let a = dir.x * dir.x + dir.z * dir.z;
  let b = rc * dir.z;
  if (b > 0.0 && a > 1e-12) {
    // Line parameter along spin axis (x = 0, z = rc) closest to camera ray.
    let tAxis = b / a;
    if (tAxis > 0.0 && tAxis < tEnd) {
      let axX = tAxis * dir.x;
      let axZ = tAxis * dir.z - rc;
      let radialDist = length(vec2<f32>(axX, axZ));
      let uAxis = u0OverR + tAxis * dir.y;
      let uAxisNorm = uAxis / max(halfWOverR, 1e-4);
      let absUNorm = abs(uAxisNorm);
      let rodEndClip = rodEnd + 0.035;
      if (absUNorm < rodEndClip && radialDist < 0.72) {
        let endCapTaper = 1.0 - smoothstep(rodEnd - 0.015, rodEnd + 0.015, absUNorm);
        let uSeg = clamp(0.5 + 0.5 * uAxisNorm, 0.0, 0.9999);
        let segHealth = skyArtSegHealth(uSeg, segCountF, deadMaskF, dimMaskF, dimGain);
        let rodRadius = max(0.022, pixAng * tAxis * 1.45);
        let coreCov = (1.0 - smoothstep(rodRadius * 0.55, rodRadius * 1.45, radialDist)) * endCapTaper;

        // Metallic support collars at both ends +/- rodEnd * halfW.
        let mountBand = (1.0 - smoothstep(0.015, 0.04, abs(absUNorm - rodEnd))) *
          (1.0 - smoothstep(rodRadius * 1.8, rodRadius * 3.4, radialDist));
        let segBright = masterBright * segHealth;
        let brownout = clamp(1.0 - segHealth, 0.0, 1.0);
        let emitTint = mix(starCol, vec3<f32>(1.0, 0.55, 0.22), brownout * 0.65 + duskFrac * 0.3);

        if (mountBand > 0.001) {
          let collarCol = vec3<f32>(0.09, 0.11, 0.14) * (0.25 + 0.75 * masterBright);
          col = mix(col, collarCol, mountBand * 0.9);
        }
        if (coreCov > 0.001) {
          let housingCol = vec3<f32>(0.02, 0.025, 0.032) * (0.4 + 0.6 * masterBright);
          let liveCol = mix(emitTint, vec3<f32>(1.0, 0.99, 0.96), 0.55 * segBright) * (32.0 * segBright);
          let rodCol = mix(housingCol, liveCol, smoothstep(0.01, 0.12, segBright));
          col = mix(col, rodCol, coreCov);
        }

        if (segBright > 1e-5 && endCapTaper > 0.01) {
          let halo = exp(-radialDist / 0.032) * 0.52 + exp(-radialDist / 0.11) * 0.11;
          glare = emitTint * (halo * segBright * endCapTaper);
        }
      }
    }
  }
  return ArtificialSourceResult(col, glare, warmth, clamp(dir.z, 0.0, 1.0));
}

fn evalLinearStripsCore(
  dir: vec3<f32>,
  warmth: f32,
  starCol: vec3<f32>,
  brightScale: f32,
  baseCol: vec3<f32>,
) -> ArtificialSourceResult {
  // The six recessed wall trenches are emitted directly on the cylinder interior shell
  // (skyCylTrenchGlow in Sky/HifiSky/Terrain); add subtle zenith air bounce during illumination.
  let zenithGlow = starCol * (0.018 * clamp(brightScale, 0.0, 1.0) * max(dir.z, 0.0));
  return ArtificialSourceResult(baseCol + zenithGlow, vec3<f32>(0.0), warmth, clamp(dir.z, 0.0, 1.0));
}

fn evalMirrorsCore(
  dir: vec3<f32>,
  rc: f32,
  u0OverR: f32,
  halfWOverR: f32,
  camSNorm: f32,
  tEnd: f32,
  surfaceCov: f32,
  starCol: vec3<f32>,
  starAlpha: f32,
  dayPhase: f32,
  stripsF: f32,
  globalFlicker: f32,
  winFracF: f32,
  phaseRad: f32,
  sunSign: f32,
  tiltMin: f32,
  tiltMax: f32,
  mirLen: f32,
  baseCol: vec3<f32>,
) -> ArtificialSourceResult {
  var col = baseCol;
  var glare = vec3<f32>(0.0);
  let dayWave = -cos(SKY_ART_TWO_PI * dayPhase);
  let sinDay = sin(SKY_ART_TWO_PI * dayPhase);
  let mirrorOpen = smoothstep(-0.32, 0.38, dayWave);
  let warmth = 4.0 * mirrorOpen * (1.0 - mirrorOpen) * 0.45 * smoothstep(0.0, 0.05, mirrorOpen);
  // Skip mirror raycasts behind opaque interior terrain or opaque mullions.
  if (surfaceCov >= 0.85 || halfWOverR <= 0.0) {
    return ArtificialSourceResult(col, glare, warmth, clamp(dir.z, 0.0, 1.0));
  }

  let nStrips = clamp(i32(round(max(stripsF, 1.0))), 1, 6);
  let nStripsF = f32(nStrips);
  let period = SKY_ART_TWO_PI / nStripsF;
  let winFrac = clamp(winFracF, 0.05, 0.7);
  let beta = clamp(0.7853981633974483 - (tiltMax - tiltMin) * 1.4 * sinDay, 0.18, 1.39);
  let cosB = cos(beta);
  let sinB = sin(beta);
  let bladeLen = 2.0 * halfWOverR * clamp(mirLen, 0.25, 2.0);
  let halfWidthR = sin(min(1.2, 0.5 * winFrac * period)) * 1.06;
  let minT = select(0.0, tEnd, tEnd < 1e19);

  var bestT: f32 = 1e20;
  var bestAxial: f32 = 0.0;
  var bestTang: f32 = 0.0;
  var bestFront: f32 = 1.0;
  var bestNorm = vec3<f32>(0.0, 1.0, 0.0);

  for (var i: i32 = 0; i < nStrips; i = i + 1) {
    let winTheta = phaseRad + (f32(i) + 0.5) * period;
    let relPhi = winTheta - camSNorm * SKY_ART_TWO_PI;
    let sPhi = sin(relPhi);
    let cPhi = cos(relPhi);
    let rHat = vec3<f32>(sPhi, 0.0, -cPhi);
    let tHat = vec3<f32>(cPhi, 0.0, sPhi);

    let hinge = vec3<f32>(1.02 * rHat.x, -sunSign * halfWOverR - u0OverR, 1.02 * rHat.z + rc);
    let mNorm = vec3<f32>(-rHat.x * cosB, sunSign * sinB, -rHat.z * cosB);
    let bladeDir = vec3<f32>(rHat.x * sinB, sunSign * cosB, rHat.z * sinB);

    let denom = dot(dir, mNorm);
    if (abs(denom) > 1e-6) {
      let tM = dot(hinge, mNorm) / denom;
      if (tM > minT && tM < bestT) {
        let pRel = dir * tM - hinge;
        let wAxial = dot(pRel, bladeDir);
        if (wAxial >= 0.0 && wAxial <= bladeLen) {
          let wTang = dot(pRel, tHat);
          if (abs(wTang) <= halfWidthR) {
            bestT = tM;
            bestAxial = wAxial / max(bladeLen, 1e-4);
            bestTang = wTang / max(halfWidthR, 1e-4);
            bestFront = select(0.0, 1.0, denom < 0.0);
            bestNorm = mNorm;
          }
        }
      }
    }
  }

  let sunVec = vec3<f32>(0.0, sunSign, 0.0);
  if (bestT < 1e19) {
    // Structural panel seams across the mirror wing.
    let seamA = smoothstep(0.0, 0.03, abs(fract(bestAxial * 8.0) - 0.5));
    let seamT = smoothstep(0.0, 0.04, abs(fract(bestTang * 4.0) - 0.5));
    let panelGrid = 0.86 + 0.14 * min(seamA, seamT);
    let edgeFrame = smoothstep(0.94, 0.995, max(abs(bestTang), abs(bestAxial * 2.0 - 1.0)));

    let openAmt = mirrorOpen * globalFlicker;
    let faceMetal = mix(vec3<f32>(0.04, 0.045, 0.06), vec3<f32>(0.24, 0.27, 0.32), bestFront);
    var mirrorCol = faceMetal * panelGrid;

    if (bestFront > 0.5 && openAmt > 0.001) {
      // Reflected interior daylight + crisp reflected image of the Sun along the mirror wing.
      let reflRay = normalize(reflect(dir, bestNorm));
      let cosSun = clamp(dot(reflRay, sunVec), -1.0, 1.0);
      let ang = acos(cosSun);
      let safeAlpha = max(starAlpha * 1.4, 0.008);
      let sunDisc = 1.0 - smoothstep(safeAlpha * 0.7, safeAlpha * 1.6, ang);
      let sunHalo = exp(-ang / max(safeAlpha * 6.0, 0.05)) * 1.6;
      let ambientBounce = starCol * (0.35 + 1.35 * openAmt) * panelGrid;
      mirrorCol = mix(ambientBounce, starCol * (18.0 * openAmt), sunDisc) + starCol * (sunHalo * openAmt);
      glare = starCol * (sunHalo * 0.35 * openAmt * (1.0 - surfaceCov));
    } else if (bestFront < 0.5) {
      mirrorCol = vec3<f32>(0.015, 0.018, 0.025) * (0.4 + 0.6 * panelGrid);
    }

    mirrorCol = mix(mirrorCol, vec3<f32>(0.10, 0.11, 0.14), edgeFrame * 0.65);
    col = mix(col, mirrorCol, 1.0 - surfaceCov * 0.35);
  }

  let cosReflGuess = clamp(dot(dir, sunVec), -1.0, 1.0);
  return ArtificialSourceResult(col, glare, warmth, cosReflGuess);
}

// Fast SkyPass / HifiSkyPass entry point accepting CPU-precomputed per-frame lighting & sun constants.
fn evalArtificialSourcePrecomputed(
  dir: vec3<f32>,
  rc: f32,
  u0OverR: f32,
  halfWOverR: f32,
  camSNorm: f32,
  tEnd: f32,
  surfaceCov: f32,
  pixAng: f32,
  starCol: vec3<f32>,
  sunDir: vec3<f32>,
  sunDist: f32,
  effAlpha: f32,
  coneEdge: f32,
  warmth: f32,
  masterBrightOrSunPower: f32,
  duskFracOrRawRailHealth: f32,
  l1: vec4<f32>,
  l2: vec4<f32>,
  l3: vec4<f32>,
  baseCol: vec3<f32>,
) -> ArtificialSourceResult {
  let artKind = l1.x;
  let dayPhase = l1.y;
  let q = max(l1.w, 0.0);
  let globalFlicker = l2.x;
  let segCountF = max(l2.y, 1.0);
  let deadMaskF = l2.z;
  let dimMaskF = l2.w;
  let dimGain = l3.x;

  if (artKind < 0.5) {
    return evalAxisLineCore(
      dir, rc, u0OverR, camSNorm, tEnd, surfaceCov, pixAng, starCol,
      masterBrightOrSunPower, duskFracOrRawRailHealth, warmth,
      segCountF, deadMaskF, dimMaskF, dimGain, baseCol,
    );
  }

  if (artKind < 1.5) {
    let emberShift = 1.0 - duskFracOrRawRailHealth;
    let discTint = mix(starCol, vec3<f32>(1.0, 0.36, 0.12), emberShift * 0.8);
    return evalTrackSunCore(
      dir, rc, u0OverR, camSNorm, tEnd, pixAng, starCol,
      sunDir, sunDist, effAlpha, masterBrightOrSunPower, duskFracOrRawRailHealth,
      warmth, discTint, coneEdge, q, globalFlicker, segCountF, deadMaskF, dimMaskF, dimGain, baseCol,
    );
  }

  if (artKind < 2.5) {
    return evalAxialRodCore(
      dir, rc, u0OverR, halfWOverR, tEnd, pixAng, starCol,
      masterBrightOrSunPower, duskFracOrRawRailHealth, warmth, q,
      24.0, l2.z, l2.w, dimGain, baseCol,
    );
  }

  if (artKind < 3.5) {
    return evalLinearStripsCore(dir, warmth, starCol, masterBrightOrSunPower, baseCol);
  }

  return evalMirrorsCore(
    dir, rc, u0OverR, halfWOverR, camSNorm, tEnd, surfaceCov, starCol, effAlpha,
    dayPhase, q, globalFlicker, l2.y, l2.z, l2.w, l3.x, l3.y, l3.z, baseCol,
  );
}

// Draws the visible artificial light source (compat wrapper computing frame constants inline).
fn evalArtificialSource(
  dir: vec3<f32>,
  rc: f32,
  u0OverR: f32,
  halfWOverR: f32,
  camSNorm: f32,
  tEnd: f32,
  surfaceCov: f32,
  pixAng: f32,
  starCol: vec3<f32>,
  starAlpha: f32,
  _l0: vec4<f32>,
  l1: vec4<f32>,
  l2: vec4<f32>,
  l3: vec4<f32>,
  baseCol: vec3<f32>,
) -> ArtificialSourceResult {
  let artKind = l1.x;
  let dayPhase = l1.y;
  let q = max(l1.w, 0.0);
  let globalFlicker = l2.x;
  let segCountF = max(l2.y, 1.0);
  let deadMaskF = l2.z;
  let dimMaskF = l2.w;
  let dimGain = l3.x;

  if (artKind < 0.5) {
    let cycle = smoothstep(SKY_ART_AXIS_LO, SKY_ART_AXIS_HI, -cos(SKY_ART_TWO_PI * dayPhase));
    let masterBright = clamp(cycle * globalFlicker, 0.0, 1.0);
    let duskFrac = 4.0 * cycle * (1.0 - cycle);
    let warmth = duskFrac * 0.55 * smoothstep(0.0, 0.05, masterBright);
    return evalAxisLineCore(
      dir, rc, u0OverR, camSNorm, tEnd, surfaceCov, pixAng, starCol,
      masterBright, duskFrac, warmth, segCountF, deadMaskF, dimMaskF, dimGain, baseCol,
    );
  }

  if (artKind < 1.5) {
    let localFrac = fract(dayPhase - camSNorm);
    let delta = (localFrac - 0.5) * SKY_ART_TWO_PI;
    let toSun = vec3<f32>(q * sin(delta), -u0OverR, rc - q * cos(delta));
    let sunDist = length(toSun);
    let sunDir = toSun / max(sunDist, 1e-5);
    let cosD = cos(delta);
    let beam = smoothstep(SKY_ART_TRACK_LO, SKY_ART_TRACK_HI, cosD);
    let sunSNorm = fract(dayPhase + 0.5);
    let rawRailHealth = skyArtSegHealth(sunSNorm, segCountF, deadMaskF, dimMaskF, dimGain);
    let railHealth = SKY_ART_DEAD_RAIL_EMBER + (1.0 - SKY_ART_DEAD_RAIL_EMBER) * rawRailHealth;
    let sunPower = clamp(beam * railHealth * globalFlicker, 0.0, 1.0);
    let lowAngle = 1.0 - smoothstep(0.15, 0.75, max(sunDir.z, 0.0));
    let warmth = clamp((lowAngle * 0.5 + (1.0 - rawRailHealth) * 0.45) * smoothstep(0.0, 0.25, sunPower), 0.0, 0.85);
    let effAlpha = clamp((starAlpha * 1.6) / max(sunDist, 0.08), 0.0045, 0.11);
    let discTint = mix(starCol, vec3<f32>(1.0, 0.36, 0.12), (1.0 - rawRailHealth) * 0.8);
    let coneEdge = max(effAlpha * 18.0 + pixAng * 2.0, 0.08);

    return evalTrackSunCore(
      dir, rc, u0OverR, camSNorm, tEnd, pixAng, starCol,
      sunDir, sunDist, effAlpha, sunPower, rawRailHealth, warmth, discTint, coneEdge,
      q, globalFlicker, segCountF, deadMaskF, dimMaskF, dimGain, baseCol,
    );
  }

  if (artKind < 2.5) {
    let cycle = smoothstep(SKY_ART_AXIS_LO, SKY_ART_AXIS_HI, -cos(SKY_ART_TWO_PI * dayPhase));
    let masterBright = clamp(cycle * globalFlicker, 0.0, 1.0);
    let duskFrac = 4.0 * cycle * (1.0 - cycle);
    let warmth = duskFrac * 0.55 * smoothstep(0.0, 0.05, masterBright);
    return evalAxialRodCore(
      dir, rc, u0OverR, halfWOverR, tEnd, pixAng, starCol,
      masterBright, duskFrac, warmth, q, 24.0, deadMaskF, dimMaskF, dimGain, baseCol,
    );
  }

  if (artKind < 3.5) {
    return evalLinearStripsCore(dir, 0.0, starCol, l1.z * globalFlicker, baseCol);
  }

  return evalMirrorsCore(
    dir, rc, u0OverR, halfWOverR, camSNorm, tEnd, surfaceCov, starCol, starAlpha,
    dayPhase, q, globalFlicker, l2.y, l2.z, l2.w, l3.x, l3.y, l3.z, baseCol,
  );
}
`;
