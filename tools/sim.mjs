// 균형 시험: 보통 사람이 하루 네 번 들어와 놀면, 이야기가 며칠째에 어디까지 가는지 빨리 돌려 봐요
// 맨 앞에는 "처음 15분": 틀을 톡톡 누르고 콩이를 응원하며 노는 사람이 몇 분째에 무엇을 하는지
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
const fmt = (n) => ctx.NG.fmt(n);
const hasHire = typeof G.hire === 'function';
const hasStage = typeof G.buyStage === 'function';
let tapping = false; // 틀을 누르는 사람만 앞발 힘을 사요
const parts = (s) => (hasStage ? `부품 ${s.bike}/${D.BIKE_PARTS.length}` : `저금통 ${s.piggy}`);

// 살 수 있는 것 중 싼 것부터 (이야기에 필요한 것 먼저). 고용도 같이. cap보다 비싼 건 안 사요
function buyGreedy(s, rt, cap = Infinity) {
  const want = [];
  if (hasHire) { const nh = G.nextHire(s); if (nh && G.hireRoom(s)) want.push(['hire', nh, D.CATS[nh].cost - 1e-6]); }
  if (hasStage) {
    const ns = G.nextStage(s); if (ns) want.push(['stage', ns.id, ns.cost - 2e-6]);
    const np = G.nextPart(s); if (np) want.push(['part', np.id, np.cost - 3e-6]);
  }
  if (!s.menus.includes('cream')) want.push(['menu', 'cream', D.MENUS[1].cost]);
  for (const id of ['step', 'stove']) if (!G.has(s, id)) want.push(['decor', id, D.DECOR.find((x) => x.id === id).cost]);
  for (const id of Object.keys(D.UPGRADES)) if ((id !== 'paw' || tapping) && s.lv[id] < D.UPGRADES[id].max && !(G.upLocked && G.upLocked(s, id))) want.push(['up', id, G.upCost(s, id)]);
  for (const m of D.MENUS) if (!s.menus.includes(m.id)) want.push(['menu', m.id, m.cost]);
  for (const x of D.DECOR) if (!G.has(s, x.id)) want.push(['decor', x.id, x.cost]);
  want.sort((a, b) => a[2] - b[2]);
  const got = [];
  for (const [k, id, cost] of want) {
    if (s.money < cost || cost > cap) continue;
    const ok = k === 'up' ? G.buyUp(s, rt, id) : k === 'menu' ? G.buyMenu(s, id) : k === 'decor' ? G.buyDecor(s, id) : k === 'stage' ? simStage(s, rt) : k === 'part' ? G.buyPart(s) : G.hire(s, rt, id);
    if (ok) got.push(k === 'hire' ? `${D.CATS[id].name} 고용` : k === 'stage' ? `가게 단계: ${G.stage(s).name}` : k === 'part' ? `자전거 ${D.BIKE_PARTS[s.bike - 1].name} (${s.bike}/5)` : k === 'up' ? `${D.UPGRADES[id].name} ${s.lv[id]}` : k === 'menu' ? `메뉴 ${id}` : `꾸미기 ${id}`);
  }
  return got;
}
// 가게를 넓히면 특기 셋 중 첫 번째를 골라요 (게임에선 사람이 고름)
function simStage(s, rt) { if (!G.buyStage(s, rt)) return false; if (G.perkChoices) G.takePerk(s, G.perkChoices()[0].id); return true; }
// "다음:" 한 줄을 따라가는 사람: 다음 것을 살 수 있으면 먼저 사고, 그 밖엔 다음 것 값의 30%보다 싼 것만 사요
function buyFollow(s, rt) {
  if (!G.nextGoal) return buyGreedy(s, rt);
  const got = [];
  for (let k = 0; k < 30; k++) {
    const g = G.nextGoal(s); if (!g || !g.can) break;
    const ok = g.kind === 'hire' ? G.hire(s, rt, g.id) : g.kind === 'shop' ? simStage(s, rt) : G.buyPart(s);
    if (!ok) break;
    got.push(g.kind === 'hire' ? `${D.CATS[g.id].name} 고용` : g.kind === 'shop' ? `가게 단계: ${G.stage(s).name}` : `자전거 ${D.BIKE_PARTS[s.bike - 1].name} (${s.bike}/5)`);
  }
  const g = G.nextGoal(s);
  return got.concat(buyGreedy(s, rt, g ? g.cost * 0.3 : Infinity));
}
// 목표가 출석 선물·뒷이야기면 그걸 해요 (목표 카드의 '하러 가기'를 누르는 사람)
function doMission(s) {
  const mi = G.mission(s); if (!mi || mi.done) return;
  if (mi.m.attend && s.attend.pending) G.claimAttend(s);
  if (mi.m.side) { const x = D.SIDE.find((q) => q.id === mi.m.side); if (x) G.openSide(s, x.id); }
}
// 콩이 자리: 주문대가 더 벌면 주문대로 (이야기도 콩이가 주문대에 있어야 나아가요)
function placeKongi(s, rt) {
  if (s.pos.counter === 'kongi') return false;
  const before = G.incomePerMin(s);
  const save = JSON.stringify(s.pos);
  G.setPos(s, null, 'counter', 'kongi');
  if (G.incomePerMin(s) + 1 >= before) { if (rt) { rt.counter.cust = null; rt.counter.phase = 'idle'; } return true; }
  s.pos = JSON.parse(save); return false;
}

// ── 처음 15분: 틀을 누르고 응원하는 사람 ─────────────────
function firstMinutes() {
  const s = G.newState();
  s.story.prologue = true; s.story.lastVisitAt = clock; s.money += 300;
  G.refreshDaily(s);
  const rt = G.newRuntime(s);
  const out = [];
  const t0 = clock;
  const mm = () => { const sec = (clock - t0) / 1000; return `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`; };
  tapping = true;
  let wantEarned = 0, wants = 0;
  let tapT = 0, buyT = 0, cheerWait = 0, tapEarned = 0, lastBuy = clock, longest = 0, waitFrom = clock;
  const marks = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15]);
  const lvs = () => `불${s.lv.heat} 간판${s.lv.sign} 반죽${s.lv.dough} 진열${s.lv.tray} 앞발${s.lv.paw}`;
  for (let step = 0; clock - t0 < 15 * 60000; step++) {
    const dt = 0.1; clock += dt * 1000;
    G.step(s, rt, dt);
    // 1초에 두 번 눌러요: 손님이 기다리고 붕어빵이 있으면 주문대 고양이(건네기), 아니면 굽는 틀
    tapT += dt;
    if (tapT >= 0.5 && rt.molds.length) {
      tapT = 0;
      const c = (G.counters ? G.counters(rt).slice(0, G.lanes(s)) : [rt.counter]).map((k) => k.cust).find((q) => q && !q.haru && s.tray >= q.want - q.got);
      if (G.tapServe && c) { const r = G.tapServe(s, rt); if (r.money) tapEarned += r.money; }
      else (G.tapBake || G.tapMold)(s, rt, Math.floor(Math.random() * rt.molds.length));
    }
    // 얼어붙은 콩이는 0.8초 뒤에 응원
    if (rt.chal) { cheerWait += dt; if (rt.chal.phase === 'ask' && cheerWait > 0.8) { G.chalStart(s, rt); cheerWait = 0; } else if (rt.chal && rt.chal.phase === 'go' && cheerWait > 0.15) { G.chalTap(s, rt); cheerWait = 0; } } else cheerWait = 0;
    // 고양이 요구 말풍선은 2초 뒤에 눌러 들어줘요
    if (rt.want && rt.t - (rt.want.until - D.WANT.life) > 2) { const r = G.tapWant ? G.tapWant(s, rt) : G.petCat(s, rt, rt.want.cat); if (r && r.want) { wantEarned += r.money; wants++; } }
    rt.events.length = 0;
    // 목표 보상은 바로 받아요
    while (G.mission(s) && G.mission(s).done) { const m = G.mission(s); const r = G.claimMission(s); out.push(`${mm()}  목표 ${m.no} 「${m.m.text}」 → ${r.money ? '+' + fmt(r.money) : '쿠폰 ' + r.coupon}`); }
    buyT += dt;
    if (buyT >= 3) {
      buyT = 0;
      doMission(s);
      const got = buyFollow(s, rt);
      if (placeKongi(s, rt)) got.push('콩이 주문대로');
      for (const g of got) if (/고용|주문대|가게 단계|자전거/.test(g)) out.push(`${mm()}  ★ ${g}  (분당 ${fmt(G.incomePerMin(s))})`);
      if (got.length) { const gap = (clock - lastBuy) / 1000; if (gap > longest) { longest = gap; waitFrom = lastBuy; } lastBuy = clock; }
    }
    const min = (clock - t0) / 60000;
    for (const m of marks) if (min >= m) { marks.delete(m); out.push(`${String(m).padStart(2)}분: 손으로 건네 번 돈 ${fmt(tapEarned)}${s.lv.paw !== undefined ? ' (앞발 ' + s.lv.paw + ')' : ''} / 돈 ${fmt(s.money)} / 분당 ${fmt(G.incomePerMin(s))} / 고양이 ${(s.hired || ['kongi', 'cheese', 'mochi']).length} / 틀 ${rt.molds.length} / 손님 ${s.stats.served}명 · 그냥 간 손님 ${s.stats.lost}명 · ${lvs()}`); }
  }
  if (D.WANT) out.push(`고양이 요구 들어준 횟수 ${wants}번 · 그걸로 번 돈 ${fmt(wantEarned)}`);
  out.push(`아무것도 못 사고 기다린 가장 긴 시간: ${Math.round(longest)}초 (${Math.floor((waitFrom - t0) / 60000)}분째부터)`);
  clock = t0; tapping = false;
  return out;
}

const DAYS = Number(process.argv[2] || 21);
const SESSIONS = [[8, 10], [12.5, 10], [19, 30], [22.5, 12]]; // 한국 시각, 분
console.log('== 처음 15분 (1초에 두 번 굽기·건네기를 누르고 응원하는 사람) ==');
console.log(firstMinutes().join('\n'));
console.log('\n== 하루 네 번 들어와 노는 사람 ==');

const s = G.newState();
s.story.prologue = true; s.story.lastVisitAt = clock;
if (!hasHire) s.money += 0; // 예전 판 (고용 없음)
const log = [];
const at = () => { const h = (clock - Date.UTC(2026, 11, 6, 15)) / 3600000; return `${Math.floor(h / 24) + 1}일째 ${String(Math.floor(h % 24)).padStart(2, '0')}시`; };
let rt = G.newRuntime(s);
// 1장이 끝나도 사흘 더 돌려 봐요 (터무니없는 가게 단계까지 살 게 남았는지)
for (let day = 0, after = 0; day < DAYS && after < 3; day++) {
  if (s.story.chapterDone) after++;
  for (const [h, mins] of SESSIONS) {
    const start = Date.UTC(2026, 11, 6, 15) + day * 86400000 + h * 3600000;
    if (start > clock) {
      const away = (start - clock) / 1000;
      clock = start;
      G.offline(s, away);
      if (G.crisisDue && G.crisisDue(s, away)) { s.courage.stage = 2; s.courage.ready = false; log.push(`${at()}  고비 장면 (콩이 혼자 주문)`); }
      rt = G.newRuntime(s);
    }
    if (!hasHire && s.story.visit >= 1) s.pos = { left: 'mochi', counter: 'kongi', right: 'cheese' };
    const end = clock + mins * 60000;
    let buyT = 0, cw = 0;
    while (clock < end) {
      const dt = 0.5; clock += dt * 1000;
      G.step(s, rt, dt);
      // 들어와 있는 동안은 얼어붙은 콩이를 1초쯤 뒤에 응원해요. 응원이 다 차면 고비 장면
      if (rt.chal) { cw += dt; if (rt.chal.phase === 'ask' && cw >= 1) { G.chalStart(s, rt); cw = 0; } else if (rt.chal && rt.chal.phase === 'go') { G.chalTap(s, rt); if (rt.chal) G.chalTap(s, rt); } } else cw = 0;
      if (G.crisisReady && G.crisisReady(s)) { G.passCrisis(s); log.push(`${at()}  고비 장면 (콩이 혼자 주문, 응원 ${s.courage.cheers}번)`); }
      G.trySpawnHaru(s, rt);
      if (G.haruWaiting(rt)) G.greetHaru(rt); // 골목 끝에서 기다리는 하루를 바로 맞이해요
      for (const e of rt.events) if (e.type === 'haruFront') {
        const nv = G.nextVisit(s);
        if (nv && nv.visit) log.push(`${at()}  하루 방문 ${nv.visit.id} ${nv.visit.title}  (돈 ${fmt(s.money)}, ${parts(s)})`);
        G.finishVisit(s, rt);
      }
      rt.events.length = 0;
      buyT += dt;
      if (buyT > 20) {
        buyT = 0;
        doMission(s);
        if (hasHire) while (G.mission(s) && G.mission(s).done) G.claimMission(s);
        const got = buyFollow(s, rt);
        if (hasHire && placeKongi(s, rt)) got.push('콩이 주문대로');
        for (const g of got) if (/고용|주문대|가게 단계|자전거/.test(g)) log.push(`${at()}  ★ ${g}  (분당 ${fmt(G.incomePerMin(s))})`);
      }
      if (G.canBuyBike(s)) { G.buyBike(s); log.push(`${at()}  ★ 자전거 선물 → 1장 끝`); }
    }
  }
  const inc = Math.round(G.incomePerMin(s));
  log.push(`--- ${day + 1}일 끝: 가게 돈 ${fmt(s.money)} / 분당 ${fmt(inc)} / 지금까지 번 돈 ${fmt(s.totalEarned)} / ${hasStage ? G.stage(s).name + ' / 고양이 ' + s.hired.length + ' / ' : ''}${parts(s)} / 용기 ${Math.round(s.courage.meets)}(단계 ${s.courage.stage}) / 틀${D.eff.molds(s.lv.mold)} 불${s.lv.heat} 간판${s.lv.sign} 반죽${s.lv.dough} / 메뉴 ${s.menus.length} / 꾸미기 ${s.decor.join(',')}`);
}
console.log(log.join('\n'));
