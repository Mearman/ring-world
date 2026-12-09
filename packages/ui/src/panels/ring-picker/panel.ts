// Ring picker: switch class preset, start a new world with a random name, and the ring's facts.
import { formatAddress, randomRingName } from '@arcward/address';
import {
  type ArtificialLightKind,
  type EnclosureKind,
  type EndcapFeatures,
  type EndcapShape,
  type LinearStripCycleMode,
  MAX_SPIN_GRAVITY_G,
  type MacroLayoutKind,
  type RingOverrides,
  spinGravityG,
  spinRotationPeriodS,
  spinRpmFromSpeed,
  spinSpeedForGravity,
  type WindowDeckMode,
  type WorldAddress,
} from '@arcward/core';
import { collapsibleHeader, h, setText, uid } from '../../dom.ts';
import {
  formatDuration,
  formatGravity,
  formatLength,
  formatRpm,
  formatSpinSpeed,
} from '../../format.ts';
import type { Panel, UiApi } from '../../types.ts';
import {
  computeOrreryGeometry,
  ORRERY_CENTER,
  ORRERY_PHASE_R,
  ORRERY_RING_R,
  ORRERY_SIZE,
} from './orrery.ts';
import {
  activeTourTimeId,
  adjacentTourPreset,
  detectTourView,
  formatTourPath,
  isTourInSearch,
  isTourStored,
  setTourStored,
  TOUR_TIMES,
  TOUR_VIEWS,
  tourStepLabel,
} from './tour.ts';

function go(api: UiApi, a: WorldAddress, win: Window | null = null): void {
  const path = formatAddress(a);
  if (api.navigate) api.navigate(path);
  else (win ?? globalThis).location.assign(path);
}

function goTour(api: UiApi, a: WorldAddress, win: Window | null = null): void {
  setTourStored(true);
  const path = formatTourPath(a);
  if (api.navigate) api.navigate(path);
  else (win ?? globalThis).location.assign(path);
}

export const RING_PICKER_STYLE_ID = 'aw-ring-picker-style';

export const RING_PICKER_CSS = `
.aw-p-ring-picker .aw-keep-view-row {
  gap: 0.35em;
  align-items: center;
}
.aw-p-ring-picker .aw-keep-view-row[hidden] {
  display: none;
}
.aw-p-ring-picker .aw-shell-panel {
  margin-top: 0.65em;
  padding-top: 0.55em;
  border-top: 1px solid var(--aw-line);
  display: flex;
  flex-direction: column;
  gap: 0.35em;
}
.aw-p-ring-picker .aw-shell-panel[hidden] {
  display: none;
}
.aw-p-ring-picker .aw-shell-row {
  gap: 0.4em;
  align-items: center;
}
.aw-p-ring-picker .aw-shell-row[hidden] {
  display: none;
}
.aw-p-ring-picker .aw-shell-row > label {
  min-width: 6.8em;
  font-size: 0.9em;
}
.aw-p-ring-picker .aw-shell-row > input[type="range"] {
  min-height: 24px;
  cursor: pointer;
}
.aw-p-ring-picker .aw-shell-row > select {
  min-height: 24px;
}
.aw-p-ring-picker .aw-shell-row > output {
  min-width: 2.8em;
  text-align: right;
  font-variant-numeric: tabular-nums;
  font-size: 0.9em;
}
.aw-p-ring-picker .aw-spin-panel {
  margin-top: 0.65em;
  padding-top: 0.55em;
  border-top: 1px solid var(--aw-line);
  display: flex;
  flex-direction: column;
  gap: 0.35em;
}
.aw-p-ring-picker .aw-spin-panel[hidden] {
  display: none;
}
.aw-p-ring-picker .aw-spin-row {
  gap: 0.4em;
  align-items: center;
}
.aw-p-ring-picker .aw-spin-row > label {
  min-width: 4.5em;
  font-size: 0.9em;
}
.aw-p-ring-picker .aw-spin-row > input[type="range"] {
  min-height: 24px;
  cursor: pointer;
}
.aw-p-ring-picker .aw-spin-row > output {
  min-width: 3.4em;
  text-align: right;
  font-variant-numeric: tabular-nums;
  font-size: 0.9em;
}
.aw-p-ring-picker .aw-spin-presets {
  flex-wrap: wrap;
  gap: 0.25em;
}
.aw-p-ring-picker .aw-spin-presets button {
  padding: 0.12em 0.45em;
  min-height: max(24px, 1.85em);
  font-size: 0.85em;
}
.aw-p-ring-picker input.aw-keep-view {
  -webkit-appearance: none;
  appearance: none;
  position: relative;
  flex: 0 0 auto;
  display: inline-grid;
  place-content: center;
  width: max(24px, 1.85em);
  height: max(24px, 1.85em);
  margin: 0;
  padding: 0;
  background: transparent;
  border: 0;
  cursor: pointer;
}
.aw-p-ring-picker input.aw-keep-view::before {
  content: "";
  width: 14px;
  height: 14px;
  border-radius: 4px;
  background: var(--aw-control-bg);
  border: 1px solid var(--aw-control-line);
  transition: background-color 0.15s ease, border-color 0.15s ease;
}
.aw-p-ring-picker input.aw-keep-view:hover:not(:disabled)::before {
  background: var(--aw-control-hover);
  border-color: rgb(255 255 255 / 0.42);
}
.aw-p-ring-picker input.aw-keep-view:checked::before {
  background: var(--aw-accent);
  border-color: var(--aw-accent);
}
.aw-p-ring-picker input.aw-keep-view:checked::after {
  content: "";
  position: absolute;
  width: 4.5px;
  height: 8.5px;
  border-right: 2px solid #0d111a;
  border-bottom: 2px solid #0d111a;
  transform: translateY(-1px) rotate(45deg);
}
.aw-p-ring-picker button:focus-visible,
.aw-p-ring-picker select:focus-visible,
.aw-p-ring-picker input[type="range"]:focus-visible,
.aw-p-ring-picker input.aw-keep-view:focus-visible {
  outline: 2px solid #9be6ff;
  outline-offset: 2px;
}
@media (prefers-reduced-motion: reduce) {
  .aw-p-ring-picker,
  .aw-p-ring-picker *,
  .aw-p-ring-picker input.aw-keep-view::before {
    transition: none !important;
    animation: none !important;
    scroll-behavior: auto !important;
  }
}
@media (forced-colors: active) {
  .aw-p-ring-picker button,
  .aw-p-ring-picker select {
    forced-color-adjust: auto;
    border: 1px solid ButtonText;
    background: ButtonFace;
    color: ButtonText;
  }
  .aw-p-ring-picker button[aria-pressed="true"] {
    border: 2px solid Highlight;
    background: Highlight;
    color: HighlightText;
  }
  .aw-p-ring-picker input.aw-keep-view::before {
    background: Canvas;
    border-color: ButtonText;
  }
  .aw-p-ring-picker input.aw-keep-view:checked::before {
    background: Highlight;
    border-color: Highlight;
  }
  .aw-p-ring-picker input.aw-keep-view:checked::after {
    border-color: HighlightText;
  }
  .aw-p-ring-picker button:focus-visible,
  .aw-p-ring-picker select:focus-visible,
  .aw-p-ring-picker input[type="range"]:focus-visible,
  .aw-p-ring-picker input.aw-keep-view:focus-visible {
    outline: 2px solid Highlight;
    outline-offset: 2px;
  }
}
`;

const styleUsersByDoc = new WeakMap<Document, number>();

function acquireStyle(doc: Document): void {
  const prev = styleUsersByDoc.get(doc) ?? 0;
  styleUsersByDoc.set(doc, prev + 1);
  const host = doc.head ?? doc.documentElement;
  if (!host || doc.getElementById(RING_PICKER_STYLE_ID)) return;
  const style = doc.createElement('style');
  style.id = RING_PICKER_STYLE_ID;
  style.textContent = RING_PICKER_CSS;
  host.append(style);
}

function releaseStyle(doc: Document): void {
  const prev = styleUsersByDoc.get(doc) ?? 0;
  const next = Math.max(0, prev - 1);
  if (next === 0) {
    styleUsersByDoc.delete(doc);
    doc.getElementById(RING_PICKER_STYLE_ID)?.remove();
    return;
  }
  styleUsersByDoc.set(doc, next);
}

function releaseControlsForOverlay(api: UiApi, doc: Document): void {
  try {
    if (api.exitPointerLock) {
      api.exitPointerLock();
    } else if (doc.pointerLockElement && typeof doc.exitPointerLock === 'function') {
      doc.exitPointerLock();
    }
  } catch {
    // ignore pointer lock exit failures
  }
  try {
    api.releaseGameInput?.();
  } catch {
    // ignore game input release failures
  }
}

const panel: Panel = {
  id: 'ring-picker',
  area: 'top-left',
  order: 0,
  mount({ api, state, el, set }) {
    const doc = el.ownerDocument;
    const win = doc.defaultView;
    let styleAcquired = true;
    acquireStyle(doc);
    const title = h('div', { class: 'aw-title' });
    const selectId = uid('class');
    const select = h('select', { id: selectId, class: 'aw-grow' });
    const newWorld = h('button', { type: 'button' }, 'New world');
    const keepViewId = uid('keep-view');
    const keepViewInput = h('input', {
      id: keepViewId,
      type: 'checkbox',
      class: 'aw-keep-view',
      'data-role': 'keep-view',
      title: 'Hot-swap ring class in place keeping elevation, look, and time of day',
    });
    keepViewInput.checked = true;
    const keepViewLabel = h(
      'label',
      {
        for: keepViewId,
        title: 'Hot-swap ring class in place keeping elevation, look, and time of day',
      },
      'Keep view',
    );
    const keepViewRow = h(
      'div',
      { class: 'aw-row aw-keep-view-row', 'data-role': 'keep-view-row' },
      keepViewInput,
      keepViewLabel,
    );
    const syncKeepView = () => {
      keepViewRow.hidden = typeof api.switchPreset !== 'function';
    };
    syncKeepView();

    const locSearch = win?.location?.search ?? '';
    if (isTourInSearch(locSearch)) setTourStored(true);
    let tourOpen = isTourInSearch(locSearch) || isTourStored();
    const tourBarId = uid('tour');
    const tourBtn = h(
      'button',
      {
        type: 'button',
        'aria-expanded': tourOpen ? 'true' : 'false',
        'aria-controls': tourBarId,
        title: 'Guided 5-preset tour (?tour=1)',
      },
      'Tour',
    );

    const tourStepEl = h('span', {
      class: 'aw-grow',
      'data-tour-step': '1',
      style: 'font-weight:600;text-align:center',
    });
    const prevBtn = h('button', { type: 'button', 'aria-label': 'Previous preset' }, '< Prev');
    const nextBtn = h('button', { type: 'button', 'aria-label': 'Next preset' }, 'Next >');
    const exitBtn = h('button', { type: 'button', 'aria-label': 'Exit guided tour' }, 'Exit');

    let destroyed = false;
    const viewButtons = new Map<string, HTMLButtonElement>();
    const viewRow = h('div', { class: 'aw-row', style: 'flex-wrap:wrap;gap:0.4em' });
    for (const v of TOUR_VIEWS) {
      const btn = h(
        'button',
        { type: 'button', 'data-tour-view': v.id, 'aria-pressed': 'false' },
        v.label,
      );
      btn.addEventListener('click', () => {
        if (destroyed) return;
        goTour(
          api,
          {
            ring: state.ring.name,
            overrides: { ringClass: state.ring.ringClass },
            look: [...v.look],
            t: state.dayFraction,
            flags: state.address.flags,
          },
          win,
        );
      });
      viewButtons.set(v.id, btn);
      viewRow.append(btn);
    }

    const timeButtons = new Map<string, HTMLButtonElement>();
    const timeRow = h('div', { class: 'aw-row', style: 'flex-wrap:wrap;gap:0.4em' });
    for (const tb of TOUR_TIMES) {
      const btn = h(
        'button',
        { type: 'button', 'data-tour-time': tb.id, 'aria-pressed': 'false' },
        tb.label,
      );
      btn.addEventListener('click', () => {
        if (destroyed) return;
        api.setTimeOfDay(tb.fraction);
        set({ dayFraction: tb.fraction });
      });
      timeButtons.set(tb.id, btn);
      timeRow.append(btn);
    }

    const tourBox = h(
      'div',
      {
        id: tourBarId,
        role: 'region',
        'aria-label': 'Guided ring tour',
        'data-tour': 'bar',
        style: 'margin-top:0.65em;padding-top:0.55em;border-top:1px solid var(--aw-line)',
      },
      h(
        'div',
        { class: 'aw-row', style: 'flex-wrap:wrap;gap:0.4em' },
        prevBtn,
        tourStepEl,
        nextBtn,
        exitBtn,
      ),
      viewRow,
      timeRow,
    );
    tourBox.hidden = !tourOpen;

    let orreryOpen = false;
    const orreryPanelId = uid('orrery');
    const orreryBtn = h(
      'button',
      {
        type: 'button',
        'aria-expanded': 'false',
        'aria-controls': orreryPanelId,
        style:
          'padding:0.12em 0.5em;min-height:24px;flex:0 0 auto;text-transform:none;letter-spacing:normal;font-weight:500',
        title: 'Pocket Orrery ring cross-section & sightline diagram',
      },
      'Orrery',
    );
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const svgEl = <K extends keyof SVGElementTagNameMap>(
      tag: K,
      attrs: Record<string, string>,
    ): SVGElementTagNameMap[K] => {
      const node = doc.createElementNS(SVG_NS, tag);
      for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
      return node;
    };
    const orrerySvg = svgEl('svg', {
      viewBox: `0 0 ${ORRERY_SIZE} ${ORRERY_SIZE}`,
      width: `${ORRERY_SIZE}`,
      height: `${ORRERY_SIZE}`,
      role: 'img',
      'aria-label': 'Ring cross-section orrery',
      style: 'flex:none;display:block',
    });
    const ringCircle = svgEl('circle', {
      cx: `${ORRERY_CENTER}`,
      cy: `${ORRERY_CENTER}`,
      r: `${ORRERY_RING_R}`,
      fill: 'none',
      stroke: 'var(--aw-line)',
      'stroke-width': '2',
    });
    const phaseOrbit = svgEl('circle', {
      cx: `${ORRERY_CENTER}`,
      cy: `${ORRERY_CENTER}`,
      r: `${ORRERY_PHASE_R}`,
      fill: 'none',
      stroke: 'var(--aw-line)',
      'stroke-dasharray': '2 3',
      'stroke-width': '1',
    });
    const starDot = svgEl('circle', {
      cx: `${ORRERY_CENTER}`,
      cy: `${ORRERY_CENTER}`,
      r: '3',
      fill: 'currentColor',
      opacity: '0.7',
    });
    const sightRay = svgEl('line', {
      'data-orrery': 'ray',
      x1: `${ORRERY_CENTER}`,
      y1: `${ORRERY_CENTER + ORRERY_RING_R}`,
      x2: `${ORRERY_CENTER}`,
      y2: `${ORRERY_CENTER + ORRERY_RING_R}`,
      stroke: 'var(--aw-accent)',
      'stroke-width': '1.6',
      'stroke-linecap': 'round',
    });
    const targetDot = svgEl('circle', {
      'data-orrery': 'target',
      cx: `${ORRERY_CENTER}`,
      cy: `${ORRERY_CENTER}`,
      r: '2.8',
      fill: 'var(--aw-accent)',
    });
    const phaseDot = svgEl('circle', {
      'data-orrery': 'phase',
      cx: `${ORRERY_CENTER}`,
      cy: `${ORRERY_CENTER + ORRERY_PHASE_R}`,
      r: '2.8',
      fill: 'currentColor',
    });
    const observerDot = svgEl('circle', {
      'data-orrery': 'observer',
      cx: `${ORRERY_CENTER}`,
      cy: `${ORRERY_CENTER + ORRERY_RING_R}`,
      r: '3.2',
      fill: 'var(--aw-accent)',
      stroke: 'var(--aw-text)',
      'stroke-width': '1',
    });
    orrerySvg.append(ringCircle, phaseOrbit, starDot, sightRay, targetDot, phaseDot, observerDot);
    const orrerySummary = h('div', {
      class: 'aw-grow',
      'data-orrery': 'summary',
      style: 'font-size:0.85em;font-variant-numeric:tabular-nums;line-height:1.35',
    });
    const orreryBox = h(
      'div',
      {
        id: orreryPanelId,
        role: 'region',
        'aria-label': 'Pocket Orrery',
        'data-orrery': 'panel',
        style: 'margin-top:0.55em;padding-top:0.5em;border-top:1px solid var(--aw-line)',
      },
      h(
        'div',
        { class: 'aw-row', style: 'align-items:center;gap:0.6em' },
        orrerySvg,
        orrerySummary,
      ),
    );
    orreryBox.hidden = true;

    let shellOpen = false;
    const shellPanelId = uid('shell');
    const shellBtn = h(
      'button',
      {
        type: 'button',
        'aria-expanded': 'false',
        'aria-controls': shellPanelId,
        'data-role': 'shell-toggle',
        style:
          'padding:0.12em 0.5em;min-height:24px;flex:0 0 auto;text-transform:none;letter-spacing:normal;font-weight:500',
        title: 'Configure cylinder enclosure, window strips, deck mode, and lighting',
      },
      'Shell',
    );

    const makeShellSelect = (
      labelText: string,
      controlName: string,
      items: readonly (readonly [string, string])[],
    ) => {
      const selId = uid(`shell-${controlName}`);
      const sel = h(
        'select',
        { id: selId, class: 'aw-grow', 'data-shell-control': controlName },
        ...items.map(([val, text]) => h('option', { value: val }, text)),
      );
      const row = h(
        'div',
        { class: 'aw-row aw-shell-row', 'data-shell-row': controlName },
        h('label', { for: selId }, labelText),
        sel,
      );
      return { row, select: sel };
    };

    const enclosureCtrl = makeShellSelect('Enclosure', 'enclosure', [
      ['open-rim', 'Open rim'],
      ['enclosed', 'Enclosed cylinder'],
    ]);
    const lightingCtrl = makeShellSelect('Lighting', 'lighting', [
      ['mirrors', "Mirrors — O'Neill"],
      ['axial-rod', 'Axial rod — Closed'],
      ['linear-strips', 'Linear strips — Rama'],
      ['axis-line', 'Axis line'],
      ['track-sun', 'Track sun'],
      ['orbital', 'Orbital'],
      ['squares', 'Shadow squares'],
    ]);
    const stripCountCtrl = makeShellSelect('Strips', 'stripCount', [
      ['0', 'Solid 360°'],
      ['2', '2 strips'],
      ['3', '3 strips'],
      ['4', '4 strips'],
      ['6', '6 strips'],
    ]);

    const winFracId = uid('shell-windowFraction');
    const winFracInput = h('input', {
      id: winFracId,
      type: 'range',
      min: '0',
      max: '0.7',
      step: '0.05',
      value: '0',
      class: 'aw-grow',
      'data-shell-control': 'windowFraction',
    });
    const winFracOut = h('output', { for: winFracId, 'data-shell-output': 'windowFraction' }, '0%');
    const winFracRow = h(
      'div',
      { class: 'aw-row aw-shell-row', 'data-shell-row': 'windowFraction' },
      h('label', { for: winFracId }, 'Windows'),
      winFracInput,
      winFracOut,
    );

    const windowDeckCtrl = makeShellSelect('Window deck', 'windowDeck', [
      ['walkable', 'Walkable glass'],
      ['walled', 'Walled barrier'],
    ]);
    const endcapShapeCtrl = makeShellSelect('Endcaps', 'endcapShape', [
      ['flat', 'Flat'],
      ['hemisphere', 'Hemisphere'],
      ['bowl', 'Bowl'],
    ]);
    const endcapFeaturesCtrl = makeShellSelect('Pole features', 'endcapFeatures', [
      ['none', 'None'],
      ['docking-hub', 'Docking hub'],
      ['rama-poles', 'Rama poles'],
      ['mountain-barrier', 'Mountain barrier'],
    ]);
    const macroLayoutCtrl = makeShellSelect('Layout', 'macroLayout', [
      ['standard', 'Standard'],
      ['annular-sea', 'Annular sea'],
      ['topopolis-rivers', 'Topopolis rivers'],
    ]);
    const cycleModeCtrl = makeShellSelect('Light cycle', 'cycleMode', [
      ['raman-ramp', 'Raman ramp'],
      ['diurnal', 'Diurnal'],
      ['steady', 'Steady'],
    ]);

    const shellApplyBtn = h('button', { type: 'button', 'data-shell-action': 'apply' }, 'Apply');
    const shellResetBtn = h('button', { type: 'button', 'data-shell-action': 'reset' }, 'Reset');
    const shellBox = h(
      'div',
      {
        id: shellPanelId,
        class: 'aw-shell-panel',
        role: 'region',
        'aria-label': 'Shell and lighting',
        'data-shell': 'panel',
      },
      enclosureCtrl.row,
      lightingCtrl.row,
      stripCountCtrl.row,
      winFracRow,
      windowDeckCtrl.row,
      endcapShapeCtrl.row,
      endcapFeaturesCtrl.row,
      macroLayoutCtrl.row,
      cycleModeCtrl.row,
      h(
        'div',
        { class: 'aw-row', style: 'gap:0.4em;justify-content:flex-end' },
        shellResetBtn,
        shellApplyBtn,
      ),
    );
    shellBox.hidden = true;

    let spinOpen = false;
    const spinPanelId = uid('spin');
    const spinBtn = h(
      'button',
      {
        type: 'button',
        'aria-expanded': 'false',
        'aria-controls': spinPanelId,
        'data-role': 'spin-toggle',
        style:
          'padding:0.12em 0.42em;min-height:24px;flex:0 0 auto;text-transform:none;letter-spacing:normal;font-weight:500',
        title: 'Control ring spin rate and simulated centrifugal gravity (0–4 g)',
      },
      'Spin',
    );
    const spinSliderId = uid('spin-gravity');
    const spinSlider = h('input', {
      id: spinSliderId,
      type: 'range',
      min: '0',
      max: String(MAX_SPIN_GRAVITY_G),
      step: '0.01',
      value: '1',
      class: 'aw-grow',
      'data-spin-control': 'gravity',
    });
    const spinGravityOut = h('output', { for: spinSliderId, 'data-spin-output': 'gravity' }, '1 g');

    const SPIN_PRESETS: readonly (readonly [string, string, number | 'reset'])[] = [
      ['0', '0 g', 0],
      ['0.17', '0.17 g', 0.17],
      ['0.5', '0.5 g', 0.5],
      ['1', '1 g', 1],
      ['2', '2 g', 2],
      ['reset', 'Reset', 'reset'],
    ];
    const spinPresetButtons = SPIN_PRESETS.map(([id, label, value]) => ({
      value,
      btn: h(
        'button',
        {
          type: 'button',
          'data-spin-preset': id,
          ...(value === 'reset' ? {} : { 'aria-pressed': 'false' }),
        },
        label,
      ),
    }));

    const spinSpeedReadout = h('span', { 'data-spin-readout': 'speed' }, '—');
    const spinRpmReadout = h('span', { 'data-spin-readout': 'rpm' }, '—');
    const spinPeriodReadout = h('span', { 'data-spin-readout': 'period' }, '—');
    const spinRimGReadout = h('span', { 'data-spin-readout': 'rimG' }, '—');
    const spinLocalGReadout = h('span', { 'data-spin-readout': 'localG' }, '—');
    const makeSpinStatRow = (label: string, valEl: HTMLElement) =>
      h(
        'div',
        {
          class: 'aw-row',
          style: 'justify-content:space-between;font-size:0.9em;font-variant-numeric:tabular-nums',
        },
        h('span', {}, label),
        valEl,
      );

    const spinBox = h(
      'div',
      {
        id: spinPanelId,
        class: 'aw-spin-panel',
        role: 'region',
        'aria-label': 'Spin and gravity',
        'data-role': 'spin-panel',
      },
      h(
        'div',
        { class: 'aw-row aw-spin-row' },
        h('label', { for: spinSliderId }, 'Gravity'),
        spinSlider,
        spinGravityOut,
      ),
      h('div', { class: 'aw-row aw-spin-presets' }, ...spinPresetButtons.map((entry) => entry.btn)),
      makeSpinStatRow('Rim speed', spinSpeedReadout),
      makeSpinStatRow('Spin rate', spinRpmReadout),
      makeSpinStatRow('Period', spinPeriodReadout),
      makeSpinStatRow('Rim g', spinRimGReadout),
      makeSpinStatRow('Local g', spinLocalGReadout),
    );
    spinBox.hidden = true;

    const facts = {
      radius: h('dd'),
      width: h('dd'),
      day: h('dd'),
      gravity: h('dd'),
    };
    const dl = h(
      'dl',
      { class: 'aw-facts' },
      h('dt', {}, 'Radius'),
      facts.radius,
      h('dt', {}, 'Width'),
      facts.width,
      h('dt', {}, 'Day'),
      facts.day,
      h('dt', {}, 'Gravity'),
      facts.gravity,
    );
    const body = h(
      'div',
      { class: 'aw-body' },
      title,
      h(
        'div',
        { class: 'aw-row', style: 'flex-wrap:wrap' },
        h('label', { for: selectId }, 'Class'),
        select,
        newWorld,
        tourBtn,
      ),
      keepViewRow,
      dl,
      orreryBox,
      tourBox,
      shellBox,
      spinBox,
    );
    const header = collapsibleHeader('Ring', body);
    header.heading.style.alignItems = 'center';
    header.heading.style.gap = '0.35em';
    header.button.style.width = 'auto';
    header.button.style.flex = '1 1 auto';
    header.button.style.minWidth = '0';
    // Avoid re-calling `exitPointerLock()` on collapse click (`mountUi`'s `focusPanel` already calls
    // it once before expanding & focusing controls); still release held game keys cleanly.
    header.button.addEventListener('click', () => {
      if (!destroyed && header.isExpanded()) api.releaseGameInput?.();
    });
    header.heading.append(spinBtn, shellBtn, orreryBtn);
    el.append(header.heading, body);

    const syncTourUi = () => {
      tourBtn.setAttribute('aria-expanded', tourOpen ? 'true' : 'false');
      tourBox.hidden = !tourOpen;
      if (!tourOpen) return;
      setText(tourStepEl, tourStepLabel(api.presets, state.ring.ringClass, state.address.look));
      const activeView = detectTourView(state.address.look);
      for (const [id, btn] of viewButtons) {
        btn.setAttribute('aria-pressed', id === activeView ? 'true' : 'false');
      }
      const activeTime = activeTourTimeId(state.dayFraction);
      for (const [id, btn] of timeButtons) {
        btn.setAttribute('aria-pressed', id === activeTime ? 'true' : 'false');
      }
    };

    const updateShellRowVisibility = () => {
      const sc = Math.max(0, Math.round(Number(stripCountCtrl.select.value) || 0));
      const isEnclosed = enclosureCtrl.select.value === 'enclosed';
      const isLinearStrips = lightingCtrl.select.value === 'linear-strips';
      const rawWf = Number(winFracInput.value);
      const wf = Number.isFinite(rawWf) ? Math.min(0.7, Math.max(0, rawWf)) : 0;
      setText(winFracOut, `${Math.round(wf * 100)}%`);
      winFracRow.hidden = sc === 0;
      windowDeckCtrl.row.hidden = sc === 0;
      endcapShapeCtrl.row.hidden = !isEnclosed;
      endcapFeaturesCtrl.row.hidden = !isEnclosed;
      cycleModeCtrl.row.hidden = !isLinearStrips;
    };

    const syncShellFromState = () => {
      const ov = state.address.overrides ?? {};
      const sh = state.ring.shell;
      enclosureCtrl.select.value = ov.enclosure ?? sh?.enclosure ?? 'open-rim';
      const lightOpt =
        ov.light === 'squares' || ov.light === 'orbital'
          ? ov.light
          : (ov.artificialKind ??
            (state.ring.lightKind === 'squares' || state.ring.lightKind === 'orbital'
              ? state.ring.lightKind
              : (state.ring.artificialKind ?? 'axis-line')));
      lightingCtrl.select.value = lightOpt;

      const scVal = Math.max(0, Math.round(ov.stripCount ?? sh?.stripCount ?? 0));
      const scStr = String(scVal);
      if (![...stripCountCtrl.select.options].some((o) => o.value === scStr)) {
        stripCountCtrl.select.append(h('option', { value: scStr }, `${scVal} strips`));
      }
      stripCountCtrl.select.value = scStr;

      const rawWf = ov.windowFraction ?? sh?.windowFraction ?? (scVal > 0 ? 0.5 : 0);
      const wfVal = Number.isFinite(rawWf) ? Math.min(0.7, Math.max(0, rawWf)) : 0;
      winFracInput.value = String(Math.round(wfVal * 100) / 100);
      windowDeckCtrl.select.value = ov.windowDeck ?? sh?.windowDeck ?? 'walkable';
      endcapShapeCtrl.select.value = ov.endcapShape ?? sh?.endcapShape ?? 'flat';
      endcapFeaturesCtrl.select.value = ov.endcapFeatures ?? sh?.endcapFeatures ?? 'none';
      macroLayoutCtrl.select.value = ov.macroLayout ?? sh?.macroLayout ?? 'standard';
      cycleModeCtrl.select.value = ov.cycleMode ?? state.ring.cycleMode ?? 'raman-ramp';
      updateShellRowVisibility();
    };

    const stepPreset = (delta: -1 | 1) => {
      if (destroyed) return;
      const next = adjacentTourPreset(api.presets, state.ring.ringClass, delta);
      if (!next) return;
      goTour(
        api,
        {
          ring: state.ring.name,
          overrides: { ringClass: next.id },
          look: state.address.look ?? [0, 40],
          t: state.dayFraction,
          flags: state.address.flags,
        },
        win,
      );
    };
    prevBtn.addEventListener('click', () => stepPreset(-1));
    nextBtn.addEventListener('click', () => stepPreset(1));

    let returnTourFocusEl: HTMLElement | null = null;
    let returnShellFocusEl: HTMLElement | null = null;
    let returnSpinFocusEl: HTMLElement | null = null;
    const canFocus = (node: HTMLElement | null): node is HTMLElement =>
      Boolean(node?.isConnected && typeof node.focus === 'function' && !el.hidden);

    const syncSpinUi = () => {
      const r = state.ring;
      const curSpin =
        typeof r.spinMps === 'number' && Number.isFinite(r.spinMps) && r.spinMps >= 0
          ? r.spinMps
          : spinSpeedForGravity(r.radiusM, r.gravityG);
      const rimG =
        curSpin > 0 && Number.isFinite(r.radiusM) && r.radiusM > 0
          ? spinGravityG(r.radiusM, curSpin)
          : r.spinMps === 0
            ? 0
            : Number.isFinite(r.gravityG) && r.gravityG >= 0
              ? r.gravityG
              : 1;
      const localG =
        typeof r.effectiveG === 'number' && Number.isFinite(r.effectiveG) ? r.effectiveG : rimG;
      const rpm =
        Number.isFinite(r.radiusM) && r.radiusM > 0 ? spinRpmFromSpeed(r.radiusM, curSpin) : 0;
      const rotS =
        typeof r.rotationS === 'number' && Number.isFinite(r.rotationS) && r.rotationS >= 0
          ? r.rotationS
          : Number.isFinite(r.radiusM) && r.radiusM > 0
            ? spinRotationPeriodS(2 * Math.PI * r.radiusM, curSpin)
            : 0;
      const sliderVal = Math.min(MAX_SPIN_GRAVITY_G, Math.max(0, Math.round(rimG * 100) / 100));
      if (doc.activeElement !== spinSlider) {
        spinSlider.value = String(sliderVal);
      }
      setText(spinGravityOut, formatGravity(rimG));
      setText(spinSpeedReadout, formatSpinSpeed(curSpin));
      setText(spinRpmReadout, formatRpm(rpm));
      setText(spinPeriodReadout, curSpin <= 0 || rotS <= 0 ? 'stopped' : formatDuration(rotS));
      setText(spinRimGReadout, formatGravity(rimG));
      setText(spinLocalGReadout, formatGravity(localG));
      for (const entry of spinPresetButtons) {
        if (entry.value === 'reset') continue;
        entry.btn.setAttribute(
          'aria-pressed',
          Math.abs(rimG - entry.value) < 0.015 ? 'true' : 'false',
        );
      }
    };

    const applySpinTarget = (targetSpin: number, targetG: number) => {
      if (destroyed) return;
      const r = state.ring;
      const curNom =
        typeof r.nominalSpinMps === 'number' && Number.isFinite(r.nominalSpinMps)
          ? r.nominalSpinMps
          : spinSpeedForGravity(r.radiusM, 1);
      const rotS =
        Number.isFinite(r.radiusM) && r.radiusM > 0
          ? spinRotationPeriodS(2 * Math.PI * r.radiusM, targetSpin)
          : 0;
      set({
        ring: {
          ...r,
          spinMps: targetSpin,
          nominalSpinMps: curNom,
          gravityG: targetG,
          rotationS: rotS,
          effectiveG: targetG,
        },
      });
      syncSpinUi();
      api.setSpin?.(targetSpin);
    };

    const setTourOpen = (next: boolean) => {
      if (destroyed) return;
      const active = doc.activeElement as HTMLElement | null;
      const hadFocusInside = Boolean(active && tourBox.contains(active));
      if (next && !tourOpen) {
        returnTourFocusEl =
          active && typeof active.focus === 'function' && active !== doc.body ? active : tourBtn;
        releaseControlsForOverlay(api, doc);
      }
      tourOpen = next;
      setTourStored(next);
      syncTourUi();
      if (!next && hadFocusInside) {
        const target = canFocus(returnTourFocusEl) ? returnTourFocusEl : tourBtn;
        returnTourFocusEl = null;
        if (canFocus(target)) target.focus();
      } else if (!next) {
        returnTourFocusEl = null;
      }
    };
    tourBtn.addEventListener('click', () => setTourOpen(!tourOpen));
    exitBtn.addEventListener('click', () => setTourOpen(false));
    tourBox.addEventListener('keydown', (e) => {
      if (destroyed || !tourOpen || e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      setTourOpen(false);
    });

    const setSpinOpen = (next: boolean) => {
      if (destroyed) return;
      const active = doc.activeElement as HTMLElement | null;
      const hadFocusInside = Boolean(active && spinBox.contains(active));
      if (next && !spinOpen) {
        returnSpinFocusEl =
          active && typeof active.focus === 'function' && active !== doc.body ? active : spinBtn;
        releaseControlsForOverlay(api, doc);
        if (!header.isExpanded()) header.setExpanded(true);
        syncSpinUi();
      }
      spinOpen = next;
      spinBtn.setAttribute('aria-expanded', spinOpen ? 'true' : 'false');
      spinBox.hidden = !spinOpen;
      if (!next && hadFocusInside) {
        const target = canFocus(returnSpinFocusEl) ? returnSpinFocusEl : spinBtn;
        returnSpinFocusEl = null;
        if (canFocus(target)) target.focus();
      } else if (!next) {
        returnSpinFocusEl = null;
      }
    };
    spinBtn.addEventListener('click', () => setSpinOpen(!spinOpen));
    spinBox.addEventListener('keydown', (e) => {
      if (destroyed || !spinOpen || e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      setSpinOpen(false);
    });
    spinSlider.addEventListener('input', () => {
      if (destroyed) return;
      const g = Math.min(
        MAX_SPIN_GRAVITY_G,
        Math.max(0, Math.round((Number(spinSlider.value) || 0) * 100) / 100),
      );
      const targetSpin = spinSpeedForGravity(state.ring.radiusM, g);
      applySpinTarget(targetSpin, g);
    });
    for (const entry of spinPresetButtons) {
      entry.btn.addEventListener('click', () => {
        if (destroyed) return;
        const r = state.ring;
        const targetSpin =
          entry.value === 'reset'
            ? typeof r.nominalSpinMps === 'number' && Number.isFinite(r.nominalSpinMps)
              ? r.nominalSpinMps
              : spinSpeedForGravity(r.radiusM, 1)
            : spinSpeedForGravity(r.radiusM, entry.value);
        const targetG = entry.value === 'reset' ? spinGravityG(r.radiusM, targetSpin) : entry.value;
        applySpinTarget(targetSpin, targetG);
      });
    }

    const setShellOpen = (next: boolean) => {
      if (destroyed) return;
      const active = doc.activeElement as HTMLElement | null;
      const hadFocusInside = Boolean(active && shellBox.contains(active));
      if (next && !shellOpen) {
        returnShellFocusEl =
          active && typeof active.focus === 'function' && active !== doc.body ? active : shellBtn;
        releaseControlsForOverlay(api, doc);
        if (!header.isExpanded()) header.setExpanded(true);
        syncShellFromState();
      }
      shellOpen = next;
      shellBtn.setAttribute('aria-expanded', shellOpen ? 'true' : 'false');
      shellBox.hidden = !shellOpen;
      if (!next && hadFocusInside) {
        const target = canFocus(returnShellFocusEl) ? returnShellFocusEl : shellBtn;
        returnShellFocusEl = null;
        if (canFocus(target)) target.focus();
      } else if (!next) {
        returnShellFocusEl = null;
      }
    };
    shellBtn.addEventListener('click', () => setShellOpen(!shellOpen));
    shellBox.addEventListener('keydown', (e) => {
      if (destroyed || !shellOpen || e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      setShellOpen(false);
    });
    for (const ctrl of [
      enclosureCtrl.select,
      lightingCtrl.select,
      stripCountCtrl.select,
      winFracInput,
      windowDeckCtrl.select,
      endcapShapeCtrl.select,
      endcapFeaturesCtrl.select,
      macroLayoutCtrl.select,
      cycleModeCtrl.select,
    ]) {
      ctrl.addEventListener('change', () => {
        if (!destroyed) updateShellRowVisibility();
      });
    }
    winFracInput.addEventListener('input', () => {
      if (!destroyed) updateShellRowVisibility();
    });

    shellApplyBtn.addEventListener('click', () => {
      if (destroyed) return;
      const enc = enclosureCtrl.select.value as EnclosureKind;
      const lVal = lightingCtrl.select.value;
      const sc = Math.max(0, Math.round(Number(stripCountCtrl.select.value) || 0));
      const rawWf = Number(winFracInput.value);
      const wf = Number.isFinite(rawWf)
        ? Math.min(0.7, Math.max(0, Math.round(rawWf * 100) / 100))
        : 0;
      const wd = windowDeckCtrl.select.value as WindowDeckMode;
      const ec = endcapShapeCtrl.select.value as EndcapShape;
      const ef = endcapFeaturesCtrl.select.value as EndcapFeatures;
      const ml = macroLayoutCtrl.select.value as MacroLayoutKind;
      const cm = cycleModeCtrl.select.value as LinearStripCycleMode;

      const overrides: RingOverrides = {
        ringClass: state.ring.ringClass,
        enclosure: enc,
        stripCount: sc,
        macroLayout: ml,
        ...(state.address.overrides?.spinMps !== undefined
          ? { spinMps: state.address.overrides.spinMps }
          : {}),
      };
      if (lVal === 'squares' || lVal === 'orbital') {
        overrides.light = lVal;
      } else {
        overrides.light = 'artificial';
        overrides.artificialKind = lVal as ArtificialLightKind;
        if (lVal === 'linear-strips') {
          overrides.cycleMode = cm;
        }
      }
      if (sc > 0) {
        overrides.windowFraction = wf;
        overrides.windowDeck = wd;
      }
      if (enc === 'enclosed') {
        overrides.endcapShape = ec;
        overrides.endcapFeatures = ef;
      }
      go(
        api,
        {
          ring: state.ring.name,
          overrides,
          flags: state.address.flags,
        },
        win,
      );
    });

    shellResetBtn.addEventListener('click', () => {
      if (destroyed) return;
      go(
        api,
        {
          ring: state.ring.name,
          overrides: { ringClass: state.ring.ringClass },
          flags: state.address.flags,
        },
        win,
      );
    });

    const syncOrrery = () => {
      orreryBtn.setAttribute('aria-expanded', orreryOpen ? 'true' : 'false');
      orreryBox.hidden = !orreryOpen;
      if (!orreryOpen) return;
      const g = computeOrreryGeometry(
        state.ring,
        state.dayFraction,
        state.address.look,
        formatLength,
      );
      sightRay.setAttribute('x1', g.observerX.toFixed(1));
      sightRay.setAttribute('y1', g.observerY.toFixed(1));
      sightRay.setAttribute('x2', g.rayEndX.toFixed(1));
      sightRay.setAttribute('y2', g.rayEndY.toFixed(1));
      sightRay.setAttribute('stroke-dasharray', g.hitsArch ? 'none' : '3 2');
      targetDot.setAttribute('cx', g.rayEndX.toFixed(1));
      targetDot.setAttribute('cy', g.rayEndY.toFixed(1));
      targetDot.style.display = g.hitsArch ? '' : 'none';
      phaseDot.setAttribute('cx', g.phaseX.toFixed(1));
      phaseDot.setAttribute('cy', g.phaseY.toFixed(1));
      phaseDot.setAttribute('opacity', (0.35 + 0.65 * g.daylight).toFixed(2));
      orrerySvg.setAttribute('aria-label', `Pocket Orrery: ${g.summary}`);
      setText(orrerySummary, g.summary);
    };
    orreryBtn.addEventListener('click', () => {
      if (destroyed) return;
      orreryOpen = !orreryOpen;
      if (orreryOpen) {
        releaseControlsForOverlay(api, doc);
        if (!header.isExpanded()) header.setExpanded(true);
      }
      syncOrrery();
    });

    const fillOptions = () => {
      const opts = api.presets.map((p) => h('option', { value: p.id }, p.name));
      // A ring whose class is not a preset (a typed override) still shows what it is.
      if (!api.presets.some((p) => p.id === state.ring.ringClass)) {
        opts.unshift(h('option', { value: state.ring.ringClass }, state.ring.ringClass));
      }
      select.replaceChildren(...opts);
    };

    fillOptions();
    // Avoid redundant `exitPointerLock()` when `mountUi` focuses the select after `KeyM`/`KeyR`.
    select.addEventListener('focus', () => {
      if (!destroyed) api.releaseGameInput?.();
    });
    select.addEventListener('change', () => {
      if (destroyed || select.value === state.ring.ringClass) return;
      if (api.switchPreset && keepViewInput.checked) {
        api.switchPreset(select.value, { preserveView: true });
        return;
      }
      go(
        api,
        {
          ring: state.ring.name,
          overrides: { ringClass: select.value },
          flags: state.address.flags,
        },
        win,
      );
    });
    newWorld.addEventListener('click', () => {
      if (destroyed) return;
      go(
        api,
        {
          ring: randomRingName(api.random ?? Math.random),
          overrides: {},
          flags: state.address.flags,
        },
        win,
      );
    });

    return {
      render(changed) {
        if (destroyed) return;
        syncKeepView();
        if (changed.size === 0 || changed.has('ring')) {
          const r = state.ring;
          setText(title, r.name);
          setText(header.summary, r.name);
          if (![...select.options].some((o) => o.value === r.ringClass)) fillOptions();
          if (select.value !== r.ringClass) select.value = r.ringClass;
          setText(facts.radius, formatLength(r.radiusM));
          setText(facts.width, formatLength(r.widthM));
          setText(facts.day, formatDuration(r.dayLengthS));
          setText(facts.gravity, formatGravity(r.gravityG));
        }
        if (changed.size === 0 || changed.has('ring') || (changed.has('address') && !shellOpen)) {
          syncShellFromState();
        }
        if (changed.size === 0 || changed.has('ring') || changed.has('address')) {
          syncSpinUi();
        }
        spinBtn.setAttribute('aria-expanded', spinOpen ? 'true' : 'false');
        spinBox.hidden = !spinOpen;
        shellBtn.setAttribute('aria-expanded', shellOpen ? 'true' : 'false');
        shellBox.hidden = !shellOpen;
        if (
          changed.size === 0 ||
          changed.has('ring') ||
          changed.has('address') ||
          changed.has('dayFraction')
        ) {
          syncTourUi();
          syncOrrery();
        }
      },
      destroy() {
        if (destroyed) return;
        destroyed = true;
        returnTourFocusEl = null;
        returnShellFocusEl = null;
        returnSpinFocusEl = null;
        if (styleAcquired) {
          styleAcquired = false;
          releaseStyle(doc);
        }
      },
    };
  },
};

export default panel;
