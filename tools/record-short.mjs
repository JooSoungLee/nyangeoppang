// 숏폼 장면을 화면 없는 Edge로 찍어요
//   사진: node tools/record-short.mjs shots 저장폴더 [문구번호]     (0·1·3·5·7·10·12초 장면)
//   영상: node tools/record-short.mjs video 저장폴더 문구번호 [html파일]
//   3판: html파일에 shorts/kongi-scene-v3.html (영상 이름 kongi-v3-문구번호)
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const [mode = 'shots', outArg = 'shots', title = '2', file = 'shorts/kongi-scene.html'] = process.argv.slice(2);
const outDir = path.resolve(outArg);
fs.mkdirSync(outDir, { recursive: true });
process.env.OUT = outDir;
const { launch } = await import('./cdp.mjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const url = pathToFileURL(path.join(root, file)).href;
const tag = (/-(v\d)\.html$/.exec(file) || [, 'v2'])[1];
const TIMES = tag === 'v3' ? [0, 0.6, 1.2, 2.2, 3, 5.4, 7.8, 8.9, 10.3, 12.2, 13.6, 15, 16.6] : [0, 0.5, 1, 2, 3, 5, 7, 10, 12];

const b = await launch({ port: 9380 + Number(title), width: 540, height: 960, mobile: false });
await b.send('Emulation.setDeviceMetricsOverride', { width: 540, height: 960, deviceScaleFactor: 2, mobile: false });
if (mode === 'shots') {
  for (const t of TIMES) {
    await b.go(`${url}?t=${t}&title=${title}`);
    await b.until('document.body.dataset.ready === "1"', 20000);
    await sleep(300);
    console.log('사진', await b.shot(`t${title}-${String(t).replace('.', '_')}.png`));
  }
} else {
  await b.go(`${url}?title=${title}`);
  await b.until('document.body.dataset.ready === "1"', 20000);
  await sleep(500);
  const r = await b.send('Runtime.evaluate', {
    userGesture: true, awaitPromise: true, returnByValue: true,
    expression: `recordScene().then(async ({ blob, type }) => {
      const buf = new Uint8Array(await blob.arrayBuffer()); let s = '';
      for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      return { type, data: btoa(s) };
    })`,
  });
  const { type, data } = r.result.value;
  const p = path.join(outDir, `kongi-${tag}-${title}.${type.startsWith('video/mp4') ? 'mp4' : 'webm'}`);
  fs.writeFileSync(p, Buffer.from(data, 'base64'));
  console.log('영상', p, type);
}
if (b.errors.length) console.log('페이지 오류', b.errors);
b.close();
