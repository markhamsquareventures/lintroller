// Run from the repo root: pnpm new-rule <id> --engine phpstan|js
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { pascalCase } from './rule-folders.ts';

const { positionals, values } = parseArgs({ allowPositionals: true, options: { engine: { type: 'string' } } });
const id = positionals[0] ?? '';
const engine = values.engine;

function fail(message: string): never {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}

if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) {
  fail('Give the rule id in kebab-case, for example: pnpm new-rule no-set-interval --engine js');
}

if (engine !== 'phpstan' && engine !== 'js') {
  fail('Give the engine with --engine phpstan or --engine js.');
}

const folder = pascalCase(id);
const dir = join(process.cwd(), 'rules', folder);

if (existsSync(dir)) {
  fail(`rules/${folder} already exists. Rule ids are permanent, so pick a new id.`);
}

const ruleMd = `---
id: ${id}
title: TODO
summary: TODO
layer: ${engine === 'js' ? 'frontend' : 'backend'}
concern: architecture
engine: ${engine}
helpers: []
snippet:
  bad: TODO
  good: TODO
author: TODO
since: ${new Date().toISOString().slice(0, 10)}
---

## Why

TODO

## Do instead

TODO

## Bad example

TODO

## Good example

TODO
`;

const phpRule = `<?php

namespace LintRoller\\Rules\\${folder};

use PhpParser\\Node;
use PHPStan\\Analyser\\Scope;
use PHPStan\\Rules\\Rule;
use PHPStan\\Rules\\RuleErrorBuilder;

/** @implements Rule<Node> */
final class ${folder}Rule implements Rule
{
    public function getNodeType(): string
    {
        return Node::class;
    }

    public function processNode(Node $node, Scope $scope): array
    {
        // TODO: return one error for each problem, in this form:
        // RuleErrorBuilder::message('...')
        //     ->identifier('lintroller.${folder.charAt(0).toLowerCase()}${folder.slice(1)}')
        //     ->tip('Read more: https://lintroller.ai/rules/${id}')
        //     ->build()
        return [];
    }
}
`;

const phpTest = `<?php

namespace LintRoller\\Rules\\${folder}\\Tests;

use LintRoller\\Rules\\${folder}\\${folder}Rule;
use PHPStan\\Rules\\Rule;
use PHPStan\\Testing\\RuleTestCase;

/** @extends RuleTestCase<${folder}Rule> */
final class ${folder}RuleTest extends RuleTestCase
{
    protected function getRule(): Rule
    {
        return new ${folder}Rule();
    }

    public static function getAdditionalConfigFiles(): array
    {
        return [__DIR__.'/../../../vendor/larastan/larastan/extension.neon'];
    }

    public function test_it_reports_the_bad_example(): void
    {
        $this->analyse([__DIR__.'/data/bad.php'], [
            ['TODO', 1, 'Read more: https://lintroller.ai/rules/${id}'],
        ]);
    }
}
`;

const jsRule = `import type { Rule } from 'eslint';

const rule: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'TODO',
      url: 'https://lintroller.ai/rules/${id}',
    },
    messages: {
      todo: 'TODO',
    },
    schema: [],
  },
  create(context) {
    return {};
  },
};

export default rule;
`;

const jsTest = `import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import rule from '../${id}.ts';

const tester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaFeatures: { jsx: true } } },
});

tester.run('${id}', rule, {
  valid: [],
  invalid: [{ code: 'TODO();', errors: [{ messageId: 'todo' }] }],
});
`;

mkdirSync(join(dir, 'tests'), { recursive: true });
writeFileSync(join(dir, 'rule.md'), ruleMd);

if (engine === 'phpstan') {
  mkdirSync(join(dir, 'tests/data'));
  writeFileSync(join(dir, `${folder}Rule.php`), phpRule);
  writeFileSync(join(dir, `tests/${folder}RuleTest.php`), phpTest);
  writeFileSync(join(dir, 'tests/data/bad.php'), '<?php\n\n// TODO: code that the rule reports.\n');
} else {
  // The parity test runs the rule in ESLint and oxlint on the files in tests/fixtures.
  mkdirSync(join(dir, 'tests/fixtures'));
  writeFileSync(join(dir, `${id}.ts`), jsRule);
  writeFileSync(join(dir, `tests/${id}.test.ts`), jsTest);
}

process.stdout.write(`Created rules/${folder}. Replace each TODO, then run pnpm test and composer test.\n`);
