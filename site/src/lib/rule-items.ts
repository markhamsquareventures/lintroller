import { getCollection, type CollectionEntry } from 'astro:content';
import type { RuleItem } from './browse.ts';
import type { RuleMeta } from './checkout.ts';
import type { CollectionItem, CollectionView } from './collections.ts';

export function ruleMeta({ data }: CollectionEntry<'rules'>): RuleMeta {
  return { id: data.id, title: data.title, engine: data.engine, helpers: data.helpers, options: data.options };
}

export async function ruleMetas(): Promise<RuleMeta[]> {
  return (await getCollection('rules')).map(ruleMeta);
}

/** Only the fields that the browser needs, so the page does not ship the rule bodies. */
export async function ruleItems(): Promise<RuleItem[]> {
  const rules = await getCollection('rules');

  return rules.map(({ data }) => ({
    id: data.id,
    title: data.title,
    summary: data.summary,
    layer: data.layer,
    concern: data.concern,
    engine: data.engine,
    since: data.since.toISOString().slice(0, 10),
  }));
}

export async function collectionItems(): Promise<CollectionItem[]> {
  const entries = await getCollection('collections');

  return entries
    .map(({ data }) => ({ id: data.id, title: data.title, author: data.author, rules: data.rules, options: data.options }))
    .sort((a, b) => a.title.localeCompare(b.title));
}

export async function collectionViews(): Promise<CollectionView[]> {
  const entries = await getCollection('collections');
  const html = new Map(entries.map((entry) => [entry.data.id, entry.rendered?.html ?? '']));

  return (await collectionItems()).map((item) => ({ ...item, html: html.get(item.id) ?? '' }));
}
