import { atom, type WritableAtom } from 'nanostores';

/** Astro builds each page as `<name>.html` (astro.config.mjs), and Netlify serves it at the path with no trailing slash. */
export function rulePath(id: string): string {
  return `/rules/${id}`;
}

export function ruleIdFromPath(pathname: string): string | null {
  return pathname.match(/^\/rules\/([a-z0-9-]+)\/?$/)?.[1] ?? null;
}

export function collectionPath(id: string): string {
  return `/collections/${id}`;
}

export function collectionIdFromPath(pathname: string): string | null {
  return pathname.match(/^\/collections\/([a-z0-9-]+)\/?$/)?.[1] ?? null;
}

export type HistoryWindow = {
  location: { pathname: string; search: string };
  history: {
    readonly state: unknown;
    pushState(state: unknown, unused: string, url: string): void;
    replaceState(state: unknown, unused: string, url: string): void;
    back(): void;
  };
  addEventListener(type: 'popstate', listener: () => void): void;
  removeEventListener(type: 'popstate', listener: () => void): void;
};

// Marks the entries that the overlay pushed, so close goes back only over an entry that it made.
const overlayState = { lintrollerOverlay: true };

function pushedByOverlay(win: HistoryWindow): boolean {
  const state = win.history.state as { lintrollerOverlay?: boolean } | null;

  return state?.lintrollerOverlay === true;
}

export type Overlay = {
  /** The id of the item that the overlay shows over the list, or null. */
  $open: WritableAtom<string | null>;
  path: (id: string) => string;
  open: (id: string, win?: HistoryWindow) => void;
  close: (win?: HistoryWindow) => void;
  start: (known: string[], onListReturn: () => void, win?: HistoryWindow) => () => void;
};

/** The rules and the collections each have a list, an item URL and an overlay over the list. */
function createOverlay(path: (id: string) => string, idFromPath: (pathname: string) => string | null, listPath: string): Overlay {
  const $open = atom<string | null>(null);
  let listReturn = () => {};

  /**
   * The first open adds one history entry. Previous and next replace it, so one Back press returns to the list.
   * The replace keeps the state of the entry, so a direct visit stays a direct visit.
   */
  const open = (id: string, win: HistoryWindow = window) => {
    if ($open.get() === null) {
      win.history.pushState(overlayState, '', path(id));
    } else {
      win.history.replaceState(win.history.state, '', path(id));
    }

    $open.set(id);
  };

  /**
   * Close goes back over the overlay entry, and the popstate listener then clears the store.
   * After a direct visit to an item URL no list entry is behind it, so close puts the list URL in place of the item URL.
   */
  const close = (win: HistoryWindow = window) => {
    if ($open.get() === null) {
      return;
    }

    if (pushedByOverlay(win)) {
      win.history.back();

      return;
    }

    win.history.replaceState(null, '', listPath);
    $open.set(null);
    listReturn();
  };

  /** Back and Forward set the overlay from the address. `onListReturn` runs when the list shows again, so the cart can write its current value into the list URL. */
  const start = (known: string[], onListReturn: () => void, win: HistoryWindow = window) => {
    listReturn = onListReturn;

    const listener = () => {
      const id = idFromPath(win.location.pathname);

      if (id && known.includes(id) && pushedByOverlay(win)) {
        $open.set(id);

        return;
      }

      $open.set(null);
      onListReturn();
    };

    win.addEventListener('popstate', listener);

    return () => {
      listReturn = () => {};
      win.removeEventListener('popstate', listener);
    };
  };

  return { $open, path, open, close, start };
}

export const ruleOverlay = createOverlay(rulePath, ruleIdFromPath, '/');
export const collectionOverlay = createOverlay(collectionPath, collectionIdFromPath, '/collections');

export const $overlay = ruleOverlay.$open;
export const openRule = ruleOverlay.open;
export const closeRule = ruleOverlay.close;
export const startOverlay = ruleOverlay.start;
