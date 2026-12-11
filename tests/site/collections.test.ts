import { describe, expect, test } from 'vitest';
import { collectionConfigHref, collectionsWithRule, type CollectionItem } from '../../site/src/lib/collections.ts';
import type { RuleMeta } from '../../site/src/lib/checkout.ts';

const metas: RuleMeta[] = [
  { id: 'a', title: 'A', engine: 'phpstan', helpers: [], options: [{ name: 'max', type: 'integer', default: 5, description: 'x' }] },
  { id: 'b', title: 'B', engine: 'js', helpers: [], options: [] },
];
const starter: CollectionItem = { id: 'starter', title: 'Starter', author: 'nickbasile', rules: ['a', 'b'], options: {} };

describe('collectionConfigHref', () => {
  test('opens the build page with the rules of the collection', () => {
    expect(collectionConfigHref(starter, metas)).toBe('/build/?rules=a,b');
  });

  test('carries the option values that differ from the defaults', () => {
    expect(collectionConfigHref({ ...starter, options: { a: { max: 3 } } }, metas)).toBe('/build/?rules=a,b&opt=a.max%3A3');
    expect(collectionConfigHref({ ...starter, options: { a: { max: 5 } } }, metas)).toBe('/build/?rules=a,b');
  });
});

test('collectionsWithRule lists the collections that hold a rule', () => {
  const other = { ...starter, id: 'other', rules: ['b'] };

  expect(collectionsWithRule([starter, other], 'a').map((item) => item.id)).toEqual(['starter']);
  expect(collectionsWithRule([starter, other], 'b').map((item) => item.id)).toEqual(['starter', 'other']);
});
