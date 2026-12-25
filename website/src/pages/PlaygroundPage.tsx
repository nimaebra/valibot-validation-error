import {
  AlertCircle,
  Check,
  CheckCircle2,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnsiTerminal } from '../components/AnsiTerminal';
import { CodeBlock } from '../components/CodeBlock';
import { useRoute } from '../lib/router';
import { decodePlaygroundState, encodePlaygroundState } from '../lib/share';
import { generateUsageCode } from '../playground/codegen';
import { PLAYGROUND_PRESETS } from '../playground/presets';
import {
  DEFAULT_PLAYGROUND_OPTIONS,
  type PathFormatOption,
  type PlaygroundOptions,
  type PlaygroundOutputTab,
  type SupportedLocaleOption,
  type UnionStrategyOption,
  type WorkerEvalResponse,
} from '../playground/types';

const OUTPUT_TABS: Array<{ id: PlaygroundOutputTab; label: string }> = [
  { id: 'string', label: 'String' },
  { id: 'fields', label: 'Field Errors' },
  { id: 'nested', label: 'Nested Tree' },
  { id: 'http', label: 'RFC 9457 HTTP' },
  { id: 'cli', label: 'CLI Terminal' },
  { id: 'raw', label: 'Raw Valibot' },
  { id: 'code', label: 'Generated Code' },
];

const LOCALES: SupportedLocaleOption[] = ['en', 'de', 'es', 'fr', 'pt', 'ja', 'zh', 'fa'];

function createEvalWorker(): Worker {
  return new Worker(new URL('../playground/evaluator.worker.ts', import.meta.url), {
    type: 'module',
  });
}

function getInitialState(hash: string) {
  const shared = decodePlaygroundState(hash);
  if (shared) {
    return {
      presetId: 'custom',
      schema: shared.schema,
      input: shared.input,
      options: { ...DEFAULT_PLAYGROUND_OPTIONS, ...shared.options },
      tab: (shared.tab ?? 'string') as PlaygroundOutputTab,
    };
  }

  if (hash.startsWith('#preset=')) {
    const id = hash.slice(8);
    const match = PLAYGROUND_PRESETS.find((p) => p.id === id);
    if (match) {
      return {
        presetId: match.id,
        schema: match.schema,
        input: match.input,
        options: { ...DEFAULT_PLAYGROUND_OPTIONS, ...match.options },
        tab: match.defaultTab,
      };
    }
  }

  const first = PLAYGROUND_PRESETS[0];
  return {
    presetId: first?.id ?? 'custom',
    schema: first?.schema ?? 'v.object({})',
    input: first?.input ?? '{}',
    options: { ...DEFAULT_PLAYGROUND_OPTIONS, ...first?.options },
    tab: first?.defaultTab ?? 'string',
  };
}

export function PlaygroundPage() {
  const { hash } = useRoute();
  const [initial] = useState(() => getInitialState(hash));

  const [presetId, setPresetId] = useState(initial.presetId);
  const [schema, setSchema] = useState(initial.schema);
  const [input, setInput] = useState(initial.input);
  const [options, setOptions] = useState<PlaygroundOptions>(initial.options);
  const [editorTab, setEditorTab] = useState<'schema' | 'input'>('schema');
  const [outputTab, setOutputTab] = useState<PlaygroundOutputTab>(initial.tab);
  const [showOptions, setShowOptions] = useState(true);
  const [copiedShare, setCopiedShare] = useState(false);

  const [evalState, setEvalState] = useState<WorkerEvalResponse | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const reqIdRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  const mountWorker = useCallback(() => {
    const w = createEvalWorker();
    w.onmessage = (event: MessageEvent<WorkerEvalResponse>) => {
      if (event.data.id !== reqIdRef.current) return;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setEvalState(event.data);
    };
    workerRef.current = w;
    return w;
  }, []);

  useEffect(() => {
    mountWorker();
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, [mountWorker]);

  // Apply preset when navigating via Examples -> Open in Playground while already on page
  useEffect(() => {
    if (hash.startsWith('#preset=')) {
      const id = hash.slice(8);
      const match = PLAYGROUND_PRESETS.find((p) => p.id === id);
      if (match) {
        setPresetId(match.id);
        setSchema(match.schema);
        setInput(match.input);
        setOptions({ ...DEFAULT_PLAYGROUND_OPTIONS, ...match.options });
        setOutputTab(match.defaultTab);
      }
    }
  }, [hash]);

  // Debounced sandboxed evaluation with 500ms watchdog
  useEffect(() => {
    const debounce = window.setTimeout(() => {
      const worker = workerRef.current ?? mountWorker();
      const id = ++reqIdRef.current;

      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        worker.terminate();
        workerRef.current = null;
        mountWorker();
        setEvalState({
          id,
          ok: false,
          stage: 'runtime',
          error:
            'Evaluation timed out after 500ms (worker terminated safely). Check for infinite loops.',
        });
      }, 500);

      worker.postMessage({ id, schemaCode: schema, inputJson: input, options });
    }, 140);

    return () => window.clearTimeout(debounce);
  }, [schema, input, options, mountWorker]);

  const applyPreset = (id: string) => {
    const preset = PLAYGROUND_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setPresetId(preset.id);
    setSchema(preset.schema);
    setInput(preset.input);
    setOptions({ ...DEFAULT_PLAYGROUND_OPTIONS, ...preset.options });
    setOutputTab(preset.defaultTab);
  };

  const resetPreset = () => {
    const target = PLAYGROUND_PRESETS.find((p) => p.id === presetId) ?? PLAYGROUND_PRESETS[0];
    if (target) applyPreset(target.id);
  };

  const formatInputJson = () => {
    try {
      setInput(JSON.stringify(JSON.parse(input), null, 2));
    } catch {
      // leave invalid JSON as-is so error banner stays visible
    }
  };

  const handleShare = async () => {
    const encoded = encodePlaygroundState({ schema, input, options, tab: outputTab });
    const nextUrl = `${window.location.pathname}${encoded}`;
    window.history.replaceState({}, '', nextUrl);
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${nextUrl}`);
    } catch {
      // ignore clipboard errors
    }
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 1800);
  };

  const generatedCode = useMemo(
    () => generateUsageCode(schema, input, options, outputTab),
    [schema, input, options, outputTab],
  );

  const updateOpt = <K extends keyof PlaygroundOptions>(key: K, value: PlaygroundOptions[K]) => {
    setOptions((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--accent)]" />
            <h1 className="text-base font-bold tracking-tight text-[var(--ink)]">Playground</h1>
          </div>

          <select
            value={presetId}
            onChange={(e) => {
              if (e.target.value !== 'custom') applyPreset(e.target.value);
            }}
            aria-label="Choose playground preset"
            className="cursor-pointer rounded-md border border-[var(--border-strong)] bg-[var(--canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink)]"
          >
            {presetId === 'custom' && <option value="custom">Custom / Shared</option>}
            {PLAYGROUND_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          {evalState?.ok && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-mono text-[11.5px] font-medium ${
                evalState.valid
                  ? 'bg-[var(--emerald-soft)] text-[var(--emerald)]'
                  : 'bg-[var(--danger-soft)] text-[var(--danger)]'
              }`}
            >
              {evalState.valid ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Valid ({evalState.durationMs}ms)
                </>
              ) : (
                <>
                  <AlertCircle className="h-3.5 w-3.5" />
                  {evalState.issueCount} {evalState.issueCount === 1 ? 'issue' : 'issues'} (
                  {evalState.durationMs}ms)
                </>
              )}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowOptions((v) => !v)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              showOptions
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border)] bg-[var(--canvas)] text-[var(--ink-secondary)]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Options</span>
          </button>

          <button
            type="button"
            onClick={resetPreset}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-hover)] dark:text-slate-950"
          >
            {copiedShare ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Link copied</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" />
                <span>Share</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main 3-pane Workbench */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Editors Pane */}
        <div
          className={`flex min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] ${
            showOptions ? 'lg:col-span-4' : 'lg:col-span-6'
          }`}
        >
          <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2">
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setEditorTab('schema')}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  editorTab === 'schema'
                    ? 'bg-[var(--surface)] text-[var(--ink)] ring-1 ring-[var(--border-strong)]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                }`}
              >
                Schema (Valibot v1)
              </button>
              <button
                type="button"
                onClick={() => setEditorTab('input')}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  editorTab === 'input'
                    ? 'bg-[var(--surface)] text-[var(--ink)] ring-1 ring-[var(--border-strong)]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                }`}
              >
                Input JSON
              </button>
            </div>
            {editorTab === 'input' && (
              <button
                type="button"
                onClick={formatInputJson}
                className="cursor-pointer rounded px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
              >
                Format JSON
              </button>
            )}
          </div>

          <div className="relative flex-1 bg-[var(--code-bg)]">
            {editorTab === 'schema' ? (
              <textarea
                aria-label="Valibot schema editor"
                value={schema}
                onChange={(e) => {
                  setPresetId('custom');
                  setSchema(e.target.value);
                }}
                spellCheck={false}
                className="h-[460px] w-full resize-y bg-transparent p-4 font-mono text-[13px] leading-relaxed text-[var(--code-ink)] focus:outline-none"
              />
            ) : (
              <textarea
                aria-label="Input JSON editor"
                value={input}
                onChange={(e) => {
                  setPresetId('custom');
                  setInput(e.target.value);
                }}
                spellCheck={false}
                className="h-[460px] w-full resize-y bg-transparent p-4 font-mono text-[13px] leading-relaxed text-[var(--code-ink)] focus:outline-none"
              />
            )}
          </div>

          <div className="border-t border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-2 text-[11px] text-[var(--ink-muted)]">
            Executed inside an isolated Web Worker with a 500ms timeout guard. Variable{' '}
            <code className="font-mono text-[var(--ink-secondary)]">v</code> is real Valibot v1.
          </div>
        </div>

        {/* Options Rail */}
        {showOptions && (
          <div className="min-w-0 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] lg:col-span-3">
            <div className="border-b border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs font-semibold text-[var(--ink)]">
              Formatting Options
            </div>
            <div className="max-h-[520px] space-y-3.5 overflow-y-auto p-3.5 text-xs">
              <label className="block">
                <span className="mb-1 block font-medium text-[var(--ink-secondary)]">locale</span>
                <select
                  value={options.locale}
                  onChange={(e) => updateOpt('locale', e.target.value as SupportedLocaleOption)}
                  className="w-full rounded border border-[var(--border-strong)] bg-[var(--canvas)] px-2 py-1 font-mono text-xs text-[var(--ink)]"
                >
                  {LOCALES.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block font-medium text-[var(--ink-secondary)]">prefix</span>
                <input
                  type="text"
                  value={options.prefix}
                  onChange={(e) => updateOpt('prefix', e.target.value)}
                  placeholder="(locale default / omit)"
                  className="w-full rounded border border-[var(--border-strong)] bg-[var(--canvas)] px-2 py-1 font-mono text-xs text-[var(--ink)]"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-medium text-[var(--ink-secondary)]">
                  pathFormat
                </span>
                <select
                  value={options.pathFormat}
                  onChange={(e) => updateOpt('pathFormat', e.target.value as PathFormatOption)}
                  className="w-full rounded border border-[var(--border-strong)] bg-[var(--canvas)] px-2 py-1 font-mono text-xs text-[var(--ink)]"
                >
                  <option value="dot">dot</option>
                  <option value="bracket">bracket</option>
                  <option value="pointer">pointer (RFC 6901)</option>
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block font-medium text-[var(--ink-secondary)]">
                  unionStrategy
                </span>
                <select
                  value={options.unionStrategy}
                  onChange={(e) =>
                    updateOpt('unionStrategy', e.target.value as UnionStrategyOption)
                  }
                  className="w-full rounded border border-[var(--border-strong)] bg-[var(--canvas)] px-2 py-1 font-mono text-xs text-[var(--ink)]"
                >
                  <option value="smart">smart</option>
                  <option value="parent">parent</option>
                  <option value="flatten">flatten</option>
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block font-medium text-[var(--ink-secondary)]">
                  maxIssuesInMessage
                </span>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={options.maxIssuesInMessage}
                  onChange={(e) =>
                    updateOpt('maxIssuesInMessage', Math.max(1, Number(e.target.value) || 1))
                  }
                  className="w-full rounded border border-[var(--border-strong)] bg-[var(--canvas)] px-2 py-1 font-mono text-xs text-[var(--ink)]"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-medium text-[var(--ink-secondary)]">
                  redactPaths (comma)
                </span>
                <input
                  type="text"
                  value={options.redactPathsText}
                  onChange={(e) => updateOpt('redactPathsText', e.target.value)}
                  placeholder="password, *.token"
                  className="w-full rounded border border-[var(--border-strong)] bg-[var(--canvas)] px-2 py-1 font-mono text-xs text-[var(--ink)]"
                />
              </label>

              <div className="space-y-2 border-t border-[var(--border)] pt-3">
                {(
                  [
                    ['includePath', 'includePath'],
                    ['includeReceived', 'includeReceived'],
                    ['capitalize', 'capitalize'],
                    ['deduplicate', 'deduplicate'],
                    ['cliGroupByPath', 'CLI groupByPath'],
                    ['cliShowMetadata', 'CLI showMetadata'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={options[key]}
                      onChange={(e) => updateOpt(key, e.target.checked)}
                      className="h-3.5 w-3.5 accent-[var(--accent)]"
                    />
                    <span className="font-mono text-[11.5px] text-[var(--ink-secondary)]">
                      {label}
                    </span>
                  </label>
                ))}
              </div>

              <div className="space-y-2 border-t border-[var(--border)] pt-3">
                <label className="block">
                  <span className="mb-1 block font-medium text-[var(--ink-secondary)]">
                    HTTP status
                  </span>
                  <input
                    type="number"
                    value={options.httpStatus}
                    onChange={(e) => updateOpt('httpStatus', Number(e.target.value) || 400)}
                    className="w-full rounded border border-[var(--border-strong)] bg-[var(--canvas)] px-2 py-1 font-mono text-xs text-[var(--ink)]"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block font-medium text-[var(--ink-secondary)]">
                    HTTP instance
                  </span>
                  <input
                    type="text"
                    value={options.httpInstance}
                    onChange={(e) => updateOpt('httpInstance', e.target.value)}
                    className="w-full rounded border border-[var(--border-strong)] bg-[var(--canvas)] px-2 py-1 font-mono text-xs text-[var(--ink)]"
                  />
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Output Pane */}
        <div
          className={`flex min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] ${
            showOptions ? 'lg:col-span-5' : 'lg:col-span-6'
          }`}
        >
          <div className="flex flex-wrap gap-1 border-b border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-2">
            {OUTPUT_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setOutputTab(t.id)}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  outputTab === t.id
                    ? 'bg-[var(--surface)] text-[var(--ink)] ring-1 ring-[var(--border-strong)]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {!evalState && (
              <div className="py-12 text-center text-sm text-[var(--ink-muted)]">
                Running validator...
              </div>
            )}

            {evalState && !evalState.ok && (
              <div className="rounded-lg border border-[var(--danger)]/40 bg-[var(--danger-soft)] p-4 text-sm text-[var(--danger)]">
                <div className="font-semibold">
                  {evalState.stage === 'schema'
                    ? 'Schema error'
                    : evalState.stage === 'json'
                      ? 'Invalid JSON input'
                      : 'Runtime error'}
                </div>
                <pre className="mt-1.5 whitespace-pre-wrap font-mono text-xs">
                  {evalState.error}
                </pre>
              </div>
            )}

            {outputTab === 'code' && <CodeBlock title="usage.ts" code={generatedCode} compact />}

            {outputTab !== 'code' && evalState && evalState.ok && evalState.valid && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 rounded-lg border border-[var(--emerald)]/30 bg-[var(--emerald-soft)] px-3.5 py-2.5 text-sm font-medium text-[var(--emerald)]">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Payload passed validation with 0 issues.</span>
                </div>
                <CodeBlock title="result.output" code={evalState.parsedOutput} compact />
              </div>
            )}

            {outputTab !== 'code' && evalState && evalState.ok && !evalState.valid && (
              <>
                {outputTab === 'string' && (
                  <CodeBlock title="err.toString()" code={evalState.formattedString} compact />
                )}
                {outputTab === 'fields' && (
                  <div className="space-y-4">
                    <CodeBlock
                      title="toFieldErrors(result.issues)"
                      code={JSON.stringify(evalState.fieldErrors, null, 2)}
                      compact
                    />
                    <CodeBlock
                      title="toFirstFieldError(result.issues)"
                      code={JSON.stringify(evalState.firstFieldError, null, 2)}
                      compact
                    />
                  </div>
                )}
                {outputTab === 'nested' && (
                  <CodeBlock
                    title="toNestedErrors(result.issues)"
                    code={JSON.stringify(evalState.nestedErrors, null, 2)}
                    compact
                  />
                )}
                {outputTab === 'http' && (
                  <CodeBlock
                    title="application/problem+json"
                    code={JSON.stringify(evalState.problemDetails, null, 2)}
                    compact
                  />
                )}
                {outputTab === 'cli' && (
                  <AnsiTerminal
                    output={evalState.cliAnsi}
                    title="formatCliError(result, { colors: true })"
                  />
                )}
                {outputTab === 'raw' && (
                  <CodeBlock
                    title="result.issues (raw Valibot)"
                    code={JSON.stringify(evalState.rawIssues, null, 2)}
                    compact
                  />
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
