import { lazy, Suspense, useEffect } from 'react';
import { Layout } from './components/Layout';
import { DOC_PAGES } from './data/docs';
import { useRoute } from './lib/router';
import { HomePage } from './pages/HomePage';

const DocsPage = lazy(() => import('./pages/DocsPage').then((m) => ({ default: m.DocsPage })));
const ExamplesPage = lazy(() =>
  import('./pages/ExamplesPage').then((m) => ({ default: m.ExamplesPage })),
);
const PlaygroundPage = lazy(() =>
  import('./pages/PlaygroundPage').then((m) => ({ default: m.PlaygroundPage })),
);

const DEFAULT_DESCRIPTION =
  'Convert Valibot v1 validation errors and issues into clean, human-readable, privacy-safe messages, form error maps, RFC 9457 Problem Details, and ANSI CLI diagnostics.';

function updateMeta(title: string, description: string) {
  document.title = title;
  const meta = document.querySelector('meta[name="description"]');
  if (meta) meta.setAttribute('content', description);
}

function PageFallback() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 text-sm text-muted-foreground sm:px-6">
      Loading...
    </div>
  );
}

export function App() {
  const { path } = useRoute();

  let sectionKey = 'home';
  let page = <HomePage />;
  let docSlug: string | undefined;

  if (path === '/playground' || path.startsWith('/playground/')) {
    sectionKey = 'playground';
    page = <PlaygroundPage />;
  } else if (path === '/examples' || path.startsWith('/examples/')) {
    sectionKey = 'examples';
    page = <ExamplesPage />;
  } else if (path === '/docs' || path.startsWith('/docs/')) {
    sectionKey = 'docs';
    docSlug = path.replace(/^\/docs\/?/, '').split('/')[0] || 'getting-started';
    page = <DocsPage slug={docSlug} />;
  }

  useEffect(() => {
    if (sectionKey === 'playground') {
      updateMeta(
        'Playground | valibot-validation-error',
        'Experiment with Valibot v1 schemas, privacy redaction, RFC 9457 HTTP responses, ANSI CLI diagnostics, and live v.summarize() / v.flatten() comparisons.',
      );
    } else if (sectionKey === 'examples') {
      updateMeta(
        'Examples | valibot-validation-error',
        'Practical recipes for privacy redaction, form validation, merging errors, RFC 9457 APIs, CLI diagnostics, i18n presets, and Standard Schema v1.',
      );
    } else if (sectionKey === 'docs') {
      const doc = DOC_PAGES.find((p) => p.slug === docSlug) ?? DOC_PAGES[0];
      updateMeta(
        `${doc?.title ?? 'Docs'} | valibot-validation-error`,
        doc?.summary ?? DEFAULT_DESCRIPTION,
      );
    } else {
      updateMeta(
        'valibot-validation-error | Clean, privacy-safe errors for Valibot v1',
        DEFAULT_DESCRIPTION,
      );
    }
  }, [sectionKey, docSlug]);

  return (
    <Layout>
      <div key={sectionKey} className="vve-panel-in">
        <Suspense fallback={<PageFallback />}>{page}</Suspense>
      </div>
    </Layout>
  );
}
