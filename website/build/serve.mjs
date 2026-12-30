// Serves `dist` the way GitHub Pages does: extensionless URLs, and a real 404 status.
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';

const dist = path.resolve(import.meta.dirname, '../dist');
const base = process.env.VITE_BASE || '/';
const port = Number(process.env.PORT) || 4173;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
};

async function read(file) {
  try {
    return await fs.readFile(file);
  } catch {
    return null;
  }
}

http
  .createServer(async (request, response) => {
    const { pathname } = new URL(request.url ?? '/', 'http://localhost');
    const send = (status, file, body) => {
      response.writeHead(status, {
        'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream',
      });
      response.end(body);
    };
    const target = path.join(dist, decodeURIComponent(pathname.slice(base.length)));
    if (pathname.startsWith(base) && (target === dist || target.startsWith(dist + path.sep))) {
      const candidates = pathname.endsWith('/')
        ? [path.join(target, 'index.html')]
        : [target, `${target}.html`];
      for (const file of candidates) {
        const body = await read(file);
        if (body) return send(200, file, body);
      }
    }
    send(404, '404.html', (await read(path.join(dist, '404.html'))) ?? 'Not found');
  })
  .listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}${base}`));
