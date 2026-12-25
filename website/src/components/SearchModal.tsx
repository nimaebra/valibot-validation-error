import { ArrowRight, BookOpen, Code2, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { DOC_PAGES } from '../data/docs';
import { EXAMPLES } from '../data/examples';
import { navigate } from '../lib/router';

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
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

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

  if (!open) return null;

  return (
    <dialog
      open
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
      className="fixed inset-0 z-50 m-0 flex h-screen max-h-none w-screen max-w-none items-start justify-center bg-black/50 px-4 pt-[12vh] backdrop-blur-xs"
      aria-label="Search documentation and examples"
    >
      <div className="w-full max-w-xl overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-2xl">
        <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3">
          <Search className="h-4 w-4 text-[var(--ink-muted)]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search docs, APIs, subpaths, examples..."
            className="w-full bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-[var(--ink-muted)]">
              No matches for "{query}". Try searching for "redactPaths", "RFC 9457", or "CLI".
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
                className="flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-[var(--surface-subtle)]"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--canvas)] text-[var(--accent)]">
                    {item.kind === 'doc' ? (
                      <BookOpen className="h-3.5 w-3.5" />
                    ) : (
                      <Code2 className="h-3.5 w-3.5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-[var(--ink)]">
                      {item.title}
                    </div>
                    <div className="truncate text-xs text-[var(--ink-muted)]">{item.subtitle}</div>
                  </div>
                </div>
                <ArrowRight className="ml-2 h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
              </button>
            ))
          )}
        </div>
        <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-2 text-[11px] text-[var(--ink-muted)]">
          <span>Click any result to jump straight there</span>
          <span className="font-mono">ESC to close</span>
        </div>
      </div>
    </dialog>
  );
}
