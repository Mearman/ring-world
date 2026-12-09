import { parseAddress } from '@arcward/address';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PanelContext, UiApi, UiRing, UiState } from '../../types.ts';
import panel from './panel.ts';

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

class FakeEvent {
  readonly type: string;
  readonly key: string;
  readonly code: string;
  readonly bubbles: boolean;
  defaultPrevented = false;
  propagationStopped = false;
  constructor(type: string, init?: { key?: string; code?: string; bubbles?: boolean }) {
    this.type = type;
    this.key = init?.key ?? '';
    this.code = init?.code ?? '';
    this.bubbles = Boolean(init?.bubbles);
  }
  preventDefault(): void {
    this.defaultPrevented = true;
  }
  stopPropagation(): void {
    this.propagationStopped = true;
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

function makeOneillRing(overrides: Partial<UiRing> = {}): UiRing {
  return {
    name: 'side-seven',
    ringClass: 'oneill',
    radiusM: 3911.39,
    widthM: 32768,
    dayLengthS: 86400,
    gravityG: 1,
    lightKind: 'artificial',
    artificialKind: 'mirrors',
    shell: {
      enclosure: 'enclosed',
      endcapShape: 'hemisphere',
      endcapFeatures: 'docking-hub',
      stripCount: 3,
      windowFraction: 0.5,
      stripPhaseRad: 0,
      windowDeck: 'walkable',
      macroLayout: 'standard',
      reliefScale: 1,
    },
    ...overrides,
  };
}

describe('ring-picker parametric shell and lighting configurator', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('toggles Shell panel, restores focus on Escape, and updates conditional row visibility', () => {
    const doc = new FakeDocument();
    vi.stubGlobal('document', doc as unknown as Document);

    const exitPointerLock = vi.fn();
    const releaseGameInput = vi.fn();
    const state: UiState = {
      ring: makeOneillRing(),
      address: { ring: 'side-seven', overrides: { ringClass: 'oneill' }, flags: [] },
      dayFraction: 0.5,
      timeScale: 1,
      mode: 'walk',
      survey: null,
    };
    const api: UiApi = {
      presets: [
        { id: 'oneill', name: "O'Neill cylinder" },
        { id: 'colony-closed', name: 'Closed colony' },
        { id: 'rama', name: 'Rama cylinder' },
      ],
      initial: state,
      dev: false,
      setTimeScale() {},
      setTimeOfDay() {},
      setMode() {},
      exitPointerLock,
      releaseGameInput,
    };

    const el = doc.createElement('section');
    doc.body.append(el);
    const inst = panel.mount({
      api,
      state,
      el: el as unknown as HTMLElement,
      set() {},
      toast() {},
    } as unknown as PanelContext);
    inst.render?.(new Set());

    const shellBtn = el.querySelector('[data-role="shell-toggle"]');
    const shellBox = el.querySelector('[data-shell="panel"]');
    expect(shellBtn).not.toBeNull();
    expect(shellBox?.hidden).toBe(true);
    expect(shellBox?.getAttribute('role')).toBe('region');

    shellBtn?.focus();
    shellBtn?.click();
    expect(shellBox?.hidden).toBe(false);
    expect(shellBtn?.getAttribute('aria-expanded')).toBe('true');
    expect(exitPointerLock).toHaveBeenCalledTimes(1);
    expect(releaseGameInput).toHaveBeenCalledTimes(1);

    // Synced from O'Neill ring state: enclosed, mirrors, 3 strips, 50% windows, walkable, cycleMode hidden.
    const enclosureSel = el.querySelector('[data-shell-control="enclosure"]');
    const lightingSel = el.querySelector('[data-shell-control="lighting"]');
    const stripsSel = el.querySelector('[data-shell-control="stripCount"]');
    const winFracInput = el.querySelector('[data-shell-control="windowFraction"]');
    const winDeckSel = el.querySelector('[data-shell-control="windowDeck"]');
    const winDeckRow = el.querySelector('[data-shell-row="windowDeck"]');
    const winFracRow = el.querySelector('[data-shell-row="windowFraction"]');
    const endcapRow = el.querySelector('[data-shell-row="endcapShape"]');
    const cycleRow = el.querySelector('[data-shell-row="cycleMode"]');

    expect(enclosureSel?.value).toBe('enclosed');
    expect(lightingSel?.value).toBe('mirrors');
    expect(stripsSel?.value).toBe('3');
    expect(winFracInput?.value).toBe('0.5');
    expect(winDeckSel?.value).toBe('walkable');
    expect(winFracRow?.hidden).toBe(false);
    expect(winDeckRow?.hidden).toBe(false);
    expect(endcapRow?.hidden).toBe(false);
    expect(cycleRow?.hidden).toBe(true);

    // Switching strips to 0 hides window fraction + window deck rows.
    if (!stripsSel) throw new Error('missing stripCount');
    stripsSel.value = '0';
    stripsSel.dispatchEvent(new FakeEvent('change'));
    expect(winFracRow?.hidden).toBe(true);
    expect(winDeckRow?.hidden).toBe(true);

    // Switching lighting to linear-strips shows cycleMode row.
    if (!lightingSel) throw new Error('missing lighting');
    lightingSel.value = 'linear-strips';
    lightingSel.dispatchEvent(new FakeEvent('change'));
    expect(cycleRow?.hidden).toBe(false);

    // Switching enclosure to open-rim hides endcap rows.
    if (!enclosureSel) throw new Error('missing enclosure');
    enclosureSel.value = 'open-rim';
    enclosureSel.dispatchEvent(new FakeEvent('change'));
    expect(endcapRow?.hidden).toBe(true);

    // Pressing Escape inside Shell closes panel and restores focus to Shell button.
    enclosureSel.focus();
    const esc = new FakeEvent('keydown', { key: 'Escape', bubbles: true });
    enclosureSel.dispatchEvent(esc);
    expect(esc.defaultPrevented).toBe(true);
    expect(esc.propagationStopped).toBe(true);
    expect(shellBox?.hidden).toBe(true);
    expect(doc.activeElement).toBe(shellBtn);

    inst.destroy?.();
  });

  it('applies custom shell overrides and Reset into canonical URLs that round-trip via parseAddress', () => {
    const doc = new FakeDocument();
    vi.stubGlobal('document', doc as unknown as Document);

    const navPaths: string[] = [];
    const state: UiState = {
      ring: makeOneillRing(),
      address: {
        ring: 'side-seven',
        overrides: { ringClass: 'oneill' },
        flags: ['hud'],
      },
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
      navigate(path) {
        navPaths.push(path);
      },
    };

    const el = doc.createElement('section');
    doc.body.append(el);
    const inst = panel.mount({
      api,
      state,
      el: el as unknown as HTMLElement,
      set() {},
      toast() {},
    } as unknown as PanelContext);
    inst.render?.(new Set());

    el.querySelector('[data-role="shell-toggle"]')?.click();
    const enc = el.querySelector('[data-shell-control="enclosure"]');
    const lighting = el.querySelector('[data-shell-control="lighting"]');
    const strips = el.querySelector('[data-shell-control="stripCount"]');
    const wf = el.querySelector('[data-shell-control="windowFraction"]');
    const wd = el.querySelector('[data-shell-control="windowDeck"]');
    const ec = el.querySelector('[data-shell-control="endcapShape"]');
    const cf = el.querySelector('[data-shell-control="endcapFeatures"]');
    const ml = el.querySelector('[data-shell-control="macroLayout"]');
    const cm = el.querySelector('[data-shell-control="cycleMode"]');
    if (!enc || !lighting || !strips || !wf || !wd || !ec || !cf || !ml || !cm) {
      throw new Error('missing shell controls');
    }

    enc.value = 'enclosed';
    lighting.value = 'linear-strips';
    lighting.dispatchEvent(new FakeEvent('change'));
    strips.value = '3';
    strips.dispatchEvent(new FakeEvent('change'));
    wf.value = '0.5';
    wd.value = 'walled';
    ec.value = 'bowl';
    cf.value = 'rama-poles';
    ml.value = 'annular-sea';
    cm.value = 'diurnal';

    el.querySelector('[data-shell-action="apply"]')?.click();
    expect(navPaths).toHaveLength(1);
    const appliedUrl = navPaths[0] ?? '';
    expect(appliedUrl).toContain('windowdeck=walled');
    expect(appliedUrl).toContain('strips=3');
    expect(appliedUrl).toContain('windows=0.5');
    expect(appliedUrl).toContain('enclosure=enclosed');
    expect(appliedUrl).toContain('endcaps=bowl');
    expect(appliedUrl).toContain('endcapfeatures=rama-poles');
    expect(appliedUrl).toContain('layout=annular-sea');
    expect(appliedUrl).toContain('cycle=diurnal');
    expect(appliedUrl).toContain('art=linear-strips');

    const parsed = parseAddress(appliedUrl);
    expect('error' in parsed).toBe(false);
    if (!('error' in parsed)) {
      expect(parsed.overrides.ringClass).toBe('oneill');
      expect(parsed.overrides.enclosure).toBe('enclosed');
      expect(parsed.overrides.light).toBe('artificial');
      expect(parsed.overrides.artificialKind).toBe('linear-strips');
      expect(parsed.overrides.stripCount).toBe(3);
      expect(parsed.overrides.windowFraction).toBe(0.5);
      expect(parsed.overrides.windowDeck).toBe('walled');
      expect(parsed.overrides.endcapShape).toBe('bowl');
      expect(parsed.overrides.endcapFeatures).toBe('rama-poles');
      expect(parsed.overrides.macroLayout).toBe('annular-sea');
      expect(parsed.overrides.cycleMode).toBe('diurnal');
    }

    el.querySelector('[data-shell-action="reset"]')?.click();
    expect(navPaths).toHaveLength(2);
    expect(navPaths[1]).toBe('/r/side-seven?class=oneill&flags=hud');

    cf.value = 'mountain-barrier';
    ml.value = 'topopolis-rivers';
    el.querySelector('[data-shell-action="apply"]')?.click();
    expect(navPaths).toHaveLength(3);
    const topoUrl = navPaths[2] ?? '';
    expect(topoUrl).toContain('endcapfeatures=mountain-barrier');
    expect(topoUrl).toContain('layout=topopolis-rivers');
    const parsedTopo = parseAddress(topoUrl);
    expect('error' in parsedTopo).toBe(false);
    if (!('error' in parsedTopo)) {
      expect(parsedTopo.overrides.endcapFeatures).toBe('mountain-barrier');
      expect(parsedTopo.overrides.macroLayout).toBe('topopolis-rivers');
    }

    inst.destroy?.();
  });
});
