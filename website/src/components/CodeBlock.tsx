import { Check, Copy } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { highlightCode, normalizeLanguage } from '@/lib/highlighter';
import { cn } from '@/lib/utils';

interface CodeBlockProps {
  code: string;
  title?: string;
  language?: string;
  className?: string;
  compact?: boolean;
}

const LANG_LABELS: Record<string, string> = {
  typescript: 'ts',
  json: 'json',
  bash: 'sh',
  text: 'text',
};

export function CodeBlock({
  code,
  title,
  language,
  className = '',
  compact = false,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const [html, setHtml] = useState<string | null>(null);
  const resolvedLang = useMemo(
    () => normalizeLanguage(code, language, title),
    [code, language, title],
  );

  useEffect(() => {
    let active = true;
    if (resolvedLang === 'text') {
      setHtml(null);
      return;
    }
    highlightCode(code, resolvedLang)
      .then((out) => {
        if (active) setHtml(out);
      })
      .catch(() => {
        if (active) setHtml(null);
      });
    return () => {
      active = false;
    };
  }, [code, resolvedLang]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  return (
    <div
      className={cn(
        'min-w-0 max-w-full overflow-hidden rounded-lg border border-border bg-code text-foreground',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/60 px-3 py-1.5">
        <span className="truncate font-mono text-xs text-muted-foreground">
          {title || LANG_LABELS[resolvedLang] || 'code'}
        </span>
        <Button type="button" variant="ghost" size="xs" onClick={handleCopy} aria-label="Copy code">
          {copied ? (
            <>
              <Check data-icon="inline-start" className="text-success" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy data-icon="inline-start" />
              <span>Copy</span>
            </>
          )}
        </Button>
      </div>

      <div
        className={cn(
          'overflow-x-auto font-mono leading-relaxed',
          compact ? 'p-3 text-[13px]' : 'p-4 text-[13px]',
        )}
      >
        {html ? (
          <div
            className="[&_code]:block [&_code]:whitespace-pre [&_pre]:m-0 [&_pre]:bg-transparent [&_pre]:p-0"
            // biome-ignore lint/security/noDangerouslySetInnerHtml: Shiki escapes all source tokens safely
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ) : (
          <pre className="m-0 whitespace-pre-wrap break-words text-foreground">
            <code>{code}</code>
          </pre>
        )}
      </div>
    </div>
  );
}
