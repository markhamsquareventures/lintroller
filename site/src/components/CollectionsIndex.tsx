import type { RuleItem } from '../lib/browse.ts';
import { collectionPath, type CollectionItem } from '../lib/collections.ts';
import { ruleCount } from '../lib/labels.ts';
import { SetButton, useCart } from './CollectionParts.tsx';
import { SectionTabs } from './SectionTabs.tsx';
import { SiteHeader } from './SiteHeader.tsx';

export default function CollectionsIndex({ collections, rules, known }: { collections: CollectionItem[]; rules: RuleItem[]; known: string[] }) {
  const cart = useCart(known);

  return (
    <>
      <SiteHeader rules={rules} cart={cart} />
      <div className="mx-auto grid max-w-6xl justify-items-center gap-4 px-4 pt-12 pb-8 sm:pt-20 lg:px-14">
        <div className="grid max-w-md justify-items-center gap-2 text-center">
          <h1 className="text-lg tracking-[-0.45px]">Collections</h1>
          <p className="text-muted">Sets of rules that work well together. Add a set to your selections, then change it as you like.</p>
        </div>
        <SectionTabs current="collections" />
      </div>
      <main className="mx-auto max-w-6xl px-4 pb-24 lg:px-14">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((collection) => (
            <li key={collection.id} className="fade-up grid content-between justify-items-start gap-6 rounded-sm border border-line bg-raised p-4">
              <div className="grid gap-1">
                <h2 className="text-sm">
                  <a href={collectionPath(collection.id)} className="underline decoration-transparent underline-offset-2 hover:decoration-ink/30">
                    {collection.title}
                  </a>
                </h2>
                <p className="text-muted">
                  By {collection.author} · {ruleCount(collection.rules.length)}
                </p>
              </div>
              <SetButton ids={collection.rules} cart={cart} label={collection.title} />
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
