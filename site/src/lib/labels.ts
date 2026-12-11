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
