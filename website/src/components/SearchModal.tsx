import { DOC_PAGES } from 'virtual:docs';
import { EXAMPLES } from 'virtual:examples';
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { navigate, withBase } from '@/lib/router';
import { buildIndex, type SearchHit, search } from '@/lib/search';
import { cn } from '@/lib/utils';

const INDEX = buildIndex(DOC_PAGES, EXAMPLES);

export function SearchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const hits = useMemo(() => search(INDEX, query), [query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActive(0);
    }
  }, [open]);

  useEffect(() => {
    list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const go = (hit: SearchHit) => {
    onClose();
    navigate(hit.path, { hash: hit.hash });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const hit = hits[active];
    if (!hit) return;
    if (event.key === 'ArrowDown') setActive((active + 1) % hits.length);
    else if (event.key === 'ArrowUp') setActive((active - 1 + hits.length) % hits.length);
    else if (event.key === 'Enter') go(hit);
    else return;
    event.preventDefault();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        initialFocus={input}
        className="top-[8dvh] flex max-h-[80dvh] translate-y-0 flex-col gap-0 overflow-hidden p-0 text-base sm:max-w-xl"
      >
        <DialogTitle className="sr-only">Search the docs and examples</DialogTitle>
        <input
          ref={input}
          type="text"
          role="combobox"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          placeholder="Search, for example redactPaths"
          aria-label="Search the docs and examples"
          aria-expanded={hits.length > 0}
          aria-controls="search-results"
          aria-activedescendant={hits[active] ? `search-${active}` : undefined}
          autoComplete="off"
          spellCheck={false}
          className="h-14 w-full shrink-0 border-b border-border bg-transparent pr-14 pl-5 text-lg -outline-offset-3 placeholder:text-muted-foreground"
        />
        <p role="status" className="sr-only">
          {query && `${hits.length} results`}
        </p>
        {hits.length === 0 ? (
          <p className="px-5 py-8 text-muted-foreground">
            Nothing matches “{query}”. Try a function name such as unwrapResult, or a topic such as
            privacy.
          </p>
        ) : (
          <div
            ref={list}
            id="search-results"
            role="listbox"
            aria-label="Results"
            tabIndex={-1}
            className="overflow-y-auto p-2"
          >
            {hits.map((hit, index) => (
              <a
                key={hit.id}
                id={`search-${index}`}
                href={`${withBase(hit.path)}${hit.hash ?? ''}`}
                role="option"
                aria-selected={index === active}
                tabIndex={-1}
                onMouseMove={() => setActive(index)}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
                  event.preventDefault();
                  go(hit);
                }}
                className={cn(
                  'block rounded-md px-3 py-2',
                  index === active && 'bg-accent text-accent-foreground',
                )}
              >
                <span className="flex items-baseline justify-between gap-4 font-semibold">
                  {hit.title}
                  {hit.kind === 'Example' && (
                    <span className="text-sm font-normal text-muted-foreground">Example</span>
                  )}
                </span>
                <span className="block truncate text-sm text-muted-foreground">{hit.context}</span>
              </a>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
