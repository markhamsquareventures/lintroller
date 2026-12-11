import { existsSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';

export type ProjectLayout = { pages: string };

const defaults: ProjectLayout = { pages: 'resources/js/pages' };

/** Reads lint-rules.json at the project root. A key that the file does not set keeps its Laravel default. */
export function readProjectLayout(root: string): ProjectLayout {
  const file = join(root, 'lint-rules.json');

  if (!existsSync(file)) {
    return defaults;
  }

  let settings: Record<string, unknown>;

  try {
    settings = JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    throw new Error(`${file} is not valid JSON.`);
  }

  const pages = typeof settings.pages === 'string' ? settings.pages.replace(/^\/+|\/+$/g, '') : defaults.pages;

  return { pages };
}

export function isPageFile(filename: string, root: string): boolean {
  return filename.startsWith(join(root, readProjectLayout(root).pages) + sep);
}
