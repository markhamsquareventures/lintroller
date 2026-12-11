import { useStore } from '@nanostores/react';
import { useEffect } from 'react';
import { $cart, addRules, hasAll, removeRules, startCart } from '../lib/cart.ts';
import { ruleCount } from '../lib/labels.ts';

/** The cart for a collection page island. The island starts the cart once, as the index does. */
export function useCart(known: string[]): string[] {
  const cart = useStore($cart, { ssr: 'initial' });

  const key = known.join(',');

  // The key keeps the cart from starting again when a parent passes a new array with the same ids.
  useEffect(() => startCart(key.split(',').filter(Boolean)), [key]);

  return cart;
}

/** Adds every rule of a set, or removes them all when every one is already chosen. */
/** `short` gives the row form, Add or Remove, at the width of the rule row button. */
export function SetButton({ ids, cart, label, short = false }: { ids: string[]; cart: string[]; label: string; short?: boolean }) {
  const all = hasAll(cart, ids);

  return (
    <div className={all ? 'control-group border-ink' : 'control-group'}>
      <button
        type="button"
        data-cuelume-press
        data-cuelume-release
        className={`btn ${all ? 'btn-primary' : 'btn-secondary'} ${short ? 'w-16' : 'max-sm:h-11'}`}
        aria-label={`${all ? 'Remove' : 'Add'} the ${ruleCount(ids.length)} of ${label}`}
        onClick={() => (all ? removeRules(ids) : addRules(ids))}
      >
        {short ? (all ? 'Remove' : 'Add') : all ? `Remove ${ruleCount(ids.length)}` : `Add ${ruleCount(ids.length)}`}
      </button>
    </div>
  );
}
