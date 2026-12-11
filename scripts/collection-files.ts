import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { parse } from 'yaml';
import { collectionSchema } from '../site/src/collection-schema.ts';
import { isOptionValue, type RuleOption } from '../site/src/lib/checkout.ts';
import { ruleSchema } from '../site/src/rule-schema.ts';
import { readRuleMd, ruleFolders } from './rule-folders.ts';

const root = join(import.meta.dirname, '..');

export type RuleFacts = { id: string; status: 'active' | 'deprecated'; replaced_by?: string; options: RuleOption[] };

export function collectionFiles(): string[] {
  const dir = join(root, 'collections');

  return readdirSync(dir)
    .filter((name) => name.endsWith('.md'))
    .map((name) => join(dir, name));
}

export function ruleFacts(): RuleFacts[] {
  return ruleFolders().flatMap((dir) => {
    const result = ruleSchema.safeParse(readRuleMd(dir).frontmatter);

    return result.success ? [result.data] : [];
  });
}

/** Returns one message for each problem. `name` is the file name without `.md`. An empty list means the collection is good. */
export function checkCollection(name: string, frontmatter: unknown, body: string, rules: RuleFacts[]): string[] {
  const result = collectionSchema.safeParse(frontmatter);

  if (!result.success) {
    return result.error.issues.map((issue) => `${issue.path.join('.') || 'frontmatter'}: ${issue.message}`);
  }

  const collection = result.data;
  const problems: string[] = [];
  const find = (id: string) => rules.find((rule) => rule.id === id);

  if (name !== collection.id) {
    problems.push(`The file for ${collection.id} must be named ${collection.id}.md.`);
  }

  if (body.trim() === '') {
    problems.push('The body must explain the collection.');
  }

  for (const id of new Set(collection.rules)) {
    const rule = find(id);

    if (collection.rules.filter((item) => item === id).length > 1) {
      problems.push(`${id} is listed twice.`);
    }

    if (!rule) {
      problems.push(`The rule ${id} does not exist.`);
    } else if (rule.status === 'deprecated' && rule.replaced_by && !collection.rules.includes(rule.replaced_by)) {
      problems.push(`${id} is deprecated. List its replacement ${rule.replaced_by} too, or remove ${id}.`);
    }
  }

  for (const [id, values] of Object.entries(collection.options)) {
    const rule = find(id);

    if (!collection.rules.includes(id) || !rule) {
      problems.push(`options sets ${id}, but the collection does not list that rule.`);
      continue;
    }

    for (const [optionName, value] of Object.entries(values)) {
      const option = rule.options.find((item) => item.name === optionName);

      if (!option) {
        problems.push(`${id} has no option ${optionName}.`);
      } else if (!isOptionValue(option, value)) {
        problems.push(`${id} option ${optionName} must be a valid ${option.type}.`);
      }
    }
  }

  return problems;
}

export function checkCollectionFile(file: string): string[] {
  const [, yaml = '', body = ''] = readFileSync(file, 'utf8').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [];

  return checkCollection(basename(file, '.md'), parse(yaml), body, ruleFacts());
}
