// Line-for-line float32 TypeScript mirror of `./artificial-wgsl.ts` using `Math.fround`
// and `@arcward/detmath`, verifying CPU vs WGSL agreement deterministically.

import { LIGHT_BLOCK_FLOATS, type LightSample } from '@arcward/core';
import { clamp, dcos, dsin, dsqrt } from '@arcward/detmath';

const f32 = Math.fround;
const ART_TWO_PI = f32(6.283185307179586);
const ART_SEG_FEATHER = f32(0.1);
const ART_AXIS_LO = f32(-0.35);
const ART_AXIS_HI = f32(0.45);
const ART_MIRROR_LO = f32(-0.32);
const ART_MIRROR_HI = f32(0.38);
const ART_TRACK_LO = f32(-0.15);
const ART_TRACK_HI = f32(0.65);
const ART_DEAD_RAIL_EMBER = f32(0.08);

function fract32(x: number): number {
  const v = f32(x);
  return f32(v - Math.floor(v));
}

function smoothstep32(edge0: number, edge1: number, x: number): number {
  const t = f32(clamp(f32(f32(x - edge0) / f32(edge1 - edge0)), 0, 1));
  return f32(f32(t * t) * f32(3 - f32(2 * t)));
}

function artificialSegValueMirror(
  idx: number,
  deadMask: number,
  dimMask: number,
  dimGain: number,
): number {
  if (idx >= 0 && idx < 32) {
    if (((deadMask >>> idx) & 1) !== 0) return 0;
    if (((dimMask >>> idx) & 1) !== 0) return dimGain;
  }
  return 1;
}

export function artificialSegmentHealthMirror(
  sNorm: number,
  segCountF: number,
  deadMaskF: number,
  dimMaskF: number,
  dimGain: number,
): number {
  const segCount = Math.max(Math.round(segCountF), 1);
  const deadMask = Math.round(Math.max(deadMaskF, 0)) >>> 0;
  const dimMask = Math.round(Math.max(dimMaskF, 0)) >>> 0;
  const scaled = f32(fract32(sNorm) * f32(segCount));
  const idx = Math.floor(scaled) % segCount;
  const local = fract32(scaled);
  const cur = artificialSegValueMirror(idx, deadMask, dimMask, dimGain);

  if (local < ART_SEG_FEATHER) {
    const prevIdx = (idx + segCount - 1) % segCount;
    const prev = artificialSegValueMirror(prevIdx, deadMask, dimMask, dimGain);
    const t = smoothstep32(0, 1, f32(0.5 + f32(0.5 * f32(local / ART_SEG_FEATHER))));
    return f32(prev + f32(f32(cur - prev) * t));
  }
  if (local > f32(1 - ART_SEG_FEATHER)) {
    const nextIdx = (idx + 1) % segCount;
    const next = artificialSegValueMirror(nextIdx, deadMask, dimMask, dimGain);
    const t = smoothstep32(0, 1, f32(0.5 + f32(0.5 * f32(f32(1 - local) / ART_SEG_FEATHER))));
    return f32(next + f32(f32(cur - next) * t));
  }
  return cur;
}

function linearStripTrenchGainMirror(k: number, dayPhase: number, cycleCode: number): number {
  if (cycleCode > 1.5) return 1;
  if (cycleCode > 0.5) {
    return smoothstep32(ART_AXIS_LO, ART_AXIS_HI, f32(-f32(dcos(f32(ART_TWO_PI * dayPhase)))));
  }
  const onStart = f32(0.04 + f32(k * 0.032));
  const offEnd = f32(0.96 - f32(k * 0.032));
  return f32(
    smoothstep32(onStart, f32(onStart + 0.06), dayPhase) *
      f32(1 - smoothstep32(f32(offEnd - 0.06), offEnd, dayPhase)),
  );
}

/**
 * Mirrors `artificialLightSampleAtVec4` from `artificialLightWgsl` on the 16-float uniform
 * block packed by `artificialPackUniforms()`. Allocates only if `out` is omitted.
 */
export function sampleArtificialLightMirror(
  light: Float32Array,
  sNorm: number,
  uNorm: number,
  out: LightSample = { sunDirLocal: [0, 0, 1], sunVisible: 1, skyLight: 1 },
): LightSample {
  if (light.length < LIGHT_BLOCK_FLOATS) {
    throw new RangeError(`light buffer must have at least ${LIGHT_BLOCK_FLOATS} floats`);
  }
  const sn = f32(sNorm);
  const un = f32(uNorm);

  const halfWidthOverR = f32(light[2] ?? 0);
  const nightFloor = f32(light[3] ?? 0);

  const artKind = f32(light[4] ?? 0);
  const dayPhase = f32(light[5] ?? 0);
  const cond = f32(light[6] ?? 1);
  const q = f32(light[7] ?? 0);

  const globalFlicker = f32(light[8] ?? 1);
  const segCountF = f32(Math.max(f32(light[9] ?? 1), 1));
  const deadMaskF = f32(light[10] ?? 0);
  const dimMaskF = f32(light[11] ?? 0);
  const dimGain = f32(light[12] ?? 1);

  if (artKind < 0.5) {
    const cycle = smoothstep32(
      ART_AXIS_LO,
      ART_AXIS_HI,
      f32(-f32(dcos(f32(ART_TWO_PI * dayPhase)))),
    );
    const segHealth = artificialSegmentHealthMirror(sn, segCountF, deadMaskF, dimMaskF, dimGain);
    const sunVisible = f32(clamp(f32(f32(cycle * segHealth) * globalFlicker), 0, 1));

    const invSeg = f32(1 / segCountF);
    const nLeft = artificialSegmentHealthMirror(
      fract32(f32(sn - invSeg)),
      segCountF,
      deadMaskF,
      dimMaskF,
      dimGain,
    );
    const nRight = artificialSegmentHealthMirror(
      fract32(f32(sn + invSeg)),
      segCountF,
      deadMaskF,
      dimMaskF,
      dimGain,
    );
    const spill = f32(f32(f32(f32(nLeft + nRight) * 0.5) * cycle) * globalFlicker);
    const skyLight = f32(
      nightFloor +
        f32(
          f32(1 - nightFloor) * f32(clamp(f32(f32(0.85 * sunVisible) + f32(0.15 * spill)), 0, 1)),
        ),
    );

    out.sunDirLocal[0] = 0;
    out.sunDirLocal[1] = 0;
    out.sunDirLocal[2] = 1;
    out.sunVisible = sunVisible;
    out.skyLight = skyLight;
    return out;
  }

  if (artKind < 1.5) {
    const localFrac = fract32(f32(dayPhase - sn));
    const delta = f32(f32(localFrac - 0.5) * ART_TWO_PI);
    const uOverR = f32(un * halfWidthOverR);
    const vx = f32(q * f32(dsin(delta)));
    const vy = f32(-uOverR);
    const vz = f32(1 - f32(q * f32(dcos(delta))));
    const vLen2 = f32(f32(vx * vx) + f32(vy * vy) + f32(vz * vz));

    const cosD = f32(dcos(delta));
    const beam = smoothstep32(ART_TRACK_LO, ART_TRACK_HI, cosD);
    const sunSNorm = fract32(f32(dayPhase + 0.5));
    const rawRailHealth = artificialSegmentHealthMirror(
      sunSNorm,
      segCountF,
      deadMaskF,
      dimMaskF,
      dimGain,
    );
    const railHealth = f32(ART_DEAD_RAIL_EMBER + f32(f32(1 - ART_DEAD_RAIL_EMBER) * rawRailHealth));
    const sunVisible = f32(clamp(f32(f32(beam * railHealth) * globalFlicker), 0, 1));

    const tw = f32(f32(smoothstep32(f32(-0.35), f32(0.35), cosD) * railHealth) * globalFlicker);
    const skyLight = f32(
      nightFloor +
        f32(f32(1 - nightFloor) * f32(clamp(f32(f32(0.75 * sunVisible) + f32(0.25 * tw)), 0, 1))),
    );

    if (vLen2 > 1e-12) {
      const invLen = f32(1 / f32(dsqrt(vLen2)));
      out.sunDirLocal[0] = f32(vx * invLen) + 0;
      out.sunDirLocal[1] = f32(vy * invLen) + 0;
      out.sunDirLocal[2] = f32(vz * invLen);
    } else {
      out.sunDirLocal[0] = 0;
      out.sunDirLocal[1] = 0;
      out.sunDirLocal[2] = 1;
    }
    out.sunVisible = sunVisible;
    out.skyLight = skyLight;
    return out;
  }

  if (artKind < 2.5) {
    const rodEnd = q > 0.01 ? q : f32(0.88);
    const clampU = f32(clamp(un, -rodEnd, rodEnd));
    const dy = f32(f32(clampU - un) * halfWidthOverR);
    const invLen = f32(1 / f32(dsqrt(f32(1 + f32(dy * dy)))));
    out.sunDirLocal[0] = 0;
    out.sunDirLocal[1] = f32(dy * invLen) + 0;
    out.sunDirLocal[2] = invLen;

    const cycle = smoothstep32(
      ART_AXIS_LO,
      ART_AXIS_HI,
      f32(-f32(dcos(f32(ART_TWO_PI * dayPhase)))),
    );
    const uSeg = f32(clamp(f32(0.5 + f32(0.5 * un)), 0, f32(0.9999)));
    const segHealth = artificialSegmentHealthMirror(uSeg, segCountF, deadMaskF, dimMaskF, dimGain);
    const sunVisible = f32(clamp(f32(f32(f32(cycle * segHealth) * globalFlicker) * invLen), 0, 1));
    const skyLight = f32(
      nightFloor +
        f32(
          f32(1 - nightFloor) *
            f32(clamp(f32(f32(0.88 * sunVisible) + f32(f32(0.12 * cycle) * globalFlicker)), 0, 1)),
        ),
    );

    out.sunVisible = sunVisible;
    out.skyLight = skyLight;
    return out;
  }

  if (artKind < 3.5) {
    const nPairs = Math.min(6, Math.max(1, Math.round(f32(light[9] ?? 3))));
    const nPairsF = f32(nPairs);
    const gapHalf = f32(f32(clamp(q, 0, f32(0.8))) * f32(0.5));
    const cycleCode = f32(light[11] ?? 0);
    const phaseRad = f32(light[14] ?? 0);
    const theta = f32(ART_TWO_PI * fract32(sn));

    const duN = f32(f32(clamp(un, gapHalf, f32(0.92)) - un) * halfWidthOverR);
    const duS = f32(f32(clamp(un, f32(-0.92), -gapHalf) - un) * halfWidthOverR);
    const wN = f32(1 / f32(dsqrt(f32(1 + f32(duN * duN)))));
    const wS = f32(1 / f32(dsqrt(f32(1 + f32(duS * duS)))));

    let sumX = f32(0);
    let sumY = f32(0);
    let sumZ = f32(0);
    let totalW = f32(0);

    for (let i = 0; i < nPairs; i++) {
      const iF = f32(i);
      const thetaI = f32(phaseRad + f32(f32(iF / nPairsF) * ART_TWO_PI));
      const d = f32(f32(fract32(f32(f32(thetaI - theta) / ART_TWO_PI + 0.5)) - 0.5) * ART_TWO_PI);
      const absD = f32(Math.abs(d));
      const halfD = f32(absD * 0.5);
      const cz = f32(dsin(halfD));
      const cx = f32((d >= 0 ? 1 : -1) * f32(dcos(halfD)));
      const vf = f32(cz * smoothstep32(f32(0.03), f32(0.18), absD));

      const gN = linearStripTrenchGainMirror(iF, dayPhase, cycleCode);
      const wn = f32(f32(vf * wN) * gN);
      const lenN2 = f32(f32(cx * cx) + f32(duN * duN) + f32(cz * cz));
      if (lenN2 > 1e-12) {
        const s = f32(wn / f32(dsqrt(lenN2)));
        sumX = f32(sumX + f32(cx * s));
        sumY = f32(sumY + f32(duN * s));
        sumZ = f32(sumZ + f32(cz * s));
      }
      totalW = f32(totalW + wn);

      const gS = linearStripTrenchGainMirror(f32(nPairsF + iF), dayPhase, cycleCode);
      const ws = f32(f32(vf * wS) * gS);
      const lenS2 = f32(f32(cx * cx) + f32(duS * duS) + f32(cz * cz));
      if (lenS2 > 1e-12) {
        const s = f32(ws / f32(dsqrt(lenS2)));
        sumX = f32(sumX + f32(cx * s));
        sumY = f32(sumY + f32(duS * s));
        sumZ = f32(sumZ + f32(cz * s));
      }
      totalW = f32(totalW + ws);
    }

    const dirLen2 = f32(f32(sumX * sumX) + f32(sumY * sumY) + f32(sumZ * sumZ));
    if (dirLen2 > 1e-10) {
      const invDir = f32(1 / f32(dsqrt(dirLen2)));
      out.sunDirLocal[0] = f32(sumX * invDir) + 0;
      out.sunDirLocal[1] = f32(sumY * invDir) + 0;
      out.sunDirLocal[2] = f32(sumZ * invDir) + 0;
    } else {
      out.sunDirLocal[0] = 0;
      out.sunDirLocal[1] = 0;
      out.sunDirLocal[2] = 1;
    }

    const normScale = f32(f32(3.95) * f32(nPairsF / 3));
    const rawVis = f32(clamp(f32(totalW / normScale), 0, 1));
    const sunVisible = f32(clamp(f32(f32(rawVis * cond) * globalFlicker), 0, 1));
    const skyLight = f32(
      nightFloor +
        f32(
          f32(1 - nightFloor) *
            f32(
              clamp(
                f32(f32(0.65 * sunVisible) + f32(f32(f32(0.35 * rawVis) * cond) * globalFlicker)),
                0,
                1,
              ),
            ),
        ),
    );

    out.sunVisible = sunVisible;
    out.skyLight = skyLight;
    return out;
  }

  const strips = Math.max(Math.round(q), 1);
  const phaseRad = f32(light[10] ?? 0);
  const sunSign = f32((light[11] ?? 1) < 0 ? -1 : 1);
  const tiltMin = f32(light[12] ?? 0.55);
  const tiltMax = f32(light[13] ?? 0.95);

  const dayWave = f32(-f32(dcos(f32(ART_TWO_PI * dayPhase))));
  const sinDay = f32(dsin(f32(ART_TWO_PI * dayPhase)));
  const mirrorOpen = smoothstep32(ART_MIRROR_LO, ART_MIRROR_HI, dayWave);
  const beta = f32(
    clamp(
      f32(f32(0.7853981633974483) - f32(f32(f32(tiltMax - tiltMin) * f32(1.4)) * sinDay)),
      f32(0.18),
      f32(1.39),
    ),
  );
  const twoBeta = f32(2 * beta);
  const sin2B = f32(dsin(twoBeta));
  const cos2B = f32(dcos(twoBeta));

  const period = f32(ART_TWO_PI / f32(strips));
  const theta = f32(ART_TWO_PI * fract32(sn));
  const phi = f32(
    fract32(f32(f32(f32(theta - phaseRad) + f32(period * 0.5)) / ART_TWO_PI)) * ART_TWO_PI,
  );
  const idx = Math.min(strips - 1, Math.max(0, Math.floor(f32(phi / period))));
  const delta = f32(f32(phi - f32(idx * period)) - f32(period * 0.5));

  const dx = f32(-sin2B * f32(dsin(delta)));
  const dy = f32(sunSign * cos2B);
  const dz = f32(sin2B * f32(dcos(delta)));
  const dLen2 = f32(f32(dx * dx) + f32(dy * dy) + f32(dz * dz));
  if (dLen2 > 1e-12) {
    const invD = f32(1 / f32(dsqrt(dLen2)));
    out.sunDirLocal[0] = f32(dx * invD) + 0;
    out.sunDirLocal[1] = f32(dy * invD) + 0;
    out.sunDirLocal[2] = f32(dz * invD) + 0;
  } else {
    out.sunDirLocal[0] = 0;
    out.sunDirLocal[1] = 0;
    out.sunDirLocal[2] = 1;
  }

  const sunVisible = f32(
    clamp(
      f32(
        f32(f32(mirrorOpen * cond) * globalFlicker) *
          smoothstep32(0, f32(0.15), out.sunDirLocal[2]),
      ),
      0,
      1,
    ),
  );
  const skyLight = f32(
    nightFloor +
      f32(
        f32(1 - nightFloor) *
          f32(
            clamp(
              f32(
                f32(0.78 * sunVisible) +
                  f32(
                    f32(f32(0.22 * smoothstep32(f32(-0.45), f32(0.25), dayWave)) * cond) *
                      globalFlicker,
                  ),
              ),
              0,
              1,
            ),
          ),
      ),
  );

  out.sunVisible = sunVisible;
  out.skyLight = skyLight;
  return out;
}
