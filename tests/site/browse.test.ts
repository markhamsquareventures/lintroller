import { describe, expect, test } from 'vitest';
import { browseRules, neighbours, readBrowse, toggleFilter, withBrowse, type Browse, type RuleItem } from '../../site/src/lib/browse.ts';

function rule(id: string, fields: Partial<RuleItem> = {}): RuleItem {
  return {
    id,
    title: id,
    summary: '',
    layer: 'frontend',
    concern: 'architecture',
    engine: 'js',
    since: '2026-12-10',
    ...fields,
  };
}

const all: Browse = { layers: [], concerns: [], engines: [], q: '', sort: 'name' };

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

  test('the engine group combines with OR inside and AND with the other groups', () => {
    expect(ids(browseRules(rules, { ...all, engines: ['phpstan'] }))).toEqual(['inertia-max-props', 'model-writes-in-models']);
    expect(browseRules(rules, { ...all, engines: ['phpstan', 'js'] })).toHaveLength(4);
    expect(ids(browseRules(rules, { ...all, engines: ['js'], concerns: ['ui'] }))).toEqual(['img-size']);
    expect(ids(browseRules(rules, { ...all, engines: ['phpstan'], layers: ['frontend'] }))).toEqual([]);
  });

  test('filters and search combine', () => {
    expect(ids(browseRules(rules, { ...all, layers: ['backend'], q: 'inertia' }))).toEqual([]);
  });
});

describe('toggleFilter', () => {
  test('it turns a value on, and off when it is already on', () => {
    const on = toggleFilter(all, 'engines', 'js');

    expect(on).toEqual({ ...all, engines: ['js'] });
    expect(toggleFilter(on, 'engines', 'js')).toEqual(all);
  });

  test('it keeps the other values and groups', () => {
    const browse: Browse = { ...all, layers: ['frontend'], concerns: ['ui'], q: 'x' };

    expect(toggleFilter(browse, 'layers', 'backend')).toEqual({ ...browse, layers: ['frontend', 'backend'] });
    expect(toggleFilter(browse, 'concerns', 'ui')).toEqual({ ...browse, concerns: [] });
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
    expect(readBrowse('?layer=frontend,backend&concern=ui&engine=phpstan,js&q=fetch+pages&sort=new&rules=a')).toEqual({
      layers: ['frontend', 'backend'],
      concerns: ['ui'],
      engines: ['phpstan', 'js'],
      q: 'fetch pages',
      sort: 'new',
    });
  });

  test('it ignores values it does not know', () => {
    expect(readBrowse('?layer=middle,backend&concern=style&engine=rector,js&sort=popular')).toEqual({ ...all, layers: ['backend'], engines: ['js'] });
  });

  test('it writes only the values that are not the default, and keeps the cart', () => {
    expect(withBrowse('?rules=a,b', { ...all, layers: ['frontend'], engines: ['phpstan'], q: 'fetch', sort: 'new' })).toBe(
      '?rules=a,b&layer=frontend&engine=phpstan&q=fetch&sort=new',
    );
    expect(withBrowse('?rules=a&layer=frontend&engine=js&q=x&sort=new', all)).toBe('?rules=a');
  });

  test('a written value reads back the same', () => {
    const browse: Browse = { layers: ['cross-boundary'], concerns: ['security', 'testing'], engines: ['js'], q: 'a, b & c', sort: 'name' };

    expect(readBrowse(withBrowse('', browse))).toEqual(browse);
  });
});

describe('neighbours', () => {
  const list = [rule('a'), rule('b'), rule('c')];

  test('the rules before and after in the list', () => {
    expect(neighbours(list, 'b')).toEqual({ previous: list[0], next: list[2] });
  });

  test('the list does not wrap at either end', () => {
    expect(neighbours(list, 'a')).toEqual({ previous: undefined, next: list[1] });
    expect(neighbours(list, 'c')).toEqual({ previous: list[1], next: undefined });
  });

  test('a rule that is not in the list has no neighbours', () => {
    expect(neighbours(list, 'gone')).toEqual({ previous: undefined, next: undefined });
  });
});
