import {
  deltaPosS,
  emptyViewState,
  type FrameContext,
  maxTileLevelFor,
  type RingSpec,
  tilesAround,
} from '@arcward/core';
import { presets, ringSpecFromName } from '@arcward/ringspec';
import { describe, expect, it } from 'vitest';
import { HIFI_SKY_SHADER_WGSL, HifiSkyPass } from '../atmosphere-hifi/hifi-sky-pass.ts';
import { hifiAtmosParams } from '../atmosphere-hifi/model.ts';
import { createAtmosphereHifiPass } from '../atmosphere-hifi/pass.ts';
import { effectiveCloudLayerForRing, STAND_IN_LAYER } from '../clouds/model.ts';
import { buildTerrainShaderWgsl } from '../terrain/pass.ts';
import { createSelectScratch, selectTilesInto } from '../terrain/select.ts';
import { WATER_SHADER_WGSL } from '../water/pass.ts';
import {
  makeSkyCameraSetup,
  ringAirThicknessM,
  writeSkyCameraUniforms,
  writeSkyShellUniforms,
} from './geometry.ts';
import { createSkyPass, SKY_SHADER_WGSL } from './pass.ts';

function cylinderSpec(
  id: 'oneill' | 'colony-closed' | 'rama' | 'topopolis',
  extra: Record<string, unknown> = {},
): RingSpec {
  const preset = presets[id];
  expect(preset).toBeDefined();
  return ringSpecFromName(`${id}-test`, { ...preset, ...extra }).spec;
}

function openRingSpec(id: 'great' | 'orbital' | 'bishop'): RingSpec {
  const preset = presets[id];
  expect(preset).toBeDefined();
  return ringSpecFromName(`${id}-test`, { ...preset }).spec;
}

interface CapturedWrite {
  readonly floats: Float32Array;
}

function makePassTestHarness(deferPipelines = false) {
  const g = globalThis as Record<string, unknown>;
  g.GPUShaderStage ??= { VERTEX: 1, FRAGMENT: 2, COMPUTE: 4 };
  g.GPUBufferUsage ??= {
    MAP_READ: 1,
    MAP_WRITE: 2,
    COPY_SRC: 4,
    COPY_DST: 8,
    INDEX: 16,
    VERTEX: 32,
    UNIFORM: 64,
    STORAGE: 128,
    INDIRECT: 256,
    QUERY_RESOLVE: 512,
  };
  g.GPUTextureUsage ??= {
    COPY_SRC: 1,
    COPY_DST: 2,
    TEXTURE_BINDING: 4,
    STORAGE_BINDING: 8,
    RENDER_ATTACHMENT: 16,
  };
  g.GPUMapMode ??= { READ: 1, WRITE: 2 };

  const writes: CapturedWrite[] = [];
  let passDraws = 0;

  const noopPass = () => ({
    setPipeline() {},
    setBindGroup() {},
    setViewport() {},
    setScissorRect() {},
    draw() {
      passDraws++;
    },
    dispatchWorkgroups() {},
    end() {},
  });

  const makePipelineAsync = () =>
    deferPipelines
      ? new Promise<GPURenderPipeline & GPUComputePipeline>(() => {})
      : Promise.resolve({} as GPURenderPipeline & GPUComputePipeline);

  const device = {
    limits: { maxTextureDimension2D: 8192 },
    createBuffer(desc: GPUBufferDescriptor): GPUBuffer {
      const backing = new ArrayBuffer(desc.size);
      return {
        label: desc.label ?? 'buffer',
        destroy() {},
        async mapAsync() {},
        getMappedRange() {
          return backing;
        },
        unmap() {},
      } as unknown as GPUBuffer;
    },
    createTexture(desc: GPUTextureDescriptor): GPUTexture {
      return {
        label: desc.label ?? 'texture',
        createView() {
          return { label: `${desc.label ?? 'tex'} view` } as GPUTextureView;
        },
        destroy() {},
      } as unknown as GPUTexture;
    },
    createSampler: () => ({}) as GPUSampler,
    createBindGroupLayout: () => ({}) as GPUBindGroupLayout,
    createPipelineLayout: () => ({}) as GPUPipelineLayout,
    createBindGroup: () => ({}) as GPUBindGroup,
    createShaderModule: () => ({}) as GPUShaderModule,
    createComputePipelineAsync: makePipelineAsync,
    createRenderPipelineAsync: makePipelineAsync,
    createRenderPipeline: () => ({}) as GPURenderPipeline,
    createCommandEncoder: () =>
      ({
        beginRenderPass: noopPass,
        beginComputePass: noopPass,
        copyBufferToBuffer() {},
        finish: () => ({}) as GPUCommandBuffer,
      }) as unknown as GPUCommandEncoder,
    queue: {
      writeBuffer(
        _buf: GPUBuffer,
        _offset: number,
        data: BufferSource,
        dataOffset?: number,
        size?: number,
      ) {
        if (data instanceof ArrayBuffer) {
          const byteOff = dataOffset ?? 0;
          const byteLen = size ?? data.byteLength - byteOff;
          if (byteLen >= 4) {
            writes.push({ floats: new Float32Array(data.slice(byteOff, byteOff + byteLen)) });
          }
          return;
        }
        if (ArrayBuffer.isView(data)) {
          const elemBytes = data instanceof Float32Array ? 4 : 1;
          const elemOff = dataOffset ?? 0;
          const byteOff = data.byteOffset + elemOff * elemBytes;
          const byteLen =
            size !== undefined ? size * elemBytes : data.byteLength - elemOff * elemBytes;
          if (byteLen >= 4) {
            writes.push({
              floats: new Float32Array(data.buffer.slice(byteOff, byteOff + byteLen)),
            });
          }
        }
      },
      writeTexture() {},
      submit() {},
      onSubmittedWorkDone: () => Promise.resolve(),
    },
  } as unknown as GPUDevice;

  return {
    device,
    writes,
    get passDraws() {
      return passDraws;
    },
    makeContext(ring: RingSpec): FrameContext {
      return {
        device,
        encoder: device.createCommandEncoder(),
        colorView: {} as GPUTextureView,
        depthView: {} as GPUTextureView,
        frameUniforms: {} as GPUBuffer,
        width: 1280,
        height: 720,
        timeS: 240,
        dtS: 1 / 60,
        quality: 'high',
        ring,
        origin: { ts0: 0, s: 0, u: 0, h: 0, absS: 0 },
        view: {
          ...emptyViewState(),
          h: 2,
          fovRad: 1.0,
        },
      } as unknown as FrameContext;
    },
  };
}

describe('parametric cylinder rendering helpers, shaders, and passes', () => {
  it('computes enclosed ringAirThicknessM === radiusM while leaving open rings unchanged', () => {
    for (const id of ['oneill', 'colony-closed', 'rama', 'topopolis'] as const) {
      const spec = cylinderSpec(id);
      expect(ringAirThicknessM(spec)).toBeCloseTo(spec.radiusM, 6);
    }

    for (const id of ['great', 'orbital', 'bishop'] as const) {
      const spec = openRingSpec(id);
      const airM = ringAirThicknessM(spec);
      expect(airM).toBeGreaterThan(0);
      expect(airM).toBeLessThan(spec.radiusM);
      expect(airM).toBeLessThanOrEqual(300_000);
    }
  });

  it('keeps hifiAtmosParams physically scaled on compact enclosed cylinders', () => {
    for (const id of ['oneill', 'colony-closed', 'rama', 'topopolis'] as const) {
      const spec = cylinderSpec(id);
      const params = hifiAtmosParams(spec);
      expect(params.airThicknessM).toBeCloseTo(spec.radiusM, 6);
      expect(params.rayScaleHeightM).toBeGreaterThanOrEqual(2000);
      expect(params.rayleighBeta[0]).toBeGreaterThan(0);
      expect(params.rayleighBeta[0]).toBeLessThan(1e-5);
      expect(Number.isFinite(params.rayScaleHeightM)).toBe(true);
      expect(Number.isFinite(params.mieScaleHeightM)).toBe(true);
      expect(Number.isFinite(params.mieScattering)).toBe(true);
      expect(Number.isFinite(params.mieExtinction)).toBe(true);
    }
  });

  it('packs writeSkyShellUniforms lanes accurately for cylinder presets and open rings', () => {
    const out = new Float32Array(8);

    const oneillWalkable = cylinderSpec('oneill');
    writeSkyShellUniforms(oneillWalkable, out, 0);
    expect(out[0]).toBe(3); // stripCount
    expect(out[1]).toBeCloseTo(0.5, 6); // windowFraction
    expect(out[3]).toBe(1); // isEnclosed
    expect(out[7]).toBe(0); // windowDeckWalled === 'walkable'

    const oneillWalled = cylinderSpec('oneill', { windowDeck: 'walled' });
    writeSkyShellUniforms(oneillWalled, out, 0);
    expect(out[0]).toBe(3);
    expect(out[1]).toBeCloseTo(0.5, 6);
    expect(out[3]).toBe(1);
    expect(out[7]).toBe(1); // windowDeckWalled === 'walled'

    const closed = cylinderSpec('colony-closed');
    writeSkyShellUniforms(closed, out, 0);
    expect(out[0]).toBe(0);
    expect(out[1]).toBe(0);
    expect(out[3]).toBe(1);

    const rama = cylinderSpec('rama');
    writeSkyShellUniforms(rama, out, 0);
    expect(out[0]).toBe(0);
    expect(out[1]).toBe(0);
    expect(out[3]).toBe(1);
    expect(out[4]).toBeGreaterThan(0); // capDepthOverR for bowl endcaps
    expect(out[5]).toBeGreaterThan(0); // capFeatureKind for rama-poles
    expect(out[6]).toBeGreaterThan(0); // macroLayoutKind for annular-sea

    const topopolis = cylinderSpec('topopolis');
    writeSkyShellUniforms(topopolis, out, 0);
    expect(out[0]).toBe(0); // stripCount
    expect(out[1]).toBe(0); // windowFraction
    expect(out[3]).toBe(1); // isEnclosed
    expect(out[4]).toBe(0); // capDepthOverR for flat endcaps
    expect(out[5]).toBe(3); // capFeatureKind for mountain-barrier
    expect(out[6]).toBe(2); // macroLayoutKind for topopolis-rivers
    expect(out[7]).toBe(0); // windowDeckWalled

    const great = openRingSpec('great');
    writeSkyShellUniforms(great, out, 0);
    expect(Array.from(out)).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
  });

  it('bounds CDLOD tile levels and selects antipodal overhead tiles on compact cylinders', () => {
    for (const id of ['oneill', 'colony-closed', 'rama', 'topopolis'] as const) {
      const spec = cylinderSpec(id);
      const C = spec.circumferenceM;
      const maxLevel = maxTileLevelFor(C);
      const scratch = createSelectScratch(256);

      const n = selectTilesInto(
        {
          ring: spec,
          cam: { ts0: 0, s: 16, u: 0, h: 2 },
          yaw: 0,
          pitch: -0.1,
          fovRad: 1.1,
          aspect: 16 / 9,
          viewportHeight: 1080,
          quality: 'high',
          refH: 0,
        },
        scratch,
      );

      expect(n).toBeGreaterThan(0);
      for (let i = 0; i < n; i++) {
        const tile = scratch.tiles[i];
        if (!tile) throw new Error(`missing tile ${i}`);
        const key = tile.key;
        expect(key.level).toBeGreaterThanOrEqual(0);
        expect(key.level).toBeLessThanOrEqual(maxLevel);
        const around = tilesAround(key.level, C);
        expect(key.ts).toBeGreaterThanOrEqual(0);
        expect(key.ts).toBeLessThan(around);
      }
    }

    // Looking steeply upward on O'Neill selects tiles across the overhead antipode (~C/2 away).
    const oneill = cylinderSpec('oneill');
    const C = oneill.circumferenceM;
    const cam = { ts0: 0, s: 0, u: 0, h: 2 };
    const upScratch = createSelectScratch(512);
    const nUp = selectTilesInto(
      {
        ring: oneill,
        cam,
        yaw: 0,
        pitch: Math.PI * 0.45,
        fovRad: 1.1,
        aspect: 16 / 9,
        viewportHeight: 1080,
        quality: 'high',
        refH: 0,
      },
      upScratch,
    );

    expect(nUp).toBeGreaterThan(0);
    let maxAbsDeltaS = 0;
    for (let i = 0; i < nUp; i++) {
      const tile = upScratch.tiles[i];
      if (!tile) throw new Error(`missing up tile ${i}`);
      const k = tile.key;
      const scale0 = 1 << k.level;
      const centerPos = {
        ts0: k.ts * scale0 + (scale0 >> 1),
        s: k.level === 0 ? 32 : 0,
        u: 0,
        h: 0,
      };
      maxAbsDeltaS = Math.max(maxAbsDeltaS, Math.abs(deltaPosS(cam, centerPos, C)));
    }
    expect(maxAbsDeltaS).toBeGreaterThan(C * 0.25);
  });

  it('scales compact cylinder cloud layers inside the radius while leaving large enclosed habitats and open rings untouched', () => {
    for (const id of ['oneill', 'colony-closed', 'rama'] as const) {
      const spec = cylinderSpec(id);
      const scaled = effectiveCloudLayerForRing(STAND_IN_LAYER, spec);
      expect(scaled.topM).toBeLessThanOrEqual(spec.radiusM * 0.48 + 1e-6);
      expect(scaled.baseM).toBeGreaterThan(0);
      expect(scaled.baseM).toBeLessThan(scaled.topM);
    }

    const topopolisLayer = effectiveCloudLayerForRing(STAND_IN_LAYER, cylinderSpec('topopolis'));
    expect(topopolisLayer.baseM).toBe(STAND_IN_LAYER.baseM);
    expect(topopolisLayer.topM).toBe(STAND_IN_LAYER.topM);

    const great = openRingSpec('great');
    const openLayer = effectiveCloudLayerForRing(STAND_IN_LAYER, great);
    expect(openLayer.baseM).toBe(STAND_IN_LAYER.baseM);
    expect(openLayer.topM).toBe(STAND_IN_LAYER.topM);
  });

  it('composes all cylinder WGSL shaders with required helpers', () => {
    const terrainWgsl = buildTerrainShaderWgsl();

    for (const shader of [SKY_SHADER_WGSL, HIFI_SKY_SHADER_WGSL]) {
      expect(shader).toContain('skyCylWindowInfo');
      expect(shader).toContain('skyCylTrenchGlow');
      expect(shader).toContain('skyCylIntersectEndcap');
      expect(shader).toContain('evalAxialRodCore');
      expect(shader).toContain('evalLinearStripsCore');
      expect(shader).toContain('evalMirrorsCore');
    }

    expect(terrainWgsl).toContain('terrainWindowInfo');
    expect(terrainWgsl).toContain('skyCylTrenchGlow');
    expect(terrainWgsl).toContain('lightSampleAtVec4x4');
    expect(WATER_SHADER_WGSL).toContain('cylCosSin');
  });

  it('uploads strictly finite uniforms from SkyPass and HifiSkyPass across all cylinder presets', async () => {
    const expectedShell = new Float32Array(8);

    for (const id of ['oneill', 'colony-closed', 'rama', 'topopolis'] as const) {
      const spec = cylinderSpec(id);
      writeSkyShellUniforms(spec, expectedShell, 0);

      // SkyPass encode
      const skyHarness = makePassTestHarness(false);
      const skyPass = createSkyPass();
      await skyPass.init(skyHarness.device, spec);
      skyHarness.writes.length = 0;
      skyPass.encode(skyHarness.makeContext(spec));
      expect(skyHarness.passDraws).toBeGreaterThan(0);
      const skyUniformWrite = skyHarness.writes.find((w) => w.floats.length === 84);
      expect(skyUniformWrite).toBeDefined();
      for (const w of skyHarness.writes) {
        for (let i = 0; i < w.floats.length; i++) {
          expect(Number.isFinite(w.floats[i])).toBe(true);
        }
      }
      if (!skyUniformWrite) throw new Error('missing SkyPass uniform write');
      for (let i = 0; i < 8; i++) {
        expect(skyUniformWrite.floats[76 + i]).toBeCloseTo(expectedShell[i] ?? 0, 5);
      }
      skyPass.destroy();

      // HifiSkyPass encode
      const hifiHarness = makePassTestHarness(false);
      const atmosPrep = createAtmosphereHifiPass();
      const hifiSky = new HifiSkyPass(atmosPrep);
      await atmosPrep.init(hifiHarness.device, spec);
      await hifiSky.init(hifiHarness.device, spec);
      hifiHarness.writes.length = 0;
      hifiSky.encode(hifiHarness.makeContext(spec));
      expect(hifiHarness.passDraws).toBeGreaterThan(0);
      const hifiUniformWrite = hifiHarness.writes.find((w) => w.floats.length === 72);
      expect(hifiUniformWrite).toBeDefined();
      for (const w of hifiHarness.writes) {
        for (let i = 0; i < w.floats.length; i++) {
          expect(Number.isFinite(w.floats[i])).toBe(true);
        }
      }
      if (!hifiUniformWrite) throw new Error('missing HifiSkyPass uniform write');
      for (let i = 0; i < 8; i++) {
        expect(hifiUniformWrite.floats[64 + i]).toBeCloseTo(expectedShell[i] ?? 0, 5);
      }
      hifiSky.destroy();
      atmosPrep.destroy();
    }
  });

  it('keeps sky inertial spin phase continuous across live spin changes and updates atmos scale height', () => {
    const spec = cylinderSpec('oneill');
    const twoPi = 2 * Math.PI;
    const tChange = 300;

    // Spin at 1 g until t = 300 s, then double spin speed (4 g) while preserving instantaneous angle.
    const setup1 = makeSkyCameraSetup(spec, 0, 128, 0, 2, tChange, 0);
    const fasterSpinMps = spec.spinMps * 2;
    const fasterSpec = {
      ...spec,
      spinMps: fasterSpinMps,
      gravityG: (fasterSpinMps * fasterSpinMps) / (spec.radiusM * 9.80665),
      rotationS: spec.circumferenceM / fasterSpinMps,
    };
    const newBaseSpin = ((((tChange / fasterSpec.rotationS) % 1) + 1) % 1) * twoPi;
    const offset = (((setup1.spinPhaseRad - newBaseSpin) % twoPi) + twoPi) % twoPi;

    const setup2 = makeSkyCameraSetup(fasterSpec, 0, 128, 0, 2, tChange, offset);
    const diffAtChange = Math.abs(
      Math.atan2(
        Math.sin(setup2.inertialAngleRad - setup1.inertialAngleRad),
        Math.cos(setup2.inertialAngleRad - setup1.inertialAngleRad),
      ),
    );
    expect(diffAtChange).toBeLessThan(1e-6);

    const out = new Float32Array(16);
    writeSkyCameraUniforms(fasterSpec, 0, 128, 0, 2, tChange, 0.1, out, 0, offset);
    expect(out[15]).toBeCloseTo(setup2.inertialAngleRad, 5);

    // Stopping spin to 0 g and checking writeSkyCameraUniforms freezes starfield at offset.
    const stoppedSpec = { ...spec, spinMps: 0, gravityG: 0, rotationS: 0 };
    writeSkyCameraUniforms(
      stoppedSpec,
      0,
      128,
      0,
      2,
      tChange + 120,
      0.1,
      out,
      0,
      setup1.spinPhaseRad,
    );
    expect(out[15]).toBeCloseTo(setup1.inertialAngleRad, 5);

    // Atmosphere scale heights scale inversely with gravityG, with smooth 0 g lower bound.
    const p1 = hifiAtmosParams(spec);
    const p4 = hifiAtmosParams(fasterSpec);
    const p0 = hifiAtmosParams(stoppedSpec);
    expect(p4.rayScaleHeightM).toBeLessThan(p1.rayScaleHeightM);
    expect(p0.rayScaleHeightM).toBeGreaterThan(p1.rayScaleHeightM);
  });
});
