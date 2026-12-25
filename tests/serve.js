// A tiny static server for the tests, so they need nothing but Node.
import {createReadStream, statSync} from 'node:fs';
import {createServer} from 'node:http';
import {extname, join, normalize, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

// The file for a URL, null when there is none, undefined when the URL is broken.
function resolve(url) {
  let name;
  try {
    name = decodeURIComponent(new URL(url, 'http://localhost').pathname);
  } catch {
    return undefined;
  }
  const path = normalize(join(root, name));
  if (!path.startsWith(root.endsWith(sep) ? root : root + sep)) return null;
  const stats = statSync(path, {throwIfNoEntry: false});
  if (!stats) return null;
  if (!stats.isDirectory()) return path;
  const index = join(path, 'index.html');
  return statSync(index, {throwIfNoEntry: false}) ? index : null;
}

createServer((request, response) => {
  const found = resolve(request.url);
  if (found === undefined) {
    response.writeHead(400).end('Bad request');
    return;
  }
  // As on GitHub Pages, an unknown address gets 404.html.
  const path = found ?? join(root, '404.html');
  response.writeHead(found ? 200 : 404, {
    'content-type': TYPES[extname(path)] ?? 'application/octet-stream',
  });
  createReadStream(path)
    .on('error', () => response.destroy())
    .pipe(response);
}).listen(Number(process.env.PORT ?? 4173), '127.0.0.1');
