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
// 첫 화면: 콩이 혼자, 틀 하나. 돈·장면·다음 목표·가게 탭만
await sleep(2500);
await shot('05-start-alone');
// 손님 앞에서 얼어붙은 콩이 (응원 기다리는 중)
await b.until('NG.dev.game.rt.counter.shy', 30000).catch(() => {});
await sleep(600);
await shot('05b-kongi-freeze');
// 치즈를 고용할 돈이 모이면: 가게 탭 맨 위에 고용 카드
await tap('NG.dev.money(NG.DATA.CATS.cheese.cost)');
await sleep(1200);
await shot('06-hire-card');
// 치즈가 온 날 (짧은 장면)
await tap('document.querySelector(\'#panel [data-act="hire"]\').click()');
await b.until('NG.STORY.playing', 5000);
for (let i = 0; i < 8; i++) { await tap('document.getElementById("story").click(); document.getElementById("story").click()'); await sleep(200); }
await sleep(1500);
await shot('07-hire-cheese');
await tap('NG.STORY.skip()');
await sleep(2500);
await shot('08-after-cheese');
// 모찌가 온 날: 처음부터 졸고 있어요
await tap('NG.dev.money(NG.DATA.CATS.mochi.cost)');
await sleep(600);
await tap('document.querySelector(\'#panel [data-act="hire"]\').click()');
await b.until('NG.STORY.playing', 5000);
for (let i = 0; i < 3; i++) { await tap('document.getElementById("story").click(); document.getElementById("story").click()'); await sleep(200); }
await sleep(1500);
await shot('09-hire-mochi');
await tap('NG.STORY.skip()');
await sleep(2500);
await shot('10-after-mochi');
// ── 누르기 손맛: 동전 · 지글지글 확대 풍선 · 앞발 도장 · 위쪽 "톡톡 +○냥 · 10초" ──
const tapMold = (i) => tap(`NG.G.tapMold(NG.dev.game.s, NG.dev.game.rt, ${i}); 1`);
for (let k = 0; k < 7; k++) { await tapMold(k % 2); await sleep(230); }
await tapMold(0); await sleep(120);
await shot('10c-tap');
await tap('NG.dev.game.s.lv.paw = 12; 1');
for (let k = 0; k < 5; k++) { await tapMold(0); await sleep(200); }
await sleep(60);
await shot('10d-tap-paw-lightning');
await tap('NG.dev.game.s.lv.paw = 2; 1');
await sleep(3200);
await tap('document.querySelector("#tabs [data-tab=shop]").click(); 1');
await sleep(500);
await tap('document.querySelector("#panel [data-row=paw]").scrollIntoView({ block: "center" }); 1');
await sleep(400);
await shot('10e-shop-paw');
await tap('document.querySelector(\'#tabs [data-tab="cats"]\').click()');
await sleep(400);
await shot('11-tab-cats');
await tap('document.querySelector(\'#panel\').scrollTop = 9999');
await sleep(300);
await shot('11b-tab-cats-more');
await tap('document.querySelector(\'#tabs [data-tab="shop"]\').click()');
await sleep(400);
await shot('12-tab-shop');
await tap('document.querySelector(\'#tabs [data-tab="menu"]\').click()');
await sleep(400);
await shot('13-tab-menu');
// 하루 첫 방문
await tap('NG.dev.skip()');
await b.until('NG.STORY.playing', 30000);
await sleep(1500);
await shot('14-visit1');
await tap('NG.STORY.skip()');
await sleep(800);
await tap('NG.UI.closeAll(); NG.UI.act("kongiCounter")');
// 이야기책·상점·오늘
await tap('NG.UI.open("book")'); await sleep(400); await shot('15-book');
await tap('NG.UI.closeAll(); NG.UI.open("today")'); await sleep(400); await shot('16-today');
await tap('NG.UI.closeAll(); NG.dev.money(5e6); NG.dev.game.s.decor.push("lights","stove","radio","plate","cushion"); NG.dev.game.s.lv.mold=6; NG.UI.tryOn("scarf")');
await sleep(3000);
await shot('17-decorated');
await tap('NG.dev.away(3*3600); 1');
await sleep(800);
await shot('18-return');
// ── 돈과 가게 성장 ──
// 돌아온 뒤 고비 장면이 이어질 수 있어요: 이야기·창·입어 보기를 다 닫아요
await tap('document.querySelector("#tryBar [data-tb=stop]")?.click(); 1');
for (let i = 0; i < 8; i++) { await tap('NG.UI.closeAll(); if (NG.STORY.playing) NG.STORY.skip(); 1'); await sleep(700); }
await sleep(600);
// 위쪽 "다음:" 한 줄 (반쯤 모았을 때)
await tap('(()=>{const s=NG.dev.game.s; s.decor=[]; s.wear=null; s.lv.mold=4; const g=NG.G.nextGoal(s); s.money=Math.round(g.cost*0.6); return g.name})()');
await sleep(1500);
await shot('19-next-bar');
// 다 모이면 반짝 → 누르면 바로 사요 (자전거 바퀴)
await tap('NG.dev.money(NG.G.nextGoal(NG.dev.game.s).cost)');
await sleep(800);
await shot('20-next-can');
await tap('document.getElementById("nextBar").click()');
await sleep(1500);
await shot('21-bike-part');
// 가게 탭: 가게 넓히기 + 자전거 부품 + 물건 이름
await tap('NG.dev.money(NG.G.nextGoal(NG.dev.game.s).cost); NG.UI.setTab("shop"); 1');
await sleep(800);
await shot('22-shop-grow');
await tap('document.querySelector("#panel").scrollTop = 9999');
await sleep(400);
await shot('22b-shop-upgrades');
// 포장마차로 넓히는 장면: 고양이들이 한마디씩
await tap('document.getElementById("nextBar").click()');
await b.until('NG.STORY.playing', 5000).catch(() => {});
await sleep(1200); await tap('document.getElementById("story").click(); document.getElementById("story").click()');
await sleep(1500);
await shot('23-stage-scene');
await tap('NG.STORY.skip()');
await sleep(2500);
await shot('24-tent');
// 자전거 부품 창
await tap('NG.UI.closeAll(); NG.dev.parts(3); NG.UI.bikeInfo(); 1');
await sleep(800);
await shot('25-bike-info');
// 물건 모양이 바뀐 가게 (숯불 화로·네온 간판·반죽 항아리·구리 틀·유리 진열장)
await tap('(()=>{NG.UI.closeAll(); const s=NG.dev.game.s; s.lv.heat=11; s.lv.sign=6; s.lv.dough=5; s.lv.mold=3; s.lv.tray=4; NG.G.syncMolds(s, NG.dev.game.rt); NG.SCENE.tod="night"; return 1})()');
await sleep(1500);
await shot('26-upgrade-looks');
// 가게 단계별 모습 (작은 가게 → 우주정거장), 고양이 일곱 다 고용
await tap('NG.SCENE.tod="day"; NG.dev.hireAll(); 1');
for (let n = 2; n < 8; n++) {
  await tap(`(()=>{const s=NG.dev.game.s; NG.dev.stage(${n}); s.bike=5; s.lv.heat=${n}*3; s.lv.sign=${n}*3; s.lv.dough=${n}*3; NG.dev.hireAll(); NG.UI.closeAll(); return 1})()`);
  await sleep(1300);
  await shot('27-stage-' + n + '-' + (await b.send('Runtime.evaluate', { expression: 'NG.DATA.SHOP_STAGES[' + n + '].id', returnByValue: true })).result.value);
}
const errs = b.errors.slice();
console.log('오류', errs.length ? errs : '없음');
b.close();
