import { RotateCcw, Share2, SlidersHorizontal } from 'lucide-react';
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
  'flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card max-lg:h-[62dvh]';
const panelTitle =
  'flex min-h-11 shrink-0 items-center justify-between border-b border-border bg-muted/40 pr-1.5 pl-4 text-sm font-semibold';

export function PlaygroundPage() {
  const { hash } = useRoute();
  const [state, setState] = useState<PlaygroundState>(() => fromPreset(findPreset(null)));
  const [panel, setPanel] = useState<Panel>('schema');
  const [shareState, copyLink] = useCopy();
  // `null` follows the screen: the options column is shown when there is room for three.
  const [optionsShown, setOptionsShown] = useState<boolean | null>(null);
  const { split, container, dividerProps } = useSplit(36);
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

  const toggleOptions = () =>
    setOptionsShown((shown) => !(shown ?? window.matchMedia('(min-width: 80rem)').matches));

  const onlyOn = (id: Panel) => (panel === id ? '' : 'max-lg:hidden');

  return (
    <div className="mx-auto flex w-full max-w-[96rem] flex-col px-4 py-4 sm:px-6 lg:h-[calc(100dvh-3.75rem)] lg:min-h-[42rem]">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card px-4 py-3">
        <h1 className="text-base max-sm:w-full">Playground</h1>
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
        <p
          role="status"
          className={cn(
            'rounded-full px-2.5 py-0.5 font-mono text-xs max-lg:sr-only',
            !result && 'bg-muted text-muted-foreground',
            result &&
              (result.ok && result.valid
                ? 'bg-success-surface text-success'
                : 'bg-error-surface text-destructive'),
          )}
        >
          {status}
        </p>
        <div className="flex gap-2 sm:order-2">
          <Button type="button" variant="outline" onClick={toggleOptions} className="max-lg:hidden">
            <SlidersHorizontal />
            Options
          </Button>
          <Button type="button" variant="outline" onClick={() => applyPreset(state.presetId)}>
            <RotateCcw />
            Reset
          </Button>
          <Button type="button" onClick={share}>
            <Share2 />
            Copy link
          </Button>
        </div>
        <p role="status" className="text-sm sm:order-1 sm:ml-auto">
          {shareState === 'copied' && <span className="text-success">Link copied</span>}
          {shareState === 'failed' && (
            <span className="text-destructive">
              Couldn&apos;t copy the link. Copy it from the address bar instead.
            </span>
          )}
        </p>
      </div>

      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would add form semantics */}
      <div
        role="group"
        aria-label="Panel"
        className="mt-3 grid grid-cols-4 gap-1 rounded-lg bg-muted p-1 lg:hidden"
      >
        {(['schema', 'input', 'options', 'result'] as const).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={panel === id}
            onClick={() => setPanel(id)}
            className={cn(
              'min-h-12 rounded-md border border-transparent px-1 text-sm leading-tight font-medium text-muted-foreground capitalize',
              panel === id &&
                'border-border bg-background text-foreground dark:border-[#334155] dark:bg-secondary',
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
        className="mt-3 min-h-0 flex-1 lg:grid lg:grid-cols-[var(--split)_1rem_minmax(0,1fr)]"
      >
        <div className="min-h-0 gap-3 lg:grid lg:grid-rows-[3fr_2fr]">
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

        <div className="flex min-h-0 min-w-0 gap-4 max-lg:flex-col">
          <section
            aria-label="Options"
            className={cn(
              panelClass,
              'lg:w-64 lg:shrink-0',
              onlyOn('options'),
              optionsShown === null && 'lg:max-xl:hidden',
              optionsShown === false && 'lg:hidden',
            )}
          >
            <h2 className={panelTitle}>Options</h2>
            {/* biome-ignore lint/a11y/noNoninteractiveTabindex: lets keyboard users scroll the list */}
            <div className="min-h-0 overflow-y-auto px-4 pb-4" tabIndex={0}>
              <OptionsPanel
                options={state.options}
                onChange={(patch) =>
                  setState((prev) => ({ ...prev, options: { ...prev.options, ...patch } }))
                }
              />
            </div>
          </section>
          <section
            aria-label="Result"
            className={cn(panelClass, 'flex-1 max-lg:flex-none', onlyOn('result'))}
          >
            <h2 className="sr-only">Result</h2>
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
      <p className="mt-2.5 text-xs text-muted-foreground">
        Runs in your browser. Nothing you type is sent anywhere. In the editors, Tab indents; press
        Escape first to move on with Tab.
      </p>
    </div>
  );
}
