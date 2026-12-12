import { afterEach, describe, expect, test } from 'vitest';
import { $overlay, closeRule, collectionIdFromPath, collectionOverlay, openRule, ruleIdFromPath, rulePath, startOverlay } from '../../site/src/lib/overlay.ts';

const known = ['a', 'b', 'c'];

/** A history stack with one document, like a browser after pushState and replaceState. */
function fakeWindow(start: string) {
  const listeners: (() => void)[] = [];
  const entries: { url: string; state: unknown }[] = [{ url: start, state: null }];
  let index = 0;

  const go = (url: string) => {
    const parsed = new URL(url, 'https://lintroller.test');
    win.location.pathname = parsed.pathname;
    win.location.search = parsed.search;
  };

  const win = {
    location: { pathname: '', search: '' },
    history: {
      get state() {
        return entries[index].state;
      },
      pushState(state: unknown, _unused: string, url: string) {
        entries.splice(index + 1, entries.length, { url, state });
        index += 1;
        go(url);
      },
      replaceState(state: unknown, _unused: string, url: string) {
        entries[index] = { url, state };
        go(url);
      },
      back() {
        index -= 1;
        go(entries[index].url);
        listeners.forEach((listener) => listener());
      },
      forward() {
        index += 1;
        go(entries[index].url);
        listeners.forEach((listener) => listener());
      },
    },
    addEventListener: (_type: 'popstate', listener: () => void) => listeners.push(listener),
    removeEventListener: (_type: 'popstate', listener: () => void) => listeners.splice(listeners.indexOf(listener), 1),
  };

  go(start);

  return { win, entries: () => entries.length, url: () => `${win.location.pathname}${win.location.search}` };
}

let stop = () => {};

afterEach(() => {
  stop();
  $overlay.set(null);
  collectionOverlay.$open.set(null);
});

describe('rule paths', () => {
  test('a rule URL ends in a slash, as Netlify serves it', () => {
    expect(rulePath('no-fetch-in-pages')).toBe('/rules/no-fetch-in-pages/');
  });

  test.each([
    ['/rules/a/', 'a'],
    ['/rules/a', 'a'],
    ['/rules/no-fetch-in-pages/', 'no-fetch-in-pages'],
    ['/', null],
    ['/browse/backend', null],
    ['/rules/', null],
    ['/rules/a/b/', null],
  ])('%s', (pathname, id) => {
    expect(ruleIdFromPath(pathname)).toBe(id);
  });
});

describe('the overlay and the history', () => {
  test('opening a rule adds one entry and shows the rule URL', () => {
    const { win, entries, url } = fakeWindow('/?layer=backend&rules=a');
    stop = startOverlay(known, () => {}, win);

    openRule('a', win);

    expect($overlay.get()).toBe('a');
    expect(url()).toBe('/rules/a/');
    expect(entries()).toBe(2);
  });

  test('previous and next replace the entry, so one Back returns to the list', () => {
    const { win, entries, url } = fakeWindow('/?layer=backend');
    stop = startOverlay(known, () => {}, win);

    openRule('a', win);
    openRule('b', win);
    openRule('c', win);

    expect(url()).toBe('/rules/c/');
    expect(entries()).toBe(2);

    win.history.back();

    expect($overlay.get()).toBeNull();
    expect(url()).toBe('/?layer=backend');
  });

  test('close goes back to the list entry', () => {
    const { win, entries, url } = fakeWindow('/browse/backend');
    stop = startOverlay(known, () => {}, win);

    openRule('a', win);
    closeRule(win);

    expect($overlay.get()).toBeNull();
    expect(url()).toBe('/browse/backend');

    openRule('b', win);
    expect(entries()).toBe(2);
  });

  test('Forward after a close opens the rule again', () => {
    const { win } = fakeWindow('/');
    stop = startOverlay(known, () => {}, win);

    openRule('b', win);
    closeRule(win);
    win.history.forward();

    expect($overlay.get()).toBe('b');
  });

  test('the return to the list calls back, so the cart can rewrite the list URL', () => {
    const { win } = fakeWindow('/');
    let returns = 0;
    stop = startOverlay(known, () => (returns += 1), win);

    openRule('a', win);
    closeRule(win);

    expect(returns).toBe(1);
  });

  test('close does nothing when no rule is open', () => {
    const { win, url } = fakeWindow('/?q=fetch');
    stop = startOverlay(known, () => {}, win);

    closeRule(win);

    expect(url()).toBe('/?q=fetch');
  });

  test('an unknown id in a Forward entry does not open', () => {
    const { win } = fakeWindow('/');
    stop = startOverlay(['a'], () => {}, win);

    win.history.pushState(null, '', '/rules/gone/');
    win.history.back();
    win.history.forward();

    expect($overlay.get()).toBeNull();
  });
});

describe('a direct visit to a rule', () => {
  test('close replaces the rule entry with the list, because no list entry is behind it', () => {
    const { win, entries, url } = fakeWindow('/rules/a/');
    let returns = 0;
    stop = startOverlay(known, () => (returns += 1), win);
    $overlay.set('a');

    closeRule(win);

    expect($overlay.get()).toBeNull();
    expect(url()).toBe('/');
    expect(entries()).toBe(1);
    expect(returns).toBe(1);
  });

  test('previous and next keep the entry as a direct visit, so close still does not go back', () => {
    const { win, entries, url } = fakeWindow('/rules/a/');
    stop = startOverlay(known, () => {}, win);
    $overlay.set('a');

    openRule('b', win);
    closeRule(win);

    expect(url()).toBe('/');
    expect(entries()).toBe(1);
  });

  test('a row opened after the close pushes an entry, and Back returns to the list', () => {
    const { win, url } = fakeWindow('/rules/a/');
    stop = startOverlay(known, () => {}, win);
    $overlay.set('a');

    closeRule(win);
    openRule('c', win);
    win.history.back();

    expect($overlay.get()).toBeNull();
    expect(url()).toBe('/');
  });
});

describe('the collection overlay', () => {
  test.each([
    ['/collections/inertia-defaults/', 'inertia-defaults'],
    ['/collections/a', 'a'],
    ['/collections/', null],
    ['/rules/a/', null],
  ])('%s', (pathname, id) => {
    expect(collectionIdFromPath(pathname)).toBe(id);
  });

  test('opening a collection adds one entry with the collection URL, and close goes back to the list', () => {
    const { win, entries, url } = fakeWindow('/collections/?rules=a');
    stop = collectionOverlay.start(known, () => {}, win);

    collectionOverlay.open('b', win);
    expect(url()).toBe('/collections/b/');
    expect(entries()).toBe(2);
    expect(collectionOverlay.$open.get()).toBe('b');

    collectionOverlay.close(win);
    expect(url()).toBe('/collections/?rules=a');
    expect(collectionOverlay.$open.get()).toBeNull();
  });

  test('after a direct visit, close puts the collections list in place of the collection URL', () => {
    const { win, entries, url } = fakeWindow('/collections/b/');
    stop = collectionOverlay.start(known, () => {}, win);
    collectionOverlay.$open.set('b');

    collectionOverlay.close(win);
    expect(url()).toBe('/collections/');
    expect(entries()).toBe(1);
  });

  test('the rule overlay and the collection overlay keep separate state', () => {
    const { win } = fakeWindow('/collections/');
    stop = collectionOverlay.start(known, () => {}, win);

    collectionOverlay.open('a', win);
    expect($overlay.get()).toBeNull();
  });
});
