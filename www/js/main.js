// 게임 흐름: 저장·불러오기, 매 순간 돌리기, 비운 동안 계산, 하루 방문 이야기, 고비 장면, 엔딩, 알림
(function () {
  const D = NG.DATA, G = NG.G, S = NG.SCENE, AU = NG.AUDIO, UI = NG.UI, ST = NG.STORY, PF = NG.PLATFORM;
  const q = new URLSearchParams(location.search);
  const DEV = q.has('dev');
  const game = (NG.game = { s: null, rt: null });
  let running = false, pending = null, dexPrev = {}, backArmed = false, saveT = 0, todT = 0;

  // ── 저장 ─────────────────────────────
  function load() {
    try { const raw = localStorage.getItem(D.SAVE_KEY); if (raw) return fill(G.newState(), JSON.parse(raw)); } catch (e) { console.warn('불러오기 실패', e); }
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
    await ST.play(D.PROLOGUE, { title: '프롤로그' });
    await ST.play(D.FIRST_SHIFT, { title: '첫 장사 날' });
    s.story.prologue = true; s.story.lastVisitAt = NG.now(); s.story.haruDailyAt = NG.now(); s.lastSeen = NG.now();
    G.refreshDaily(s); s.attend.pending = 0; // 첫날 출석은 바로 줘요
    s.money += 300;
    game.save();
    UI.hint('molds', '틀을 톡톡 누르면 더 빨리 구워져요');
  }
  async function welcomeBack(away) {
    const s = game.s;
    if (away > 60) {
      const r = G.offline(s, away);
      game.rt = G.newRuntime(s);
      snapDex();
      if (r.money > 0) await new Promise((res) => UI.returnCard(r, res));
    }
    if (G.crisisDue(s, away)) await crisis();
    G.refreshDaily(s);
    if (s.attend.pending) await attendPopup();
    game.save();
  }
  async function crisis() {
    const s = game.s;
    G.setPos(s, game.rt, 'counter', 'kongi');
    await ST.play(D.CRISIS, { title: '콩이 혼자 주문 받던 날' });
    G.passCrisis(s); AU.fx('stage');
    UI.toast('콩이 용기 2단계! 혼자 주문 받기 · 단골 기억하기', 'star');
    game.save();
  }
  function attendPopup() {
    return new Promise((res) => {
      const s = game.s, day = s.attend.pending, r = D.ATTEND[day - 1];
      const el = UI.modal(`<h2>출석 ${day}일째</h2><p>${UI.esc(r.text)}</p><p class="muted">7일 동안 오면 콩이 방울 목걸이를 받아요.</p><button class="btn wide hot" data-act-g="get">받기</button>`, {
        noBackdrop: true, noX: true, onClose: res,
        onAct: () => { const g = G.claimAttend(s); if (g) { AU.fx('gift'); UI.toast(g.r.type === 'money' ? `+${NG.fmt(g.amount)}` : g.r.type === 'rush' ? `손님 몰려오기 쿠폰 ${g.r.n}장!` : '콩이 방울 목걸이를 받았어요!'); } game.save(); UI.close(el); },
      });
    });
  }

  // ── 매 순간 ─────────────────────────────
  let last = performance.now(), T = 0;
  function frame(now) {
    let dt = (now - last) / 1000; last = now;
    if (dt > 0.5) dt = 0.016; // 잠깐 멈췄다 온 건 따로 계산해요
    dt = Math.min(dt, 0.1);
    T += dt;
    const s = game.s, rt = game.rt;
    if (running) {
      G.step(s, rt, dt);
      if (!pending && !ST.playing) G.trySpawnHaru(s, rt);
      handleEvents();
      checkPending();
      tutorial();
      saveT += dt; if (saveT > 5) { saveT = 0; game.save(); }
    } else rt.events.length = 0;
    todT += dt; if (todT > 30) { todT = 0; updateTod(); }
    ST.tick(dt);
    S.frame(s, rt, T, dt);
    UI.tick(dt);
    requestAnimationFrame(frame);
  }
  function snapDex() { dexPrev = Object.assign({}, game.s.dex); }
  function handleEvents() {
    const s = game.s, rt = game.rt;
    for (const e of rt.events) {
      S.onEvent(s, rt, e);
      if (e.type === 'coin') AU.fx('coin');
      else if (e.type === 'bake') { if (Math.random() < 0.25) AU.fx('bake'); }
      else if (e.type === 'sad') AU.fx('sad');
      else if (e.type === 'gift') { const c = D.CUSTOMERS.find((x) => x.id === e.cust); AU.fx('gift'); UI.toast(`${c.name} 손님이 ${c.gift}${NG.josa(c.gift, '을', '를')} 두고 갔어요! (붕어빵 값 +1%)`, 'gift'); }
      else if (e.type === 'letter') { AU.fx('letter'); UI.toast('편지가 왔어요! 이야기책에서 읽어 보세요.', 'letter'); }
      else if (e.type === 'stage') { AU.fx('stage'); UI.toast(e.stage === 1 ? '콩이가 용기를 냈어요! 이제 작은 목소리로 인사해요.' : '콩이가 씩씩해졌어요! 붕어빵 값 +5%', 'star'); }
      else if (e.type === 'ready') { UI.toast('콩이가 무언가 결심한 것 같아요…'); S.say('kongi', '(…다음엔 나 혼자 해 볼까.)', 4.5); }
      else if (e.type === 'secret') { AU.fx('secret'); s.tut.newSecret = true; UI.toast(`비밀을 찾았어요! 「${D.SECRETS[e.key].title}」 (${e.part}/3)`, 'secret'); }
      else if (e.type === 'notebook') { AU.fx('ui'); }
      else if (e.type === 'haruFront') { pending = { kind: 'visit' }; AU.fx('haru'); }
      else if (e.type === 'cheer') { AU.fx('stage'); if (UI.hintAt === 'kongi') { UI.hint(null); s.tut.cheerDone = true; } }
      else if (e.type === 'fever') { AU.fx('rush'); if (!s.tut.feverTip) { s.tut.feverTip = true; UI.toast(`신바람 타임! ${D.FEVER.sec}초 동안 붕어빵이 두 배로 빨리 구워져요`, 'heart'); } if (UI.hintAt === 'cats') UI.hint(null); }
      else if (e.type === 'freeze') { if (!s.tut.cheerDone && !UI.hintFor && !ST.playing) UI.hint('kongi', '콩이가 얼어붙었어요! 콩이를 톡 눌러 응원해 주세요'); }
      else if (e.type === 'full' ) { /* 없음 */ }
    }
    rt.events.length = 0;
    for (const c of D.CUSTOMERS) {
      const n = s.dex[c.id] || 0, p = dexPrev[c.id] || 0;
      if (n === p) continue;
      if (p === 0 && n > 0) { AU.fx('dex'); UI.toast(`새 손님을 만났어요: ${c.name}${c.rare ? ' (희귀!)' : ''}`, 'book'); }
      if (p < D.REGULAR_AT && n >= D.REGULAR_AT) UI.toast(`${c.name} 손님이 단골이 됐어요 ★ 도감에 이야기가 열렸어요`, 'star');
      dexPrev[c.id] = n;
    }
  }
  function checkPending() {
    if (!pending || ST.playing || UI.modalOpen()) return;
    const p = pending; pending = null;
    if (p.kind === 'visit') playVisit();
  }
  const KONGI_REPLY = ['응. 또 와.', '슈크림 두 개, 여기.', '(꼬리를 살랑살랑)', '오늘도 와 줘서 고마워.', '자전거 잘 타?'];
  async function playVisit() {
    const s = game.s, rt = game.rt;
    UI.hint(null);
    const nv = G.nextVisit(s);
    if (nv && nv.visit) {
      const v = nv.visit, n = s.story.visit + 1;
      await ST.play(v.lines, { title: `${n}. ${v.title}` });
      G.finishVisit(s, rt); game.save();
      if (v.after === 'tipCounter') counterTip();
      const next = G.nextVisit(s);
      if (next && next.visit) UI.toast(`다음 이야기 「${next.visit.title}」${next.met ? ` · ${NG.fmtTime((next.readyAt - NG.now()) / 1000)} 뒤` : ''}`, 'book');
      else if (!s.story.chapterDone) UI.toast('저금통이 다 차면 자전거를 살 수 있어요!', 'bike');
    } else if (nv && nv.daily) {
      const line = D.HARU_DAILY[Math.floor(Math.random() * D.HARU_DAILY.length)];
      await ST.play([{ who: 'haru', text: line }, { who: 'kongi', text: KONGI_REPLY[Math.floor(Math.random() * KONGI_REPLY.length)], act: 'up' }], { title: '하루가 놀러 왔어요' });
      G.finishVisit(s, rt);
      const gift = Math.max(3000, Math.round((G.incomePerMin(s) * 10) / 100) * 100);
      s.money += gift; UI.toast(`하루가 붕어빵값을 두둑이 내고 갔어요 +${NG.fmt(gift)}`, 'heart');
      game.save();
    } else G.finishVisit(s, rt);
  }
  function counterTip() {
    const s = game.s;
    if (s.pos.counter === 'kongi') return;
    UI.modal(`<h2>콩이를 주문대에 세워 볼까요?</h2>
      <div class="dx-big"><img src="${NG.ART.catIcon('kongi')}" alt=""></div>
      <p>콩이는 손님 앞에만 서면 얼굴이 빨개져서 말을 더듬어요. 그래도 손님을 만날수록 조금씩 용기가 생겨요.</p>
      <p>콩이가 <b>주문대</b>에서 손님을 받을 때마다 <b>저금통</b>이 차요. 다 차면 하루에게 빨간 자전거를 사 줄 수 있어요.</p>
      <button class="btn wide hot" data-close data-act-g="go">콩이를 주문대로</button>`, { onAct: (a) => a === 'go' && UI.act('kongiCounter') });
  }

  // ── 단추가 부르는 일 ─────────────────────────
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
    if (ok) { AU.fx('rush'); UI.toast(`손님이 몰려와요! ${D.RUSH.sec / 60}분 동안 ${D.RUSH.mul}배`, 'rush'); game.save(); }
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
  game.buyBike = async function () {
    const s = game.s;
    if (!G.canBuyBike(s)) return;
    G.buyBike(s); game.save(); AU.fx('unlock');
    await ST.play(D.FINALE, { music: 'finale', title: '빨간 자전거' });
    await ST.play(TEASE2, { title: '다음 이야기' });
    UI.toast('하루에게서 편지가 왔어요!', 'letter');
    UI.dirty = true; game.save();
  };
  game.replay = function (id) {
    if (id === 'prologue') return ST.play(D.PROLOGUE, { title: '프롤로그' });
    if (id === 'first') return ST.play(D.FIRST_SHIFT, { title: '첫 장사 날' });
    if (id === 'finale') return ST.play(D.FINALE, { music: 'finale', title: '빨간 자전거' });
    if (id === 'tease2') return ST.play(TEASE2, { title: '다음 이야기' });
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
    if (!silent) { AU.fx('unlock'); UI.toast(id === 'tip' ? '고마워요! 만든 사람이 편지를 보냈어요.' : '고마워요! 바로 쓸 수 있어요.', 'heart'); }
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
      // 얼어붙은 콩이 (머리 위 풍선까지) 누르면 응원
      if (G.canCheer(s, rt) && s.pos.counter === 'kongi' && pt.x >= 58 && pt.x <= 102 && pt.y >= 48 && pt.y <= 96) {
        G.cheer(s, rt); AU.fx('meow'); return;
      }
      const h = S.hit(s, rt, pt);
      if (!h) return;
      if (h.kind === 'mold') {
        G.tapMold(s, rt, h.i); AU.fx('tap');
        s.tut.taps = (s.tut.taps || 0) + 1;
      } else if (h.kind === 'cat') {
        const r = G.petCat(s, rt, h.id); S.pet(s, h.id, r); AU.fx('meow');
        if (r && r.good) AU.fx('ui');
        else if (Math.random() < 0.35) { const th = D.THOUGHTS[h.id]; S.say(h.id, th[Math.floor(Math.random() * th.length)], 2.6); }
      } else if (h.kind === 'notebook') {
        G.tapNotebook(s, rt);
      } else if (h.kind === 'cust') {
        const c = h.c, def = D.CUSTOMERS.find((x) => x.id === c.type), n = s.dex[c.type] || 0;
        S.custTalk = { id: c.id, text: n ? `${def.name}: ${def.lines[n >= D.REGULAR_AT ? 1 : 0]}` : '처음 보는 손님이에요', t: 2.8 };
        AU.fx('ui');
      } else if (h.kind === 'case') {
        S.float(`진열장 ${s.tray}/${D.eff.trayCap(s.lv.tray)}`, 82, 96, { color: '#ffffff', size: 10 });
      }
    });
  }

  // ── 처음 하는 사람 도움말 ─────────────────────
  function tutorial() {
    const s = game.s;
    if (UI.hintFor === '틀을 톡톡 누르면 더 빨리 구워져요' && (s.tut.taps || 0) >= 3) { UI.hint(null); s.tut.tapDone = true; }
    if (s.tut.tapDone && !s.tut.buyDone && s.stats.buys === 0 && s.money >= G.upCost(s, 'heat') && !UI.hintFor) UI.hint('panel', '돈이 모였어요! 아래에서 불 세기를 올려 보세요');
    if (!s.tut.buyDone && s.stats.buys > 0) { s.tut.buyDone = true; if (UI.hintFor) UI.hint(null); }
    if (!s.tut.fullTip && S.caseFull && s.story.visit >= 2) { s.tut.fullTip = true; UI.toast('진열장이 꽉 찼어요. 진열장을 늘리거나 간판을 올려 손님을 더 불러 보세요.', 'tray'); }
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
    if (nv && nv.met && nv.readyAt > now) list.push({ id: 1, at: nv.readyAt, title: '하루가 리어카 앞에 왔어요', body: nv.visit ? `「${nv.visit.title}」 이야기가 기다려요.` : '콩이가 하루를 기다리고 있어요.' });
    list.push({ id: 2, at: now + G.derived(s).offlineMaxH * 3600000, title: '가게가 꽉 찼어요', body: '고양이들이 번 돈을 받으러 와 주세요.' });
    if (s.courage.ready && s.courage.stage === 1) list.push({ id: 3, at: now + (D.COURAGE.awayMin + 1) * 60000, title: '주문대에 손님이 왔어요', body: '모찌도 치즈도 졸고 있는데… 콩이가 주문대 앞에 섰어요.' });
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
      skip() { game.s.story.lastVisitAt -= 24 * 3600 * 1000; },
      visit(n) { game.s.story.visit = n; game.s.story.seen = D.VISITS.slice(0, n).map((v) => v.id); },
      start() { running = true; game.s.story.prologue = true; document.getElementById('title').hidden = true; AU.play('shop'); },
      away(sec) { game.s.lastSeen -= sec * 1000; return welcomeBack(sec); },
      game,
    };
  }

  boot();
})();
