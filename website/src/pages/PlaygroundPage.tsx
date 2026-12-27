import {
  AlertCircle,
  Check,
  CheckCircle2,
  RotateCcw,
  Share2,
  SlidersHorizontal,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnsiTerminal } from '@/components/AnsiTerminal';
import { CodeBlock } from '@/components/CodeBlock';
import { CodeEditor } from '@/components/CodeEditor';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useRoute } from '@/lib/router';
import {
  decodeLegacyPlaygroundState,
  decodePlaygroundState,
  encodePlaygroundState,
} from '@/lib/share';
import { generateUsageCode } from '@/playground/codegen';
import { PLAYGROUND_PRESETS } from '@/playground/presets';
import {
  DEFAULT_PLAYGROUND_OPTIONS,
  type PathFormatOption,
  type PlaygroundOptions,
  type PlaygroundOutputTab,
  type SupportedLocaleOption,
  type UnionStrategyOption,
  type WorkerEvalResponse,
} from '@/playground/types';

const OUTPUT_TABS: Array<{ id: PlaygroundOutputTab; label: string }> = [
  { id: 'string', label: 'String' },
  { id: 'fields', label: 'Fields' },
  { id: 'nested', label: 'Nested' },
  { id: 'json', label: 'Flat / JSON' },
  { id: 'compare', label: 'Compare' },
  { id: 'http', label: 'RFC 9457' },
  { id: 'cli', label: 'CLI' },
  { id: 'raw', label: 'Raw' },
  { id: 'code', label: 'Code' },
];

const LOCALES: SupportedLocaleOption[] = [
  'en',
  'de',
  'es',
  'fr',
  'pt',
  'ja',
  'zh',
  'fa',
  'ar',
  'it',
  'ko',
  'nl',
  'pl',
  'ru',
  'tr',
  'uk',
];

function createEvalWorker(): Worker {
  return new Worker(new URL('../playground/evaluator.worker.ts', import.meta.url), {
    type: 'module',
  });
}

function getInitialState(hash: string) {
  const shared = decodeLegacyPlaygroundState(hash);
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

  useEffect(() => {
    if (hash.startsWith('#z=')) {
      let active = true;
      decodePlaygroundState(hash).then((shared) => {
        if (!active || !shared) return;
        setPresetId('custom');
        setSchema(shared.schema);
        setInput(shared.input);
        setOptions({ ...DEFAULT_PLAYGROUND_OPTIONS, ...shared.options });
        if (shared.tab) setOutputTab(shared.tab);
      });
      return () => {
        active = false;
      };
    }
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
    const encoded = await encodePlaygroundState({ schema, input, options, tab: outputTab });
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

  const presetLabel =
    presetId === 'custom'
      ? 'Custom / Shared'
      : (PLAYGROUND_PRESETS.find((p) => p.id === presetId)?.name ?? 'Select preset');

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-base font-bold tracking-tight text-foreground">Playground</h1>

          <Select
            value={presetId}
            onValueChange={(value) => {
              if (value && value !== 'custom') applyPreset(value);
            }}
          >
            <SelectTrigger className="w-60" aria-label="Choose playground preset">
              <SelectValue>{presetLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {presetId === 'custom' && <SelectItem value="custom">Custom / Shared</SelectItem>}
                {PLAYGROUND_PRESETS.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          {evalState?.ok && (
            <Badge
              variant={evalState.valid ? 'secondary' : 'destructive'}
              className="gap-1.5 font-mono"
            >
              {evalState.valid ? (
                <>
                  <CheckCircle2 />
                  <span>Valid ({evalState.durationMs}ms)</span>
                </>
              ) : (
                <>
                  <AlertCircle />
                  <span>
                    {evalState.issueCount} {evalState.issueCount === 1 ? 'issue' : 'issues'} (
                    {evalState.durationMs}ms)
                  </span>
                </>
              )}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant={showOptions ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => setShowOptions((v) => !v)}
          >
            <SlidersHorizontal data-icon="inline-start" />
            <span>Options</span>
          </Button>

          <Button type="button" variant="outline" size="sm" onClick={resetPreset}>
            <RotateCcw data-icon="inline-start" />
            <span>Reset</span>
          </Button>

          <Button type="button" size="sm" onClick={handleShare}>
            {copiedShare ? (
              <>
                <Check data-icon="inline-start" />
                <span>Link copied</span>
              </>
            ) : (
              <>
                <Share2 data-icon="inline-start" />
                <span>Share</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Main 3-pane Workbench */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Editors Pane */}
        <div
          className={`flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card ${
            showOptions ? 'lg:col-span-4' : 'lg:col-span-6'
          }`}
        >
          <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/40 px-3 py-2">
            <Tabs
              value={editorTab}
              onValueChange={(value) => setEditorTab(value as 'schema' | 'input')}
            >
              <TabsList>
                <TabsTrigger value="schema">Schema (v1)</TabsTrigger>
                <TabsTrigger value="input">Input JSON</TabsTrigger>
              </TabsList>
            </Tabs>
            {editorTab === 'input' && (
              <Button type="button" variant="ghost" size="xs" onClick={formatInputJson}>
                Format JSON
              </Button>
            )}
          </div>

          {editorTab === 'schema' ? (
            <CodeEditor
              ariaLabel="Valibot schema editor"
              language="typescript"
              value={schema}
              onChange={(val) => {
                setPresetId('custom');
                setSchema(val);
              }}
            />
          ) : (
            <CodeEditor
              ariaLabel="Input JSON editor"
              language="json"
              value={input}
              onFormatShortcut={formatInputJson}
              onChange={(val) => {
                setPresetId('custom');
                setInput(val);
              }}
            />
          )}

          <div className="border-t border-border bg-muted/40 px-3.5 py-2 text-xs text-muted-foreground">
            Sandboxed Web Worker (500ms guard) ·{' '}
            <code className="font-mono text-foreground">v</code> is Valibot v1 ·{' '}
            <code className="font-mono text-foreground">Tab</code> indents ·{' '}
            <code className="font-mono text-foreground">⌘⇧F</code> formats JSON
          </div>
        </div>

        {/* Options Rail */}
        {showOptions && (
          <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card lg:col-span-3">
            <div className="border-b border-border bg-muted/40 px-4 py-2.5 text-sm font-semibold text-foreground">
              Formatting Options
            </div>
            <ScrollArea className="h-[520px]">
              <div className="p-4">
                <FieldGroup className="gap-4">
                  <Field>
                    <FieldLabel htmlFor="opt-locale">locale</FieldLabel>
                    <Select
                      value={options.locale}
                      onValueChange={(val) => {
                        if (val) updateOpt('locale', val as SupportedLocaleOption);
                      }}
                    >
                      <SelectTrigger id="opt-locale" className="w-full font-mono">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {LOCALES.map((loc) => (
                            <SelectItem key={loc} value={loc} className="font-mono">
                              {loc}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="opt-prefix">prefix</FieldLabel>
                    <Input
                      id="opt-prefix"
                      type="text"
                      value={options.prefix}
                      onChange={(e) => updateOpt('prefix', e.target.value)}
                      placeholder="(locale default / omit)"
                      className="font-mono"
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="opt-path-format">pathFormat</FieldLabel>
                    <Select
                      value={options.pathFormat}
                      onValueChange={(val) => {
                        if (val) updateOpt('pathFormat', val as PathFormatOption);
                      }}
                    >
                      <SelectTrigger id="opt-path-format" className="w-full font-mono">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="dot" className="font-mono">
                            dot
                          </SelectItem>
                          <SelectItem value="bracket" className="font-mono">
                            bracket
                          </SelectItem>
                          <SelectItem value="pointer" className="font-mono">
                            pointer (RFC 6901)
                          </SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="opt-union">unionStrategy</FieldLabel>
                    <Select
                      value={options.unionStrategy}
                      onValueChange={(val) => {
                        if (val) updateOpt('unionStrategy', val as UnionStrategyOption);
                      }}
                    >
                      <SelectTrigger id="opt-union" className="w-full font-mono">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="smart" className="font-mono">
                            smart
                          </SelectItem>
                          <SelectItem value="parent" className="font-mono">
                            parent
                          </SelectItem>
                          <SelectItem value="flatten" className="font-mono">
                            flatten
                          </SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="opt-max-issues">maxIssuesInMessage</FieldLabel>
                    <Input
                      id="opt-max-issues"
                      type="number"
                      min={1}
                      max={99}
                      value={options.maxIssuesInMessage}
                      onChange={(e) =>
                        updateOpt('maxIssuesInMessage', Math.max(1, Number(e.target.value) || 1))
                      }
                      className="font-mono"
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="opt-redact-paths">
                      redactPaths (comma separated)
                    </FieldLabel>
                    <Input
                      id="opt-redact-paths"
                      type="text"
                      value={options.redactPathsText}
                      onChange={(e) => updateOpt('redactPathsText', e.target.value)}
                      placeholder="password, *.token"
                      className="font-mono"
                    />
                  </Field>

                  <Separator />

                  <div className="flex flex-col gap-3">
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
                      <Field key={key} orientation="horizontal">
                        <Checkbox
                          id={`opt-${key}`}
                          checked={options[key]}
                          onCheckedChange={(checked) => updateOpt(key, Boolean(checked))}
                        />
                        <FieldLabel
                          htmlFor={`opt-${key}`}
                          className="cursor-pointer font-mono text-sm font-normal"
                        >
                          {label}
                        </FieldLabel>
                      </Field>
                    ))}
                  </div>

                  <Separator />

                  <div className="grid grid-cols-3 gap-2.5">
                    <Field className="col-span-1">
                      <FieldLabel htmlFor="opt-http-status">Status</FieldLabel>
                      <Input
                        id="opt-http-status"
                        type="number"
                        value={options.httpStatus}
                        onChange={(e) => updateOpt('httpStatus', Number(e.target.value) || 400)}
                        className="font-mono"
                      />
                    </Field>
                    <Field className="col-span-2">
                      <FieldLabel htmlFor="opt-http-instance">HTTP instance</FieldLabel>
                      <Input
                        id="opt-http-instance"
                        type="text"
                        value={options.httpInstance}
                        onChange={(e) => updateOpt('httpInstance', e.target.value)}
                        className="font-mono"
                      />
                    </Field>
                  </div>
                </FieldGroup>
              </div>
            </ScrollArea>
          </div>
        )}

        {/* Output Pane */}
        <div
          className={`flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card ${
            showOptions ? 'lg:col-span-5' : 'lg:col-span-6'
          }`}
        >
          <div className="overflow-x-auto border-b border-border bg-muted/40 px-2.5 py-2">
            <Tabs
              value={outputTab}
              onValueChange={(value) => setOutputTab(value as PlaygroundOutputTab)}
            >
              <TabsList>
                {OUTPUT_TABS.map((t) => (
                  <TabsTrigger key={t.id} value={t.id}>
                    {t.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {!evalState && (
              <div className="py-12 text-center text-sm text-muted-foreground">
                Running validator...
              </div>
            )}

            {evalState && !evalState.ok && (
              <div className="rounded-lg border border-destructive/40 bg-destructive-foreground p-4 text-sm text-destructive">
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

            {outputTab === 'code' && (
              <CodeBlock title="usage.ts" language="ts" code={generatedCode} compact />
            )}

            {outputTab !== 'code' && evalState?.ok && evalState.valid && (
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success-subtle px-3.5 py-2.5 text-sm font-medium text-success">
                  <CheckCircle2 className="size-4 shrink-0" />
                  <span>Payload passed validation with 0 issues.</span>
                </div>
                <CodeBlock
                  title="result.output"
                  language="json"
                  code={evalState.parsedOutput}
                  compact
                />
              </div>
            )}

            {outputTab !== 'code' && evalState?.ok && !evalState.valid && (
              <div key={outputTab} className="vve-panel-in flex flex-col gap-4">
                {outputTab === 'string' && (
                  <CodeBlock
                    title="err.toString()"
                    language="text"
                    code={evalState.formattedString}
                    compact
                  />
                )}
                {outputTab === 'fields' && (
                  <>
                    <CodeBlock
                      title="toFieldErrors(result.issues)"
                      language="json"
                      code={JSON.stringify(evalState.fieldErrors, null, 2)}
                      compact
                    />
                    <CodeBlock
                      title="toFirstFieldError(result.issues)"
                      language="json"
                      code={JSON.stringify(evalState.firstFieldError, null, 2)}
                      compact
                    />
                  </>
                )}
                {outputTab === 'nested' && (
                  <CodeBlock
                    title="toNestedErrors(result)"
                    language="json"
                    code={JSON.stringify(evalState.nestedErrors, null, 2)}
                    compact
                  />
                )}
                {outputTab === 'json' && (
                  <>
                    <CodeBlock
                      title="toFlat(result)"
                      language="json"
                      code={JSON.stringify(evalState.flatErrors, null, 2)}
                      compact
                    />
                    <CodeBlock
                      title="err.toJSON()"
                      language="json"
                      code={JSON.stringify(evalState.errorJson, null, 2)}
                      compact
                    />
                  </>
                )}
                {outputTab === 'compare' && (
                  <>
                    <CodeBlock
                      title="valibot-validation-error — fromResult(result).toString()"
                      language="text"
                      code={evalState.formattedString}
                      compact
                    />
                    <CodeBlock
                      title="Valibot built-in — v.summarize(result.issues)"
                      language="text"
                      code={evalState.valibotSummary}
                      compact
                    />
                    <CodeBlock
                      title="Valibot built-in — v.flatten(result.issues)"
                      language="json"
                      code={JSON.stringify(evalState.valibotFlatten, null, 2)}
                      compact
                    />
                  </>
                )}
                {outputTab === 'http' && (
                  <CodeBlock
                    title="application/problem+json"
                    language="json"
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
                    language="json"
                    code={JSON.stringify(evalState.rawIssues, null, 2)}
                    compact
                  />
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
