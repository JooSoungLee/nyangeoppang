// 처음 15분 직접 해 보기: 새 게임을 화면 없는 Edge로 열고, 보통 사람처럼 놀면서 기록해요
// - 틀을 톡톡 누르고(처음 3분은 1초에 두 번, 그 뒤엔 한 번), 얼어붙은 콩이를 응원하고, 고양이 요구를 들어줘요
// - 목표 카드 단추를 누르고, "다음:" 줄이 반짝이면 사고, 가게 탭의 "추천"을 사요
// - 하루가 오면 "고개 내밀기", 주문은 하루가 말한 대로 건네요
// 기록: 몇 분째에 무엇이 열렸는지, 아무것도 살 수 없던 가장 긴 시간, 화면에 동시에 뜬 것이 많았던 때 (사진)
// 실행: node tools/play15.mjs [분]   (사진·기록은 shots/play15/)
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const MIN = Number(process.argv[2] || 15);
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'shots', 'play15');
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
process.env.OUT = outDir;
const { launch } = await import('./cdp.mjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await launch({ port: 9376, width: 390, height: 844 });
await b.go(pathToFileURL(path.join(root, 'www', 'index.html')).href + '?dev');
await b.until('document.body.classList.contains("ready")', 20000);
const ev = async (e) => (await b.send('Runtime.evaluate', { expression: e, userGesture: true, awaitPromise: true, returnByValue: true })).result.value;

// 화면 안에서 돌아가는 "사람"
await ev(`(() => {
  const G = NG.G, D = NG.DATA, UI = NG.UI, S = NG.SCENE, ST = NG.STORY;
  const P = (window.__play = { t0: performance.now(), log: [], prev: null, last: {}, order: null, freeAt: null, longest: [0, 0], maxCrowd: 0 });
  const t = () => (performance.now() - P.t0) / 1000;
  const say = (x) => P.log.push([t(), x]);
  const $ = (q) => document.querySelector(q);
  const click = (el) => { if (el) { el.click(); return true; } return false; };
  const due = (k, sec) => { if (t() - (P.last[k] || -99) >= sec) { P.last[k] = t(); return true; } return false; };
  const NAMES = { heart: '하트 막대', coupon: '손님 몰려오기 쿠폰', story: '이야기 한 줄', book: '이야기책 단추', menu: '메뉴 탭', cats: '고양이 탭', shop: '상점 단추', grow: '가게 넓히기·자전거 부품', decor: '꾸미기 탭', today: '오늘 단추' };
  // 지금 살 수 있는 게 하나라도 있나 (열린 화면 기준)
  function canBuyAny(s) {
    if (Object.keys(D.UPGRADES).some((id) => G.canUp(s, id))) return true;
    const nh = G.nextHire(s); if (nh && G.hireRoom(s) && G.canHire(s, nh)) return true;
    if (s.open.grow && (G.canStage(s) || G.canPart(s))) return true;
    if (s.open.menu && D.MENUS.some((m) => !s.menus.includes(m.id) && s.money >= m.cost)) return true;
    if (s.open.decor && D.DECOR.some((d) => !G.has(s, d.id) && s.money >= d.cost)) return true;
    return false;
  }
  function crowd(s, rt) {
    const on = [];
    if (rt.want) on.push('요구 말풍선');
    if (rt.counter.shy && s.pos.counter === 'kongi') on.push('응원 풍선');
    if (S.line && S.line.t < S.line.life) on.push('장면 글자(' + S.line.kind + ')');
    if (!$('#hint').hidden) on.push('도움말');
    if ($('#toast').classList.contains('show')) on.push('알림');
    if (s.fever.until > NG.now()) on.push('신바람');
    if (s.rush.until > NG.now()) on.push('몰려오기');
    return on;
  }
  P.tick = function () {
    const s = NG.game.s, rt = NG.game.rt, now = t();
    // 기록: 열린 것·고용·가게 단계·부품·방문·용기·목표
    const snap = { open: Object.keys(s.open).filter((k) => s.open[k]).join(','), hired: s.hired.join(','), shop: s.shop, bike: s.bike, visit: s.story.visit, courage: s.courage.stage };
    if (P.prev) {
      for (const k of snap.open.split(',')) if (k && !P.prev.open.split(',').includes(k)) say('열림: ' + (NAMES[k] || k));
      if (snap.hired !== P.prev.hired) say('고용: ' + D.CATS[s.hired[s.hired.length - 1]].name);
      if (snap.shop !== P.prev.shop) say('가게 단계: ' + G.stage(s).name);
      if (snap.bike !== P.prev.bike) say('자전거 부품 ' + s.bike + '/5');
      if (snap.visit !== P.prev.visit) say('하루 방문 끝: ' + D.VISITS[s.story.visit - 1].title);
      if (snap.courage !== P.prev.courage) say('콩이 용기 ' + s.courage.stage + '단계');
    }
    P.prev = snap;
    // 실제로 산 사이 간격 (업그레이드·고용·가게·부품·메뉴·꾸미기)
    const owned = Object.values(s.lv).reduce((a, x) => a + x, 0) + s.hired.length + s.shop + s.bike + s.menus.length + s.decor.length;
    if (P.owned === undefined || owned !== P.owned) { if (P.boughtAt !== undefined) { const gap = now - P.boughtAt - (P.pausedSince || 0); if (gap > (P.buyGap || [0])[0]) P.buyGap = [gap, P.boughtAt]; } P.owned = owned; P.boughtAt = now; P.pausedSince = 0; }
    if (ST.playing || UI.modalOpen()) P.pausedSince = (P.pausedSince || 0) + 0.1; // 이야기·창을 보는 시간은 빼요
    // 살 수 있는 게 없던 시간
    if (!ST.playing && !UI.modalOpen()) {
      if (canBuyAny(s)) { if (P.freeAt !== null) { const gap = now - P.freeAt; if (gap > P.longest[0]) P.longest = [gap, P.freeAt]; if (gap > 60) say('살 게 없이 ' + Math.round(gap) + '초 기다림'); } P.freeAt = null; }
      else if (P.freeAt === null) P.freeAt = now;
      const c = crowd(s, rt); P.crowdNow = c; if (c.length > P.maxCrowd) P.maxCrowd = c.length;
    } else P.crowdNow = [];
    // 광고 시험 창
    const ad = $('.fake-ad button:not([disabled])'); if (ad) { ad.click(); return; }
    // 이야기: 고르기는 정해 둔 대로, 아니면 읽는 속도로 넘겨요
    if (ST.playing) {
      const txt = ($('#story .st-text') || {}).textContent || '';
      const m = txt.match(/(\\S+) 붕어빵 (한|두|세) 개 주세요/); if (m) P.order = { name: m[1], n: ['한', '두', '세'].indexOf(m[2]) + 1 };
      const ch = [...document.querySelectorAll('#story [data-choice]')];
      if (ch.length) {
        if (!due('choice', 1.2)) return;
        const pick = ch.find((c) => c.dataset.choice === 'peek') || (P.order && ch.find((c) => c.textContent.startsWith(P.order.name + ' '))) || (P.order && ch.find((c) => c.dataset.choice === String(P.order.n))) || ch[0];
        say('고름: ' + pick.textContent.trim().split(/\\s{2,}|안전|주문대를|용기!/)[0]);
        pick.click(); return;
      }
      if (due('read', 0.9)) $('#story').click();
      return;
    }
    // 창: 단추가 있으면 누르고, 없으면 닫아요 (돌아온 돈·출석·안내)
    if (UI.modalOpen()) { if (!due('modal', 1.2)) return; const top = [...document.querySelectorAll('.modal.show')].pop(); if (!top || !click(top.querySelector('[data-act-g]'))) UI.closeTop(); return; }
    // 틀 누르기
    if (rt.molds.length && due('tap', now < 180 ? 0.5 : 1)) { G.tapMold(s, rt, Math.floor(Math.random() * rt.molds.length)); s.tut.taps = (s.tut.taps || 0) + 1; }
    // 얼어붙은 콩이 응원 (0.8초 뒤)
    if (G.canCheer(s, rt)) { P.shyAt = P.shyAt || now; if (now - P.shyAt > 0.8) { G.cheer(s, rt); P.shyAt = 0; } } else P.shyAt = 0;
    // 고양이 요구 (2초 뒤 쓰다듬기)
    if (rt.want && rt.t - (rt.want.until - D.WANT.life) > 2) { const r = G.petCat(s, rt, rt.want.cat); S.pet(s, rt.want ? rt.want.cat : 'kongi', r); }
    // 사기: 목표 카드 단추 → "다음:" 줄 → 지금 탭의 추천(또는 살 수 있는 첫 칸)
    if (due('buy', 3)) {
      const gb = $('#goal .g-row button'); if (gb && !gb.disabled) gb.click();
      if ($('#nextBar.can')) $('#nextBar').click();
      const it = $('#panel .item.rec.can .buy') || (UI.tab !== 'shop' ? $('#panel .item.can .buy') : null);
      if (it) { if (it.dataset.act === 'up') UI.act('up', it.dataset.id); else it.click(); } // 업그레이드 단추는 누르는 순간(pointerdown) 사요
      if (UI.tab !== 'shop' && due('back', 9)) UI.setTab('shop');
    }
  };
  setInterval(P.tick, 100);
  return 1;
})()`);

await ev('document.getElementById("title").click(); 1');
const T0 = Date.now();
let shotN = 0, lastCrowdShot = -99, printed = 0;
const mm = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
while (Date.now() - T0 < MIN * 60000) {
  await sleep(1000);
  const sec = (Date.now() - T0) / 1000;
  const st = JSON.parse(await ev('JSON.stringify({ log: __play.log, crowd: __play.crowdNow || [], money: NG.dev.game.s.money, rate: NG.G.incomePerMin(NG.dev.game.s) })'));
  for (const [t, x] of st.log.slice(printed)) console.log(`${mm(t)}  ${x}`);
  printed = st.log.length;
  if (Math.floor(sec) % 60 === 0) { await b.shot(`m${String(Math.round(sec / 60)).padStart(2, '0')}.png`); console.log(`${mm(sec)}  ── 돈 ${Math.round(st.money)} · 분당 ${Math.round(st.rate)}`); }
  if (st.crowd.length >= 3 && sec - lastCrowdShot > 20) { lastCrowdShot = sec; const n = `crowd-${String(++shotN).padStart(2, '0')}-${mm(sec).replace(':', 'm')}.png`; await b.shot(n); console.log(`${mm(sec)}  화면에 동시에 ${st.crowd.length}개: ${st.crowd.join(', ')} → ${n}`); }
}
const end = JSON.parse(await ev('JSON.stringify({ buyGap: __play.buyGap || [0, 0], longest: __play.longest, max: __play.maxCrowd, s: (s => ({ open: Object.keys(s.open), hired: s.hired, shop: s.shop, bike: s.bike, visit: s.story.visit, courage: s.courage.stage, mission: s.mission.i, cheers: s.stats.cheers, wants: s.stats.wants, money: s.money }))(NG.dev.game.s) })'));
console.log(`\n살 게 없이 기다린 가장 긴 시간: ${Math.round(end.longest[0])}초 (${mm(end.longest[1])}부터)`);
console.log(`산 것과 산 것 사이 가장 긴 간격: ${Math.round(end.buyGap[0])}초 (${mm(end.buyGap[1])}부터, 이야기·창 보는 시간 뺌)`);
console.log(`화면에 동시에 뜬 것 최대: ${end.max}개`);
console.log('15분 끝 상태:', JSON.stringify(end.s));
console.log('오류', b.errors.length ? b.errors : '없음');
b.close();
