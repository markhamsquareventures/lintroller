import { $browse, browseRules, concerns, engines, layers, readBrowse, withBrowse, type Browse, type RuleItem } from './browse.ts';
import { concernLabels, engineLabels, layerLabels } from './labels.ts';
import { writeSearch } from './search-params.ts';

export type PageFilters = { layer?: string; concern?: string; engine?: string };

export type BrowsePage = { slug: string; filters: PageFilters; count: number };

export type PageCopy = { title: string; h1: string; intro: string; description: string };

const groups = [
  { key: 'layer', values: layers },
  { key: 'concern', values: concerns },
  { key: 'engine', values: engines },
] as const;

const minimumRules = 3;

function values(filters: PageFilters): string[] {
  return groups.flatMap((group) => filters[group.key] ?? []);
}

export function pageSlug(filters: PageFilters): string {
  return values(filters).join('-');
}

/** `cross-boundary` has a hyphen, so the slug is matched against the known values, never split on `-`. */
export function parseSlug(slug: string): PageFilters | null {
  const filters: PageFilters = {};
  let rest = slug;

  for (const group of groups) {
    const value = group.values.find((known) => rest === known || rest.startsWith(`${known}-`));

    if (value) {
      filters[group.key] = value;
      rest = rest.slice(value.length + 1);
    }
  }

  return slug !== '' && rest === '' && !slug.endsWith('-') ? filters : null;
}

function toBrowse(filters: PageFilters): Browse {
  return {
    layers: filters.layer ? [filters.layer] : [],
    concerns: filters.concern ? [filters.concern] : [],
    engines: filters.engine ? [filters.engine] : [],
    q: '',
    sort: 'name',
  };
}

/** Each subset of the filters. Sets that keep the layer come first, then the concern, so a stable sort by size breaks ties in that order. */
function subsets(filters: PageFilters): PageFilters[] {
  return groups.reduce<PageFilters[]>(
    (sets, group) => (filters[group.key] ? sets.flatMap((set) => [{ ...set, [group.key]: filters[group.key] }, set]) : sets),
    [{}],
  );
}

function ruleList(rules: RuleItem[], filters: PageFilters): string {
  return browseRules(rules, toBrowse(filters))
    .map((rule) => rule.id)
    .join(',');
}

export function builtPages(rules: RuleItem[]): BrowsePage[] {
  const listOf = (filters: PageFilters) => ruleList(rules, filters);

  const everyFilterSet = subsets({ layer: '*', concern: '*', engine: '*' }).flatMap((shape) =>
    groups.reduce<PageFilters[]>(
      (sets, group) => (shape[group.key] ? sets.flatMap((set) => group.values.map((value) => ({ ...set, [group.key]: value }))) : sets),
      [{}],
    ),
  );

  return everyFilterSet.flatMap((filters) => {
    const list = listOf(filters);
    const count = list === '' ? 0 : list.split(',').length;
    const smaller = subsets(filters).filter((set) => values(set).length < values(filters).length);

    if (values(filters).length === 0 || count < minimumRules || smaller.some((set) => listOf(set) === list)) {
      return [];
    }

    return [{ slug: pageSlug(filters), filters, count }];
  });
}

function orders(items: string[]): string[][] {
  if (items.length <= 1) {
    return [items];
  }

  return items.flatMap((item, index) => orders(items.filter((_, other) => other !== index)).map((rest) => [item, ...rest]));
}

/** The other orders of each built page, so a hand-typed path still reaches the page. */
export function redirectsFor(pages: BrowsePage[]): { from: string; to: string }[] {
  return pages.flatMap((page) =>
    orders(values(page.filters))
      .map((order) => order.join('-'))
      .filter((from) => from !== page.slug)
      .map((from) => ({ from, to: page.slug })),
  );
}

/** One line per redirect in the Netlify `_redirects` format: https://docs.netlify.com/manage/routing/redirects/overview/ */
export function redirectLines(pages: BrowsePage[]): string {
  return redirectsFor(pages)
    .map((redirect) => `/browse/${redirect.from} /browse/${redirect.to}/ 301\n`)
    .join('');
}

function unique(items: string[]): string[] {
  return [...new Set(items)];
}

export function readPage(pathname: string, search: string): Browse {
  const query = readBrowse(search);
  const slug = pathname.match(/^\/browse\/([^/]+)\/?$/)?.[1];
  const path = toBrowse((slug && parseSlug(slug)) || {});

  return {
    ...query,
    layers: unique([...path.layers, ...query.layers]),
    concerns: unique([...path.concerns, ...query.concerns]),
    engines: unique([...path.engines, ...query.engines]),
  };
}

/** A group counts only when it has exactly one value, because a page holds one value for each group. */
function singleValues(browse: Browse): PageFilters {
  const one = (list: string[]) => (list.length === 1 ? list[0] : undefined);

  return { layer: one(browse.layers), concern: one(browse.concerns), engine: one(browse.engines) };
}

function exactPage(browse: Browse, slugs: string[]): string | null {
  const filters = singleValues(browse);
  const slug = pageSlug(filters);
  const chosen = browse.layers.length + browse.concerns.length + browse.engines.length;

  return values(filters).length === chosen && slugs.includes(slug) ? slug : null;
}

export function browseHref(browse: Browse, search: string, slugs: string[]): string {
  const slug = exactPage(browse, slugs);

  if (slug) {
    return `/browse/${slug}/${withBrowse(search, { ...browse, layers: [], concerns: [], engines: [] })}`;
  }

  return `/${withBrowse(search, browse)}`;
}

/** A built page with the same rule list wins, because a canonical link should point to the same content. Then the page with the most values wins. */
export function canonicalPath(browse: Browse, rules: RuleItem[], slugs: string[]): string {
  const listOf = (filters: PageFilters) => ruleList(rules, filters);
  const state = singleValues(browse);
  const candidates = subsets(state)
    .filter((filters) => slugs.includes(pageSlug(filters)))
    .sort((a, b) => values(b).length - values(a).length);
  const same = candidates.find((filters) => listOf(filters) === listOf(state));
  const match = same ?? candidates[0];

  return match ? `/browse/${pageSlug(match)}/` : '/';
}

const layerWords: Record<string, string> = { frontend: 'frontend', backend: 'backend', 'cross-boundary': 'cross-boundary' };
const concernWords: Record<string, string> = { architecture: 'architecture', ui: 'UI', security: 'security', testing: 'testing' };

export function pageCopy(filters: PageFilters, count: number, override: Partial<PageCopy> = {}): PageCopy {
  const engine = filters.engine ? engineLabels[filters.engine] : '';
  const scope = [filters.layer && layerWords[filters.layer], filters.concern && concernWords[filters.concern]].filter(Boolean).join(' ');
  const phrase = scope ? `${scope} rules${engine ? ` for ${engine}` : ''}` : `${engine} rules`;
  const h1 = phrase.charAt(0).toUpperCase() + phrase.slice(1);

  return {
    title: `${h1} · Lint Roller`,
    h1,
    intro: `Pick from ${count} ${phrase}. Every error tells your coding agent how to fix it your way.`,
    description: `${count} ${phrase}. Each error tells your coding agent how to fix it your way, in Laravel, Inertia and React apps.`,
    ...override,
  };
}

type PageWindow = {
  location: { pathname: string; search: string; assign(url: string): void };
  history: { replaceState(state: unknown, unused: string, url: string): void };
};

/** A filter change that reaches another page loads that page, so its title, h1 and canonical link match the filters. */
export function startBrowse(slugs: string[], win: PageWindow = window): () => void {
  $browse.set(readPage(win.location.pathname, win.location.search));

  return $browse.listen((browse) => {
    const href = browseHref(browse, win.location.search, slugs);
    const path = href.split('?')[0];

    if (path !== win.location.pathname) {
      win.location.assign(href);

      return;
    }

    writeSearch(win, href.slice(path.length));
  });
}
