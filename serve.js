// Tiny static server for local work: node serve.js [port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };
const port = +process.argv[2] || 4175;
createServer(async (q, r) => {
  const p = normalize(decodeURIComponent(q.url.split(/[?#]/)[0])).replace(/^([\\/]|\.\.)+/, '') || 'index.html';
  try { const b = await readFile(join(import.meta.dirname, p)); r.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(b); } catch { r.writeHead(404); r.end('not found'); }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
