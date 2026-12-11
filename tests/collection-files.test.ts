import { describe, expect, test } from 'vitest';
import { checkCollection, collectionFiles, checkCollectionFile, type RuleFacts } from '../scripts/collection-files.ts';

const rules: RuleFacts[] = [
  { id: 'old-rule', status: 'deprecated', replaced_by: 'new-rule', options: [] },
  { id: 'new-rule', status: 'active', options: [] },
  {
    id: 'max-props',
    status: 'active',
    options: [
      { name: 'maxProps', type: 'integer', default: 5, description: 'x' },
      { name: 'label', type: 'string', default: 'a', description: 'x' },
    ],
  },
];

const good = { id: 'starter', title: 'Starter', author: 'nickbasile', rules: ['new-rule', 'max-props'] };
const check = (frontmatter: unknown, body = 'Why these rules go together.', file = 'starter') => checkCollection(file, frontmatter, body, rules).join('\n');

describe('every collection passes the checks', () => {
  test('the repo has at least one collection', () => {
    expect(collectionFiles().length).toBeGreaterThan(0);
  });

  test.each(collectionFiles())('%s', (file) => {
    expect(checkCollectionFile(file)).toEqual([]);
  });
});

describe('the checks catch a broken collection', () => {
  test('a good collection passes', () => {
    expect(check({ ...good, options: { 'max-props': { maxProps: 3 } } })).toBe('');
  });

  test.each([
    ['a missing field', { ...good, author: undefined }, 'author'],
    ['an unknown field', { ...good, tags: ['a'] }, 'tags'],
    ['no rules', { ...good, rules: [] }, 'at least one rule'],
    ['TODO text', { ...good, title: 'TODO' }, 'title'],
    ['an unknown rule', { ...good, rules: ['nope'] }, 'nope'],
    ['a rule listed twice', { ...good, rules: ['new-rule', 'new-rule'] }, 'twice'],
    ['options for a rule that the collection does not list', { ...good, options: { 'old-rule': {} } }, 'old-rule'],
    ['an unknown option', { ...good, options: { 'max-props': { nope: 1 } } }, 'nope'],
    ['an option value of the wrong type', { ...good, options: { 'max-props': { maxProps: 'many' } } }, 'maxProps'],
    ['an unsafe string option value', { ...good, options: { 'max-props': { label: "a'; rm" } } }, 'label'],
  ])('%s', (_name, frontmatter, mention) => {
    expect(check(frontmatter)).toContain(mention);
  });

  test('a file name that is not the id', () => {
    expect(check(good, 'Body.', 'other')).toContain('starter.md');
  });

  test('an empty body', () => {
    expect(check(good, '  \n')).toContain('body');
  });

  test('a deprecated rule without its replacement fails', () => {
    expect(check({ ...good, rules: ['old-rule'] })).toContain('new-rule');
  });

  test('a deprecated rule with its replacement passes', () => {
    expect(check({ ...good, rules: ['old-rule', 'new-rule'] })).toBe('');
  });
});
