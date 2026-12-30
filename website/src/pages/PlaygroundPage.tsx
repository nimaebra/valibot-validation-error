import { RotateCcw, Share2 } from 'lucide-react';
import { type CSSProperties, useEffect, useState } from 'react';
import { CodeEditor } from '@/components/CodeEditor';
import { useCopy } from '@/components/CopyButton';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useRoute } from '@/lib/router';
import { encodePlaygroundState } from '@/lib/share';
import { cn } from '@/lib/utils';
import { OptionsPanel } from '@/playground/OptionsPanel';
import { PLAYGROUND_PRESETS } from '@/playground/presets';
import { ResultPanel } from '@/playground/ResultPanel';
import { findPreset, fromPreset, type PlaygroundState, stateFromHash } from '@/playground/state';
import type { WorkerEvalResponse } from '@/playground/types';
import { useEvaluator } from '@/playground/useEvaluator';
import { useSplit } from '@/playground/useSplit';

type Panel = 'schema' | 'input' | 'options' | 'result';

function describe(result: WorkerEvalResponse | null): string {
  if (!result) return 'Running';
  if (!result.ok) return 'Error';
  if (result.valid) return 'Valid';
  return `${result.issueCount} ${result.issueCount === 1 ? 'issue' : 'issues'}`;
}

const panelClass =
  'flex min-h-0 flex-col overflow-hidden rounded-lg border border-border bg-card max-lg:h-[62dvh]';
const panelTitle =
  'flex min-h-11 items-center justify-between border-b border-border pr-1 pl-4 text-sm font-semibold';

export function PlaygroundPage() {
  const { hash } = useRoute();
  const [state, setState] = useState<PlaygroundState>(() => fromPreset(findPreset(null)));
  const [panel, setPanel] = useState<Panel>('schema');
  const [shareState, copyLink] = useCopy();
  const { split, container, dividerProps } = useSplit(46);
  const result = useEvaluator(state.schema, state.input, state.options);
  const status = describe(result);

  useEffect(() => {
    let active = true;
    stateFromHash(hash).then((next) => {
      if (active && next) setState(next);
    });
    return () => {
      active = false;
    };
  }, [hash]);

  const update = (patch: Partial<PlaygroundState>) => setState((prev) => ({ ...prev, ...patch }));

  const applyPreset = (id: string | null) => {
    const preset = findPreset(id);
    setState(fromPreset(preset));
    window.history.replaceState({}, '', `#preset=${preset.id}`);
  };

  const formatInput = () => {
    try {
      update({ input: JSON.stringify(JSON.parse(state.input), null, 2) });
    } catch {
      // The result panel already explains what is wrong with the JSON.
    }
  };

  const share = async () => {
    const { schema, input, options, tab } = state;
    window.history.replaceState(
      {},
      '',
      await encodePlaygroundState({ schema, input, options, tab }),
    );
    await copyLink(window.location.href);
  };

  const onlyOn = (id: Panel) => (panel === id ? '' : 'max-lg:hidden');

  return (
    <div className="mx-auto flex w-full max-w-[100rem] flex-col px-[clamp(1.125rem,2.5vw,2rem)] py-5 lg:h-[calc(100dvh-4rem)] lg:min-h-[44rem]">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <h1 className="text-2xl max-sm:w-full">Playground</h1>
        <Select value={state.presetId} onValueChange={(value) => value && applyPreset(value)}>
          <SelectTrigger className="w-60 max-sm:w-full" aria-label="Start from an example">
            <SelectValue>
              {state.presetId ? findPreset(state.presetId).name : 'Your own schema'}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {PLAYGROUND_PRESETS.map((preset) => (
              <SelectItem key={preset.id} value={preset.id}>
                {preset.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button type="button" variant="outline" onClick={() => applyPreset(state.presetId)}>
          <RotateCcw />
          Reset
        </Button>
        <Button type="button" onClick={share}>
          <Share2 />
          Copy link
        </Button>
        <p role="status" className="text-sm">
          {shareState === 'copied' && <span className="text-success">Link copied</span>}
          {shareState === 'failed' && (
            <span className="text-destructive">
              Couldn&apos;t copy the link. Copy it from the address bar instead.
            </span>
          )}
        </p>
      </div>

      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would add form semantics */}
      <div role="group" aria-label="Panel" className="mt-4 grid grid-cols-4 gap-1 lg:hidden">
        {(['schema', 'input', 'options', 'result'] as const).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={panel === id}
            onClick={() => setPanel(id)}
            className={cn(
              'min-h-12 rounded-md px-1 text-sm leading-tight font-medium text-muted-foreground capitalize',
              panel === id && 'bg-primary text-primary-foreground',
            )}
          >
            {id}
            {id === 'result' && <span className="block text-xs normal-case">{status}</span>}
          </button>
        ))}
      </div>

      <div
        ref={container}
        style={{ '--split': `${split}%` } as CSSProperties}
        className="mt-3 min-h-0 flex-1 lg:mt-4 lg:grid lg:grid-cols-[var(--split)_1.25rem_minmax(0,1fr)]"
      >
        <div className="min-h-0 gap-4 lg:grid lg:grid-rows-[3fr_2fr]">
          <section aria-label="Schema" className={cn(panelClass, onlyOn('schema'))}>
            <h2 className={panelTitle}>Schema</h2>
            <CodeEditor
              ariaLabel="Valibot schema"
              language="typescript"
              value={state.schema}
              onChange={(schema) => update({ schema, presetId: null })}
            />
          </section>
          <section aria-label="Input" className={cn(panelClass, onlyOn('input'))}>
            <h2 className={panelTitle}>
              Input
              <Button type="button" variant="ghost" size="sm" onClick={formatInput}>
                Format JSON
              </Button>
            </h2>
            <CodeEditor
              ariaLabel="Input JSON"
              language="json"
              value={state.input}
              onFormatShortcut={formatInput}
              onChange={(input) => update({ input, presetId: null })}
            />
          </section>
        </div>

        <div
          {...dividerProps}
          className="group hidden cursor-col-resize touch-none items-center justify-center rounded-md lg:flex"
        >
          <span className="h-12 w-1 rounded-full bg-input group-hover:bg-primary" />
        </div>

        <div className="flex min-h-0 min-w-0 flex-col gap-4">
          <div className={onlyOn('options')}>
            <OptionsPanel
              options={state.options}
              onChange={(patch) =>
                setState((prev) => ({ ...prev, options: { ...prev.options, ...patch } }))
              }
            />
          </div>
          <section
            aria-label="Result"
            className={cn('flex min-h-0 flex-1 flex-col', onlyOn('result'))}
          >
            <h2 className="mb-2 flex items-baseline gap-3 text-lg max-lg:sr-only">
              Result
              <span
                role="status"
                className={cn(
                  'text-sm font-medium tracking-normal',
                  result?.ok && result.valid ? 'text-success' : 'text-destructive',
                  !result && 'text-muted-foreground',
                )}
              >
                {status}
              </span>
            </h2>
            <ResultPanel
              tab={state.tab}
              onTabChange={(tab) => update({ tab })}
              result={result}
              schema={state.schema}
              input={state.input}
              options={state.options}
            />
          </section>
        </div>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        Runs in your browser. Nothing you type is sent anywhere. In the editors, Tab indents; press
        Escape first to move on with Tab.
      </p>
    </div>
  );
}
