import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/utils';

// biome-ignore lint/suspicious/noControlCharactersInRegex: intentional ANSI SGR parser
const SGR_TOKEN_RE = /\u001b\[([0-9;]*)m/g;

interface StyleState {
  bold: boolean;
  dim: boolean;
  color?: string;
}

const ANSI_COLORS: Record<number, string> = {
  31: '#ff9bb0',
  32: '#34d399',
  33: '#fbbf24',
  34: '#60a5fa',
  35: '#c084fc',
  36: '#22d3ee',
  37: '#e5e7eb',
  90: '#9ca3af',
};

function renderAnsi(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let state: StyleState = { bold: false, dim: false };
  let lastIndex = 0;
  let key = 0;

  const pushChunk = (chunk: string) => {
    if (!chunk) return;
    const style: CSSProperties = {};
    if (state.bold) style.fontWeight = 600;
    if (state.dim) style.opacity = 0.75;
    if (state.color) style.color = state.color;
    if (Object.keys(style).length === 0) {
      nodes.push(chunk);
    } else {
      nodes.push(
        <span key={key++} style={style}>
          {chunk}
        </span>,
      );
    }
  };

  for (const match of text.matchAll(SGR_TOKEN_RE)) {
    const idx = match.index ?? 0;
    pushChunk(text.slice(lastIndex, idx));
    const codes = (match[1] ?? '0')
      .split(';')
      .filter(Boolean)
      .map((n) => Number.parseInt(n, 10));
    if (codes.length === 0) codes.push(0);

    for (const code of codes) {
      if (code === 0) {
        state = { bold: false, dim: false };
      } else if (code === 1) {
        state = { ...state, bold: true };
      } else if (code === 2) {
        state = { ...state, dim: true };
      } else if (code === 22) {
        state = { ...state, bold: false, dim: false };
      } else if (code === 39) {
        state = { ...state, color: undefined };
      } else if (ANSI_COLORS[code]) {
        state = { ...state, color: ANSI_COLORS[code] };
      }
    }

    lastIndex = idx + match[0].length;
  }

  pushChunk(text.slice(lastIndex));
  return nodes;
}

/** Terminal output, always on a dark surface so the ANSI colours keep their contrast. */
export function AnsiTerminal({ output, className }: { output: string; className?: string }) {
  return (
    <pre
      className={cn(
        'min-w-0 rounded-lg bg-[#111a30] p-4 text-xs leading-relaxed whitespace-pre-wrap text-[#eef2fb] [overflow-wrap:anywhere] dark:bg-[#0b1224]',
        className,
      )}
    >
      {renderAnsi(output)}
    </pre>
  );
}
