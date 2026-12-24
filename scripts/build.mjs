// src/ から dist/ を作り、GitHub Pages 用に docs/ へも写す
//   node scripts/build.mjs          作る
//   node scripts/build.mjs --check  作ったものが最新かだけを確かめる（CI 用）
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative } from 'node:path';
import { minify } from 'terser';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const at = (...p) => join(root, ...p);
const check = process.argv.includes('--check');

const { version } = JSON.parse(await readFile(at('package.json'), 'utf8'));
const lf = (s) => s.replace(/\r\n/g, '\n');
const css = lf(await readFile(at('src/tourdock.css'), 'utf8'));
const src = lf(await readFile(at('src/tourdock.js'), 'utf8'));
const dts = lf(await readFile(at('src/tourdock.d.ts'), 'utf8'));

function minifyCss(s) {
    return s
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\s+/g, ' ')
        .replace(/\s*([{};,>])\s*/g, '$1')
        .replace(/([{;])\s*([\w-]+)\s*:\s*/g, '$1$2:')
        .replace(/;}/g, '}')
        .trim();
}

if (!src.includes("'__CSS__'")) throw new Error('src/tourdock.js に __CSS__ がありません');
const js = src.replace(/__VERSION__/g, version).replace("'__CSS__'", () => JSON.stringify(minifyCss(css)));
const banner = `/*! TourDock v${version} | (c) 2026 門王 (https://monou.jp) | BSD-3-Clause | https://github.com/monou-jp/tourdock */\n`;
const min = banner + (await minify(js, { compress: { passes: 2 }, mangle: true, format: { comments: false } })).code + '\n';
const cssOut = `/*! TourDock v${version} | BSD-3-Clause | https://github.com/monou-jp/tourdock */\n` + css;

const outputs = {
    'dist/tourdock.js': js,
    'dist/tourdock.min.js': min,
    'dist/tourdock.css': cssOut,
    'dist/tourdock.d.ts': dts,
    'docs/tourdock.js': js,
    'docs/tourdock.min.js': min,
    'docs/tourdock.css': cssOut
};

let stale = [];
for (const [path, body] of Object.entries(outputs)) {
    const file = at(path);
    if (check) {
        const now = await readFile(file, 'utf8').catch(() => null);
        if (now === null || lf(now) !== body) stale.push(path);
        continue;
    }
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, body);
    console.log(`${relative(root, file)}  ${Buffer.byteLength(body)} bytes`);
}
if (check) {
    if (stale.length) {
        console.error('ビルド結果が古くなっています。npm run build を実行してください:\n  ' + stale.join('\n  '));
        process.exit(1);
    }
    console.log('dist/ と docs/ は最新です');
}
