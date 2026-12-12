## What this changes

<!-- One or two sentences. For a new rule, give the rule id and what it reports. -->

## Checklist

- [ ] A new rule does not do the same check as a rule in ESLint core, typescript-eslint, eslint-plugin-react, PHPStan or Larastan. I searched their rule lists.
- [ ] The error message says what to do instead and links to `https://lintroller.ai/rules/<id>`.
- [ ] The tests and fixtures came first, and they cover a case that the rule must not report.
- [ ] No existing helper function changed what it does. New helper code is additive only.
- [ ] A deprecated rule sets `replaced_by`, and no rule id is reused.
- [ ] A new collection uses my own GitHub login as `author`, and it does not use the name of another person or company without consent.
- [ ] `pnpm build`, `pnpm test`, `pnpm check` and `composer test` pass.
