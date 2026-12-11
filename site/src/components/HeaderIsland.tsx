import type { RuleItem } from '../lib/browse.ts';
import { useCart } from './CollectionParts.tsx';
import { SiteHeader } from './SiteHeader.tsx';

/** The site header for a page that has no other island, such as the guide. */
export default function HeaderIsland({ rules }: { rules: RuleItem[] }) {
  return <SiteHeader current="guide" rules={rules} cart={useCart(rules.map((rule) => rule.id))} />;
}
