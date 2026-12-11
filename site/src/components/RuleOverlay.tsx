import { useStore } from '@nanostores/react';
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type RefObject } from 'react';
import { neighbours, type RuleItem } from '../lib/browse.ts';
import { $overlay, closeRule, openRule, rulePath } from '../lib/overlay.ts';
import type { RuleDetailData } from '../lib/rule-detail.ts';
import { spring } from '../lib/spring.ts';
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

// The list moves right by this much while a rule is open, as on recent.design.
const listShift = 96;
const enter = spring(500);
const exit = { duration: 220, easing: 'cubic-bezier(0.4, 0, 1, 1)' };

function wide(): boolean {
  return window.matchMedia('(min-width: 1024px)').matches;
}

function reducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** The row of a rule, when it is on screen. A row out of view gives no start point, so the card fades instead. */
function rowFor(id: string): HTMLElement | null {
  const row = document.querySelector<HTMLElement>(`main li[data-rule-id="${id}"]`);
  const rect = row?.getBoundingClientRect();

  return rect && rect.bottom > 0 && rect.top < window.innerHeight ? row : null;
}

/** The card starts on the row: moved onto it and cut to its size, so the text never stretches. */
function fromRow(row: HTMLElement, card: HTMLElement): Keyframe {
  const r = row.getBoundingClientRect();
  const c = card.getBoundingClientRect();
  const right = Math.max(0, c.width - r.width);
  const bottom = Math.max(0, c.height - r.height);

  return {
    transform: `translate(${Math.round(r.left - c.left)}px, ${Math.round(r.top - c.top)}px)`,
    clipPath: `inset(0px ${Math.round(right)}px ${Math.round(bottom)}px 0px round 4px)`,
    opacity: 0.4,
  };
}

/** A plain left click on a rule link opens the rule in the overlay. Cmd, Ctrl, Shift and the middle button keep the link's own action, such as a new tab. */
export function openFromClick(event: MouseEvent<HTMLElement>, id: string) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return;
  }

  event.preventDefault();
  openRule(id);
}

function StepLink({ rule, label, shortcut }: { rule?: RuleItem; label: string; shortcut: string }) {
  if (!rule) {
    return (
      <button type="button" className="btn btn-secondary" disabled>
        {label}
      </button>
    );
  }

  return (
    <a href={rulePath(rule.id)} className="btn btn-secondary" aria-keyshortcuts={shortcut} onClick={(event) => openFromClick(event, rule.id)}>
      {label}
    </a>
  );
}

const settled: Keyframe = { transform: 'none', clipPath: 'inset(0px 0px 0px 0px round 8px)', opacity: 1 };

function settle(animations: (Animation | undefined)[]): Promise<unknown> {
  return Promise.all(animations.map((animation) => animation?.finished.catch(() => {})));
}

/** `rules` finds the open rule, so Forward to a rule that the filters now hide still shows it. The arrows step through `shown`. */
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
  /** The list behind the overlay. It moves right while a rule is open. */
  shell: RefObject<HTMLElement | null>;
  /** The rule of a rule URL. The page HTML has the overlay open on it, and the script opens it with no motion. */
  initial?: { id: string; detail: RuleDetailData };
}) {
  const openId = useStore($overlay);
  const [displayedId, setDisplayedId] = useState<string | null>(initial?.id ?? null);
  const [loaded, setLoaded] = useState<{ id: string; detail: RuleDetailData } | null>(initial ?? null);
  // Until the script runs, CSS shows the closed dialog and shifts the list, so the HTML looks like the open overlay.
  const [preopen, setPreopen] = useState(Boolean(initial));
  const dialog = useRef<HTMLDialogElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const info = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const phase = useRef<'closed' | 'open' | 'closing'>('closed');
  const direction = useRef(0);
  const listTitle = useRef('');
  const rule = rules.find((item) => item.id === displayedId);
  const { previous, next } = displayedId ? neighbours(shown, displayedId) : {};

  const animateOpen = (id: string) => {
    if (reducedMotion()) {
      dialog.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120 });

      return;
    }

    scrim.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, easing: 'ease-out' });

    if (!wide()) {
      panel.current?.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], enter);

      return;
    }

    for (const column of [bar.current, info.current]) {
      column?.animate([{ transform: 'translateX(-100%)' }, { transform: 'none' }], enter);
    }
    shell.current?.animate([{ transform: 'none' }, { transform: `translateX(${listShift}px)` }], { ...enter, fill: 'forwards' });

    const row = rowFor(id);

    if (card.current) {
      card.current.animate([row ? fromRow(row, card.current) : { transform: 'scale(0.96)', opacity: 0 }, settled], enter);
    }
  };

  const animateClose = async (id: string) => {
    const fade = { ...exit, fill: 'forwards' as const };

    if (reducedMotion()) {
      await settle([dialog.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' })]);
    } else if (!wide()) {
      await settle([
        scrim.current?.animate([{ opacity: 1 }, { opacity: 0 }], fade),
        panel.current?.animate([{ transform: 'none' }, { transform: 'translateY(100%)' }], fade),
      ]);
    } else {
      const row = rowFor(id);
      const end = row && card.current ? fromRow(row, card.current) : { transform: 'scale(0.96)' };

      await settle([
        scrim.current?.animate([{ opacity: 1 }, { opacity: 0 }], fade),
        info.current?.animate([{ transform: 'none' }, { transform: 'translateX(-100%)' }], fade),
        bar.current?.animate([{ transform: 'none' }, { transform: 'translateX(-100%)' }], fade),
        card.current?.animate([settled, { ...end, opacity: 0 }], fade),
        shell.current?.animate([{ transform: `translateX(${listShift}px)` }, { transform: 'none' }], fade),
      ]);
    }

    shell.current?.getAnimations().forEach((animation) => animation.cancel());
    dialog.current?.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
  };

  const closeOverlay = async (id: string) => {
    phase.current = 'closing';
    await animateClose(id);

    // Forward during the close motion opens a rule again, so the dialog stays.
    const reopened = $overlay.get();

    if (reopened) {
      phase.current = 'open';
      setDisplayedId(reopened);
      animateOpen(reopened);

      return;
    }

    dialog.current?.close();
    phase.current = 'closed';
    setDisplayedId(null);
    document.title = listTitle.current;
    // After previous and next, the row that opened the overlay is not the rule on screen, so focus goes to the row of the last rule shown.
    document.querySelector<HTMLElement>(`main a[href="${rulePath(id)}"]`)?.focus();
  };

  // Only a change of the open rule runs this. It reads the store, because a rule URL sets the store in the layout effect after this render.
  useEffect(() => {
    const openId = $overlay.get();

    if (openId) {
      const from = displayedId ? shown.findIndex((item) => item.id === displayedId) : -1;
      const to = shown.findIndex((item) => item.id === openId);
      direction.current = phase.current === 'open' && from !== -1 && to !== -1 && from !== to ? Math.sign(to - from) : 0;
      setDisplayedId(openId);

      return;
    }

    if (phase.current === 'open' && displayedId) {
      void closeOverlay(displayedId);
    }
  }, [openId]);

  // Runs once for each rule shown: the first one opens the dialog, a later one is a step.
  useLayoutEffect(() => {
    const element = dialog.current;

    if (!element || !rule) {
      return;
    }

    if (phase.current === 'closed' && preopen) {
      listTitle.current = 'LintRoller';
      details.set(rule.id, Promise.resolve(initial!.detail));
      element.showModal();
      element.focus();
      phase.current = 'open';
      $overlay.set(rule.id);

      if (wide() && !reducedMotion()) {
        const shifted = { transform: `translateX(${listShift}px)` };
        shell.current?.animate([shifted, shifted], { duration: 0, fill: 'forwards' });
      }

      setPreopen(false);

      return;
    }

    if (phase.current === 'closed') {
      listTitle.current = document.title;
      document.title = `${rule.title} · LintRoller`;
      element.showModal();
      // The dialog itself takes focus, so the arrow keys work at once and Enter does not press the first button.
      element.focus();
      phase.current = 'open';
      animateOpen(rule.id);

      return;
    }

    document.title = `${rule.title} · LintRoller`;
    info.current?.scrollTo({ top: 0 });

    if (direction.current !== 0 && !reducedMotion()) {
      card.current?.animate([{ transform: `translateX(${direction.current * 16}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], {
        duration: 180,
        easing: 'ease-out',
      });
      info.current?.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 150, easing: 'ease-out' });
    }
  }, [displayedId]);

  useEffect(() => {
    if (!displayedId) {
      return;
    }

    let current = true;

    loadRuleDetail(displayedId).then(
      (detail) => current && setLoaded({ id: displayedId, detail }),
      () => current && window.location.assign(rulePath(displayedId)),
    );

    return () => {
      current = false;
    };
  }, [displayedId]);

  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    // Alt and Cmd with an arrow key are the browser's Back and Forward. During the close motion a step would open the rule again.
    if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey || phase.current !== 'open') {
      return;
    }

    // A held key repeats faster than React draws, so the step reads the open rule from the store, not from the last render.
    const current = neighbours(shown, $overlay.get() ?? '');
    const target = event.key === 'ArrowLeft' ? current.previous : event.key === 'ArrowRight' ? current.next : undefined;

    if (target) {
      event.preventDefault();
      openRule(target.id);
    }
  };

  const detail = loaded?.id === displayedId ? loaded.detail : undefined;

  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
      aria-labelledby="overlay-title"
      className="overlay"
      data-preopen={preopen || undefined}
      // Escape plays the close motion first, so the dialog does not close at once.
      onCancel={(event) => {
        event.preventDefault();
        closeRule();
      }}
      onClose={() => phase.current === 'open' && closeRule()}
      onKeyDown={onKeyDown}
    >
      <div ref={scrim} className="overlay-scrim" onClick={() => closeRule()} />
      {rule && (
        <div ref={panel} className="overlay-panel">
          <div ref={bar} className="overlay-bar">
            <nav aria-label="Other rules" className="control-group">
              <StepLink rule={previous} label="Previous" shortcut="ArrowLeft" />
              <StepLink rule={next} label="Next" shortcut="ArrowRight" />
            </nav>
            <button type="button" className="btn btn-ghost" onClick={() => closeRule()}>
              Close
            </button>
          </div>
          <div ref={info} className="overlay-info">
            <RuleInfo rule={rule} added={cart.includes(rule.id)} heading={initial ? 'h1' : 'h2'} headingId="overlay-title" detail={detail} />
          </div>
          <div
            className="overlay-stage"
            onClick={(event) => {
              // On a phone the stage is part of the sheet, so only the wide layout closes on a click beside the card.
              if (event.target === event.currentTarget && wide()) {
                closeRule();
              }
            }}
          >
            <div ref={card} className="w-full max-w-3xl">
              <RuleStage key={rule.id} steps={detail?.steps} spaceToggles />
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
