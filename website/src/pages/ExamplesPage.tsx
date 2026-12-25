import { Play } from 'lucide-react';
import { useState } from 'react';
import { CodeBlock } from '../components/CodeBlock';
import { EXAMPLES, EXAMPLE_CATEGORIES, type ExampleCategory } from '../data/examples';
import { navigate } from '../lib/router';

export function ExamplesPage() {
  const [category, setCategory] = useState<ExampleCategory>('All');

  const visible = category === 'All' ? EXAMPLES : EXAMPLES.filter((ex) => ex.category === category);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--ink)] sm:text-4xl">
          Examples
        </h1>
        <p className="mt-2.5 text-[15.5px] leading-relaxed text-[var(--ink-secondary)]">
          Practical recipes for privacy redaction, form validation, RFC 9457 APIs, CLI diagnostics,
          i18n presets, and Standard Schema v1. Open any supported example straight in the live
          playground.
        </p>
      </div>

      <div className="mt-7 flex flex-wrap gap-2">
        {EXAMPLE_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`cursor-pointer rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
              category === cat
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {visible.map((ex) => (
          <article
            key={ex.id}
            className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-[var(--ink)]">{ex.title}</h2>
                  <span className="rounded border border-[var(--border)] bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
                    {ex.category}
                  </span>
                </div>
                <p className="mt-1 text-sm text-[var(--ink-secondary)]">{ex.description}</p>
              </div>
              {ex.presetId && (
                <button
                  type="button"
                  onClick={() => navigate('/playground', { hash: `#preset=${ex.presetId}` })}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--canvas)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  <Play className="h-3 w-3" />
                  <span>Open in Playground</span>
                </button>
              )}
            </div>

            <div className="flex flex-1 flex-col gap-3 p-4">
              <CodeBlock compact title="usage.ts" code={ex.code} />
              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-3">
                <div className="mb-1.5 text-[11px] font-semibold text-[var(--ink-muted)]">
                  Output preview
                </div>
                <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-[12px] leading-relaxed text-[var(--ink)]">
                  {ex.preview}
                </pre>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
