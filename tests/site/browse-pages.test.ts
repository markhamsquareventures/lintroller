import { describe, expect, test } from 'vitest';
import { $browse, type Browse, type RuleItem } from '../../site/src/lib/browse.ts';
import {
  browseHref,
  builtPages,
  canonicalPath,
  pageCopy,
  pageSlug,
  parseSlug,
  readPage,
  redirectLines,
  redirectsFor,
  startBrowse,
} from '../../site/src/lib/browse-pages.ts';

function rule(id: string, layer: string, concern: string, engine: string): RuleItem {
  return { id, title: id, summary: '', layer, concern, engine, since: '2026-12-10' };
}

const all: Browse = { layers: [], concerns: [], engines: [], q: '', sort: 'name' };

// Ten rules, so the gates build some pages and skip others.
const fixture = [
  rule('r1', 'backend', 'security', 'phpstan'),
  rule('r2', 'backend', 'security', 'phpstan'),
  rule('r3', 'backend', 'security', 'phpstan'),
  rule('r4', 'backend', 'security', 'js'),
  rule('r5', 'backend', 'architecture', 'phpstan'),
  rule('r6', 'frontend', 'ui', 'js'),
  rule('r7', 'frontend', 'ui', 'js'),
  rule('r8', 'frontend', 'ui', 'js'),
  rule('r9', 'frontend', 'architecture', 'js'),
  rule('r10', 'cross-boundary', 'testing', 'phpstan'),
];

// The three seed rules in rules/.
const seed = [
  rule('no-fetch-in-pages', 'frontend', 'architecture', 'js'),
  rule('model-writes-in-models', 'backend', 'architecture', 'phpstan'),
  rule('inertia-max-props', 'cross-boundary', 'architecture', 'phpstan'),
];

const slugs = (rules: RuleItem[]) => builtPages(rules).map((page) => page.slug);
const built = slugs(fixture);

describe('pageSlug', () => {
  test('it joins the values with - in the order layer, concern, engine', () => {
    expect(pageSlug({ engine: 'phpstan', concern: 'security', layer: 'backend' })).toBe('backend-security-phpstan');
    expect(pageSlug({ engine: 'js', layer: 'cross-boundary' })).toBe('cross-boundary-js');
    expect(pageSlug({ concern: 'ui' })).toBe('ui');
  });
});

describe('parseSlug', () => {
  test('it matches known values, so a value with a hyphen stays whole', () => {
    expect(parseSlug('cross-boundary-security')).toEqual({ layer: 'cross-boundary', concern: 'security' });
    expect(parseSlug('cross-boundary')).toEqual({ layer: 'cross-boundary' });
    expect(parseSlug('backend-security-phpstan')).toEqual({ layer: 'backend', concern: 'security', engine: 'phpstan' });
    expect(parseSlug('js')).toEqual({ engine: 'js' });
  });

  test('it rejects another order, unknown values, repeats and an empty slug', () => {
    expect(parseSlug('security-backend')).toBeNull();
    expect(parseSlug('cross')).toBeNull();
    expect(parseSlug('backend-frontend')).toBeNull();
    expect(parseSlug('backend-')).toBeNull();
    expect(parseSlug('')).toBeNull();
  });
});

describe('builtPages', () => {
  test('it builds a page that lists 3 or more rules and differs from each page with fewer values', () => {
    expect([...built].sort()).toEqual(['backend', 'backend-phpstan', 'frontend', 'js', 'phpstan', 'security', 'security-phpstan', 'ui']);
  });

  test('it skips a page with fewer than 3 rules', () => {
    expect(built).not.toContain('cross-boundary');
    expect(built).not.toContain('architecture');
    expect(built).not.toContain('backend-js');
  });

  test('it skips a page with the same list as a page with fewer values', () => {
    // backend-security lists r1 to r4, the same as security.
    expect(built).not.toContain('backend-security');
    // backend-security-phpstan lists r1 to r3, the same as security-phpstan.
    expect(built).not.toContain('backend-security-phpstan');
    // frontend-ui lists r6 to r8, the same as ui.
    expect(built).not.toContain('frontend-ui');
  });

  test('it skips a page with the same list as the index', () => {
    // All three seed rules are architecture, so that page repeats the index. The others have fewer than 3 rules.
    expect(slugs(seed)).toEqual([]);
  });

  test('each page gives its filters and its rule count', () => {
    expect(builtPages(fixture).find((page) => page.slug === 'backend-phpstan')).toEqual({
      slug: 'backend-phpstan',
      filters: { layer: 'backend', engine: 'phpstan' },
      count: 4,
    });
  });
});

describe('redirectsFor', () => {
  test('each other order of a built page goes to the page', () => {
    const pages = builtPages(fixture).filter((page) => ['security-phpstan', 'ui'].includes(page.slug));

    expect(redirectsFor(pages)).toEqual([{ from: 'phpstan-security', to: 'security-phpstan' }]);
  });

  test('a page with three values has five other orders', () => {
    const page = { slug: 'cross-boundary-security-js', filters: { layer: 'cross-boundary', concern: 'security', engine: 'js' }, count: 3 };
    const froms = redirectsFor([page]).map((redirect) => redirect.from);

    expect(froms).toHaveLength(5);
    expect(froms).toContain('js-security-cross-boundary');
    expect(froms).not.toContain('cross-boundary-security-js');
  });
});

describe('redirectLines', () => {
  test('it writes one Netlify 301 line for each other order of each built page', () => {
    const lines = redirectLines(builtPages(fixture));

    expect(lines).toBe(
      ['/browse/phpstan-backend /browse/backend-phpstan/ 301', '/browse/phpstan-security /browse/security-phpstan/ 301', ''].join('\n'),
    );
  });

  test('it writes an empty file when no page builds', () => {
    expect(redirectLines(builtPages(seed))).toBe('');
  });
});

describe('readPage', () => {
  test('it reads the filters from the path and the query', () => {
    expect(readPage('/browse/backend-phpstan', '?q=mail&concern=ui')).toEqual({
      ...all,
      layers: ['backend'],
      concerns: ['ui'],
      engines: ['phpstan'],
      q: 'mail',
    });
  });

  test('the index and an unknown path read the query only', () => {
    expect(readPage('/', '?layer=frontend')).toEqual({ ...all, layers: ['frontend'] });
    expect(readPage('/browse/nothing', '')).toEqual(all);
  });
});

describe('browseHref', () => {
  test('a state that matches a built page goes to that page and keeps the other parameters', () => {
    expect(browseHref({ ...all, layers: ['backend'], engines: ['phpstan'], q: 'mail' }, '?rules=r1&layer=backend', built)).toBe(
      '/browse/backend-phpstan/?rules=r1&q=mail',
    );
  });

  test('a state with no built page goes to the index with query parameters', () => {
    expect(browseHref({ ...all, layers: ['backend'], concerns: ['security'] }, '?rules=r1', built)).toBe(
      '/?rules=r1&layer=backend&concern=security',
    );
    expect(browseHref({ ...all, layers: ['backend', 'frontend'] }, '', built)).toBe('/?layer=backend,frontend');
    expect(browseHref(all, '?rules=r1', built)).toBe('/?rules=r1');
  });
});

describe('canonicalPath', () => {
  test('it points to a built page with the same rules, else to the built page with the most values', () => {
    // backend-security-phpstan is not built. Both backend-phpstan and security-phpstan are, and only security-phpstan has the same rules.
    expect(canonicalPath({ ...all, layers: ['backend'], concerns: ['security'], engines: ['phpstan'] }, fixture, built)).toBe(
      '/browse/security-phpstan/',
    );
    expect(canonicalPath({ ...all, layers: ['backend'], concerns: ['security'] }, fixture, built)).toBe('/browse/security/');
    expect(canonicalPath({ ...all, layers: ['backend'], q: 'mail', sort: 'new' }, fixture, built)).toBe('/browse/backend/');
  });

  test('a group with two values does not count, and no match points to the index', () => {
    expect(canonicalPath({ ...all, layers: ['frontend'], engines: ['phpstan'] }, fixture, built)).toBe('/browse/frontend/');
    expect(canonicalPath({ ...all, layers: ['backend', 'frontend'], concerns: ['ui'] }, fixture, built)).toBe('/browse/ui/');
    expect(canonicalPath({ ...all, concerns: ['architecture'] }, fixture, built)).toBe('/');
    expect(canonicalPath(all, fixture, built)).toBe('/');
  });
});

describe('pageCopy', () => {
  test('it makes the title, h1, intro and description from the filter labels', () => {
    expect(pageCopy({ layer: 'backend', concern: 'security', engine: 'phpstan' }, 4)).toEqual({
      title: 'Backend security rules for PHPStan · Lint Roller',
      h1: 'Backend security rules for PHPStan',
      intro: 'Pick from 4 backend security rules for PHPStan. Every error tells your coding agent how to fix it your way.',
      description:
        '4 backend security rules for PHPStan. Each error tells your coding agent how to fix it your way, in Laravel, Inertia and React apps.',
    });
  });

  test('it keeps label casing and reads well for each group alone', () => {
    expect(pageCopy({ concern: 'ui' }, 3).h1).toBe('UI rules');
    expect(pageCopy({ layer: 'cross-boundary' }, 3).h1).toBe('Cross-boundary rules');
    expect(pageCopy({ engine: 'js' }, 3).h1).toBe('ESLint or oxlint rules');
    expect(pageCopy({ layer: 'frontend', engine: 'js' }, 3).h1).toBe('Frontend rules for ESLint or oxlint');
  });

  test('an override replaces only the fields that it gives', () => {
    const copy = pageCopy({ concern: 'ui' }, 3, { h1: 'Accessible UI rules' });

    expect(copy.h1).toBe('Accessible UI rules');
    expect(copy.title).toBe('UI rules · Lint Roller');
  });
});

describe('startBrowse', () => {
  function fakeWindow(pathname: string, search: string) {
    const calls = { assign: [] as string[], replace: [] as string[] };
    const win = {
      location: { pathname, search, assign: (url: string) => calls.assign.push(url) },
      history: { replaceState: (_state: unknown, _unused: string, url: string) => calls.replace.push(url) },
    };

    return { win, calls };
  }

  test('it starts from the path and goes to a built page when the filters match one', () => {
    const { win, calls } = fakeWindow('/browse/backend/', '?rules=r1');
    const stop = startBrowse(built, win);

    expect($browse.get().layers).toEqual(['backend']);

    $browse.set({ ...$browse.get(), engines: ['phpstan'] });
    expect(calls.assign).toEqual(['/browse/backend-phpstan/?rules=r1']);

    stop();
  });

  test('it changes only the query when the page stays the same', () => {
    const { win, calls } = fakeWindow('/browse/backend/', '');
    const stop = startBrowse(built, win);

    $browse.set({ ...$browse.get(), q: 'mail' });
    expect(calls.assign).toEqual([]);
    expect(calls.replace).toEqual(['/browse/backend/?q=mail']);

    stop();
  });
});
