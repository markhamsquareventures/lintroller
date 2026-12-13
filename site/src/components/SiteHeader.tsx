import { useRef, useState, type MouseEvent } from 'react';
import type { RuleItem } from '../lib/browse.ts';
import { buildUrl, clearCart, shareUrl, toggleRule } from '../lib/cart.ts';
import { engineLabels, layerLabels, repoUrl, ruleCount } from '../lib/labels.ts';
import { setSounds, useSoundsEnabled } from '../lib/ui-sounds.ts';

export function closeOnBackdrop(event: MouseEvent<HTMLDialogElement>) {
  if (event.target === event.currentTarget) {
    event.currentTarget.close();
  }
}

/** The logo and the Selections button with its drawer. Each page island renders it, and only that island starts the cart. */
const navLinks = [
  { key: 'collections', label: 'Collections', href: '/collections' },
  { key: 'guide', label: 'Guide', href: '/guide' },
] as const;

export type HeaderPage = (typeof navLinks)[number]['key'];

export function SiteHeader({ rules, cart, current }: { rules: RuleItem[]; cart: string[]; current?: HeaderPage }) {
  const drawer = useRef<HTMLDialogElement>(null);

  return (
    <>
      <header className="sticky top-0 z-10 bg-surface/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 lg:px-14">
          <a href="/" className="text-sm font-bold tracking-tight">
            Lint Roller
          </a>
          <div className="flex items-center gap-2">
            <nav aria-label="Main" className="flex items-center">
              {navLinks.map((link) => (
                <a
                  key={link.key}
                  href={link.href}
                  data-cuelume-press
                  data-cuelume-release
                  aria-current={link.key === current ? 'page' : undefined}
                  className="btn btn-ghost aria-[current=page]:text-ink"
                >
                  {link.label}
                </a>
              ))}
              <a href={repoUrl} target="_blank" rel="noopener noreferrer" data-cuelume-press data-cuelume-release className="btn btn-ghost max-sm:hidden">
                GitHub
              </a>
            </nav>
            <div className="control-group">
              <SoundToggle />
            </div>
            <div className="control-group">
              <button type="button" data-cuelume-press data-cuelume-release className="btn btn-secondary" onClick={() => drawer.current?.showModal()}>
                Selections <span className="font-mono text-[10px] text-ink/60 tabular-nums">{cart.length}</span>
              </button>
            </div>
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
        <button ref={closeButton} type="button" data-cuelume-press data-cuelume-release className="btn btn-ghost" onClick={close}>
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
                <button type="button" data-cuelume-press data-cuelume-release className="btn btn-ghost" aria-label={`Remove ${rule.title}`} onClick={() => toggleRule(rule.id)}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-auto grid gap-2">
            <div className="control-group w-full">
              <button type="button" data-cuelume-press data-cuelume-release className="btn btn-secondary flex-1" onClick={copyShareLink}>
                {copied ? 'Copied' : 'Copy share link'}
              </button>
              <button type="button" data-cuelume-press data-cuelume-release className="btn btn-secondary flex-1" onClick={removeAll}>
                Remove all
              </button>
            </div>
            <a href={buildUrl(cart)} data-cuelume-press data-cuelume-release className="btn btn-primary h-11">
              Set up these rules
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

/** Sound is on by default. The choice stays in localStorage. */
function SoundToggle() {
  const enabled = useSoundsEnabled();

  return (
    <button
      type="button"
      data-cuelume-toggle
      className="btn btn-secondary w-7 px-0"
      aria-label="Sound"
      aria-pressed={enabled}
      title={enabled ? 'Turn sound off' : 'Turn sound on'}
      onClick={() => setSounds(!enabled)}
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" className="size-4">
        <path d="M3 6h2l3-3v10l-3-3H3z" />
        {enabled ? <path d="M10.5 5.5a3.5 3.5 0 0 1 0 5M12.5 3.5a6.5 6.5 0 0 1 0 9" strokeLinecap="round" /> : <path d="m10.5 6 4 4m0-4-4 4" strokeLinecap="round" />}
      </svg>
    </button>
  );
}
