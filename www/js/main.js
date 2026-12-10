// 게임 흐름: 저장·불러오기, 매 순간 돌리기, 비운 동안 계산, 하루 방문 이야기, 고비 장면, 엔딩, 알림
(function () {
  const D = NG.DATA, G = NG.G, S = NG.SCENE, AU = NG.AUDIO, UI = NG.UI, ST = NG.STORY, PF = NG.PLATFORM;
  const q = new URLSearchParams(location.search);
  const DEV = q.has('dev');
  const game = (NG.game = { s: null, rt: null });
  let running = false, pending = null, dexPrev = {}, backArmed = false, saveT = 0, todT = 0;

  // ── 저장 ─────────────────────────────
  function load() {
    try {
      const raw = localStorage.getItem(D.SAVE_KEY);
      if (raw) { const o = JSON.parse(raw); const v = o.v || 1; return migrate(fill(G.newState(), o), v); }
    } catch (e) { console.warn('불러오기 실패', e); }
    return null;
  }
  // 새로 생긴 칸은 기본값으로 채워요 (버전이 올라가도 저장이 안 깨지게)
  function fill(base, o) {
    for (const k in base) {
      if (o[k] === undefined) o[k] = base[k];
      else if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) && o[k] && typeof o[k] === 'object') fill(base[k], o[k]);
    }
    return o;
  }
  // 예전 저장 옮기기 (v: 저장돼 있던 판)
  function migrate(s, v) {
    if (v < 2) {
      // 고용이 생기기 전 저장: 콩이·치즈·모찌가 이미 같이 일하던 가게예요. 화면도 다 열린 채로
      s.hired = ['kongi', 'cheese', 'mochi'];
      for (const k in G.OPEN) s.open[k] = 1;
      // 틀 수는 그대로 (예전엔 2개부터, 이제는 1개부터)
      s.lv.mold = Math.min(D.UPGRADES.mold.max, s.lv.mold + 1);
      s.v = 2;
    }
    if (v < 3) {
      // 저금통이 없어지고 자전거는 가게 돈으로 부품 5개를 사요: 모아 둔 저금통은 비율대로 부품으로
      const n = D.BIKE_PARTS.length;
      // 저금통 30% → 부품 2개, 70% → 4개 (예전 방문 조건이 그대로 맞도록 반올림). 다 모았을 때만 5개
      const p = s.piggy || 0;
      s.bike = s.story.bikeBought || p >= D.OLD_BIKE_COST ? n : Math.min(n - 1, Math.round((p * n) / D.OLD_BIKE_COST));
      s.shop = s.shop || 0;
      delete s.piggy;
      s.v = 3;
    }
    if (v < 4) {
      // 가게 목표 9번(모찌 고용) 앞에 목표 4개가 끼어들었어요: 그 뒤에 있던 사람은 같은 목표에 머물게
      if (s.mission.i >= 8) s.mission.i += 4;
      s.v = 4;
    }
    if (v < 5) {
      // 20일 이야기 (2026-12-09): 지금까지 본 데서 이어지게, 다음 하루 방문 날이 오늘이 되도록 첫날을 맞춰요
      const next = s.story.chapterDone ? D.SCHEDULE.length : G.dayOf((D.VISITS[s.story.visit] || D.VISITS[D.VISITS.length - 1]).id);
      s.story.startDay = G.dayNum(NG.now()) - Math.max(1, next) + 1;
      s.v = 5;
    }
    if (v < 6) {
      // 금빛 특제 접시 (2026-12-09): 예전엔 특제가 진열장 안에 섞여 있었어요 → 접시로 옮겨요
      const sp = Math.min(s.traySp || 0, s.tray || 0);
      s.tray = Math.max(0, (s.tray || 0) - sp); s.traySp = Math.min(sp, G.spCap(s));
      s.v = 6;
    }
    // 용기 10단계 (2026-12-09): 예전 4단계 → 10단계. 결심한 콩이(고비 장면 앞)는 그대로 결심한 콩이
    const c = s.courage;
    if (c && c.lv === undefined) {
      c.lv = c.stage >= 3 ? 9 : c.stage === 2 ? 6 + Math.min(2, Math.floor((c.cheers3 || 0) / 3)) : c.stage === 1 ? (c.ready ? 5 : 2 + Math.min(2, Math.floor((c.cheers || 0) / 2))) : Math.min(1, Math.floor((c.cheers1 || 0) / 2));
      c.stage = D.COURAGE.stageAt[c.lv]; c.hearts = 0; c.bits = 0; c.streak = 0;
    }
    // 도감 빨간 점이 만남만 보던 때(dexSeen) → 만남·단골·기념품(dexMark). 이미 본 손님의 단골·기념품은 본 것으로
    if (!s.tut.dexMark) { s.tut.dexMark = {}; for (const k of s.tut.dexSeen || []) s.tut.dexMark[k] = G.dexMask(s, k); }
    return s;
  }
  game.save = function () {
    const s = game.s; if (!s) return;
    s.lastSeen = NG.now();
    try { localStorage.setItem(D.SAVE_KEY, JSON.stringify(s)); } catch (e) { /* 저장 공간 없음 */ }
  };
  game.reset = function () { running = false; localStorage.removeItem(D.SAVE_KEY); location.reload(); };

  // ── 시간대 ─────────────────────────────
  function updateTod() {
    const h = new Date().getHours();
    S.tod = h >= 7 && h < 17 ? 'day' : (h >= 17 && h < 19) || h === 6 ? 'dusk' : 'night';
    G.env.night = S.tod === 'night';
    // 하루 생일 전날은 하루 종일 노을 (2026-12-10)
    const s = game.s;
    if (s && s.story.prologue && !s.story.chapterDone && G.daysLeft(s) === 1 && S.tod === 'day') S.tod = 'dusk';
  }

  // ── 시작 ─────────────────────────────
  async function boot() {
    updateTod();
    const saved = load();
    game.s = saved || G.newState();
    game.rt = G.newRuntime(game.s);
    const s = game.s;
    AU.music = s.settings.music; AU.sfx = s.settings.sfx;
    S.init(document.getElementById('cv'));
    ST.init(); UI.init(game);
    PF.init();
    snapDex();
    window.addEventListener('resize', () => S.resize());
    requestAnimationFrame(frame);
    try { await Promise.race([document.fonts.load('16px Galmuri11', '냥어빵'), new Promise((r) => setTimeout(r, 1500))]); } catch (e) { /* 글꼴 없이 */ }
    S.resize();
    const away = saved ? (NG.now() - s.lastSeen) / 1000 : 0;
    const title = document.getElementById('title');
    title.hidden = false;
    document.body.classList.add('ready');
    title.addEventListener('click', async () => {
      AU.unlock(); AU.setMusic(s.settings.music); AU.setSfx(s.settings.sfx);
      title.classList.add('gone'); setTimeout(() => (title.hidden = true), 400);
      if (!s.story.prologue) await firstTime();
      else await welcomeBack(away);
      running = true;
      AU.play('shop');
    }, { once: true });
    setupInput();
    document.addEventListener('visibilitychange', onVisibility);
    PF.onBack(onBack);
    if (DEV) devTools();
  }
  async function firstTime() {
    const s = game.s;
    await ST.play(D.PROLOGUE_SHORT, { title: '프롤로그', noSkip: true }); // 처음 보는 이야기는 건너뛰기 없음 (빨리 넘기기는 돼요, 2026-12-10) // 긴 프롤로그는 이야기책에서 다시 보기로
    // 첫 장사 날 이야기는 치즈를 고용할 때 나와요
    s.story.prologue = true; s.story.lastVisitAt = NG.now(); s.story.haruDailyAt = NG.now(); s.lastSeen = NG.now();
    G.refreshDaily(s); // 첫날 출석 선물은 달력(빨간 점)에서 직접 받아요. 예전엔 받은 표시만 하고 선물은 안 줬어요
    s.money += 300;
    game.save();
    UI.hint('molds', '틀을 톡톡 누르면 바로 구워져요');
  }
  async function welcomeBack(away) {
    const s = game.s;
    if (away > 60) {
      const r = G.offline(s, away);
      game.rt = G.newRuntime(s);
      snapDex();
      if (r.money > 0) await new Promise((res) => UI.returnCard(r, res));
      // 고양이가 반겨 줘요 (콩이가 자리에 있으면 콩이가)
      const here = Object.values(s.pos).filter(Boolean), cat = here.includes('kongi') ? 'kongi' : here[0];
      if (cat && NG.TALK) setTimeout(() => S.say(cat, NG.TALK.greet(s, cat, away), 3, 3), 500);
    }
    if (G.crisisReady(s)) await crisis();
    G.refreshDaily(s);
    if (s.attend.pending) await attendPopup();
    game.save();
  }
  async function crisis() {
    const s = game.s;
    G.setPos(s, game.rt, 'counter', 'kongi');
    await ST.play(D.CRISIS, { title: '콩이 혼자 주문 받던 날' });
    G.passCrisis(s); AU.fx('stage');
    UI.toast('씩씩한 콩이! 2번 창구를 맡고, 단골은 웃돈을 얹어 줘요', 'star');
    game.save();
  }
  function attendPopup() {
    return new Promise((res) => {
      const s = game.s, day = s.attend.pending, r = D.ATTEND[day - 1];
      const el = UI.modal(`<h2>출석 ${day}일째</h2><p>${UI.esc(r.text)}</p><p class="muted">7일 동안 오면 콩이 방울 목걸이를 받아요.</p><button class="btn wide hot" data-act-g="get">받기</button>`, {
        noBackdrop: true, noX: true, onClose: res,
        onAct: () => { const g = G.claimAttend(s); if (g) AU.fx('gift'); game.save(); UI.close(el); },
      });
    });
  }

  // ── 매 순간 ─────────────────────────────
  let last = performance.now(), T = 0;
  function frame(now) {
    let dt = (now - last) / 1000; last = now;
    if (dt > 0.5) dt = 0.016; // 잠깐 멈췄다 온 건 따로 계산해요
    dt = Math.min(dt, 0.1);
    // 히트 스톱 (scene.js S.hitStop): 큰일이 터진 순간 아주 잠깐 장면·게임 시간이 멈칫해요
    const vdt = S.stopDt ? S.stopDt(dt) : dt;
    T += vdt;
    const s = game.s, rt = game.rt;
    if (running) {
      G.step(s, rt, vdt);
      // 하루가 골목 끝에 나타나 기다려요. 창은 안 띄우고, 맞이하기(목표 카드·하루 누르기)를 눌러야 이야기가 시작돼요. 응원이 다 차면 고비 장면
      if (!ST.playing && G.trySpawnHaru(s, rt)) { AU.fx('haru'); UI.toast('하루가 골목 끝에 왔어요! 맞이해 주세요.', 'heart'); UI.dirty = true; }
      handleEvents();
      checkPending();
      tutorial();
      saveT += dt; if (saveT > 5) { saveT = 0; game.save(); }
    } else rt.events.length = 0;
    todT += dt; if (todT > 30) { todT = 0; updateTod(); }
    ST.tick(dt);
    S.frame(s, rt, T, vdt);
    if (NG.TALK && running) NG.TALK.tick(s, rt);
    UI.tick(dt);
    requestAnimationFrame(frame);
  }
  function snapDex() { dexPrev = Object.assign({}, game.s.dex); }
  function handleEvents() {
    const s = game.s, rt = game.rt;
    for (const e of rt.events) {
      S.onEvent(s, rt, e);
      // 번 돈은 동전이 되어 위 돈 칸으로 (그냥 둘 땐 하나, 손으로 건네면 둘, 큰돈은 우르르). 소리는 동전이 닿을 때
      if (e.type === 'coin') UI.coinFly(e.amount, { lx: e.x, ly: 108 }, { n: e.spHit ? 9 : e.gold ? 8 : e.jack ? 3 : e.manual ? 2 : 1, big: !!(e.spHit || e.gold) });
      else if (e.type === 'brave') { const a = S.catPos(s, 'kongi'); UI.coinFly(e.money, a ? { lx: a.x, ly: a.y + 10 } : null, { n: 7, big: true }); setTimeout(() => UI.cvFly(e.hearts), 350); }
      // 작은 하트: 콩이가 주문대에서 손님을 맞으면 조각이 용기 칸으로, 조각이 모여 한 칸이 되면 큰 하트
      if (e.type === 'cvMini') UI.cvFly(1, true);
      if (e.type === 'cvBit') { AU.fx('pop'); UI.cvFly(e.n); }
      // 누를 때마다 북적 게이지로 하트·반짝이가 쏙
      if (e.type === 'tapBake') { const p = S.moldPos(s, e.i); UI.buzzFly(p.x + 4.5, p.y); }
      else if (e.type === 'tapServe') UI.buzzFly(e.x, 112);
      else if (e.type === 'bake') { if (Math.random() < 0.25) AU.fx('bake'); }
      else if (e.type === 'sad') AU.fx('sad');
      else if (e.type === 'gift') AU.fx('gift'); // 토스트는 목표 달성·이야기·용기 단계만 (기념품은 도감에서)
      else if (e.type === 'letter') { AU.fx('letter'); UI.toast('편지가 왔어요! 이야기책에서 읽어 보세요.', 'letter'); }
      else if (e.type === 'stage') {
        AU.fx('stage');
        if (e.newStage && e.stage === 1) { s.story.kongiTalk = 'courage1'; UI.toast('콩이가 할 말이 있대요! 콩이를 눌러 보세요.', 'star'); UI.dirty = true; } // 콩이가 처음으로 "어서 오세요"를 끝까지 말하는 장면 (누르면)
        else if (e.lv !== 5) UI.toast(`${D.COURAGE_NAMES[e.lv]}! 콩이 손님 ×${G.kongiTip(s)}`, 'star');
      }
      else if (e.type === 'ready') { UI.toast('콩이가 무언가 결심한 것 같아요…'); S.say('kongi', '(…다음엔 나 혼자 해 볼까.)', 4.5, 3); }
      else if (e.type === 'secret') { AU.fx('secret'); s.tut.newSecret = true; UI.toast(`비밀을 찾았어요! 「${D.SECRETS[e.key].title}」 (${e.part}/3)`, 'secret'); }
      else if (e.type === 'notebook') { AU.fx('ui'); }
      else if (e.type === 'haruFront') { pending = { kind: 'visit' }; AU.fx('haru'); }
      else if (e.type === 'heart') UI.flyHeart(e.cat);
      else if (e.type === 'combo') comboQ.push(e.id); // 창이 없을 때 발견 카드
      else if (e.type === 'goldfish') AU.fx('unlock');
      else if (e.type === 'concert') { AU.fx('rush'); S.say('nabi', '♪ 붕어빵 사세요~ ♪', 4, 3); }
      else if (e.type === 'cheer') { AU.fx('stage'); if (UI.hintAt === 'kongi') { UI.hint(null); s.tut.cheerDone = true; } }
      else if (e.type === 'fever') { AU.fx('rush'); if (UI.hintAt === 'cats') UI.hint(null); }
      else if (e.type === 'chalAsk') { AU.fx('meow'); if (!s.tut.braveDone && !UI.hintFor && !ST.playing) UI.hint('kongi', '콩이가 용기를 내 보고 싶대요! 콩이를 눌러 줘요'); }
      else if (e.type === 'chalGo') { if (!s.tut.braveDone && !ST.playing) UI.hint('kongi', '콩이를 우다다 눌러 응원해요!'); }
      else if (e.type === 'brave') { AU.fx('stage'); if (UI.hintAt === 'kongi') UI.hint(null); s.tut.braveDone = true; s.tut.cheerDone = true; UI.dirty = true; game.save(); }
      else if (e.type === 'braveFail') { if (UI.hintAt === 'kongi') UI.hint(null); S.say('kongi', '…다, 다음엔 꼭!', 2.2, 3); }
      else if (e.type === 'full' ) { /* 없음 */ }
    }
    rt.events.length = 0;
    for (const c of D.CUSTOMERS) {
      const n = s.dex[c.id] || 0, p = dexPrev[c.id] || 0;
      if (n === p) continue;
      if (p === 0 && n > 0) AU.fx('dex'); // 새 손님·단골은 토스트 없이 이야기책 빨간 점으로
      dexPrev[c.id] = n;
    }
  }
  const comboQ = [];
  function checkPending() {
    if (comboQ.length && !ST.playing && !UI.modalOpen() && !S.fx.reveal) { AU.fx('secret'); UI.revealCombo(comboQ.shift()); game.save(); return; }
    if (!pending || ST.playing || UI.modalOpen()) return;
    const p = pending; pending = null;
    if (p.kind === 'visit') playVisit();
  }
  // 콩이가 할 말이 있을 때 콩이(또는 목표 카드)를 누르면 장면을 봐요
  game.kongiTalk = async function () {
    const s = game.s, k = G.kongiTalk(s);
    if (!k || ST.playing || UI.modalOpen()) return false;
    AU.fx('ui');
    if (k === 'courage1') { s.story.kongiTalk = null; await courage1(); }
    else if (k === 'crisis') await crisis();
    UI.dirty = true;
    return true;
  };
  async function courage1() {
    const s = game.s;
    await ST.play(D.COURAGE1_SCENE, { title: '떨리는 콩이' });
    UI.toast(`떨리는 콩이! 콩이 손님은 붕어빵 값 ×${G.kongiTip(s)}`, 'star');
    UI.dirty = true; game.save();
  }
  // 기다리던 하루를 맞이해요: 하루가 줄로 들어오고, 1장 이야기면 콩이가 어떻게 할지 골라요
  let greeting = false;
  game.greetHaru = async function () {
    const s = game.s, rt = game.rt;
    if (greeting || ST.playing || UI.modalOpen() || !G.haruWaiting(rt)) return false;
    greeting = true;
    AU.fx('ui'); G.greetHaru(rt); UI.dirty = true;
    const nv = G.nextVisit(s);
    try { if (nv && nv.visit) await playHaruCome(); } finally { greeting = false; }
    return true;
  };
  // 하루가 골목 끝에서 다가와요: 숨기 / 자리 바꾸기 / 고개 내밀기
  async function playHaruCome() {
    const s = game.s, rt = game.rt, H = D.HARU_COME;
    UI.hint(null);
    rt.haruChoice = null; rt.haruSwap = null;
    const nameJ = (n, a, b) => n + NG.josa(n, a, b);
    const ans = await ST.play([{ who: 'narr', text: H.ask, key: 'how', choices: H.choices }], {
      title: '하루가 와요',
      onChoice: (k, id) => {
        rt.haruChoice = id;
        if (id === 'swap') {
          // 콩이가 주문대에 있으면 굽는 자리의 고양이와 바꿔요 (끝나면 제자리로)
          const side = ['left', 'right'].find((p) => s.pos[p] && s.pos[p] !== 'kongi');
          let cat = s.pos.counter !== 'kongi' ? s.pos.counter : side ? s.pos[side] : null;
          if (s.pos.counter === 'kongi' && cat) { rt.haruSwap = JSON.stringify(s.pos); G.setPos(s, rt, 'counter', cat); }
          const nm = cat ? D.CATS[cat].name : '치즈';
          S.hold = 'shy';
          return H.swap.map((l) => Object.assign({}, l, { text: l.text.replace('{cat}{와}', nameJ(nm, '과', '와')).replace('{cat}{가}', nameJ(nm, '이', '가')) }));
        }
        S.hold = id === 'peek' ? 'peek' : 'hide';
        return H[id];
      },
    });
    if (!ans.how) { rt.haruChoice = 'hide'; S.hold = 'hide'; } // 건너뛰면 숨어요
    game.save();
  }
  const KONGI_REPLY = ['응. 또 와.', '슈크림 두 개, 여기.', '(꼬리를 살랑살랑)', '오늘도 와 줘서 고마워.', '자전거 잘 타?'];
  async function playVisit() {
    const s = game.s, rt = game.rt;
    UI.hint(null);
    const nv = G.nextVisit(s);
    if (nv && nv.visit) {
      const v = nv.visit, n = s.story.visit + 1, H = D.HARU_COME, choice = rt.haruChoice;
      // 고개를 내밀었으면 들킬 뻔한 장면부터. 이야기가 끝나면 하루 주문을 직접 골라 건네요
      const ord = G.haruOrder(s, v), mn = D.MENUS.find((m) => m.id === ord.menu).name, KN = ['', '한', '두', '세'];
      const owned = D.MENUS.filter((m) => s.menus.includes(m.id));
      // 생일 (v10): 하루가 간 뒤 그날 밤. 자전거가 다 됐는지에 따라 (ready / late)
      const night = v.ready ? (s.bike >= D.BIKE_PARTS.length ? v.ready : v.late) : [];
      const lines = (choice === 'peek' ? H.near : []).concat(v.lines, [
        { who: 'haru', text: `${mn} 붕어빵 ${KN[ord.n]} 개 주세요!`, key: 'menu', choices: owned.map((m) => ({ id: m.id, text: `${m.name} 붕어빵` })) },
      ], night);
      let served = false;
      await ST.play(lines, {
        title: `${n}. ${v.title}`, noSkip: true,
        onChoice: (k, id, a) => {
          if (k === 'menu') return [{ who: 'narr', text: '몇 개 건넬까요?', key: 'n', choices: [1, 2, 3].map((q) => ({ id: String(q), text: `${q}개` })) }];
          const ok = a.menu === ord.menu && Number(id) === ord.n;
          const money = G.haruServe(s, rt, ok); served = true; AU.fx(ok ? 'stage' : 'coin');
          return ok
            ? [{ who: 'haru', text: '와, 딱 맞아요! 고마워요!' }, { who: 'narr', text: `하루가 활짝 웃었어요. (+${NG.fmt(money)})` }]
            : [{ who: 'haru', text: '어? 이것도 맛있겠다! 고마워요!' }, { who: 'narr', text: `하루는 웃으며 받아 갔어요. (+${NG.fmt(money)}) 하루가 좋아하는 건 ${mn} ${KN[ord.n]} 개예요.` }];
        },
      });
      if (!served) G.haruServe(s, rt, true); // 건너뛰었으면 맞게 건넨 걸로
      if (choice === 'peek') G.haruPeek(s, rt);
      G.finishVisit(s, rt);
      endHaru();
      game.save();
      if (v.after === 'tipCounter') counterTip();
      const next = G.nextVisit(s);
      if (G.canBuyBike(s)) { await game.buyBike(); return; } // 생일날 자전거가 다 됐으면 바로 엔딩
      if (next && next.visit) UI.toast(`다음 이야기 「${next.visit.title}」${next.met ? ` · ${NG.fmtTime((next.readyAt - NG.now()) / 1000)} 뒤` : ''}`, 'book');
      else if (!s.story.chapterDone) UI.toast('하루 친구들이 붕어빵을 사러 와요! 자전거를 마저 만들어요', 'bike');
    } else if (nv && nv.daily) {
      const line = D.HARU_DAILY[Math.floor(Math.random() * D.HARU_DAILY.length)];
      await ST.play([{ who: 'haru', text: line }, { who: 'kongi', text: KONGI_REPLY[Math.floor(Math.random() * KONGI_REPLY.length)], act: 'up' }], { title: '하루가 놀러 왔어요' });
      G.finishVisit(s, rt);
      const gift = Math.max(3000, Math.round((G.incomePerMin(s) * 10) / 100) * 100);
      s.money += gift; UI.toast(`하루가 붕어빵값을 두둑이 내고 갔어요 +${NG.fmt(gift)}`, 'heart');
      UI.coinFly(gift, { lx: 120, ly: 112 }, { n: 6, big: true });
      game.save();
    } else G.finishVisit(s, rt);
  }
  // 하루가 가면: 바꾼 자리를 되돌리고 콩이도 다시 나와요
  function endHaru() {
    const s = game.s, rt = game.rt;
    if (rt.haruSwap) { const p = JSON.parse(rt.haruSwap); if (Object.values(p).every((c) => !c || G.hired(s, c))) { s.pos = p; G.resetCounters(rt); } }
    rt.haruSwap = null; rt.haruChoice = null; S.hold = null;
  }
  function counterTip() {
    const s = game.s;
    if (s.pos.counter === 'kongi') return;
    UI.modal(`<h2>콩이를 주문대에 세워 볼까요?</h2>
      <div class="dx-big"><img src="${NG.ART.catIcon('kongi')}" alt=""></div>
      <p>콩이는 손님 앞에만 서면 얼굴이 빨개져서 말을 더듬어요. 그래도 손님을 만날수록 조금씩 용기가 생겨요.</p>
      <p>콩이가 <b>주문대</b>에서 받은 손님은 붕어빵 값을 <b>${G.kongiTip(s)}배</b> 내요. 서툰 인사가 귀엽대요.</p>
      <p>손님을 만날수록 용기가 쌓이고, 얼어붙었을 때 <b>톡</b> 응원해 주면 그 손님은 값을 1.5배 내요.</p>
      <button class="btn wide hot" data-close data-act-g="go">콩이를 주문대로</button>`, { onAct: (a) => a === 'go' && UI.act('kongiCounter') });
  }

  // ── 단추가 부르는 일 ─────────────────────────
  // 고용: 고양이마다 짧은 장면 (고용이 끝난 뒤에 틀어요. 건너뛰거나 새로고침해도 고용은 그대로, 다시 안 틀어요)
  const HIRE_TITLE = {}; for (const id of D.HIRE_ORDER) HIRE_TITLE[id] = D.CATS[id].name + NG.josa(D.CATS[id].name, '이', '가') + ' 온 날';
  const HIRE_TOAST = {
    cheese: '치즈를 고용했어요! 치즈가 주문을 받고, 콩이는 굽기만 해요',
    mochi: '모찌를 고용했어요! 굽는 손이 늘어 틀을 더 놓을 수 있어요',
  };
  game.hire = async function (id) {
    const s = game.s;
    if (!G.hire(s, game.rt, id)) return false;
    AU.fx('unlock'); UI.hint(null); UI.dirty = true; game.save();
    if (D.HIRE_SCENES[id]) await ST.play(D.HIRE_SCENES[id], { title: HIRE_TITLE[id] });
    const c = D.CATS[id];
    UI.toast(HIRE_TOAST[id] || `${c.name}${NG.josa(c.name, '을', '를')} 고용했어요! ${c.about}`, 'star');
    UI.dirty = true; game.save();
    return true;
  };
  // 가게 넓히기: 고용한 고양이들이 한마디씩 하는 짧은 장면
  function stageLines(st, all) {
    const sc = D.SHOP_SCENES[st.id]; if (!sc) return null;
    const out = [{ who: 'narr', text: sc.narr }];
    for (const id of ['kongi'].concat(D.HIRE_ORDER)) if ((all || G.hired(game.s, id)) && sc.lines[id]) out.push({ who: id, text: sc.lines[id] });
    return out;
  }
  game.buyStage = async function () {
    const s = game.s, from = s.shop || 0;
    if (!G.buyStage(s, game.rt)) return false;
    const st = G.stage(s);
    AU.fx('unlock'); UI.hint(null); UI.dirty = true; game.save();
    // 옛 가게에 공사 먼지 → 번쩍 새 가게 (그다음 고양이 한마디)
    setTimeout(() => AU.fx('stage'), 1400);
    await S.revealStage(from, st.name);
    const L = stageLines(st);
    if (L) await ST.play(L, { title: st.name });
    // 가게 특기 셋 중 하나 고르기
    const pk = await UI.pickPerk(G.perkChoices());
    if (pk) { G.takePerk(s, pk); AU.fx('stage'); }
    const nh = G.nextHire(s);
    UI.toast(`${st.name}${NG.josa(st.name, '이', '가')} 됐어요! 고양이 자리 ${st.seats}개${nh && G.hireRoom(s) ? ` · 이제 ${D.CATS[nh].name}${NG.josa(D.CATS[nh].name, '을', '를')} 고용할 수 있어요` : ''}`, 'star');
    UI.dirty = true; game.save();
    return true;
  };
  // 자전거 부품: 리어카 옆 자전거가 하나씩 조립돼요
  game.buyPart = function () {
    const s = game.s, p = G.nextPart(s);
    if (!G.buyPart(s)) return false;
    AU.fx('unlock'); S.big(`자전거 ${p.name}!`, '#f07a6a');
    const n = D.BIKE_PARTS.length;
    UI.toast(s.bike >= n ? (G.canBuyBike(s) ? '빨간 자전거 완성! 하루에게 선물하러 가요' : `빨간 자전거 완성! 하루 생일(${UI.dday(s)})에 선물해요`) : `자전거 ${p.name}${NG.josa(p.name, '을', '를')} 샀어요 (${s.bike}/${n}) · 리어카 옆에서 조립 중`, 'bike');
    UI.dirty = true; game.save();
    return true;
  };
  game.rush = async function () {
    const s = game.s, now = NG.now();
    if (s.rush.until > now) return;
    let ok = false;
    if (s.rush.coupons > 0) ok = G.startRush(s, true);
    else {
      if (s.rush.cdUntil > now) return;
      const seen = s.iap.adFree || (await PF.rewarded('3분 동안 손님 2배'));
      if (seen) ok = G.startRush(s, false);
    }
    if (ok) { AU.fx('rush'); game.save(); }
  };
  game.callHaru = async function () {
    const s = game.s;
    if (!G.canCallHaru(s)) return;
    const ok = s.iap.adFree || (await PF.rewarded('하루 1시간 빨리 부르기'));
    if (ok && G.callHaru(s)) { AU.fx('haru'); UI.toast('하루가 1시간 빨리 와요!', 'clock'); game.save(); }
  };
  const TEASE2 = [
    { panel: 'tease2', who: 'narr', text: '봄이 오면, 모찌는 밤마다 어딘가로 사라져요.' },
    { panel: 'tease2', who: 'mochi', text: '(…아무한테도 말하면 안 돼.)' },
    { panel: 'tease2', who: 'narr', text: '2장 · 봄 「모찌의 그림」. 준비 중이에요.' },
  ];
  // 엔딩: 생일날 맞췄으면 한 장면 더, 늦었으면 앞 두 줄이 「늦은 생일 선물」로
  function finaleLines(s) {
    const F = D.FINALE;
    return s.story.late ? D.FINALE_LATE.concat(F.slice(D.FINALE_LATE.length)) : F.slice(0, -1).concat([D.FINALE_ONTIME, F[F.length - 1]]);
  }
  game.buyBike = async function () {
    const s = game.s;
    if (!G.canBuyBike(s)) return;
    G.buyBike(s); game.save(); AU.fx('unlock');
    await ST.play(finaleLines(s), { music: 'finale', title: s.story.late ? '늦은 생일 선물' : '빨간 자전거', noSkip: true });
    await ST.play(TEASE2, { title: '다음 이야기' });
    UI.toast('하루에게서 편지가 왔어요!', 'letter');
    UI.dirty = true; game.save();
  };
  // 뒷이야기: 지금 가게 장면 그대로 (고용한 고양이가 다 보여요). 손님 이야기는 그 손님이 주문대 앞에 서요
  function sideLines(x) {
    if (!x.need.cust) return x.lines;
    return [Object.assign({ stage: { cust: { type: x.need.cust } } }, x.lines[0])].concat(x.lines.slice(1));
  }
  // 오늘의 이야기 (뒷이야기) 보기: 그날이 되면 돈 없이 열려요
  game.openSide = function (id) {
    if (!G.openSide(game.s, id)) return false;
    AU.fx('unlock'); UI.dirty = true; game.save();
    game.replay('side_' + id);
    return true;
  };
  game.buySide = game.openSide;
  game.replay = function (id) {
    if (id === 'prologue') return ST.play(D.PROLOGUE, { title: '프롤로그' });
    if (id === 'first' || id === 'hire_cheese') return ST.play(D.HIRE_SCENES.cheese, { title: HIRE_TITLE.cheese });
    if (id.startsWith('hire_') && D.HIRE_SCENES[id.slice(5)]) return ST.play(D.HIRE_SCENES[id.slice(5)], { title: HIRE_TITLE[id.slice(5)] });
    if (id === 'finale') return ST.play(finaleLines(game.s), { music: 'finale', title: game.s.story.late ? '늦은 생일 선물' : '빨간 자전거' });
    const st = D.SHOP_STAGES.find((x) => 'stage_' + x.id === id);
    if (st) return ST.play(stageLines(st), { title: st.name });
    if (id === 'tease2') return ST.play(TEASE2, { title: '다음 이야기' });
    const sd = D.SIDE.find((x) => 'side_' + x.id === id);
    if (sd) return ST.play(sideLines(sd), { title: sd.title });
    const v = D.VISITS.find((x) => x.id === id);
    if (v) return ST.play(v.lines, { title: v.title });
  };
  // 산 것 주기
  game.grant = function (id, silent) {
    const s = game.s, p = D.PRODUCTS.find((x) => x.id === id);
    if (!p) return;
    const own = (c) => { if (!s.cos.owned.includes(c)) s.cos.owned.push(c); };
    if (id === 'remove_ads') s.iap.adFree = true;
    if (id === 'supporter') { s.iap.adFree = true; s.iap.supporter = true; own('scarf'); own('goldsign'); s.cos.equip.sign = 'goldsign'; }
    if (p.cosmetic) {
      own(p.cosmetic);
      const c = D.COSMETICS[p.cosmetic];
      const slot = c.cat || (c.theme ? 'theme' : 'sign');
      s.cos.equip[slot] = p.cosmetic;
    }
    if (id === 'tip') { s.iap.tips++; if (s.letters.dev) s.letters.dev.read = false; else G.giveLetter(s, game.rt, 'dev'); }
    if (id === 'lucky') s.iap.lucky = true;
    // 냥 꾸러미: 산 그때 가게 수입으로 계산 (첫 장사 꾸러미는 다시 받기를 해도 한 번만)
    let got = 0;
    if (p.pack && !(id === 'starter' && s.iap.starter)) {
      got = G.packAmount(s, id); s.money += got; s.iap.packs++;
      if (id === 'starter') { s.iap.starter = true; s.rush.coupons += D.PACKS.starter.coupons; }
      S.packRain && S.packRain(got);
    }
    if (!silent) {
      AU.fx('unlock');
      const msg = id === 'tip' ? '고마워요! 만든 사람이 편지를 보냈어요.' : got ? `+${NG.fmt(got)} 받았어요! 고마워요.` : id === 'lucky' ? '복고양이가 왔어요! 이제 번 돈이 2배예요.' : '고마워요! 바로 쓸 수 있어요.';
      UI.toast(msg, got ? 'coin' : 'heart');
    }
    UI.dirty = true; game.save();
  };

  // ── 누르기 ─────────────────────────────
  function setupInput() {
    const cv = document.getElementById('cv');
    cv.addEventListener('pointerdown', (e) => {
      if (!running || ST.playing) return;
      AU.unlock();
      const s = game.s, rt = game.rt;
      const pt = S.toLogical(e.clientX, e.clientY);
      // 톡톡 하다 뜬 확대 풍선을 눌러도 그 틀을 누른 걸로 (고양이 머리 위라 쓰다듬기로 잘못 가지 않게)
      const zi = S.zoomAt(s, rt, pt);
      if (zi >= 0) { bake(zi); return; }
      // 용기 도전: "해 볼래…!" 콩이를 누르면 시작, 도전 중엔 콩이를 누를수록 응원 (머리 위 풍선까지)
      if (G.chalOn(rt)) {
        const a = S.catPos(s, 'kongi');
        if (a && Math.abs(pt.x - a.x) <= 22 && pt.y >= a.y - 28 && pt.y <= a.y + 32) {
          if (rt.chal.phase === 'ask') { G.chalStart(s, rt); AU.fx('meow'); } else { G.chalTap(s, rt); AU.fx('tapCoin', rt.chal ? rt.chal.have : 12); }
          return;
        }
      }
      // 할 말이 있는 콩이 (머리 위 풍선까지) 누르면 장면
      if (G.kongiTalk(s)) {
        const a = S.catPos(s, 'kongi');
        if (a && Math.abs(pt.x - a.x) <= 20 && pt.y >= a.y - 24 && pt.y <= a.y + 30) { game.kongiTalk(); return; }
      }
      // 골목 끝에서 기다리는 하루를 누르면 맞이하기
      const hw = G.haruWaiting(rt);
      if (hw && Math.abs(pt.x - hw.x) <= 13 && pt.y >= 92 && pt.y <= 148) { game.greetHaru(); return; }
      // 요구 말풍선은 말풍선을 눌러야만 들어줘요 (뜬 지 0.8초 안엔 무시: 연타하다 모르고 눌리지 않게)
      if (rt.want) {
        const a = S.catPos(s, rt.want.cat);
        if (a && Math.abs(pt.x - a.x) <= 20 && pt.y >= a.y - 20 && pt.y <= a.y) {
          const cat = rt.want.cat, r = G.tapWant(s, rt);
          if (r) { S.wantPop(cat); S.pet(s, cat, r); AU.fx('pop'); AU.fx('unlock'); UI.coinFly(r.money, { lx: a.x, ly: a.y }, { n: 4 }); UI.dirty = true; game.save(); }
          return;
        }
      }
      const h = S.hit(s, rt, pt);
      if (!h) return;
      if (h.kind === 'mold') bake(h.i);
      // 주문대 고양이 = 바로 건네기, 굽는 고양이 = 그 틀 바로 굽기 (고양이 몸을 누르는 건 언제나 일)
      else if (h.kind === 'cat' && s.pos.counter === h.id) serve();
      else if (h.kind === 'cat' && G.isBaker(s, h.id)) {
        if (h.id === 'mochi' && rt.cats.mochi.asleep) { rt.cats.mochi.asleep = false; rt.cats.mochi.t = 0; S.pet(s, 'mochi', { text: '모찌가 깼어요!', good: 1 }); }
        const i = G.moldOf(s, rt, h.id); if (i >= 0) bake(i);
      } else if (h.kind === 'cat') {
        const r = G.petCat(s, rt, h.id); S.pet(s, h.id, r); AU.fx('meow');
        if (r && r.good) AU.fx('ui');
        else {
          const ct = D.COS_TALK[s.cos.equip[h.id]];
          if (ct && Math.random() < 0.5) S.say(h.id, ct.pet[Math.floor(Math.random() * ct.pet.length)], 2.6);
          else if (Math.random() < 0.45 && NG.TALK) S.say(h.id, NG.TALK.idle(h.id, s, rt), 2.6);
          else if (Math.random() < 0.35 && D.THOUGHTS[h.id]) { const th = D.THOUGHTS[h.id]; S.say(h.id, th[Math.floor(Math.random() * th.length)], 2.6); }
        }
      } else if (h.kind === 'notebook') {
        G.tapNotebook(s, rt);
      } else if (h.kind === 'cust') {
        const c = h.c, def = D.CUSTOMERS.find((x) => x.id === c.type), n = s.dex[c.type] || 0;
        S.talk(c.id, n ? `${def.name}: ${def.lines[n >= D.REGULAR_AT ? 1 : 0]}` : '처음 보는 손님이에요', 2.8);
        AU.fx('ui');
      } else if (h.kind === 'case') serve(h.lane);
    });
  }

  // 굽기·건네기 (누른 손의 소리·도움말)
  function bake(i) {
    const s = game.s, n = G.tapBake(s, game.rt, i);
    if (n) { AU.fx('sizzle'); s.tut.taps = (s.tut.taps || 0) + 1; } else AU.fx('ui');
    if (NG.TALK) { const bk = G.bakers(s); NG.TALK.onTap(s, game.rt, bk.length ? s.pos[bk[i % bk.length]] : null); }
  }
  function serve(lane) {
    const s = game.s, r = G.tapServe(s, game.rt, lane);
    if (NG.TALK && r.ok) NG.TALK.onTap(s, game.rt, s.pos.counter);
    // 소리는 장면(tapServe 이벤트)에서 콤보에 맞춰 내요. 손님을 부른 것도 헛손질이 아니에요
    if (r.ok) s.tut.serves = (s.tut.serves || 0) + 1;
    else if (r.why === 'call' || r.why === 'pull') AU.fx('meow');
    else AU.fx('ui');
  }

  // ── 처음 하는 사람 도움말 ─────────────────────
  function tutorial() {
    const s = game.s;
    if (UI.hintFor === '틀을 톡톡 누르면 바로 구워져요' && (s.tut.taps || 0) >= 3) { UI.hint(null); s.tut.tapDone = true; }
    // 다음: 주문대 고양이를 누르면 바로 건네요 (손님이 기다리고 붕어빵이 있을 때 한 번)
    const ctr = game.rt.counter;
    if (s.tut.tapDone && !s.tut.serveTip && !UI.hintFor && !ST.playing && ctr.cust && !ctr.cust.haru && G.availFor(s, ctr.cust) >= ctr.cust.want - ctr.cust.got) { s.tut.serveTip = (s.tut.serves || 0) + 2; UI.hint('counter', '주문대 고양이나 진열장을 누르면 손님에게 바로 건네요'); }
    if (UI.hintAt === 'counter' && (s.tut.serves || 0) >= s.tut.serveTip) UI.hint(null);
    // 치즈를 고용할 돈이 모이면 아래 목록을 가리켜요. 고용한 뒤엔 불 세기
    if (s.tut.tapDone && !s.tut.hireTip && G.canHire(s, 'cheese') && !UI.hintFor) { s.tut.hireTip = 1; UI.hint('panel', '돈이 모였어요! 아래에서 치즈를 고용해 보세요'); }
    if (!s.tut.buyDone && Object.keys(D.UPGRADES).some((id) => s.lv[id] > 0)) { s.tut.buyDone = true; if (UI.hintAt === 'panel') UI.hint(null); }
    if (s.tut.tapDone && G.hired(s, 'cheese') && !s.tut.buyDone && s.money >= G.upCost(s, 'heat') && !UI.hintFor) UI.hint('panel', '돈이 모였어요! 아래에서 불 세기를 올려 보세요');
    if (!s.tut.bookTip && Object.keys(s.letters).length) { s.tut.bookTip = true; }
    // 가게 목표가 쓰다듬기일 때: 고양이 아래 손가락 (세 번 쓰다듬으면 사라져요)
    const mi = G.mission(s);
    if (mi && !mi.done && mi.m.tip === 'cats' && !s.tut.petTip && !UI.hintFor && s.tut.buyDone) { s.tut.petTip = s.stats.pets + 3; UI.hint('cats', '고양이를 톡톡 쓰다듬으면 하트가 모여요'); }
    if (UI.hintAt === 'cats' && s.tut.petTip && s.stats.pets >= s.tut.petTip) UI.hint(null);
    if (UI.hintAt === 'kongi' && !G.canCheer(s, game.rt)) UI.hint(null);
  }

  // ── 앱을 껐다 켤 때 ─────────────────────────
  function onVisibility() {
    if (document.hidden) {
      if (running) game.save();
      AU.suspend(); scheduleNotes();
    } else {
      AU.resume(); PF.cancelAll();
      if (!running) return;
      const away = (NG.now() - game.s.lastSeen) / 1000;
      if (away > 60 && !ST.playing) { running = false; welcomeBack(away).then(() => { running = true; }); }
    }
  }
  function scheduleNotes() {
    const s = game.s;
    if (!PF.native || s.settings.notify === false || !s.story.prologue) return;
    const list = [];
    const nv = G.nextVisit(s), now = NG.now();
    // 새 날에 오는 하루는 새벽에 울리지 않게 아침 9시쯤 (한국 시각)
    const kHour = (t) => new Date(t + 9 * 3600000).getUTCHours();
    const noteAt = (t) => (kHour(t) < 9 ? t + (9 - kHour(t)) * 3600000 : t);
    if (nv && nv.met && nv.readyAt > now) list.push({ id: 1, at: noteAt(nv.readyAt), title: '하루가 리어카 앞에 왔어요', body: nv.visit ? `「${nv.visit.title}」 이야기가 기다려요.` : '콩이가 하루를 기다리고 있어요.' });
    list.push({ id: 2, at: now + G.derived(s).offlineMaxH * 3600000, title: '가게가 꽉 찼어요', body: '고양이들이 번 돈을 받으러 와 주세요.' });
    // 하루 생일이 사흘 안으로 다가오면 다음 날 아침 9시에 (2026-12-10)
    const dl = G.daysLeft(s) - 1, np = G.nextPart(s);
    if (!s.story.chapterDone && dl >= 0 && dl <= 3) {
      const bike = np ? `자전거 ${s.bike}/${D.BIKE_PARTS.length} · 다음: ${np.name}` : '자전거가 다 됐어요! 선물하러 가요';
      list.push({ id: 3, at: noteAt(G.dayStartAt(G.dayNum(now) + 1)), title: dl ? `하루 생일까지 ${dl}일` : '오늘은 하루 생일이에요!', body: bike });
    }
    PF.schedule(list);
  }
  function onBack() {
    if (ST.playing) return;
    if (UI.closeTop()) return;
    if (backArmed) { game.save(); PF.exit(); return; }
    backArmed = true; UI.toast('한 번 더 누르면 나가요'); setTimeout(() => (backArmed = false), 2000);
  }

  // ── 시험용 (?dev) ─────────────────────────────
  function devTools() {
    NG.dev = {
      money(n) { game.s.money += n; },
      skip() { game.s.story.lastVisitAt -= 24 * 3600 * 1000; game.s.story.startDay--; UI.dirty = true; }, // 하루 넘기기
      visit(n) { game.s.story.visit = n; game.s.story.seen = D.VISITS.slice(0, n).map((v) => v.id); },
      start() { running = true; game.s.story.prologue = true; document.getElementById('title').hidden = true; AU.play('shop'); },
      hire(id) { const s = game.s; s.money += D.CATS[id].cost; return G.hire(s, game.rt, id); },
      hireAll() { for (const id of D.HIRE_ORDER) if (G.hireRoom(game.s)) NG.dev.hire(id); UI.dirty = true; },
      stage(n) { game.s.shop = NG.clamp(n, 0, D.SHOP_STAGES.length - 1); UI.dirty = true; },
      parts(n) { game.s.bike = NG.clamp(n, 0, D.BIKE_PARTS.length); UI.dirty = true; },
      away(sec) { game.s.lastSeen -= sec * 1000; return welcomeBack(sec); },
      game,
    };
  }

  boot();
})();
