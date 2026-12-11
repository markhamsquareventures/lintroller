import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { checkRuleFolder, ruleFolders } from '../scripts/rule-folders.ts';

const seed = join(import.meta.dirname, '../rules/NoFetchInPages');

function brokenCopy(change: (dir: string) => void, folder = 'NoFetchInPages'): string {
  const dir = join(mkdtempSync(join(tmpdir(), 'lintroller-')), folder);
  cpSync(seed, dir, { recursive: true });
  change(dir);
  return dir;
}

function editRuleMd(dir: string, from: string | RegExp, to: string): void {
  const file = join(dir, 'rule.md');
  writeFileSync(file, readFileSync(file, 'utf8').replace(from, to));
}

describe('every rule folder passes the checks', () => {
  test.each(ruleFolders())('%s', (dir) => {
    expect(checkRuleFolder(dir)).toEqual([]);
  });
});

describe('the checks catch a broken rule folder', () => {
  test.each([
    ['a missing field', (dir: string) => editRuleMd(dir, 'layer: frontend\n', ''), 'layer'],
    ['a bad layer', (dir: string) => editRuleMd(dir, 'layer: frontend', 'layer: middle'), 'layer'],
    ['TODO text', (dir: string) => editRuleMd(dir, 'title: No fetch', 'title: TODO'), 'title'],
    ['an unknown field', (dir: string) => editRuleMd(dir, 'since:', 'tags: [a]\nsince:'), 'tags'],
    ['a deprecated rule with no replacement', (dir: string) => editRuleMd(dir, 'since:', 'status: deprecated\nsince:'), 'replaced_by'],
    ['a missing section', (dir: string) => editRuleMd(dir, '## Do instead', '## Instead'), 'Do instead'],
    ['a missing snippet', (dir: string) => editRuleMd(dir, /snippet:\n.*\n.*\n/, ''), 'snippet'],
    ['a snippet line over 80 characters', (dir: string) => editRuleMd(dir, /  good: .*/, `  good: ${'x'.repeat(81)}`), 'snippet.good'],
    ['a snippet with two lines', (dir: string) => editRuleMd(dir, /  bad: .*/, '  bad: "one\\ntwo"'), 'snippet.bad'],
    ['TODO in a snippet', (dir: string) => editRuleMd(dir, /  bad: .*/, '  bad: TODO'), 'snippet.bad'],
    ['an unknown helper',(dir: string) => editRuleMd(dir, '[project-layout]', '[is-page]'), 'is-page'],
    ['a missing rule file', (dir: string) => rmSync(join(dir, 'no-fetch-in-pages.ts')), 'no-fetch-in-pages.ts'],
    ['a missing test file', (dir: string) => rmSync(join(dir, 'tests/no-fetch-in-pages.test.ts')), 'no-fetch-in-pages.test.ts'],
  ])('%s', (_name, change, mention) => {
    const problems = checkRuleFolder(brokenCopy(change));

    expect(problems.join('\n')).toContain(mention);
  });

  test('a folder name that is not the PascalCase id', () => {
    const problems = checkRuleFolder(brokenCopy(() => {}, 'NoFetch'));

    expect(problems.join('\n')).toContain('NoFetchInPages');
  });
});

test('no two rules use the same id', () => {
  const ids = ruleFolders().map((dir) => readFileSync(join(dir, 'rule.md'), 'utf8').match(/^id: (.+)$/m)?.[1]);

  expect(new Set(ids).size).toBe(ids.length);
});
