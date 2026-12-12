import { useId, useRef, type ReactNode } from 'react';

const gap = 8;
const hideDelay = 120;

/**
 * A fact name with a dashed underline and a popover that explains the value of this rule.
 * A mouse shows the popover on hover. A click or a tap opens and closes it.
 * The popover is a native `popover="auto"`, so a click outside closes it. The overlay handles Escape (see `Overlay.tsx`).
 */
export function FactTerm({ children, note }: { children: ReactNode; note: ReactNode }) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const hideTimer = useRef(0);

  const isOpen = () => panel.current?.matches(':popover-open') ?? false;

  const show = () => {
    window.clearTimeout(hideTimer.current);

    const element = panel.current;
    const anchor = trigger.current;

    if (!element || !anchor || isOpen()) {
      return;
    }

    element.showPopover();

    // The popover sits under the name and stays inside the window.
    const rect = anchor.getBoundingClientRect();
    const left = Math.min(Math.max(gap, rect.left), window.innerWidth - element.offsetWidth - gap);
    element.style.left = `${Math.round(left)}px`;
    element.style.top = `${Math.round(rect.bottom + gap)}px`;
  };

  const hideSoon = () => {
    window.clearTimeout(hideTimer.current);
    // The delay lets the pointer move from the name into the popover.
    hideTimer.current = window.setTimeout(() => isOpen() && panel.current?.hidePopover(), hideDelay);
  };

  const hover = {
    onPointerEnter: (event: React.PointerEvent) => event.pointerType === 'mouse' && show(),
    onPointerLeave: (event: React.PointerEvent) => event.pointerType === 'mouse' && hideSoon(),
  };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="term"
        aria-describedby={id}
        {...hover}
        onFocus={(event) => event.currentTarget.matches(':focus-visible') && show()}
        onBlur={hideSoon}
        // A mouse opened the popover on hover, so its click keeps it open.
        onClick={(event) => (isOpen() && event.nativeEvent instanceof PointerEvent && event.nativeEvent.pointerType !== 'mouse' ? panel.current?.hidePopover() : show())}
      >
        {children}
      </button>
      <div ref={panel} id={id} popover="auto" className="term-popover" {...hover}>
        {note}
      </div>
    </>
  );
}
