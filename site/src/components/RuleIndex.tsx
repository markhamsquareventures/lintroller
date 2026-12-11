import { useStore } from '@nanostores/react';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { $browse, browseRules, concerns, engines, layers, toggleFilter, type Browse, type FilterGroup, type RuleItem } from '../lib/browse.ts';
import { canonicalPath, startBrowse } from '../lib/browse-pages.ts';
import { $cart, buildUrl, clearCart, shareUrl, startCart, toggleRule } from '../lib/cart.ts';
import { concernLabels, engineLabels, layerLabels, ruleCount } from '../lib/labels.ts';

// The static HTML has an empty cart. 'initial' makes hydration use the same value, then the store updates.
const ssr = { ssr: 'initial' } as const;

function setCanonical(href: string) {
  const link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]') ?? document.head.appendChild(document.createElement('link'));
  link.rel = 'canonical';
  link.href = href;
}

function closeOnBackdrop(event: MouseEvent<HTMLDialogElement>) {
  if (event.target === event.currentTarget) {
    event.currentTarget.close();
  }
}

type Props = {
  rules: RuleItem[];
  slugs: string[];
  heading: { h1: string; intro: string };
  /** The filters of a /browse page, so its HTML lists the same rules as the page after it loads. */
  initial: Browse;
  /** The index has no canonical link in its HTML, so the script sets one. A /browse page has its own in the HTML, and the script leaves it. */
  site?: string;
};

export default function RuleIndex({ rules, slugs, heading, initial, site }: Props) {
  const cart = useStore($cart, ssr);
  const browse = useStore($browse, { ssr: () => initial });
  const drawer = useRef<HTMLDialogElement>(null);
  const filterSheet = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const sheetClose = useRef<HTMLButtonElement>(null);
  const shown = browseRules(rules, browse);
  const update = (change: Partial<Browse>) => $browse.set({ ...browse, ...change });
  const toggle = (group: FilterGroup, value: string) => $browse.set(toggleFilter(browse, group, value));

  // The reset button becomes disabled or leaves the page, so focus moves to a control that stays.
  const resetFilters = (focusTarget: HTMLElement | null) => {
    update({ layers: [], concerns: [], engines: [], q: '' });
    focusTarget?.focus();
  };

  useEffect(() => {
    const stopCart = startCart(rules.map((rule) => rule.id));
    const stopBrowse = startBrowse(slugs);
    const stopCanonical = site ? $browse.subscribe((state) => setCanonical(new URL(canonicalPath(state, rules, slugs), site).href)) : () => {};

    return () => {
      stopCart();
      stopBrowse();
      stopCanonical();
    };
  }, [rules, slugs, site]);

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

      <div className="mx-auto grid max-w-6xl justify-items-center gap-4 px-4 pt-12 pb-8 sm:pt-20 lg:px-14">
        <div className="grid max-w-md justify-items-center gap-2 text-center">
          <h1 className="text-lg tracking-[-0.45px]">{heading.h1}</h1>
          <p className="text-muted">{heading.intro}</p>
        </div>
        <div className="flex w-full flex-wrap justify-center gap-2 sm:w-auto">
          <label htmlFor="search" className="control-group label w-full pl-2 sm:w-auto">
            Search
            <input
              ref={search}
              id="search"
              type="search"
              className="field ml-1 w-full max-sm:h-11 sm:w-48"
              value={browse.q}
              onChange={(event) => update({ q: event.target.value })}
            />
          </label>
          <label htmlFor="sort" className="control-group label pl-2">
            Sort by
            <select
              id="sort"
              className="field select ml-1 max-sm:h-11"
              value={browse.sort}
              onChange={(event) => update({ sort: event.target.value === 'new' ? 'new' : 'name' })}
            >
              <option value="name">Name</option>
              <option value="new">Newest</option>
            </select>
          </label>
          <div className="control-group lg:hidden">
            <button type="button" className="btn btn-secondary max-sm:h-11" onClick={() => filterSheet.current?.showModal()}>
              Filters
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto flex max-w-6xl gap-12 px-4 pb-24 lg:px-14">
        <aside className="hidden w-44 shrink-0 lg:block">
          <Filters idPrefix="rail" browse={browse} toggle={toggle} reset={() => resetFilters(search.current)} />
        </aside>

        <main className="min-w-0 flex-1">
          {shown.length === 0 ? (
            <div className="grid justify-items-center gap-4 border-t border-line py-16 text-center">
              <p className="text-ink/60">No rules match.</p>
              <div className="control-group">
                <button type="button" className="btn btn-secondary" onClick={() => resetFilters(search.current)}>
                  Reset filters
                </button>
              </div>
            </div>
          ) : (
            <ul className="border-t border-line">
              {shown.map((rule) => (
                <RuleRow key={rule.id} rule={rule} added={cart.includes(rule.id)} browse={browse} toggle={toggle} />
              ))}
            </ul>
          )}
        </main>
      </div>

      <dialog
        ref={filterSheet}
        aria-labelledby="filter-sheet-title"
        className="sheet sm:w-80 sm:border-r"
        onClick={closeOnBackdrop}
      >
        <div className="flex h-full flex-col gap-6 p-4">
          <div className="flex items-center justify-between">
            <h2 id="filter-sheet-title" className="text-sm">
              Filters
            </h2>
            <button ref={sheetClose} type="button" className="btn btn-ghost" onClick={() => filterSheet.current?.close()}>
              Close
            </button>
          </div>
          <Filters idPrefix="sheet" browse={browse} toggle={toggle} reset={() => resetFilters(sheetClose.current)} />
          <button type="button" className="btn btn-primary mt-auto h-11" onClick={() => filterSheet.current?.close()}>
            Show {ruleCount(shown.length)}
          </button>
        </div>
      </dialog>

      <dialog ref={drawer} aria-labelledby="cart-title" className="sheet ml-auto sm:w-96 sm:border-l" onClick={closeOnBackdrop}>
        <CartDrawer rules={rules} cart={cart} close={() => drawer.current?.close()} />
      </dialog>
    </>
  );
}

function Filters({
  idPrefix,
  browse,
  toggle,
  reset,
}: {
  idPrefix: string;
  browse: Browse;
  toggle: (group: FilterGroup, value: string) => void;
  reset: () => void;
}) {
  const active = browse.layers.length > 0 || browse.concerns.length > 0 || browse.engines.length > 0 || browse.q !== '';
  const groups = [
    { key: 'layers', legend: 'Layer', values: layers, labels: layerLabels },
    { key: 'concerns', legend: 'Concern', values: concerns, labels: concernLabels },
    { key: 'engines', legend: 'Engine', values: engines, labels: engineLabels },
  ] as const;

  return (
    <div className="grid gap-6">
      {groups.map((group) => (
        <fieldset key={group.key} className="grid">
          <legend className="label mb-2">{group.legend}</legend>
          {group.values.map((value) => {
            const id = `${idPrefix}-${group.key}-${value}`;

            return (
              <label
                key={value}
                htmlFor={id}
                className="flex h-11 cursor-pointer items-center gap-2 text-ink/75 hover:text-ink has-checked:text-ink lg:h-8"
              >
                <input
                  id={id}
                  type="checkbox"
                  className="checkbox"
                  checked={browse[group.key].includes(value)}
                  onChange={() => toggle(group.key, value)}
                />
                {group.labels[value]}
              </label>
            );
          })}
        </fieldset>
      ))}
      <button type="button" className="btn btn-ghost -mx-2 justify-self-start" disabled={!active} onClick={reset}>
        Reset filters
      </button>
    </div>
  );
}

function RuleRow({
  rule,
  added,
  browse,
  toggle,
}: {
  rule: RuleItem;
  added: boolean;
  browse: Browse;
  toggle: (group: FilterGroup, value: string) => void;
}) {
  const tags = [
    { group: 'layers', value: rule.layer, label: layerLabels[rule.layer] },
    { group: 'concerns', value: rule.concern, label: concernLabels[rule.concern] },
    { group: 'engines', value: rule.engine, label: engineLabels[rule.engine] },
  ] as const;

  return (
    <li className="fade-up flex items-center gap-4 border-b border-line py-2 hover:bg-ink/3">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2">
        <h2 className="text-xs text-ink">{rule.title}</h2>
        <p className="flex flex-wrap gap-0.5 max-sm:-ml-2">
          {tags.map((tag) => (
            <button
              key={tag.group}
              type="button"
              className="tag"
              aria-label={`${tag.label} filter`}
              aria-pressed={browse[tag.group].includes(tag.value)}
              onClick={(event) => {
                // M3 makes the row open the rule, so a tag click stays on the tag.
                event.stopPropagation();
                toggle(tag.group, tag.value);
              }}
            >
              {tag.label}
            </button>
          ))}
        </p>
      </div>
      <div className={added ? 'control-group border-ink' : 'control-group'}>
        <button
          type="button"
          className={added ? 'btn btn-primary w-16' : 'btn btn-secondary w-16'}
          aria-label={`${added ? 'Remove' : 'Add'} ${rule.title}`}
          onClick={() => toggleRule(rule.id)}
        >
          {added ? 'Remove' : 'Add'}
        </button>
      </div>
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
