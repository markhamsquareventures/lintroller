import { atom } from 'nanostores';
import { collectionIdFromPath, ruleIdFromPath } from './overlay.ts';
import { toSearch, writeSearch, type BrowserWindow } from './search-params.ts';
import { cue } from './ui-sounds.ts';

const storageKey = 'lintroller:cart';

export const $cart = atom<string[]>([]);

export function parseIds(value: string | null): string[] {
  return [...new Set((value ?? '').split(',').filter(Boolean))];
}

/** The URL is the source of truth. The saved copy is used only when the URL has no rules param. */
export function restoreCart(search: string, stored: string | null, known: string[]): string[] {
  const params = new URLSearchParams(search);
  const ids = params.has('rules') ? parseIds(params.get('rules')) : parseIds(stored);

  return ids.filter((id) => known.includes(id));
}

export function withCart(search: string, ids: readonly string[]): string {
  const params = new URLSearchParams(search);
  params.delete('rules');

  if (ids.length > 0) {
    params.set('rules', ids.join(','));
  }

  return toSearch(params);
}

/** Writes the current cart into the list URL, for example when the list shows again after the rule overlay closes. */
export function writeCartUrl(win: BrowserWindow = window): void {
  writeSearch(win, withCart(win.location.search, $cart.get()));
}

/** Loads the cart and keeps the URL and the saved copy in step with it. A rule or collection URL reads only the saved copy. Returns the function that stops the sync. */
export function startCart(known: string[], win: BrowserWindow = window): () => void {
  const save = (ids: readonly string[]) => {
    writeSearch(win, withCart(win.location.search, ids));
    win.localStorage.setItem(storageKey, ids.join(','));
  };
  const search = ruleIdFromPath(win.location.pathname) || collectionIdFromPath(win.location.pathname) ? '' : win.location.search;

  $cart.set(restoreCart(search, win.localStorage.getItem(storageKey), known));
  save($cart.get());

  return $cart.listen(save);
}

export function toggleRule(id: string): void {
  const ids = $cart.get();

  if (ids.includes(id)) {
    $cart.set(ids.filter((item) => item !== id));
    cue('remove');
  } else {
    $cart.set([...ids, id]);
    cue('add');
  }
}

/** Adds a set, such as a collection. The ids that the cart has keep their place. */
export function addRules(ids: readonly string[]): void {
  const cart = $cart.get();

  $cart.set([...cart, ...ids.filter((id) => !cart.includes(id))]);
  cue('add');
}

export function removeRules(ids: readonly string[]): void {
  $cart.set($cart.get().filter((id) => !ids.includes(id)));
  cue('remove');
}

export function hasAll(cart: readonly string[], ids: readonly string[]): boolean {
  return ids.every((id) => cart.includes(id));
}

export function clearCart(): void {
  $cart.set([]);
  cue('remove');
}

export function shareUrl(origin: string, ids: string[]): string {
  return `${origin}/${withCart('', ids)}`;
}

export function buildUrl(ids: string[]): string {
  return `/build/${withCart('', ids)}`;
}
