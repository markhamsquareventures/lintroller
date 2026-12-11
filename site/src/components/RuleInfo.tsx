import type { RuleItem } from '../lib/browse.ts';
import { toggleRule } from '../lib/cart.ts';
import type { RuleDetailData } from '../lib/rule-detail.ts';

/** The info column. The title, the summary and the Add button come from the row data, so the overlay shows them before the detail loads. */
export function RuleInfo({
  rule,
  added,
  heading: Heading,
  headingId,
  detail,
}: {
  rule: RuleItem;
  added: boolean;
  heading: 'h1' | 'h2';
  headingId?: string;
  detail?: RuleDetailData;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8">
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

      {detail ? (
        <div className="fade-in grid grid-cols-[minmax(0,1fr)] gap-8">
          <Facts facts={detail.facts} />
          <div className="rule-body" dangerouslySetInnerHTML={{ __html: detail.prose }} />
          {detail.options.length > 0 && <Options options={detail.options} />}
        </div>
      ) : (
        <p className="text-muted" role="status">
          Loading the rule.
        </p>
      )}
    </div>
  );
}

function Facts({ facts }: { facts: RuleDetailData['facts'] }) {
  return (
    <dl className="facts">
      <dt>Layer</dt>
      <dd>
        <a href={facts.layer.href}>{facts.layer.label}</a>
      </dd>
      <dt>Concern</dt>
      <dd>
        <a href={facts.concern.href}>{facts.concern.label}</a>
      </dd>
      <dt>Engine</dt>
      <dd>
        <a href={facts.engine.href}>{facts.engine.label}</a>
      </dd>
      <dt>Helpers</dt>
      <dd>{facts.helpers.length > 0 ? facts.helpers.map((helper) => <code key={helper}>{helper}</code>) : 'None'}</dd>
      <dt>Collections</dt>
      <dd>
        {facts.collections.length > 0
          ? facts.collections.map((collection) => (
              <a key={collection.href} href={collection.href}>
                {collection.label}
              </a>
            ))
          : 'None'}
      </dd>
      <dt>Status</dt>
      <dd>
        {facts.replacedBy ? (
          <span>
            Deprecated, replaced by <a href={facts.replacedBy.href}>{facts.replacedBy.label}</a>
          </span>
        ) : (
          'Active'
        )}
      </dd>
      <dt>Added</dt>
      <dd>
        <time dateTime={facts.since}>{facts.added}</time>
      </dd>
      <dt>Author</dt>
      <dd>
        <a href={facts.author.href}>{facts.author.label}</a>
      </dd>
      {facts.source && (
        <>
          <dt>Source</dt>
          <dd>
            <a href={facts.source.href}>{facts.source.label}</a>
          </dd>
        </>
      )}
    </dl>
  );
}

function Options({ options }: { options: RuleDetailData['options'] }) {
  return (
    <div className="rule-body">
      <h2>Options</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Type</th>
            <th scope="col">Default</th>
            <th scope="col">Description</th>
          </tr>
        </thead>
        <tbody>
          {options.map((option) => (
            <tr key={option.name}>
              <td>
                <code>{option.name}</code>
              </td>
              <td>{option.type}</td>
              <td>
                <code>{option.default}</code>
              </td>
              <td>{option.description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
