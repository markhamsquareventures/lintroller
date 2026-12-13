import { useStore } from '@nanostores/react';
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode, type RefObject } from 'react';
import { neighbours } from '../lib/browse.ts';
import type { Overlay as OverlayRoutes } from '../lib/overlay.ts';
import { spring } from '../lib/spring.ts';
import { cue } from '../lib/ui-sounds.ts';

type Item = { id: string; title: string };

// The list moves right by this much while an item is open, as on recent.design.
const listShift = 96;
const enter = spring(500);
const exit = { duration: 220, easing: 'cubic-bezier(0.4, 0, 1, 1)' };

function wide(): boolean {
  return window.matchMedia('(min-width: 1024px)').matches;
}

function reducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** The row of an item, when it is on screen. A row out of view gives no start point, so the card fades instead. */
function rowFor(rowAttribute: string, id: string): HTMLElement | null {
  const row = document.querySelector<HTMLElement>(`main li[${rowAttribute}="${id}"]`);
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

/** A plain left click on an item link opens the item in the overlay. Cmd, Ctrl, Shift and the middle button keep the link's own action, such as a new tab. */
export function openFromClick(event: MouseEvent<HTMLElement>, id: string, open: (id: string) => void) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return;
  }

  event.preventDefault();
  open(id);
}

function StepLink({ item, routes, label, shortcut }: { item?: Item; routes: OverlayRoutes; label: string; shortcut: string }) {
  if (!item) {
    return (
      <button type="button" data-cuelume-press data-cuelume-release className="btn btn-secondary" disabled>
        {label}
      </button>
    );
  }

  return (
    <a
      href={routes.path(item.id)}
      data-cuelume-press
      data-cuelume-release
      className="btn btn-secondary"
      aria-keyshortcuts={shortcut}
      onClick={(event) => openFromClick(event, item.id, (id) => routes.open(id))}
    >
      {label}
    </a>
  );
}

const settled: Keyframe = { transform: 'none', clipPath: 'inset(0px 0px 0px 0px round 8px)', opacity: 1 };

function settle(animations: (Animation | undefined)[]): Promise<unknown> {
  return Promise.all(animations.map((animation) => animation?.finished.catch(() => {})));
}

/**
 * The overlay over a list, after recent.design: an info column at the left and a stage with a card as the picture.
 * `items` finds the open item, so Forward to an item that the filters now hide still shows it. The arrows step through `shown`.
 */
export function Overlay<T extends Item>({
  routes,
  items,
  shown,
  shell,
  rowAttribute,
  stepsLabel,
  listTitle: preopenListTitle,
  initialId,
  info,
  stage,
  cardClassName,
}: {
  routes: OverlayRoutes;
  items: T[];
  shown: T[];
  /** The list behind the overlay. It moves right while an item is open. */
  shell: RefObject<HTMLElement | null>;
  /** The data attribute on each list row that holds the item id, such as `data-rule-id`. */
  rowAttribute: string;
  stepsLabel: string;
  /** The document title of the list, for close after a direct visit. */
  listTitle: string;
  /** The item of an item URL. The page HTML has the overlay open on it, and the script opens it with no motion. */
  initialId?: string;
  info: (item: T, heading: 'h1' | 'h2') => ReactNode;
  stage: (item: T) => ReactNode;
  cardClassName: string;
}) {
  const openId = useStore(routes.$open);
  const [displayedId, setDisplayedId] = useState<string | null>(initialId ?? null);
  // Until the script runs, CSS shows the closed dialog and shifts the list, so the HTML looks like the open overlay.
  const [preopen, setPreopen] = useState(Boolean(initialId));
  const dialog = useRef<HTMLDialogElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const infoColumn = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const phase = useRef<'closed' | 'open' | 'closing'>('closed');
  const direction = useRef(0);
  const listTitle = useRef('');
  const item = items.find((candidate) => candidate.id === displayedId);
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

    for (const column of [bar.current, infoColumn.current]) {
      column?.animate([{ transform: 'translateX(-100%)' }, { transform: 'none' }], enter);
    }
    shell.current?.animate([{ transform: 'none' }, { transform: `translateX(${listShift}px)` }], { ...enter, fill: 'forwards' });

    const row = rowFor(rowAttribute, id);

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
      const row = rowFor(rowAttribute, id);
      const end = row && card.current ? fromRow(row, card.current) : { transform: 'scale(0.96)' };

      await settle([
        scrim.current?.animate([{ opacity: 1 }, { opacity: 0 }], fade),
        infoColumn.current?.animate([{ transform: 'none' }, { transform: 'translateX(-100%)' }], fade),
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
    cue('close');
    await animateClose(id);

    // Forward during the close motion opens an item again, so the dialog stays.
    const reopened = routes.$open.get();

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
    // After previous and next, the row that opened the overlay is not the item on screen, so focus goes to the row of the last item shown.
    document.querySelector<HTMLElement>(`main a[href="${routes.path(id)}"]`)?.focus();
  };

  // Only a change of the open item runs this. It reads the store, because an item URL sets the store in the layout effect after this render.
  useEffect(() => {
    const openId = routes.$open.get();

    if (openId) {
      const from = displayedId ? shown.findIndex((candidate) => candidate.id === displayedId) : -1;
      const to = shown.findIndex((candidate) => candidate.id === openId);
      direction.current = phase.current === 'open' && from !== -1 && to !== -1 && from !== to ? Math.sign(to - from) : 0;
      setDisplayedId(openId);

      return;
    }

    if (phase.current === 'open' && displayedId) {
      void closeOverlay(displayedId);
    }
  }, [openId]);

  // Runs once for each item shown: the first one opens the dialog, a later one is a step.
  useLayoutEffect(() => {
    const element = dialog.current;

    if (!element || !item) {
      return;
    }

    if (phase.current === 'closed' && preopen) {
      listTitle.current = preopenListTitle;
      element.showModal();
      element.focus();
      phase.current = 'open';
      routes.$open.set(item.id);

      if (wide() && !reducedMotion()) {
        const shifted = { transform: `translateX(${listShift}px)` };
        shell.current?.animate([shifted, shifted], { duration: 0, fill: 'forwards' });
      }

      setPreopen(false);

      return;
    }

    if (phase.current === 'closed') {
      listTitle.current = document.title;
      document.title = `${item.title} · Lint Roller`;
      element.showModal();
      // The dialog itself takes focus, so the arrow keys work at once and Enter does not press the first button.
      element.focus();
      phase.current = 'open';
      cue('open');
      animateOpen(item.id);

      return;
    }

    document.title = `${item.title} · Lint Roller`;
    infoColumn.current?.scrollTo({ top: 0 });

    if (direction.current !== 0 && !reducedMotion()) {
      card.current?.animate([{ transform: `translateX(${direction.current * 16}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], {
        duration: 180,
        easing: 'ease-out',
      });
      infoColumn.current?.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 150, easing: 'ease-out' });
    }
  }, [displayedId]);

  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    // Alt and Cmd with an arrow key are the browser's Back and Forward. During the close motion a step would open the item again.
    if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey || phase.current !== 'open') {
      return;
    }

    // A held key repeats faster than React draws, so the step reads the open item from the store, not from the last render.
    const current = neighbours(shown, routes.$open.get() ?? '');
    const target = event.key === 'ArrowLeft' ? current.previous : event.key === 'ArrowRight' ? current.next : undefined;

    if (target) {
      event.preventDefault();
      routes.open(target.id);
    }
  };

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
        routes.close();
      }}
      // Escape on an open popover closes only the popover. A cancelled keydown sends no close request to the dialog.
      onKeyDownCapture={(event) => {
        const popover = document.querySelector<HTMLElement>(':popover-open');

        if (event.key === 'Escape' && popover) {
          event.preventDefault();
          popover.hidePopover();
        }
      }}
      onClose={() => phase.current === 'open' && routes.close()}
      onKeyDown={onKeyDown}
    >
      <div ref={scrim} className="overlay-scrim" onClick={() => routes.close()} />
      {item && (
        <div ref={panel} className="overlay-panel">
          <div ref={bar} className="overlay-bar">
            <nav aria-label={stepsLabel} className="control-group">
              <StepLink item={previous} routes={routes} label="Previous" shortcut="ArrowLeft" />
              <StepLink item={next} routes={routes} label="Next" shortcut="ArrowRight" />
            </nav>
            <button type="button" data-cuelume-press data-cuelume-release className="btn btn-ghost" onClick={() => routes.close()}>
              Close
            </button>
          </div>
          <div ref={infoColumn} className="overlay-info">
            {info(item, initialId ? 'h1' : 'h2')}
          </div>
          <div
            className="overlay-stage"
            onClick={(event) => {
              // On a phone the stage is part of the sheet, so only the wide layout closes on a click beside the card.
              if (event.target === event.currentTarget && wide()) {
                routes.close();
              }
            }}
          >
            <div ref={card} className={cardClassName}>
              {stage(item)}
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
