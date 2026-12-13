import { useEffect, useRef } from 'react';
import type { RuleItem } from '../lib/browse.ts';
import { writeCartUrl } from '../lib/cart.ts';
import type { RuleMeta } from '../lib/checkout.ts';
import { collectionConfigHref, collectionPath, type CollectionView } from '../lib/collections.ts';
import { contributingUrl, engineLabels, layerLabels, ruleCount } from '../lib/labels.ts';
import { collectionOverlay, rulePath } from '../lib/overlay.ts';
import { SetButton, useCart } from './CollectionParts.tsx';
import { Overlay, openFromClick } from './Overlay.tsx';
import { SiteHeader } from './SiteHeader.tsx';

const openCollection = (id: string) => collectionOverlay.open(id);

export default function CollectionsIndex({
  collections,
  rules,
  metas,
  known,
  opened,
}: {
  collections: CollectionView[];
  rules: RuleItem[];
  metas: RuleMeta[];
  known: string[];
  /** On a collection URL, the collection that the overlay shows over the list. Its title is then the page h1. */
  opened?: string;
}) {
  const cart = useCart(known);
  const shell = useRef<HTMLDivElement>(null);
  const Title = opened ? 'h2' : 'h1';

  useEffect(
    () =>
      collectionOverlay.start(
        collections.map((collection) => collection.id),
        () => writeCartUrl(),
      ),
    [collections],
  );

  return (
    <>
      <div ref={shell} className="list-shell">
        <SiteHeader current="collections" rules={rules} cart={cart} />
        <div className="mx-auto grid max-w-6xl justify-items-center gap-4 px-4 pt-12 pb-8 sm:pt-20 lg:px-14">
          <div className="grid max-w-md justify-items-center gap-2 text-center">
            <Title className="text-lg tracking-[-0.45px]">Collections</Title>
            <p className="text-muted">Sets of rules that work well together. Add a set to your selections, then change it as you like.</p>
          </div>
          <div className="control-group">
            <a href={`${contributingUrl}#add-a-collection`} data-cuelume-press data-cuelume-release className="btn btn-secondary max-sm:h-11">
              Contribute a collection
            </a>
          </div>
        </div>
        {/* At lg the rule list is the page width less the filter column, and this list keeps that width. */}
        <main className="mx-auto max-w-6xl px-4 pb-24 lg:px-14">
          <div className="mx-auto lg:max-w-204">
            <ul className="border-t border-line">
              {collections.map((collection) => (
                <CollectionRow key={collection.id} collection={collection} cart={cart} />
              ))}
            </ul>
          </div>
        </main>
      </div>

      <Overlay
        routes={collectionOverlay}
        items={collections}
        shown={collections}
        shell={shell}
        rowAttribute="data-collection-id"
        stepsLabel="Other collections"
        listTitle="Collections · Lint Roller"
        initialId={opened}
        cardClassName="w-full max-w-3xl"
        info={(collection, heading) => <CollectionInfo collection={collection} rules={rules} metas={metas} cart={cart} heading={heading} />}
        stage={(collection) => <CollectionStage collection={collection} rules={rules} />}
      />
    </>
  );
}

/** The row matches a rule row: a plain click anywhere on it opens the collection in the overlay. */
function CollectionRow({ collection, cart }: { collection: CollectionView; cart: string[] }) {
  return (
    <li
      data-collection-id={collection.id}
      data-cuelume-press
      data-cuelume-release
      className="fade-up flex cursor-pointer items-center gap-4 border-b border-line px-2 py-2 hover:bg-ink/3"
      onClick={(event) => {
        if (!(event.target as HTMLElement).closest('button')) {
          openFromClick(event, collection.id, openCollection);
        }
      }}
    >
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2">
        <h2 className="text-xs text-ink">
          <a href={collectionPath(collection.id)} className="underline decoration-transparent underline-offset-4 focus-visible:decoration-ink focus-visible:outline-none">
            {collection.title}
          </a>
        </h2>
        <p className="text-xs text-muted">
          By {collection.author} · {ruleCount(collection.rules.length)}
        </p>
      </div>
      <SetButton ids={collection.rules} cart={cart} label={collection.title} short />
    </li>
  );
}

/** The info column: title, the buttons, the facts, why the rules go together, and the option values. */
function CollectionInfo({
  collection,
  rules,
  metas,
  cart,
  heading: Heading,
}: {
  collection: CollectionView;
  rules: RuleItem[];
  metas: RuleMeta[];
  cart: string[];
  heading: 'h1' | 'h2';
}) {
  const options = Object.entries(collection.options).flatMap(([id, values]) =>
    Object.entries(values).map(([name, value]) => ({ rule: rules.find((rule) => rule.id === id)?.title ?? id, name, value: String(value) })),
  );

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8">
      <div className="grid justify-items-start gap-4">
        <div className="grid gap-2">
          <Heading id="overlay-title" className="text-lg tracking-[-0.45px]">
            {collection.title}
          </Heading>
          <p className="text-sm text-muted">A collection of {ruleCount(collection.rules.length)}.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <SetButton ids={collection.rules} cart={cart} label={collection.title} />
          <div className="control-group">
            <a href={collectionConfigHref(collection, metas)} data-cuelume-press data-cuelume-release className="btn btn-secondary max-sm:h-11">
              Set up this collection
            </a>
          </div>
        </div>
      </div>

      <dl className="facts">
        <dt>Author</dt>
        <dd>
          <a href={`https://github.com/${collection.author}`}>{collection.author}</a>
        </dd>
        <dt>Rules</dt>
        <dd>{collection.rules.length}</dd>
      </dl>

      <div className="rule-body" dangerouslySetInnerHTML={{ __html: collection.html }} />

      {options.length > 0 && (
        <section className="rule-body">
          <h2>Option values</h2>
          <table>
            <thead>
              <tr>
                <th scope="col">Rule</th>
                <th scope="col">Option</th>
                <th scope="col">Value</th>
              </tr>
            </thead>
            <tbody>
              {options.map((option) => (
                <tr key={`${option.rule}-${option.name}`}>
                  <td>{option.rule}</td>
                  <td>
                    <code>{option.name}</code>
                  </td>
                  <td>
                    <code>{option.value}</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}

/** The card: the rules. A rule link opens the rule over the rule index. */
function CollectionStage({ collection, rules }: { collection: CollectionView; rules: RuleItem[] }) {
  const listed = collection.rules.flatMap((id) => rules.filter((rule) => rule.id === id));

  return (
    <div className="grid gap-6 overflow-y-auto rounded-lg border border-line bg-raised p-4 sm:p-6 lg:max-h-[calc(100dvh-6rem)] lg:p-8">
      <section aria-labelledby="collection-rules" className="grid gap-2">
        <h3 id="collection-rules" className="label">
          Rules
        </h3>
        <ul className="border-t border-line">
          {listed.map((rule) => (
            <li key={rule.id} className="grid gap-1 border-b border-line py-3">
              <a href={rulePath(rule.id)} className="underline decoration-transparent underline-offset-2 hover:decoration-ink/30">
                {rule.title}
              </a>
              <p className="text-muted">{rule.summary}</p>
              <p className="text-muted">
                {layerLabels[rule.layer]} · {engineLabels[rule.engine]}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
