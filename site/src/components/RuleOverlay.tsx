import { useStore } from '@nanostores/react';
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { neighbours, type RuleItem } from '../lib/browse.ts';
import { $overlay, closeRule, openRule, rulePath } from '../lib/overlay.ts';
import { RuleDetail } from './RuleDetail.tsx';

const bodies = new Map<string, Promise<string>>();

/** The static rule page holds the rule body in `[data-rule-body]`. The promise is kept, so a hover starts the fetch and the click reuses it. */
export function loadRuleBody(id: string): Promise<string> {
  const cached = bodies.get(id);

  if (cached) {
    return cached;
  }

  const body = fetch(rulePath(id))
    .then((response) => (response.ok ? response.text() : Promise.reject(new Error(`HTTP ${response.status}`))))
    .then((html) => new DOMParser().parseFromString(html, 'text/html').querySelector('[data-rule-body]')?.innerHTML ?? Promise.reject(new Error('No rule body')));

  // A failed fetch is not kept, so the next open tries again.
  body.catch(() => bodies.delete(id));
  bodies.set(id, body);

  return body;
}

/** `rules` finds the open rule, so Forward to a rule that the filters now hide still shows it. The arrows step through `shown`. */
export function RuleOverlay({ rules, shown, cart }: { rules: RuleItem[]; shown: RuleItem[]; cart: string[] }) {
  const openId = useStore($overlay);
  const dialog = useRef<HTMLDialogElement>(null);
  const listTitle = useRef('');
  const lastShown = useRef<string | null>(null);
  const [body, setBody] = useState<{ id: string; html: string } | null>(null);
  const rule = rules.find((item) => item.id === openId);
  const { previous, next } = openId ? neighbours(shown, openId) : {};

  useEffect(() => {
    const element = dialog.current;

    if (!element) {
      return;
    }

    if (rule && !element.open) {
      listTitle.current = document.title;
      element.showModal();
      // The dialog itself takes focus, so the arrow keys work at once and Enter does not press the first button.
      element.focus();
    }

    if (!rule && element.open) {
      element.close();
    }

    if (rule) {
      lastShown.current = rule.id;
      document.title = `${rule.title} · LintRoller`;
      element.scrollTop = 0;
    } else if (lastShown.current) {
      document.title = listTitle.current;
      // After previous and next, the row that opened the overlay is not the rule on screen, so focus goes to the row of the last rule shown.
      document.querySelector<HTMLElement>(`main a[href="${rulePath(lastShown.current)}"]`)?.focus();
      lastShown.current = null;
    }
  }, [rule]);

  useEffect(() => {
    if (!openId) {
      return;
    }

    let current = true;

    loadRuleBody(openId).then(
      (html) => current && setBody({ id: openId, html }),
      () => current && window.location.assign(rulePath(openId)),
    );

    return () => {
      current = false;
    };
  }, [openId]);

  // Escape closes the dialog first. The history entry then goes back, and the popstate listener clears the store.
  const onClose = () => closeRule();

  const onBackdrop = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) {
      closeRule();
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    // Alt and Cmd with an arrow key are the browser's Back and Forward.
    if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) {
      return;
    }

    const target = event.key === 'ArrowLeft' ? previous : event.key === 'ArrowRight' ? next : undefined;

    if (target) {
      event.preventDefault();
      openRule(target.id);
    }
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="overlay-title"
      tabIndex={-1}
      className="overlay"
      onClose={onClose}
      onClick={onBackdrop}
      onKeyDown={onKeyDown}
    >
      {rule && (
        <div className="grid min-h-full grid-cols-[minmax(0,1fr)] content-start gap-8 px-4 pt-3 pb-16 sm:px-8">
          <div className="sticky top-0 z-10 -mx-4 flex items-center justify-between gap-4 bg-surface/90 px-4 py-2 backdrop-blur sm:-mx-8 sm:px-8">
            <div className="control-group">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={!previous}
                aria-keyshortcuts="ArrowLeft"
                onClick={() => previous && openRule(previous.id)}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={!next}
                aria-keyshortcuts="ArrowRight"
                onClick={() => next && openRule(next.id)}
              >
                Next
              </button>
            </div>
            <button type="button" className="btn btn-ghost" onClick={() => closeRule()}>
              Close
            </button>
          </div>
          <RuleDetail rule={rule} added={cart.includes(rule.id)} heading="h2" headingId="overlay-title">
            {body?.id === rule.id ? (
              <div className="fade-in grid grid-cols-[minmax(0,1fr)] gap-8" dangerouslySetInnerHTML={{ __html: body.html }} />
            ) : (
              <p className="text-muted" role="status">
                Loading the rule.
              </p>
            )}
          </RuleDetail>
        </div>
      )}
    </dialog>
  );
}
