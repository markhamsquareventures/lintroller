import type { APIRoute } from 'astro';
import { builtPages, redirectLines } from '../lib/browse-pages';
import { ruleItems } from '../lib/rule-items';

// Astro skips page files whose name starts with _, so the route param gives the file its name.
export function getStaticPaths() {
  return [{ params: { file: '_redirects' } }];
}

export const GET: APIRoute = async () => new Response(redirectLines(builtPages(await ruleItems())));
