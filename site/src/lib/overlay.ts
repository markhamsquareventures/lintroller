import { atom } from 'nanostores';

/** The id of the rule that the overlay shows over the list, or null. */
export const $overlay = atom<string | null>(null);

/** Netlify answers `/rules/<id>` with a 301 to the slash form, so links and the address bar use the slash form. */
export function rulePath(id: string): string {
  return `/rules/${id}/`;
}

export function ruleIdFromPath(pathname: string): string | null {
  return pathname.match(/^\/rules\/([a-z0-9-]+)\/?$/)?.[1] ?? null;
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

/**
 * The first open adds one history entry. Previous and next replace it, so one Back press returns to the list.
 * The replace keeps the state of the entry, so a direct visit stays a direct visit.
 */
export function openRule(id: string, win: HistoryWindow = window): void {
  if ($overlay.get() === null) {
    win.history.pushState(overlayState, '', rulePath(id));
  } else {
    win.history.replaceState(win.history.state, '', rulePath(id));
  }

  $overlay.set(id);
}

let listReturn = () => {};

/**
 * Close goes back over the overlay entry, and the popstate listener then clears the store.
 * After a direct visit to a rule URL no list entry is behind it, so close puts the list URL in place of the rule URL.
 */
export function closeRule(win: HistoryWindow = window): void {
  if ($overlay.get() === null) {
    return;
  }

  if (pushedByOverlay(win)) {
    win.history.back();

    return;
  }

  win.history.replaceState(null, '', '/');
  $overlay.set(null);
  listReturn();
}

/** Back and Forward set the overlay from the address. `onListReturn` runs when the list shows again, so the cart can write its current value into the list URL. */
export function startOverlay(known: string[], onListReturn: () => void, win: HistoryWindow = window): () => void {
  listReturn = onListReturn;

  const listener = () => {
    const id = ruleIdFromPath(win.location.pathname);

    if (id && known.includes(id) && pushedByOverlay(win)) {
      $overlay.set(id);

      return;
    }

    $overlay.set(null);
    onListReturn();
  };

  win.addEventListener('popstate', listener);

  return () => {
    listReturn = () => {};
    win.removeEventListener('popstate', listener);
  };
}
