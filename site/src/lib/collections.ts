import { withCart } from './cart.ts';
import { choicesSearch, defaultChoices, type OptionValue, type RuleMeta } from './checkout.ts';

/** What the browser needs of a collection. The body ships only on its own page. */
export type CollectionItem = {
  id: string;
  title: string;
  author: string;
  rules: string[];
  options: Record<string, Record<string, OptionValue>>;
};

export function collectionPath(id: string): string {
  return `/collections/${id}/`;
}

/** The build page with the rules and the option values of the collection. */
export function collectionConfigHref(collection: CollectionItem, metas: RuleMeta[]): string {
  return `/build/${choicesSearch(withCart('', collection.rules), { ...defaultChoices, options: collection.options }, metas)}`;
}

export function collectionsWithRule<T extends { rules: string[] }>(collections: T[], id: string): T[] {
  return collections.filter((collection) => collection.rules.includes(id));
}
