export const layerLabels: Record<string, string> = {
  frontend: 'Frontend',
  backend: 'Backend',
  'cross-boundary': 'Cross-boundary',
};

export const concernLabels: Record<string, string> = {
  architecture: 'Architecture',
  ui: 'UI',
  security: 'Security',
  testing: 'Testing',
};

export const engineLabels: Record<string, string> = {
  phpstan: 'PHPStan',
  js: 'ESLint or oxlint',
};

export function ruleCount(count: number): string {
  return count === 1 ? '1 rule' : `${count} rules`;
}

/** The heading of the rule list, on the index and behind the overlay of a rule URL. */
export const indexHeading = {
  h1: 'Enforce your conventions',
  intro:
    'Stop leaving the same review comment twice. Pick lint rules for Laravel, Inertia and React, and every error tells your coding agent how to fix it your way.',
};
