import {
  fromAbsS,
  stripInfoAt,
  TILE_HEIGHT_SAMPLES,
  TILE_MATERIAL_SAMPLES,
  TILE_QUADS,
  WATER_KIND_IDS,
} from '@arcward/core';
import { presets, ringSpecFromName } from '@arcward/ringspec';
import { describe, expect, it } from 'vitest';
import { ringContext } from '../context/ring-context.ts';
import { generateOverview, overviewSize } from '../overview/overview.ts';
import { emptyWaterInfo } from '../water/carve/valley.ts';
import { groundFor } from './ground.ts';
import {
  groundAndWaterAt,
  heightAt,
  isTrenchPoint,
  materialAt,
  omittedOctaveBound,
  sampleCoarse,
  topopolisRiverInfoAt,
  WINDOW_DECK_HEIGHT_M,
} from './layers.ts';
import { generateTile, generateTileTs } from './tile.ts';

describe('parametric enclosed cylinders (worldgen)', () => {
  it('accepts 4,096 m quantum enclosed cylinders and rejects unquantised circumferences', () => {
    for (const id of ['oneill', 'colony-closed', 'rama', 'topopolis'] as const) {
      const { spec } = ringSpecFromName(`cyl-${id}`, presets[id]);
      const ctx = ringContext(spec);
      expect(ctx.isEnclosed).toBe(true);
      expect(ctx.hasShellTransforms).toBe(true);
      expect(Number.isInteger(ctx.localPeriodS)).toBe(true);
    }

    const custom = ringSpecFromName('cyl-custom-16k', {
      ringClass: 'oneill',
      radiusM: 2607.6,
    }).spec;
    expect(custom.circumferenceM).toBe(16_384);
    expect(ringContext(custom).tilesAround0).toBe(256);

    const invalidEnclosed = {
      ...ringSpecFromName('cyl-bad', presets.oneill).spec,
      circumferenceM: 10_000,
    };
    expect(() => ringContext(invalidEnclosed)).toThrow(RangeError);

    const invalidOpen = {
      ...ringSpecFromName('open-bad', presets.small).spec,
      circumferenceM: 4096,
    };
    expect(() => ringContext(invalidOpen)).toThrow(RangeError);
  });

  it('builds oneill with flat 0.5 m foundation window strips, dry decks, scaled relief, and level-6 tile parity/wrap', () => {
    const { spec } = ringSpecFromName('oneill-world', presets.oneill);
    const ctx = ringContext(spec);
    expect(ctx.hasWindowStrips).toBe(true);
    expect(ctx.reliefScale).toBeLessThan(0.5);

    const C = spec.circumferenceM;
    const winPos = fromAbsS(C / 6, C);
    expect(stripInfoAt(1 / 6, ctx.shell).zone).toBe('window');

    const wInfo = emptyWaterInfo();
    const winH = groundAndWaterAt(ctx, winPos.ts0, winPos.s, 2000, wInfo);
    expect(winH).toBe(WINDOW_DECK_HEIGHT_M);
    expect(wInfo.kind).toBe(WATER_KIND_IDS.none);
    expect(materialAt(ctx, winPos.ts0, winPos.s, 2000)).toBe(ctx.materialIds.foundation);

    const coarseWin = sampleCoarse(ctx, 1 / 6, 0.25);
    expect(coarseWin.heightM).toBe(WINDOW_DECK_HEIGHT_M);
    expect(coarseWin.water).toBe(false);
    expect(coarseWin.material).toBe(ctx.materialIds.foundation);

    // Enclosed hull suppresses 2,600 m open-rim spill mountains near ±W/2.
    const rimLand = fromAbsS(0, C);
    const hRim = heightAt(ctx, rimLand.ts0, rimLand.s, ctx.halfWidthM * 0.99);
    expect(Math.abs(hRim)).toBeLessThan(1200);

    // Level-6 tiles (6 tiles around at C = 24,576 m): verify TS/WASM identity, sample parity, and ts=6 wrap.
    for (let ts = 0; ts < 6; ts++) {
      const tile = generateTile(ctx, { level: 6, ts, tu: 0 });
      const tileTs = generateTileTs(ctx, { level: 6, ts, tu: 0 });
      expect(tile.heights).toEqual(tileTs.heights);
      expect(tile.material).toEqual(tileTs.material);
    }

    const tile0 = generateTile(ctx, { level: 6, ts: 0, tu: 0 });
    const tile6 = generateTile(ctx, { level: 6, ts: 6, tu: 0 });
    expect(tile6.heights).toEqual(tile0.heights);
    expect(tile6.material).toEqual(tile0.material);

    const level6Bound = omittedOctaveBound(ctx, 6, 0) + 2e-3;
    for (const [vx, vy] of [
      [0, 0],
      [32, 17],
      [TILE_QUADS - 1, TILE_QUADS - 1],
    ] as const) {
      const ts0 = vx % ctx.tilesAround0;
      const u = vy * TILE_QUADS;
      const idxH = (vy + 1) * TILE_HEIGHT_SAMPLES + (vx + 1);
      expect(
        Math.abs((tile0.heights[idxH] as number) - Math.fround(heightAt(ctx, ts0, 0, u))),
      ).toBeLessThanOrEqual(level6Bound);
    }

    const tileL0 = generateTile(ctx, { level: 0, ts: 0, tu: 0 });
    for (const [vx, vy] of [
      [0, 0],
      [32, 17],
      [TILE_QUADS - 1, TILE_QUADS - 1],
    ] as const) {
      const idxH = (vy + 1) * TILE_HEIGHT_SAMPLES + (vx + 1);
      const idxM = vy * TILE_MATERIAL_SAMPLES + vx;
      expect(Object.is(tileL0.heights[idxH], Math.fround(heightAt(ctx, 0, vx, vy)))).toBe(true);
      expect(tileL0.material[idxM]).toBe(materialAt(ctx, 0, vx, vy));
    }
  });

  it('builds colony-closed with 360-degree land, level-6 wrap (5 tiles), and rejects unaligned level 7', () => {
    const { spec } = ringSpecFromName('colony-world', presets['colony-closed']);
    const ctx = ringContext(spec);
    expect(ctx.hasWindowStrips).toBe(false);
    expect(spec.circumferenceM).toBe(20_480);

    // No window decks anywhere around the circumference.
    for (let k = 0; k < 12; k++) {
      const sNorm = k / 12;
      const pos = fromAbsS(sNorm * spec.circumferenceM, spec.circumferenceM);
      const rimH = heightAt(ctx, pos.ts0, pos.s, ctx.halfWidthM * 0.99);
      expect(Math.abs(rimH)).toBeLessThan(1200);
    }

    const tile0 = generateTile(ctx, { level: 6, ts: 0, tu: 0 });
    const tile5 = generateTile(ctx, { level: 6, ts: 5, tu: 0 });
    expect(tile5.heights).toEqual(tile0.heights);
    expect(tile5.material).toEqual(tile0.material);

    // 20,480 / 64 = 320 tilesAround0; 320 / 128 = 2.5 (invalid at level 7).
    expect(() => generateTile(ctx, { level: 7, ts: 0, tu: 0 })).toThrow(RangeError);
  });

  it('builds Rama annular-sea with Cylindrical Sea, central island, 500 m southern cliff, and 6 dry light trenches', () => {
    const { spec } = ringSpecFromName('rama-world', presets.rama);
    const ctx = ringContext(spec);
    expect(ctx.isAnnularSea).toBe(true);
    const C = spec.circumferenceM;

    // Cylindrical Sea submerged away from central island.
    const seaPos = fromAbsS(0.1 * C, C);
    const seaInfo = emptyWaterInfo();
    const seaH = groundAndWaterAt(ctx, seaPos.ts0, seaPos.s, 0, seaInfo);
    expect(seaH).toBeLessThan(0);
    expect(seaInfo.kind).toBe(WATER_KIND_IDS.sea);
    expect(materialAt(ctx, seaPos.ts0, seaPos.s, 0)).toBe(ctx.materialIds.water);

    // Central island ("New York") near sNorm = 0.5, uNorm = 0 rises above sea level.
    const islCoarse = sampleCoarse(ctx, 0.5, 0);
    expect(islCoarse.heightM).toBeGreaterThan(10);
    expect(islCoarse.water).toBe(false);
    const islPos = fromAbsS(0.5 * C, C);
    expect(heightAt(ctx, islPos.ts0, islPos.s, 0)).toBeGreaterThan(5);

    // North Plain (+0.5 * halfWidth) vs Southern 500 m cliff & South Plain (-0.5 * halfWidth).
    const plainPos = fromAbsS(0.15 * C, C);
    const northH = heightAt(ctx, plainPos.ts0, plainPos.s, 0.5 * ctx.halfWidthM);
    const southH = heightAt(ctx, plainPos.ts0, plainPos.s, -0.5 * ctx.halfWidthM);
    expect(northH).toBeGreaterThan(15);
    expect(northH).toBeLessThan(120);
    expect(southH).toBeGreaterThan(430);
    expect(southH).toBeLessThan(570);

    // Sharp southern cliff transition around uNorm = -0.10.
    expect(heightAt(ctx, plainPos.ts0, plainPos.s, -0.08 * ctx.halfWidthM)).toBeLessThan(0);
    expect(heightAt(ctx, plainPos.ts0, plainPos.s, -0.13 * ctx.halfWidthM)).toBeGreaterThan(400);

    // 6 linear light trenches at sNorm = 0, 1/3, 2/3 on both North (+0.5) and South (-0.5) halves.
    for (let i = 0; i < 3; i++) {
      const sNorm = i / 3;
      const shoulderS = sNorm + 0.008; // ~393 m from trench axis (outside ~140 m trench half-width)
      const trenchPos = fromAbsS(sNorm * C, C);
      const shoulderPos = fromAbsS(shoulderS * C, C);
      for (const uNorm of [0.5, -0.5] as const) {
        const u = uNorm * ctx.halfWidthM;
        expect(isTrenchPoint(ctx, sNorm, uNorm)).toBeGreaterThan(0.95);
        expect(isTrenchPoint(ctx, shoulderS, uNorm)).toBe(0);
        const th = heightAt(ctx, trenchPos.ts0, trenchPos.s, u);
        const sh = heightAt(ctx, shoulderPos.ts0, shoulderPos.s, u);
        expect(th).toBeGreaterThan(0);
        expect(sh - th).toBeGreaterThan(10);
        expect(materialAt(ctx, trenchPos.ts0, trenchPos.s, u)).toBe(ctx.materialIds.foundation);
      }
    }
  });

  it('computes 1024x512 cylinder overview sizes, preserves open rings, and matches sampleCoarse', () => {
    for (const id of ['oneill', 'colony-closed', 'rama', 'topopolis'] as const) {
      const { spec } = ringSpecFromName(`ov-cyl-${id}`, presets[id]);
      expect(overviewSize(spec)).toEqual([1024, 512]);
      expect(overviewSize(spec, 512)).toEqual([512, 512]);

      const ctx = ringContext(spec);
      const ov = generateOverview(ctx, 128, 64);
      expect(ov.heights).toHaveLength(128 * 64);
      for (const [x, y] of [
        [0, 0],
        [43, 32],
        [64, 16],
        [127, 63],
      ] as const) {
        const idx = y * 128 + x;
        const sNorm = (x + 0.5) / 128;
        const uNorm = ((y + 0.5) / 64) * 2 - 1;
        const exp = sampleCoarse(ctx, sNorm, uNorm);
        expect(ov.heights[idx]).toBe(Math.fround(exp.heightM));
      }
    }
  });

  it('supports groundFor height queries and capsule sweeps on oneill and rama', () => {
    const oneillCtx = ringContext(ringSpecFromName('ground-oneill', presets.oneill).spec);
    const oneillGround = groundFor(oneillCtx);
    const winPos = fromAbsS(oneillCtx.spec.circumferenceM / 6, oneillCtx.spec.circumferenceM);
    const winH = oneillGround.heightAt(winPos.ts0, winPos.s, 0);
    expect(winH).toBe(WINDOW_DECK_HEIGHT_M);
    const hitWin = oneillGround.sweepCapsule(
      { ...winPos, u: 0, h: winH + 2 },
      { ...winPos, u: 0, h: winH - 2 },
      0.4,
      1.8,
    );
    expect(hitWin.pos.h).toBeCloseTo(winH, 2);
    expect(hitWin.hitNormal?.[2]).toBeGreaterThan(0.9);

    const ramaCtx = ringContext(ringSpecFromName('ground-rama', presets.rama).spec);
    const ramaGround = groundFor(ramaCtx);
    const northPos = fromAbsS(0.15 * ramaCtx.spec.circumferenceM, ramaCtx.spec.circumferenceM);
    const northU = 0.5 * ramaCtx.halfWidthM;
    const southU = -0.5 * ramaCtx.halfWidthM;
    const gN = ramaGround.heightAt(northPos.ts0, northPos.s, northU);
    const gS = ramaGround.heightAt(northPos.ts0, northPos.s, southU);
    expect(Number.isFinite(gN)).toBe(true);
    expect(Number.isFinite(gS)).toBe(true);
    expect(gS - gN).toBeGreaterThan(350);

    const hitNorth = ramaGround.sweepCapsule(
      { ...northPos, u: northU, h: gN + 3 },
      { ...northPos, u: northU, h: gN - 3 },
      0.4,
      1.8,
    );
    expect(hitNorth.hitNormal).toBeDefined();
    expect(hitNorth.pos.h).toBeGreaterThan(gN - 0.1);
  });

  it("builds Heaven's River (topopolis) with four alternating meandering rivers, dry uplands, end barriers with lock notches, and level-9 tile parity/wrap", () => {
    const { spec } = ringSpecFromName('heavens-river', presets.topopolis);
    const ctx = ringContext(spec);
    const C = spec.circumferenceM;
    expect(ctx.isEnclosed).toBe(true);
    expect(ctx.isTopopolisRivers).toBe(true);
    expect(ctx.hasShellTransforms).toBe(true);
    expect(C).toBe(557_056);

    const wInfo = emptyWaterInfo();
    for (let k = 0; k < 4; k++) {
      const expectedDirU = k % 2 === 0 ? 1 : -1;
      const centers: number[] = [];
      for (const uNorm of [-0.6, 0, 0.4]) {
        const info = topopolisRiverInfoAt(ctx, k / 4, uNorm);
        expect(info.riverIndex).toBe(k);
        expect(info.flowDirU).toBe(expectedDirU);

        const pos = fromAbsS(info.centerS * C, C);
        const uM = uNorm * ctx.halfWidthM;
        const h = groundAndWaterAt(ctx, pos.ts0, pos.s, uM, wInfo);
        expect(h).toBeLessThan(ctx.waterLevelM);
        expect(wInfo.kind).toBe(WATER_KIND_IDS.river);
        expect(Math.sign(wInfo.flowU)).toBe(expectedDirU);
      }
      for (const uSample of [-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75]) {
        const info = topopolisRiverInfoAt(ctx, k / 4, uSample);
        centers.push(((info.centerS - k / 4 + 1.5) % 1) - 0.5);
      }
      const spread = Math.max(...centers) - Math.min(...centers);
      expect(spread).toBeGreaterThan(0.015);

      // Inter-river midpoints stay well above waterLevelM as dry uplands.
      const midS = ((k + 0.5) / 4) % 1;
      const midPos = fromAbsS(midS * C, C);
      const midH = groundAndWaterAt(ctx, midPos.ts0, midPos.s, 0, wInfo);
      expect(midH).toBeGreaterThan(50);
      expect(wInfo.kind).toBe(WATER_KIND_IDS.none);

      // End barriers rise > 1,400 m between rivers while river lock notches stay submerged.
      for (const endUNorm of [-0.992, 0.992]) {
        const uEndM = endUNorm * ctx.halfWidthM;
        const barrierH = heightAt(ctx, midPos.ts0, midPos.s, uEndM);
        expect(barrierH).toBeGreaterThan(1400);

        const endInfo = topopolisRiverInfoAt(ctx, k / 4, endUNorm);
        const lockPos = fromAbsS(endInfo.centerS * C, C);
        const lockH = groundAndWaterAt(ctx, lockPos.ts0, lockPos.s, uEndM, wInfo);
        expect(lockH).toBeLessThan(ctx.waterLevelM);
        expect(wInfo.kind).toBe(WATER_KIND_IDS.river);
      }
    }

    // Level-9 tiles (17 tiles around at C = 557,056 m): verify TS/WASM fallback parity and ts=17 wrap.
    for (const ts of [0, 4, 8, 12, 16]) {
      const tile = generateTile(ctx, { level: 9, ts, tu: 0 });
      const tileTs = generateTileTs(ctx, { level: 9, ts, tu: 0 });
      expect(tile.heights).toEqual(tileTs.heights);
      expect(tile.material).toEqual(tileTs.material);
    }

    const tile0 = generateTile(ctx, { level: 9, ts: 0, tu: 0 });
    const tile17 = generateTile(ctx, { level: 9, ts: 17, tu: 0 });
    expect(tile17.heights).toEqual(tile0.heights);
    expect(tile17.material).toEqual(tile0.material);

    const level9Bound = omittedOctaveBound(ctx, 9, 0) + 2e-3;
    expect(Number.isFinite(level9Bound)).toBe(true);
    for (const [vx, vy] of [
      [0, 0],
      [32, 17],
      [TILE_QUADS - 1, TILE_QUADS - 1],
    ] as const) {
      const pos = fromAbsS(vx * 512, C);
      const u = vy * 512;
      const idxH = (vy + 1) * TILE_HEIGHT_SAMPLES + (vx + 1);
      expect(
        Math.abs((tile0.heights[idxH] as number) - Math.fround(heightAt(ctx, pos.ts0, pos.s, u))),
      ).toBeLessThanOrEqual(level9Bound);
    }

    const tileL0 = generateTile(ctx, { level: 0, ts: 0, tu: 0 });
    for (const [vx, vy] of [
      [0, 0],
      [32, 17],
      [TILE_QUADS - 1, TILE_QUADS - 1],
    ] as const) {
      const idxH = (vy + 1) * TILE_HEIGHT_SAMPLES + (vx + 1);
      const idxM = vy * TILE_MATERIAL_SAMPLES + vx;
      expect(Object.is(tileL0.heights[idxH], Math.fround(heightAt(ctx, 0, vx, vy)))).toBe(true);
      expect(tileL0.material[idxM]).toBe(materialAt(ctx, 0, vx, vy));
    }

    const ground = groundFor(ctx);
    const uplandPos = fromAbsS(0.125 * C, C);
    const uH = ground.heightAt(uplandPos.ts0, uplandPos.s, 0);
    expect(uH).toBeGreaterThan(50);
    const hitUpland = ground.sweepCapsule(
      { ...uplandPos, u: 0, h: uH + 3 },
      { ...uplandPos, u: 0, h: uH - 3 },
      0.4,
      1.8,
    );
    expect(hitUpland.hitNormal).toBeDefined();
    expect(hitUpland.pos.h).toBeGreaterThan(uH - 0.1);
  });
});
