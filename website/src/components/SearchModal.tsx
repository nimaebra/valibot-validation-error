import { ArrowRight, BookOpen, Code2, Hash, Search } from 'lucide-react';
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from '@/components/Link';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { DOC_PAGES } from '@/data/docs';
import { EXAMPLES } from '@/data/examples';
import { navigate } from '@/lib/router';
import { cn } from '@/lib/utils';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
}

interface SearchHit {
  kind: 'doc' | 'section' | 'example';
  id: string;
  title: string;
  subtitle: string;
  path: string;
  hash?: string;
}

export function SearchModal({ open, onClose }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<Array<HTMLAnchorElement | null>>([]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      const timer = window.setTimeout(() => inputRef.current?.focus(), 30);
      return () => window.clearTimeout(timer);
    }
  }, [open]);

  const results = useMemo<SearchHit[]>(() => {
    const q = query.trim().toLowerCase();
    const hits: SearchHit[] = [];

    for (const page of DOC_PAGES) {
      if (!q || page.title.toLowerCase().includes(q) || page.summary.toLowerCase().includes(q)) {
        hits.push({
          kind: 'doc',
          id: `doc-${page.slug}`,
          title: page.title,
          subtitle: page.summary,
          path: `/docs/${page.slug}`,
        });
      }

      if (q) {
        for (const section of page.sections) {
          if (
            section.heading.toLowerCase().includes(q) ||
            section.body.toLowerCase().includes(q) ||
            section.code?.content.toLowerCase().includes(q)
          ) {
            hits.push({
              kind: 'section',
              id: `sec-${page.slug}-${section.id}`,
              title: `${page.title} › ${section.heading}`,
              subtitle: section.body,
              path: `/docs/${page.slug}`,
              hash: `#${section.id}`,
            });
          }
        }
      }
    }

    for (const ex of EXAMPLES) {
      if (
        !q ||
        ex.title.toLowerCase().includes(q) ||
        ex.description.toLowerCase().includes(q) ||
        ex.category.toLowerCase().includes(q)
      ) {
        hits.push({
          kind: 'example',
          id: `ex-${ex.id}`,
          title: ex.title,
          subtitle: ex.description,
          path: ex.presetId ? '/playground' : '/examples',
          hash: ex.presetId ? `#preset=${ex.presetId}` : undefined,
        });
      }
    }

    return hits.slice(0, 14);
  }, [query]);

  const handleQueryChange = (nextQuery: string) => {
    setQuery(nextQuery);
    setActiveIndex(0);
  };

  useEffect(() => {
    itemRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (e.key === 'Enter') {
      const target = results[activeIndex];
      if (!target) return;
      e.preventDefault();
      onClose();
      navigate(target.path, { hash: target.hash });
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="flex flex-col gap-0 overflow-hidden p-0 sm:max-w-xl"
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Search documentation and examples</DialogTitle>
        </DialogHeader>

        <div className="flex w-full min-w-0 items-center gap-2.5 px-4 py-3">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <Input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search docs, APIs, sections, examples..."
            aria-label="Search documentation"
            className="min-w-0 flex-1 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
          />
        </div>

        <Separator />

        <div className="max-h-[55vh] w-full overflow-x-hidden overflow-y-auto" role="listbox">
          <div className="flex w-full min-w-0 flex-col gap-0.5 p-2">
            {results.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                No matches for &quot;{query}&quot;. Try searching for unwrapResult, redactPaths, or
                RFC 9457.
              </div>
            ) : (
              results.map((item, idx) => {
                const selected = idx === activeIndex;
                return (
                  <Link
                    key={item.id}
                    ref={(el) => {
                      itemRefs.current[idx] = el;
                    }}
                    to={item.path}
                    hash={item.hash}
                    role="option"
                    aria-selected={selected}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => onClose()}
                    className={cn(
                      'flex w-full min-w-0 cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      selected ? 'bg-muted' : 'hover:bg-muted',
                    )}
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-background text-primary">
                        {item.kind === 'doc' ? (
                          <BookOpen className="size-3.5" />
                        ) : item.kind === 'section' ? (
                          <Hash className="size-3.5" />
                        ) : (
                          <Code2 className="size-3.5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1 overflow-hidden">
                        <div className="truncate text-sm font-medium text-foreground">
                          {item.title}
                        </div>
                        <div className="truncate text-sm text-muted-foreground">
                          {item.subtitle}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
                  </Link>
                );
              })
            )}
          </div>
        </div>

        <Separator />
        <div className="flex w-full min-w-0 items-center justify-between bg-muted/50 px-4 py-2 text-xs text-muted-foreground">
          <span>↑↓ navigate · Enter open</span>
          <span className="font-mono">ESC to close</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
