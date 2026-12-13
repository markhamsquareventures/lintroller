import { useStore } from '@nanostores/react';
import { useEffect, useId, useState, type ReactNode } from 'react';
import type { RuleItem } from '../lib/browse.ts';
import { $cart, startCart, withCart } from '../lib/cart.ts';
import {
  checkout,
  choicesSearch,
  defaultChoices,
  isLayoutPath,
  layoutDefaults,
  layoutKeysFor,
  layoutValue,
  optionValue,
  orList,
  parseChoices,
  parseOptionValue,
  type Choices,
  type LayoutKey,
  type RuleMeta,
  type RuleOption,
  type RuleSource,
} from '../lib/checkout.ts';
import { layerLabels, ruleCount } from '../lib/labels.ts';
import { SiteHeader } from './SiteHeader.tsx';
import { writeSearch } from '../lib/search-params.ts';

type Loaded = Pick<RuleSource, 'files' | 'helperFiles'>;

const layoutLabels: Record<LayoutKey, string> = {
  models: 'Models path',
  controllers: 'Controllers path',
  actions: 'Actions path',
  gateways: 'Gateways path',
  pages: 'Inertia pages path',
};
const linterLabels = { eslint: 'ESLint', oxlint: 'oxlint' };

/** The page island: the shared header, then the steps. The header renders before the cart loads, as on the index. */
export default function Checkout({ rules, metas }: { rules: RuleItem[]; metas: RuleMeta[] }) {
  const cart = useStore($cart, { ssr: 'initial' });

  return (
    <>
      <SiteHeader rules={rules} cart={cart} />
      <main className="mx-auto max-w-3xl px-4 pt-8 pb-16 lg:px-8">
        <div className="grid gap-8">
          <h1 className="text-lg tracking-[-0.45px]">Set up your rules</h1>
          <Steps rules={rules} metas={metas} cart={cart} />
        </div>
      </main>
    </>
  );
}

function Steps({ rules, metas, cart }: { rules: RuleItem[]; metas: RuleMeta[]; cart: string[] }) {
  // The cart and the choices load after hydration, so the page waits for them instead of showing a wrong empty state.
  const [ready, setReady] = useState(false);
  const [choices, setChoices] = useState<Choices>(defaultChoices);
  const [loaded, setLoaded] = useState<Record<string, Loaded>>({});
  const [failed, setFailed] = useState(false);
  const chosen = cart.flatMap((id) => metas.filter((meta) => meta.id === id));

  useEffect(() => {
    const stop = startCart(rules.map((rule) => rule.id));
    setChoices(parseChoices(window.location.search, metas));
    setReady(true);

    return stop;
  }, [rules, metas]);

  useEffect(() => {
    if (ready) {
      writeSearch(window, choicesSearch(window.location.search, choices, metas));
    }
  }, [ready, choices, metas]);

  useEffect(() => {
    const missing = cart.filter((id) => !loaded[id]);

    if (missing.length === 0) {
      return;
    }

    Promise.all(missing.map((id) => fetch(`/checkout/${id}.json`).then((response) => (response.ok ? response.json() : Promise.reject()))))
      .then((items: Loaded[]) => setLoaded((current) => ({ ...current, ...Object.fromEntries(missing.map((id, index) => [id, items[index]])) })))
      .catch(() => setFailed(true));
  }, [cart, loaded]);

  if (!ready) {
    return null;
  }

  if (chosen.length === 0) {
    return (
      <div className="grid justify-items-start gap-4">
        <p className="text-muted">No rules yet.</p>
        <a href="/" data-cuelume-press data-cuelume-release className="btn btn-primary">
          Browse rules
        </a>
      </div>
    );
  }

  const sources = chosen.flatMap((meta) => (loaded[meta.id] ? [{ ...meta, ...loaded[meta.id] }] : []));
  const result = sources.length === chosen.length ? checkout(sources, choices) : null;
  const hasJs = chosen.some((meta) => meta.engine === 'js');
  const withOptions = chosen.filter((meta) => meta.options.length > 0);
  const layoutKeys = layoutKeysFor(chosen);
  let step = 0;

  return (
    <div className="grid gap-12">
      <section aria-labelledby="chosen-title" className="grid gap-3">
        <div className="flex items-center justify-between gap-4">
          <h2 id="chosen-title" className="text-sm">
            {ruleCount(chosen.length)}
          </h2>
          <a href={`/${withCart('', cart)}`} data-cuelume-press data-cuelume-release className="btn btn-ghost -mr-2">
            Change rules
          </a>
        </div>
        <ul className="border-t border-line">
          {chosen.map((meta) => (
            <li key={meta.id} className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-line py-2">
              <a href={`/rules/${meta.id}/`}>{meta.title}</a>
              <span className="text-muted">
                {layerLabels[rules.find((rule) => rule.id === meta.id)?.layer ?? '']} · {meta.engine === 'js' ? linterLabels[choices.linter] : 'PHPStan'}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {hasJs && (
        <Step number={++step} title="Choose a linter">
          <p className="text-muted">One rule file runs in both. Pick the one that the project uses.</p>
          <div className="control-group justify-self-start" role="group" aria-label="Linter">
            {(['eslint', 'oxlint'] as const).map((linter) => (
              <button
                key={linter}
                type="button"
                aria-pressed={choices.linter === linter}
                data-cuelume-toggle
                className={choices.linter === linter ? 'btn btn-primary' : 'btn btn-secondary'}
                onClick={() => setChoices({ ...choices, linter })}
              >
                {linterLabels[linter]}
              </button>
            ))}
          </div>
        </Step>
      )}

      {(withOptions.length > 0 || layoutKeys.length > 0) && (
        <Step number={++step} title="Set the options">
          <p className="text-muted">The files below change as you type. A shared link keeps the values.</p>
          <div className="grid gap-6">
            {withOptions.map((meta) => (
              <fieldset key={meta.id} className="grid gap-2">
                <legend className="label mb-2">{meta.title}</legend>
                {meta.options.map((option) => (
                  <OptionField
                    key={option.name}
                    option={option}
                    value={optionValue(choices, meta, option)}
                    onChange={(value) => setChoices({ ...choices, options: { ...choices.options, [meta.id]: { ...choices.options[meta.id], [option.name]: value } } })}
                  />
                ))}
              </fieldset>
            ))}
            {layoutKeys.length > 0 && (
              <fieldset className="grid gap-2">
                <legend className="label mb-2">Project layout</legend>
                {layoutKeys.map((key) => (
                  <PathField key={key} label={layoutLabels[key]} value={layoutValue(choices, key)} fallback={layoutDefaults[key]} onChange={(value) => setChoices({ ...choices, layout: { ...choices.layout, [key]: value } })} />
                ))}
              </fieldset>
            )}
          </div>
        </Step>
      )}

      {failed ? (
        <p role="alert" className="text-muted">
          The rule files did not load. Reload the page to try again.
        </p>
      ) : !result ? (
        <p className="text-muted">Loading the rule files…</p>
      ) : (
        <>
          <Step number={++step} title="Let your agent set it up">
            <p className="text-muted">The prompt holds every command, edit and file below. Paste it into your coding agent, or do the steps yourself.</p>
            <CodeBlock title="Setup prompt" code={result.prompt} wrap />
          </Step>

          <Step number={++step} title="Install the tools">
            <p className="text-muted">Skip a command when the project already has the tool.{hasJs ? ' A JS rule needs Node 22.18 or later.' : ''}</p>
            {result.install.map((item) => (
              <div key={item.command} className="grid gap-2">
                <CodeBlock title={item.label} code={item.command} />
                {item.note && <p className="text-muted">{item.note}</p>}
              </div>
            ))}
          </Step>

          <Step number={++step} title="Edit the project files">
            {result.edits.map((edit) => (
              <div key={edit.file} className="grid gap-3">
                <CodeBlock title={edit.where ? `${edit.file}, in ${edit.where}` : `${edit.file}, merge into the file`} code={edit.add} />
                {edit.names.length > 1 && <p className="text-muted">Merge it into the file that the project has: {orList(edit.names)}.</p>}
                {edit.note && <p className="text-muted">{edit.note}</p>}
                {edit.create && (
                  <details className="group">
                    <summary data-cuelume-press data-cuelume-release className="btn btn-ghost -ml-2 cursor-pointer list-none">
                      <svg aria-hidden="true" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" className="size-3 text-muted transition-transform group-open:rotate-90 motion-reduce:transition-none">
                        <path d="M4.5 3 7.5 6 4.5 9" />
                      </svg>
                      Don't have these files yet?
                    </summary>
                    <div className="mt-2">
                      <CodeBlock title={`${edit.file}, the whole file`} code={edit.create} />
                    </div>
                  </details>
                )}
                {edit.then && <CodeBlock title="Then run" code={edit.then} />}
              </div>
            ))}
          </Step>

          <Step number={++step} title="Create the files">
            <p className="text-muted">Each path starts at the project root.</p>
            {result.files.map((item) => (
              <CodeBlock key={item.path} title={item.path} code={item.content} />
            ))}
          </Step>

          <Step number={++step} title="Run the checks">
            <p className="text-muted">Each error names the rule and links to its page.</p>
            {result.run.map((item) => (
              <CodeBlock key={item.command} title={item.label} code={item.command} />
            ))}
          </Step>
        </>
      )}
    </div>
  );
}

function Step({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  const id = useId();

  return (
    <section aria-labelledby={id} className="grid gap-3">
      <h2 id={id} className="flex gap-2 text-sm">
        <span className="text-muted tabular-nums">{number}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function OptionField({ option, value, onChange }: { option: RuleOption; value: string | number | boolean; onChange: (value: string | number | boolean) => void }) {
  const id = useId();
  const [raw, setRaw] = useState(String(value));
  const invalid = parseOptionValue(option, raw) === null;

  if (option.type === 'boolean') {
    return (
      <label htmlFor={id} className="flex h-8 cursor-pointer items-center gap-2">
        <input id={id} type="checkbox" data-cuelume-toggle className="checkbox" checked={value === true} onChange={(event) => onChange(event.target.checked)} />
        {option.name}
        <span className="text-muted">{option.description}</span>
      </label>
    );
  }

  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="control-group label justify-self-start pl-2">
        <span className="shrink-0">{option.name}</span>
        <input
          id={id}
          type={option.type === 'integer' ? 'number' : 'text'}
          inputMode={option.type === 'integer' ? 'numeric' : undefined}
          min={option.type === 'integer' ? 0 : undefined}
          className="field ml-1 w-24 max-sm:h-11"
          value={raw}
          aria-invalid={invalid}
          aria-describedby={`${id}-help`}
          onChange={(event) => {
            setRaw(event.target.value);
            const parsed = parseOptionValue(option, event.target.value);

            if (parsed !== null) {
              onChange(parsed);
            }
          }}
        />
      </label>
      <p id={`${id}-help`} className="text-muted">
        {invalid ? (option.type === 'integer' ? 'Use a whole number.' : 'Use letters, numbers, dots, dashes and slashes.') : `${option.description} Default ${String(option.default)}.`}
      </p>
    </div>
  );
}

function PathField({ label, value, fallback, onChange }: { label: string; value: string; fallback: string; onChange: (value: string) => void }) {
  const id = useId();
  const [raw, setRaw] = useState(value);
  const invalid = !isLayoutPath(raw);

  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="control-group label w-full pl-2 sm:w-auto sm:justify-self-start">
        <span className="shrink-0">{label}</span>
        <input
          id={id}
          type="text"
          spellCheck={false}
          className="field ml-1 w-full min-w-0 font-mono max-sm:h-11 sm:w-64"
          value={raw}
          aria-invalid={invalid}
          aria-describedby={`${id}-help`}
          onChange={(event) => {
            setRaw(event.target.value);

            if (isLayoutPath(event.target.value)) {
              onChange(event.target.value);
            }
          }}
        />
      </label>
      <p id={`${id}-help`} className="text-muted">
        {invalid ? `Use a path from the project root, like ${fallback}.` : `From the project root. Default ${fallback}.`}
      </p>
    </div>
  );
}

function CopyButton({ text, label, copiedLabel }: { text: string; label: string; copiedLabel: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <button type="button" data-cuelume-press data-cuelume-release className="btn btn-secondary" onClick={copy}>
        {copied ? 'Copied' : label}
      </button>
      <span role="status" className="sr-only">
        {copied ? copiedLabel : ''}
      </span>
    </>
  );
}

function CodeBlock({ title, code, wrap = false }: { title: string; code: string; wrap?: boolean }) {
  return (
    <figure className="min-w-0 rounded-sm border border-line bg-raised">
      <figcaption className="flex items-center justify-between gap-4 border-b border-line py-0.5 pr-0.5 pl-3">
        <span className="min-w-0 font-mono break-all text-muted">{title}</span>
        <CopyButton text={code} label="Copy" copiedLabel={`${title} copied.`} />
      </figcaption>
      <pre className={`max-h-96 overflow-auto p-3 font-mono text-[11px] leading-5 ${wrap ? 'whitespace-pre-wrap' : ''}`}>
        <code>{code.trimEnd()}</code>
      </pre>
    </figure>
  );
}
