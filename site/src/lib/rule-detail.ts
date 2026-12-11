import { codeToKeyedTokens } from '@shikijs/magic-move/core';
import type { KeyedTokensInfo } from '@shikijs/magic-move/types';
import type { CollectionEntry } from 'astro:content';
import { createHighlighter, type BundledLanguage } from 'shiki';
import { emptyBrowse, type Browse, type RuleItem } from './browse.ts';
import { browseHref } from './browse-pages.ts';
import { collectionPath, collectionsWithRule, type CollectionItem } from './collections.ts';
import { concernLabels, engineLabels, layerLabels } from './labels.ts';
import { examples, proseHtml } from './rule-body.ts';

type Link = { label: string; href: string };

export type RuleDetailData = {
  facts: {
    layer: Link;
    concern: Link;
    engine: Link;
    helpers: string[];
    collections: Link[];
    replacedBy?: Link;
    added: string;
    since: string;
    author: Link;
    source?: Link;
  };
  options: { name: string; type: string; default: string; description: string }[];
  prose: string;
  /** The bad example, then the good example, as magic-move steps. */
  steps: KeyedTokensInfo[];
};

const theme = 'vesper';

// One highlighter for the whole build, because each one loads its grammars again.
const langs: BundledLanguage[] = ['php', 'tsx', 'ts', 'jsx', 'js'];
const highlighter = createHighlighter({ themes: [theme], langs });

export async function ruleDetail(entry: CollectionEntry<'rules'>, rules: RuleItem[], slugs: string[], collections: CollectionItem[]): Promise<RuleDetailData> {
  const rule = entry.data;
  const { bad, good } = examples(entry.body ?? '');
  const shiki = await highlighter;
  const filterHref = (change: Partial<Browse>) => browseHref({ ...emptyBrowse, ...change }, '', slugs);
  const replacement = rule.replaced_by ? rules.find((candidate) => candidate.id === rule.replaced_by) : undefined;

  return {
    facts: {
      layer: { label: layerLabels[rule.layer], href: filterHref({ layers: [rule.layer] }) },
      concern: { label: concernLabels[rule.concern], href: filterHref({ concerns: [rule.concern] }) },
      engine: { label: engineLabels[rule.engine], href: filterHref({ engines: [rule.engine] }) },
      helpers: rule.helpers,
      collections: collectionsWithRule(collections, rule.id).map((item) => ({ label: item.title, href: collectionPath(item.id) })),
      replacedBy: rule.replaced_by
        ? { label: replacement?.title ?? rule.replaced_by, href: `/rules/${rule.replaced_by}/` }
        : undefined,
      added: new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' }).format(rule.since),
      since: rule.since.toISOString().slice(0, 10),
      author: { label: rule.author, href: `https://github.com/${rule.author}` },
      source: rule.source ? { label: new URL(rule.source).hostname, href: rule.source } : undefined,
    },
    options: rule.options.map((option) => ({ ...option, default: String(option.default) })),
    prose: proseHtml(entry.rendered?.html ?? ''),
    steps: [bad, good].map((example) => codeToKeyedTokens(shiki, example.code, { lang: example.lang as BundledLanguage, theme })),
  };
}
