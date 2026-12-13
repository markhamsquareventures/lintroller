# CLAUDE.md

Lint Roller is a static site (Astro) that lists PHPStan and ESLint rules for Laravel, Inertia and React apps. The plan of record is Solo scratchpad 428 in project 37. Each milestone has one Solo todo, tagged `m0` to `m6`. The README gives the run commands.

## Layout

- `rules/<PascalCaseId>/` holds one rule: `rule.md`, the rule code, and `tests/`. The folder name is the PascalCase form of the kebab-case id in `rule.md`.
- `site/src/rule-schema.ts` is the one schema for `rule.md` frontmatter. `site/src/content.config.ts` and `scripts/rule-folders.ts` both use it.
- `helpers/phpstan/` and `helpers/eslint/` hold the shared helpers. Helpers are additive only. Do not change the behavior of a helper function that exists.
- `collections/<id>.md` holds one collection. `site/src/collection-schema.ts` is its schema. `scripts/collection-files.ts` checks the rule ids, the option values, and that a collection lists the replacement of each deprecated rule (`pnpm test`).
- `site/src/lib/checkout.ts` makes all checkout output (files, config edits, commands, setup prompt) from the rule sources. The `/build` page, the setup prompt and `tests/checkout-e2e.test.ts` use it. A layout key that a new helper reads needs a line in `helperLayoutKeys`.
- `tests/` holds the helper tests, the rule-folder checks, the scaffold tests, the ESLint and oxlint parity test, and the shared fixture models (`tests/Fixtures/app`, namespace `App\`).

## Make a rule

1. Run `pnpm new-rule <id> --engine phpstan|js`. The stubs fail the build and the tests until you replace each TODO.
2. Write the tests and fixtures before the rule code.
3. Run `pnpm build`, `pnpm test` and `composer test`.

## Traps

- PHPStan sends a `?->` call to rules as a `MethodCall` too. Handle `MethodCall` only, or the rule reports a nullsafe call twice.
- A PHP fixture file must not end in `Test.php`, or PHPUnit loads it as a test.
- A class that a PHP fixture uses must be autoloaded (for example from `tests/Fixtures/app`). PHPStan does not resolve a class that only the analysed fixture file defines.
- Larastan needs a Laravel app. Orchestra Testbench gives it one, and `tests/bootstrap.php` boots it before the first test.
- `tests/setup.ts` wires ESLint `RuleTester` to Vitest. Without it, a failure fails the whole file with no named test.
- A JS rule is TypeScript with erasable syntax only (no `enum`, no `namespace`). Node 22.18 and later load it without a build step, in ESLint and in oxlint.
- A JS rule needs fixtures in `tests/fixtures/`. The parity test fails when the rule reports nothing on them.
- On a cold cache, Pest shows "1 warning" from PHPStan's `DirectoryWalker`. PHPStan silences that call itself, and the tests still pass.
- `composer test` runs Pest with the first `php` on the PATH.
- `tests/checkout-e2e.test.ts` writes the checkout output into a temp project and runs PHPStan, ESLint and oxlint on it. A rule constructor argument must have the same name as its `rule.md` option, because the generated `phpstan.neon` passes options by name.
- typescript-eslint 8 does not load with TypeScript 7. The repo installs `typescript` as `npm:@typescript/typescript6`, and the checkout install command does the same. Do not upgrade `typescript` to 7 until typescript-eslint supports it.
