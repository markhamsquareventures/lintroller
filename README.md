# Lint Roller

Lint Roller is a static site where you select PHPStan and ESLint rules for Laravel, Inertia and React apps and copy the setup into your project.

## Run

Use Node 26 (see `.nvmrc`), pnpm 12 and PHP 8.5 or later.

```sh
pnpm install
composer install

pnpm dev          # start the site at http://localhost:4321
pnpm build        # build the static site into site/dist
pnpm test         # run the JS tests (Vitest); needs composer install, because the checkout test runs PHPStan
pnpm check        # type-check the site (astro check)
composer test     # run the PHP tests (Pest)

pnpm new-rule no-set-interval --engine js        # make the stubs for a JS rule
pnpm new-rule no-traits-in-controllers --engine phpstan
```

## Rules

Each rule has a folder in `rules/`. The folder name is the PascalCase form of the rule id. The folder holds `rule.md` (frontmatter and docs), the rule code and its tests. The frontmatter schema is in `site/src/rule-schema.ts`. `pnpm build` and `pnpm test` fail on a rule that does not match it.

A JS rule also needs sample files in `tests/fixtures/`. `pnpm test` runs the rule on them in ESLint and in oxlint and fails when the two report different errors.

Helpers read `lint-rules.json` at the root of the project that they check. Without the file, they use the Laravel paths `app/Models` and `resources/js/pages`.
