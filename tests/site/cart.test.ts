import { afterEach, describe, expect, test } from 'vitest';
import { $cart, addRules, buildUrl, clearCart, hasAll, parseIds, removeRules, restoreCart, shareUrl, startCart, toggleRule, withCart } from '../../site/src/lib/cart.ts';

const known = ['a', 'b', 'c'];

function fakeWindow(search: string, stored: string | null = null, pathname = '/') {
  const storage = new Map<string, string>();

  if (stored !== null) {
    storage.set('lintroller:cart', stored);
  }

  const win = {
    location: { pathname, search },
    history: {
      replaceState(_state: unknown, _unused: string, url: string) {
        win.location.search = new URL(url, 'https://lintroller.test').search;
      },
    },
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    },
  };

  return { win, storage };
}

let stop = () => {};

afterEach(() => {
  stop();
  $cart.set([]);
});

describe('parseIds', () => {
  test.each([
    [null, []],
    ['', []],
    ['a,b', ['a', 'b']],
    ['a,,b,', ['a', 'b']],
    ['a,b,a', ['a', 'b']],
  ])('%j', (value, ids) => {
    expect(parseIds(value)).toEqual(ids);
  });
});

describe('restoreCart', () => {
  test('the URL wins over the saved cart', () => {
    expect(restoreCart('?rules=c', 'a', known)).toEqual(['c']);
  });

  test('an empty rules value in the URL gives an empty cart', () => {
    expect(restoreCart('?rules=', 'a', known)).toEqual([]);
  });

  test('with no rules in the URL, the saved cart comes back', () => {
    expect(restoreCart('?q=fetch', 'a,b', known)).toEqual(['a', 'b']);
  });

  test('unknown ids are dropped', () => {
    expect(restoreCart('?rules=a,gone,b', null, known)).toEqual(['a', 'b']);
    expect(restoreCart('', 'gone,c', known)).toEqual(['c']);
  });
});

describe('withCart', () => {
  test('it keeps the other params and writes commas as commas', () => {
    expect(withCart('?q=fetch', ['a', 'b'])).toBe('?q=fetch&rules=a,b');
  });

  test('an empty cart removes the rules param', () => {
    expect(withCart('?rules=a&sort=new', [])).toBe('?sort=new');
    expect(withCart('?rules=a', [])).toBe('');
  });
});

describe('startCart', () => {
  test('a restore from the saved cart writes the cart to the URL at once', () => {
    const { win } = fakeWindow('', 'b');
    stop = startCart(known, win);

    expect($cart.get()).toEqual(['b']);
    expect(win.location.search).toBe('?rules=b');
  });

  test('a shared link replaces the saved cart at once', () => {
    const { win, storage } = fakeWindow('?rules=c', 'a');
    stop = startCart(known, win);

    expect(storage.get('lintroller:cart')).toBe('c');
  });

  test('a shared link with unknown ids is cleaned in the URL', () => {
    const { win } = fakeWindow('?rules=gone,a');
    stop = startCart(known, win);

    expect(win.location.search).toBe('?rules=a');
  });

  test('each change writes the URL and the saved cart', () => {
    const { win, storage } = fakeWindow('?sort=new');
    stop = startCart(known, win);

    toggleRule('a');
    toggleRule('c');
    expect(win.location.search).toBe('?sort=new&rules=a,c');
    expect(storage.get('lintroller:cart')).toBe('a,c');

    toggleRule('a');
    expect($cart.get()).toEqual(['c']);

    clearCart();
    expect(win.location.search).toBe('?sort=new');
    expect(storage.get('lintroller:cart')).toBe('');
  });
});

describe('on a rule page', () => {
  test('the cart comes from the browser, and the URL keeps no query string', () => {
    const { win, storage } = fakeWindow('', 'a', '/rules/a/');
    stop = startCart(known, win);

    toggleRule('b');
    expect($cart.get()).toEqual(['a', 'b']);
    expect(win.location.search).toBe('');
    expect(storage.get('lintroller:cart')).toBe('a,b');
  });

  test('a rules param on a collection URL is ignored too', () => {
    const { win } = fakeWindow('?rules=c', 'a', '/collections/x/');
    stop = startCart(known, win);

    expect($cart.get()).toEqual(['a']);
  });

  test('a rules param on a rule URL is ignored', () => {
    const { win } = fakeWindow('?rules=c', 'a', '/rules/a/');
    stop = startCart(known, win);

    expect($cart.get()).toEqual(['a']);
  });
});

test('the share link opens the index with the cart', () => {
  expect(shareUrl('https://lintroller.ai', ['a', 'b'])).toBe('https://lintroller.ai/?rules=a,b');
});

test('the build link carries the cart', () => {
  expect(buildUrl(['a', 'b'])).toBe('/build/?rules=a,b');
  expect(buildUrl([])).toBe('/build/');
});

describe('a set of rules', () => {
  test('addRules adds the missing ids after the ones already chosen', () => {
    $cart.set(['b']);
    addRules(['a', 'b', 'c']);

    expect($cart.get()).toEqual(['b', 'a', 'c']);
  });

  test('removeRules removes only the given ids', () => {
    $cart.set(['a', 'b', 'c']);
    removeRules(['a', 'c']);

    expect($cart.get()).toEqual(['b']);
  });

  test('hasAll is true only when every id is chosen', () => {
    expect(hasAll(['a'], ['a', 'b'])).toBe(false);
    expect(hasAll(['b', 'a', 'c'], ['a', 'b'])).toBe(true);
  });
});
