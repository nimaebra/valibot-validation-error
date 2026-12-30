import { useEffect, useState } from 'react';
import { CopyButton } from '@/components/CopyButton';
import { resolveLanguage } from '@/lib/language';
import { cn } from '@/lib/utils';

interface CodeBlockProps {
  code: string;
  title: string;
  language?: string;
  /** Markup highlighted at build time. Without it, code is highlighted in the browser. */
  html?: string;
  className?: string;
}

export function CodeBlock({ code, title, language, html, className }: CodeBlockProps) {
  const lang = resolveLanguage(language, title);
  const [live, setLive] = useState<{ code: string; html: string | null }>();

  useEffect(() => {
    if (html || lang === 'text') return;
    let active = true;
    import('@/lib/highlighter')
      .then((m) => m.highlightCode(code, lang))
      .then((out) => active && setLive({ code, html: out }))
      .catch(() => {
        // Plain text stays readable without colours.
      });
    return () => {
      active = false;
    };
  }, [code, html, lang]);

  const markup = html ?? (live?.code === code ? live.html : null);

  return (
    <figure
      className={cn('min-w-0 overflow-hidden rounded-lg border border-border bg-code', className)}
    >
      <figcaption className="flex items-center justify-between gap-2 border-b border-border bg-muted/60 py-0.5 pr-1 pl-3.5 font-mono text-xs text-muted-foreground">
        <span className="min-w-0 truncate">{title}</span>
        <CopyButton text={code} label={`Copy ${title}`} />
      </figcaption>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: lets keyboard users scroll long lines */}
      <div className="overflow-x-auto p-4 text-xs leading-relaxed" tabIndex={0}>
        {markup ? (
          // biome-ignore lint/security/noDangerouslySetInnerHtml: Shiki escapes the source
          <div dangerouslySetInnerHTML={{ __html: markup }} />
        ) : (
          <pre className={lang === 'text' ? 'whitespace-pre-wrap [overflow-wrap:anywhere]' : ''}>
            <code>{code}</code>
          </pre>
        )}
      </div>
    </figure>
  );
}
