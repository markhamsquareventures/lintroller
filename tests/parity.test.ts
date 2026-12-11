import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import tsParser from '@typescript-eslint/parser';
import { ESLint, type Rule } from 'eslint';
import { expect, test } from 'vitest';
import { readRuleMd, ruleFolders } from '../scripts/rule-folders.ts';

type Report = string;

const oxlint = join(import.meta.dirname, '../node_modules/.bin/oxlint');

const jsRules = ruleFolders()
  .map((dir) => ({ dir, id: (readRuleMd(dir).frontmatter as { id: string; engine: string }) }))
  .filter(({ id }) => id.engine === 'js')
  .map(({ dir, id }) => ({ dir, id: id.id, fixtures: join(dir, 'tests/fixtures') }));

async function eslintReports(id: string, file: string, fixtures: string): Promise<Report[]> {
  const rule: Rule.RuleModule = (await import(file)).default;
  const eslint = new ESLint({
    cwd: fixtures,
    overrideConfigFile: true,
    overrideConfig: [
      {
        files: ['**/*.{js,jsx,ts,tsx}'],
        languageOptions: { parser: tsParser },
        plugins: { lintroller: { rules: { [id]: rule } } },
        rules: { [`lintroller/${id}`]: 'error' },
      },
    ],
  });

  const results = await eslint.lintFiles(['.']);

  return results.flatMap((result) =>
    result.messages.map((message) => `${result.filePath.slice(fixtures.length + 1)}:${message.line}:${message.column} ${message.message}`),
  );
}

function oxlintReports(id: string, file: string, fixtures: string): Report[] {
  const dir = mkdtempSync(join(tmpdir(), 'lintroller-oxlint-'));
  const plugin = join(dir, 'plugin.ts');
  const config = join(dir, 'oxlintrc.json');

  writeFileSync(plugin, `import rule from ${JSON.stringify(file)};\nexport default { meta: { name: 'lintroller' }, rules: { ${JSON.stringify(id)}: rule } };\n`);
  writeFileSync(config, JSON.stringify({ jsPlugins: [plugin], categories: { correctness: 'off' }, rules: { [`lintroller/${id}`]: 'error' } }));

  // oxlint exits with 1 when it reports an error, so read the output from the thrown error too.
  let output: string;
  try {
    output = execFileSync(oxlint, ['-c', config, '-f', 'json', '.'], { cwd: fixtures, encoding: 'utf8' });
  } catch (error) {
    output = (error as { stdout: string }).stdout;
  }

  const diagnostics: { message: string; filename: string; labels: { span: { line: number; column: number } }[] }[] =
    JSON.parse(output).diagnostics;

  return diagnostics.map((d) => `${d.filename}:${d.labels[0].span.line}:${d.labels[0].span.column} ${d.message}`);
}

test.each(jsRules)('$id reports the same errors in ESLint and oxlint', async ({ dir, id, fixtures }) => {
  expect(existsSync(fixtures), `${id} needs fixtures in tests/fixtures`).toBe(true);

  const file = join(dir, `${id}.ts`);
  const eslint = (await eslintReports(id, file, fixtures)).sort();
  const oxlintResult = oxlintReports(id, file, fixtures).sort();

  expect(eslint.length, 'The fixtures must make the rule report at least one error.').toBeGreaterThan(0);
  expect(oxlintResult).toEqual(eslint);
});
