import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css',
  '.js': 'application/javascript', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ttf': 'font/ttf',
  '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.xml': 'application/xml',
  '.yml': 'text/yaml',
};

export async function serveStatic(root, prefix = '/', port = 0) {
  const absoluteRoot = path.resolve(root);
  const mount = prefix.replace(/\/+$/, '');
  const server = createServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
      if (mount && pathname !== mount && !pathname.startsWith(`${mount}/`)) {
        response.writeHead(404).end('Outside deployment prefix');
        return;
      }
      const relative = pathname.slice(mount.length).replace(/^\/+/, '');
      let target = path.resolve(absoluteRoot, relative);
      if (target !== absoluteRoot && !target.startsWith(`${absoluteRoot}${path.sep}`)) {
        response.writeHead(403).end('Forbidden');
        return;
      }
      if ((await stat(target)).isDirectory()) target = path.join(target, 'index.html');
      const content = await readFile(target);
      response.writeHead(200, {
        'Content-Type': types[path.extname(target)] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      response.end(content);
    } catch {
      response.writeHead(404).end('Not found');
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolve);
  });
  return {
    origin: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())),
  };
}
