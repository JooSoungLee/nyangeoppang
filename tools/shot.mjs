// 게임을 화면 없는 Edge로 열어 사진을 찍고 오류를 모아요
// 실행: node tools/shot.mjs [폴더]   (사진은 기본으로 shots/ 에)
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.resolve(process.argv[2] || path.join(root, 'shots'));
fs.mkdirSync(outDir, { recursive: true });
process.env.OUT = outDir;
const { launch } = await import('./cdp.mjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const b = await launch({ port: 9371, width: 390, height: 844 });
const url = pathToFileURL(path.join(root, 'www', 'index.html')).href + '?dev';
const logs = [];
b.send('Log.enable').catch(() => {});
await b.go(url);
await b.until('document.body.classList.contains("ready")', 20000);
const tap = (expr) => b.send('Runtime.evaluate', { expression: expr, userGesture: true, awaitPromise: true, returnByValue: true });
const shot = async (n) => { const p = await b.shot(n + '.png'); console.log('사진', p); };

await shot('01-title');
await tap('document.getElementById("title").click()');
await sleep(1500);
await shot('02-prologue-1');
for (let i = 0; i < 4; i++) { await tap('document.getElementById("story").click(); document.getElementById("story").click()'); await sleep(250); }
await sleep(900);
await shot('03-prologue-home');
for (let i = 0; i < 3; i++) { await tap('document.getElementById("story").click(); document.getElementById("story").click()'); await sleep(250); }
await sleep(900);
await shot('04-prologue-baby');
await tap('NG.STORY.skip()');
// 첫 장사 날: 손님 앞에서 얼굴이 빨개지는 장면까지 넘기고 찍기
await sleep(500);
for (let i = 0; i < 9; i++) { await tap('document.getElementById("story").click(); document.getElementById("story").click()'); await sleep(200); }
await sleep(3000);
await shot('04b-first-shift');
await tap('NG.STORY.skip()');
await sleep(2500);
await shot('05-game-start');
// 돈을 넣고 30초 돌려 보기
await tap('NG.dev.money(20000)');
await sleep(4000);
await shot('06-game-money');
await tap('document.querySelector(\'#tabs [data-tab="menu"]\').click()');
await sleep(400);
await shot('07-tab-menu');
await tap('document.querySelector(\'#tabs [data-tab="cats"]\').click()');
await sleep(400);
await shot('08-tab-cats');
await tap('document.querySelector(\'#tabs [data-tab="decor"]\').click()');
await sleep(400);
await shot('09-tab-decor');
// 하루 첫 방문
await tap('NG.dev.skip()');
await b.until('NG.STORY.playing', 30000);
await sleep(1500);
await shot('10-visit1');
await tap('NG.STORY.skip()');
await sleep(800);
await shot('11-counter-tip');
await tap('NG.UI.closeAll(); NG.UI.act("kongiCounter")');
// 이야기책·상점·오늘
await tap('NG.UI.open("book")'); await sleep(400); await shot('12-book');
await tap('document.querySelector(\'[data-bt="dex"]\').click()'); await sleep(300); await shot('13-dex');
await tap('NG.UI.closeAll(); NG.UI.open("shop")'); await sleep(400); await shot('14-shop');
await tap('NG.UI.closeAll(); NG.UI.open("today")'); await sleep(400); await shot('15-today');
await tap('NG.UI.closeAll(); NG.dev.money(5e6); NG.dev.game.s.decor.push("lights","stove","radio","plate","cushion"); NG.dev.game.s.lv.mold=6; NG.UI.tryOn("scarf")');
await sleep(3000);
await shot('16-decorated');
await tap('NG.dev.away(3*3600); 1');
await sleep(800);
await shot('17-return');
const errs = b.errors.slice();
console.log('오류', errs.length ? errs : '없음');
b.close();
