// Generator inheritance (design 36): a derived generator (`topopolis-v1`) names the generator it
// builds on (`oneill-habitat-v1`) in one place, and every per-generator map resolves through that
// lineage. A map then needs an entry for a derived generator only where it differs from its
// parent, instead of a copy that drifts. The cylinder terrain itself is shared the same way, in
// `cylinder-generator.ts`.

/** Derived generator id -> the generator it inherits from. Absent = a root generator. */
export const GENERATOR_PARENTS: Readonly<Record<string, string>> = Object.freeze({
  'topopolis-v1': 'oneill-habitat-v1',
});

/** The generator `id` inherits from, or `undefined` for a root generator (prototype-safe). */
export function generatorParent(id: string): string | undefined {
  return Object.hasOwn(GENERATOR_PARENTS, id) ? GENERATOR_PARENTS[id] : undefined;
}

/** `id` followed by each ancestor, nearest first; stops on a cycle. */
export function generatorLineage(id: string): readonly string[] {
  const out: string[] = [];
  let cur: string | undefined = id;
  while (cur !== undefined && !out.includes(cur)) {
    out.push(cur);
    cur = generatorParent(cur);
  }
  return out;
}

const derived = new WeakMap<object, Map<string, object>>();

/**
 * The entry of `map` for generator `id`: its own entry if it has one, else the nearest ancestor's
 * entry re-tagged with `id` in `idField` (so a derived generator reports itself). Cached per map
 * and id so repeated lookups are allocation-free and return the same frozen object.
 */
export function resolveByLineage<T extends object>(
  map: Readonly<Record<string, T>>,
  id: string,
  idField: keyof T & string,
): T | undefined {
  if (Object.hasOwn(map, id)) return map[id];
  let cache = derived.get(map);
  const hit = cache?.get(id);
  if (hit) return hit as T;
  for (const ancestor of generatorLineage(id).slice(1)) {
    if (!Object.hasOwn(map, ancestor)) continue;
    const base = map[ancestor] as T;
    const entry = Object.freeze({ ...base, [idField]: id }) as T;
    if (!cache) {
      cache = new Map();
      derived.set(map, cache);
    }
    cache.set(id, entry);
    return entry;
  }
  return undefined;
}

/** True when `map` has an entry for `id` or for one of its ancestors. */
export function hasByLineage(map: Readonly<Record<string, unknown>>, id: string): boolean {
  return generatorLineage(id).some((g) => Object.hasOwn(map, g));
}

/**
 * Every generator id `map` serves: its own keys plus each derived generator whose lineage reaches
 * one of them, so a derived generator is listed without an entry of its own.
 */
export function lineageKeys(map: Readonly<Record<string, unknown>>): string[] {
  const keys = new Set(Object.keys(map));
  for (const child of Object.keys(GENERATOR_PARENTS)) {
    if (hasByLineage(map, child)) keys.add(child);
  }
  return [...keys];
}

/**
 * `map`'s entries with each derived generator's inherited entry (see `resolveByLineage`) added,
 * in no particular order.
 */
export function lineageValues<T extends object>(
  map: Readonly<Record<string, T>>,
  idField: keyof T & string,
): T[] {
  const out: T[] = [];
  for (const id of lineageKeys(map)) {
    const entry = resolveByLineage(map, id, idField);
    if (entry !== undefined) out.push(entry);
  }
  return out;
}
