import { describe, expect, it } from 'vitest';
import {
  GENERATOR_PARENTS,
  generatorLineage,
  generatorParent,
  hasByLineage,
  resolveByLineage,
} from './lineage.ts';
import { getWorldGenerator } from './registry.ts';

describe('generator lineage', () => {
  it('names the topopolis as a habitat descendant and every parent as a registered generator', () => {
    expect(generatorParent('topopolis-v1')).toBe('oneill-habitat-v1');
    expect(generatorParent('oneill-habitat-v1')).toBeUndefined();
    expect(generatorParent('toString')).toBeUndefined();
    expect(generatorLineage('topopolis-v1')).toEqual(['topopolis-v1', 'oneill-habitat-v1']);
    for (const [child, parent] of Object.entries(GENERATOR_PARENTS)) {
      expect(getWorldGenerator(child), child).toBeDefined();
      expect(getWorldGenerator(parent), parent).toBeDefined();
    }
  });

  it('resolves a derived generator to its parent entry re-tagged, and keeps its own entry', () => {
    const map = Object.freeze({
      'oneill-habitat-v1': Object.freeze({ generatorId: 'oneill-habitat-v1', scale: 2 }),
      'topopolis-v1': Object.freeze({ generatorId: 'topopolis-v1', scale: 5 }),
    });
    const parentOnly = Object.freeze({
      'oneill-habitat-v1': Object.freeze({ generatorId: 'oneill-habitat-v1', scale: 2 }),
    });
    expect(resolveByLineage(map, 'topopolis-v1', 'generatorId')?.scale).toBe(5);
    const inherited = resolveByLineage(parentOnly, 'topopolis-v1', 'generatorId');
    expect(inherited).toEqual({ generatorId: 'topopolis-v1', scale: 2 });
    expect(resolveByLineage(parentOnly, 'topopolis-v1', 'generatorId')).toBe(inherited);
    expect(resolveByLineage(parentOnly, 'karst-towers-v1', 'generatorId')).toBeUndefined();
    expect(hasByLineage(parentOnly, 'topopolis-v1')).toBe(true);
    expect(hasByLineage(parentOnly, 'karst-towers-v1')).toBe(false);
  });
});
