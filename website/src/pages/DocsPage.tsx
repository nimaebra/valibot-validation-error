import { CodeBlock } from '@/components/CodeBlock';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { DOC_PAGES } from '@/data/docs';
import { navigate } from '@/lib/router';
import { ChevronLeft, ChevronRight } from 'lucide-react';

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
          <nav className="flex flex-col gap-6" aria-label="Documentation sections">
            {categories.map((cat) => (
              <div key={cat} className="flex flex-col gap-1">
                <div className="mb-1 px-2.5 text-sm font-semibold text-foreground">{cat}</div>
                <ul className="flex flex-col gap-0.5">
                  {DOC_PAGES.filter((p) => p.category === cat).map((item) => {
                    const active = item.slug === page.slug;
                    return (
                      <li key={item.slug}>
                        <Button
                          type="button"
                          variant={active ? 'secondary' : 'ghost'}
                          size="sm"
                          onClick={() => navigate(`/docs/${item.slug}`)}
                          className="w-full justify-start"
                        >
                          {item.title}
                        </Button>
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
        <h1>{page.title}</h1>
        <p>{page.summary}</p>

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
                            className={ci === 0 ? 'font-mono text-foreground' : ''}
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
                <CodeBlock
                  title={section.code.title}
                  language={section.code.title === 'terminal' ? 'bash' : 'ts'}
                  code={section.code.content}
                />
              </div>
            )}
          </section>
        ))}

        {/* Prev / Next */}
        <Separator className="mt-12" />
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {prev ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(`/docs/${prev.slug}`)}
              className="h-auto flex-col items-start gap-1 p-4 text-left"
            >
              <span className="inline-flex items-center gap-1 text-sm font-normal text-muted-foreground">
                <ChevronLeft data-icon="inline-start" />
                Previous
              </span>
              <span className="text-sm font-semibold text-foreground">{prev.title}</span>
            </Button>
          ) : (
            <div />
          )}
          {next && (
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(`/docs/${next.slug}`)}
              className="h-auto flex-col items-end gap-1 p-4 text-right"
            >
              <span className="inline-flex items-center gap-1 text-sm font-normal text-muted-foreground">
                Next
                <ChevronRight data-icon="inline-end" />
              </span>
              <span className="text-sm font-semibold text-foreground">{next.title}</span>
            </Button>
          )}
        </div>
      </article>

      {/* On-page TOC */}
      <aside className="hidden lg:col-span-2 lg:block">
        <div className="sticky top-20">
          <div className="mb-2 text-sm font-semibold text-foreground">On this page</div>
          <ul className="flex flex-col gap-1.5 border-l border-border pl-3 text-sm">
            {page.sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="block text-muted-foreground transition-colors hover:text-foreground"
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
