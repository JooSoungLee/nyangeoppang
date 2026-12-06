// 앱 아이콘·알림 아이콘·스플래시·스토어 그림 만들기
// 실행: node tools/make-icons.mjs  (안드로이드 res 폴더와 store/ 폴더에 PNG를 써요)
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
process.env.OUT = path.join(root, 'shots');
fs.mkdirSync(process.env.OUT, { recursive: true });
const { launch } = await import('./cdp.mjs');
const b = await launch({ port: 9373, width: 600, height: 600, mobile: false });
await b.go(pathToFileURL(path.join(root, 'tools', 'make-icons.html')).href);
await b.until('document.body.dataset.ready', 20000);
const png = async (expr, file) => {
  const url = await b.js(expr);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
};
const res = path.join(root, 'android', 'app', 'src', 'main', 'res');
const DENS = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
for (const [d, k] of Object.entries(DENS)) {
  await png(`ICON.full(${Math.round(48 * k)})`, path.join(res, `mipmap-${d}`, 'ic_launcher.png'));
  await png(`ICON.roundIcon(${Math.round(48 * k)})`, path.join(res, `mipmap-${d}`, 'ic_launcher_round.png'));
  await png(`ICON.fg(${Math.round(108 * k)})`, path.join(res, `mipmap-${d}`, 'ic_launcher_foreground.png'));
  await png(`ICON.notifIcon(${Math.round(24 * k)})`, path.join(res, `drawable-${d}`, 'ic_stat_icon.png'));
  await png(`ICON.splash(${Math.round(320 * k)}, ${Math.round(480 * k)})`, path.join(res, `drawable-port-${d}`, 'splash.png'));
  await png(`ICON.splash(${Math.round(480 * k)}, ${Math.round(320 * k)})`, path.join(res, `drawable-land-${d}`, 'splash.png'));
}
await png('ICON.splash(1280, 1920)', path.join(res, 'drawable', 'splash.png'));
// 아이콘 바탕색
fs.writeFileSync(path.join(res, 'values', 'ic_launcher_background.xml'), '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#1B1824</color>\n</resources>\n');
// 스토어·웹
const store = path.join(root, 'store');
await png('ICON.full(512)', path.join(store, 'icon-512.png'));
await png('ICON.feature()', path.join(store, 'feature-1024x500.png'));
await png('ICON.full(192)', path.join(root, 'www', 'icon.png'));
console.log('아이콘 다 만들었어요', b.errors.length ? b.errors : '');
b.close();
