/** The title of the home page in the tab and in search results. The page h1 is separate. */
export const homeTitle = 'Lint Roller · Lint rules for Laravel, Inertia and React';

/** The build writes one share image for each rule and collection, and one for the other pages. */
export function ogImagePath(page?: { kind: 'rules' | 'collections'; id: string }): string {
  return page ? `/og/${page.kind}/${page.id}.png` : '/og/default.png';
}

/** The setup page changes with the rules in its address and is empty without them, so search engines skip it. */
export function inSitemap(url: string): boolean {
  return new URL(url).pathname !== '/build/';
}
