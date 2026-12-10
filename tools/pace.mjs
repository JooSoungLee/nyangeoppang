// 1장 진행 속도 측정: 세 사람(방치·기준·적극)이 같은 새 저장에서 같은 구매 규칙으로 놀면 언제 무엇을 보는지
// 실행: node tools/pace.mjs [최대 일수=30]
// - 들어와 있는 동안만 게임을 0.25초씩 돌리고, 나가 있는 동안은 실제 게임처럼 G.offline으로 계산해요
// - 하루는 들어와 있을 때만 와요 (게임과 같음). 숫자는 시뮬레이션이라 실측이 아니에요
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www', 'js');
const START = Date.UTC(2026, 11, 6, 15); // 한국 0시 (1일째)
let clock = START;
const ctx = { Math, console, Date: class extends Date { constructor(...a) { super(...(a.length ? a : [clock])); } static now() { return clock; } } };
ctx.window = ctx;
vm.createContext(ctx);
for (const f of ['util.js', 'data.js', 'core.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx);
const { G, DATA: D } = ctx.NG;
ctx.NG.now = () => clock;
const fmt = (n) => ctx.NG.fmt(Math.round(n));
const MAX_DAYS = Number(process.argv[2] || 30);
// 비교용 (data.js는 그대로): PAINT=빨간 페인트 값, SWAP=1이면 "다음:"에서 페인트를 붕어빵 거리보다 먼저
if (process.env.PAINT) D.BIKE_PARTS[4].cost = Number(process.env.PAINT);
// PARTS=바퀴,안장,바구니,벨,페인트 (빈칸은 그대로): 부품 값 시험
if (process.env.PARTS) process.env.PARTS.split(',').forEach((v, i) => { if (v) D.BIKE_PARTS[i].cost = Number(v); });
// LATEHELP=step,max: 늦은 생일 선물 도움 시험
if (process.env.LATEHELP) { const [a, b] = process.env.LATEHELP.split(",").map(Number); D.LATE_HELP.step = a; D.LATE_HELP.max = b; }
// ROAD=키,키,…: "다음:" 차례 시험
if (process.env.ROAD) D.ROADMAP.splice(0, D.ROADMAP.length, ...process.env.ROAD.split(','));
// LATE=k[,g]: 작은 가게 다음부터(2층·단추·바구니…) 값을 k배, 그 뒤로 한 칸마다 g배 더 (값 맞추기 시험)
if (process.env.LATE) {
  const [k, g = 1] = process.env.LATE.split(',').map(Number);
  let r = 0;
  for (const key of D.ROADMAP) {
    const [kind, v] = key.split(':');
    const it = kind === 'hire' ? D.CATS[v] : kind === 'shop' ? D.SHOP_STAGES[Number(v)] : D.BIKE_PARTS[Number(v) - 1];
    if (key === 'hire:danchu') r = 1;
    if (r) { it.cost = Math.round(it.cost * (kind === "bike" && process.env.BIKE ? Number(process.env.BIKE) : k) * g ** (r - 1)); r++; }
  }
}
if (process.env.SWAP) { const i = D.ROADMAP.indexOf('shop:4'), j = D.ROADMAP.indexOf('bike:5'); D.ROADMAP.splice(j, 1); D.ROADMAP.splice(i, 0, 'bike:5'); }

// 세 사람. at = 한국 시각, min = 머무는 분. tap = 1초에 누르는 횟수(굽기·건네기), tapMin = 들어올 때마다 처음 몇 분 누르는지
// wants = 고양이 요구를 들어주는 몫, peek = 하루가 오면 "고개 내밀기"를 고르는지
const PROFILES = [
  { id: 'idle', name: '방치', sessions: [[20, 5]], tap: 0, tapMin: 0, wants: 0, cheer: true, peek: false, about: '하루 1번 5분. 누르기 없음, 받기·다음 것 사기·이야기·얼어붙은 콩이 응원만' },
  { id: 'base', name: '기준', sessions: [[8, 5], [21, 5]], tap: 1, tapMin: 2, wants: 0.5, cheer: true, peek: false, about: '하루 2번 5분. 들어오면 2분쯤 1초에 1번 톡톡, 요구는 반쯤' },
  { id: 'active', name: '적극', sessions: [[8, 10], [13, 10], [21, 10]], tap: 2, tapMin: 10, wants: 1, cheer: true, peek: true, about: '하루 3번 10분. 내내 1초에 2번 굽기·건네기, 요구 다, 하루 앞에서 고개 내밀기' },
];

// 사는 규칙 (셋 다 같음): "다음:"을 살 수 있으면 먼저, 그 밖엔 다음 것 값의 30%보다 싼 것 중 싼 것부터. 목표 보상·출석 선물·뒷이야기는 받아요
function buyCheap(s, rt, cap, tapping) {
  const want = [];
  if (!s.menus.includes('cream')) want.push(['menu', 'cream', D.MENUS[1].cost]);
  for (const id of Object.keys(D.UPGRADES)) if ((id !== 'paw' || tapping) && s.lv[id] < D.UPGRADES[id].max && !(G.upLocked && G.upLocked(s, id))) want.push(['up', id, G.upCost(s, id)]);
  for (const m of D.MENUS) if (!s.menus.includes(m.id)) want.push(['menu', m.id, m.cost]);
  for (const x of D.DECOR) if (!G.has(s, x.id)) want.push(['decor', x.id, x.cost]);
  want.sort((a, b) => a[2] - b[2]);
  let n = 0;
  for (const [k, id, cost] of want) {
    if (s.money < cost || cost > cap) continue;
    if (k === 'up' ? G.buyUp(s, rt, id) : k === 'menu' ? G.buyMenu(s, id) : G.buyDecor(s, id)) n++;
  }
  return n;
}
function buyRoad(s, rt) {
  const got = [];
  for (let k = 0; k < 30; k++) {
    const g = G.nextGoal(s); if (!g || !g.can) break;
    const ok = g.kind === 'hire' ? G.hire(s, rt, g.id) : g.kind === 'shop' ? (G.buyStage(s, rt) && (G.takePerk(s, G.perkChoices()[0].id), true)) : G.buyPart(s);
    if (!ok) break;
    got.push(g.kind === 'hire' ? `${D.CATS[g.id].name} 고용` : g.kind === 'shop' ? `가게: ${G.stage(s).name}` : `자전거 ${D.BIKE_PARTS[s.bike - 1].name} (${s.bike}/5)`);
  }
  return got;
}
function placeKongi(s, rt) {
  if (s.pos.counter === 'kongi') return;
  const before = G.incomePerMin(s), save = JSON.stringify(s.pos);
  G.setPos(s, null, 'counter', 'kongi');
  if (G.incomePerMin(s) + 1 >= before) G.resetCounters(rt); else s.pos = JSON.parse(save);
}

// AD = 광고 보는 사람: 돌아올 때마다 복귀 창 "2배로 받기"를 눌러요 (비운 동안 번 돈을 한 번 더, ui.js UI.returnCard와 같게)
function run(P, AD) {
  clock = START + P.sessions[0][0] * 3600000; // 첫 접속에 게임을 처음 깔아요
  const rnd = mulberry(7); // 같은 씨앗
  ctx.Math = Object.assign(Object.create(Math), { random: rnd }); // core 안의 Math.random도 같은 순서로
  const s = G.newState();
  s.story.prologue = true; s.story.lastVisitAt = clock; s.lastSeen = clock;
  let rt = G.newRuntime(s);
  const ev = []; // 이정표 [실제 경과(시간), 접속 번호, 누적 접속 분, 글]
  const money = { offline: 0, auto: 0, manual: 0, reward: 0 };
  let teIn = 0, rewardTE = 0; // 들어와 있는 동안 totalEarned가 는 양, 그중 보상(목표·요구·하루)
  let sessions = 0, playMin = 0, taps = 0, cheers = 0, ads = 0;
  let lastNew = 0, quiet = 0, maxQuiet = 0, quietAt = '';
  const stalls = []; // 새 변화 없는 접속이 2번 이상 이어진 곳
  let lastLeave = clock;
  const T = () => (clock - START) / 3600000;
  const when = () => { const h = T(); return `${Math.floor(h / 24) + 1}일째 ${String(Math.floor(h % 24)).padStart(2, '0')}:${String(Math.floor((h * 60) % 60)).padStart(2, '0')}`; };
  const mark = (txt) => ev.push({ when: when(), h: T(), ses: sessions, play: playMin, txt });
  let prevStage = 0;
  for (let day = 0; day < MAX_DAYS && !s.story.chapterDone; day++) {
    for (const [hour, mins] of P.sessions) {
      if (s.story.chapterDone) break;
      const start = START + day * 86400000 + hour * 3600000;
      if (start > clock) {
        const away = (start - clock) / 1000;
        clock = start;
        const before = s.money;
        G.offline(s, away);
        if (AD) { const got = s.money - before; s.money += got; s.totalEarned += got; ads++; }
        money.offline += s.money - before;
        rt = G.newRuntime(s);
      }
      sessions++;
      G.refreshDaily(s);
      let changed = 0;
      const end = clock + mins * 60000;
      let tapT = 0, buyT = 0, cw = 0;
      const sStart = clock, te0 = s.totalEarned;
      while (clock < end && !s.story.chapterDone) {
        const dt = 0.25; clock += dt * 1000;
        const m0 = s.money;
        let manual = 0, reward = 0;
        G.step(s, rt, dt);
        // 누르기: 손님이 붕어빵을 기다리면 건네고, 아니면 틀을 구워요
        if (P.tap && clock - sStart < P.tapMin * 60000 && rt.molds.length) {
          tapT += dt;
          if (tapT >= 1 / P.tap) {
            tapT = 0; taps++;
            const c = G.counters(rt).slice(0, G.lanes(s)).map((k) => k.cust).find((q) => q && !q.haru && s.tray >= q.want - q.got);
            if (c) { const r = G.tapServe(s, rt); if (r && r.money) manual += r.money; } else G.tapBake(s, rt, Math.floor(rnd() * rt.molds.length));
          }
        }
        // 용기 도전: "해 볼래…!"가 뜨고 1초 뒤 누르고, 도전 중엔 1초에 6번 응원
        if (P.cheer && rt.chal) { cw += dt; if (rt.chal.phase === 'ask' && cw >= 1) { G.chalStart(s, rt); cw = 0; } else if (rt.chal && rt.chal.phase === 'go') { G.chalTap(s, rt); if (rt.chal) G.chalTap(s, rt); if (!rt.chal) cheers++; } } else cw = 0;
        if (rt.want && rt.t - (rt.want.until - D.WANT.life) > 2) {
          if (!rt.want.decided) { rt.want.decided = 1; rt.want.go = rnd() < P.wants; }
          if (rt.want.go) { const r = G.tapWant(s, rt); if (r && r.want) { reward += r.money; rewardTE += r.money; } }
        }
        if (G.crisisReady(s)) { G.passCrisis(s); mark('★ 고비 장면 (용기 2단계)'); changed++; }
        if (s.story.kongiTalk) s.story.kongiTalk = null; // 용기 1단계 장면은 콩이를 눌러 보기
        const ts = G.todaySide(s); if (ts && !s.story.chapterDone) { G.openSide(s, ts.id); mark(`뒷이야기 「${ts.title}」`); changed++; }
        G.trySpawnHaru(s, rt);
        if (G.haruWaiting(rt)) G.greetHaru(rt, P.peek ? 'peek' : 'hide');
        for (const e of rt.events) if (e.type === 'haruFront') {
          const nv = G.nextVisit(s);
          if (nv && nv.visit) {
            if (P.peek) G.haruPeek(s, rt);
            const r = G.haruServe(s, rt, true); reward += r; rewardTE += r;
            mark(`하루 방문 ${nv.visit.id} 「${nv.visit.title}」`); changed++;
          }
          G.finishVisit(s, rt);
        }
        rt.events.length = 0;
        if ((s.courage.lv || 0) !== prevStage) { mark(D.COURAGE_NAMES[s.courage.lv || 0]); prevStage = s.courage.lv || 0; changed++; }
        buyT += dt;
        if (buyT >= 5) {
          buyT = 0;
          const mi = G.mission(s);
          if (mi && !mi.done) { if (mi.m.attend && s.attend.pending) { const r = G.claimAttend(s); if (r) reward += r.amount; } if (mi.m.side) { const x = D.SIDE.find((q) => q.id === mi.m.side); if (x) G.openSide(s, x.id); } }
          while (G.mission(s) && G.mission(s).done) { const r = G.claimMission(s); if (r && r.money) { reward += r.money; rewardTE += r.money; } }
          s.daily.quests.forEach((q, i) => { const r = G.claimQuest(s, i); if (r) reward += r; });
          const got = buyRoad(s, rt);
          for (const g of got) { mark('★ ' + g); changed++; }
          const g = G.nextGoal(s);
          if (buyCheap(s, rt, g ? g.cost * 0.3 : Infinity, P.tap > 0)) {}
          placeKongi(s, rt);
        }
        if (G.canBuyBike(s)) { G.buyBike(s); mark('★★ 빨간 자전거 선물 → 1장 끝'); changed++; }
        // 돈 나누기: 이번 한 칸에서 늘어난 돈 = 저절로 판 것 + 손으로 건넨 것 + 보상 (산 것은 빼고 보려고 판매만 셈)
        money.manual += manual; money.reward += reward;
      }
      playMin += (clock - sStart) / 60000; teIn += s.totalEarned - te0;
      if (changed) { if (quiet >= 2) stalls.push({ from: lastNew, n: quiet, at: when() }); quiet = 0; lastNew = when(); }
      else { quiet++; if (quiet > maxQuiet) { maxQuiet = quiet; quietAt = `${lastNew} 뒤`; } }
      lastLeave = clock;
    }
  }
  money.auto = teIn - money.manual - rewardTE;
  return { P, AD, ads, s, ev, money, sessions, playMin, taps, cheers, maxQuiet, quietAt, stalls, done: s.story.chapterDone, hours: T() };
}
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const KEY = process.env.ALL ? [/./] : [/치즈 고용/, /모찌 고용/, /자전거 바퀴/, /포장마차/, /떨리는 콩이/, /고비 장면/, /용감한 콩이/, /웃는 콩이/, /v4/, /v5/, /v8/, /자전거 .*\(5\/5\)/, /v10/, /1장 끝/];
const out = [], sum = [];
// 광고를 보는지에 따라 두 번씩 (AD=0: 안 보는 사람만, AD=1: 보는 사람만)
const ADS = process.env.AD === '0' ? [false] : process.env.AD === '1' ? [true] : [false, true];
for (const P of PROFILES) for (const AD of ADS) {
  const r = run(P, AD);
  const partDay = (n) => { const e = r.ev.find((x) => x.txt.includes(`(${n}/5)`)); return e ? e.when.split(' ')[0] : '-'; };
  sum.push(`${(P.name + (AD ? '+광고' : '')).padEnd(6)} 부품 ${[1, 2, 3, 4, 5].map(partDay).join(' / ')} · 1장 끝 ${r.done ? r.ev.at(-1).when.split(' ')[0] : '못 끝냄'} · 남은 돈 ${fmt(r.s.money)}`);
  const tot = r.money.offline + r.money.auto + r.money.manual + r.money.reward || 1;
  const pc = (v) => Math.round((v / tot) * 100) + '%';
  out.push(`\n== ${P.name}${AD ? ' · 광고 2배 봄' : ' · 광고 안 봄'}: ${P.about} ==`);
  out.push(r.done
    ? `1장 끝: 실제 경과 ${(r.hours / 24).toFixed(1)}일 (${r.ev.at(-1).when}) · 접속 ${r.sessions}번 · 들어와 있던 시간 ${Math.round(r.playMin)}분 · 누른 횟수 ${r.taps}번 · 응원 ${r.cheers}번`
    : `${MAX_DAYS}일 안에 1장을 못 끝냄 · 접속 ${r.sessions}번 · ${Math.round(r.playMin)}분 · 하루 방문 ${r.s.story.visit}/10 · 부품 ${r.s.bike}/5`);
  out.push(`번 돈: 비운 동안 ${pc(r.money.offline)} · 들어와 있는 동안 저절로 ${pc(r.money.auto)} · 손으로 건넨 것 ${pc(r.money.manual)} · 보상(목표·요구·하루·출석·할 일) ${pc(r.money.reward)}`);
  out.push(`새 변화 없는 접속이 가장 길게 이어진 것: ${r.maxQuiet}번 (${r.quietAt})${r.stalls.length ? ' · 2번 이상 이어진 곳: ' + r.stalls.map((x) => `${x.from} 뒤 ${x.n}번`).join(', ') : ''}`);
  out.push('이정표 (실제 시각 · 접속 번호 · 누적 접속 분):');
  for (const e of r.ev) if (KEY.some((k) => k.test(e.txt)) || /하루 방문|뒷이야기/.test(e.txt)) out.push(`  ${e.when.padEnd(10)}  #${String(e.ses).padStart(2)}  ${String(Math.round(e.play)).padStart(4)}분  ${e.txt}`);
  // 이정표 사이 가장 긴 실제 시간
  let gap = 0, ga = '';
  for (let i = 1; i < r.ev.length; i++) { const g = r.ev[i].h - r.ev[i - 1].h; if (g > gap) { gap = g; ga = `${r.ev[i - 1].txt} → ${r.ev[i].txt}`; } }
  out.push(`이정표 사이 가장 긴 실제 시간: ${gap.toFixed(1)}시간 (${ga})`);
  out.push(`끝 상태: ${G.stage(r.s).name} · 고양이 ${r.s.hired.length} · 분당 ${fmt(G.incomePerMin(r.s))} · 가진 돈 ${fmt(r.s.money)}`);
}
console.log(out.join('\n'));
console.log('\n== 요약: 자전거 부품 바퀴 / 안장 / 바구니 / 벨 / 페인트 산 날 ==\n' + sum.join('\n'));
