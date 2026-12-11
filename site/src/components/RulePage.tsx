import { useStore } from '@nanostores/react';
import { useEffect, type ReactNode } from 'react';
import type { RuleItem } from '../lib/browse.ts';
import { $cart, startCart } from '../lib/cart.ts';
import { rulePath } from '../lib/overlay.ts';
import { RuleDetail } from './RuleDetail.tsx';
import { SiteHeader } from './SiteHeader.tsx';

type Link = { id: string; title: string };

/** The standalone rule page. The body is static HTML from the page, passed in as children. */
export default function RulePage({
  rules,
  rule,
  previous,
  next,
  children,
}: {
  rules: RuleItem[];
  rule: RuleItem;
  previous?: Link;
  next?: Link;
  children: ReactNode;
}) {
  const cart = useStore($cart, { ssr: 'initial' });

  useEffect(() => startCart(rules.map((item) => item.id)), [rules]);

  // A reload while the overlay is open makes this page, and the list entry before it shares the history. Back then changes only the address, so the page loads it.
  useEffect(() => {
    const onPopState = () => {
      if (window.location.pathname !== rulePath(rule.id)) {
        window.location.reload();
      }
    };

    window.addEventListener('popstate', onPopState);

    return () => window.removeEventListener('popstate', onPopState);
  }, [rule.id]);

  return (
    <>
      <SiteHeader rules={rules} cart={cart} />
      <main className="mx-auto grid max-w-160 gap-8 px-4 pt-8 pb-24 sm:pt-12">
        <a href="/" className="btn btn-ghost -mx-2 justify-self-start">
          All rules
        </a>
        <RuleDetail rule={rule} added={cart.includes(rule.id)} heading="h1">
          {children}
        </RuleDetail>
        <nav aria-label="Other rules" className="grid grid-cols-2 gap-4 border-t border-line pt-4">
          {previous && (
            <a href={rulePath(previous.id)} className="grid gap-1 rounded-xs p-2 hover:bg-ink/8">
              <span className="label">Previous</span>
              <span>{previous.title}</span>
            </a>
          )}
          {next && (
            <a href={rulePath(next.id)} className="col-start-2 grid gap-1 rounded-xs p-2 text-right hover:bg-ink/8">
              <span className="label">Next</span>
              <span>{next.title}</span>
            </a>
          )}
        </nav>
      </main>
    </>
  );
}
