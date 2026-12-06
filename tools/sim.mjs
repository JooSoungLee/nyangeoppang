// 균형 시험: 보통 사람이 하루 네 번 들어와 놀면, 이야기가 며칠째에 어디까지 가는지 빨리 돌려 봐요
// 실행: node tools/sim.mjs [일수]
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www', 'js');
let clock = Date.UTC(2026, 11, 7, 0, 0, 0); // 가짜 시계 (한국 8시 = UTC 23시 전날)
const ctx = { window: {}, Math, Date: class extends Date { constructor(...a) { super(...(a.length ? a : [clock])); } static now() { return clock; } }, console };
ctx.window = ctx; ctx.NG = undefined;
vm.createContext(ctx);
for (const f of ['util.js', 'data.js', 'core.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx);
const { G, DATA: D } = ctx.NG;
ctx.NG.now = () => clock;

const DAYS = Number(process.argv[2] || 21);
const SESSIONS = [[8, 10], [12.5, 10], [19, 30], [22.5, 12]]; // 한국 시각, 분
const s = G.newState();
s.story.prologue = true; s.story.lastVisitAt = clock;
const log = [];
const at = () => { const h = (clock - Date.UTC(2026, 11, 6, 15)) / 3600000; return `${Math.floor(h / 24) + 1}일째 ${String(Math.floor(h % 24)).padStart(2, '0')}시`; };

function buyGreedy() {
  // 이야기에 필요한 것 먼저, 그다음 가장 싼 것
  const want = [];
  if (!s.menus.includes('cream')) want.push(['menu', 'cream', D.MENUS[1].cost]);
  for (const id of ['step', 'stove']) if (!G.has(s, id)) want.push(['decor', id, D.DECOR.find((x) => x.id === id).cost]);
  for (const id of Object.keys(D.UPGRADES)) if (s.lv[id] < D.UPGRADES[id].max) want.push(['up', id, G.upCost(s, id)]);
  for (const m of D.MENUS) if (!s.menus.includes(m.id)) want.push(['menu', m.id, m.cost]);
  for (const x of D.DECOR) if (!G.has(s, x.id)) want.push(['decor', x.id, x.cost]);
  want.sort((a, b) => a[2] - b[2]);
  for (const [k, id, cost] of want) {
    if (s.money < cost) continue;
    if (k === 'up') G.buyUp(s, rt, id); else if (k === 'menu') G.buyMenu(s, id); else G.buyDecor(s, id);
  }
}
let rt = G.newRuntime(s);
let lastSeen = clock;
for (let day = 0; day < DAYS && !s.story.chapterDone; day++) {
  for (const [h, mins] of SESSIONS) {
    const start = Date.UTC(2026, 11, 6, 15) + day * 86400000 + h * 3600000;
    if (start > clock) {
      const away = (start - clock) / 1000;
      clock = start;
      G.offline(s, away);
      if (s.courage.ready && s.courage.stage === 1 && away >= D.COURAGE.awayMin * 60) { s.courage.stage = 2; s.courage.ready = false; log.push(`${at()}  고비 장면 (콩이 혼자 주문)`); }
      rt = G.newRuntime(s);
    }
    if (s.story.visit >= 1) { s.pos = { left: 'mochi', counter: 'kongi', right: 'cheese' }; }
    const end = clock + mins * 60000;
    let buyT = 0;
    while (clock < end) {
      const dt = 0.5; clock += dt * 1000;
      G.step(s, rt, dt);
      G.trySpawnHaru(s, rt);
      for (const e of rt.events) if (e.type === 'haruFront') {
        const nv = G.nextVisit(s);
        if (nv && nv.visit) log.push(`${at()}  하루 방문 ${nv.visit.id} ${nv.visit.title}  (돈 ${NG_fmt(s.money)}, 저금통 ${s.piggy})`);
        G.finishVisit(s, rt);
      }
      rt.events.length = 0;
      buyT += dt;
      if (buyT > 20) { buyT = 0; buyGreedy(); }
      if (G.canBuyBike(s)) { G.buyBike(s); log.push(`${at()}  ★ 자전거 삼 → 1장 끝`); break; }
    }
  }
  const inc = Math.round(G.incomePerMin(s));
  log.push(`--- ${day + 1}일 끝: 가게 돈 ${NG_fmt(s.money)} / 분당 ${NG_fmt(inc)} / 저금통 ${s.piggy}/${D.BIKE_COST} / 용기 ${Math.round(s.courage.meets)}(단계 ${s.courage.stage}) / 틀${2 + s.lv.mold} 불${s.lv.heat} 간판${s.lv.sign} 반죽${s.lv.dough} / 메뉴 ${s.menus.length} / 꾸미기 ${s.decor.join(',')}`);
}
function NG_fmt(n) { return ctx.NG.fmt(n); }
console.log(log.join('\n'));
