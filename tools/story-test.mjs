// 이야기 전체 시험: 프롤로그 그림, 전단지, 고비 장면, 자전거 엔딩, 2장 예고까지 돌려 보고 사진을 찍어요
// 실행: node tools/story-test.mjs
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'shots', 'story');
fs.mkdirSync(outDir, { recursive: true });
process.env.OUT = outDir;
const { launch } = await import('./cdp.mjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await launch({ port: 9374, width: 390, height: 844 });
await b.go(pathToFileURL(path.join(root, 'www', 'index.html')).href + '?dev');
await b.until('document.body.classList.contains("ready")', 20000);
const ev = async (e) => (await b.send('Runtime.evaluate', { expression: e, userGesture: true, awaitPromise: true, returnByValue: true })).result.value;
let fails = 0;
const check = (ok, msg) => { console.log((ok ? '통과 ' : '실패 ') + msg); if (!ok) fails++; };
const st = () => ev('JSON.stringify(NG.STORY.state())').then(JSON.parse);
// 이야기를 끝까지 넘기면서, 그림이 바뀔 때마다 사진
async function runStory(tag) {
  let lastPanel = '@', n = 0;
  for (let guard = 0; guard < 60; guard++) {
    if (!(await ev('NG.STORY.playing'))) break;
    const s = await st();
    const key = (s.panel || 'scene') + ':' + s.idx;
    if (s.panel !== lastPanel || s.idx === 0) {
      await sleep(900);
      await b.shot(`${tag}-${String(++n).padStart(2, '0')}-${s.panel || 'scene'}.png`);
      lastPanel = s.panel;
    }
    await ev('document.getElementById("story").click(); document.getElementById("story").click(); 1');
    await sleep(120);
  }
  return n;
}
await ev('NG.dev.start(); NG.dev.hireAll(); 1');
await sleep(500);
ev('NG.dev.game.replay("prologue"); 1');
await sleep(300);
check((await runStory('prologue')) >= 5, '프롤로그 그림 5장 이상');
ev('NG.dev.game.replay("v5"); 1'); await sleep(300); await runStory('v5');
// 고비 장면: 용기 1단계에서 응원이 다 차면 (가게를 비우지 않아도)
await ev('(()=>{const s=NG.dev.game.s; s.courage={meets:130,stage:1,ready:false,cheers:NG.DATA.COURAGE.cheers2-1}; s.money+=1000; NG.UI.closeAll(); return 1})()');
await sleep(600);
await b.shot('crisis-00-before.png');
await ev('NG.G.addCheer(NG.dev.game.s, NG.dev.game.rt, 1); 1');
await b.until('NG.STORY.playing', 5000);
await runStory('crisis');
await sleep(300);
check((await ev('NG.dev.game.s.courage.stage')) === 2, '고비 장면 뒤 용기 2단계');
await ev('NG.UI.closeAll(); 1');
// 자전거 엔딩
await ev('(()=>{const s=NG.dev.game.s; s.story.visit=10; s.story.seen=NG.DATA.VISITS.map(v=>v.id); s.bike=5; return 1})()');
await sleep(800);
await b.shot('bike-00-goal.png');
check(!!(await ev('!!document.querySelector(\'#goal [data-act="bike"]\')')), '목표 카드에 자전거 사러 가기 단추');
ev('document.querySelector(\'#goal [data-act="bike"]\').click(); 1');
await sleep(500);
check((await runStory('finale')) >= 4, '엔딩 그림 4장 이상');
await b.until('NG.STORY.playing', 3000);
await runStory('tease2');
await sleep(500);
check(!!(await ev('NG.dev.game.s.story.chapterDone')), '1장 끝 저장');
check(!!(await ev('!!NG.dev.game.s.letters.l5')), '하루 마지막 편지');
await sleep(600);
await b.shot('after-01-scene.png');
await ev('NG.UI.open("book"); 1'); await sleep(400); await b.shot('after-02-book.png');
await ev('document.querySelector(\'[data-bt="letters"]\').click(); 1'); await sleep(300); await b.shot('after-03-letters.png');
await ev('document.querySelector(\'[data-letter="l5"]\').click(); 1'); await sleep(400); await b.shot('after-04-letter.png');
await ev('NG.UI.closeAll(); document.querySelector(\'[data-bt]\') ; NG.UI.open("book"); document.querySelector(\'[data-bt="secrets"]\').click(); 1'); await sleep(300); await b.shot('after-05-secrets.png');
await ev('NG.UI.closeAll(); 1');
check(b.errors.length === 0, '페이지 오류 없음 ' + (b.errors.length ? JSON.stringify(b.errors) : ''));
console.log(fails ? `실패 ${fails}개` : '모두 통과');
b.close();
process.exit(fails ? 1 : 0);
