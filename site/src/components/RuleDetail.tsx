import type { ReactNode } from 'react';
import type { RuleItem } from '../lib/browse.ts';
import { toggleRule } from '../lib/cart.ts';

/** The title, the summary and the Add button come from the row data, so the overlay shows them before the body loads. */
export function RuleDetail({
  rule,
  added,
  heading: Heading,
  headingId,
  children,
}: {
  rule: RuleItem;
  added: boolean;
  heading: 'h1' | 'h2';
  headingId?: string;
  children: ReactNode;
}) {
  return (
    <article className="grid grid-cols-[minmax(0,1fr)] gap-8">
      <div className="grid justify-items-start gap-4">
        <div className="grid gap-2">
          <Heading id={headingId} className="text-lg tracking-[-0.45px]">
            {rule.title}
          </Heading>
          <p className="text-sm text-muted">{rule.summary}</p>
        </div>
        <div className={added ? 'control-group border-ink' : 'control-group'}>
          <button type="button" className={added ? 'btn btn-primary' : 'btn btn-secondary'} onClick={() => toggleRule(rule.id)}>
            {added ? 'Remove from selections' : 'Add to selections'}
          </button>
        </div>
      </div>
      {children}
    </article>
  );
}
