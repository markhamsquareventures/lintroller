import type { APIRoute } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';
import { join } from 'node:path';
import { readRuleSource } from '../../lib/checkout-source';
import { ruleMeta } from '../../lib/rule-items';

/** The build page loads this file for each rule in the cart, so it does not ship the code of every rule. */
export async function getStaticPaths() {
  const entries = await getCollection('rules');

  return entries.map((entry) => ({ params: { id: entry.data.id }, props: { entry } }));
}

export const GET: APIRoute = ({ props }) => {
  // Astro builds from site/, and the rules and helpers sit one level up.
  const { files, helperFiles } = readRuleSource(join(process.cwd(), '..'), ruleMeta((props as { entry: CollectionEntry<'rules'> }).entry));

  return new Response(JSON.stringify({ files, helperFiles }), { headers: { 'Content-Type': 'application/json' } });
};
