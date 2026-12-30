import { DOC_PAGES } from 'virtual:docs';
import { ChevronDown, ChevronLeft, ChevronRight, Link2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CodeBlock } from '@/components/CodeBlock';
import { useCopy } from '@/components/CopyButton';
import { Link } from '@/components/Link';
import { RichText } from '@/components/RichText';
import type { DocPage, DocSection } from '@/data/docs';
import { REPO_URL } from '@/lib/meta';
import { useHashScroll } from '@/lib/useHashScroll';
import { cn } from '@/lib/utils';

const pagerClass =
  'flex flex-col gap-1 rounded-lg border border-border bg-card p-4 transition-colors hover:bg-muted';

const CATEGORIES = Array.from(new Set(DOC_PAGES.map((page) => page.category)));

function DocsNav({ current, onNavigate }: { current: string; onNavigate?: () => void }) {
  return (
    <nav aria-label="Docs" className="grid gap-6 text-sm">
      {CATEGORIES.map((category) => (
        <div key={category}>
          <p className="px-2.5 font-semibold">{category}</p>
          <ul className="mt-1.5 grid gap-0.5">
            {DOC_PAGES.filter((page) => page.category === category).map((page) => {
              const active = page.slug === current;
              return (
                <li key={page.slug}>
                  <Link
                    to={`/docs/${page.slug}`}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex min-h-8 items-center rounded-md px-2.5 py-1 font-medium transition-colors max-lg:min-h-11',
                      active
                        ? 'bg-secondary'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    {page.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function HeadingLink({ section }: { section: DocSection }) {
  const [state, copy] = useCopy();
  return (
    <a
      href={`#${section.id}`}
      aria-label={`Copy link to ${section.heading}`}
      onClick={(event) => copy(event.currentTarget.href)}
      className="ml-1 inline-flex min-h-8 min-w-8 items-center justify-center gap-1 align-middle text-sm font-medium tracking-normal text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:min-h-11 pointer-coarse:min-w-11 pointer-coarse:opacity-100"
    >
      <Link2 className="size-4" aria-hidden="true" />
      <span aria-live="polite">
        {state === 'copied' && 'Link copied'}
        {state === 'failed' && "Couldn't copy"}
      </span>
    </a>
  );
}

function Section({ section }: { section: DocSection }) {
  return (
    <section aria-labelledby={section.id}>
      <h2 className="group">
        <span id={section.id}>{section.heading}</span>
        <HeadingLink section={section} />
      </h2>
      {section.body && (
        <p>
          <RichText text={section.body} />
        </p>
      )}
      {section.bullets && (
        <ul>
          {section.bullets.map((bullet) => (
            <li key={bullet}>
              <RichText text={bullet} />
            </li>
          ))}
        </ul>
      )}
      {section.groups?.map((group) => (
        <div key={group.heading}>
          {group.heading && <h3>{group.heading}</h3>}
          {group.intro && (
            <p>
              <RichText text={group.intro} />
            </p>
          )}
          <ul>
            {group.items.map((item) => (
              <li key={item.text}>
                <RichText text={item.text} />
                {item.children.length > 0 && (
                  <ul>
                    {item.children.map((child) => (
                      <li key={child}>
                        <RichText text={child} />
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
      {section.table && (
        // biome-ignore lint/a11y/noNoninteractiveTabindex: lets keyboard users scroll wide tables
        <div className="mt-5 overflow-x-auto" tabIndex={0}>
          <table
            className={cn(
              'data-table',
              section.table.headers.length > 3 ? 'min-w-[48rem]' : 'min-w-[34rem]',
            )}
          >
            <thead>
              <tr>
                {section.table.headers.map((header) => (
                  <th key={header} scope="col">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {section.table.rows.map((row) => (
                <tr key={row.join('|')}>
                  {row.map((cell, index) => (
                    <td key={section.table?.headers[index]}>
                      <RichText text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {section.code && (
        <CodeBlock
          className="mt-5"
          title={section.code.title}
          code={section.code.content}
          html={section.code.html}
        />
      )}
    </section>
  );
}

function useActiveSection(page: DocPage): string | undefined {
  const [active, setActive] = useState(page.sections[0]?.id);

  useEffect(() => {
    setActive(page.sections[0]?.id);
    const headings = page.sections
      .map((section) => document.getElementById(section.id))
      .filter((element) => element !== null);
    const update = () => {
      const passed = headings.filter((heading) => heading.getBoundingClientRect().top < 140);
      setActive((passed.at(-1) ?? headings[0])?.id);
    };
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [page]);

  return active;
}

export function DocsPage({ slug }: { slug: string }) {
  const index = DOC_PAGES.findIndex((entry) => entry.slug === slug);
  const page = DOC_PAGES[index];
  if (!page) throw new Error(`Unknown docs page: ${slug}`);
  const previous = DOC_PAGES[index - 1];
  const next = DOC_PAGES[index + 1];

  const [navOpen, setNavOpen] = useState(false);
  const active = useActiveSection(page);

  useHashScroll();

  const editUrl = useMemo(
    () =>
      `${REPO_URL}/edit/main/${slug === 'changelog' ? 'CHANGELOG.md' : 'website/src/data/docs.ts'}`,
    [slug],
  );

  return (
    <div className="wrap grid gap-x-10 gap-y-6 py-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:py-10 xl:grid-cols-[15rem_minmax(0,1fr)_12rem]">
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setNavOpen((open) => !open)}
          aria-expanded={navOpen}
          aria-controls="docs-nav"
          className="flex min-h-12 w-full cursor-pointer items-center justify-between rounded-lg border border-border bg-card px-4 text-sm font-semibold"
        >
          Browse docs
          <ChevronDown className={cn('size-5', navOpen && 'rotate-180')} aria-hidden="true" />
        </button>
        <div
          id="docs-nav"
          hidden={!navOpen}
          className="mt-2 rounded-xl border border-border bg-card p-3"
        >
          <DocsNav current={slug} onNavigate={() => setNavOpen(false)} />
        </div>
      </div>

      <aside className="hidden lg:block">
        <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto p-1">
          <DocsNav current={slug} />
        </div>
      </aside>

      <article className="doc-prose min-w-0">
        <h1>{page.title}</h1>
        <p className="text-muted-foreground">
          <RichText text={page.summary} />
        </p>
        {page.sections.map((section) => (
          <Section key={section.id} section={section} />
        ))}

        <footer className="mt-14 border-t border-border pt-5">
          <a href={editUrl} className="text-link inline-flex min-h-11 items-center">
            Edit this page on GitHub
          </a>
          <nav aria-label="Previous and next page" className="mt-3 grid gap-3 sm:grid-cols-2">
            {previous && (
              <Link to={`/docs/${previous.slug}`} className={pagerClass}>
                <span className="flex items-center gap-1 text-sm text-muted-foreground">
                  <ChevronLeft className="size-4" aria-hidden="true" />
                  Previous
                </span>
                <span className="text-sm font-semibold">{previous.title}</span>
              </Link>
            )}
            {next && (
              <Link
                to={`/docs/${next.slug}`}
                className={cn(pagerClass, 'items-end text-right sm:col-start-2')}
              >
                <span className="flex items-center gap-1 text-sm text-muted-foreground">
                  Next
                  <ChevronRight className="size-4" aria-hidden="true" />
                </span>
                <span className="text-sm font-semibold">{next.title}</span>
              </Link>
            )}
          </nav>
        </footer>
      </article>

      <aside className="hidden xl:block">
        <nav
          aria-label="On this page"
          className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto p-1 text-sm"
        >
          <p className="font-semibold">On this page</p>
          <ul className="mt-2 border-l border-border">
            {page.sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  aria-current={active === section.id ? 'location' : undefined}
                  className={cn(
                    '-ml-px block border-l-2 py-1 pl-3 transition-colors',
                    active === section.id
                      ? 'border-primary font-medium'
                      : 'border-transparent text-muted-foreground hover:text-foreground',
                  )}
                >
                  {section.heading}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
    </div>
  );
}
