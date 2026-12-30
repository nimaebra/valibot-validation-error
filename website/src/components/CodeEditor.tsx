import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import type { Highlight } from '@/lib/highlighter';
import type { CodeLanguage } from '@/lib/language';
import { cn } from '@/lib/utils';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: Extract<CodeLanguage, 'typescript' | 'json'>;
  ariaLabel: string;
  className?: string;
  onFormatShortcut?: () => void;
}

/**
 * Lightweight syntax-highlighted editor pairing a Shiki backdrop, line-number gutter,
 * Tab/Shift+Tab indentation, and a scroll-synchronized transparent textarea.
 */
export function CodeEditor({
  value,
  onChange,
  language,
  ariaLabel,
  className,
  onFormatShortcut,
}: CodeEditorProps) {
  const [highlight, setHighlight] = useState<Highlight>();
  const html = useMemo(() => highlight?.(value, language), [highlight, value, language]);
  const backdropRef = useRef<HTMLDivElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const tabLeaves = useRef(false);

  const lineNumbers = useMemo(
    () => Array.from({ length: Math.max(1, value.split('\n').length) }, (_, idx) => idx + 1),
    [value],
  );

  useEffect(() => {
    let active = true;
    import('@/lib/highlighter')
      .then((module) => module.loadHighlight())
      .then((fn) => active && setHighlight(() => fn))
      .catch(() => {
        // The editor still works without colours.
      });
    return () => {
      active = false;
    };
  }, []);

  const handleScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    if (backdropRef.current) {
      backdropRef.current.scrollTop = e.currentTarget.scrollTop;
      backdropRef.current.scrollLeft = e.currentTarget.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = e.currentTarget.scrollTop;
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'f') {
      if (onFormatShortcut) {
        e.preventDefault();
        onFormatShortcut();
      }
      return;
    }

    // Escape hands the next Tab back to the browser, so keyboard users can leave the editor.
    if (e.key !== 'Tab') {
      if (e.key !== 'Shift') tabLeaves.current = e.key === 'Escape';
      return;
    }
    if (tabLeaves.current) return;
    e.preventDefault();

    const textarea = e.currentTarget;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;

    if (start === end && !e.shiftKey) {
      const next = `${value.slice(0, start)}  ${value.slice(end)}`;
      onChange(next);
      requestAnimationFrame(() => {
        textarea.selectionStart = start + 2;
        textarea.selectionEnd = start + 2;
      });
      return;
    }

    const lineStart = value.lastIndexOf('\n', start - 1) + 1;
    const selected = value.slice(lineStart, end);
    const lines = selected.split('\n');

    if (e.shiftKey) {
      let removedTotal = 0;
      let removedFirst = 0;
      const updated = lines.map((line, idx) => {
        const match = /^ {1,2}/.exec(line);
        const drop = match ? match[0].length : 0;
        if (idx === 0) removedFirst = drop;
        removedTotal += drop;
        return line.slice(drop);
      });
      const next = `${value.slice(0, lineStart)}${updated.join('\n')}${value.slice(end)}`;
      onChange(next);
      requestAnimationFrame(() => {
        textarea.selectionStart = Math.max(lineStart, start - removedFirst);
        textarea.selectionEnd = Math.max(lineStart, end - removedTotal);
      });
    } else {
      const updated = lines.map((line) => `  ${line}`);
      const next = `${value.slice(0, lineStart)}${updated.join('\n')}${value.slice(end)}`;
      onChange(next);
      requestAnimationFrame(() => {
        textarea.selectionStart = start + 2;
        textarea.selectionEnd = end + lines.length * 2;
      });
    }
  };

  return (
    <div
      className={cn(
        'relative flex min-h-0 w-full flex-1 overflow-hidden bg-code font-mono text-xs leading-[1.6]',
        className,
      )}
    >
      <div
        ref={gutterRef}
        aria-hidden="true"
        className="w-11 shrink-0 overflow-hidden border-r border-border/60 bg-muted/40 py-4 pr-2.5 text-right text-muted-foreground select-none"
      >
        {lineNumbers.map((lineNo) => (
          <div key={lineNo}>{lineNo}</div>
        ))}
      </div>

      <div className="relative min-w-0 flex-1 overflow-hidden">
        <div
          ref={backdropRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden p-4 whitespace-pre [&_code]:whitespace-pre"
        >
          {html ? (
            <div
              // biome-ignore lint/security/noDangerouslySetInnerHtml: Shiki escapes all source tokens safely
              dangerouslySetInnerHTML={{ __html: html }}
            />
          ) : (
            <pre className="m-0 whitespace-pre text-foreground">
              <code>{value}</code>
            </pre>
          )}
          {value.endsWith('\n') ? '\n ' : ''}
        </div>

        <textarea
          aria-label={ariaLabel}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          onBlur={() => {
            tabLeaves.current = false;
          }}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          className="relative z-10 size-full resize-none overflow-auto bg-transparent p-4 font-mono text-xs leading-[1.6] whitespace-pre text-transparent caret-foreground selection:bg-primary/25 -outline-offset-3"
        />
      </div>
    </div>
  );
}
