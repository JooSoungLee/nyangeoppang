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
    // 고르기가 나오면 (잠깐 막힘이 풀린 뒤) 첫 번째를 골라요
    await ev('(()=>{const c=document.querySelector("#story .st-choices:not(.wait) [data-choice]"); if(c){c.click();return 1} const st=document.getElementById("story"); st.click(); st.click(); return 1})()');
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
// 고비 장면: 인사하는 콩이(용기 4)에서 하트가 다 차면 결심한 콩이 (가게를 비우지 않아도)
await ev('(()=>{const s=NG.dev.game.s; s.courage={meets:130,stage:1,lv:4,hearts:NG.DATA.COURAGE.need[4]-1,bits:0,streak:0,ready:false}; s.money+=1000; NG.UI.closeAll(); return 1})()');
await sleep(600);
await b.shot('crisis-00-before.png');
await ev('NG.G.addCheer(NG.dev.game.s, NG.dev.game.rt, 1); 1');
await sleep(2000);
check(!(await ev('NG.STORY.playing')), '고비 장면이 저절로 안 뜸');
check(!!(await ev('!!document.querySelector(\'#goal [data-act="kongiTalk"]\')')), '목표 카드에 콩이 들어 보기 단추');
await b.shot('crisis-01-talk.png');
ev('document.querySelector(\'#goal [data-act="kongiTalk"]\').click(); 1');
await b.until('NG.STORY.playing', 5000);
await runStory('crisis');
await sleep(300);
check((await ev('NG.dev.game.s.courage.stage')) === 2, '고비 장면 뒤 씩씩한 콩이 (용기 2단계)');
check((await ev('NG.dev.game.s.courage.lv')) === 6, '고비 장면 뒤 용기 6 (씩씩한 콩이)');
await ev('NG.UI.closeAll(); 1');
// 하루 방문: 골목 끝에서 기다리고, 맞이하기를 눌러야 이야기가 시작돼요
await ev('(()=>{const s=NG.dev.game.s; s.story.visit=0; s.story.seen=[]; s.story.lastVisitAt=0; s.story.skipWait=false; return 1})()');
await b.until('!!NG.G.haruWaiting(NG.dev.game.rt)', 8000).catch(() => {});
check(!!(await ev('!!NG.G.haruWaiting(NG.dev.game.rt)')), '하루가 골목 끝에서 기다림');
await sleep(2500);
await b.shot('haru-00-waiting.png');
check(!(await ev('NG.STORY.playing')), '하루가 와도 창이 저절로 안 뜸');
check(!!(await ev('!!document.querySelector(\'#goal [data-act="greetHaru"]\')')), '목표 카드에 맞이하기 단추');
ev('document.querySelector(\'#goal [data-act="greetHaru"]\').click(); 1');
await b.until('NG.STORY.playing', 3000).catch(() => {});
check(!!(await ev('NG.STORY.playing')), '맞이하기를 누르면 고르기 창');
await runStory('haru-come');
await b.until('NG.STORY.playing', 20000).catch(() => {});
await runStory('haru-visit');
await sleep(500);
check((await ev('NG.dev.game.s.story.visit')) === 1, '하루 방문 1회 기록');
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
// ── 하루 생일 마감 (2026-12-10): 20일째 「생일 소원」 ──
async function birthday(tag, bike) {
  const left = await ev(`(()=>{const s=NG.dev.game.s; Object.assign(s.story,{chapterDone:false,bikeBought:false,late:false,visit:9,seen:NG.DATA.VISITS.slice(0,9).map(v=>v.id),lastVisitAt:0,skipWait:false,startDay:NG.G.dayNum(Date.now())-19}); s.bike=${bike}; s.sides=NG.DATA.SIDE.filter(x=>!x.late).map(x=>x.id); NG.dev.game.rt.customers=NG.dev.game.rt.customers.filter(c=>!c.haru); NG.UI.closeAll(); return NG.G.daysLeft(s)})()`);
  check(left === 0, `${tag}: 오늘이 하루 생일 (D-${left})`);
  await b.until('!!NG.G.haruWaiting(NG.dev.game.rt)', 15000).catch(() => {});
  await sleep(1500);
  await b.shot(`${tag}-00-cover.png`);
  check(!!(await ev('!!document.querySelector(\'#goal [data-act="greetHaru"]\')')), `${tag}: 생일날 하루가 와요`);
  ev('document.querySelector(\'#goal [data-act="greetHaru"]\').click(); 1');
  await b.until('NG.STORY.playing', 3000).catch(() => {});
  // 맞이하기 고르기만 직접 고르고, 생일 이야기 첫 줄에서 건너뛰기 단추를 봐요
  await b.until('!!document.querySelector("#story .st-choices:not(.wait) [data-choice]")', 8000).catch(() => {});
  await ev('document.querySelector("#story .st-choices:not(.wait) [data-choice]").click(); 1');
  for (let i = 0; i < 20 && !(await ev('NG.STORY.playing && /생일 소원/.test(document.querySelector("#story .st-title").textContent)')); i++) { await ev('NG.STORY.playing && document.getElementById("story").click(); 1'); await sleep(250); }
  check(!(await ev('!document.querySelector("#story .st-skip").hidden')), `${tag}: 처음 보는 하루 이야기는 건너뛰기 없음`);
  await runStory(`${tag}-visit`);
  await sleep(800);
}
await birthday('bday-ontime', 5);
for (let i = 0; i < 3; i++) { await b.until('NG.STORY.playing', 3000).catch(() => {}); await runStory('bday-ontime-finale' + i); }
await sleep(500);
check(!!(await ev('NG.dev.game.s.story.chapterDone')) && !(await ev('NG.dev.game.s.story.late')), '생일날 자전거가 다 됐으면 단추 없이 바로 엔딩 (늦지 않음)');
await ev('NG.UI.closeAll(); 1');
await birthday('bday-late', 3);
check(!(await ev('NG.dev.game.s.story.chapterDone')) && !!(await ev('NG.G.lateGift(NG.dev.game.s)')), '자전거가 아직이면 늦은 생일 선물을 기다려요');
check((await ev('NG.G.lateMul(NG.dev.game.s)')) === 2, '생일날 하루 친구들: 값 ×2');
await ev('NG.UI.closeAll(); 1'); await sleep(600);
await b.shot('bday-late-01-goal.png');
check(/늦은/.test(await ev('document.querySelector("#goal").textContent')), '목표 카드에 늦은 생일 선물');
await ev('(()=>{const s=NG.dev.game.s; s.story.startDay--; return 1})()'); await sleep(800);
check((await ev('(NG.G.todaySide(NG.dev.game.s)||{}).id')) === 'after', '21일째 「생일 다음 날」');
ev('document.querySelector(\'#goal [data-act="side"]\').click(); 1');
await b.until('NG.STORY.playing', 3000).catch(() => {});
await runStory('bday-after');
await ev('(()=>{const s=NG.dev.game.s; s.bike=5; NG.UI.closeAll(); return 1})()'); await sleep(800);
ev('document.querySelector(\'#goal [data-act="bike"]\').click(); 1');
await b.until('NG.STORY.playing', 3000).catch(() => {});
check((await ev('document.querySelector("#story .st-title").textContent')) === '늦은 생일 선물', '늦으면 엔딩 제목 「늦은 생일 선물」');
await runStory('bday-late-finale');
await b.until('NG.STORY.playing', 3000).catch(() => {}); await runStory('bday-late-tease');
await sleep(500);
check(!!(await ev('NG.dev.game.s.story.late')), '늦은 생일 선물로 1장 끝');
await ev('NG.UI.closeAll(); 1');
check(b.errors.length === 0, '페이지 오류 없음 ' + (b.errors.length ? JSON.stringify(b.errors) : ''));
console.log(fails ? `실패 ${fails}개` : '모두 통과');
b.close();
process.exit(fails ? 1 : 0);
