import { spinSpeedForGravity } from '@arcward/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PanelContext, UiApi, UiRing, UiState } from '../../types.ts';
import panel from './panel.ts';

class FakeEvent {
  readonly type: string;
  readonly key: string;
  readonly bubbles: boolean;
  defaultPrevented = false;
  propagationStopped = false;
  constructor(type: string, init?: { key?: string; bubbles?: boolean }) {
    this.type = type;
    this.key = init?.key ?? '';
    this.bubbles = Boolean(init?.bubbles);
  }
  preventDefault(): void {
    this.defaultPrevented = true;
  }
  stopPropagation(): void {
    this.propagationStopped = true;
  }
}

class FakeNode {
  readonly ownerDocument: FakeDocument;
  readonly children: FakeNode[] = [];
  readonly attrs = new Map<string, string>();
  readonly style: Record<string, string> = {};
  readonly listeners = new Map<string, Set<(ev: FakeEvent) => void>>();
  readonly tagName: string;
  parent: FakeNode | null = null;
  disabled = false;
  checked = false;
  value = '';
  textContent = '';

  constructor(doc: FakeDocument, tagName: string) {
    this.ownerDocument = doc;
    this.tagName = tagName.toUpperCase();
  }

  get hidden(): boolean {
    return this.attrs.has('hidden');
  }
  set hidden(v: boolean) {
    if (v) this.attrs.set('hidden', '');
    else this.attrs.delete('hidden');
  }

  get id(): string {
    return this.attrs.get('id') ?? '';
  }
  set id(v: string) {
    this.setAttribute('id', v);
  }
  get className(): string {
    return this.attrs.get('class') ?? '';
  }
  set className(v: string) {
    this.setAttribute('class', v);
  }
  get isConnected(): boolean {
    let cur: FakeNode | null = this;
    while (cur) {
      if (cur === this.ownerDocument.rootNode) return true;
      cur = cur.parent;
    }
    return false;
  }
  get options(): FakeNode[] {
    return this.children.filter((c) => c.tagName === 'OPTION');
  }
  get classList() {
    return {
      contains: (cls: string) =>
        (this.attrs.get('class') ?? '').split(/\s+/).filter(Boolean).includes(cls),
    };
  }

  setAttribute(k: string, v: string): void {
    this.attrs.set(k, v);
  }
  getAttribute(k: string): string | null {
    return this.attrs.get(k) ?? null;
  }
  hasAttribute(k: string): boolean {
    return this.attrs.has(k);
  }
  removeAttribute(k: string): void {
    this.attrs.delete(k);
  }
  append(...nodes: (FakeNode | string)[]): void {
    for (const n of nodes) {
      if (typeof n === 'string') {
        this.textContent += n;
      } else {
        if (n.parent) {
          const idx = n.parent.children.indexOf(n);
          if (idx >= 0) n.parent.children.splice(idx, 1);
        }
        n.parent = this;
        this.children.push(n);
      }
    }
  }
  replaceChildren(...nodes: (FakeNode | string)[]): void {
    for (const c of this.children) c.parent = null;
    this.children.length = 0;
    if (nodes.length === 0) return;
    this.append(...nodes);
  }
  remove(): void {
    if (!this.parent) return;
    const idx = this.parent.children.indexOf(this);
    if (idx >= 0) this.parent.children.splice(idx, 1);
    this.parent = null;
  }
  contains(target: FakeNode | null): boolean {
    let cur = target;
    while (cur) {
      if (cur === this) return true;
      cur = cur.parent;
    }
    return false;
  }
  closest(): null {
    return null;
  }
  addEventListener(type: string, fn: (ev: FakeEvent) => void): void {
    let set = this.listeners.get(type);
    if (!set) {
      set = new Set();
      this.listeners.set(type, set);
    }
    set.add(fn);
  }
  removeEventListener(type: string, fn: (ev: FakeEvent) => void): void {
    this.listeners.get(type)?.delete(fn);
  }
  dispatchEvent(ev: FakeEvent): boolean {
    let cur: FakeNode | null = this;
    while (cur && !ev.propagationStopped) {
      for (const fn of cur.listeners.get(ev.type) ?? []) fn(ev);
      if (!ev.bubbles) break;
      cur = cur.parent;
    }
    return !ev.defaultPrevented;
  }
  click(): void {
    this.dispatchEvent(new FakeEvent('click', { bubbles: true }));
  }
  focus(): void {
    this.ownerDocument.activeElement = this;
    this.dispatchEvent(new FakeEvent('focus', { bubbles: false }));
  }
  findAll(pred: (n: FakeNode) => boolean): FakeNode[] {
    const out: FakeNode[] = [];
    const visit = (n: FakeNode) => {
      if (pred(n)) out.push(n);
      for (const c of n.children) visit(c);
    };
    visit(this);
    return out;
  }
  querySelectorAll(selector: string): FakeNode[] {
    if (selector.startsWith('[')) {
      const m = /^\[([^=\]]+)="([^"]+)"\]$/.exec(selector);
      if (m) return this.findAll((n) => n.getAttribute(m[1] ?? '') === m[2]);
    }
    return this.findAll((n) => n.tagName.toLowerCase() === selector.toLowerCase());
  }
  querySelector(selector: string): FakeNode | null {
    return this.querySelectorAll(selector)[0] ?? null;
  }
}

class FakeDocument {
  readonly rootNode: FakeNode;
  readonly documentElement: FakeNode;
  readonly head: FakeNode;
  readonly body: FakeNode;
  activeElement: FakeNode | null = null;
  readonly defaultView = { location: { search: '' } };

  constructor() {
    this.rootNode = new FakeNode(this, 'html');
    this.documentElement = this.rootNode;
    this.head = new FakeNode(this, 'head');
    this.body = new FakeNode(this, 'body');
    this.rootNode.append(this.head, this.body);
    this.activeElement = this.body;
  }
  createElement(tag: string): FakeNode {
    return new FakeNode(this, tag);
  }
  createElementNS(_ns: string, tag: string): FakeNode {
    return new FakeNode(this, tag);
  }
  getElementById(id: string): FakeNode | null {
    return this.rootNode.findAll((n) => n.id === id)[0] ?? null;
  }
}

function makeSpinRing(overrides: Partial<UiRing> = {}): UiRing {
  const r = 3_200;
  const nomSpin = spinSpeedForGravity(r, 1);
  return {
    name: 'island-one',
    ringClass: 'oneill',
    radiusM: r,
    widthM: 8_000,
    dayLengthS: 7_200,
    gravityG: 1,
    spinMps: nomSpin,
    nominalSpinMps: nomSpin,
    rotationS: (2 * Math.PI * r) / nomSpin,
    effectiveG: 1,
    ...overrides,
  };
}

describe('ring-picker Spin & gravity panel', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('toggles Spin drawer, handles Escape focus restore, and keeps <dt> facts intact', () => {
    const doc = new FakeDocument();
    vi.stubGlobal('document', doc as unknown as Document);

    const state: UiState = {
      ring: makeSpinRing(),
      address: { ring: 'island-one', overrides: { ringClass: 'oneill' }, flags: [] },
      dayFraction: 0.5,
      timeScale: 1,
      mode: 'walk',
      survey: null,
    };
    const api: UiApi = {
      presets: [{ id: 'oneill', name: "O'Neill cylinder" }],
      initial: state,
      dev: false,
      setTimeScale() {},
      setTimeOfDay() {},
      setMode() {},
      setSpin: vi.fn(),
    };

    const el = doc.createElement('section');
    doc.body.append(el);
    const inst = panel.mount({
      api,
      state,
      el: el as unknown as HTMLElement,
      set(change: Partial<UiState>) {
        Object.assign(state, change);
      },
      toast() {},
    } as unknown as PanelContext);
    inst.render?.(new Set());

    expect(el.querySelectorAll('dt').map((d) => d.textContent)).toEqual([
      'Radius',
      'Width',
      'Day',
      'Gravity',
    ]);

    const toggle = el.querySelector('[data-role="spin-toggle"]');
    const spinPanel = el.querySelector('[data-role="spin-panel"]');
    expect(toggle?.getAttribute('aria-expanded')).toBe('false');
    expect(spinPanel?.hidden).toBe(true);

    toggle?.focus();
    toggle?.click();
    expect(toggle?.getAttribute('aria-expanded')).toBe('true');
    expect(spinPanel?.hidden).toBe(false);
    expect(spinPanel?.getAttribute('role')).toBe('region');

    const slider = spinPanel?.querySelector('[data-spin-control="gravity"]');
    slider?.focus();
    spinPanel?.dispatchEvent(new FakeEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(toggle?.getAttribute('aria-expanded')).toBe('false');
    expect(spinPanel?.hidden).toBe(true);
    expect(doc.activeElement).toBe(toggle);
    inst.destroy?.();
  });

  it('drives setSpin and updates speed, RPM, period, rim-g, and local-g readouts', () => {
    const doc = new FakeDocument();
    vi.stubGlobal('document', doc as unknown as Document);

    const ring = makeSpinRing();
    const nomSpin = ring.nominalSpinMps ?? 0;
    const state: UiState = {
      ring,
      address: { ring: 'spin-one', overrides: { ringClass: 'oneill' }, flags: [] },
      dayFraction: 0.5,
      timeScale: 1,
      mode: 'walk',
      survey: null,
    };
    const setSpin = vi.fn<(spinMps: number) => void>();
    const api: UiApi = {
      presets: [{ id: 'oneill', name: "O'Neill cylinder" }],
      initial: state,
      dev: false,
      setTimeScale() {},
      setTimeOfDay() {},
      setMode() {},
      setSpin,
    };

    const el = doc.createElement('section');
    doc.body.append(el);
    const inst = panel.mount({
      api,
      state,
      el: el as unknown as HTMLElement,
      set(change: Partial<UiState>) {
        Object.assign(state, change);
      },
      toast() {},
    } as unknown as PanelContext);
    inst.render?.(new Set());

    el.querySelector('[data-role="spin-toggle"]')?.click();
    const slider = el.querySelector('[data-spin-control="gravity"]') as FakeNode;
    const speedOut = el.querySelector('[data-spin-readout="speed"]') as FakeNode;
    const rpmOut = el.querySelector('[data-spin-readout="rpm"]') as FakeNode;
    const periodOut = el.querySelector('[data-spin-readout="period"]') as FakeNode;
    const rimGOut = el.querySelector('[data-spin-readout="rimG"]') as FakeNode;
    const localGOut = el.querySelector('[data-spin-readout="localG"]') as FakeNode;

    for (const g of [0, 0.5, 2, 4]) {
      slider.value = String(g);
      slider.dispatchEvent(new FakeEvent('input', { bubbles: true }));
      const expected = spinSpeedForGravity(ring.radiusM, g);
      expect(setSpin).toHaveBeenLastCalledWith(expected);
      expect(rimGOut.textContent).toBe(`${g} g`);
      if (g === 0) {
        expect(speedOut.textContent).toBe('0 m/s');
        expect(rpmOut.textContent).toBe('0 rpm');
        expect(periodOut.textContent).toBe('stopped');
      } else {
        expect(speedOut.textContent).not.toBe('0 m/s');
        expect(rpmOut.textContent).not.toBe('0 rpm');
        expect(periodOut.textContent).not.toBe('stopped');
      }
    }

    el.querySelector('[data-spin-preset="0.17"]')?.click();
    expect(setSpin).toHaveBeenLastCalledWith(spinSpeedForGravity(ring.radiusM, 0.17));

    el.querySelector('[data-spin-preset="0"]')?.click();
    expect(setSpin).toHaveBeenLastCalledWith(0);

    el.querySelector('[data-spin-preset="reset"]')?.click();
    expect(setSpin).toHaveBeenLastCalledWith(nomSpin);

    // Local effectiveG updates independently of rim gravityG.
    state.ring = makeSpinRing({ effectiveG: 0.42 });
    inst.render?.(new Set(['ring']));
    expect(rimGOut.textContent).toBe('1 g');
    expect(localGOut.textContent).toBe('0.42 g');

    inst.destroy?.();
  });
});
