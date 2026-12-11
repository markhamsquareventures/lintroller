import { getCollection, type CollectionEntry } from 'astro:content';
import type { RuleItem } from './browse.ts';
import type { RuleMeta } from './checkout.ts';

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
