import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CodeBlock } from '../components/CodeBlock';
import { DOC_PAGES } from '../data/docs';
import { navigate } from '../lib/router';

interface DocsPageProps {
  slug?: string;
}

export function DocsPage({ slug }: DocsPageProps) {
  const index = Math.max(
    0,
    DOC_PAGES.findIndex((p) => p.slug === (slug || 'getting-started')),
  );
  const page = DOC_PAGES[index] ?? DOC_PAGES[0];
  if (!page) return null;
  const prev = index > 0 ? DOC_PAGES[index - 1] : undefined;
  const next = index < DOC_PAGES.length - 1 ? DOC_PAGES[index + 1] : undefined;

  const categories = Array.from(new Set(DOC_PAGES.map((p) => p.category)));

  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12">
      {/* Sticky Sidebar */}
      <aside className="lg:col-span-3">
        <div className="lg:sticky lg:top-20">
          <nav className="space-y-6" aria-label="Documentation sections">
            {categories.map((cat) => (
              <div key={cat}>
                <div className="mb-2 px-2 text-xs font-semibold text-[var(--ink-muted)]">{cat}</div>
                <ul className="space-y-0.5">
                  {DOC_PAGES.filter((p) => p.category === cat).map((item) => {
                    const active = item.slug === page.slug;
                    return (
                      <li key={item.slug}>
                        <button
                          type="button"
                          onClick={() => navigate(`/docs/${item.slug}`)}
                          className={`w-full cursor-pointer rounded-md px-2.5 py-1.5 text-left text-sm transition-colors ${
                            active
                              ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent)]'
                              : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]'
                          }`}
                        >
                          {item.title}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <article className="doc-prose min-w-0 lg:col-span-7">
        <div className="mb-2 text-xs font-medium text-[var(--accent)]">{page.category}</div>
        <h1>{page.title}</h1>
        <p className="text-[16px] leading-relaxed text-[var(--ink-secondary)]">{page.summary}</p>

        {page.sections.map((section) => (
          <section key={section.id} id={section.id}>
            <h2>{section.heading}</h2>
            <p>{section.body}</p>
            {section.bullets && (
              <ul className="list-disc">
                {section.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            )}
            {section.table && (
              <div className="overflow-x-auto">
                <table>
                  <thead>
                    <tr>
                      {section.table.headers.map((h) => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {section.table.rows.map((row) => (
                      <tr key={row.join('|')}>
                        {row.map((cell, ci) => (
                          <td
                            key={`${ci}-${cell}`}
                            className={ci === 0 ? 'font-mono text-[12.5px] text-[var(--ink)]' : ''}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {section.code && (
              <div className="my-4">
                <CodeBlock title={section.code.title} code={section.code.content} />
              </div>
            )}
          </section>
        ))}

        {/* Prev / Next */}
        <div className="mt-12 grid gap-3 border-t border-[var(--border)] pt-6 sm:grid-cols-2">
          {prev ? (
            <button
              type="button"
              onClick={() => navigate(`/docs/${prev.slug}`)}
              className="flex cursor-pointer flex-col items-start rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition-colors hover:border-[var(--border-strong)]"
            >
              <span className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                <ChevronLeft className="h-3.5 w-3.5" />
                Previous
              </span>
              <span className="mt-1 text-sm font-semibold text-[var(--ink)]">{prev.title}</span>
            </button>
          ) : (
            <div />
          )}
          {next && (
            <button
              type="button"
              onClick={() => navigate(`/docs/${next.slug}`)}
              className="flex cursor-pointer flex-col items-end rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 text-right transition-colors hover:border-[var(--border-strong)]"
            >
              <span className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </span>
              <span className="mt-1 text-sm font-semibold text-[var(--ink)]">{next.title}</span>
            </button>
          )}
        </div>
      </article>

      {/* On-page TOC */}
      <aside className="hidden lg:col-span-2 lg:block">
        <div className="sticky top-20">
          <div className="mb-2 text-xs font-semibold text-[var(--ink-muted)]">On this page</div>
          <ul className="space-y-1.5 border-l border-[var(--border)] pl-3 text-xs">
            {page.sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="block text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
                >
                  {section.heading}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
