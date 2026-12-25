import type { CSSProperties, ReactNode } from 'react';

// biome-ignore lint/suspicious/noControlCharactersInRegex: intentional ANSI SGR parser
const SGR_TOKEN_RE = /\u001b\[([0-9;]*)m/g;

interface StyleState {
  bold: boolean;
  dim: boolean;
  color?: string;
}

const ANSI_COLORS: Record<number, string> = {
  31: '#f87171', // red
  32: '#34d399', // green
  33: '#fbbf24', // yellow
  34: '#60a5fa', // blue
  35: '#c084fc', // magenta
  36: '#22d3ee', // cyan
  37: '#e5e7eb', // white
  90: '#9ca3af', // bright black / gray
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
    if (state.dim) style.opacity = 0.62;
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

interface AnsiTerminalProps {
  output: string;
  className?: string;
  title?: string;
}

export function AnsiTerminal({
  output,
  className = '',
  title = 'terminal — stderr',
}: AnsiTerminalProps) {
  return (
    <div
      className={`overflow-hidden rounded-lg border border-slate-800 bg-[#0b1016] text-slate-100 ${className}`}
    >
      <div className="flex items-center justify-between border-b border-white/10 px-3.5 py-2 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          <span className="ml-2 font-mono text-[11.5px]">{title}</span>
        </div>
        <span className="font-mono text-[11px] text-slate-500">ANSI SGR</span>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed">
        {output ? (
          renderAnsi(output)
        ) : (
          <span className="text-emerald-400">✓ Validation passed</span>
        )}
      </pre>
    </div>
  );
}
