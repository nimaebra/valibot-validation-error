// Writes one HTML file per route, plus the sitemap and the files for AI tools.
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const site = path.resolve(import.meta.dirname, '..');
const dist = path.join(site, 'dist');
const server = path.join(site, 'dist-ssr');

const { allRoutes, DOC_PAGES, getMeta, render, SITE_URL, VERSION } = await import(
  pathToFileURL(path.join(server, 'entry-server.js')).href
);
const template = await fs.readFile(path.join(dist, 'index.html'), 'utf8');
const base = process.env.VITE_BASE || '/';

const assets = await fs.readdir(path.join(dist, 'assets'));
const font = assets.find((name) => /^plus-jakarta-sans-latin-wght-normal.*\.woff2$/.test(name));
if (!font) throw new Error('The main font is missing from the build');

const escapeHtml = (text) =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function head(route) {
  const { title, description, canonical } = getMeta(route);
  const t = escapeHtml(title);
  const d = escapeHtml(description);
  const tags = [
    `<title>${t}</title>`,
    `<meta name="description" content="${d}" />`,
    `<link rel="preload" href="${base}assets/${font}" as="font" type="font/woff2" crossorigin />`,
  ];
  if (!canonical) return [...tags, '<meta name="robots" content="noindex" />'].join('\n    ');
  return [
    ...tags,
    `<link rel="canonical" href="${canonical}" />`,
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="valibot-validation-error" />',
    `<meta property="og:title" content="${t}" />`,
    `<meta property="og:description" content="${d}" />`,
    `<meta property="og:url" content="${canonical}" />`,
    `<meta property="og:image" content="${SITE_URL}/og.png" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta property="og:image:alt" content="Clean, privacy-safe errors for Valibot, with a formatted error message below" />',
    '<meta name="twitter:card" content="summary_large_image" />',
  ].join('\n    ');
}

async function write(file, contents) {
  const target = path.join(dist, file);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, contents);
}

async function page(route, name = route) {
  const body = await render(route);
  // Functions as replacements, because code samples contain `$&`-like sequences.
  return template
    .replace(/<!--meta-->[\s\S]*<!--\/meta-->/, () => head(route))
    .replace('<div id="root"></div>', () => `<div id="root" data-route="${name}">${body}</div>`);
}

const routes = allRoutes();
for (const route of routes) {
  await write(route === '/' ? 'index.html' : `${route.slice(1)}.html`, await page(route));
}
// GitHub Pages may answer /docs from either file.
const docs = await page('/docs');
await write('docs.html', docs);
await write('docs/index.html', docs);
await write('404.html', await page('/404', '404'));

const urls = routes.map((route) => `  <url><loc>${getMeta(route).canonical}</loc></url>`);
await write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`,
);

function table({ headers, rows }) {
  const line = (cells) => `| ${cells.map((cell) => cell.replace(/\|/g, '\\|')).join(' | ')} |`;
  return [line(headers), line(headers.map(() => '---')), ...rows.map(line)].join('\n');
}

function markdown(doc) {
  const parts = [`# ${doc.title}`, doc.summary];
  for (const section of doc.sections) {
    parts.push(`## ${section.heading}`);
    if (section.body) parts.push(section.body);
    if (section.bullets) parts.push(section.bullets.map((bullet) => `- ${bullet}`).join('\n'));
    if (section.table) parts.push(table(section.table));
    if (section.code) {
      const language = section.code.title === 'terminal' ? 'bash' : 'ts';
      parts.push(`\`\`\`${language}\n${section.code.content}\n\`\`\``);
    }
  }
  return parts.join('\n\n').replace(/\]\(\//g, `](${SITE_URL}/`);
}

const guides = DOC_PAGES.filter((doc) => doc.slug !== 'changelog');
await write(
  'llms-full.txt',
  `valibot-validation-error ${VERSION}: complete documentation\n\n${guides.map(markdown).join('\n\n')}\n`,
);
await write(
  'llms.txt',
  `# valibot-validation-error

> Turns Valibot v1 (and Standard Schema v1) issues into clear messages, form field maps, RFC 9457 API responses and terminal output, without repeating what the user typed. Version ${VERSION}, MIT, no runtime dependencies, Node 20 or later.

- [Full documentation in one file](${SITE_URL}/llms-full.txt)
- [Playground](${SITE_URL}/playground)
- [Source code](https://github.com/nimaebra/valibot-validation-error)

## Docs

${DOC_PAGES.map((doc) => `- [${doc.title}](${SITE_URL}/docs/${doc.slug}): ${doc.summary}`).join('\n')}
`,
);

await fs.rm(server, { recursive: true });
console.log(`Prerendered ${routes.length} pages, plus /docs and the 404 page`);
