/** The short text that a rule fact shows in its popover. `tests/site/fact-notes.test.ts` checks that each value has one. */
export const factNotes: Record<'layer' | 'concern' | 'engine' | 'status' | 'helper', Record<string, string>> = {
  layer: {
    frontend: 'The rule checks the React side of the app: pages, components and the other code in resources/js.',
    backend: 'The rule checks the Laravel side of the app: models, controllers and the other PHP code in app/.',
    'cross-boundary': 'The rule checks where Laravel hands data to React, such as the props that a controller sends to an Inertia page.',
  },
  concern: {
    architecture: 'Where code lives, and which part of the app owns a job.',
    ui: 'How pages and components look and behave for the people who use the app.',
    security: 'Code that can leak data, or let someone do what they should not.',
    testing: 'How the tests of the app are written, and what they cover.',
  },
  engine: {
    phpstan: 'The rule runs in PHPStan, which reads your PHP code and finds problems without running it.',
    js: 'The rule runs in ESLint or oxlint, the linters for JavaScript and TypeScript. The same rule file works in both.',
  },
  status: {
    active: 'The rule is maintained, and its id stays the same, so your config keeps working.',
    deprecated: 'The rule is retired. Switch to the rule that replaces it.',
  },
  helper: {
    Eloquent: 'Tells whether a value is an Eloquent model or a database query.',
    InertiaRender: 'Finds an Inertia page render and the props that it sends.',
    ProjectLayout: 'Reads lint-rules.json, so the rule finds your models folder.',
    'project-layout': 'Reads lint-rules.json, so the rule finds your Inertia pages folder.',
  },
};
