import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { DOC_PAGES } from '@/data/docs';
import { EXAMPLES } from '@/data/examples';
import { navigate } from '@/lib/router';
import { ArrowRight, BookOpen, Code2, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
}

export function SearchModal({ open, onClose }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      const timer = window.setTimeout(() => inputRef.current?.focus(), 30);
      return () => window.clearTimeout(timer);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const docHits = DOC_PAGES.filter(
      (page) =>
        !q ||
        page.title.toLowerCase().includes(q) ||
        page.summary.toLowerCase().includes(q) ||
        page.sections.some(
          (s) => s.heading.toLowerCase().includes(q) || s.body.toLowerCase().includes(q),
        ),
    ).map((page) => ({
      kind: 'doc' as const,
      id: `doc-${page.slug}`,
      title: page.title,
      subtitle: page.summary,
      path: `/docs/${page.slug}`,
    }));

    const exampleHits = EXAMPLES.filter(
      (ex) =>
        !q ||
        ex.title.toLowerCase().includes(q) ||
        ex.description.toLowerCase().includes(q) ||
        ex.category.toLowerCase().includes(q),
    ).map((ex) => ({
      kind: 'example' as const,
      id: `ex-${ex.id}`,
      title: ex.title,
      subtitle: ex.description,
      path: '/playground',
      presetId: ex.presetId,
    }));

    return [...docHits, ...exampleHits].slice(0, 12);
  }, [query]);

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
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search docs, APIs, subpaths, examples..."
            className="min-w-0 flex-1 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
          />
        </div>

        <Separator />

        <div className="max-h-[55vh] w-full overflow-x-hidden overflow-y-auto">
          <div className="flex w-full min-w-0 flex-col gap-0.5 p-2">
            {results.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                No matches for &quot;{query}&quot;. Try searching for redactPaths, RFC 9457, or CLI.
              </div>
            ) : (
              results.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    if (item.kind === 'example' && item.presetId) {
                      navigate('/playground', { hash: `#preset=${item.presetId}` });
                    } else {
                      navigate(item.path);
                    }
                  }}
                  className="flex w-full min-w-0 cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-background text-primary">
                      {item.kind === 'doc' ? (
                        <BookOpen className="size-3.5" />
                      ) : (
                        <Code2 className="size-3.5" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 overflow-hidden">
                      <div className="truncate text-sm font-medium text-foreground">
                        {item.title}
                      </div>
                      <div className="truncate text-sm text-muted-foreground">{item.subtitle}</div>
                    </div>
                  </div>
                  <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
                </button>
              ))
            )}
          </div>
        </div>

        <Separator />
        <div className="flex w-full min-w-0 items-center justify-between bg-muted/50 px-4 py-2 text-xs text-muted-foreground">
          <span>Select a result to navigate</span>
          <span className="font-mono">ESC to close</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
