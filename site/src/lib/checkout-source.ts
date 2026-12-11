import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { RuleMeta, RuleSource, SourceFile } from './checkout.ts';

function pascalCase(id: string): string {
  return id.replace(/(^|-)([a-z0-9])/g, (_match, _dash, letter: string) => letter.toUpperCase());
}

function readTree(root: string, dir: string): SourceFile[] {
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.name !== 'rule.md' && entry.name !== 'tests')
    .flatMap((entry) => {
      const path = join(dir, entry.name);

      return entry.isDirectory() ? readTree(root, path) : [{ path: relative(root, path), content: readFileSync(path, 'utf8') }];
    })
    .sort((a, b) => a.path.localeCompare(b.path));
}

/** Reads the files that checkout copies for one rule. `root` is the repo root. Paths are relative to it, which is also the layout of the user's `lint-rules/` folder. */
export function readRuleSource(root: string, rule: RuleMeta): RuleSource {
  const helperPath = (name: string) => (rule.engine === 'phpstan' ? `helpers/phpstan/${name}.php` : `helpers/eslint/${name}.ts`);

  return {
    ...rule,
    files: readTree(root, join(root, 'rules', pascalCase(rule.id))),
    helperFiles: rule.helpers.map((name) => ({ path: helperPath(name), content: readFileSync(join(root, helperPath(name)), 'utf8') })),
  };
}
