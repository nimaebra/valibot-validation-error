import { useMemo } from 'react';
import { AnsiTerminal } from '@/components/AnsiTerminal';
import { CodeBlock } from '@/components/CodeBlock';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { generateUsageCode } from './codegen';
import type { PlaygroundOptions, PlaygroundOutputTab, WorkerEvalResponse } from './types';

const TABS: { id: PlaygroundOutputTab; label: string }[] = [
  { id: 'string', label: 'String' },
  { id: 'fields', label: 'Fields' },
  { id: 'nested', label: 'Nested' },
  { id: 'json', label: 'Flat / JSON' },
  { id: 'http', label: 'HTTP' },
  { id: 'cli', label: 'CLI' },
  { id: 'compare', label: 'Compare' },
  { id: 'raw', label: 'Raw' },
  { id: 'code', label: 'Code' },
];

const ERROR_TITLES = {
  schema: "The schema doesn't compile",
  json: "The input isn't valid JSON",
  runtime: "The schema couldn't run",
};

const json = (value: unknown) => JSON.stringify(value, null, 2);

function Json({ title, value }: { title: string; value: unknown }) {
  return <CodeBlock title={title} language="json" code={json(value)} />;
}

function Output({ tab, result }: { tab: PlaygroundOutputTab; result: WorkerEvalResponse | null }) {
  if (!result) return <p className="py-6 text-muted-foreground">Running the schema</p>;

  if (!result.ok) {
    return (
      <div
        role="alert"
        className="rounded-lg border border-destructive/40 bg-error-surface p-4 text-sm text-destructive"
      >
        <p className="font-semibold">{ERROR_TITLES[result.stage]}</p>
        <pre className="mt-1 text-xs whitespace-pre-wrap [overflow-wrap:anywhere]">
          {result.error}
        </pre>
      </div>
    );
  }

  if (result.valid) {
    return (
      <>
        <p className="rounded-lg border border-success/30 bg-success-surface px-3.5 py-2.5 text-sm font-medium text-success">
          The input is valid. Change a value to see errors.
        </p>
        <CodeBlock title="result.output" language="json" code={result.parsedOutput} />
      </>
    );
  }

  switch (tab) {
    case 'string':
      return <CodeBlock title="fromResult(result).message" code={result.formattedString} />;
    case 'fields':
      return (
        <>
          <Json title="toFieldErrors(result)" value={result.fieldErrors} />
          <Json title="toFirstFieldError(result)" value={result.firstFieldError} />
        </>
      );
    case 'nested':
      return <Json title="toNestedErrors(result)" value={result.nestedErrors} />;
    case 'json':
      return (
        <>
          <Json title="toFlat(result)" value={result.flatErrors} />
          <Json title="fromResult(result).toJSON()" value={result.errorJson} />
        </>
      );
    case 'http':
      return <Json title="toProblemDetails(result)" value={result.problemDetails} />;
    case 'cli':
      return <AnsiTerminal title="formatCliError(result)" output={result.cliAnsi} />;
    case 'compare':
      return (
        <>
          <CodeBlock title="This library: fromResult(result)" code={result.formattedString} />
          <CodeBlock title="Valibot: v.summarize(result.issues)" code={result.valibotSummary} />
          <Json title="Valibot: v.flatten(result.issues)" value={result.valibotFlatten} />
        </>
      );
    case 'raw':
      return <Json title="result.issues" value={result.rawIssues} />;
    case 'code':
      return null;
  }
}

interface ResultPanelProps {
  tab: PlaygroundOutputTab;
  onTabChange: (tab: PlaygroundOutputTab) => void;
  result: WorkerEvalResponse | null;
  schema: string;
  input: string;
  options: PlaygroundOptions;
}

export function ResultPanel({
  tab,
  onTabChange,
  result,
  schema,
  input,
  options,
}: ResultPanelProps) {
  const code = useMemo(
    () => (tab === 'code' ? generateUsageCode(schema, input, options, 'string') : ''),
    [schema, input, options, tab],
  );

  return (
    <Tabs
      value={tab}
      onValueChange={(value) => onTabChange(value as PlaygroundOutputTab)}
      className="min-h-0 flex-1 gap-0"
    >
      <div className="border-b border-border bg-muted/40 p-2 md:hidden">
        <Select
          value={tab}
          onValueChange={(value) => value && onTabChange(value as PlaygroundOutputTab)}
        >
          <SelectTrigger className="w-full" aria-label="Result format">
            <SelectValue>{TABS.find((entry) => entry.id === tab)?.label}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {TABS.map(({ id, label }) => (
              <SelectItem key={id} value={id}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="border-b border-border bg-muted/40 px-2 py-1.5 max-md:hidden">
        <TabsList aria-label="Result format">
          {TABS.map(({ id, label }) => (
            <TabsTrigger key={id} value={id} className="px-2">
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      <TabsContent
        key={tab}
        value={tab}
        className="panel-in flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3 sm:p-4"
      >
        {tab === 'code' ? (
          <CodeBlock title="usage.ts" code={code} />
        ) : (
          <Output tab={tab} result={result} />
        )}
      </TabsContent>
    </Tabs>
  );
}
