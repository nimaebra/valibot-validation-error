import { type CodeLanguage, highlightCode } from '@/lib/highlighter';
import { cn } from 'cn';
import { useEffect, useRef, useState } from 'react';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: Extract<CodeLanguage, 'typescript' | 'json'>;
  ariaLabel: string;
  className?: string;
}

/**
 * Lightweight syntax-highlighted editor pairing a Shiki backdrop with a
 * scroll-synchronized transparent textarea for crisp native editing and selection.
 */
export function CodeEditor({ value, onChange, language, ariaLabel, className }: CodeEditorProps) {
  const [html, setHtml] = useState<string | null>(null);
  const backdropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    highlightCode(value, language)
      .then((out) => {
        if (active) setHtml(out);
      })
      .catch(() => {
        if (active) setHtml(null);
      });
    return () => {
      active = false;
    };
  }, [value, language]);

  const handleScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    if (!backdropRef.current) return;
    backdropRef.current.scrollTop = e.currentTarget.scrollTop;
    backdropRef.current.scrollLeft = e.currentTarget.scrollLeft;
  };

  return (
    <div
      className={cn(
        'relative h-[480px] w-full overflow-hidden bg-code font-mono text-[13px] leading-[1.6]',
        className,
      )}
    >
      <div
        ref={backdropRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden p-4 whitespace-pre [&_code]:block [&_code]:whitespace-pre [&_pre]:m-0 [&_pre]:bg-transparent [&_pre]:p-0"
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
        {/* Trailing newline spacer matches textarea scroll height */}
        {value.endsWith('\n') ? '\n ' : ''}
      </div>

      <textarea
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onScroll={handleScroll}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        className={cn(
          'relative z-10 size-full resize-none overflow-auto bg-transparent p-4 font-mono text-[13px] leading-[1.6] whitespace-pre text-transparent caret-foreground selection:bg-primary/25 focus:outline-none',
        )}
      />
    </div>
  );
}
