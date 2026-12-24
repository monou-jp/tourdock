// docs/ と examples/ を手元で見るための小さなサーバー（依存なし）
//   npm run serve  →  http://localhost:8080/
//   PORT=3000 npm run serve
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname, sep } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT) || 8080;
const types = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
    '.json': 'application/json; charset=utf-8', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8'
};
// /           → docs/
// /examples/  → examples/
// /dist/      → dist/
const mounts = [['/examples/', 'examples'], ['/dist/', 'dist'], ['/', 'docs']];

createServer(async (req, res) => {
    try {
        const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
        const [prefix, dir] = mounts.find(([p]) => path.startsWith(p));
        const base = join(root, dir);
        let file = normalize(join(base, path.slice(prefix.length)));
        if (file !== base && !file.startsWith(base + sep)) { res.writeHead(403).end('Forbidden'); return; }
        if ((await stat(file).catch(() => null))?.isDirectory()) file = join(file, 'index.html');
        const body = await readFile(file);
        res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(body);
    } catch {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
    }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}/  (examples: http://localhost:${port}/examples/)`));
