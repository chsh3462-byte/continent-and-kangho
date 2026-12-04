import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root = new URL('../', import.meta.url);
const mime = { html: 'text/html', css: 'text/css', js: 'text/javascript' };
const port = Number(process.argv[2] || 4173);
createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const path = url.pathname === '/' ? '/index.html' : url.pathname;
  if (
    ![
      '/index.html',
      '/knight-viewer.html',
      '/style.css',
      '/src/knight-preview.css',
      '/src/pixel-knight-viewer.css',
    ].includes(path) &&
    !/^\/src\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.js$/.test(path)
  ) {
    res.writeHead(404).end();
    return;
  }
  try {
    const data = await readFile(fileURLToPath(new URL('.' + path, root)));
    res.writeHead(200, {
      'Content-Type': mime[path.split('.').pop()] + '; charset=utf-8',
      'Cache-Control': 'no-cache',
    });
    res.end(data);
  } catch {
    res.writeHead(404).end();
  }
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port + '/'));
