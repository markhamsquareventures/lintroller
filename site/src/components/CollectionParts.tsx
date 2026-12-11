import { useStore } from '@nanostores/react';
import { useEffect } from 'react';
import { $cart, addRules, hasAll, removeRules, startCart } from '../lib/cart.ts';
import { ruleCount } from '../lib/labels.ts';

/** The cart for a collection page island. The island starts the cart once, as the index does. */
export function useCart(known: string[]): string[] {
  const cart = useStore($cart, { ssr: 'initial' });

  useEffect(() => startCart(known), [known]);

  return cart;
}

/** Adds every rule of a set, or removes them all when every one is already chosen. */
export function SetButton({ ids, cart, label }: { ids: string[]; cart: string[]; label: string }) {
  const all = hasAll(cart, ids);

  return (
    <div className={all ? 'control-group border-ink' : 'control-group'}>
      <button
        type="button"
        className={all ? 'btn btn-primary max-sm:h-11' : 'btn btn-secondary max-sm:h-11'}
        aria-label={`${all ? 'Remove' : 'Add'} the ${ruleCount(ids.length)} of ${label}`}
        onClick={() => (all ? removeRules(ids) : addRules(ids))}
      >
        {all ? `Remove ${ruleCount(ids.length)}` : `Add ${ruleCount(ids.length)}`}
      </button>
    </div>
  );
}
