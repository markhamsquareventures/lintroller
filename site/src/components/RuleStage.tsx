import type { KeyedTokensInfo } from '@shikijs/magic-move/types';
import { ShikiMagicMovePrecompiled } from '@shikijs/magic-move/react';
import { useEffect, useState } from 'react';

const labels = ['Bad', 'Good'] as const;
const morph = { duration: 600, containerStyle: false };

function reducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
}

/**
 * The stage shows the bad example, then the good example, as one card. The switch, B, G and (with `spaceToggles`) Space change it.
 * Remount it with a `key` for each rule, so a new rule starts on Bad with no morph.
 */
export function RuleStage({ steps, spaceToggles = false }: { steps?: KeyedTokensInfo[]; spaceToggles?: boolean }) {
  const [step, setStep] = useState(0);
  // The first render shows the code as it is. Only a switch by the visitor plays the morph.
  const [animate, setAnimate] = useState(false);

  const show = (next: number) => {
    setAnimate(true);
    setStep(next);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.metaKey || event.ctrlKey || isTyping(event.target)) {
        return;
      }

      const onControl = event.target instanceof HTMLElement && event.target.closest('button, a');
      const key = event.key.toLowerCase();

      if (key === 'b' || key === 'g') {
        show(key === 'b' ? 0 : 1);
      } else if (key === ' ' && spaceToggles && !onControl) {
        event.preventDefault();
        setAnimate(true);
        setStep((current) => 1 - current);
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => window.removeEventListener('keydown', onKeyDown);
  }, [spaceToggles]);

  return (
    <figure className="stage-card">
      <figcaption className="flex items-center justify-between gap-4">
        <div className="control-group" role="group" aria-label="Example">
          {labels.map((label, index) => (
            <button
              key={label}
              type="button"
              className={step === index ? 'btn btn-primary' : 'btn btn-secondary'}
              aria-pressed={step === index}
              aria-keyshortcuts={label.charAt(0)}
              onClick={() => show(index)}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="label">{step === 0 ? 'What the rule reports' : 'What to write instead'}</span>
      </figcaption>
      <div className="stage-code">
        {steps ? (
          <ShikiMagicMovePrecompiled steps={steps} step={step} animate={animate && !reducedMotion()} options={morph} />
        ) : (
          <div className="h-24" />
        )}
      </div>
    </figure>
  );
}
