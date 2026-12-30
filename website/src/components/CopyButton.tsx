import { Check, Copy, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';

type CopyState = 'idle' | 'copied' | 'failed';

export function useCopy(): [CopyState, (text: string) => Promise<void>] {
  const [state, setState] = useState<CopyState>('idle');

  useEffect(() => {
    if (state === 'idle') return;
    const timer = window.setTimeout(() => setState('idle'), state === 'failed' ? 6000 : 1800);
    return () => window.clearTimeout(timer);
  }, [state]);

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
    } catch {
      setState('failed');
    }
  };
  return [state, copy];
}

const LABELS: Record<CopyState, string> = {
  idle: 'Copy',
  copied: 'Copied',
  failed: "Couldn't copy",
};

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, copy] = useCopy();
  const Icon = state === 'copied' ? Check : state === 'failed' ? TriangleAlert : Copy;
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="shrink-0 font-sans text-xs text-muted-foreground"
      aria-label={state === 'idle' ? label : LABELS[state]}
      onClick={() => copy(text)}
    >
      <Icon />
      <span aria-live="polite">{LABELS[state]}</span>
    </Button>
  );
}
