import { text } from 'node:stream/consumers';
import { DOC_PAGES } from 'virtual:docs';
import { SIZES, VERSION } from 'virtual:site';
import { StrictMode } from 'react';
import { prerenderToNodeStream } from 'react-dom/static';
import { App } from './App';
import { setServerPath } from './lib/router';

export { allRoutes, getMeta, SITE_URL } from './lib/meta';
export { DOC_PAGES, SIZES, VERSION };

export async function render(path: string): Promise<string> {
  setServerPath(path);
  const { prelude } = await prerenderToNodeStream(
    <StrictMode>
      <App />
    </StrictMode>,
    // Keep each page in one piece instead of streaming it through inline scripts.
    { progressiveChunkSize: Number.POSITIVE_INFINITY },
  );
  return text(prelude);
}
