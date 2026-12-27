import { ArrowRight, Check, Copy } from 'lucide-react';
import { useMemo, useState } from 'react';
import * as v from 'valibot';
import { fromResult, toFieldErrors, toNestedErrors } from 'valibot-validation-error';
import { formatCliError } from 'valibot-validation-error/cli';
import { toProblemDetails } from 'valibot-validation-error/http';
import { AnsiTerminal } from '@/components/AnsiTerminal';
import { CodeBlock } from '@/components/CodeBlock';
import { Link } from '@/components/Link';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { ValibotV3D } from '@/components/ValibotV3D';
import { useReveal } from '@/lib/useReveal';

type PkgManager = 'pnpm' | 'npm' | 'yarn' | 'bun';
type HeroTab = 'raw' | 'string' | 'fields' | 'nested' | 'http' | 'cli';
type FrameworkKey = 'nextjs' | 'hono' | 'express' | 'fastify' | 'react' | 'cli';

const INSTALL_COMMANDS: Record<PkgManager, string> = {
  pnpm: 'pnpm add valibot-validation-error',
  npm: 'npm install valibot-validation-error',
  yarn: 'yarn add valibot-validation-error',
  bun: 'bun add valibot-validation-error',
};

const HeroSchema = v.object({
  email: v.pipe(v.string(), v.email()),
  password: v.pipe(v.string(), v.minLength(10)),
  addresses: v.array(v.object({ zip: v.pipe(v.string(), v.minLength(5)) })),
});

const HERO_PAYLOAD = {
  email: 'secret-user-input',
  password: 'pw1',
  addresses: [{ zip: '12' }],
};

const PRIVACY_EXAMPLE = `import { createFormatter } from 'valibot-validation-error';

const validator = createFormatter({
  includeReceived: true,
  redactPaths: ['password', 'auth.*', 'users[*].ssn', '**.apiKey'],
});

const err = validator.fromResult(result);
// Sensitive fields stay redacted across strings, toJSON(),
// structured outputs, RFC 9457 responses, and CLI output.`;

const SUBPATHS = [
  {
    id: 'core',
    importPath: 'valibot-validation-error',
    size: '3.2 to 4.8 KB gzip',
    summary:
      'Core converters, unwrapResult, assertValid, mergeValidationErrors, createFormatter, and field lookups.',
    code: `import { createFormatter } from 'valibot-validation-error';

const fmt = createFormatter({
  prefix: 'Invalid payload',
  redactPaths: ['password', 'auth.*'],
});

const err = fmt.fromResult(result);`,
  },
  {
    id: 'standard',
    importPath: 'valibot-validation-error/standard-schema',
    size: '3.7 KB gzip',
    summary: 'Privacy-safe Standard Schema v1 adapter that works without installing Valibot.',
    code: `import { fromStandardResult } from 'valibot-validation-error/standard-schema';

const result = await schema['~standard'].validate(input);
const err = fromStandardResult(result);`,
  },
  {
    id: 'http',
    importPath: 'valibot-validation-error/http',
    size: '3.0 KB gzip',
    summary:
      'RFC 9457 Problem Details, createHttpFormatter, extensions, HeadersInit, and Response helper.',
    code: `import { toProblemDetailsResponse } from 'valibot-validation-error/http';

return toProblemDetailsResponse(result, {
  status: 422,
  instance: '/api/orders',
  extensions: { requestId: 'req_01' },
});`,
  },
  {
    id: 'cli',
    importPath: 'valibot-validation-error/cli',
    size: '3.0 KB gzip',
    summary:
      'ANSI terminal formatter with NO_COLOR, groupByPath, metadata labels, locale support, and createCliFormatter.',
    code: `import { formatCliError } from 'valibot-validation-error/cli';

console.error(formatCliError(result, {
  groupByPath: true,
  showMetadata: true,
}));`,
  },
  {
    id: 'i18n',
    importPath: 'valibot-validation-error/i18n',
    size: '2.5 KB gzip (1 locale)',
    summary:
      '16 tree-shakeable connector and overflow presets (en, de, es, fr, pt, ja, zh, fa, ar, it, ko, nl, pl, ru, tr, uk).',
    code: `import { createMessageBuilder } from 'valibot-validation-error';
import { de } from 'valibot-validation-error/i18n';

const format = createMessageBuilder(de);
console.error(format(result.issues));`,
  },
];

const FRAMEWORKS: Record<FrameworkKey, { label: string; file: string; code: string }> = {
  nextjs: {
    label: 'Next.js',
    file: 'app/api/orders/route.ts',
    code: `import * as v from 'valibot';
import { toProblemDetailsResponse } from 'valibot-validation-error/http';

export async function POST(req: Request) {
  const result = v.safeParse(OrderSchema, await req.json());
  if (!result.success) {
    return toProblemDetailsResponse(result.issues, {
      status: 422,
      instance: new URL(req.url).pathname,
    });
  }
  return Response.json({ ok: true });
}`,
  },
  hono: {
    label: 'Hono',
    file: 'src/index.ts',
    code: `import { isValiErrorLike, isValidationErrorLike } from 'valibot-validation-error';
import { toProblemDetailsResponse } from 'valibot-validation-error/http';

app.onError((err, c) => {
  if (isValiErrorLike(err) || isValidationErrorLike(err)) {
    return toProblemDetailsResponse(err, { status: 422, instance: c.req.path });
  }
  return c.json({ title: 'Internal Server Error', status: 500 }, 500);
});`,
  },
  express: {
    label: 'Express',
    file: 'src/middleware/errors.ts',
    code: `import { isValiErrorLike, isValidationErrorLike } from 'valibot-validation-error';
import { PROBLEM_JSON_CONTENT_TYPE, toProblemDetails } from 'valibot-validation-error/http';

export function errorMiddleware(err, req, res, next) {
  if (isValiErrorLike(err) || isValidationErrorLike(err)) {
    const problem = toProblemDetails(err, { status: 400, instance: req.originalUrl });
    return res.status(problem.status).type(PROBLEM_JSON_CONTENT_TYPE).json(problem);
  }
  next(err);
}`,
  },
  fastify: {
    label: 'Fastify',
    file: 'src/server.ts',
    code: `import { isValiErrorLike } from 'valibot-validation-error';
import { PROBLEM_JSON_CONTENT_TYPE, toProblemDetails } from 'valibot-validation-error/http';

app.setErrorHandler((err, req, reply) => {
  if (isValiErrorLike(err)) {
    const problem = toProblemDetails(err, { status: 400, instance: req.url });
    return reply.code(problem.status).type(PROBLEM_JSON_CONTENT_TYPE).send(problem);
  }
  reply.send(err);
});`,
  },
  react: {
    label: 'React Forms',
    file: 'src/components/SignupForm.tsx',
    code: `import { toFirstFieldError, toNestedErrors } from 'valibot-validation-error';

const result = v.safeParse(SignupSchema, values);
if (!result.success) {
  const errors = toFirstFieldError(result.issues, { rootKey: '$form' });
  const tree = toNestedErrors(result.issues);
  setFormErrors(errors);
}`,
  },
  cli: {
    label: 'CLI',
    file: 'src/cli.ts',
    code: `import { formatCliError } from 'valibot-validation-error/cli';

const result = v.safeParse(ConfigSchema, rawConfig);
if (!result.success) {
  console.error(formatCliError(result, { groupByPath: true, showMetadata: true }));
  process.exit(1);
}`,
  },
};

export function HomePage() {
  const [pm, setPm] = useState<PkgManager>('pnpm');
  const [copiedInstall, setCopiedInstall] = useState(false);
  const [heroTab, setHeroTab] = useState<HeroTab>('string');
  const [redact, setRedact] = useState(true);
  const [activeSubpathId, setActiveSubpathId] = useState(SUBPATHS[0]?.id ?? 'core');
  const [activeFramework, setActiveFramework] = useState<FrameworkKey>('nextjs');
  const privacyReveal = useReveal<HTMLElement>();
  const subpathsReveal = useReveal<HTMLElement>();
  const frameworksReveal = useReveal<HTMLElement>();

  const activeSubpath = SUBPATHS.find((sp) => sp.id === activeSubpathId) ?? SUBPATHS[0];

  const demo = useMemo(() => {
    const result = v.safeParse(HeroSchema, HERO_PAYLOAD);
    if (result.success) return null;
    const opts = { includeReceived: !redact };
    const err = fromResult(result, opts);
    return {
      rawMessage: result.issues[0]?.message ?? '',
      rawJson: JSON.stringify(result.issues, null, 2),
      formattedString: err ? err.toString() : '',
      fieldErrors: JSON.stringify(toFieldErrors(result.issues, opts), null, 2),
      nestedErrors: JSON.stringify(toNestedErrors(result.issues, opts), null, 2),
      httpJson: JSON.stringify(
        toProblemDetails(result.issues, { status: 422, instance: '/users', ...opts }),
        null,
        2,
      ),
      cliAnsi: formatCliError(result, {
        colors: true,
        groupByPath: true,
        showMetadata: true,
        ...opts,
      }),
    };
  }, [redact]);

  const copyInstall = async () => {
    try {
      await navigator.clipboard.writeText(INSTALL_COMMANDS[pm]);
      setCopiedInstall(true);
      setTimeout(() => setCopiedInstall(false), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex flex-col">
      {/* Centered Monumental Hero + Wide Interactive Stage */}
      <section className="hero-backdrop -mt-15 pt-22 pb-16 sm:pt-24 sm:pb-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
            <div className="vve-hero-enter vve-stagger-1 mb-3">
              <ValibotV3D />
            </div>

            <h1 className="vve-hero-enter vve-stagger-2 text-[clamp(2.5rem,5.8vw,4.35rem)] leading-[1.03] font-extrabold tracking-[-0.035em] text-foreground">
              Clean, privacy-safe errors for Valibot v1
            </h1>
            <p className="vve-hero-enter vve-stagger-2 mt-5 max-w-[54ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
              Turn raw validation issues into readable messages, form maps, RFC 9457 responses, and
              terminal diagnostics with zero dependencies.
            </p>

            {/* Install command + Single Primary CTA */}
            <div className="vve-hero-enter vve-stagger-3 mt-7 flex w-full max-w-3xl flex-col items-center gap-3 md:flex-row md:justify-center">
              <div className="flex w-full min-w-0 flex-col gap-2 rounded-lg border border-border bg-card p-2 shadow-2xs md:w-auto md:flex-row md:items-center md:gap-2.5 md:px-2.5 md:py-1.5">
                <ToggleGroup
                  value={[pm]}
                  onValueChange={(values) => {
                    const next = values[0] as PkgManager | undefined;
                    if (next) setPm(next);
                  }}
                  spacing={0}
                  variant="outline"
                  size="sm"
                  aria-label="Package manager"
                  className="shrink-0 self-start md:self-auto"
                >
                  {(['pnpm', 'npm', 'yarn', 'bun'] as PkgManager[]).map((mgr) => (
                    <ToggleGroupItem key={mgr} value={mgr} className="font-mono text-xs">
                      {mgr}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
                <Separator orientation="vertical" className="hidden h-5 md:block" />
                <div className="flex min-w-0 flex-1 items-center justify-between gap-2 px-1 md:px-0">
                  <code className="truncate text-left font-mono text-[13px] text-foreground">
                    {INSTALL_COMMANDS[pm]}
                  </code>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={copyInstall}
                    aria-label="Copy install command"
                    className="shrink-0"
                  >
                    {copiedInstall ? <Check className="text-success" /> : <Copy />}
                  </Button>
                </div>
              </div>

              <Button
                size="lg"
                nativeButton={false}
                className="w-full shrink-0 md:w-auto"
                render={
                  <Link to="/playground">
                    <span>Open Playground</span>
                    <ArrowRight data-icon="inline-end" />
                  </Link>
                }
              />
            </div>
          </div>

          {/* Wide Interactive Diagnostic Stage */}
          <div className="vve-hero-enter vve-stagger-4 mx-auto mt-10 max-w-5xl overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <Tabs
              value={heroTab}
              onValueChange={(value) => setHeroTab(value as HeroTab)}
              className="flex w-full flex-col gap-0"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/40 px-4 py-2.5">
                <div className="min-w-0 max-w-full overflow-x-auto">
                  <TabsList>
                    <TabsTrigger value="raw">Raw Valibot</TabsTrigger>
                    <TabsTrigger value="string">String</TabsTrigger>
                    <TabsTrigger value="fields">Field Errors</TabsTrigger>
                    <TabsTrigger value="nested">Nested Tree</TabsTrigger>
                    <TabsTrigger value="http">HTTP 422</TabsTrigger>
                    <TabsTrigger value="cli">CLI</TabsTrigger>
                  </TabsList>
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                  <Switch id="hero-redact-switch" checked={redact} onCheckedChange={setRedact} />
                  <Label
                    htmlFor="hero-redact-switch"
                    className="cursor-pointer text-sm font-medium text-foreground"
                  >
                    {redact ? 'Secrets redacted' : 'Show raw input'}
                  </Label>
                </div>
              </div>

              {demo && (
                <div key={heroTab} className="vve-panel-in p-4 sm:p-5">
                  <TabsContent value="raw">
                    <div className="flex flex-col gap-2.5">
                      <p className="text-sm text-destructive">
                        Raw v.parse hides issues 2 and 3, omits field paths, and leaks user input.
                      </p>
                      <CodeBlock
                        compact
                        title="raw-valibot.json"
                        language="json"
                        code={demo.rawJson}
                      />
                    </div>
                  </TabsContent>

                  <TabsContent value="string">
                    <div className="flex flex-col gap-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
                        <span>
                          fromResult(result, &#123; includeReceived: {String(!redact)}{' '}
                          &#125;).toString()
                        </span>
                        <span
                          className={
                            redact ? 'font-medium text-success' : 'font-medium text-destructive'
                          }
                        >
                          {redact ? 'secret-user-input stripped' : 'raw input visible'}
                        </span>
                      </div>
                      <CodeBlock
                        compact
                        title="err.toString()"
                        language="text"
                        code={demo.formattedString}
                      />
                    </div>
                  </TabsContent>

                  <TabsContent value="fields">
                    <div className="flex flex-col gap-2.5">
                      <p className="text-sm text-muted-foreground">
                        toFieldErrors(result.issues, &#123; includeReceived: {String(!redact)}{' '}
                        &#125;)
                      </p>
                      <CodeBlock
                        compact
                        title="field-errors.json"
                        language="json"
                        code={demo.fieldErrors}
                      />
                    </div>
                  </TabsContent>

                  <TabsContent value="nested">
                    <div className="flex flex-col gap-2.5">
                      <p className="text-sm text-muted-foreground">
                        toNestedErrors(result.issues, &#123; includeReceived: {String(!redact)}{' '}
                        &#125;)
                      </p>
                      <CodeBlock
                        compact
                        title="nested-errors.json"
                        language="json"
                        code={demo.nestedErrors}
                      />
                    </div>
                  </TabsContent>

                  <TabsContent value="http">
                    <div className="flex flex-col gap-2.5">
                      <p className="text-sm text-muted-foreground">
                        toProblemDetails(result.issues, &#123; status: 422, instance:
                        &apos;/users&apos; &#125;)
                      </p>
                      <CodeBlock
                        compact
                        title="application/problem+json"
                        language="json"
                        code={demo.httpJson}
                      />
                    </div>
                  </TabsContent>

                  <TabsContent value="cli">
                    <AnsiTerminal
                      output={demo.cliAnsi}
                      title="formatCliError(result, { groupByPath: true })"
                    />
                  </TabsContent>
                </div>
              )}
            </Tabs>
          </div>
        </div>
      </section>

      <Separator />

      {/* Privacy Editorial Split */}
      <section
        ref={privacyReveal.ref}
        data-visible={privacyReveal.visible}
        className="vve-reveal mx-auto grid w-full max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:items-center"
      >
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-5">
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Keep secrets out of logs by default
          </h2>
          <p className="max-w-[60ch] text-base leading-relaxed text-muted-foreground">
            Valibot includes raw input values in default validation errors. This library strips
            literal values automatically while keeping helpful counts for actions like minLength and
            maxSize.
          </p>
          <p className="max-w-[60ch] text-base leading-relaxed text-muted-foreground">
            When you opt into debug output with includeReceived, wildcard redactPaths rules keep
            passwords, tokens, and API keys hidden across every formatter and JSON serializer.
          </p>
          <div className="pt-2">
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link to="/docs/privacy-and-security">Read privacy guide</Link>}
            />
          </div>
        </div>
        <div className="min-w-0 lg:col-span-7">
          <CodeBlock title="validator.ts" language="ts" code={PRIVACY_EXAMPLE} />
        </div>
      </section>

      <Separator />

      {/* Opt-in Subpaths Explorer */}
      <section
        ref={subpathsReveal.ref}
        data-visible={subpathsReveal.visible}
        className="vve-reveal bg-muted/30"
      >
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Pay only for what you import
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              Every integration ships as an opt-in subpath with zero runtime dependencies and
              verified ESM, CJS, and bundler exports.
            </p>
          </div>

          <div className="mt-10 grid gap-8 lg:grid-cols-12">
            <div className="flex min-w-0 flex-col divide-y divide-border border-y border-border lg:col-span-5">
              {SUBPATHS.map((sp) => {
                const selected = sp.id === activeSubpath?.id;
                return (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => setActiveSubpathId(sp.id)}
                    className={`min-w-0 cursor-pointer px-3 py-4 text-left transition-colors ${
                      selected ? 'bg-accent/60' : 'hover:bg-muted/70'
                    }`}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <code className="break-all font-mono text-sm font-semibold text-foreground">
                        {sp.importPath}
                      </code>
                      <span className="shrink-0 font-mono text-sm text-muted-foreground">
                        {sp.size}
                      </span>
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {sp.summary}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="flex min-w-0 flex-col justify-center gap-4 lg:col-span-7">
              {activeSubpath && (
                <div key={activeSubpath.id} className="vve-panel-in">
                  <CodeBlock
                    title={activeSubpath.importPath}
                    language="ts"
                    code={activeSubpath.code}
                  />
                </div>
              )}
              <div>
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={<Link to="/docs/subpaths">Explore subpath docs</Link>}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <Separator />

      {/* Framework Integration Switcher */}
      <section
        ref={frameworksReveal.ref}
        data-visible={frameworksReveal.visible}
        className="vve-reveal mx-auto w-full max-w-7xl px-4 py-20 sm:px-6"
      >
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Drop into your stack in minutes
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            Use the Fetch API Response helper, cross-realm type guards, and form-ready maps with no
            extra adapter layer.
          </p>
        </div>

        <div className="mt-8 overflow-x-auto pb-1">
          <ToggleGroup
            value={[activeFramework]}
            onValueChange={(values) => {
              const next = values[0] as FrameworkKey | undefined;
              if (next) setActiveFramework(next);
            }}
            spacing={1}
            variant="outline"
            aria-label="Framework recipes"
          >
            {(Object.keys(FRAMEWORKS) as FrameworkKey[]).map((key) => (
              <ToggleGroupItem key={key} value={key} className="px-3.5">
                {FRAMEWORKS[key].label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        <div key={activeFramework} className="vve-panel-in mt-5">
          <CodeBlock
            title={FRAMEWORKS[activeFramework].file}
            language="ts"
            code={FRAMEWORKS[activeFramework].code}
          />
        </div>
      </section>
    </div>
  );
}
