import { atom } from 'nanostores';
import { toSearch, writeSearch, type BrowserWindow } from './search-params.ts';

export const layers = ['frontend', 'backend', 'cross-boundary'] as const;
export const concerns = ['architecture', 'ui', 'security', 'testing'] as const;

export type RuleItem = {
  id: string;
  title: string;
  summary: string;
  layer: string;
  concern: string;
  engine: string;
  since: string;
  snippet: { bad: string; good: string };
};

export type Browse = { layers: string[]; concerns: string[]; q: string; sort: 'name' | 'new' };

export const emptyBrowse: Browse = { layers: [], concerns: [], q: '', sort: 'name' };

export const $browse = atom<Browse>(emptyBrowse);

function list(params: URLSearchParams, key: string, allowed: readonly string[]): string[] {
  return (params.get(key) ?? '').split(',').filter((value) => allowed.includes(value));
}

export function readBrowse(search: string): Browse {
  const params = new URLSearchParams(search);

  return {
    layers: list(params, 'layer', layers),
    concerns: list(params, 'concern', concerns),
    q: params.get('q') ?? '',
    sort: params.get('sort') === 'new' ? 'new' : 'name',
  };
}

export function withBrowse(search: string, browse: Browse): string {
  const params = new URLSearchParams(search);
  const values = {
    layer: browse.layers.join(','),
    concern: browse.concerns.join(','),
    q: browse.q,
    sort: browse.sort === 'new' ? 'new' : '',
  };

  for (const [key, value] of Object.entries(values)) {
    params.delete(key);

    if (value) {
      params.set(key, value);
    }
  }

  return toSearch(params);
}

export function browseRules(rules: RuleItem[], browse: Browse): RuleItem[] {
  const words = browse.q.toLowerCase().split(/\s+/).filter(Boolean);

  const found = rules.filter((rule) => {
    const text = `${rule.title} ${rule.summary} ${rule.id}`.toLowerCase();

    return (
      (browse.layers.length === 0 || browse.layers.includes(rule.layer)) &&
      (browse.concerns.length === 0 || browse.concerns.includes(rule.concern)) &&
      words.every((word) => text.includes(word))
    );
  });

  if (browse.sort === 'new') {
    return found.sort((a, b) => b.since.localeCompare(a.since) || a.title.localeCompare(b.title));
  }

  return found.sort((a, b) => a.title.localeCompare(b.title));
}

export function startBrowse(win: BrowserWindow = window): () => void {
  $browse.set(readBrowse(win.location.search));

  return $browse.listen((browse) => writeSearch(win, withBrowse(win.location.search, browse)));
}
