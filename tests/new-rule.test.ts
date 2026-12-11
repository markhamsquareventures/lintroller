import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { checkRuleFolder } from '../scripts/rule-folders.ts';

const script = join(import.meta.dirname, '../scripts/new-rule.ts');

function project(): string {
  const root = mkdtempSync(join(tmpdir(), 'lintroller-'));
  mkdirSync(join(root, 'rules'));
  return root;
}

function newRule(root: string, ...args: string[]) {
  return spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8' });
}

test('it writes the PHPStan stubs into a PascalCase folder', () => {
  const root = project();
  const run = newRule(root, 'no-traits-in-controllers', '--engine', 'phpstan');
  const dir = join(root, 'rules/NoTraitsInControllers');

  expect(run.status).toBe(0);
  expect(existsSync(join(dir, 'rule.md'))).toBe(true);
  expect(existsSync(join(dir, 'NoTraitsInControllersRule.php'))).toBe(true);
  expect(existsSync(join(dir, 'tests/NoTraitsInControllersRuleTest.php'))).toBe(true);
});

test('it writes the JS stubs and a fixtures folder', () => {
  const root = project();
  const run = newRule(root, 'no-set-interval', '--engine', 'js');
  const dir = join(root, 'rules/NoSetInterval');

  expect(run.status).toBe(0);
  expect(existsSync(join(dir, 'no-set-interval.ts'))).toBe(true);
  expect(existsSync(join(dir, 'tests/no-set-interval.test.ts'))).toBe(true);
  expect(existsSync(join(dir, 'tests/fixtures'))).toBe(true);
});

test('a new stub fails the rule checks until its author fills in the TODO text', () => {
  const root = project();
  newRule(root, 'no-set-interval', '--engine', 'js');

  expect(checkRuleFolder(join(root, 'rules/NoSetInterval')).join('\n')).toContain('TODO');
});

test('the stub asks for the bad and the good snippet lines', () => {
  const root = project();
  newRule(root, 'no-set-interval', '--engine', 'js');
  const problems = checkRuleFolder(join(root, 'rules/NoSetInterval')).join('\n');

  expect(problems).toContain('snippet.bad');
  expect(problems).toContain('snippet.good');
});

test('it does not overwrite a rule that exists', () => {
  const root = project();
  newRule(root, 'no-set-interval', '--engine', 'js');
  const run = newRule(root, 'no-set-interval', '--engine', 'js');

  expect(run.status).toBe(1);
  expect(run.stderr).toContain('already exists');
});

test.each([
  ['an id that is not kebab-case', ['NoSetInterval', '--engine', 'js'], 'kebab-case'],
  ['a missing engine', ['no-set-interval'], '--engine'],
  ['an unknown engine', ['no-set-interval', '--engine', 'rubocop'], '--engine'],
])('it refuses %s', (_name, args, mention) => {
  const run = newRule(project(), ...args);

  expect(run.status).toBe(1);
  expect(run.stderr).toContain(mention);
});
