// Máy chủ tĩnh tối giản để chạy thử: node serve.mjs → http://localhost:5173
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url)), port = process.env.PORT || 5173;
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
http.createServer(async (q, r) => {
  try {
    let p = path.normalize(path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)));
    if (p !== root && !p.startsWith(root + path.sep)) throw 0; if (p === root || p.endsWith(path.sep)) p = path.join(p, 'index.html');
    const b = await readFile(p); r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-cache' }); r.end(b);
  } catch { r.writeHead(404); r.end('404'); }
}).listen(port, '127.0.0.1', () => console.log('http://localhost:' + port));
