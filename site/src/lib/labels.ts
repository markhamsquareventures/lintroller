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
export const repoUrl = 'https://github.com/markhamsquareventures/lintroller';
export const contributingUrl = `${repoUrl}/blob/main/CONTRIBUTING.md`;

export const indexHeading = {
  h1: 'Enforce your conventions',
  intro:
    "Get lint rules that tell your coding agents what they're doing wrong and how to fix it, so you don't have to keep repeating yourself.",
};
