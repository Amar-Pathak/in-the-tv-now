// Opens the movement page, to look at the dogs while I work on them. This PC only. Run: node tools/moves/server.mjs
import http from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = fileURLToPath(new URL('../../', import.meta.url)),
  PORT = 4190;
const allowed = ['dog', 'art', 'tools'],
  types = { '.html': 'text/html', '.js': 'text/javascript' };
http
  .createServer((req, res) => {
    const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (url === '/') {
      res.writeHead(302, { location: '/tools/moves/index.html' });
      return res.end();
    }
    const file = path.normalize(path.join(root, url)),
      type = types[path.extname(file)];
    if (
      !type ||
      !allowed.some((d) => file.startsWith(path.join(root, d) + path.sep)) ||
      !statSync(file, { throwIfNoEntry: false })?.isFile()
    ) {
      res.writeHead(404);
      return res.end('Not found');
    }
    res.writeHead(200, { 'content-type': type + '; charset=utf-8', 'cache-control': 'no-store' });
    createReadStream(file).pipe(res);
  })
  .listen(PORT, '127.0.0.1', () => console.log(`Watch the dogs move: http://localhost:${PORT}`));
