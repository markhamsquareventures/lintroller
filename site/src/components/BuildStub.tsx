import { useStore } from '@nanostores/react';
import { useEffect, useState } from 'react';
import type { RuleItem } from '../lib/browse.ts';
import { $cart, startCart } from '../lib/cart.ts';
import { engineLabels, layerLabels } from '../lib/labels.ts';

export default function BuildStub({ rules }: { rules: RuleItem[] }) {
  const cart = useStore($cart, { ssr: 'initial' });
  // The cart loads after hydration, so the page waits for it instead of showing a wrong empty state.
  const [ready, setReady] = useState(false);
  const chosen = cart.flatMap((id) => rules.filter((rule) => rule.id === id));

  useEffect(() => {
    const stop = startCart(rules.map((rule) => rule.id));
    setReady(true);

    return stop;
  }, [rules]);

  if (!ready) {
    return null;
  }

  if (chosen.length === 0) {
    return (
      <div className="grid justify-items-start gap-4">
        <p className="text-ink/60">No rules yet.</p>
        <a href="/" className="btn btn-primary">
          Browse rules
        </a>
      </div>
    );
  }

  return (
    <div className="grid justify-items-start gap-8">
      <ul className="w-full border-t border-line">
        {chosen.map((rule) => (
          <li key={rule.id} className="border-b border-line py-3">
            <p>{rule.title}</p>
            <p className="mt-1 flex flex-wrap gap-x-3 text-muted">
              <span>{layerLabels[rule.layer]}</span>
              <span>{engineLabels[rule.engine]}</span>
            </p>
          </li>
        ))}
      </ul>
      <p className="text-ink/60">The config files for these rules come in the next release.</p>
      <a href="/" className="btn btn-secondary border border-line bg-raised">
        Back to rules
      </a>
    </div>
  );
}
