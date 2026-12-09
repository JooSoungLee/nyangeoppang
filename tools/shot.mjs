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
// 6단계: 하루가 골목 끝에 나타나면 콩이가 어떻게 할지 골라요 → 방문 이야기 → 주문 골라 건네기
await tap('NG.dev.skip()');
await b.until('NG.STORY.playing', 30000);
await sleep(1500);
await shot('14-haru-come');
await tap('[...document.querySelectorAll("[data-choice=peek]")].pop().click(); 1');
await sleep(1500);
await shot('14b-haru-peek');
await tap('document.getElementById("story").click(); document.getElementById("story").click(); 1');
await b.until('!NG.STORY.playing', 8000).catch(() => {});
await sleep(1200);
await shot('14c-haru-walking');
await b.until('NG.STORY.playing', 30000);
await sleep(1500);
await shot('14d-visit1-near');
for (let i = 0; i < 40; i++) { if (await b.send('Runtime.evaluate', { expression: '!!document.querySelector("#story [data-choice]")', returnByValue: true }).then((r) => r.result.value)) break; await tap('document.getElementById("story").click(); document.getElementById("story").click(); 1'); await sleep(200); }
await sleep(800);
await shot('14e-haru-order');
await tap('document.querySelector("#story [data-choice=pat]").click(); 1');
await sleep(1200);
await shot('14f-haru-count');
await tap('document.querySelector("#story [data-choice=\\"2\\"]").click(); 1');
await sleep(1200);
await tap('document.getElementById("story").click(); 1');
await sleep(1500);
await shot('14g-haru-right');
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
// 업그레이드가 새 생김새로 바뀌는 순간 (숯불 화로 → 무쇠 화로): "○○로 바뀌었어요!" + 반짝이
await tap('(()=>{const s=NG.dev.game.s; s.lv.heat=8; NG.dev.money(1e6); return NG.UI.act("up","heat")})()');
await sleep(350);
await shot('19b-look-change');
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
// ── 5단계: 고양이 요구 말풍선 · 들이면 오는 손님 · 뒷이야기 ──
await tap('(()=>{const s=NG.dev.game.s; NG.dev.stage(2); NG.dev.hireAll(); NG.UI.closeAll(); s.stats.wants=0; const rt=NG.dev.game.rt; rt.want={cat:"mochi",until:rt.t+30}; rt.wantT=999; return 1})()');
await sleep(1200);
await shot('28-want-bubble');
await tap('(()=>{const g=NG.dev.game; const r=NG.G.petCat(g.s,g.rt,"mochi"); NG.SCENE.pet(g.s,"mochi",r); return 1})()');
await sleep(450);
await shot('28b-want-done');
await sleep(2500);
await tap('(()=>{const rt=NG.dev.game.rt; rt.want={cat:"nabi",until:rt.t+30}; rt.wantT=999; return 1})()');
await sleep(900);
await shot('28c-want-nabi');
await tap('(()=>{const s=NG.dev.game.s; NG.dev.game.rt.want=null; s.menus=["pat","cream"]; s.decor=["step"]; for (const k in s.dex) s.dex[k]=0; s.dex.student=4; s.dex.office=2; s.dex.dog=1; s.dex.grandma=3; s.sides=["kongi"]; NG.dev.money(3e6); NG.UI.setTab("menu"); return 1})()');
await sleep(700);
await shot('29-menu-lure');
await tap('NG.UI.setTab("decor"); 1');
await sleep(600);
await shot('29b-decor-lure');
await tap('NG.UI.open("book"); [...document.querySelectorAll("[data-bt=dex]")].pop().click(); 1');
await sleep(600);
await shot('30-dex-hint');
await tap('document.querySelector(".dx.unknown[data-dex=chef]").click(); 1');
await sleep(500);
await shot('30b-dex-hint-detail');
await tap('NG.UI.closeAll(); NG.UI.open("book"); [...document.querySelectorAll("[data-bt=side]")].pop().click(); 1');
await sleep(600);
await shot('31-book-side');
await tap('[...document.querySelectorAll("[data-side=cheese]")].pop().click(); 1');
await b.until('NG.STORY.playing', 5000).catch(() => {});
await sleep(800); await tap('document.getElementById("story").click(); document.getElementById("story").click()');
await sleep(1500);
await shot('31b-side-scene');
await tap('NG.STORY.skip(); NG.UI.open("book"); [...document.querySelectorAll("[data-bt=side]")].pop().click(); 1');
await sleep(600);
await shot('31c-book-side-after');
// ── 7단계: 상점 순서(광고를 보기 전·후) · 꾸미기 탭엔 유료 리어카 없음 ──
await tap('(()=>{NG.STORY.skip(); NG.UI.closeAll(); const s=NG.dev.game.s; s.stats.ads=0; s.cos.owned=s.cos.owned.filter(c=>!["xmas","starry","goldsign"].includes(c)); NG.UI.open("shop"); return 1})()');
await sleep(700);
await shot('32-shop-before-ad');
await tap('(()=>{NG.UI.closeAll(); NG.dev.game.s.stats.ads=1; NG.UI.open("shop"); return 1})()');
await sleep(700);
await shot('32b-shop-after-ad');
await tap('(()=>{NG.UI.closeAll(); NG.UI.setTab("decor"); document.querySelector("#panel").scrollTop=9999; return 1})()');
await sleep(700);
await shot('33-decor-no-themes');
const errs = b.errors.slice();
console.log('오류', errs.length ? errs : '없음');
b.close();
