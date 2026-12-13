import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { readRuleMd, ruleFolders } from '../../scripts/rule-folders.ts';
import { ruleSchema } from '../../site/src/rule-schema.ts';
import {
  checkout,
  choicesSearch,
  defaultChoices,
  layoutKeysFor,
  parseChoices,
  type Choices,
  type RuleMeta,
} from '../../site/src/lib/checkout.ts';
import { readRuleSource } from '../../site/src/lib/checkout-source.ts';

const root = join(import.meta.dirname, '../..');
const metas: RuleMeta[] = ruleFolders().map((dir) => {
  const rule = ruleSchema.parse(readRuleMd(dir).frontmatter);

  return { id: rule.id, title: rule.title, engine: rule.engine, helpers: rule.helpers, options: rule.options };
});
const meta = (id: string) => metas.find((rule) => rule.id === id)!;
const source = (...ids: string[]) => ids.map((id) => readRuleSource(root, meta(id)));
const all = ['model-writes-in-models', 'inertia-max-props', 'no-fetch-in-pages'];
const paths = (choices: Choices = defaultChoices, ids = all) => checkout(source(...ids), choices).files.map((file) => file.path);
const file = (path: string, choices: Choices = defaultChoices, ids = all) =>
  checkout(source(...ids), choices).files.find((item) => item.path === path)?.content;

describe('checkout files', () => {
  test('copies rule code and helpers into lint-rules/ and leaves out rule.md and tests', () => {
    expect(paths()).toEqual([
      'lint-rules/rules/ModelWritesInModels/ModelWritesInModelsRule.php',
      'lint-rules/rules/InertiaMaxProps/InertiaMaxPropsRule.php',
      'lint-rules/rules/NoFetchInPages/no-fetch-in-pages.ts',
      'lint-rules/helpers/phpstan/ProjectLayout.php',
      'lint-rules/helpers/phpstan/Eloquent.php',
      'lint-rules/helpers/phpstan/InertiaRender.php',
      'lint-rules/helpers/eslint/project-layout.ts',
      'lint-rules/phpstan.neon',
      'lint-rules/package.json',
      'lint-rules/plugin.js',
      'lint-rules/eslint.js',
    ]);
  });

  test('copies the file contents unchanged', () => {
    const rule = readRuleSource(root, meta('no-fetch-in-pages'));

    expect(file('lint-rules/rules/NoFetchInPages/no-fetch-in-pages.ts')).toBe(rule.files[0].content);
  });

  test('a PHPStan-only cart gets no JS files', () => {
    expect(paths(defaultChoices, ['inertia-max-props'])).toEqual([
      'lint-rules/rules/InertiaMaxProps/InertiaMaxPropsRule.php',
      'lint-rules/helpers/phpstan/InertiaRender.php',
      'lint-rules/phpstan.neon',
    ]);
  });

  test('a JS-only cart gets no PHPStan files', () => {
    expect(paths(defaultChoices, ['no-fetch-in-pages'])).not.toContain('lint-rules/phpstan.neon');
  });

  test('oxlint gets an oxlint config in place of the ESLint config', () => {
    const choices = { ...defaultChoices, linter: 'oxlint' as const };

    expect(paths(choices)).toContain('lint-rules/oxlint.json');
    expect(paths(choices)).not.toContain('lint-rules/eslint.js');
    expect(JSON.parse(file('lint-rules/oxlint.json', choices)!)).toEqual({
      jsPlugins: ['./plugin.js'],
      rules: { 'lintroller/no-fetch-in-pages': 'error' },
    });
  });

  test('the plugin file imports each JS rule', () => {
    expect(file('lint-rules/plugin.js')).toContain(
      "import noFetchInPages from './rules/NoFetchInPages/no-fetch-in-pages.ts';",
    );
    expect(file('lint-rules/plugin.js')).toContain("'no-fetch-in-pages': noFetchInPages,");
  });

  test('the ESLint config turns on each JS rule', () => {
    expect(file('lint-rules/eslint.js')).toContain("'lintroller/no-fetch-in-pages': 'error',");
  });

  test('a helper that two rules share is copied once', () => {
    const rules = source('inertia-max-props');
    const twin = { ...rules[0], id: 'inertia-twin' };

    expect(checkout([...rules, twin], defaultChoices).files.filter((item) => item.path.endsWith('InertiaRender.php'))).toHaveLength(1);
  });
});

describe('checkout PHPStan config', () => {
  test('registers each rule as a tagged service with its option values', () => {
    const neon = file('lint-rules/phpstan.neon')!;

    expect(neon).toContain('class: LintRoller\\Rules\\InertiaMaxProps\\InertiaMaxPropsRule');
    expect(neon).toContain('maxProps: 5');
    expect(neon).toContain('- phpstan.rules.rule');
  });

  test('gives the project layout helper the project root only when a rule uses it', () => {
    expect(file('lint-rules/phpstan.neon')).toContain('root: %currentWorkingDirectory%');
    expect(file('lint-rules/phpstan.neon', defaultChoices, ['inertia-max-props'])).not.toContain('ProjectLayout');
  });

  test('uses the chosen option value', () => {
    const choices = { ...defaultChoices, options: { 'inertia-max-props': { maxProps: 8 } } };

    expect(file('lint-rules/phpstan.neon', choices)).toContain('maxProps: 8');
  });
});

describe('checkout lint-rules.json', () => {
  test('is left out when every path keeps its default', () => {
    expect(paths()).not.toContain('lint-rules.json');
  });

  test('holds only the paths that differ from the default', () => {
    const choices = { ...defaultChoices, layout: { models: 'app/Domain/Models', pages: 'resources/js/pages' } };

    expect(JSON.parse(file('lint-rules.json', choices)!)).toEqual({ models: 'app/Domain/Models' });
  });

  test('ignores a path that no chosen rule uses', () => {
    const choices = { ...defaultChoices, layout: { pages: 'resources/js/views' } };

    expect(paths(choices, ['inertia-max-props'])).not.toContain('lint-rules.json');
  });

  test('lists the layout keys that the chosen rules use', () => {
    expect(layoutKeysFor(metas)).toEqual(['models', 'controllers', 'actions', 'gateways', 'pages']);
    expect(layoutKeysFor([meta('inertia-max-props')])).toEqual([]);
  });
});

describe('checkout steps', () => {
  test('install commands follow the cart and the linter', () => {
    const commands = (choices: Choices, ids: string[]) => checkout(source(...ids), choices).install.map((item) => item.command);

    expect(commands(defaultChoices, ['inertia-max-props'])).toEqual(['composer require --dev "larastan/larastan:^3.0"']);
    expect(commands(defaultChoices, ['no-fetch-in-pages'])).toEqual(['npm install --save-dev eslint typescript-eslint']);
    expect(commands({ ...defaultChoices, linter: 'oxlint' }, ['no-fetch-in-pages'])).toEqual(['npm install --save-dev oxlint']);
  });

  test('the composer edit maps both namespaces into lint-rules/', () => {
    const edit = checkout(source(...all), defaultChoices).edits.find((item) => item.file === 'composer.json')!;

    expect(edit.add).toContain('"LintRoller\\\\Rules\\\\": "lint-rules/rules/"');
    expect(edit.add).toContain('"LintRoller\\\\Helpers\\\\": "lint-rules/helpers/phpstan/"');
  });

  test('each config edit has a whole file for a project that has none', () => {
    const edits = checkout(source(...all), defaultChoices).edits;

    expect(edits.map((item) => item.file)).toEqual(['composer.json', 'phpstan.neon', 'eslint.config.js', 'package.json']);
    expect(edits.find((item) => item.file === 'phpstan.neon')!.create).toContain('vendor/larastan/larastan/extension.neon');
    expect(edits.find((item) => item.file === 'eslint.config.js')!.create).toContain("import lintroller from './lint-rules/eslint.js';");
  });

  test('each config edit names every file that its tool reads, so a project edits the file it has', () => {
    const names = (choices: Choices, ids: string[]) => Object.fromEntries(checkout(source(...ids), choices).edits.map((item) => [item.file, item.names]));

    expect(names(defaultChoices, all)).toEqual({
      'composer.json': ['composer.json'],
      'phpstan.neon': ['phpstan.neon', 'phpstan.neon.dist', 'phpstan.dist.neon'],
      'eslint.config.js': ['eslint.config.js', 'eslint.config.mjs', 'eslint.config.cjs', 'eslint.config.ts', 'eslint.config.mts', 'eslint.config.cts'],
      'package.json': ['package.json'],
    });
    expect(names({ ...defaultChoices, linter: 'oxlint' }, ['no-fetch-in-pages'])).toEqual({
      '.oxlintrc.json': ['.oxlintrc.json', '.oxlintrc.jsonc', 'oxlint.config.ts', 'oxlint.config.mts'],
      'package.json': ['package.json'],
    });
  });

  test('the prompt creates a config file only when the project has none of its names', () => {
    const prompt = checkout(source(...all), defaultChoices).prompt;

    expect(prompt).toContain('If the project has phpstan.neon, phpstan.neon.dist or phpstan.dist.neon, merge this into that file.');
    expect(prompt).toContain('If the project has none of these files, create phpstan.neon with this content:');
  });

  test('the Node version note shows only for a cart with a JS rule', () => {
    expect(checkout(source(...all), defaultChoices).prompt).toContain('Node 22.18');
    expect(checkout(source('inertia-max-props'), defaultChoices).prompt).not.toContain('Node 22.18');
  });

  test('the ESLint install note gives the TypeScript 7 fallback', () => {
    const [eslint] = checkout(source('no-fetch-in-pages'), defaultChoices).install;

    expect(eslint.note).toContain('npm install --save-dev eslint typescript-eslint typescript@npm:@typescript/typescript6 @typescript/native@npm:typescript@^7.0.2');
  });

  test('oxlint edits .oxlintrc.json', () => {
    const edits = checkout(source('no-fetch-in-pages'), { ...defaultChoices, linter: 'oxlint' }).edits;

    expect(edits.map((item) => item.file)).toEqual(['.oxlintrc.json', 'package.json']);
    expect(JSON.parse(edits[0].create!)).toEqual({ extends: ['./lint-rules/oxlint.json'] });
  });

  test('run commands follow the cart and the linter', () => {
    expect(checkout(source(...all), defaultChoices).run.map((item) => item.command)).toEqual(['npm run lint:rules']);
  });

  test('one package.json script runs every check that the cart needs', () => {
    const script = (choices: Choices, ids: string[]) => checkout(source(...ids), choices).edits.find((item) => item.file === 'package.json')!;

    expect(script(defaultChoices, all).add).toBe('"lint:rules": "vendor/bin/phpstan analyse && eslint ."');
    expect(script(defaultChoices, all).where).toBe('"scripts"');
    expect(script(defaultChoices, ['inertia-max-props']).add).toBe('"lint:rules": "vendor/bin/phpstan analyse"');
    expect(script({ ...defaultChoices, linter: 'oxlint' }, ['no-fetch-in-pages']).add).toBe('"lint:rules": "oxlint"');
  });
});

describe('checkout setup prompt', () => {
  test('holds every command, edit and file, so an agent needs nothing else', () => {
    const result = checkout(source(...all), defaultChoices);

    for (const item of [...result.install, ...result.run]) {
      expect(result.prompt).toContain(item.command);
    }

    for (const item of result.edits) {
      expect(result.prompt).toContain(item.add);
    }

    for (const item of result.files) {
      expect(result.prompt).toContain(item.path);
      expect(result.prompt).toContain(item.content);
    }
  });

  test('tells the agent not to change application code', () => {
    expect(checkout(source(...all), defaultChoices).prompt).toContain('Do not change application code');
  });
});

describe('checkout choices in the URL', () => {
  test('defaults when the URL has no choices', () => {
    expect(parseChoices('?rules=a', metas)).toEqual(defaultChoices);
  });

  test('reads the linter, option values and layout paths', () => {
    const choices = parseChoices('?linter=oxlint&opt=inertia-max-props.maxProps:8&models=app/Domain/Models', metas);

    expect(choices).toEqual({
      linter: 'oxlint',
      options: { 'inertia-max-props': { maxProps: 8 } },
      layout: { models: 'app/Domain/Models' },
    });
  });

  test.each([
    ['an unknown linter', '?linter=biome'],
    ['a value that is not an integer', '?opt=inertia-max-props.maxProps:8;rm'],
    ['a negative integer', '?opt=inertia-max-props.maxProps:-1'],
    ['an unknown option', '?opt=inertia-max-props.nope:3'],
    ['an unknown rule', '?opt=nope.maxProps:3'],
    ['a path with ..', '?models=../secrets'],
    ['an absolute path', '?models=/etc'],
    ['a path with a quote', "?models=app/Mod'els"],
    ['an unknown layout key', '?views=app/Http'],
  ])('ignores %s', (_label, search) => {
    expect(parseChoices(search, metas)).toEqual(defaultChoices);
  });

  test('writes only non-default choices and keeps the other params', () => {
    const choices: Choices = {
      linter: 'oxlint',
      options: { 'inertia-max-props': { maxProps: 5 }, 'model-writes-in-models': {} },
      layout: { models: 'app/Domain/Models', pages: 'resources/js/pages' },
    };

    expect(choicesSearch('?rules=a,b&linter=eslint', choices, metas)).toBe('?rules=a,b&linter=oxlint&models=app%2FDomain%2FModels');
  });

  test('round-trips through the URL', () => {
    const choices: Choices = { linter: 'eslint', options: { 'inertia-max-props': { maxProps: 9 } }, layout: { pages: 'resources/js/views' } };

    expect(parseChoices(choicesSearch('', choices, metas), metas)).toEqual(choices);
  });
});
