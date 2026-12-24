// Shows dist/ on this computer the way the host does: node serve.mjs, then open http://localhost:8954
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const { headers } = JSON.parse(await readFile('vercel.json', 'utf8')), common = headers.find((h) => h.source === '/(.*)').headers;
createServer(async (req, res) => {
  let path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (path === '/') path = '/index.html'; else if (!extname(path)) path += '.html';
  let code = 200, body; try { body = await readFile(join('dist', path)); } catch { code = 404; path = '/404.html'; body = await readFile('dist/404.html'); }
  for (const h of common) res.setHeader(h.key, h.value);
  res.writeHead(code, { 'Content-Type': TYPES[extname(path)] ?? 'application/octet-stream' }).end(body);
}).listen(8954, '127.0.0.1', () => console.log('http://localhost:8954'));
