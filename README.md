# LintRoller

LintRoller is a static site where you select PHPStan and ESLint rules for Laravel, Inertia and React apps and copy the setup into your project.

## Run

Use Node 26 (see `.nvmrc`), pnpm 12 and PHP 8.6 or later.

```sh
pnpm install
composer install

pnpm dev          # start the site at http://localhost:4321
pnpm build        # build the static site into site/dist
pnpm test         # run the JS tests (Vitest)
composer test     # run the PHP tests (Pest)
```
