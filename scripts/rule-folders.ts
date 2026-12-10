import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { parse } from 'yaml';
import { ruleSchema } from '../site/src/rule-schema.ts';

const root = join(import.meta.dirname, '..');
const sections = ['Why', 'Do instead', 'Bad example', 'Good example'];
const helperFiles = { phpstan: (name: string) => `helpers/phpstan/${name}.php`, js: (name: string) => `helpers/eslint/${name}.ts` };

export function ruleFolders(): string[] {
  return readdirSync(join(root, 'rules'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => join(root, 'rules', entry.name));
}

export function readRuleMd(dir: string): { frontmatter: unknown; body: string } {
  const [, yaml = '', body = ''] = readFileSync(join(dir, 'rule.md'), 'utf8').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [];

  return { frontmatter: parse(yaml), body };
}

export function pascalCase(id: string): string {
  return id.replace(/(^|-)([a-z0-9])/g, (_match, _dash, letter: string) => letter.toUpperCase());
}

/** Returns one message for each problem in a rule folder. An empty list means the folder is good. */
export function checkRuleFolder(dir: string): string[] {
  if (!existsSync(join(dir, 'rule.md'))) {
    return [`${dir} has no rule.md.`];
  }

  const { frontmatter, body } = readRuleMd(dir);
  const result = ruleSchema.safeParse(frontmatter);

  if (!result.success) {
    return result.error.issues.map((issue) => `rule.md ${issue.path.join('.') || issue.message}: ${issue.message}`);
  }

  const rule = result.data;
  const folder = pascalCase(rule.id);
  const problems: string[] = [];

  if (basename(dir) !== folder) {
    problems.push(`The folder for ${rule.id} must be named ${folder}.`);
  }

  for (const section of sections) {
    if (!body.includes(`\n## ${section}\n`) && !body.startsWith(`## ${section}\n`)) {
      problems.push(`rule.md has no "## ${section}" section.`);
    }
  }

  if (body.includes('TODO')) {
    problems.push('rule.md still has TODO text.');
  }

  const files =
    rule.engine === 'phpstan'
      ? [`${folder}Rule.php`, `tests/${folder}RuleTest.php`]
      : [`${rule.id}.ts`, `tests/${rule.id}.test.ts`];

  for (const file of files) {
    if (!existsSync(join(dir, file))) {
      problems.push(`${file} is missing.`);
    }
  }

  for (const helper of rule.helpers) {
    if (!existsSync(join(root, helperFiles[rule.engine](helper)))) {
      problems.push(`The helper ${helper} does not exist in ${helperFiles[rule.engine](helper)}.`);
    }
  }

  return problems;
}
