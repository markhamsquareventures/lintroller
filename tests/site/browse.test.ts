import { describe, expect, test } from 'vitest';
import { browseRules, readBrowse, withBrowse, type Browse, type RuleItem } from '../../site/src/lib/browse.ts';

function rule(id: string, fields: Partial<RuleItem> = {}): RuleItem {
  return {
    id,
    title: id,
    summary: '',
    layer: 'frontend',
    concern: 'architecture',
    engine: 'js',
    since: '2026-12-10',
    snippet: { bad: '', good: '' },
    ...fields,
  };
}

const all: Browse = { layers: [], concerns: [], q: '', sort: 'name' };

const rules = [
  rule('no-fetch-in-pages', { title: 'No fetch or axios in Inertia pages', summary: 'Use the Inertia Form component.', since: '2026-12-01' }),
  rule('model-writes-in-models', { title: 'Model writes live in models', layer: 'backend', engine: 'phpstan', since: '2026-12-10' }),
  rule('inertia-max-props', { title: 'Limit the props on an Inertia page', layer: 'cross-boundary', engine: 'phpstan', since: '2026-12-05' }),
  rule('img-size', { title: 'Images have a size', concern: 'ui', since: '2026-12-08' }),
];

const ids = (list: RuleItem[]) => list.map((item) => item.id);

describe('search', () => {
  test('it matches the title, the summary and the id, and ignores case', () => {
    expect(ids(browseRules(rules, { ...all, q: 'AXIOS' }))).toEqual(['no-fetch-in-pages']);
    expect(ids(browseRules(rules, { ...all, q: 'form component' }))).toEqual(['no-fetch-in-pages']);
    expect(ids(browseRules(rules, { ...all, q: 'max-props' }))).toEqual(['inertia-max-props']);
  });

  test('each word must match, in any order', () => {
    expect(ids(browseRules(rules, { ...all, q: 'pages inertia' }))).toEqual(['no-fetch-in-pages']);
    expect(ids(browseRules(rules, { ...all, q: 'inertia zebra' }))).toEqual([]);
  });

  test('extra spaces do not change the result', () => {
    expect(browseRules(rules, { ...all, q: '  ' })).toHaveLength(4);
  });
});

describe('filters', () => {
  test('values inside one group combine with OR', () => {
    expect(ids(browseRules(rules, { ...all, layers: ['backend', 'cross-boundary'] }))).toEqual([
      'inertia-max-props',
      'model-writes-in-models',
    ]);
  });

  test('groups combine with AND', () => {
    expect(ids(browseRules(rules, { ...all, layers: ['frontend'], concerns: ['ui'] }))).toEqual(['img-size']);
  });

  test('filters and search combine', () => {
    expect(ids(browseRules(rules, { ...all, layers: ['backend'], q: 'inertia' }))).toEqual([]);
  });
});

describe('sort', () => {
  test('name sorts by title A to Z', () => {
    expect(ids(browseRules(rules, all))).toEqual(['img-size', 'inertia-max-props', 'model-writes-in-models', 'no-fetch-in-pages']);
  });

  test('newest sorts by the since date, newest first', () => {
    expect(ids(browseRules(rules, { ...all, sort: 'new' }))).toEqual([
      'model-writes-in-models',
      'img-size',
      'inertia-max-props',
      'no-fetch-in-pages',
    ]);
  });

  test('it does not change the list it gets', () => {
    const copy = [...rules];
    browseRules(rules, all);

    expect(rules).toEqual(copy);
  });
});

describe('the address bar', () => {
  test('it reads filters, search and sort', () => {
    expect(readBrowse('?layer=frontend,backend&concern=ui&q=fetch+pages&sort=new&rules=a')).toEqual({
      layers: ['frontend', 'backend'],
      concerns: ['ui'],
      q: 'fetch pages',
      sort: 'new',
    });
  });

  test('it ignores values it does not know', () => {
    expect(readBrowse('?layer=middle,backend&concern=style&sort=popular')).toEqual({ ...all, layers: ['backend'] });
  });

  test('it writes only the values that are not the default, and keeps the cart', () => {
    expect(withBrowse('?rules=a,b', { layers: ['frontend'], concerns: [], q: 'fetch', sort: 'new' })).toBe(
      '?rules=a,b&layer=frontend&q=fetch&sort=new',
    );
    expect(withBrowse('?rules=a&layer=frontend&q=x&sort=new', all)).toBe('?rules=a');
  });

  test('a written value reads back the same', () => {
    const browse: Browse = { layers: ['cross-boundary'], concerns: ['security', 'testing'], q: 'a, b & c', sort: 'name' };

    expect(readBrowse(withBrowse('', browse))).toEqual(browse);
  });
});
