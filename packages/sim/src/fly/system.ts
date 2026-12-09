import {
  deltaPosS,
  effectiveSpinGravityG,
  INPUT_BUTTONS,
  isEnclosedShell,
  type RingPos,
  type RingSpec,
} from '@arcward/core';
import { discretePressCount } from '../core/input.ts';
import type { System, World } from '../core/types.ts';
import { copyPos, DEFAULT_FOV_RAD, DEFAULT_SPEED_LOG10 } from '../core/world.ts';
import {
  isTraversalFeelEnabled,
  isTraversalFeelReducedMotion,
  stepDynamicFov,
  TRAVERSAL_FEEL,
} from '../player/traversal-feel.ts';
import {
  applyWheel,
  type FlyDampedVelocity,
  flyStep,
  flyStepSmooth,
  resetFlyDampedVelocity,
} from './fly.ts';

interface FlyFeelRuntime {
  vel: FlyDampedVelocity;
  speedSeeded: boolean;
  wasFlying: boolean;
  lastRing: RingSpec | null;
  lastPos: RingPos;
  hasLastPos: boolean;
}

const flyFeelRuntimes = new WeakMap<World, FlyFeelRuntime>();

function getOrCreateFlyFeel(world: World): FlyFeelRuntime {
  let rt = flyFeelRuntimes.get(world);
  if (!rt) {
    rt = {
      vel: { velS: 0, velU: 0, velH: 0 },
      speedSeeded: false,
      wasFlying: false,
      lastRing: null,
      lastPos: { ts0: 0, s: 0, u: 0, h: 0 },
      hasLastPos: false,
    };
    flyFeelRuntimes.set(world, rt);
  }
  return rt;
}

function posChangedExternally(a: RingPos, b: RingPos, circumferenceM: number): boolean {
  if (
    !Number.isFinite(a.ts0) ||
    !Number.isFinite(a.s) ||
    !Number.isFinite(a.u) ||
    !Number.isFinite(a.h) ||
    !Number.isFinite(b.ts0) ||
    !Number.isFinite(b.s) ||
    !Number.isFinite(b.u) ||
    !Number.isFinite(b.h)
  ) {
    return true;
  }
  return (
    Math.abs(deltaPosS(a, b, circumferenceM)) > 1e-6 ||
    Math.abs(a.u - b.u) > 1e-6 ||
    Math.abs(a.h - b.h) > 1e-6
  );
}

/**
 * The debug fly camera. The fly toggle flips between fly and walk once per discrete press
 * (always available in M1, decision `2026-12-08-fly-camera-controls`); `?flags=fly` only
 * starts in fly mode. When `?flags=traversal-feel` is off, the wheel always sets fly speed
 * and movement is instant; when `?flags=traversal-feel` is on, wheel speed applies only in
 * fly mode, starting speed seeds to 25 m/s, velocity damps smoothly, and dynamic FOV tracks speed.
 */
export const system: System = {
  name: 'fly',
  order: 100,
  tick(world, dtS) {
    const { input, view, fly, ring } = world;
    const feelEnabled = isTraversalFeelEnabled(world);
    const wheelDelta = input.cur.wheelAccum - input.prev.wheelAccum;

    // Odd parity honours multiple rapid presses recorded within a single 60 Hz tick.
    if ((discretePressCount(input, INPUT_BUTTONS.flyToggle, 'flyTogglePresses') & 1) === 1) {
      view.mode = view.mode === 'fly' ? 'walk' : 'fly';
    }
    const bounds =
      ring && isEnclosedShell(ring)
        ? {
            maxAltM: Math.max(10, ring.radiusM * 0.94),
            maxAbsU: Math.max(0, ring.widthM * 0.5 - 2),
          }
        : undefined;

    if (!feelEnabled) {
      applyWheel(fly, wheelDelta);
      if (!ring || world.path || view.mode !== 'fly') return;
      flyStep(view, fly, input, ring.circumferenceM, dtS, bounds);
      if (Number.isFinite(ring.radiusM) && ring.radiusM > 0) {
        const h = Number.isFinite(view.pos.h) ? Math.max(0, view.pos.h) : 0;
        world.spin.effectiveG = effectiveSpinGravityG(ring.radiusM, world.spin.omegaRadS, h, 0);
      } else {
        world.spin.effectiveG = world.spin.gravityG;
      }
      return;
    }

    const rt = getOrCreateFlyFeel(world);
    if (!ring || world.path || view.mode !== 'fly') {
      if (rt.wasFlying) {
        resetFlyDampedVelocity(rt.vel);
        if (world.path) view.fovRad = DEFAULT_FOV_RAD;
      }
      rt.wasFlying = false;
      rt.hasLastPos = false;
      rt.lastRing = ring;
      return;
    }

    // Seed brisk 25 m/s starting fly speed once if still at untouched default (10 m/s).
    if (!rt.speedSeeded) {
      rt.speedSeeded = true;
      if (fly.speedLog10 === DEFAULT_SPEED_LOG10) {
        fly.speedLog10 = TRAVERSAL_FEEL.flyStartSpeedLog10;
      }
    }

    applyWheel(fly, wheelDelta);

    const C = ring.circumferenceM;
    const ringChanged = rt.lastRing !== ring;
    const teleported =
      !rt.wasFlying ||
      !rt.hasLastPos ||
      (Number.isFinite(C) && C > 0 && posChangedExternally(view.prev, rt.lastPos, C));
    if (ringChanged || teleported) {
      resetFlyDampedVelocity(rt.vel);
      if (ringChanged || (teleported && rt.wasFlying)) {
        view.fovRad = DEFAULT_FOV_RAD;
      }
    }

    const speedMps = flyStepSmooth(
      view,
      fly,
      input,
      C,
      dtS,
      rt.vel,
      TRAVERSAL_FEEL.flyDampingRatePerS,
      bounds,
    );
    stepDynamicFov(view, speedMps, dtS, isTraversalFeelReducedMotion(world));

    if (Number.isFinite(ring.radiusM) && ring.radiusM > 0) {
      const h = Number.isFinite(view.pos.h) ? Math.max(0, view.pos.h) : 0;
      world.spin.effectiveG = effectiveSpinGravityG(ring.radiusM, world.spin.omegaRadS, h, 0);
    } else {
      world.spin.effectiveG = world.spin.gravityG;
    }

    copyPos(view.pos, rt.lastPos);
    rt.hasLastPos = true;
    rt.wasFlying = true;
    rt.lastRing = ring;
  },
};
