import { useStore } from '@nanostores/react';
import { useEffect, useRef } from 'react';
import { $browse, browseRules, concerns, engines, layers, toggleFilter, type Browse, type FilterGroup, type RuleItem } from '../lib/browse.ts';
import { canonicalPath, startBrowse } from '../lib/browse-pages.ts';
import { $cart, startCart, toggleRule, writeCartUrl } from '../lib/cart.ts';
import { concernLabels, contributingUrl, engineLabels, layerLabels, ruleCount } from '../lib/labels.ts';
import { rulePath, ruleIdFromPath, startOverlay } from '../lib/overlay.ts';
import type { RuleDetailData } from '../lib/rule-detail.ts';
import { loadRuleDetail, RuleOverlay, openFromClick } from './RuleOverlay.tsx';
import { closeOnBackdrop, SiteHeader } from './SiteHeader.tsx';

// The static HTML has an empty cart. 'initial' makes hydration use the same value, then the store updates.
const ssr = { ssr: 'initial' } as const;

function setCanonical(href: string) {
  const link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]') ?? document.head.appendChild(document.createElement('link'));
  link.rel = 'canonical';
  link.href = href;
}

type Props = {
  rules: RuleItem[];
  slugs: string[];
  heading: { h1: string; intro: string };
  /** The filters of a /browse page, so its HTML lists the same rules as the page after it loads. */
  initial: Browse;
  /** The index has no canonical link in its HTML, so the script sets one. A /browse page has its own in the HTML, and the script leaves it. */
  site?: string;
  /** On a rule URL, the rule that the overlay shows over the list. The rule title is then the page h1. */
  opened?: { id: string; detail: RuleDetailData };
};

export default function RuleIndex({ rules, slugs, heading, initial, site, opened }: Props) {
  const cart = useStore($cart, ssr);
  const browse = useStore($browse, { ssr: () => initial });
  const filterSheet = useRef<HTMLDialogElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const sheetClose = useRef<HTMLButtonElement>(null);
  const shown = browseRules(rules, browse);
  const Title = opened ? 'h2' : 'h1';
  const update = (change: Partial<Browse>) => $browse.set({ ...browse, ...change });
  const toggle = (group: FilterGroup, value: string) => $browse.set(toggleFilter(browse, group, value));

  // The reset button becomes disabled or leaves the page, so focus moves to a control that stays.
  const resetFilters = (focusTarget: HTMLElement | null) => {
    update({ layers: [], concerns: [], engines: [], q: '' });
    focusTarget?.focus();
  };

  useEffect(() => {
    const ids = rules.map((rule) => rule.id);
    const stopCart = startCart(ids);
    // A rule URL keeps the canonical link of its HTML until the list shows.
    const listCanonical = () => site && !ruleIdFromPath(window.location.pathname) && setCanonical(new URL(canonicalPath($browse.get(), rules, slugs), site).href);
    const stopOverlay = startOverlay(ids, () => {
      writeCartUrl();
      listCanonical();
    });
    const stopBrowse = startBrowse(slugs);
    const stopCanonical = $browse.subscribe(listCanonical);

    return () => {
      stopCart();
      stopOverlay();
      stopBrowse();
      stopCanonical();
    };
  }, [rules, slugs, site]);

  return (
    <>
      <div ref={shell} className="list-shell">
        <SiteHeader rules={rules} cart={cart} />

        <div className="mx-auto grid max-w-6xl justify-items-center gap-4 px-4 pt-12 pb-8 sm:pt-20 lg:px-14">
          <div className="grid max-w-md justify-items-center gap-2 text-center">
            <Title className="text-lg tracking-[-0.45px]">{heading.h1}</Title>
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
            <div className="control-group">
              <a href={`${contributingUrl}#add-a-rule`} data-cuelume-press data-cuelume-release className="btn btn-secondary max-sm:h-11">
                Contribute a rule
              </a>
            </div>
            <div className="control-group lg:hidden">
              <button type="button" data-cuelume-press data-cuelume-release className="btn btn-secondary max-sm:h-11" onClick={() => filterSheet.current?.showModal()}>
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
                  <button type="button" data-cuelume-press data-cuelume-release className="btn btn-secondary" onClick={() => resetFilters(search.current)}>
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
            <button ref={sheetClose} type="button" data-cuelume-press data-cuelume-release className="btn btn-ghost" onClick={() => filterSheet.current?.close()}>
              Close
            </button>
          </div>
          <Filters idPrefix="sheet" browse={browse} toggle={toggle} reset={() => resetFilters(sheetClose.current)} />
          <button type="button" data-cuelume-press data-cuelume-release className="btn btn-primary mt-auto h-11" onClick={() => filterSheet.current?.close()}>
            Show {ruleCount(shown.length)}
          </button>
        </div>
      </dialog>

      <RuleOverlay rules={rules} shown={shown} cart={cart} shell={shell} initial={opened} />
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
                  data-cuelume-toggle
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
      <button type="button" data-cuelume-press data-cuelume-release className="btn btn-ghost -mx-2 justify-self-start" disabled={!active} onClick={reset}>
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
    <li
      data-rule-id={rule.id}
      data-cuelume-press
      data-cuelume-release
      className="fade-up flex cursor-pointer items-center gap-4 border-b border-line px-2 py-2 hover:bg-ink/3"
      onClick={(event) => openFromClick(event, rule.id)}
      onPointerEnter={() => loadRuleDetail(rule.id).catch(() => {})}
    >
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2">
        <h2 className="text-xs text-ink">
          <a href={rulePath(rule.id)} className="underline decoration-transparent underline-offset-4 focus-visible:decoration-ink focus-visible:outline-none">
            {rule.title}
          </a>
        </h2>
        <p className="flex flex-wrap gap-0.5 max-sm:-ml-2">
          {tags.map((tag) => (
            <button
              key={tag.group}
              type="button"
              data-cuelume-toggle
              className="tag"
              aria-label={`${tag.label} filter`}
              aria-pressed={browse[tag.group].includes(tag.value)}
              onClick={(event) => {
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
          data-cuelume-press
          data-cuelume-release
          className={added ? 'btn btn-primary w-16' : 'btn btn-secondary w-16'}
          aria-label={`${added ? 'Remove' : 'Add'} ${rule.title}`}
          onClick={(event) => {
            event.stopPropagation();
            toggleRule(rule.id);
          }}
        >
          {added ? 'Remove' : 'Add'}
        </button>
      </div>
    </li>
  );
}
