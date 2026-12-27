import { ChevronDown, ChevronLeft, ChevronRight, Hash, List } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CodeBlock } from '@/components/CodeBlock';
import { Link } from '@/components/Link';
import { RichText } from '@/components/RichText';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { DOC_PAGES } from '@/data/docs';
import { cn } from '@/lib/utils';

interface DocsPageProps {
  slug?: string;
}

export function DocsPage({ slug }: DocsPageProps) {
  const index = Math.max(
    0,
    DOC_PAGES.findIndex((p) => p.slug === (slug || 'getting-started')),
  );
  const page = DOC_PAGES[index] ?? DOC_PAGES[0];
  const prev = index > 0 ? DOC_PAGES[index - 1] : undefined;
  const next = index < DOC_PAGES.length - 1 ? DOC_PAGES[index + 1] : undefined;
  const categories = useMemo(() => Array.from(new Set(DOC_PAGES.map((p) => p.category))), []);

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState<string>(page?.sections[0]?.id ?? '');

  useEffect(() => {
    setMobileNavOpen(false);
    const hashId = window.location.hash.replace(/^#/, '');
    if (hashId) {
      const target = document.getElementById(hashId);
      if (target) {
        target.scrollIntoView({ behavior: 'auto', block: 'start' });
        setActiveSectionId(hashId);
        return;
      }
    }
    setActiveSectionId(page?.sections[0]?.id ?? '');
  }, [page]);

  useEffect(() => {
    if (!page) return;
    const elements = page.sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        const top = visible[0]?.target.id;
        if (top) setActiveSectionId(top);
      },
      { rootMargin: '-80px 0px -65% 0px', threshold: 0 },
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [page]);

  if (!page) return null;

  const sidebarContent = (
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
                    variant={active ? 'secondary' : 'ghost'}
                    size="sm"
                    nativeButton={false}
                    className="w-full justify-start"
                    render={
                      <Link to={`/docs/${item.slug}`} onClick={() => setMobileNavOpen(false)}>
                        {item.title}
                      </Link>
                    }
                  />
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:py-10">
      {/* Mobile collapsible docs navigation */}
      <div className="lg:hidden">
        <Button
          type="button"
          variant="outline"
          onClick={() => setMobileNavOpen((v) => !v)}
          className="w-full justify-between"
          aria-expanded={mobileNavOpen}
        >
          <span className="inline-flex items-center gap-2">
            <List className="size-4" />
            <span>Browse docs ({page.title})</span>
          </span>
          <ChevronDown
            className={cn('size-4 transition-transform', mobileNavOpen && 'rotate-180')}
          />
        </Button>
        {mobileNavOpen && (
          <div className="mt-2 rounded-xl border border-border bg-card p-4">{sidebarContent}</div>
        )}
      </div>

      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:col-span-3 lg:block">
        <div className="sticky top-20">{sidebarContent}</div>
      </aside>

      {/* Main Content */}
      <article className="doc-prose min-w-0 lg:col-span-7">
        <h1>{page.title}</h1>
        <p>
          <RichText text={page.summary} />
        </p>

        {page.sections.map((section) => (
          <section key={section.id} id={section.id}>
            <h2 className="group flex items-center gap-2">
              <span>{section.heading}</span>
              <a
                href={`#${section.id}`}
                aria-label={`Link to ${section.heading}`}
                className="text-muted-foreground opacity-0 transition-opacity hover:text-primary focus:opacity-100 group-hover:opacity-100"
              >
                <Hash className="size-4" />
              </a>
            </h2>
            <p>
              <RichText text={section.body} />
            </p>
            {section.bullets && (
              <ul className="list-disc">
                {section.bullets.map((b) => (
                  <li key={b}>
                    <RichText text={b} />
                  </li>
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
                        {row.map((cell, ci) => {
                          const header = section.table?.headers[ci] ?? String(ci);
                          return (
                            <td
                              key={`${header}-${cell}`}
                              className={ci === 0 ? 'font-mono text-foreground' : ''}
                            >
                              {ci === 0 ? cell : <RichText text={cell} />}
                            </td>
                          );
                        })}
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
              variant="outline"
              nativeButton={false}
              className="h-auto flex-col items-start gap-1 p-4 text-left"
              render={
                <Link to={`/docs/${prev.slug}`}>
                  <span className="inline-flex items-center gap-1 text-sm font-normal text-muted-foreground">
                    <ChevronLeft data-icon="inline-start" />
                    Previous
                  </span>
                  <span className="text-sm font-semibold text-foreground">{prev.title}</span>
                </Link>
              }
            />
          ) : (
            <div />
          )}
          {next && (
            <Button
              variant="outline"
              nativeButton={false}
              className="h-auto flex-col items-end gap-1 p-4 text-right"
              render={
                <Link to={`/docs/${next.slug}`}>
                  <span className="inline-flex items-center gap-1 text-sm font-normal text-muted-foreground">
                    Next
                    <ChevronRight data-icon="inline-end" />
                  </span>
                  <span className="text-sm font-semibold text-foreground">{next.title}</span>
                </Link>
              }
            />
          )}
        </div>
      </article>

      {/* On-page TOC with scroll-spy */}
      <aside className="hidden lg:col-span-2 lg:block">
        <div className="sticky top-20">
          <div className="mb-2 text-sm font-semibold text-foreground">On this page</div>
          <ul className="flex flex-col gap-1.5 border-l border-border text-sm">
            {page.sections.map((section) => {
              const active = activeSectionId === section.id;
              return (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    onClick={() => setActiveSectionId(section.id)}
                    className={cn(
                      '-ml-px block border-l-2 pl-3 transition-colors',
                      active
                        ? 'border-primary font-medium text-foreground'
                        : 'border-transparent text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {section.heading}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </aside>
    </div>
  );
}
