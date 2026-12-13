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

function rule(id: string, stack: string, concern: string, engine: string): RuleItem {
  return { id, title: id, summary: '', stack, concern, engine, since: '2026-12-10' };
}

const all: Browse = { stacks: [], concerns: [], engines: [], q: '', sort: 'name' };

// Ten rules, so the gates build some pages and skip others.
const fixture = [
  rule('r1', 'laravel', 'security', 'phpstan'),
  rule('r2', 'laravel', 'security', 'phpstan'),
  rule('r3', 'laravel', 'security', 'phpstan'),
  rule('r4', 'laravel', 'security', 'js'),
  rule('r5', 'laravel', 'architecture', 'phpstan'),
  rule('r6', 'react', 'ui', 'js'),
  rule('r7', 'react', 'ui', 'js'),
  rule('r8', 'react', 'ui', 'js'),
  rule('r9', 'react', 'architecture', 'js'),
  rule('r10', 'inertia', 'testing', 'phpstan'),
];

// The three seed rules in rules/.
const seed = [
  rule('no-fetch-in-pages', 'react', 'architecture', 'js'),
  rule('model-writes-in-models', 'laravel', 'architecture', 'phpstan'),
  rule('inertia-max-props', 'inertia', 'architecture', 'phpstan'),
];

const slugs = (rules: RuleItem[]) => builtPages(rules).map((page) => page.slug);
const built = slugs(fixture);

describe('pageSlug', () => {
  test('it joins the values with - in the order stack, concern, engine', () => {
    expect(pageSlug({ engine: 'phpstan', concern: 'security', stack: 'laravel' })).toBe('laravel-security-phpstan');
    expect(pageSlug({ engine: 'js', stack: 'inertia' })).toBe('inertia-js');
    expect(pageSlug({ concern: 'ui' })).toBe('ui');
  });
});

describe('parseSlug', () => {
  test('it matches known values, so a value with a hyphen stays whole', () => {
    expect(parseSlug('inertia-security')).toEqual({ stack: 'inertia', concern: 'security' });
    expect(parseSlug('inertia')).toEqual({ stack: 'inertia' });
    expect(parseSlug('laravel-security-phpstan')).toEqual({ stack: 'laravel', concern: 'security', engine: 'phpstan' });
    expect(parseSlug('js')).toEqual({ engine: 'js' });
  });

  test('it rejects another order, unknown values, repeats and an empty slug', () => {
    expect(parseSlug('security-laravel')).toBeNull();
    expect(parseSlug('cross')).toBeNull();
    expect(parseSlug('laravel-react')).toBeNull();
    expect(parseSlug('laravel-')).toBeNull();
    expect(parseSlug('')).toBeNull();
  });
});

describe('builtPages', () => {
  test('it builds a page that lists 3 or more rules and differs from each page with fewer values', () => {
    expect([...built].sort()).toEqual(['js', 'laravel', 'laravel-phpstan', 'phpstan', 'react', 'security', 'security-phpstan', 'ui']);
  });

  test('it skips a page with fewer than 3 rules', () => {
    expect(built).not.toContain('inertia');
    expect(built).not.toContain('architecture');
    expect(built).not.toContain('laravel-js');
  });

  test('it skips a page with the same list as a page with fewer values', () => {
    // laravel-security lists r1 to r4, the same as security.
    expect(built).not.toContain('laravel-security');
    // laravel-security-phpstan lists r1 to r3, the same as security-phpstan.
    expect(built).not.toContain('laravel-security-phpstan');
    // react-ui lists r6 to r8, the same as ui.
    expect(built).not.toContain('react-ui');
  });

  test('it skips a page with the same list as the index', () => {
    // All three seed rules are architecture, so that page repeats the index. The others have fewer than 3 rules.
    expect(slugs(seed)).toEqual([]);
  });

  test('each page gives its filters and its rule count', () => {
    expect(builtPages(fixture).find((page) => page.slug === 'laravel-phpstan')).toEqual({
      slug: 'laravel-phpstan',
      filters: { stack: 'laravel', engine: 'phpstan' },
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
    const page = { slug: 'inertia-security-js', filters: { stack: 'inertia', concern: 'security', engine: 'js' }, count: 3 };
    const froms = redirectsFor([page]).map((redirect) => redirect.from);

    expect(froms).toHaveLength(5);
    expect(froms).toContain('js-security-inertia');
    expect(froms).not.toContain('inertia-security-js');
  });
});

describe('redirectLines', () => {
  test('it writes one Netlify 301 line for each other order of each built page', () => {
    const lines = redirectLines(builtPages(fixture));

    expect(lines).toBe(
      ['/browse/phpstan-laravel /browse/laravel-phpstan 301', '/browse/phpstan-security /browse/security-phpstan 301', ''].join('\n'),
    );
  });

  test('it writes an empty file when no page builds', () => {
    expect(redirectLines(builtPages(seed))).toBe('');
  });
});

describe('readPage', () => {
  test('it reads the filters from the path and the query', () => {
    expect(readPage('/browse/laravel-phpstan', '?q=mail&concern=ui')).toEqual({
      ...all,
      stacks: ['laravel'],
      concerns: ['ui'],
      engines: ['phpstan'],
      q: 'mail',
    });
  });

  test('the index and an unknown path read the query only', () => {
    expect(readPage('/', '?stack=react')).toEqual({ ...all, stacks: ['react'] });
    expect(readPage('/browse/nothing', '')).toEqual(all);
  });
});

describe('browseHref', () => {
  test('a state that matches a built page goes to that page and keeps the other parameters', () => {
    expect(browseHref({ ...all, stacks: ['laravel'], engines: ['phpstan'], q: 'mail' }, '?rules=r1&stack=laravel', built)).toBe(
      '/browse/laravel-phpstan?rules=r1&q=mail',
    );
  });

  test('a state with no built page goes to the index with query parameters', () => {
    expect(browseHref({ ...all, stacks: ['laravel'], concerns: ['security'] }, '?rules=r1', built)).toBe(
      '/?rules=r1&stack=laravel&concern=security',
    );
    expect(browseHref({ ...all, stacks: ['laravel', 'react'] }, '', built)).toBe('/?stack=laravel,react');
    expect(browseHref(all, '?rules=r1', built)).toBe('/?rules=r1');
  });
});

describe('canonicalPath', () => {
  test('it points to a built page with the same rules, else to the built page with the most values', () => {
    // laravel-security-phpstan is not built. Both laravel-phpstan and security-phpstan are, and only security-phpstan has the same rules.
    expect(canonicalPath({ ...all, stacks: ['laravel'], concerns: ['security'], engines: ['phpstan'] }, fixture, built)).toBe(
      '/browse/security-phpstan',
    );
    expect(canonicalPath({ ...all, stacks: ['laravel'], concerns: ['security'] }, fixture, built)).toBe('/browse/security');
    expect(canonicalPath({ ...all, stacks: ['laravel'], q: 'mail', sort: 'new' }, fixture, built)).toBe('/browse/laravel');
  });

  test('a group with two values does not count, and no match points to the index', () => {
    expect(canonicalPath({ ...all, stacks: ['react'], engines: ['phpstan'] }, fixture, built)).toBe('/browse/react');
    expect(canonicalPath({ ...all, stacks: ['laravel', 'react'], concerns: ['ui'] }, fixture, built)).toBe('/browse/ui');
    expect(canonicalPath({ ...all, concerns: ['architecture'] }, fixture, built)).toBe('/');
    expect(canonicalPath(all, fixture, built)).toBe('/');
  });
});

describe('pageCopy', () => {
  test('it makes the title, h1, intro and description from the filter labels', () => {
    expect(pageCopy({ stack: 'laravel', concern: 'security', engine: 'phpstan' }, 4)).toEqual({
      title: 'Laravel security rules for PHPStan · Lint Roller',
      h1: 'Laravel security rules for PHPStan',
      intro: 'Pick from 4 Laravel security rules for PHPStan. Every error tells your coding agent how to fix it your way.',
      description:
        '4 Laravel security rules for PHPStan. Each error tells your coding agent how to fix it your way, in Laravel, Inertia and React apps.',
    });
  });

  test('it keeps label casing and reads well for each group alone', () => {
    expect(pageCopy({ concern: 'ui' }, 3).h1).toBe('UI rules');
    expect(pageCopy({ stack: 'inertia' }, 3).h1).toBe('Inertia rules');
    expect(pageCopy({ engine: 'js' }, 3).h1).toBe('ESLint or oxlint rules');
    expect(pageCopy({ stack: 'react', engine: 'js' }, 3).h1).toBe('React rules for ESLint or oxlint');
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
    const { win, calls } = fakeWindow('/browse/laravel', '?rules=r1');
    const stop = startBrowse(built, win);

    expect($browse.get().stacks).toEqual(['laravel']);

    $browse.set({ ...$browse.get(), engines: ['phpstan'] });
    expect(calls.assign).toEqual(['/browse/laravel-phpstan?rules=r1']);

    stop();
  });

  test('it changes only the query when the page stays the same', () => {
    const { win, calls } = fakeWindow('/browse/laravel', '');
    const stop = startBrowse(built, win);

    $browse.set({ ...$browse.get(), q: 'mail' });
    expect(calls.assign).toEqual([]);
    expect(calls.replace).toEqual(['/browse/laravel?q=mail']);

    stop();
  });
});
