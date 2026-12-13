import { toSearch } from './search-params.ts';

export type OptionValue = number | string | boolean;
export type RuleOption = { name: string; type: 'integer' | 'string' | 'boolean'; default: OptionValue; description: string };
export type RuleMeta = { id: string; title: string; engine: 'phpstan' | 'js'; helpers: string[]; options: RuleOption[] };
export type SourceFile = { path: string; content: string };
/** `files` and `helperFiles` paths are relative to the repo root, for example `rules/InertiaMaxProps/InertiaMaxPropsRule.php`. */
export type RuleSource = RuleMeta & { files: SourceFile[]; helperFiles: SourceFile[] };

export type Linter = 'eslint' | 'oxlint';
export type LayoutKey = 'models' | 'controllers' | 'actions' | 'gateways' | 'pages';
export type Choices = {
  linter: Linter;
  options: Record<string, Record<string, OptionValue>>;
  layout: Partial<Record<LayoutKey, string>>;
};

export type OutFile = SourceFile & { lang: string };
/** `names` are the files that the tool reads, in its order. `add` goes into the one that the project has. `create` is the whole `file` for a project that has none. */
export type Edit = { file: string; names: string[]; lang: string; add: string; where?: string; create?: string; note?: string; then?: string };
/** `note` is a condition that the user or the agent must check before running the command. */
export type Command = { label: string; command: string; note?: string };
export type Checkout = { install: Command[]; edits: Edit[]; files: OutFile[]; run: Command[]; prompt: string };

export const defaultChoices: Choices = { linter: 'eslint', options: {}, layout: {} };

export const layoutDefaults: Record<LayoutKey, string> = {
  models: 'app/Models',
  controllers: 'app/Http/Controllers',
  actions: 'app/Actions',
  gateways: 'app/Gateways',
  pages: 'resources/js/pages',
};

// The keys that each layout helper reads from lint-rules.json. A new key in a helper needs a line here.
const helperLayoutKeys: Record<string, LayoutKey[]> = { ProjectLayout: ['models', 'controllers', 'actions', 'gateways'], 'project-layout': ['pages'] };

const folder = 'lint-rules';
const pluginName = 'lintroller';
const scriptName = 'lint:rules';

const pathPattern = /^[A-Za-z0-9_-]+(\/[A-Za-z0-9_-]+)*$/;
// No @: NEON reads a leading @ as a service reference.
const stringPattern = /^[A-Za-z0-9_\-./ ]{1,100}$/;

export function layoutKeysFor(rules: RuleMeta[]): LayoutKey[] {
  const keys = new Set(rules.flatMap((rule) => rule.helpers.flatMap((helper) => helperLayoutKeys[helper] ?? [])));

  return (Object.keys(layoutDefaults) as LayoutKey[]).filter((key) => keys.has(key));
}

export function optionValue(choices: Choices, rule: RuleMeta, option: RuleOption): OptionValue {
  return choices.options[rule.id]?.[option.name] ?? option.default;
}

export function layoutValue(choices: Choices, key: LayoutKey): string {
  return choices.layout[key] ?? layoutDefaults[key];
}

/** Returns null for a value that the option type does not allow. The values go into config files and a prompt, so the check is strict. */
export function parseOptionValue(option: RuleOption, raw: string): OptionValue | null {
  if (option.type === 'integer') {
    return /^\d{1,9}$/.test(raw) ? Number(raw) : null;
  }

  if (option.type === 'boolean') {
    return raw === 'true' ? true : raw === 'false' ? false : null;
  }

  return stringPattern.test(raw) ? raw : null;
}

/** The same limits as parseOptionValue, for a value that is already typed, such as one from a collection file. */
export function isOptionValue(option: RuleOption, value: unknown): value is OptionValue {
  if (option.type === 'integer') {
    return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < 1e9;
  }

  if (option.type === 'boolean') {
    return typeof value === 'boolean';
  }

  return typeof value === 'string' && stringPattern.test(value);
}

export function isLayoutPath(value: string): boolean {
  return pathPattern.test(value);
}

export function parseChoices(search: string, rules: RuleMeta[]): Choices {
  const params = new URLSearchParams(search);
  const choices: Choices = { linter: params.get('linter') === 'oxlint' ? 'oxlint' : 'eslint', options: {}, layout: {} };

  for (const entry of (params.get('opt') ?? '').split(',').filter(Boolean)) {
    const match = entry.match(/^([a-z0-9-]+)\.([A-Za-z0-9_]+):(.*)$/);
    const rule = match && rules.find((item) => item.id === match[1]);
    const option = rule && rule.options.find((item) => item.name === match[2]);
    const value = option ? parseOptionValue(option, match![3]) : null;

    if (rule && option && value !== null) {
      choices.options[rule.id] = { ...choices.options[rule.id], [option.name]: value };
    }
  }

  for (const key of Object.keys(layoutDefaults) as LayoutKey[]) {
    const value = params.get(key);

    if (value !== null && isLayoutPath(value)) {
      choices.layout[key] = value;
    }
  }

  return choices;
}

/** Writes the choices that differ from the defaults into the query string and keeps the other params, such as the cart. */
export function choicesSearch(search: string, choices: Choices, rules: RuleMeta[]): string {
  const params = new URLSearchParams(search);
  const options = rules.flatMap((rule) =>
    rule.options
      .filter((option) => optionValue(choices, rule, option) !== option.default)
      .map((option) => `${rule.id}.${option.name}:${optionValue(choices, rule, option)}`),
  );

  for (const key of ['linter', 'opt', ...Object.keys(layoutDefaults)]) {
    params.delete(key);
  }

  if (choices.linter !== 'eslint') {
    params.set('linter', choices.linter);
  }

  if (options.length > 0) {
    params.set('opt', options.join(','));
  }

  for (const key of Object.keys(layoutDefaults) as LayoutKey[]) {
    if (layoutValue(choices, key) !== layoutDefaults[key]) {
      params.set(key, layoutValue(choices, key));
    }
  }

  return toSearch(params);
}

function pascalCase(id: string): string {
  return id.replace(/(^|-)([a-z0-9])/g, (_match, _dash, letter: string) => letter.toUpperCase());
}

function camelCase(id: string): string {
  return id.replace(/-([a-z0-9])/g, (_match, letter: string) => letter.toUpperCase());
}

function langOf(path: string): string {
  return path.split('.').pop() ?? 'text';
}

// NEON accepts JSON strings, so JSON.stringify quotes a string value safely.
function neonValue(value: OptionValue): string {
  return typeof value === 'string' ? JSON.stringify(value) : String(value);
}

function phpstanConfig(rules: RuleSource[], choices: Choices): string {
  const lines = ['services:'];

  if (rules.some((rule) => rule.helpers.includes('ProjectLayout'))) {
    lines.push('    -', '        class: LintRoller\\Helpers\\ProjectLayout', '        arguments:', '            root: %currentWorkingDirectory%');
  }

  for (const rule of rules) {
    const name = pascalCase(rule.id);

    lines.push('    -', `        class: LintRoller\\Rules\\${name}\\${name}Rule`);

    if (rule.options.length > 0) {
      lines.push('        arguments:', ...rule.options.map((option) => `            ${option.name}: ${neonValue(optionValue(choices, rule, option))}`));
    }

    lines.push('        tags:', '            - phpstan.rules.rule');
  }

  return `${lines.join('\n')}\n`;
}

function jsRuleSetting(rule: RuleSource, choices: Choices): unknown {
  if (rule.options.length === 0) {
    return 'error';
  }

  return ['error', Object.fromEntries(rule.options.map((option) => [option.name, optionValue(choices, rule, option)]))];
}

function pluginFile(rules: RuleSource[]): string {
  const imports = rules.map((rule) => `import ${camelCase(rule.id)} from './rules/${pascalCase(rule.id)}/${rule.id}.ts';`);
  const entries = rules.map((rule) => `    '${rule.id}': ${camelCase(rule.id)},`);

  return `${imports.join('\n')}\n\nexport default {\n  meta: { name: '${pluginName}' },\n  rules: {\n${entries.join('\n')}\n  },\n};\n`;
}

function eslintFile(rules: RuleSource[], choices: Choices): string {
  const settings = rules.map((rule) => `      '${pluginName}/${rule.id}': ${JSON.stringify(jsRuleSetting(rule, choices)).replaceAll('"', "'")},`);

  return `import ${pluginName} from './plugin.js';\n\nexport default [\n  {\n    files: ['**/*.{js,jsx,ts,tsx}'],\n    plugins: { ${pluginName} },\n    rules: {\n${settings.join('\n')}\n    },\n  },\n];\n`;
}

function oxlintFile(rules: RuleSource[], choices: Choices): string {
  const config = {
    jsPlugins: ['./plugin.js'],
    rules: Object.fromEntries(rules.map((rule) => [`${pluginName}/${rule.id}`, jsRuleSetting(rule, choices)])),
  };

  return `${JSON.stringify(config, null, 2)}\n`;
}

function layoutFile(rules: RuleSource[], choices: Choices): string | null {
  const changed = layoutKeysFor(rules).filter((key) => layoutValue(choices, key) !== layoutDefaults[key]);

  return changed.length > 0 ? `${JSON.stringify(Object.fromEntries(changed.map((key) => [key, layoutValue(choices, key)])), null, 2)}\n` : null;
}

function files(rules: RuleSource[], choices: Choices): OutFile[] {
  const php = rules.filter((rule) => rule.engine === 'phpstan');
  const js = rules.filter((rule) => rule.engine === 'js');
  const helpers = new Map(rules.flatMap((rule) => rule.helperFiles).map((helper) => [helper.path, helper]));
  const out: SourceFile[] = [...rules.flatMap((rule) => rule.files), ...helpers.values()].map((item) => ({
    path: `${folder}/${item.path}`,
    content: item.content,
  }));

  if (php.length > 0) {
    out.push({ path: `${folder}/phpstan.neon`, content: phpstanConfig(php, choices) });
  }

  if (js.length > 0) {
    // The rule files are ES modules. This file makes Node load them as modules whatever the project's package.json says.
    out.push({ path: `${folder}/package.json`, content: `${JSON.stringify({ type: 'module' }, null, 2)}\n` });
    out.push({ path: `${folder}/plugin.js`, content: pluginFile(js) });
    out.push(
      choices.linter === 'eslint'
        ? { path: `${folder}/eslint.js`, content: eslintFile(js, choices) }
        : { path: `${folder}/oxlint.json`, content: oxlintFile(js, choices) },
    );
  }

  const layout = layoutFile(rules, choices);

  if (layout) {
    out.push({ path: 'lint-rules.json', content: layout });
  }

  return out.map((item) => ({ ...item, lang: langOf(item.path) }));
}

function edits(rules: RuleSource[], choices: Choices): Edit[] {
  const out: Edit[] = [];

  if (rules.some((rule) => rule.engine === 'phpstan')) {
    out.push({
      file: 'composer.json',
      names: ['composer.json'],
      lang: 'json',
      where: '"autoload-dev" > "psr-4"',
      add: `"LintRoller\\\\Rules\\\\": "${folder}/rules/",\n"LintRoller\\\\Helpers\\\\": "${folder}/helpers/phpstan/"`,
      then: 'composer dump-autoload',
    });
    out.push({
      file: 'phpstan.neon',
      names: ['phpstan.neon', 'phpstan.neon.dist', 'phpstan.dist.neon'],
      lang: 'neon',
      add: `includes:\n    - ${folder}/phpstan.neon`,
      create: `includes:\n    - vendor/larastan/larastan/extension.neon\n    - ${folder}/phpstan.neon\n\nparameters:\n    paths:\n        - app/\n    level: 5\n`,
    });
  }

  if (rules.some((rule) => rule.engine === 'js')) {
    out.push(
      choices.linter === 'eslint'
        ? {
            file: 'eslint.config.js',
            names: ['js', 'mjs', 'cjs', 'ts', 'mts', 'cts'].map((extension) => `eslint.config.${extension}`),
            lang: 'js',
            add: `import ${pluginName} from './${folder}/eslint.js';\n\nexport default [\n  // The configs that the file has now\n  ...${pluginName},\n];`,
            create: `import { defineConfig, globalIgnores } from 'eslint/config';\nimport tseslint from 'typescript-eslint';\nimport ${pluginName} from './${folder}/eslint.js';\n\nexport default defineConfig(globalIgnores(['vendor', 'public', 'bootstrap/ssr']), tseslint.configs.base, ...${pluginName});\n`,
          }
        : {
            file: '.oxlintrc.json',
            names: ['.oxlintrc.json', '.oxlintrc.jsonc', 'oxlint.config.ts', 'oxlint.config.mts'],
            lang: 'json',
            add: `"extends": ["./${folder}/oxlint.json"]`,
            note: `In oxlint.config.ts or oxlint.config.mts, add './${folder}/plugin.js' to jsPlugins and add the rules from ${folder}/oxlint.json to rules.`,
            create: `${JSON.stringify({ extends: [`./${folder}/oxlint.json`] }, null, 2)}\n`,
          },
    );
  }

  // npm puts node_modules/.bin on the PATH of a script, but not vendor/bin.
  const checks = [
    ...(rules.some((rule) => rule.engine === 'phpstan') ? ['vendor/bin/phpstan analyse'] : []),
    ...(rules.some((rule) => rule.engine === 'js') ? [choices.linter === 'eslint' ? 'eslint .' : 'oxlint'] : []),
  ];

  out.push({ file: 'package.json', names: ['package.json'], lang: 'json', where: '"scripts"', add: `"${scriptName}": "${checks.join(' && ')}"` });

  return out;
}

function install(rules: RuleSource[], choices: Choices): Command[] {
  const out: Command[] = [];

  if (rules.some((rule) => rule.engine === 'phpstan')) {
    out.push({ label: 'PHPStan with Larastan', command: 'composer require --dev "larastan/larastan:^3.0"' });
  }

  if (rules.some((rule) => rule.engine === 'js')) {
    out.push(
      choices.linter === 'eslint'
        ? {
            label: 'ESLint with the TypeScript parser',
            command: 'npm install --save-dev eslint typescript-eslint',
            // typescript-eslint 8 accepts TypeScript below 6.1. npm installs 6.0 as the peer when the project has no TypeScript, and stops with ERESOLVE when it has 7.
            note: 'If npm stops with an ERESOLVE error because the project has TypeScript 7, run this command instead: npm install --save-dev eslint typescript-eslint typescript@npm:@typescript/typescript6 @typescript/native@npm:typescript@^7.0.2. typescript-eslint does not run on TypeScript 7 yet. The command gives it the TypeScript 6 API and keeps tsc on TypeScript 7.',
          }
        : { label: 'oxlint', command: 'npm install --save-dev oxlint' },
    );
  }

  return out;
}

function run(): Command[] {
  return [{ label: 'All checks', command: `npm run ${scriptName}` }];
}

/** "a", "a or b", "a, b or c". */
export function orList(items: string[]): string {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} or ${items.at(-1)}`;
}

function fence(lang: string, content: string): string {
  // A fence longer than any backtick run in the content keeps the block whole.
  const longest = Math.max(2, ...(content.match(/`+/g) ?? []).map((run) => run.length));
  const marks = '`'.repeat(longest + 1);

  return `${marks}${lang}\n${content.trimEnd()}\n${marks}`;
}

function prompt(result: Omit<Checkout, 'prompt'>, rules: RuleSource[]): string {
  const sections: string[] = [];
  let step = 0;
  const heading = (text: string) => `## ${++step}. ${text}`;

  sections.push(
    `Set up these Lint Roller lint rules in this Laravel project: ${rules.map((rule) => rule.id).join(', ')}.`,
    'Do the steps in order. Use the file contents exactly as they are here. Do not change application code in this task.',
  );

  if (result.install.length > 0) {
    sections.push(
      heading('Install the tools'),
      'Run these commands in the project root. If the project already has a tool, skip its command.',
      fence('sh', result.install.map((item) => item.command).join('\n')),
      ...result.install.flatMap((item) => (item.note ? [item.note] : [])),
    );
  }

  sections.push(
    heading('Create the files'),
    `Create each file at its path from the project root. If a file exists, replace it.`,
    ...result.files.map((item) => `### ${item.path}\n\n${fence(item.lang, item.content)}`),
  );

  for (const edit of result.edits) {
    const lines = [heading(`Edit ${edit.file}`)];

    if (edit.where) {
      lines.push(`Add these lines to ${edit.where} in ${edit.file}. Keep the lines that are there.`, fence(edit.lang, edit.add));
    } else {
      lines.push(`If the project has ${orList(edit.names)}, merge this into that file. Keep the configuration that is there.`, fence(edit.lang, edit.add));
    }

    if (edit.note) {
      lines.push(edit.note);
    }

    if (edit.create) {
      lines.push(`If the project has none of these files, create ${edit.file} with this content:`, fence(edit.lang, edit.create));
    }

    if (edit.then) {
      lines.push('Then run this command:', fence('sh', edit.then));
    }

    sections.push(lines.join('\n\n'));
  }

  sections.push(
    heading('Run the checks'),
    fence('sh', result.run.map((item) => item.command).join('\n')),
    [
      'The rules can report errors in the code that exists. Do not fix these errors, and do not turn off the rules. Show the errors to the user.',
      ...(rules.some((rule) => rule.engine === 'js') ? ['A JS rule needs Node 22.18 or later.'] : []),
      'If a command fails for a different reason, show the error to the user.',
    ].join(' '),
  );

  return `${sections.join('\n\n')}\n`;
}

export function checkout(rules: RuleSource[], choices: Choices): Checkout {
  const result = {
    install: install(rules, choices),
    edits: edits(rules, choices),
    files: files(rules, choices),
    run: run(),
  };

  return { ...result, prompt: prompt(result, rules) };
}
