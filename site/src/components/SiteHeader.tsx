import { useRef, useState, type MouseEvent } from 'react';
import type { RuleItem } from '../lib/browse.ts';
import { buildUrl, clearCart, shareUrl, toggleRule } from '../lib/cart.ts';
import { engineLabels, layerLabels, ruleCount } from '../lib/labels.ts';

export function closeOnBackdrop(event: MouseEvent<HTMLDialogElement>) {
  if (event.target === event.currentTarget) {
    event.currentTarget.close();
  }
}

/** The logo and the Selections button with its drawer. Each page island renders it, and only that island starts the cart. */
export function SiteHeader({ rules, cart }: { rules: RuleItem[]; cart: string[] }) {
  const drawer = useRef<HTMLDialogElement>(null);

  return (
    <>
      <header className="sticky top-0 z-10 bg-surface/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 lg:px-14">
          <a href="/" className="text-sm font-bold tracking-tight">
            LintRoller
          </a>
          <div className="control-group">
            <button type="button" className="btn btn-secondary" onClick={() => drawer.current?.showModal()}>
              Selections <span className="font-mono text-[10px] text-ink/60 tabular-nums">{cart.length}</span>
            </button>
          </div>
        </div>
      </header>

      <dialog ref={drawer} aria-labelledby="cart-title" className="sheet ml-auto sm:w-96 sm:border-l" onClick={closeOnBackdrop}>
        <CartDrawer rules={rules} cart={cart} close={() => drawer.current?.close()} />
      </dialog>
    </>
  );
}

function CartDrawer({ rules, cart, close }: { rules: RuleItem[]; cart: string[]; close: () => void }) {
  const [copied, setCopied] = useState(false);
  const closeButton = useRef<HTMLButtonElement>(null);

  const removeAll = () => {
    clearCart();
    closeButton.current?.focus();
  };
  const chosen = cart.flatMap((id) => rules.filter((rule) => rule.id === id));

  const copyShareLink = async () => {
    await navigator.clipboard.writeText(shareUrl(window.location.origin, cart));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <div className="flex items-center justify-between">
        <h2 id="cart-title" className="text-sm">
          {ruleCount(chosen.length)} selected
        </h2>
        <button ref={closeButton} type="button" className="btn btn-ghost" onClick={close}>
          Close
        </button>
      </div>

      {chosen.length === 0 ? (
        <p className="text-ink/60">No rules yet.</p>
      ) : (
        <>
          <ul className="overflow-y-auto border-t border-line">
            {chosen.map((rule) => (
              <li key={rule.id} className="flex items-center justify-between gap-4 border-b border-line py-3">
                <div className="min-w-0">
                  <p>{rule.title}</p>
                  <p className="mt-1 flex flex-wrap gap-x-3 text-muted">
                    <span>{layerLabels[rule.layer]}</span>
                    <span>{engineLabels[rule.engine]}</span>
                  </p>
                </div>
                <button type="button" className="btn btn-ghost" aria-label={`Remove ${rule.title}`} onClick={() => toggleRule(rule.id)}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-auto grid gap-2">
            <div className="control-group w-full">
              <button type="button" className="btn btn-secondary flex-1" onClick={copyShareLink}>
                {copied ? 'Copied' : 'Copy share link'}
              </button>
              <button type="button" className="btn btn-secondary flex-1" onClick={removeAll}>
                Remove all
              </button>
            </div>
            <a href={buildUrl(cart)} className="btn btn-primary h-11">
              Get config
            </a>
            <p role="status" className="sr-only">
              {copied ? 'Share link copied.' : ''}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
