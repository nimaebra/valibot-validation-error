import { Layout } from './components/Layout';
import { useRoute } from './lib/router';
import { DocsPage } from './pages/DocsPage';
import { ExamplesPage } from './pages/ExamplesPage';
import { HomePage } from './pages/HomePage';
import { PlaygroundPage } from './pages/PlaygroundPage';

export function App() {
  const { path } = useRoute();

  let page = <HomePage />;
  if (path === '/playground' || path.startsWith('/playground/')) {
    page = <PlaygroundPage />;
  } else if (path === '/examples' || path.startsWith('/examples/')) {
    page = <ExamplesPage />;
  } else if (path === '/docs' || path.startsWith('/docs/')) {
    const slug = path.replace(/^\/docs\/?/, '').split('/')[0];
    page = <DocsPage slug={slug} />;
  }

  return <Layout>{page}</Layout>;
}
