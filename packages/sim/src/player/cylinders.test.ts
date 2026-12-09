import {
  absS,
  emptyInputState,
  floorMod,
  fromAbsS,
  INPUT_BUTTONS,
  type RingSpec,
  shellOf,
  stripInfoAt,
} from '@arcward/core';
import { presets, ringSpecFromName } from '@arcward/ringspec';
import { describe, expect, it } from 'vitest';
import { stepWorld } from '../core/sim.ts';
import { discoverSystems } from '../core/systems.ts';
import { input } from '../core/test-fixtures.ts';
import { createWorld, setMode, setRing } from '../core/world.ts';
import { airDensityAt, craftAirThicknessM } from '../craft/physics.ts';
import { flyStep, setFlySpeed } from '../fly/fly.ts';
import { CAPSULE_RADIUS_M, createFlatGround, EYE_HEIGHT_M } from './capsule.ts';
import { resolvePlacement } from './place.ts';
import { defaultGroundForRing, getPlayerState, placePlayer, setPlayerGround } from './system.ts';

function cylinderSpec(
  id: 'oneill' | 'colony-closed' | 'rama' | 'topopolis',
  extra: Record<string, unknown> = {},
): RingSpec {
  const preset = presets[id];
  expect(preset).toBeDefined();
  return ringSpecFromName(`${id}-sim`, { ...preset, ...extra }).spec;
}

describe('cylinder sim physics, walled windows, placement, and craft air', () => {
  it('allows walking across O Neill window strips when windowDeck is walkable', () => {
    const oneill = cylinderSpec('oneill');
    const shell = shellOf(oneill);
    const C = oneill.circumferenceM;
    expect(shell.windowDeck).toBe('walkable');

    const baseInfo = stripInfoAt(0, shell);
    const startSNorm =
      baseInfo.nearestLandCenterSNorm +
      (baseInfo.stripHalfLandRad - 3 / oneill.radiusM) / (2 * Math.PI);
    const startPos = fromAbsS(startSNorm * C, C, 0, EYE_HEIGHT_M);

    const w = createWorld();
    setRing(w, oneill, startPos, [0, 0]);
    setPlayerGround(w, createFlatGround(C, 0.5));

    const systems = discoverSystems();
    const consumed = { x: 0, y: 0 };
    const runForward = input({
      moveY: 1,
      buttons: INPUT_BUTTONS.run,
    });
    stepWorld(w, systems, input(), consumed);
    for (let i = 0; i < 180; i++) {
      stepWorld(w, systems, runForward, consumed);
    }

    const sNorm = floorMod(absS(w.view.pos), C) / C;
    expect(stripInfoAt(sNorm, shell).zone).toBe('window');
  });

  it('blocks walking onto window strips and relocates spawns when windowDeck is walled', () => {
    const oneillWalled = cylinderSpec('oneill', { windowDeck: 'walled' });
    const shell = shellOf(oneillWalled);
    const C = oneillWalled.circumferenceM;
    expect(shell.windowDeck).toBe('walled');

    const baseInfo = stripInfoAt(0, shell);
    const marginRad = Math.min(
      baseInfo.stripHalfLandRad * 0.25,
      CAPSULE_RADIUS_M / Math.max(100, oneillWalled.radiusM),
    );
    const startSNorm =
      baseInfo.nearestLandCenterSNorm +
      (baseInfo.stripHalfLandRad - 3 / oneillWalled.radiusM) / (2 * Math.PI);
    const startPos = fromAbsS(startSNorm * C, C, 0, EYE_HEIGHT_M);

    const w = createWorld();
    setRing(w, oneillWalled, startPos, [0, 0]);
    const ground = createFlatGround(C, 0.5);
    setPlayerGround(w, ground);

    const systems = discoverSystems();
    const consumed = { x: 0, y: 0 };
    const runForward = input({
      moveY: 1,
      buttons: INPUT_BUTTONS.run,
    });
    stepWorld(w, systems, input(), consumed);
    for (let i = 0; i < 240; i++) {
      stepWorld(w, systems, runForward, consumed);
    }

    const sNorm = floorMod(absS(w.view.pos), C) / C;
    const endInfo = stripInfoAt(sNorm, shell);
    expect(endInfo.signedLandRad).toBeGreaterThanOrEqual(marginRad - 1e-5);
    const st = getPlayerState(w);
    expect(st).not.toBeNull();
    expect(st?.velS ?? 0).toBeLessThanOrEqual(0);

    // Placing directly in the center of a window strip relocates to dry land.
    const winCenterSNorm =
      baseInfo.nearestLandCenterSNorm + (baseInfo.stripPeriodRad * 0.5) / (2 * Math.PI);
    const winTarget = fromAbsS(winCenterSNorm * C, C, 0, 0);
    expect(stripInfoAt(winCenterSNorm, shell).zone).toBe('window');

    const placed = resolvePlacement(ground, winTarget, {
      circumferenceM: C,
      widthM: oneillWalled.widthM,
      shell,
      maxSearchRadiusM: Math.max(512, C * 0.25),
    });
    expect(placed.mode).toBe('walk');
    const placedSNorm = floorMod(absS(placed.pos), C) / C;
    expect(stripInfoAt(placedSNorm, shell).signedLandRad).toBeGreaterThanOrEqual(marginRad - 1e-6);
  });

  it('lands safely on Rama terrain and clamps enclosed fly movement inside radius and endcaps', () => {
    const rama = cylinderSpec('rama');
    const w = createWorld();
    const spawn = { ts0: 0, s: 0, u: 0, h: 0 };
    setRing(w, rama, spawn, [0, 0]);
    const ground = defaultGroundForRing(rama);
    const placed = placePlayer(w, ground, spawn, [0, 0], {
      maxSearchRadiusM: Math.max(512, rama.widthM * 0.48),
    });
    expect(placed.mode).toBe('walk');
    expect(placed.pos.h).toBeGreaterThan(0);

    // Enclosed flyStep clamps both vertical ceiling (< 0.94 * R) and endcaps (|u| <= W/2 - 2).
    const fly = { speedLog10: 1 };
    setFlySpeed(fly, 5); // 100 km/s
    setMode(w, 'fly');
    const bounds = {
      maxAltM: Math.max(10, rama.radiusM * 0.94),
      maxAbsU: Math.max(0, rama.widthM * 0.5 - 2),
    };
    const upRight = input({ moveX: 1, buttons: INPUT_BUTTONS.jump });
    flyStep(
      w.view,
      fly,
      { cur: upRight, prev: emptyInputState(), primed: true },
      rama.circumferenceM,
      0.5,
      bounds,
    );
    expect(w.view.pos.h).toBeLessThanOrEqual(rama.radiusM * 0.94 + 1e-6);
    expect(Math.abs(w.view.pos.u)).toBeLessThanOrEqual(rama.widthM * 0.5 - 2 + 1e-6);
  });

  it('computes pressurized full-radius craft air thickness and density on enclosed cylinders', () => {
    for (const id of ['oneill', 'rama', 'topopolis'] as const) {
      const spec = cylinderSpec(id);
      expect(craftAirThicknessM(spec)).toBeCloseTo(spec.radiusM, 6);
      const midDensity = airDensityAt(spec, 2_000);
      expect(midDensity).toBeGreaterThan(0);
      const upperDensity = airDensityAt(spec, spec.radiusM * 0.9);
      expect(upperDensity).toBeGreaterThan(0);
      expect(airDensityAt(spec, spec.radiusM)).toBe(0);
    }
  });

  it("spawns safely on Heaven's River upland terrain, clamps fly bounds, and reflects 0.86 g spin gravity", () => {
    const topo = cylinderSpec('topopolis');
    const w = createWorld();
    const spawn = fromAbsS(0.125 * topo.circumferenceM, topo.circumferenceM, 0, 0);
    setRing(w, topo, spawn, [0, 0]);
    expect(w.spin.gravityG).toBeCloseTo(0.86, 2);
    expect(w.spin.effectiveG * 9.80665).toBeCloseTo(8.43, 1);

    const ground = defaultGroundForRing(topo);
    const placed = placePlayer(w, ground, spawn, [0, 0], {
      maxSearchRadiusM: Math.max(512, topo.widthM * 0.48),
    });
    expect(placed.mode).toBe('walk');
    expect(placed.pos.h).toBeGreaterThan(50);

    const fly = { speedLog10: 1 };
    setFlySpeed(fly, 5); // 100 km/s
    setMode(w, 'fly');
    const bounds = {
      maxAltM: Math.max(10, topo.radiusM * 0.94),
      maxAbsU: Math.max(0, topo.widthM * 0.5 - 2),
    };
    const upRight = input({ moveX: 1, buttons: INPUT_BUTTONS.jump });
    flyStep(
      w.view,
      fly,
      { cur: upRight, prev: emptyInputState(), primed: true },
      topo.circumferenceM,
      1.5,
      bounds,
    );
    expect(w.view.pos.h).toBeCloseTo(bounds.maxAltM, 3);
    expect(Math.abs(w.view.pos.u)).toBeLessThanOrEqual(bounds.maxAbsU + 1e-6);
  });
});
