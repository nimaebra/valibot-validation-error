import { PRIVACY_SAMPLE, RECIPES, SUBPATHS } from 'virtual:recipes';
import { SIZES } from 'virtual:site';
import { ArrowRight } from 'lucide-react';
import { type CSSProperties, type ReactNode, useMemo, useState } from 'react';
import * as v from 'valibot';
import { fromResult, toFieldErrors, toNestedErrors } from 'valibot-validation-error';
import { formatCliError } from 'valibot-validation-error/cli';
import { toProblemDetails } from 'valibot-validation-error/http';
import { AnsiTerminal } from '@/components/AnsiTerminal';
import { CodeBlock } from '@/components/CodeBlock';
import { CopyButton } from '@/components/CopyButton';
import { Link } from '@/components/Link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ValibotV3D } from '@/components/ValibotV3D';
import { cn } from '@/lib/utils';

const INSTALL = {
  pnpm: 'pnpm add valibot-validation-error',
  npm: 'npm install valibot-validation-error',
  yarn: 'yarn add valibot-validation-error',
  bun: 'bun add valibot-validation-error',
};

const SignupSchema = v.object({
  email: v.pipe(v.string(), v.email()),
  password: v.pipe(v.string(), v.minLength(10)),
  address: v.object({ zip: v.pipe(v.string(), v.minLength(5)) }),
});

const FIELDS = [
  { id: 'email', label: 'Email', path: 'email' },
  { id: 'password', label: 'Password', path: 'password' },
  { id: 'zip', label: 'ZIP code', path: 'address.zip' },
] as const;

type Values = Record<(typeof FIELDS)[number]['id'], string>;

const json = (value: unknown) => JSON.stringify(value, null, 2);
const step = (index: number) => ({ '--step': index }) as CSSProperties;
const heading = 'text-2xl tracking-tight sm:text-3xl';

function InstallCommand() {
  const [manager, setManager] = useState<keyof typeof INSTALL>('pnpm');
  return (
    <Tabs
      value={manager}
      onValueChange={(value) => setManager(value as keyof typeof INSTALL)}
      className="w-full gap-1 rounded-lg border border-border bg-card p-1.5 shadow-2xs md:w-auto md:flex-row md:items-center md:gap-3"
    >
      <TabsList aria-label="Package manager" className="shrink-0">
        {Object.keys(INSTALL).map((name) => (
          <TabsTrigger key={name} value={name} className="font-mono text-xs">
            {name}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent
        value={manager}
        className="flex min-w-0 items-center justify-between gap-2 pl-2 md:w-[25.5rem] md:pl-0"
      >
        <code className="min-w-0 text-left text-xs [overflow-wrap:anywhere]">
          {INSTALL[manager]}
        </code>
        <CopyButton text={INSTALL[manager]} label="Copy install command" />
      </TabsContent>
    </Tabs>
  );
}

function Demo() {
  const [redact, setRedact] = useState(true);
  const [values, setValues] = useState<Values>({
    email: 'ada@example',
    password: 'hunter2',
    zip: '941',
  });

  const output = useMemo(() => {
    const { email, password, zip } = values;
    const result = v.safeParse(SignupSchema, { email, password, address: { zip } });
    if (result.success) return null;
    const options = { includeReceived: !redact };
    return {
      invalid: toFieldErrors(result),
      raw: json(result.issues),
      string: fromResult(result, options).toString(),
      fields: json(toFieldErrors(result, options)),
      nested: json(toNestedErrors(result, options)),
      http: json(toProblemDetails(result, { status: 422, instance: '/signup', ...options })),
      cli: formatCliError(result, { colors: true, ...options }),
    };
  }, [values, redact]);

  const views: { id: string; label: string; call: string; body: ReactNode }[] = output
    ? [
        {
          id: 'raw',
          label: 'Raw Valibot',
          call: 'What Valibot returns, with the typed values inside',
          body: <CodeBlock title="result.issues" language="json" code={output.raw} />,
        },
        {
          id: 'string',
          label: 'String',
          call: 'One line for logs',
          body: <CodeBlock title="fromResult(result).toString()" code={output.string} />,
        },
        {
          id: 'fields',
          label: 'Field errors',
          call: 'Messages by field, ready for a form',
          body: <CodeBlock title="toFieldErrors(result)" language="json" code={output.fields} />,
        },
        {
          id: 'nested',
          label: 'Nested tree',
          call: 'The same shape as your data',
          body: <CodeBlock title="toNestedErrors(result)" language="json" code={output.nested} />,
        },
        {
          id: 'http',
          label: 'HTTP 422',
          call: 'A Problem Details response body',
          body: <CodeBlock title="toProblemDetails(result)" language="json" code={output.http} />,
        },
        {
          id: 'cli',
          label: 'CLI',
          call: 'Coloured output for the terminal',
          body: <AnsiTerminal title="formatCliError(result)" output={output.cli} />,
        },
      ]
    : [];

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card text-left shadow-sm lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <form
        aria-label="Try your own values"
        onSubmit={(event) => event.preventDefault()}
        className="grid content-start gap-3 border-border p-4 max-lg:border-b sm:max-lg:grid-cols-3 lg:gap-4 lg:border-r lg:p-5"
      >
        <p className="text-sm font-semibold sm:max-lg:col-span-3">Try your own values</p>
        {FIELDS.map(({ id, label, path }) => {
          const invalid = Boolean(output?.invalid[path]);
          return (
            <div key={id}>
              <div className="mb-1 flex items-baseline justify-between text-sm">
                <label htmlFor={id} className="font-medium">
                  {label}
                </label>
                <span
                  id={`${id}-state`}
                  className={cn('text-xs', invalid ? 'text-destructive' : 'text-success')}
                >
                  {invalid ? 'Invalid' : 'Valid'}
                </span>
              </div>
              <Input
                id={id}
                value={values[id]}
                onChange={(event) =>
                  setValues((current) => ({ ...current, [id]: event.target.value }))
                }
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                aria-invalid={invalid}
                aria-describedby={`${id}-state`}
                className="font-mono"
              />
            </div>
          );
        })}
      </form>

      <Tabs defaultValue="string" className="gap-0">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-border bg-muted/40 px-4 py-2">
          <TabsList aria-label="Output format" className="max-md:-mx-1">
            {(output ? views : [{ id: 'string', label: 'String' }]).map(({ id, label }) => (
              <TabsTrigger key={id} value={id}>
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
          {/* biome-ignore lint/a11y/noLabelWithoutControl: Switch renders the labelled input */}
          <label className="flex min-h-9 cursor-pointer items-center gap-2.5 text-sm font-medium max-md:min-h-11">
            <Switch checked={redact} onCheckedChange={setRedact} />
            Hide typed values
          </label>
        </div>

        {/* A fixed height keeps the page still while messages come and go. */}
        <div className="h-72 overflow-y-auto p-4 lg:p-5">
          {views.map(({ id, call, body }) => (
            <TabsContent key={id} value={id} className="panel-in grid gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-x-4 text-sm">
                <p className="text-muted-foreground">{call}</p>
                <p
                  className={cn(
                    'font-medium',
                    redact && id !== 'raw' ? 'text-success' : 'text-destructive',
                  )}
                >
                  {redact && id !== 'raw' ? 'Typed values hidden' : 'Typed values visible'}
                </p>
              </div>
              {body}
            </TabsContent>
          ))}
          {!output && (
            <p className="rounded-lg border border-success/30 bg-success-surface px-3.5 py-2.5 text-sm font-medium text-success">
              Every field is valid, so there is nothing to report.
            </p>
          )}
        </div>
      </Tabs>
    </div>
  );
}

function Subpaths() {
  const [activeId, setActiveId] = useState(SUBPATHS[0]?.id);
  const active = SUBPATHS.find(({ id }) => id === activeId);

  return (
    <div className="mt-10 grid gap-8 lg:grid-cols-12">
      <ul className="min-w-0 divide-y divide-border border-y border-border lg:col-span-5">
        {SUBPATHS.map(({ id, sizes, summary, code }) => {
          const selected = id === activeId;
          return (
            <li key={id}>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => setActiveId(id)}
                className={cn(
                  'w-full cursor-pointer border-l-2 border-transparent px-3.5 py-4 text-left transition-colors -outline-offset-2',
                  selected ? 'border-primary bg-accent/60' : 'hover:bg-muted/70',
                )}
              >
                <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <code className="min-w-0 text-sm font-semibold [overflow-wrap:anywhere]">
                    {code.title}
                  </code>
                  <span className="shrink-0 font-mono text-xs text-muted-foreground">
                    {sizes.map((size) => SIZES[size]).join(' to ')}
                  </span>
                </span>
                <span className="mt-1 block text-sm text-muted-foreground">{summary}</span>
              </button>
              {/* On small screens the code opens under its own row. */}
              {selected && (
                <CodeBlock
                  className="panel-in my-3 lg:hidden"
                  title={code.title}
                  code={code.content}
                  html={code.html}
                />
              )}
            </li>
          );
        })}
      </ul>

      <div className="min-w-0 lg:col-span-7">
        {active && (
          <CodeBlock
            key={active.id}
            className="panel-in mb-4 max-lg:hidden"
            title={active.code.title}
            code={active.code.content}
            html={active.code.html}
          />
        )}
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link to="/docs/subpaths">Read about optional imports</Link>}
        />
      </div>
    </div>
  );
}

export function HomePage() {
  const [recipeId, setRecipeId] = useState(RECIPES[0]?.id);
  const recipe = RECIPES.find(({ id }) => id === recipeId);

  return (
    <>
      {/* The hero runs up behind the transparent header. */}
      <section className="hero-backdrop -mt-15 pt-22 pb-16 sm:pt-24 sm:pb-20">
        <div className="wrap">
          <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
            <div className="hero-enter mb-3">
              <ValibotV3D />
            </div>
            <h1
              className="hero-enter text-[clamp(2.4rem,5.8vw,4.35rem)] leading-[1.04] font-extrabold tracking-[-0.035em] sm:[text-wrap:wrap]"
              style={step(1)}
            >
              Clean, <span className="whitespace-nowrap">privacy-safe</span> errors{' '}
              <span className="whitespace-nowrap">for Valibot v1</span>
            </h1>
            <p
              className="hero-enter mt-5 max-w-[54ch] text-base text-muted-foreground sm:text-lg"
              style={step(1)}
            >
              Turn raw validation issues into readable messages, form errors, API responses and
              terminal output, with zero dependencies.
            </p>
            <div
              className="hero-enter mt-7 flex w-full flex-col items-center gap-3 lg:flex-row lg:justify-center"
              style={step(2)}
            >
              <InstallCommand />
              <Button
                size="lg"
                nativeButton={false}
                className="shrink-0 max-md:w-full"
                render={
                  <Link to="/playground">
                    Open playground
                    <ArrowRight />
                  </Link>
                }
              />
            </div>
          </div>
          <div className="hero-enter mx-auto mt-10 max-w-6xl" style={step(3)}>
            <Demo />
          </div>
        </div>
      </section>

      <section className="border-t border-border">
        <div className="wrap reveal grid gap-10 py-20 lg:grid-cols-12 lg:items-center">
          <div className="min-w-0 lg:col-span-5">
            <h2 className={heading}>Keep secrets out of logs by default</h2>
            <p className="mt-4 max-w-[60ch] text-muted-foreground">
              Valibot&apos;s own messages can repeat the value that failed. This library leaves it
              out and keeps the useful part, such as the expected length.
            </p>
            <p className="mt-4 max-w-[60ch] text-muted-foreground">
              Need the values while debugging? Turn them on with{' '}
              <code className="text-[0.875em] text-foreground">includeReceived</code>, and list the
              fields that must stay hidden in{' '}
              <code className="text-[0.875em] text-foreground">redactPaths</code>.
            </p>
            <Button
              variant="outline"
              nativeButton={false}
              className="mt-6"
              render={<Link to="/docs/privacy-and-security">Read the privacy guide</Link>}
            />
          </div>
          <CodeBlock
            className="lg:col-span-7"
            title={PRIVACY_SAMPLE.title}
            code={PRIVACY_SAMPLE.content}
            html={PRIVACY_SAMPLE.html}
          />
        </div>
      </section>

      <section className="border-t border-border bg-muted/40">
        <div className="wrap reveal py-20">
          <h2 className={heading}>Pay only for what you import</h2>
          <p className="mt-3 max-w-[60ch] text-muted-foreground">
            Each integration is a separate import with no runtime dependencies. Sizes are minified
            and gzipped, measured when this page was built.
          </p>
          <Subpaths />
        </div>
      </section>

      <section className="border-t border-border">
        <div className="wrap reveal py-20">
          <h2 className={heading}>Drop into your stack in minutes</h2>
          <p className="mt-3 max-w-[60ch] text-muted-foreground">
            One call returns a finished response, a field map for your form, or text for the
            terminal.
          </p>
          <fieldset className="mt-8 flex flex-wrap gap-2">
            <legend className="sr-only">Framework</legend>
            {RECIPES.map(({ id, label }) => (
              <Button
                key={id}
                type="button"
                variant="outline"
                aria-pressed={id === recipeId}
                onClick={() => setRecipeId(id)}
                className="aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:text-accent-foreground dark:aria-pressed:border-primary dark:aria-pressed:bg-accent"
              >
                {label}
              </Button>
            ))}
          </fieldset>
          {recipe && (
            <CodeBlock
              key={recipe.id}
              className="panel-in mt-5"
              title={recipe.code.title}
              code={recipe.code.content}
              html={recipe.code.html}
            />
          )}
        </div>
      </section>
    </>
  );
}
