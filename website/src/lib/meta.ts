import { DOC_INDEX } from 'virtual:docs-index';

export const SITE_URL = 'https://nimaebra.github.io/valibot-validation-error';
export const REPO_URL = 'https://github.com/nimaebra/valibot-validation-error';
export const NPM_URL = 'https://www.npmjs.com/package/valibot-validation-error';

const NAME = 'valibot-validation-error';

export type Route =
  | { kind: 'home' }
  | { kind: 'playground' }
  | { kind: 'examples' }
  | { kind: 'docs'; slug: string }
  | { kind: 'not-found' };

export function matchRoute(path: string): Route {
  if (path === '/') return { kind: 'home' };
  if (path === '/playground') return { kind: 'playground' };
  if (path === '/examples') return { kind: 'examples' };
  if (path === '/docs') return { kind: 'docs', slug: 'getting-started' };
  const slug = /^\/docs\/([^/]+)$/.exec(path)?.[1];
  if (slug && DOC_INDEX.some((page) => page.slug === slug)) return { kind: 'docs', slug };
  return { kind: 'not-found' };
}

export interface PageMeta {
  title: string;
  description: string;
  /** Absolute canonical URL, or `null` for pages that must not be indexed. */
  canonical: string | null;
}

const plain = (text: string) => text.replace(/`|\*\*/g, '');

export function getMeta(path: string): PageMeta {
  const route = matchRoute(path);
  switch (route.kind) {
    case 'home':
      return {
        title: `${NAME}: clear, private error messages for Valibot`,
        description:
          'Turn Valibot issues into clear messages for forms, API responses, logs and terminals, without repeating what the user typed. No runtime dependencies.',
        canonical: `${SITE_URL}/`,
      };
    case 'playground':
      return {
        title: `Playground | ${NAME}`,
        description:
          'Edit a Valibot schema and its input, and see the message, field errors, API response and terminal output update as you type.',
        canonical: `${SITE_URL}/playground`,
      };
    case 'examples':
      return {
        title: `Examples | ${NAME}`,
        description:
          'Short recipes for form errors, API responses, privacy, terminal output, translations and Standard Schema.',
        canonical: `${SITE_URL}/examples`,
      };
    case 'docs': {
      const page = DOC_INDEX.find((entry) => entry.slug === route.slug);
      return {
        title: `${page?.title ?? 'Docs'} | ${NAME}`,
        description: plain(page?.summary ?? ''),
        canonical: `${SITE_URL}/docs/${route.slug}`,
      };
    }
    case 'not-found':
      return {
        title: `Page not found | ${NAME}`,
        description: 'This page does not exist.',
        canonical: null,
      };
  }
}

/** Every path that gets its own HTML file. */
export function allRoutes(): string[] {
  return ['/', '/playground', '/examples', ...DOC_INDEX.map((page) => `/docs/${page.slug}`)];
}
