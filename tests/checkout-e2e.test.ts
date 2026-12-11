import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, describe, expect, test } from 'vitest';
import { readRuleMd, ruleFolders } from '../scripts/rule-folders.ts';
import { checkout, defaultChoices, type Choices } from '../site/src/lib/checkout.ts';
import { readRuleSource } from '../site/src/lib/checkout-source.ts';
import { ruleSchema } from '../site/src/rule-schema.ts';

// Writes the checkout output into a new project outside the repo and runs the real engines on it.
const root = join(import.meta.dirname, '..');
const projects: string[] = [];
const sources = ruleFolders().map((dir) => {
  const rule = ruleSchema.parse(readRuleMd(dir).frontmatter);

  return readRuleSource(root, { id: rule.id, title: rule.title, engine: rule.engine, helpers: rule.helpers, options: rule.options });
});

function write(dir: string, path: string, content: string): void {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), content);
}

function project(choices: Choices, pagesPath = 'resources/js/pages'): string {
  const dir = mkdtempSync(join(tmpdir(), 'lintroller-checkout-'));
  const result = checkout(sources, choices);

  projects.push(dir);
  symlinkSync(join(root, 'vendor'), join(dir, 'vendor'));
  symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'));
  write(dir, 'package.json', JSON.stringify({ private: true, type: 'module' }));

  for (const file of result.files) {
    write(dir, file.path, file.content);
  }

  for (const edit of result.edits) {
    if (edit.file === 'composer.json') {
      // The repo's composer autoload maps the LintRoller namespaces to the repo folders. This bootstrap points them at the generated copy, as the user's composer.json would.
      const lines = [...edit.add.matchAll(/"(.+?)": "(.+?)"/g)].map(
        ([, prefix, path]) => `$loader->setPsr4(${JSON.stringify(JSON.parse(`"${prefix}"`))}, [__DIR__.'/${path}']);`,
      );
      write(dir, 'bootstrap.php', `<?php\n\n$loader = require __DIR__.'/vendor/autoload.php';\n${lines.join('\n')}\n`);
    } else if (edit.file === 'package.json') {
      write(dir, edit.file, JSON.stringify({ private: true, type: 'module', scripts: JSON.parse(`{${edit.add}}`) }));
    } else if (edit.file === 'phpstan.neon') {
      write(dir, edit.file, `${edit.create}    bootstrapFiles:\n        - bootstrap.php\n    tmpDir: tmp\n`);
    } else {
      write(dir, edit.file, edit.create!);
    }
  }

  write(
    dir,
    'app/Http/Controllers/UserController.php',
    `<?php\n\nnamespace App\\Http\\Controllers;\n\nuse App\\Models\\User;\nuse Inertia\\Inertia;\n\nfinal class UserController\n{\n    public function show(User $user): void\n    {\n        $user->update(['name' => 'Ada']);\n        Inertia::render('Users/Show', ['a' => 1, 'b' => 2, 'c' => 3]);\n    }\n}\n`,
  );
  write(dir, `${pagesPath}/Users/Show.tsx`, `export default function Show(): null {\n  fetch('/api/users');\n  return null;\n}\n`);
  write(dir, 'resources/js/lib/http.ts', `export const load = () => fetch('/api/users');\n`);

  return dir;
}

function run(dir: string, command: string, args: string[]) {
  const result = spawnSync(command, args, { cwd: dir, encoding: 'utf8', env: { ...process.env, XDEBUG_MODE: 'off' } });

  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}

const phpstan = (dir: string) => run(dir, join(root, 'vendor/bin/phpstan'), ['analyse', '--no-progress', '--error-format=raw']);

afterAll(() => {
  for (const dir of projects) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe('checkout output in a new project', { timeout: 120_000 }, () => {
  const choices: Choices = { ...defaultChoices, options: { 'inertia-max-props': { maxProps: 2 } } };

  test('PHPStan reports both rules from the generated files with the chosen option', () => {
    const { status, output } = phpstan(project(choices));

    expect(output).toContain('UserController.php:12:Do not call update() on a model outside app/Models.');
    expect(output).toContain('UserController.php:13:This page render sends 3 props. The limit is 2.');
    expect(status).toBe(1);
  });

  test('PHPStan fails when a generated helper is missing, so the run uses the generated files', () => {
    const dir = project(choices);
    rmSync(join(dir, 'lint-rules/helpers/phpstan/Eloquent.php'));

    expect(phpstan(dir).output).toContain('Class "LintRoller\\Helpers\\Eloquent" not found');
  });

  test('ESLint reports the JS rule in a page file and not in other files', () => {
    const { status, output } = run(project(choices), join(root, 'node_modules/.bin/eslint'), ['.']);

    expect(output).toContain('Show.tsx');
    expect(output).toContain('lintroller/no-fetch-in-pages');
    expect(output).not.toContain('http.ts');
    expect(status).toBe(1);
  });

  test('the lint:rules script runs PHPStan, then the linter when PHPStan passes', () => {
    const dir = project(choices);
    const failing = run(dir, 'npm', ['run', '--silent', 'lint:rules']);

    expect(failing.output).toContain('Do not call update() on a model');
    expect(failing.status).not.toBe(0);

    write(dir, 'app/Http/Controllers/UserController.php', `<?php\n\nnamespace App\\Http\\Controllers;\n\nfinal class UserController {}\n`);
    const linting = run(dir, 'npm', ['run', '--silent', 'lint:rules']);

    expect(linting.output).toContain('[OK] No errors');
    expect(linting.output).toContain('lintroller/no-fetch-in-pages');
    expect(linting.status).not.toBe(0);
  });

  test('oxlint reports the JS rule and reads the pages path from lint-rules.json', () => {
    const dir = project({ ...choices, linter: 'oxlint', layout: { pages: 'resources/js/views' } }, 'resources/js/views');
    const { status, output } = run(dir, join(root, 'node_modules/.bin/oxlint'), ['resources']);

    expect(output).toContain('resources/js/views/Users/Show.tsx');
    expect(output).toContain('lintroller(no-fetch-in-pages)');
    expect(output).not.toContain('http.ts');
    expect(status).toBe(1);
  });
});
