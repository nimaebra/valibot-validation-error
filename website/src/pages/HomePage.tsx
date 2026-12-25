import { Check, Copy, Lock, ShieldCheck, Terminal, Unlock } from 'lucide-react';
import { useMemo, useState } from 'react';
import * as v from 'valibot';
import { fromResult, toFieldErrors } from 'valibot-validation-error';
import { formatCliError } from 'valibot-validation-error/cli';
import { toProblemDetails } from 'valibot-validation-error/http';
import { AnsiTerminal } from '../components/AnsiTerminal';
import { CodeBlock } from '../components/CodeBlock';
import { navigate } from '../lib/router';

type PkgManager = 'pnpm' | 'npm' | 'yarn' | 'bun';
type HeroTab = 'raw' | 'string' | 'fields' | 'http' | 'cli';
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

const SUBPATHS = [
  {
    id: 'core',
    importPath: 'valibot-validation-error',
    size: '3.1 KB – 4.3 KB',
    summary:
      'Core converters, createFormatter, structured outputs, privacy redaction, and path formatting.',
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
    size: '3.3 KB',
    summary: 'Standard Schema v1 adapter that works with zero Valibot dependency installed.',
    code: `import { fromStandardResult } from 'valibot-validation-error/standard-schema';

const result = await schema['~standard'].validate(input);
const err = fromStandardResult(result);`,
  },
  {
    id: 'http',
    importPath: 'valibot-validation-error/http',
    size: '2.8 KB',
    summary:
      'RFC 9457 Problem Details JSON with RFC 6901 JSON Pointers, extensions, and Response helper.',
    code: `import { toProblemDetailsResponse } from 'valibot-validation-error/http';

return toProblemDetailsResponse(result.issues, {
  status: 422,
  instance: '/api/orders',
  extensions: { requestId: 'req_01' },
});`,
  },
  {
    id: 'cli',
    importPath: 'valibot-validation-error/cli',
    size: '2.8 KB',
    summary:
      'Zero-dependency ANSI terminal formatter with NO_COLOR, groupByPath, and [kind/type] metadata.',
    code: `import { formatCliError } from 'valibot-validation-error/cli';

console.error(formatCliError(result, {
  groupByPath: true,
  showMetadata: true,
}));`,
  },
  {
    id: 'i18n',
    importPath: 'valibot-validation-error/i18n',
    size: '2.9 KB (1 locale)',
    summary:
      'Tree-shakeable connector and overflow presets for en, de, es, fr, pt, ja, zh, and fa.',
    code: `import { createFormatter } from 'valibot-validation-error';
import { de } from 'valibot-validation-error/i18n';

const fmt = createFormatter(de);
console.error(fmt.fromResult(result).toString());`,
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
  // Single message per field for inline inputs:
  const errors = toFirstFieldError(result.issues, { rootKey: '$form' });
  // Or schema-mirrored nested tree:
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
  const activeSubpath = SUBPATHS.find((sp) => sp.id === activeSubpathId) ?? SUBPATHS[0];
  const [activeFramework, setActiveFramework] = useState<FrameworkKey>('nextjs');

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
    <div>
      {/* Split Hero */}
      <section className="workbench-grid border-b border-[var(--border)]">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-12 lg:py-20">
          <div className="min-w-0 lg:col-span-5">
            <h1 className="text-4xl font-extrabold tracking-tight text-[var(--ink)] sm:text-[2.75rem] sm:leading-[1.08]">
              Readable, privacy-safe errors for Valibot v1
            </h1>
            <p className="mt-4 max-w-[54ch] text-[15.5px] leading-relaxed text-[var(--ink-secondary)]">
              Turn raw Valibot issues into human-readable messages, form error maps, schema-mirrored
              trees, RFC 9457 Problem Details, and ANSI CLI diagnostics — with zero runtime
              dependencies and redaction turned on by default.
            </p>

            {/* Install bar */}
            <div className="mt-7 overflow-hidden rounded-lg border border-[var(--border-strong)] bg-[var(--surface)]">
              <div className="flex border-b border-[var(--border)] bg-[var(--surface-subtle)] px-2 pt-1.5">
                {(['pnpm', 'npm', 'yarn', 'bun'] as PkgManager[]).map((mgr) => (
                  <button
                    key={mgr}
                    type="button"
                    onClick={() => setPm(mgr)}
                    className={`cursor-pointer border-b-2 px-2.5 py-1.5 font-mono text-xs font-medium transition-colors ${
                      pm === mgr
                        ? 'border-[var(--accent)] text-[var(--ink)]'
                        : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {mgr}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                <code className="truncate font-mono text-[13px] text-[var(--ink)]">
                  {INSTALL_COMMANDS[pm]}
                </code>
                <button
                  type="button"
                  onClick={copyInstall}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded border border-[var(--border)] bg-[var(--canvas)] px-2 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
                >
                  {copiedInstall ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[var(--emerald)]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/playground')}
                className="cursor-pointer rounded-md bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)] dark:text-slate-950"
              >
                Open Playground
              </button>
              <button
                type="button"
                onClick={() => navigate('/docs/getting-started')}
                className="cursor-pointer rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--surface-subtle)]"
              >
                Read Documentation
              </button>
            </div>
          </div>

          {/* Live Before/After Diff Inspector */}
          <div className="min-w-0 lg:col-span-7">
            <div className="overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--surface)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-2.5">
                <div className="flex flex-wrap items-center gap-1">
                  {(
                    [
                      ['raw', 'Raw Valibot'],
                      ['string', 'String'],
                      ['fields', 'Field Errors'],
                      ['http', 'HTTP 422'],
                      ['cli', 'CLI'],
                    ] as Array<[HeroTab, string]>
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setHeroTab(key)}
                      className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        heroTab === key
                          ? 'bg-[var(--surface)] text-[var(--ink)] shadow-2xs ring-1 ring-[var(--border-strong)]'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setRedact((v) => !v)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                    redact
                      ? 'border-[var(--emerald)]/40 bg-[var(--emerald-soft)] text-[var(--emerald)]'
                      : 'border-[var(--danger)]/40 bg-[var(--danger-soft)] text-[var(--danger)]'
                  }`}
                >
                  {redact ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                  <span>{redact ? 'Secrets redacted' : 'includeReceived: true'}</span>
                </button>
              </div>

              <div className="p-4">
                {demo && heroTab === 'raw' && (
                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs text-[var(--danger)]">
                      <span className="font-medium">
                        Raw v.parse hides issues 2–3, omits paths, and leaks raw input:
                      </span>
                    </div>
                    <CodeBlock
                      compact
                      title="raw valibot"
                      code={`// Error message thrown by v.parse:\n${demo.rawMessage}\n\n// Raw result.issues array:\n${demo.rawJson}`}
                    />
                  </div>
                )}

                {demo && heroTab === 'string' && (
                  <div>
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-secondary)]">
                      <span>
                        fromResult(result, &#123; includeReceived: {String(!redact)}{' '}
                        &#125;).toString()
                      </span>
                      <span className="font-mono text-[11px] text-[var(--emerald)]">
                        {redact ? 'secret-user-input stripped' : 'raw input shown'}
                      </span>
                    </div>
                    <CodeBlock compact title="err.toString()" code={demo.formattedString} />
                  </div>
                )}

                {demo && heroTab === 'fields' && (
                  <div>
                    <div className="mb-2 text-xs text-[var(--ink-secondary)]">
                      toFieldErrors(result.issues, &#123; includeReceived: {String(!redact)} &#125;)
                    </div>
                    <CodeBlock compact title="field errors" code={demo.fieldErrors} />
                  </div>
                )}

                {demo && heroTab === 'http' && (
                  <div>
                    <div className="mb-2 text-xs text-[var(--ink-secondary)]">
                      toProblemDetails(result.issues, &#123; status: 422, instance:
                      &apos;/users&apos; &#125;)
                    </div>
                    <CodeBlock compact title="application/problem+json" code={demo.httpJson} />
                  </div>
                )}

                {demo && heroTab === 'cli' && (
                  <AnsiTerminal
                    output={demo.cliAnsi}
                    title="formatCliError(result, { groupByPath: true })"
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Properties Strip */}
      <section className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto grid max-w-7xl divide-y divide-[var(--border)] px-4 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-6">
          <div className="py-6 sm:pr-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
              <ShieldCheck className="h-4 w-4 text-[var(--emerald)]" />
              <span>Privacy by default</span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Literal inputs like emails, passwords, and tokens are stripped automatically. Use{' '}
              <code className="font-mono text-xs">redactPaths</code> wildcards even in debug logs.
            </p>
          </div>
          <div className="py-6 sm:px-6">
            <div className="font-mono text-sm font-semibold text-[var(--ink)]">
              3.1 KB gzipped minimal
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Zero runtime dependencies,{' '}
              <code className="font-mono text-xs">sideEffects: false</code>, dual ESM/CJS, and
              optional <code className="font-mono text-xs">valibot</code> peer dependency.
            </p>
          </div>
          <div className="py-6 sm:pl-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
              <Terminal className="h-4 w-4 text-[var(--accent)]" />
              <span>Prototype-pollution safe</span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Structured helpers define own properties safely for untrusted keys like{' '}
              <code className="font-mono text-xs">__proto__</code> and{' '}
              <code className="font-mono text-xs">constructor</code>.
            </p>
          </div>
        </div>
      </section>

      {/* Opt-in Subpaths Explorer */}
      <section className="border-b border-[var(--border)]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
              Opt-in subpaths for every boundary
            </h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
              Pay only for what you import. Each subpath is bundled separately and verified with
              automated tree-shaking and <code className="font-mono text-xs">attw</code> export
              checks.
            </p>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-12">
            <div className="flex min-w-0 flex-col gap-2 lg:col-span-5">
              {SUBPATHS.map((sp) => {
                const selected = sp.id === activeSubpath?.id;
                return (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => setActiveSubpathId(sp.id)}
                    className={`min-w-0 cursor-pointer rounded-lg border p-3.5 text-left transition-colors ${
                      selected
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <code className="break-all font-mono text-[13px] font-semibold text-[var(--ink)]">
                        {sp.importPath}
                      </code>
                      <span className="shrink-0 font-mono text-[11.5px] text-[var(--ink-muted)]">
                        {sp.size}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                      {sp.summary}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="flex min-w-0 flex-col justify-center lg:col-span-7">
              {activeSubpath && (
                <CodeBlock
                  title={activeSubpath.importPath}
                  language="ts"
                  code={activeSubpath.code}
                />
              )}
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/docs/subpaths')}
                  className="cursor-pointer text-sm font-medium text-[var(--accent)] hover:underline"
                >
                  Read subpath reference
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/playground')}
                  className="cursor-pointer text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:underline"
                >
                  Try in Playground
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Framework Integration Switcher */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
            Drop into your stack in lines
          </h2>
          <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
            Copy-ready handlers using the Fetch API{' '}
            <code className="font-mono text-xs">Response</code> helper, cross-realm type guards, and
            form-friendly structured maps.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap gap-1.5 border-b border-[var(--border)] pb-3">
          {(Object.keys(FRAMEWORKS) as FrameworkKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveFramework(key)}
              className={`cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                activeFramework === key
                  ? 'bg-[var(--ink)] text-[var(--canvas)]'
                  : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
              }`}
            >
              {FRAMEWORKS[key].label}
            </button>
          ))}
        </div>

        <div className="mt-4">
          <CodeBlock
            title={FRAMEWORKS[activeFramework].file}
            code={FRAMEWORKS[activeFramework].code}
          />
        </div>
      </section>
    </div>
  );
}
