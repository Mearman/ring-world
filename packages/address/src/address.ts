import type {
  ArtificialLightKind,
  EnclosureKind,
  EndcapFeatures,
  EndcapShape,
  LightKind,
  LinearStripCycleMode,
  MacroLayoutKind,
  RingOverrides,
  WindowDeckMode,
  WorldAddress,
} from '@arcward/core';
import { normaliseRingName } from './names.ts';
import { decodeSector } from './sector.ts';

const LIGHT_KINDS: readonly LightKind[] = ['squares', 'orbital', 'artificial'];
const ARTIFICIAL_KINDS: readonly ArtificialLightKind[] = [
  'axis-line',
  'track-sun',
  'axial-rod',
  'linear-strips',
  'mirrors',
];
const LIGHT_CONVENIENCE_ALIASES: readonly ArtificialLightKind[] = [
  'axial-rod',
  'linear-strips',
  'mirrors',
];
const ENCLOSURES: readonly EnclosureKind[] = ['open-rim', 'enclosed'];
const ENDCAP_SHAPES: readonly EndcapShape[] = ['flat', 'hemisphere', 'bowl'];
const ENDCAP_FEATURES: readonly EndcapFeatures[] = [
  'none',
  'docking-hub',
  'rama-poles',
  'mountain-barrier',
];
const WINDOW_DECKS: readonly WindowDeckMode[] = ['walkable', 'walled'];
const MACRO_LAYOUTS: readonly MacroLayoutKind[] = ['standard', 'annular-sea', 'topopolis-rivers'];
const CYCLE_MODES: readonly LinearStripCycleMode[] = ['raman-ramp', 'diurnal', 'steady'];

const NUMBER = /^[+-]?(\d+(\.\d*)?|\.\d+)$/;
const GEN = /^[a-z0-9][a-z0-9.-]*$/;
const CLASS_NAME = /^[a-z][a-z0-9-]*$/;
const SECTOR_TOKEN = /^[a-z]+(?:-[a-z]+)*$/;
const FLAG = /^[a-z0-9-]+$/;
const DAY = /^(\d+(?:\.\d*)?|\.\d+)(s|m|h|d)?$/;
const UNIT_S = { s: 1, m: 60, h: 3600, d: 86400 } as const;
const MAX_ADDRESS_LENGTH = 8192;
const MAX_TOKEN_LENGTH = 64;
const MAX_FLAGS = 128;

function hasControlChars(s: string): boolean {
  for (let i = 0; i < s.length; i++) {
    const code = s.charCodeAt(i);
    if (code < 0x20 || code === 0x7f) return true;
  }
  return false;
}

/** Rounds to `dp` decimal places; -0 becomes 0. */
function round(v: number, dp: number): number {
  const f = 10 ** dp;
  return Math.round(v * f) / f + 0;
}

/** Shortest decimal form with at most `dp` places, no exponent, no trailing zeros. */
function num(v: number, dp: number): string {
  const s = round(v, dp).toFixed(dp);
  return dp > 0 ? s.replace(/\.?0+$/, '') : s;
}

/** Largest magnitude accepted: keeps 3 decimals exact and `toFixed` free of exponents. */
const MAX_ABS = 1e12;

function parseNum(s: string | null | undefined): number | undefined {
  if (s == null || !NUMBER.test(s.trim())) return undefined;
  const v = Number(s);
  return Number.isFinite(v) && Math.abs(v) <= MAX_ABS ? v : undefined;
}

/** A value that is still positive once rounded, so it survives a round trip. */
function positive(v: number | undefined): number | undefined {
  return v !== undefined && v > 0 ? v : undefined;
}

/** Fraction of a day, rounded to 3 decimals and wrapped into [0, 1). */
function wrapT(t: number): number {
  return (((Math.round(t * 1000) % 1000) + 1000) % 1000) / 1000;
}

/** Heading in degrees, rounded to 0.1 and wrapped to [0, 360). */
function wrapHeading(h: number): number {
  return (((Math.round(h * 10) % 3600) + 3600) % 3600) / 10;
}

function oneOf<T extends string>(list: readonly T[], s: unknown): T | undefined {
  return typeof s === 'string' && (list as readonly string[]).includes(s) ? (s as T) : undefined;
}

function className(s: unknown): string | undefined {
  return typeof s === 'string' && s.length <= MAX_TOKEN_LENGTH && CLASS_NAME.test(s)
    ? s
    : undefined;
}

function normaliseGen(s: unknown): string | undefined {
  if (typeof s !== 'string') return undefined;
  const gen = s.trim().toLowerCase();
  return gen && gen.length <= MAX_TOKEN_LENGTH && GEN.test(gen) ? gen : undefined;
}

function normaliseFlags(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const valid = new Set<string>();
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const f = item.trim().toLowerCase();
    if (f.length <= MAX_TOKEN_LENGTH && FLAG.test(f)) {
      valid.add(f);
      if (valid.size >= MAX_FLAGS) break;
    }
  }
  return [...valid].sort();
}

/** Day length like `6h`, `3d`, `90m`, `45s`; a bare number means hours. Whole seconds. */
function parseDay(s: string | null): number | undefined {
  const m = s === null ? null : DAY.exec(s.trim().toLowerCase());
  if (!m) return undefined;
  const unit = (m[2] ?? 'h') as keyof typeof UNIT_S;
  const v = Math.round(Number(m[1]) * UNIT_S[unit]);
  return Number.isFinite(v) && v > 0 && v <= MAX_ABS ? v : undefined;
}

/** The largest unit that divides the day length exactly. */
function formatDay(s: number): string {
  const v = Math.round(s);
  for (const unit of ['d', 'h', 'm'] as const) {
    if (v % UNIT_S[unit] === 0) return `${v / UNIT_S[unit]}${unit}`;
  }
  return `${v}s`;
}

function decodeSegment(s: string): string | null {
  try {
    return decodeURIComponent(s);
  } catch {
    return null;
  }
}

/**
 * Parses `/r/<ring>[/<sector>[/<x>,<y>]][?query]` (07). A full URL is accepted too; its
 * origin and fragment are ignored. The ring name is normalised and the sector checked.
 *
 * Structural problems (no ring, unknown path, a sector that fails its check, a bad
 * position) are errors. A bad or out-of-range optional parameter is dropped instead, so a
 * link with one damaged extra still opens the place; unknown parameters are ignored.
 */
export function parseAddress(pathAndQuery: string): WorldAddress | { error: string } {
  if (typeof pathAndQuery !== 'string') {
    return { error: 'not a ring address: expected /r/<ring>' };
  }
  let input = pathAndQuery.trim();
  if (input.length > MAX_ADDRESS_LENGTH) {
    return { error: 'address is too long' };
  }
  if (hasControlChars(input)) {
    return { error: 'not a ring address: invalid control characters' };
  }
  const origin = /^[a-z][a-z0-9+.-]*:\/\/[^/?#]*/i.exec(input);
  if (origin) input = input.slice(origin[0].length);
  const hash = input.indexOf('#');
  if (hash >= 0) input = input.slice(0, hash);
  const q = input.indexOf('?');
  const path = q >= 0 ? input.slice(0, q) : input;
  const query = new URLSearchParams(q >= 0 ? input.slice(q + 1) : '');

  // Only the slashes at either end are optional; an empty segment inside the path is an
  // error, so `/r//tavu-mirel` does not open the ring `tavu-mirel`.
  const segs = path.replace(/^\/+|\/+$/g, '').split('/');
  if (segs[0] === 'w') {
    return { error: 'shared world addresses (/w/) are not supported yet' };
  }
  if (segs[0] !== 'r') return { error: 'not a ring address: expected /r/<ring>' };
  if (segs.includes('')) return { error: 'empty path segment' };
  if (segs.length > 4) return { error: 'too many path segments' };

  const rawRing = decodeSegment(segs[1] ?? '');
  const ring = rawRing === null ? '' : normaliseRingName(rawRing);
  if (ring === '') return { error: 'missing ring name' };

  const a: WorldAddress = { ring, overrides: {}, flags: [] };

  if (segs[2] !== undefined) {
    const sector = (decodeSegment(segs[2]) ?? '').trim().toLowerCase();
    if (decodeSector(sector) === null) return { error: `unknown sector: ${sector}` };
    a.sector = sector;
  }
  if (segs[3] !== undefined) {
    const xy = (decodeSegment(segs[3]) ?? '').split(',');
    const x = parseNum(xy[0]);
    const y = parseNum(xy[1]);
    if (xy.length !== 2 || x === undefined || y === undefined) {
      return { error: `bad position: ${segs[3]}; expected <x>,<y> in km` };
    }
    a.x = round(x, 3);
    a.y = round(y, 3);
  }

  const t = parseNum(query.get('t'));
  if (t !== undefined && t >= 0 && t <= 1) a.t = wrapT(t);
  const look = query.get('look')?.split(',');
  if (look?.length === 2) {
    const h = parseNum(look[0]);
    const p = parseNum(look[1]);
    if (h !== undefined && p !== undefined && p >= -90 && p <= 90) {
      a.look = [wrapHeading(h), round(p, 1)];
    }
  }
  const alt = parseNum(query.get('alt'));
  if (alt !== undefined && alt >= 0) a.alt = round(alt, 1);
  const gen = normaliseGen(query.get('gen'));
  if (gen) a.gen = gen;

  const o: RingOverrides = a.overrides;
  const ringClass = className(query.get('class'));
  if (ringClass) o.ringClass = ringClass;
  const radius = parseNum(query.get('radius'));
  const radiusM = positive(radius === undefined ? undefined : Math.round(radius * 1000));
  if (radiusM !== undefined) o.radiusM = radiusM;
  const width = parseNum(query.get('width'));
  const widthM = positive(width === undefined ? undefined : Math.round(width * 1000));
  if (widthM !== undefined) o.widthM = widthM;
  const rawLight = query.get('light');
  const light = oneOf(LIGHT_KINDS, rawLight);
  if (light) {
    o.light = light;
  } else {
    const alias = oneOf(LIGHT_CONVENIENCE_ALIASES, rawLight);
    if (alias) {
      o.light = 'artificial';
      o.artificialKind = alias;
    }
  }
  const day = parseDay(query.get('day'));
  if (day !== undefined) o.dayLengthS = day;
  const g = parseNum(query.get('g'));
  const gravityG = positive(g === undefined ? undefined : round(g, 3));
  if (gravityG !== undefined) o.gravityG = gravityG;
  const ocean = parseNum(query.get('ocean'));
  if (ocean !== undefined && ocean >= 0 && ocean <= 1) o.oceanFraction = round(ocean, 3);
  const star = className(query.get('star'));
  if (star) o.starClass = star;

  const art = oneOf(ARTIFICIAL_KINDS, query.get('art'));
  if (art) o.artificialKind = art;
  const enclosure = oneOf(ENCLOSURES, query.get('enclosure'));
  if (enclosure) o.enclosure = enclosure;
  const endcaps = oneOf(ENDCAP_SHAPES, query.get('endcaps'));
  if (endcaps) o.endcapShape = endcaps;
  const endcapFeatures = oneOf(ENDCAP_FEATURES, query.get('endcapfeatures'));
  if (endcapFeatures) o.endcapFeatures = endcapFeatures;
  const strips = parseNum(query.get('strips'));
  if (strips !== undefined && Number.isInteger(strips) && strips >= 0 && strips <= 6) {
    o.stripCount = strips;
  }
  const windows = parseNum(query.get('windows'));
  if (windows !== undefined && windows >= 0 && windows <= 0.7) {
    o.windowFraction = round(windows, 3);
  }
  const windowDeck = oneOf(WINDOW_DECKS, query.get('windowdeck'));
  if (windowDeck) o.windowDeck = windowDeck;
  const layout = oneOf(MACRO_LAYOUTS, query.get('layout'));
  if (layout) o.macroLayout = layout;
  const cycle = oneOf(CYCLE_MODES, query.get('cycle'));
  if (cycle) o.cycleMode = cycle;
  const spin = parseNum(query.get('spin'));
  if (spin !== undefined && spin >= 0) o.spinMps = round(spin, 3);

  const flagTokens: string[] = [];
  for (const rawParam of query.getAll('flags')) {
    let start = 0;
    while (start <= rawParam.length && flagTokens.length < MAX_FLAGS * 4) {
      const comma = rawParam.indexOf(',', start);
      const token = comma === -1 ? rawParam.slice(start) : rawParam.slice(start, comma);
      if (token !== '') flagTokens.push(token);
      if (comma === -1) break;
      start = comma + 1;
    }
    if (flagTokens.length >= MAX_FLAGS * 4) break;
  }
  a.flags = normaliseFlags(flagTokens);
  return a;
}

/** Formats a positive finite override after optional scaling, omitting <= 0 or > MAX_ABS values. */
function formatPositiveOverride(v: number | undefined, dp: number, scale = 1): string | null {
  if (v === undefined || !Number.isFinite(v)) return null;
  const r = round(v / scale, dp);
  if (!Number.isFinite(r) || r <= 0 || r > MAX_ABS) return null;
  const s = r.toFixed(dp);
  return dp > 0 ? s.replace(/\.?0+$/, '') : s;
}

/**
 * The canonical link for an address: path, then only the parameters that are present, in
 * the fixed order t, look, alt, gen, then overrides (class, radius, width, light, day, g,
 * ocean, star, art, enclosure, endcaps, endcapfeatures, strips, windows, windowdeck, layout,
 * cycle, spin), then flags (sorted). Leaving a field out is how a caller says "default": for
 * example the app shell omits `gen` when it is the latest version.
 */
export function formatAddress(a: WorldAddress): string {
  if (!a || typeof a !== 'object') {
    throw new RangeError('formatAddress: address must be an object');
  }
  const ring = normaliseRingName(a.ring);
  if (ring === '') {
    throw new RangeError('formatAddress: invalid or empty ring name');
  }
  let path = `/r/${encodeURIComponent(ring)}`;
  const rawSector = typeof a.sector === 'string' ? a.sector.trim().toLowerCase() : undefined;
  const sector = rawSector && SECTOR_TOKEN.test(rawSector) ? rawSector : undefined;
  if (sector) {
    path += `/${sector}`;
    if (
      a.x !== undefined &&
      a.y !== undefined &&
      Number.isFinite(a.x) &&
      Number.isFinite(a.y) &&
      Math.abs(a.x) <= MAX_ABS &&
      Math.abs(a.y) <= MAX_ABS
    ) {
      path += `/${num(a.x, 3)},${num(a.y, 3)}`;
    }
  }

  const q: string[] = [];
  if (a.t !== undefined && Number.isFinite(a.t) && Math.abs(a.t) <= MAX_ABS) {
    q.push(`t=${num(wrapT(a.t), 3)}`);
  }
  if (
    Array.isArray(a.look) &&
    Number.isFinite(a.look[0]) &&
    Math.abs(a.look[0]) <= MAX_ABS &&
    Number.isFinite(a.look[1])
  ) {
    const pitch = Math.min(90, Math.max(-90, a.look[1]));
    q.push(`look=${num(wrapHeading(a.look[0]), 1)},${num(pitch, 1)}`);
  }
  if (a.alt !== undefined && Number.isFinite(a.alt) && a.alt >= 0 && a.alt <= MAX_ABS) {
    q.push(`alt=${num(a.alt, 1)}`);
  }
  const gen = normaliseGen(a.gen);
  if (gen) q.push(`gen=${gen}`);
  const o: RingOverrides = a.overrides && typeof a.overrides === 'object' ? a.overrides : {};
  const ringClass = className(o.ringClass ?? null);
  if (ringClass) q.push(`class=${ringClass}`);
  const radiusStr = formatPositiveOverride(o.radiusM, 3, 1000);
  if (radiusStr !== null) q.push(`radius=${radiusStr}`);
  const widthStr = formatPositiveOverride(o.widthM, 3, 1000);
  if (widthStr !== null) q.push(`width=${widthStr}`);
  const light = oneOf(LIGHT_KINDS, o.light ?? null);
  if (light) q.push(`light=${light}`);
  if (o.dayLengthS !== undefined && Number.isFinite(o.dayLengthS)) {
    const dayS = Math.round(o.dayLengthS);
    if (dayS > 0 && dayS <= MAX_ABS) q.push(`day=${formatDay(dayS)}`);
  }
  const gravityStr = formatPositiveOverride(o.gravityG, 3);
  if (gravityStr !== null) q.push(`g=${gravityStr}`);
  if (
    o.oceanFraction !== undefined &&
    Number.isFinite(o.oceanFraction) &&
    o.oceanFraction >= 0 &&
    o.oceanFraction <= 1
  ) {
    q.push(`ocean=${num(o.oceanFraction, 3)}`);
  }
  const starClass = className(o.starClass ?? null);
  if (starClass) q.push(`star=${starClass}`);
  const art = oneOf(ARTIFICIAL_KINDS, o.artificialKind ?? null);
  if (art) q.push(`art=${art}`);
  const enclosure = oneOf(ENCLOSURES, o.enclosure ?? null);
  if (enclosure) q.push(`enclosure=${enclosure}`);
  const endcaps = oneOf(ENDCAP_SHAPES, o.endcapShape ?? null);
  if (endcaps) q.push(`endcaps=${endcaps}`);
  const endcapFeatures = oneOf(ENDCAP_FEATURES, o.endcapFeatures ?? null);
  if (endcapFeatures) q.push(`endcapfeatures=${endcapFeatures}`);
  if (
    o.stripCount !== undefined &&
    Number.isInteger(o.stripCount) &&
    o.stripCount >= 0 &&
    o.stripCount <= 6
  ) {
    q.push(`strips=${o.stripCount}`);
  }
  if (
    o.windowFraction !== undefined &&
    Number.isFinite(o.windowFraction) &&
    o.windowFraction >= 0 &&
    o.windowFraction <= 0.7
  ) {
    q.push(`windows=${num(o.windowFraction, 3)}`);
  }
  const windowDeck = oneOf(WINDOW_DECKS, o.windowDeck ?? null);
  if (windowDeck) q.push(`windowdeck=${windowDeck}`);
  const layout = oneOf(MACRO_LAYOUTS, o.macroLayout ?? null);
  if (layout) q.push(`layout=${layout}`);
  const cycle = oneOf(CYCLE_MODES, o.cycleMode ?? null);
  if (cycle) q.push(`cycle=${cycle}`);
  if (
    o.spinMps !== undefined &&
    Number.isFinite(o.spinMps) &&
    o.spinMps >= 0 &&
    o.spinMps <= MAX_ABS
  ) {
    q.push(`spin=${num(o.spinMps, 3)}`);
  }
  const flags = normaliseFlags(a.flags);
  if (flags.length > 0) q.push(`flags=${flags.join(',')}`);

  return q.length > 0 ? `${path}?${q.join('&')}` : path;
}
