import { lazy, Suspense, useEffect } from 'react';
import { Layout } from './components/Layout';
import { getMeta, matchRoute } from './lib/meta';
import { useRoute } from './lib/router';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';

const DocsPage = lazy(() => import('./pages/DocsPage').then((m) => ({ default: m.DocsPage })));
const ExamplesPage = lazy(() =>
  import('./pages/ExamplesPage').then((m) => ({ default: m.ExamplesPage })),
);
const PlaygroundPage = lazy(() =>
  import('./pages/PlaygroundPage').then((m) => ({ default: m.PlaygroundPage })),
);

function Page({ path }: { path: string }) {
  const route = matchRoute(path);
  switch (route.kind) {
    case 'home':
      return <HomePage />;
    case 'playground':
      return <PlaygroundPage />;
    case 'examples':
      return <ExamplesPage />;
    case 'docs':
      return <DocsPage slug={route.slug} />;
    case 'not-found':
      return <NotFoundPage />;
  }
}

export function App() {
  const { path } = useRoute();

  useEffect(() => {
    const { title, description, canonical } = getMeta(path);
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', description);
    if (canonical) document.querySelector('link[rel="canonical"]')?.setAttribute('href', canonical);
  }, [path]);

  return (
    <Layout>
      <Suspense fallback={<p className="wrap py-16 text-muted-foreground">Loading the page</p>}>
        <Page path={path} />
      </Suspense>
    </Layout>
  );
}
