import { RECIPES } from 'virtual:recipes';
import { SIZES } from 'virtual:site';
import { type ReactNode, useMemo, useState } from 'react';
import * as v from 'valibot';
import { fromResult, toFirstFieldError } from 'valibot-validation-error';
import { formatCliError } from 'valibot-validation-error/cli';
import { toProblemDetails } from 'valibot-validation-error/http';
import { AnsiTerminal } from '@/components/AnsiTerminal';
import { CodeBlock } from '@/components/CodeBlock';
import { CopyButton } from '@/components/CopyButton';
import { Link } from '@/components/Link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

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

const INSTALL = {
  pnpm: 'pnpm add valibot-validation-error',
  npm: 'npm install valibot-validation-error',
  yarn: 'yarn add valibot-validation-error',
  bun: 'bun add valibot-validation-error',
};

const IMPORTS = [
  ['valibot-validation-error', 'Messages, field maps, lookups, merging', SIZES.core],
  ['valibot-validation-error/http', 'API responses in the RFC 9457 format', SIZES.http],
  ['valibot-validation-error/cli', 'Coloured terminal output', SIZES.cli],
  [
    'valibot-validation-error/standard-schema',
    'Zod, ArkType and other Standard Schema libraries',
    SIZES.standardSchema,
  ],
  ['valibot-validation-error/i18n', '16 languages for the connecting words', SIZES.oneLocale],
] as const;

/** Marks every place where `text` repeats one of the typed `values`. */
function markLeaks(text: string, values: string[]): ReactNode[] {
  const needles = values.filter(Boolean).map((value) => JSON.stringify(value));
  const nodes: ReactNode[] = [];
  let rest = text;
  while (rest) {
    const hits = needles
      .map((needle) => ({ needle, at: rest.indexOf(needle) }))
      .filter((hit) => hit.at >= 0)
      .sort((a, b) => a.at - b.at);
    const hit = hits[0];
    if (!hit) break;
    nodes.push(rest.slice(0, hit.at), <mark key={nodes.length}>{hit.needle}</mark>);
    rest = rest.slice(hit.at + hit.needle.length);
  }
  nodes.push(rest);
  return nodes;
}

export function HomePage() {
  const [values, setValues] = useState<Values>({
    email: 'ada@example',
    password: 'hunter2',
    zip: '941',
  });
  const [manager, setManager] = useState<keyof typeof INSTALL>('pnpm');

  const output = useMemo(() => {
    const { email, password, zip } = values;
    const result = v.safeParse(SignupSchema, { email, password, address: { zip } });
    if (result.success) return null;
    return {
      fields: toFirstFieldError(result),
      log: fromResult(result).message,
      api: JSON.stringify(toProblemDetails(result, { status: 422 }), null, 2),
      cli: formatCliError(result, { colors: true }),
      valibot: v.summarize(result.issues),
    };
  }, [values]);

  const valid = 'Every field is valid, so there is nothing to report.';
  const preClass = 'text-xs leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]';

  return (
    <>
      <section className="wrap grid items-start gap-x-16 gap-y-10 py-12 lg:grid-cols-[5fr_6fr] lg:py-16">
        <div>
          <h1 className="text-[clamp(2.4rem,4.7vw,3.9rem)] leading-[1.04]">
            Show people which field is wrong, and why
          </h1>
          <p className="mt-6 max-w-[44ch] text-lg text-muted-foreground">
            Turn Valibot issues into clear messages for forms, API responses, logs and terminals,
            without repeating what the user typed.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button
              size="lg"
              nativeButton={false}
              render={<Link to="/docs/getting-started">Get started</Link>}
            />
            <Button
              size="lg"
              variant="outline"
              nativeButton={false}
              render={<Link to="/playground">Open the playground</Link>}
            />
          </div>

          <Tabs
            value={manager}
            onValueChange={(value) => setManager(value as keyof typeof INSTALL)}
            className="mt-10 max-w-md gap-1"
          >
            <TabsList aria-label="Package manager" className="-ml-3">
              {Object.keys(INSTALL).map((name) => (
                <TabsTrigger key={name} value={name}>
                  {name}
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsContent
              value={manager}
              className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card py-1 pr-1 pl-4"
            >
              <code className="min-w-0 text-xs [overflow-wrap:anywhere]">{INSTALL[manager]}</code>
              <CopyButton text={INSTALL[manager]} label="Copy install command" />
            </TabsContent>
          </Tabs>
        </div>

        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <form
            className="grid gap-3 p-5 sm:px-7 sm:pt-6"
            aria-label="Try it with your own values"
            onSubmit={(event) => event.preventDefault()}
          >
            {FIELDS.map(({ id, label, path }) => {
              const message = output?.fields[path];
              return (
                <div key={id}>
                  <label htmlFor={id} className="mb-1.5 block font-semibold">
                    {label}
                  </label>
                  <Input
                    id={id}
                    value={values[id]}
                    onChange={(event) =>
                      setValues((current) => ({ ...current, [id]: event.target.value }))
                    }
                    autoComplete="off"
                    spellCheck={false}
                    aria-invalid={Boolean(message)}
                    aria-describedby={`${id}-message`}
                    className="h-12"
                  />
                  <p
                    id={`${id}-message`}
                    className={cn(
                      'min-h-7 pt-1 text-sm',
                      message ? 'text-destructive' : 'text-success',
                    )}
                  >
                    {message ?? 'Looks good'}
                  </p>
                </div>
              );
            })}
          </form>

          <Tabs defaultValue="log" className="gap-3 bg-secondary p-5 sm:px-7">
            <TabsList aria-label="Output for the same errors" className="-mx-2">
              {[
                ['log', 'Log line'],
                ['api', 'API response'],
                ['cli', 'Terminal'],
              ].map(([id, label]) => (
                <TabsTrigger key={id} value={id} className="data-active:bg-card">
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
            {/* A fixed height keeps the page still while messages come and go. */}
            <TabsContent value="log" className="h-48 overflow-y-auto">
              <pre className={preClass}>{output?.log ?? valid}</pre>
            </TabsContent>
            <TabsContent value="api" className="h-48 overflow-y-auto">
              <pre className={preClass}>{output?.api ?? valid}</pre>
            </TabsContent>
            <TabsContent value="cli" className="h-48 overflow-y-auto">
              {output ? (
                <AnsiTerminal output={output.cli} />
              ) : (
                <pre className={preClass}>{valid}</pre>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </section>

      <section className="border-y border-border bg-card py-16">
        <div className="wrap">
          <h2 className="text-3xl">What changes in your logs</h2>
          <p className="mt-3 max-w-[62ch] text-muted-foreground">
            Valibot&apos;s own messages can repeat the value that failed. Here is the form above,
            printed both ways. Anything the user typed is marked.
          </p>
          <div className="mt-8 grid gap-10 lg:grid-cols-2">
            <div className="min-w-0 border-l-4 border-destructive pl-5">
              <h3 className="text-lg">Valibot&apos;s v.summarize</h3>
              <pre className={cn(preClass, 'mt-3')}>
                {output ? markLeaks(output.valibot, Object.values(values)) : valid}
              </pre>
            </div>
            <div className="min-w-0 border-l-4 border-success pl-5">
              <h3 className="text-lg">With this library</h3>
              <pre className={cn(preClass, 'mt-3')}>
                {output ? markLeaks(output.log, Object.values(values)) : valid}
              </pre>
            </div>
          </div>
          <p className="mt-8 max-w-[62ch] text-muted-foreground">
            Need the values while debugging? Turn them on and keep chosen fields hidden with{' '}
            <Link to="/docs/privacy-and-security" hash="#redact-paths" className="text-link">
              redactPaths
            </Link>
            .
          </p>
        </div>
      </section>

      <section className="wrap grid gap-x-16 gap-y-6 py-16 lg:grid-cols-[1fr_2fr]">
        <div>
          <h2 className="text-3xl">Drop it into your framework</h2>
          <p className="mt-3 text-muted-foreground">
            One call returns a finished response, a field map for your form, or text for the
            terminal.
          </p>
        </div>
        <Tabs defaultValue={RECIPES[0]?.id} className="min-w-0 gap-3">
          <TabsList aria-label="Framework">
            {RECIPES.map((recipe) => (
              <TabsTrigger key={recipe.id} value={recipe.id}>
                {recipe.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {RECIPES.map(({ id, code }) => (
            <TabsContent key={id} value={id}>
              <CodeBlock title={code.title} code={code.content} html={code.html} />
            </TabsContent>
          ))}
        </Tabs>
      </section>

      <section className="wrap pb-20">
        <h2 className="text-3xl">Import only what you need</h2>
        <p className="mt-3 max-w-[62ch] text-muted-foreground">
          No runtime dependencies. Sizes are minified and gzipped, measured when this page was
          built. Importing only <code className="text-[0.875em]">fromValiError</code> costs{' '}
          {SIZES.minimal}.
        </p>
        <div className="mt-6 overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Import</th>
                <th scope="col" className="max-sm:hidden">
                  What it adds
                </th>
                <th scope="col">Size</th>
              </tr>
            </thead>
            <tbody>
              {IMPORTS.map(([name, purpose, size]) => (
                <tr key={name}>
                  <td>
                    <code>{name}</code>
                    <span className="mt-1 block text-sm text-muted-foreground sm:hidden">
                      {purpose}
                    </span>
                  </td>
                  <td className="max-sm:hidden">{purpose}</td>
                  <td className="whitespace-nowrap tabular-nums">{size}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
