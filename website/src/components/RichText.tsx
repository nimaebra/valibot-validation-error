import type { ReactNode } from 'react';
import { Link } from './Link';

const TOKEN_RE = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g;

interface RichTextProps {
  text: string;
}

/**
 * Lightweight inline Markdown-like renderer supporting `` `code` ``, `**bold**`,
 * and `[label](href)` without extra dependencies or `dangerouslySetInnerHTML`.
 */
export function RichText({ text }: RichTextProps) {
  const parts = text.split(TOKEN_RE);
  const nodes: ReactNode[] = [];

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (!part) continue;

    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      nodes.push(<code key={i}>{part.slice(1, -1)}</code>);
      continue;
    }

    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      nodes.push(
        <strong key={i} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>,
      );
      continue;
    }

    if (part.startsWith('[') && part.endsWith(')')) {
      const splitIdx = part.indexOf('](');
      if (splitIdx > 0) {
        const label = part.slice(1, splitIdx);
        const href = part.slice(splitIdx + 2, -1);
        if (href.startsWith('/')) {
          const hashIdx = href.indexOf('#');
          const to = hashIdx >= 0 ? href.slice(0, hashIdx) : href;
          const hash = hashIdx >= 0 ? href.slice(hashIdx) : undefined;
          nodes.push(
            <Link
              key={i}
              to={to}
              hash={hash}
              className="font-medium text-primary underline underline-offset-4 hover:opacity-80"
            >
              {label}
            </Link>,
          );
          continue;
        }
        nodes.push(
          <a
            key={i}
            href={href}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-primary underline underline-offset-4 hover:opacity-80"
          >
            {label}
          </a>,
        );
        continue;
      }
    }

    nodes.push(part);
  }

  return <>{nodes}</>;
}
