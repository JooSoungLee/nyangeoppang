// 새 그림 미리보기 찍기: node tools/art-preview.mjs → shots/art-preview.png
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
process.env.OUT = path.join(root, 'shots'); fs.mkdirSync(process.env.OUT, { recursive: true });
const { launch } = await import('./cdp.mjs');
const b = await launch({ port: 9377, width: 1000, height: 1100, mobile: false });
await b.go(pathToFileURL(path.join(root, 'tools', 'art-preview.html')).href);
await b.until('document.body.dataset.ready', 20000);
console.log(await b.shot('art-preview.png'), b.errors);
b.close(); process.exit(0);
