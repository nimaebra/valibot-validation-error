import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

interface CodeBlockProps {
  code: string;
  title?: string;
  language?: string;
  className?: string;
  compact?: boolean;
}

export function CodeBlock({
  code,
  title,
  language,
  className = '',
  compact = false,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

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
      className={`min-w-0 max-w-full overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--code-bg)] text-[var(--code-ink)] ${className}`}
    >
      {(title || language) && (
        <div className="flex items-center justify-between border-b border-white/10 px-3.5 py-2 text-xs text-slate-400">
          <div className="flex items-center gap-2 font-mono">
            {title && <span className="text-slate-200">{title}</span>}
            {!title && language && <span>{language}</span>}
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 text-xs text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Copy code"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      )}
      <div className="relative">
        {!title && !language && (
          <button
            type="button"
            onClick={handleCopy}
            className="absolute right-2.5 top-2.5 inline-flex cursor-pointer items-center gap-1 rounded border border-white/15 bg-white/5 px-2 py-1 text-xs text-slate-300 transition-colors hover:bg-white/15 hover:text-white"
            aria-label="Copy code"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
        )}
        <pre
          className={`overflow-x-auto font-mono leading-relaxed ${
            compact ? 'p-3 text-[12.5px]' : 'p-4 text-[13px]'
          } ${!title && !language ? 'pr-12' : ''}`}
        >
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
}
