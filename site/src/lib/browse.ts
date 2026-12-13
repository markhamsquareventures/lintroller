import { atom } from 'nanostores';
import { toSearch } from './search-params.ts';

export const stacks = ['laravel', 'inertia', 'react'] as const;
export const concerns = ['architecture', 'ui', 'security', 'testing'] as const;
export const engines = ['phpstan', 'js'] as const;

export type RuleItem = {
  id: string;
  title: string;
  summary: string;
  stack: string;
  concern: string;
  engine: string;
  since: string;
};

export type Browse = { stacks: string[]; concerns: string[]; engines: string[]; q: string; sort: 'name' | 'new' };

export type FilterGroup = 'stacks' | 'concerns' | 'engines';

export const emptyBrowse: Browse = { stacks: [], concerns: [], engines: [], q: '', sort: 'name' };

export const $browse = atom<Browse>(emptyBrowse);

function list(params: URLSearchParams, key: string, allowed: readonly string[]): string[] {
  return (params.get(key) ?? '').split(',').filter((value) => allowed.includes(value));
}

export function readBrowse(search: string): Browse {
  const params = new URLSearchParams(search);

  return {
    stacks: list(params, 'stack', stacks),
    concerns: list(params, 'concern', concerns),
    engines: list(params, 'engine', engines),
    q: params.get('q') ?? '',
    sort: params.get('sort') === 'new' ? 'new' : 'name',
  };
}

export function withBrowse(search: string, browse: Browse): string {
  const params = new URLSearchParams(search);
  const values = {
    stack: browse.stacks.join(','),
    concern: browse.concerns.join(','),
    engine: browse.engines.join(','),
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

export function toggleFilter(browse: Browse, group: FilterGroup, value: string): Browse {
  const selected = browse[group];
  const next = selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value];

  return { ...browse, [group]: next };
}

export function browseRules(rules: RuleItem[], browse: Browse): RuleItem[] {
  const words = browse.q.toLowerCase().split(/\s+/).filter(Boolean);

  const found = rules.filter((rule) => {
    const text = `${rule.title} ${rule.summary} ${rule.id}`.toLowerCase();

    return (
      (browse.stacks.length === 0 || browse.stacks.includes(rule.stack)) &&
      (browse.concerns.length === 0 || browse.concerns.includes(rule.concern)) &&
      (browse.engines.length === 0 || browse.engines.includes(rule.engine)) &&
      words.every((word) => text.includes(word))
    );
  });

  if (browse.sort === 'new') {
    return found.sort((a, b) => b.since.localeCompare(a.since) || a.title.localeCompare(b.title));
  }

  return found.sort((a, b) => a.title.localeCompare(b.title));
}

/** The rules before and after `id` in a list. The list does not wrap at either end. */
export function neighbours<T extends { id: string }>(list: T[], id: string): { previous?: T; next?: T } {
  const index = list.findIndex((rule) => rule.id === id);

  if (index === -1) {
    return { previous: undefined, next: undefined };
  }

  return { previous: list[index - 1], next: list[index + 1] };
}
