import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Plugin } from 'vite';
import type { CodeSample, DocPage } from '../src/data/docs.ts';
import { highlightCode } from '../src/lib/highlighter.ts';
import { resolveLanguage } from '../src/lib/language.ts';
import { parseChangelog } from './changelog.ts';

const site = path.resolve(import.meta.dirname, '..');
const repo = path.resolve(site, '..');

const load = (file: string) => import(pathToFileURL(file).href);

/** Adds highlighted markup to every `{ title, content }` sample found in `value`. */
async function highlightSamples(value: unknown): Promise<void> {
  if (typeof value !== 'object' || value === null) return;
  const sample = value as CodeSample;
  if (typeof sample.content === 'string') {
    const html = await highlightCode(
      sample.content,
      resolveLanguage(sample.language, sample.title),
    );
    if (html) sample.html = html;
    return;
  }
  await Promise.all(Object.values(value).map(highlightSamples));
}

async function buildContent() {
  const [{ measureSizes }, docs, examples, recipes, changelog, manifest] = await Promise.all([
    load(path.join(repo, 'scripts/measure-sizes.mjs')),
    load(path.join(site, 'src/data/docs.ts')),
    load(path.join(site, 'src/data/examples.ts')),
    load(path.join(site, 'src/data/recipes.ts')),
    fs.readFile(path.join(repo, 'CHANGELOG.md'), 'utf8'),
    fs.readFile(path.join(repo, 'package.json'), 'utf8').then(JSON.parse),
  ]);

  const bytes: Record<string, number> = await measureSizes();
  const SIZES = Object.fromEntries(
    Object.entries(bytes).map(([name, size]) => [name, `${(size / 1000).toFixed(1)} KB`]),
  );

  // `{{size.core}}` and `{{version}}` in the docs become measured values.
  const filled = JSON.stringify(docs.DOC_PAGES).replace(
    /\{\{(?:size\.(\w+)|version)\}\}/g,
    (token, name?: string) => {
      const value = name ? SIZES[name] : manifest.version;
      if (!value) throw new Error(`Unknown placeholder ${token} in docs.ts`);
      return value;
    },
  );
  const DOC_PAGES: DocPage[] = JSON.parse(filled);
  const history = DOC_PAGES.find((page) => page.slug === 'changelog');
  if (history) history.sections = parseChangelog(changelog);

  const EXAMPLES = structuredClone(examples.EXAMPLES);
  const { RECIPES, SUBPATHS, PRIVACY_SAMPLE } = structuredClone({ ...recipes });
  await highlightSamples([DOC_PAGES, EXAMPLES, RECIPES, SUBPATHS, PRIVACY_SAMPLE]);

  return {
    'virtual:docs': { DOC_PAGES },
    'virtual:docs-index': {
      DOC_INDEX: DOC_PAGES.map(({ slug, title, category, summary }) => ({
        slug,
        title,
        category,
        summary,
      })),
    },
    'virtual:examples': { EXAMPLES },
    'virtual:recipes': { RECIPES, SUBPATHS, PRIVACY_SAMPLE },
    'virtual:site': { VERSION: manifest.version as string, SIZES },
  };
}

/** Serves docs, examples, recipes, sizes and the changelog as ready-made modules. */
export function content(): Plugin {
  let ready: ReturnType<typeof buildContent> | undefined;
  return {
    name: 'site-content',
    resolveId(id) {
      return /^virtual:(docs|docs-index|examples|recipes|site)$/.test(id) ? `\0${id}` : undefined;
    },
    async load(id) {
      if (!id.startsWith('\0virtual:')) return;
      ready ??= buildContent();
      const modules: Record<string, Record<string, unknown>> = await ready;
      const exports = modules[id.slice(1)];
      if (!exports) return;
      return Object.entries(exports)
        .map(([name, value]) => `export const ${name} = ${JSON.stringify(value)};`)
        .join('\n');
    },
  };
}
