import { useStore } from '@nanostores/react';
import { useEffect, useState, type MouseEvent, type RefObject } from 'react';
import type { RuleItem } from '../lib/browse.ts';
import { rulePath, ruleOverlay } from '../lib/overlay.ts';
import type { RuleDetailData } from '../lib/rule-detail.ts';
import { homeTitle } from '../lib/seo.ts';
import { Overlay, openFromClick as openItemFromClick } from './Overlay.tsx';
import { RuleInfo } from './RuleInfo.tsx';
import { RuleStage } from './RuleStage.tsx';

const details = new Map<string, Promise<RuleDetailData>>();

/** The build writes `/rules/<id>.json`. The promise is kept, so a hover starts the fetch and the click reuses it. */
export function loadRuleDetail(id: string): Promise<RuleDetailData> {
  const cached = details.get(id);

  if (cached) {
    return cached;
  }

  const detail = fetch(`/rules/${id}.json`).then((response) =>
    response.ok ? (response.json() as Promise<RuleDetailData>) : Promise.reject(new Error(`HTTP ${response.status}`)),
  );

  // A failed fetch is not kept, so the next open tries again.
  detail.catch(() => details.delete(id));
  details.set(id, detail);

  return detail;
}

export function openFromClick(event: MouseEvent<HTMLElement>, id: string) {
  openItemFromClick(event, id, (target) => ruleOverlay.open(target));
}

export function RuleOverlay({
  rules,
  shown,
  cart,
  shell,
  initial,
}: {
  rules: RuleItem[];
  shown: RuleItem[];
  cart: string[];
  shell: RefObject<HTMLElement | null>;
  /** The rule of a rule URL, with its detail in the page HTML. */
  initial?: { id: string; detail: RuleDetailData };
}) {
  const openId = useStore(ruleOverlay.$open);
  const [loaded, setLoaded] = useState<{ id: string; detail: RuleDetailData } | null>(() => {
    if (initial) {
      details.set(initial.id, Promise.resolve(initial.detail));
    }

    return initial ?? null;
  });

  // During the close motion the store is empty and the last detail stays on screen.
  useEffect(() => {
    if (!openId) {
      return;
    }

    let current = true;

    loadRuleDetail(openId).then(
      (detail) => current && setLoaded({ id: openId, detail }),
      () => current && window.location.assign(rulePath(openId)),
    );

    return () => {
      current = false;
    };
  }, [openId]);

  const detailFor = (id: string) => (loaded?.id === id ? loaded.detail : undefined);

  return (
    <Overlay
      routes={ruleOverlay}
      items={rules}
      shown={shown}
      shell={shell}
      rowAttribute="data-rule-id"
      stepsLabel="Other rules"
      listTitle={homeTitle}
      initialId={initial?.id}
      cardClassName="w-full max-w-3xl"
      info={(rule, heading) => <RuleInfo rule={rule} added={cart.includes(rule.id)} heading={heading} headingId="overlay-title" detail={detailFor(rule.id)} />}
      stage={(rule) => <RuleStage key={rule.id} steps={detailFor(rule.id)?.steps} spaceToggles />}
    />
  );
}
