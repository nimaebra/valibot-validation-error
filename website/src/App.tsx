import { Layout } from './components/Layout';
import { useRoute } from './lib/router';
import { DocsPage } from './pages/DocsPage';
import { ExamplesPage } from './pages/ExamplesPage';
import { HomePage } from './pages/HomePage';
import { PlaygroundPage } from './pages/PlaygroundPage';

export function App() {
  const { path } = useRoute();

  let sectionKey = 'home';
  let page = <HomePage />;
  if (path === '/playground' || path.startsWith('/playground/')) {
    sectionKey = 'playground';
    page = <PlaygroundPage />;
  } else if (path === '/examples' || path.startsWith('/examples/')) {
    sectionKey = 'examples';
    page = <ExamplesPage />;
  } else if (path === '/docs' || path.startsWith('/docs/')) {
    sectionKey = 'docs';
    const slug = path.replace(/^\/docs\/?/, '').split('/')[0];
    page = <DocsPage slug={slug} />;
  }

  return (
    <Layout>
      <div key={sectionKey} className="vve-panel-in">
        {page}
      </div>
    </Layout>
  );
}
