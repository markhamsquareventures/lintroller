/** What each fact name means. The popover on the name in a rule's facts shows it. */
export const factNotes: Record<'Stack' | 'Concern' | 'Engine' | 'Helpers' | 'Status', string> = {
  Stack:
    'The part of the stack that the rule is about. Laravel rules read your PHP, Inertia rules check how Laravel and your pages talk to each other, and React rules read your JSX.',
  Concern: 'The kind of problem that the rule prevents: architecture (where code lives and what owns a job), UI, security or testing.',
  Engine:
    'The tool that runs the rule. PHPStan checks PHP code. ESLint and oxlint check JavaScript and TypeScript, and one rule file works in both.',
  Helpers:
    'Shared code that more than one rule uses, such as the code that finds your models folder. The setup page copies the helpers that your rules need into your project.',
  Status: 'Whether the rule is still maintained. An active rule keeps its id, so your config keeps working. A deprecated rule names the rule that replaces it.',
};
