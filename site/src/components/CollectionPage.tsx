import type { RuleItem } from '../lib/browse.ts';
import type { RuleMeta } from '../lib/checkout.ts';
import { collectionConfigHref, type CollectionItem } from '../lib/collections.ts';
import { engineLabels, layerLabels, ruleCount } from '../lib/labels.ts';
import { rulePath } from '../lib/overlay.ts';
import { SetButton, useCart } from './CollectionParts.tsx';
import { SiteHeader } from './SiteHeader.tsx';

export default function CollectionPage({
  collection,
  html,
  rules,
  metas,
  known,
}: {
  collection: CollectionItem;
  html: string;
  rules: RuleItem[];
  metas: RuleMeta[];
  known: string[];
}) {
  const cart = useCart(known);
  const listed = collection.rules.flatMap((id) => rules.filter((rule) => rule.id === id));
  const options = Object.entries(collection.options).flatMap(([id, values]) =>
    Object.entries(values).map(([name, value]) => ({ rule: rules.find((rule) => rule.id === id)?.title ?? id, name, value: String(value) })),
  );

  return (
    <>
      <SiteHeader rules={rules} cart={cart} />
      <main className="mx-auto grid max-w-3xl gap-8 px-4 pt-8 pb-16 lg:px-8">
        <div className="grid justify-items-start gap-4">
          <a href="/collections/" className="text-muted hover:text-ink">
            Collections
          </a>
          <div className="grid gap-2">
            <h1 className="text-lg tracking-[-0.45px]">{collection.title}</h1>
            <p className="text-muted">
              By{' '}
              <a href={`https://github.com/${collection.author}`} className="underline decoration-ink/30 underline-offset-2 hover:decoration-ink">
                {collection.author}
              </a>{' '}
              · {ruleCount(collection.rules.length)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <SetButton ids={collection.rules} cart={cart} label={collection.title} />
            <div className="control-group">
              <a href={collectionConfigHref(collection, metas)} className="btn btn-secondary max-sm:h-11">
                Get config for this collection
              </a>
            </div>
          </div>
        </div>

        <div className="rule-body" dangerouslySetInnerHTML={{ __html: html }} />

        <section aria-labelledby="rules-title" className="grid gap-2">
          <h2 id="rules-title" className="label">
            Rules
          </h2>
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
      </main>
    </>
  );
}
