import { useStore } from '@nanostores/react';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { $browse, browseRules, concerns, layers, startBrowse, type Browse, type RuleItem } from '../lib/browse.ts';
import { $cart, buildUrl, clearCart, shareUrl, startCart, toggleRule } from '../lib/cart.ts';
import { concernLabels, engineLabels, layerLabels, ruleCount } from '../lib/labels.ts';

// The static HTML has an empty cart and no filters. 'initial' makes hydration use the same values, then the stores update.
const ssr = { ssr: 'initial' } as const;

function closeOnBackdrop(event: MouseEvent<HTMLDialogElement>) {
  if (event.target === event.currentTarget) {
    event.currentTarget.close();
  }
}

export default function RuleIndex({ rules }: { rules: RuleItem[] }) {
  const cart = useStore($cart, ssr);
  const browse = useStore($browse, ssr);
  const drawer = useRef<HTMLDialogElement>(null);
  const filterSheet = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const sheetClose = useRef<HTMLButtonElement>(null);
  const shown = browseRules(rules, browse);
  const update = (change: Partial<Browse>) => $browse.set({ ...browse, ...change });

  // The reset button becomes disabled or leaves the page, so focus moves to a control that stays.
  const resetFilters = (focusTarget: HTMLElement | null) => {
    update({ layers: [], concerns: [], q: '' });
    focusTarget?.focus();
  };

  useEffect(() => {
    const stopCart = startCart(rules.map((rule) => rule.id));
    const stopBrowse = startBrowse();

    return () => {
      stopCart();
      stopBrowse();
    };
  }, [rules]);

  return (
    <>
      <header className="mx-auto flex max-w-6xl flex-wrap items-end gap-4 px-4 py-4 lg:gap-x-12 lg:px-8">
        <a href="/" className="flex h-11 items-center text-xl font-bold tracking-tight lg:w-48">
          LintRoller
        </a>
        <div className="order-last grid w-full gap-1 sm:order-none sm:w-auto sm:flex-1">
          <label htmlFor="search" className="label">
            Search
          </label>
          <input
            ref={search}
            id="search"
            type="search"
            className="field"
            value={browse.q}
            onChange={(event) => update({ q: event.target.value })}
          />
        </div>
        <button type="button" className="btn btn-secondary ml-auto sm:ml-0" onClick={() => drawer.current?.showModal()}>
          Cart <span className="tabular-nums">{cart.length}</span>
        </button>
      </header>

      <div className="mx-auto flex max-w-6xl gap-12 px-4 pb-16 lg:px-8">
        <aside className="hidden w-48 shrink-0 pt-2 lg:block">
          <Filters idPrefix="rail" browse={browse} update={update} reset={() => resetFilters(search.current)} />
        </aside>

        <main className="min-w-0 flex-1">
          <div className="flex flex-wrap items-end justify-between gap-4 py-2">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Rules</h1>
              <p className="mt-1 text-muted tabular-nums">
                {shown.length} of {ruleCount(rules.length)}
              </p>
            </div>
            <div className="flex items-end gap-3">
              <button type="button" className="btn btn-secondary lg:hidden" onClick={() => filterSheet.current?.showModal()}>
                Filters
              </button>
              <div className="grid gap-1">
                <label htmlFor="sort" className="label">
                  Sort by
                </label>
                <select
                  id="sort"
                  className="field"
                  value={browse.sort}
                  onChange={(event) => update({ sort: event.target.value === 'new' ? 'new' : 'name' })}
                >
                  <option value="name">Name</option>
                  <option value="new">Newest</option>
                </select>
              </div>
            </div>
          </div>

          {shown.length === 0 ? (
            <div className="grid justify-items-start gap-4 py-12">
              <p className="text-lg">No rules match.</p>
              <button type="button" className="btn btn-secondary" onClick={() => resetFilters(search.current)}>
                Reset filters
              </button>
            </div>
          ) : (
            <ul className="mt-6 grid gap-4">
              {shown.map((rule) => (
                <RuleRow key={rule.id} rule={rule} added={cart.includes(rule.id)} />
              ))}
            </ul>
          )}
        </main>
      </div>

      <dialog
        ref={filterSheet}
        aria-labelledby="filter-sheet-title"
        className="sheet sm:w-80"
        onClick={closeOnBackdrop}
      >
        <div className="flex h-full flex-col gap-6 p-6">
          <div className="flex items-center justify-between">
            <h2 id="filter-sheet-title" className="text-lg font-semibold">
              Filters
            </h2>
            <button ref={sheetClose} type="button" className="btn btn-ghost" onClick={() => filterSheet.current?.close()}>
              Close
            </button>
          </div>
          <Filters idPrefix="sheet" browse={browse} update={update} reset={() => resetFilters(sheetClose.current)} />
          <button type="button" className="btn btn-primary mt-auto" onClick={() => filterSheet.current?.close()}>
            Show {ruleCount(shown.length)}
          </button>
        </div>
      </dialog>

      <dialog ref={drawer} aria-labelledby="cart-title" className="sheet ml-auto sm:w-96" onClick={closeOnBackdrop}>
        <CartDrawer rules={rules} cart={cart} close={() => drawer.current?.close()} />
      </dialog>
    </>
  );
}

function Filters({
  idPrefix,
  browse,
  update,
  reset,
}: {
  idPrefix: string;
  browse: Browse;
  update: (change: Partial<Browse>) => void;
  reset: () => void;
}) {
  const active = browse.layers.length > 0 || browse.concerns.length > 0 || browse.q !== '';
  const groups = [
    { key: 'layers', legend: 'Layer', values: layers, labels: layerLabels },
    { key: 'concerns', legend: 'Concern', values: concerns, labels: concernLabels },
  ] as const;

  return (
    <div className="grid gap-6">
      {groups.map((group) => (
        <fieldset key={group.key} className="flex flex-wrap gap-2">
          <legend className="label mb-2">{group.legend}</legend>
          {group.values.map((value) => {
            const id = `${idPrefix}-${group.key}-${value}`;
            const selected: string[] = browse[group.key];

            return (
              <label
                key={value}
                htmlFor={id}
                className="inline-flex h-11 cursor-pointer items-center rounded-full bg-raised px-4 hover:bg-ink/10 has-checked:bg-ink has-checked:text-surface has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
              >
                <input
                  id={id}
                  type="checkbox"
                  className="sr-only"
                  checked={selected.includes(value)}
                  onChange={(event) =>
                    update({
                      [group.key]: event.target.checked ? [...selected, value] : selected.filter((item) => item !== value),
                    })
                  }
                />
                {group.labels[value]}
              </label>
            );
          })}
        </fieldset>
      ))}
      <button
        type="button"
        className="btn btn-ghost justify-self-start -mx-5"
        disabled={!active}
        onClick={reset}
      >
        Reset filters
      </button>
    </div>
  );
}

function RuleRow({ rule, added }: { rule: RuleItem; added: boolean }) {
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 rounded-3xl bg-raised p-2 pb-4">
      <div className="pt-4 pl-4">
        <h2 className="text-lg font-semibold tracking-tight">{rule.title}</h2>
        <p className="mt-1 flex flex-wrap gap-x-3 text-muted">
          <span>{layerLabels[rule.layer]}</span>
          <span>{concernLabels[rule.concern]}</span>
          <span>{engineLabels[rule.engine]}</span>
        </p>
      </div>
      <button
        type="button"
        className={added ? 'btn btn-secondary mt-2 mr-2 w-24 bg-surface' : 'btn btn-primary mt-2 mr-2 w-24'}
        aria-label={`${added ? 'Remove' : 'Add'} ${rule.title}`}
        onClick={() => toggleRule(rule.id)}
      >
        {added ? 'Remove' : 'Add'}
      </button>
      <dl className="order-first col-span-2 grid grid-cols-[48px_minmax(0,1fr)] gap-y-2 rounded-2xl bg-tile px-6 py-8 text-tile-ink sm:px-8 sm:py-12">
        <dt className="font-medium text-bad">Bad</dt>
        <dd className="truncate font-mono text-base">{rule.snippet.bad}</dd>
        <dt className="font-medium text-good">Good</dt>
        <dd className="truncate font-mono text-base">{rule.snippet.good}</dd>
      </dl>
    </li>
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
    <div className="flex h-full flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <h2 id="cart-title" className="text-lg font-semibold">
          {ruleCount(chosen.length)} selected
        </h2>
        <button ref={closeButton} type="button" className="btn btn-ghost" onClick={close}>
          Close
        </button>
      </div>

      {chosen.length === 0 ? (
        <p className="text-muted">No rules yet.</p>
      ) : (
        <>
          <ul className="-mx-2 grid gap-1 overflow-y-auto">
            {chosen.map((rule) => (
              <li key={rule.id} className="flex items-start justify-between gap-4 px-2 py-2">
                <div className="min-w-0">
                  <p className="font-semibold">{rule.title}</p>
                  <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-muted">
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
          <div className="mt-auto grid gap-3">
            <div className="grid grid-cols-2 gap-3">
              <button type="button" className="btn btn-secondary" onClick={copyShareLink}>
                {copied ? 'Copied' : 'Copy share link'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={removeAll}>
                Remove all
              </button>
            </div>
            <a href={buildUrl(cart)} className="btn btn-primary">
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
