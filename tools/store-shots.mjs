// 플레이 스토어 휴대폰 스크린샷 만들기 (1080×1920, 위쪽에 한 줄 문구)
// 실행: node tools/store-shots.mjs   → store/screens/01-….png
// 게임을 360×640 화면(3배 해상도)으로 열어 장면을 만들고, tools/store-frame.html에서 문구를 얹어요
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = path.join(root, 'shots', 'store-tmp');
fs.mkdirSync(tmp, { recursive: true });
process.env.OUT = tmp;
const outDir = path.join(root, 'store', 'screens');
fs.mkdirSync(outDir, { recursive: true });
const { launch } = await import('./cdp.mjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const b = await launch({ port: 9376, width: 360, height: 640 });
await b.send('Emulation.setDeviceMetricsOverride', { width: 360, height: 640, deviceScaleFactor: 3, mobile: true });
await b.go(pathToFileURL(path.join(root, 'www', 'index.html')).href + '?dev');
await b.until('document.body.classList.contains("ready")', 20000);
const ev = async (e) => (await b.send('Runtime.evaluate', { expression: e, userGesture: true, awaitPromise: false, returnByValue: true })).result.value;
const raw = {};
const grab = async (key) => { await ev('document.getElementById("toast").style.visibility="hidden"; 1'); await sleep(250); raw[key] = (await b.send('Page.captureScreenshot', { format: 'png' })).data; await ev('document.getElementById("toast").style.visibility=""; 1'); console.log('찍음', key); };
// 이야기 한 줄 넘기기 (글자가 다 나오게 한 번, 다음 줄로 한 번)
const next = async (n = 1) => { for (let i = 0; i < n; i++) { await ev('document.getElementById("story").click(); document.getElementById("story").click(); 1'); await sleep(150); } };
const finishLine = async () => { await sleep(300); await ev('document.getElementById("story").click(); 1'); await sleep(900); };

// 공통: 처음 안내는 끝난 것으로
await ev('NG.dev.start(); Object.assign(NG.dev.game.s.tut, { taps: 9, tapDone: true, buyDone: true, fullTip: true, bookTip: true, shopSeen: true }); 1');
await sleep(800);

// A. 하루 첫 방문: 콩이가 주문대에 있다가 숨음
await ev(`(()=>{const s=NG.dev.game.s; s.pos={left:'cheese',counter:'kongi',right:'mochi'}; s.money=900; return 1})()`);
await sleep(2500);
await ev('NG.dev.skip(); 1');
await b.until('NG.STORY.playing', 30000);
await sleep(1200);
await next(1);
await finishLine();
await sleep(600);
await grab('hide');
await ev('NG.STORY.skip(); 1');
await sleep(600);
await ev('NG.UI.closeAll(); 1');

// B. 프롤로그: 비 오는 밤
ev('NG.dev.game.replay("prologue"); 1');
await sleep(400);
await next(1);
await finishLine();
await grab('rain');
await ev('NG.STORY.skip(); 1');
await sleep(500);

// D. 한창 장사 중인 가게 (메뉴 셋·꾸미기 넷·콩이 빼꼼)
await ev(`(()=>{const s=NG.dev.game.s;
  s.money=2345670; s.lv={mold:3,heat:9,tray:4,sign:8,dough:7}; s.menus=['pat','cream','goguma']; s.decor=['step','cushion','plate','stove'];
  s.courage={meets:60,stage:1,lv:3,hearts:1,bits:0,streak:0,ready:false}; s.story.visit=4; s.story.seen=['v1','v2','v3','v4']; s.story.lastVisitAt=Date.now()-2*3600*1000; s.story.calls=0;
  s.bike=2; s.pos={left:'mochi',counter:'kongi',right:'cheese'};
  Object.assign(s.dex,{student:6,office:3,grandma:2,courier:4,univ:1,dog:2});
  return 1})()`);
await ev('NG.UI.closeAll(); document.querySelector(\'#tabs [data-tab="shop"]\').click(); 1');
await sleep(9000);
await grab('shop');

// E. 꾸민 리어카 (크리스마스 리어카 + 줄전구·라디오·천막)
await ev(`(()=>{const s=NG.dev.game.s; s.decor=['step','cushion','plate','stove','lights','radio','awning'];
  for (const c of ['xmas','scarf','beret','chefhat']) if(!s.cos.owned.includes(c)) s.cos.owned.push(c);
  s.cos.equip.theme='xmas'; s.cos.equip.kongi='scarf'; s.cos.equip.mochi='beret'; s.cos.equip.cheese='chefhat'; s.money=18500000; return 1})()`);
await ev('document.querySelector(\'#tabs [data-tab="decor"]\').click(); 1');
await sleep(6000);
await grab('decor');

// F. 손님 도감
await ev(`(()=>{const s=NG.dev.game.s; Object.assign(s.dex,{student:9,office:6,grandma:5,courier:7,univ:3,dog:4,police:2,painter:1}); s.gifts=['student','courier','office','grandma']; return 1})()`);
await ev('NG.UI.open("book"); 1');
await sleep(500);
await ev('document.querySelector(\'[data-bt="dex"]\').click(); 1');
await sleep(700);
await grab('dex');
await ev('NG.UI.closeAll(); 1');

// H. 돌아왔을 때 카드
await ev('NG.dev.away(5*3600); 1');
await sleep(1500);
await grab('return');
await ev('NG.UI.closeAll(); 1');
await sleep(1500);
await ev('NG.UI.closeAll(); 1');

// G. 고비 장면: 콩이가 처음으로 혼자 주문을 받음
await ev(`(()=>{const s=NG.dev.game.s; s.courage={meets:130,stage:1,lv:5,hearts:0,bits:0,streak:0,ready:true}; s.cos.equip.theme=null; s.pos={left:'mochi',counter:'kongi',right:'cheese'}; return 1})()`);
await sleep(500);
ev('NG.dev.away(25*60); 1');
await sleep(1200);
await ev('NG.UI.closeAll(); 1');
await b.until('NG.STORY.playing', 8000);
await sleep(800);
await next(3);
await finishLine();
await sleep(700);
await grab('crisis');
await ev('NG.STORY.skip(); 1');

// 문구를 얹어 저장
const SHOTS = [
  ['01-hide', 'hide', ['이 고양이는', '저 아이 앞에서만 숨어요']],
  ['02-shop', 'shop', ['톡톡 굽고 팔아서', '자전거 값을 모아요']],
  ['03-rain', 'rain', ['비 오는 겨울밤,', '그 아이가 나를 데려갔어요']],
  ['04-crisis', 'crisis', ['그리고 어느 날,', '콩이가 처음 입을 열었어요']],
  ['05-decor', 'decor', ['꾸민 건 전부', '리어카에 그대로 보여요']],
  ['06-dex', 'dex', ['손님 도감 12명', '아직 못 만난 손님은 누굴까요?']],
  ['07-return', 'return', ['앱을 꺼 둬도', '가게는 열려 있어요']],
];
const errs = b.errors.slice();
await b.go(pathToFileURL(path.join(root, 'tools', 'store-frame.html')).href);
await b.until('document.body.dataset.ready', 20000);
for (const f of fs.readdirSync(outDir)) if (f.endsWith('.png')) fs.unlinkSync(path.join(outDir, f));
for (const [name, key, lines] of SHOTS) {
  if (!raw[key]) { console.log('없음', key); continue; }
  const data = await b.js(`FRAME(${JSON.stringify(raw[key])}, ${JSON.stringify(lines)})`);
  fs.writeFileSync(path.join(outDir, name + '.png'), Buffer.from(data, 'base64'));
  fs.writeFileSync(path.join(tmp, key + '-raw.png'), Buffer.from(raw[key], 'base64'));
  console.log('저장', name);
}
console.log('오류', errs.length ? errs : '없음');
b.close();
process.exit(0);
