import type { APIRoute } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';
import { builtPages } from '../../lib/browse-pages';
import { ruleDetail } from '../../lib/rule-detail';
import { collectionItems, ruleItems } from '../../lib/rule-items';

/** The overlay loads this file when a rule opens, so the list page does not ship every rule body. */
export async function getStaticPaths() {
  const entries = await getCollection('rules');

  return entries.map((entry) => ({ params: { id: entry.data.id }, props: { entry } }));
}

export const GET: APIRoute = async ({ props }) => {
  const rules = await ruleItems();
  const slugs = builtPages(rules).map((page) => page.slug);
  const detail = await ruleDetail((props as { entry: CollectionEntry<'rules'> }).entry, rules, slugs, await collectionItems());

  return new Response(JSON.stringify(detail), { headers: { 'Content-Type': 'application/json' } });
};
