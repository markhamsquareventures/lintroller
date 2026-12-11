/** URLSearchParams writes a comma as %2C. A list of ids reads better with plain commas, and the browser accepts both. */
export function toSearch(params: URLSearchParams): string {
  const value = params.toString().replaceAll('%2C', ',');

  return value ? `?${value}` : '';
}

export type BrowserWindow = {
  location: { pathname: string; search: string };
  history: { replaceState(state: unknown, unused: string, url: string): void };
  localStorage: { getItem(key: string): string | null; setItem(key: string, value: string): void };
};

/** replaceState keeps the back button free of one entry for each click or keystroke. */
export function writeSearch(win: BrowserWindow, search: string): void {
  win.history.replaceState(null, '', `${win.location.pathname}${search}`);
}
