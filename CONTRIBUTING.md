# Contributing

Lint Roller lists lint rules for Laravel, Inertia and React apps. A rule tells a coding agent why the rule exists and what to do instead. You can add a rule or a collection with a pull request.

## Set up

```sh
pnpm install
composer install
pnpm test        # JS tests, folder checks, the checkout end-to-end test
composer test    # PHP rule tests
pnpm check       # type check of the site
pnpm dev         # the site at http://localhost:4321
```

Node 22.18 or later and PHP 8.5 or later are necessary.

## Add a rule

A rule must be original. It must not do the same check as a rule in ESLint core, typescript-eslint, eslint-plugin-react, PHPStan or Larastan. Search those rule lists before you start.

1. Make the stubs:

   ```sh
   pnpm new-rule <id> --engine phpstan   # or --engine js
   ```

   The id is kebab-case and permanent. The command makes `rules/<PascalCaseId>/` with `rule.md`, the rule file and the tests. The build and the tests fail until you replace each TODO.

2. Write the tests and the fixtures first.
   - PHPStan: `rules/<Name>/tests/<Name>RuleTest.php` and fixture files in `rules/<Name>/tests/data/`. A fixture file must not end in `Test.php`. A class that a fixture uses must be autoloaded, for example from `tests/Fixtures/app`.
   - JS: `rules/<Name>/tests/<id>.test.ts` with ESLint `RuleTester`, and sample files in `rules/<Name>/tests/fixtures/`. The parity test runs the rule in ESLint and in oxlint on these files, and the two must report the same errors.

3. Write the rule.
   - The error message says what to do instead. PHPStan rules add a tip that links to `https://lintroller.ai/rules/<id>`. JS rules set `meta.docs.url` to the same link.
   - A PHPStan rule that has options takes them as constructor arguments with the same names as the options in `rule.md`.
   - A JS rule is TypeScript with erasable syntax only (no `enum`, no `namespace`), so Node loads it without a build step.

4. Fill in `rule.md`. The frontmatter schema is in `site/src/rule-schema.ts`. The body has the sections Why, Do instead, Bad example and Good example. The `snippet` lines come from the two examples.

5. Run `pnpm build`, `pnpm test` and `composer test`.

### Helpers

Shared code lives in `helpers/phpstan/` and `helpers/eslint/`. Helpers are additive only. You can add a helper or a new function. Do not change what an existing function does, because rules in other projects depend on it. A new key in `lint-rules.json` needs a line in `helperLayoutKeys` in `site/src/lib/checkout.ts`.

### Retire a rule

Do not delete a rule or reuse its id. Set `status: deprecated` and `replaced_by: <new id>` in its `rule.md`. A collection that lists the old rule must also list the new one, or `pnpm test` fails.

## Add a collection

A collection is a set of rules that work well together. Add `collections/<id>.md`:

```md
---
id: my-set
title: My set
author: your-github-login
rules:
  - model-writes-in-models
  - inertia-max-props
options:
  inertia-max-props:
    maxProps: 4
---

Explain in a few sentences why these rules go together.
```

- `author` is your GitHub login. A collection does not use the name of another person or company without their consent.
- `options` is optional. It sets option values for rules in the collection.
- `pnpm test` checks the rule ids, the option names and values, and the deprecated rules.

## Pull requests

Fill in the checklist in the pull request template. CI runs the build, the type check, the JS tests and the PHP tests. Each pull request gets a Netlify deploy preview.

## License

By contributing, you agree that your work is under the MIT license of this repo.
