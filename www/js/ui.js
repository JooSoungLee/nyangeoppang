// 화면: 위 돈·단추, 목표 카드, 몰려오기, 아래 탭(가게·메뉴·꾸미기·고양이), 창(이야기책·오늘·상점·설정)
(function () {
  const D = NG.DATA, G = NG.G, A = NG.ART, S = NG.SCENE, AU = NG.AUDIO, PF = NG.PLATFORM;
  const UI = (NG.UI = { tab: 'shop' });
  const $ = (q, r) => (r || document).querySelector(q);
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  UI.esc = esc;
  const ic = (name, cls) => `<img class="ic ${cls || ''}" src="${A.icon(name, 2)}" alt="">`;
  let game = null;
  const st = () => game.s, rtm = () => game.rt;
  const HOLD_MAX = 5; // 꾹 누르기 한 번에 오르는 단계
  const MODAL_GUARD = 600; // 창이 뜬 뒤 이 시간(ms) 동안은 눌러도 무시

  const MENU_ABOUT = {
    pat: '가장 기본. 언제나 잘 팔려요.',
    cream: '달콤한 슈크림. 퇴근길에 생각나는 맛.',
    goguma: '포근한 겨울 맛. 비싸도 잘 팔려요.',
    choco: '진하고 달달해요. 시험 기간의 친구.',
    pizza: '치즈가 몰래 개발한 신메뉴. 제일 비싸요.',
  };
  // 이걸 들이면 자주 오는 손님 (그림 + 이름, 못 만났으면 실루엣)
  function lureLine(s, who) {
    if (!who) return '';
    const c = D.CUSTOMERS.find((x) => x.id === who), met = (s.dex[who] || 0) > 0;
    return `<small class="lure"><img src="${A.custIcon(who, met)}" alt="">${met ? `<b>${esc(c.name)}</b> 손님이 자주 와요` : '처음 보는 손님이 자주 올지도?'}${c.night ? ' (밤)' : ''}</small>`;
  }
  const STAGE_TEXT = ['손님 앞에서 얼굴이 빨개져 말을 더듬어요', '작은 목소리로 인사해요', '혼자서 주문을 받아요 · 단골을 기억해요', '씩씩한 가게 얼굴 · 붕어빵 값 +5%'];

  // ── 시작 ─────────────────────────────
  UI.init = function (g) {
    game = g;
    document.querySelectorAll('img[data-icon]').forEach((im) => { im.src = A.icon(im.dataset.icon, 2); im.alt = ''; });
    // 위 단추
    document.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => { AU.fx('ui'); UI.open(b.dataset.open); }));
    // 탭
    // 탭: 누르면 그 목록이 서랍으로 올라오고, 열린 탭을 다시 누르면 내려가요
    document.querySelectorAll('#tabs button').forEach((b) => b.addEventListener('click', () => { AU.fx('ui'); if (UI.drawerOpen && UI.tab === b.dataset.tab) UI.closeDrawer(); else UI.setTab(b.dataset.tab); }));
    $('.dr-handle').addEventListener('click', () => { AU.fx('ui'); UI.closeDrawer(); });
    // 아래 목록 (누르고 있으면 계속 사요)
    const panel = $('#panel');
    let hold = null;
    const stopHold = () => { if (hold) { clearTimeout(hold.t); clearInterval(hold.iv); hold = null; } };
    panel.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('[data-act="up"]'); if (!b) return;
      e.preventDefault(); stopHold();
      const id = b.dataset.id;
      if (!UI.act('up', id)) return;
      // 한 번 꾹 누르면 최대 HOLD_MAX단계까지만 (모아 둔 돈이 한꺼번에 사라지지 않게)
      hold = { n: 1, t: setTimeout(() => { hold.iv = setInterval(() => { if (++hold.n > HOLD_MAX || !UI.act('up', id, true)) stopHold(); }, 160); }, 380) };
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => panel.addEventListener(ev, stopHold));
    panel.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]'); if (!b || b.dataset.act === 'up') return;
      UI.act(b.dataset.act, b.dataset.id, false, b);
    });
    $('#goal').addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (b) { UI.act(b.dataset.act, b.dataset.id, false, b); return; }
      if (e.target.closest('.g-strip')) { AU.fx('ui'); UI.bikeInfo(); }
    });
    // 화면 위 "다음:" 한 줄: 살 수 있으면 바로 사고, 아니면 가게 탭의 그 줄로
    $('#nextBar').addEventListener('click', () => {
      const g = G.nextGoal(st()); if (!g) return;
      if (g.can) { UI.act(g.kind === 'hire' ? 'hire' : g.kind === 'shop' ? 'stage' : 'part', g.id); return; }
      UI.act('go', 'shop:' + (g.kind === 'hire' ? 'hire' : g.kind === 'shop' ? 'stage' : 'bike'));
    });
    $('#bRush').addEventListener('click', () => UI.act('rush'));
    $('#bHeart').addEventListener('click', () => { AU.fx('ui'); UI.heartInfo(); });
    UI.setTab('shop', true);
    // 화면 높이에 맞춰 장면 위(하늘)를 잘라 아래 목록 자리를 넓혀요
    window.addEventListener('resize', UI.layout);
    if (window.ResizeObserver) new ResizeObserver(() => UI.layout()).observe($('#goal'));
    UI.layout();
  };
  UI.layout = function () {
    const app = $('#app');
    const H = app.clientHeight - parseFloat(getComputedStyle(app).paddingTop || 0);
    // 장면은 위 띠 아래부터 화면 끝까지, 아래 띠(용기·목표·탭)가 덮는 만큼 길을 늘려요. 서랍이 열려 있을 땐 장면을 그대로 둬요
    if (!UI.drawerOpen) {
      const dockH = ['#boost', '#goal', '#tabs'].reduce((a, q) => a + ($(q).hidden ? 0 : $(q).offsetHeight), 0);
      const w = $('#stage').clientWidth || 1, stageH = H - $('#hud').offsetHeight;
      UI.dockH = dockH;
      S.setView((stageH / w) * 160, (dockH / w) * 160 + 2);
    }
    UI.placeHint();
  };

  // ── 할 일 처리 ─────────────────────────────
  UI.act = function (act, id, repeat, btn) {
    const s = st(), rt = rtm();
    if (act === 'up') {
      const before = G.incomePerMin(s), tier0 = D.upLook(id, s.lv[id]).tier;
      if (!G.buyUp(s, rt, id)) { if (!repeat) AU.fx('sad'); return false; }
      const gain = Math.round(G.incomePerMin(s) - before);
      const look = D.upLook(id, s.lv[id]);
      S.upFx(s, id, gain, look.tier > tier0 ? look.name : null); rateFlash(gain);
      AU.fx(look.tier > tier0 ? 'unlock' : 'buy'); UI.dirty = true; game.save();
      // 앞발 힘은 단계마다 새 특제 붕어빵 (생김새가 바뀌는 단계면 생김새 카드 다음에)
      const newSp = id === 'paw' && s.lv.paw <= D.SPECIALS.length && s.lv.paw > (s.specSeen || 0);
      if (newSp) s.specSeen = s.lv.paw;
      if (look.tier > tier0 && !newSp) { UI.revealLook(id, look, gain); return false; } // 새 모습이 나오면 꾹 누르기를 멈추고 카드를 봐요 (앞발 생김새는 장면 글씨로만)
      if (newSp) { setTimeout(() => { AU.fx('secret'); UI.revealSpecial(s.lv.paw); }, 250); return false; }
      return true;
    }
    if (act === 'cos') {
      if (!G.buyCos(s, id)) return AU.fx('sad');
      const c = D.COSMETICS[id];
      AU.fx('unlock'); S.pet(s, c.cat, { text: '마음에 들어요!', good: 1 });
      UI.dirty = true; game.save(); return true;
    }
    if (act === 'mission') {
      const r = G.claimMission(s); if (!r) return false;
      AU.fx('gift');
      S.big(r.money ? `+${NG.fmt(r.money)}` : `쿠폰 +${r.coupon}장`, '#ffd25a', { size: 15, life: 1.8 });
      const next = G.mission(s);
      UI.toast(`목표 달성! ${r.money ? '+' + NG.fmt(r.money) : '손님 몰려오기 쿠폰 ' + r.coupon + '장'}${next ? ' · 다음: ' + next.m.text : ''}`, 'star');
      UI.dirty = true; game.save(); return true;
    }
    if (act === 'go') {
      const [tab, item] = id.split(':');
      AU.fx('ui');
      if (tab === 'today') { UI.open('today'); return true; } // 출석 선물 목표
      if (tab === 'book') { openBook('side'); return true; } // 뒷이야기 목표
      UI.setTab(tab); UI.flash(item || null); return true;
    }
    if (act === 'menu') {
      if (!G.buyMenu(s, id)) return AU.fx('sad');
      AU.fx('unlock'); const m = D.MENUS.find((q) => q.id === id);
      UI.dirty = true; game.save(); return true;
    }
    if (act === 'decor') {
      if (!G.buyDecor(s, id)) return AU.fx('sad');
      AU.fx('unlock'); const m = D.DECOR.find((q) => q.id === id);
      S.big && S.big(`${m.name} 들여놨어요!`, '#ffd25a', { stroke: '#3b2418', size: 11, life: 1.8 });
      const g = G.decorSetOf(id);
      if (g && G.setDone(s, g.id)) { AU.fx('stage'); setTimeout(() => UI.revealSet(g.id), 500); }
      UI.dirty = true; game.save(); return true;
    }
    if (act === 'pos') {
      const [pos, cat] = id.split(':');
      if (!G.setPos(s, rt, pos, cat)) { AU.fx('sad'); return false; } // 주문대는 비울 수 없어요
      AU.fx('meow'); UI.dirty = true; game.save();
      return true;
    }
    if (act === 'hire') {
      if (!G.canHire(s, id)) { AU.fx('sad'); return false; }
      game.hire(id); return true;
    }
    if (act === 'stage') {
      if (!G.canStage(s)) { AU.fx('sad'); return false; }
      game.buyStage(); return true;
    }
    if (act === 'part') {
      if (!G.canPart(s)) { AU.fx('sad'); return false; }
      return game.buyPart();
    }
    if (act === 'kongiCounter') { G.setPos(s, rt, 'counter', 'kongi'); AU.fx('meow'); UI.dirty = true; game.save(); return true; }
    if (act === 'tab') { UI.setTab(id); if (btn) UI.flash(id === 'menu' ? 'cream' : id === 'decor' ? 'stove' : null); return true; }
    if (act === 'equip') {
      const [slot, cos] = id.split(':');
      s.cos.equip[slot] = s.cos.equip[slot] === cos ? null : cos;
      AU.fx('ui'); UI.dirty = true; game.save(); return true;
    }
    if (act === 'tryon') { UI.tryOn(id); return true; }
    if (act === 'callHaru') { game.callHaru(); return true; }
    if (act === 'greetHaru') { game.greetHaru(); return true; }
    if (act === 'kongiTalk') { game.kongiTalk(); return true; }
    if (act === 'preview') {
      // 다음 생김새를 장면에 3초 (목록은 잠깐 내려요)
      const look = D.upLook(id, s.lv[id]); if (!look.next) return true;
      const nl = D.upLook(id, look.next[0]);
      S.lookPrev = { id, tier: nl.tier, name: nl.name, until: performance.now() + 3000 };
      AU.fx('page');
      const wasOpen = UI.drawerOpen; UI.closeDrawer();
      clearTimeout(UI._prevT); UI._prevT = setTimeout(() => { if (wasOpen && !UI.drawerOpen) UI.openDrawer(); }, 3100);
      return true;
    }
    if (act === 'side') { game.openSide(id); return true; }
    if (act === 'bike') { game.buyBike(); return true; }
    if (act === 'rush') { game.rush(); return true; }
    if (act === 'shopItem') { UI.open('shop'); return true; }
    return false;
  };
  // 새 모습 등장 카드: 실루엣이 번쩍 벗겨지고, 다음 모습 실루엣을 바로 보여 줘요
  UI.revealLook = function (id, look, gain) {
    const s = st(), u = D.UPGRADES[id];
    const nx = look.next ? `<div class="rv-next"><span>다음 모습은…</span><span class="sil"><img src="${S.lookThumb(id, look.tier + 1, true)}" alt=""><b>?</b></span><span>Lv.${look.next[0]} (${look.next[0] - s.lv[id]}번 더)</span></div>` : '<div class="rv-next"><span>마지막 모습이에요! 최고예요</span></div>';
    UI.modal(`<div class="reveal"><p class="muted">${esc(u.name)} 새 모습!</p><div class="rv-img"><img src="${S.lookThumb(id, look.tier)}" alt=""></div>
      <h2>${esc(look.name)} 등장!</h2><p class="rv-line">${esc(look.line || '')}${gain > 0 ? ` · 분당 +${NG.fmt(gain)}` : ''}</p>${nx}
      <button class="btn wide hot" data-close>좋아요!</button></div>`, { cls: 'rv' });
  };
  UI.flash = function (id) {
    if (!id) return;
    setTimeout(() => { const el = $(`#panel [data-row="${id}"]`); if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1800); } }, 60);
  };

  // ── 매 순간 ─────────────────────────────
  let shownMoney = 0, slowT = 0, panelSig = '';
  UI.tick = function (dt) {
    const s = st();
    shownMoney = shownMoney + (s.money - shownMoney) * Math.min(1, dt * 8);
    if (Math.abs(s.money - shownMoney) < 1) shownMoney = s.money;
    $('#money').textContent = NG.fmt(shownMoney);
    // 북적 게이지 (매 프레임): 누르는 동안·대박 동안만 보여요
    { const rr = rtm(), bz = $('#buzz'), jack = G.jackpotOn(rr), v = jack ? Math.max(0, (rr.jackpot - rr.t) / D.BUZZ.jackSec) : rr.buzz || 0;
      const on = jack || v > 0.02; if (bz.hidden === on) bz.hidden = !on;
      if (on) { bz.style.bottom = ((UI.drawerOpen ? $('#dock').offsetHeight : UI.dockH || 0) + 8) + 'px'; $('i', bz).style.width = (v * 100).toFixed(1) + '%'; bz.classList.toggle('jack', jack); const lb = jack ? `대박 ×${D.BUZZ.jackMul}` : '북적'; if ($('b', bz).textContent !== lb) $('b', bz).textContent = lb; } }
    slowT -= dt;
    if (slowT > 0) return;
    slowT = 0.25;
    // 톡톡 누르는 동안엔 최근 10초 동안 누르기로 번 돈을 보여 줘요
    const tapSum = G.tapRecent(rtm()), rate = $('#rate');
    rate.textContent = tapSum > 0 ? `손으로 +${NG.fmt(tapSum)} · 10초` : '분당 ' + NG.fmt(G.incomePerMin(s)) + (s.iap.lucky ? ' · 복×2' : '');
    rate.classList.toggle('tap', tapSum > 0);
    UI.placeHint();
    UI.renderOpen(); renderGoal(); renderNext(); renderBoost(); renderBadges();
    catAsk(s);
    // 서랍이 닫혀 있을 때 살 수 있는 게 있으면 가게 탭에 노란 점
    const g0 = G.nextGoal(s), canAny = (g0 && g0.can) || Object.keys(D.UPGRADES).some((id) => s.lv[id] < D.UPGRADES[id].max && !(G.upLocked && G.upLocked(s, id)) && s.money >= G.upCost(s, id));
    $('#tabs [data-tab="shop"]').classList.toggle('can', !UI.drawerOpen && !!canAny);
    const sig = panelSignature();
    if (UI.dirty || sig !== panelSig) { panelSig = sig; UI.dirty = false; renderPanel(); }
  };

  function rateFlash(gain) {
    const r = $('#rate'); if (!r || gain <= 0) return;
    r.classList.remove('up'); void r.offsetWidth; r.classList.add('up');
  }

  // ── 화면 위 "다음:" 한 줄 (고용 → 가게 단계 → 자전거 부품) ─────────
  let nextSig = '';
  function renderNext() {
    const s = st(), el = $('#nextBar');
    const g = s.story.prologue && !NG.STORY.playing ? G.nextGoal(s) : null;
    el.hidden = !g;
    if (!g) return;
    // 장면 큰 글씨("분당 +○", "○○로 바뀌었어요!")가 같은 높이에 뜨는 동안엔 비켜 줘요
    const L = S.line;
    // 고양이 요구 말풍선이 띠 높이에 뜨면 띠가 비켜요 (말풍선을 눌러야 들어주니까 가리면 안 돼요)
    const w = rtm().want, wa = w && S.catPos(s, w.cat), wc = wa && S.toCss(wa.x, wa.y - 20);
    const under = !!(wc && wc.y < el.offsetTop + el.offsetHeight + 4);
    el.classList.toggle('dim', !!(L && L.kind === 'big' && L.t < L.life) || under);
    const pct = NG.clamp(s.money / g.cost, 0, 1);
    const sig = g.name + (g.can ? 'y' : '') + NG.fmt(Math.min(s.money, g.cost)) + g.wait;
    if (sig !== nextSig) {
      nextSig = sig;
      $('.nb-t', el).textContent = g.name;
      $('.nb-m', el).textContent = g.can ? '살 수 있어요!' : g.wait || `${NG.fmt(Math.min(s.money, g.cost))} / ${NG.fmt(g.cost)}`;
      el.classList.toggle('can', g.can);
    }
    $('.nb-f', el).style.width = (pct * 100).toFixed(1) + '%';
  }
  // 목표가 고용·가게 단계·자전거 부품이면 모은 돈 / 값으로 보여 줘요
  function missionCost(s, m) {
    if (m.hire) return D.CATS[m.hire].cost;
    if (m.shop && s.shop === m.shop - 1) return D.SHOP_STAGES[m.shop].cost;
    if (m.bike && s.bike === m.bike - 1) return D.BIKE_PARTS[s.bike].cost;
    return 0;
  }
  // ── 목표 카드 ─────────────────────────────
  // 가게 목표 (차례대로). 다 하면 이야기 목표가 위로 올라와요
  function missionInfo() {
    const s = st();
    const info = G.mission(s);
    if (!info) return null;
    const { m, prog, need, done, reward, no } = info;
    const rTxt = reward.coupon ? `쿠폰 ${reward.coupon}장` : NG.fmt(reward.money);
    // 고용·가게 단계·부품 목표는 모은 돈으로 보여 줘요 (치즈 고용 · 1,200 / 2,500냥)
    const hc = done ? 0 : missionCost(s, m);
    const progTxt = hc ? `${NG.fmt(Math.min(s.money, hc))} / ${NG.fmt(hc)}` : m.rate ? `분당 ${NG.fmt(prog)} / ${NG.fmt(need)}` : need > 1 ? `${NG.fmtNum(prog)} / ${NG.fmtNum(need)}` : '';
    let btn = null;
    if (done) btn = { act: 'mission', text: '보상 받기', hot: true };
    else if (m.hire && G.canHire(s, m.hire)) btn = { act: 'hire', id: m.hire, text: '고용하기', hot: true };
    else if (m.shop && s.shop === m.shop - 1 && G.canStage(s)) btn = { act: 'stage', text: '넓히기', hot: true };
    else if (m.bike && s.bike === m.bike - 1 && G.canPart(s)) btn = { act: 'part', text: '사기', hot: true };
    else if (m.counter || (m.stat === 'cheers' && s.pos.counter !== 'kongi')) btn = { act: 'kongiCounter', text: '주문대로' }; // 응원은 주문대의 콩이만
    else if (m.go) btn = { act: 'go', id: m.go + ':' + (m.lv || m.menu || m.decor || ''), text: '하러 가기' };
    return { icon: done ? 'gift' : 'star', no, title: m.text, sub: done ? `다 했어요! 보상 ${rTxt}` : `${progTxt ? progTxt + ' · ' : ''}보상 ${rTxt}`, btn, pct: hc ? Math.min(1, s.money / hc) : prog / need, done };
  }
  // 이야기 한 줄 (목표 카드 아래)
  function storyShort() {
    const s = st(), now = NG.now(), nv = G.nextVisit(s);
    const ts = !s.story.chapterDone && G.todaySide(s);
    if (ts) return { text: `오늘의 이야기 「${ts.title}」 ›`, warn: true };
    if (!nv) return null;
    const left = (nv.readyAt - now) / 1000;
    if (nv.dayGate && nv.met) return { text: `「${nv.visit.title}」 ${dayWord(s, nv.visit.id)} 와요` };
    if (nv.daily) return { text: left > 0 ? `하루가 또 놀러 와요 · ${NG.fmtTime(left)}` : '하루가 오고 있어요!' };
    const v = nv.visit;
    if (!nv.met) return { text: `「${v.title}」 조건이 남았어요 ›`, warn: true };
    if (left > 0) return { text: `「${v.title}」 ${NG.fmtTime(left)} 뒤` };
    return { text: `「${v.title}」 곧 와요!`, warn: true };
  }
  // 그 장면이 오는 날을 말로: "내일" / "3일 뒤"
  function dayWord(s, key) { const n = G.dayOf(key) - G.storyDay(s); return n <= 1 ? '내일' : `${n}일 뒤에`; }
  UI.dayWord = dayWord;
  // ── 고양이 부탁 (2026-12-09): 목표를 고양이가 말풍선으로 부탁하고, 해 주면 그 자리에서 보상 (보상 받기 단추 없이) ──
  const ASK = {
    heat: ['cheese', '불이 약해… 화로 좀!'], mold: ['mochi', '틀이 하나 더 있으면…'], sign: ['cheese', '간판이 잘 안 보여~'],
    dough: ['mochi', '반죽 그릇이 작아…'], tray: ['cheese', '진열장이 좁아!'], paw: ['kongi', '더 빨리 굽고 싶어…'],
  };
  let askT = 6, claimT = 0;
  function catAsk(s) {
    if (!s.story.prologue || (NG.STORY && NG.STORY.playing) || UI.modalOpen()) return;
    const mi = G.mission(s); if (!mi) return;
    // 다 했으면 잠깐 뒤 저절로 받아요 (고양이가 기뻐하며)
    if (mi.done) { claimT += 0.25; if (claimT >= 0.75) { claimT = 0; const cat = askCat(s, mi.m); if (UI.act('mission')) { S.pet(s, cat, { text: '고마워!', good: 1 }); } } return; }
    claimT = 0;
    askT -= 0.25; if (askT > 0) return;
    askT = NG.rand(22, 34);
    const m = mi.m, cat = askCat(s, m);
    let line = m.lv && ASK[m.lv] ? ASK[m.lv][1] : m.hire ? '친구가 있으면 좋겠어…' : m.menu ? '새 맛 먹어 보고 싶다…' : m.decor ? '가게를 꾸미고 싶어…' : m.bike ? '자전거… 조금만 더!' : m.shop ? '가게가 좁아…!' : m.stat === 'cheers' || m.courage ? '나, 나도 해 볼래…' : m.stat === 'taps' ? '틀을 톡톡 눌러 줘!' : m.text;
    S.say(cat, line, 3.2, 1);
  }
  function askCat(s, m) {
    const want = m.lv && ASK[m.lv] ? ASK[m.lv][0] : m.menu ? 'cheese' : 'kongi';
    const here = Object.values(s.pos).filter(Boolean);
    return here.includes(want) ? want : here.includes('kongi') ? 'kongi' : here[0] || 'kongi';
  }
  function goalInfo() {
    const s = st(), now = NG.now();
    const kongiAt = s.pos.counter === 'kongi';
    const counterBtn = kongiAt ? null : { act: 'kongiCounter', text: '콩이를 주문대로' };
    if (!s.story.prologue) return null;
    if (G.haruWaiting(rtm())) {
      const nv = G.nextVisit(s), v = nv && nv.visit;
      return { icon: 'heart', title: '하루가 왔어요!', sub: v ? `「${v.title}」 · 골목 끝에서 기다리고 있어요` : '골목 끝에서 기다리고 있어요', btn: { act: 'greetHaru', text: '맞이하기', hot: true } };
    }
    const kt = G.kongiTalk(s);
    if (kt) return { icon: 'star', title: '콩이가 할 말이 있대요', sub: kt === 'courage1' ? '콩이 용기 1단계! 콩이를 눌러 들어 보세요' : '콩이가 무언가 결심했어요. 콩이를 눌러 들어 보세요', btn: { act: 'kongiTalk', text: '들어 보기', hot: true } };
    const ts = !s.story.chapterDone && G.todaySide(s);
    if (ts) {
      const who = ts.need.cat ? `${D.CATS[ts.need.cat].name}${NG.josa(D.CATS[ts.need.cat].name, '이', '가')} 들려주는 이야기` : '단골손님 이야기';
      return { icon: 'book', title: `오늘의 이야기 「${ts.title}」`, sub: `${who} · ${G.storyDay(s)}일째`, btn: { act: 'side', id: ts.id, text: '보기', hot: true } };
    }
    if (G.canBuyBike(s)) return { icon: 'bike', title: '빨간 자전거를 선물할 수 있어요!', sub: '부품을 다 모아 자전거가 완성됐어요', btn: { act: 'bike', text: '선물하러 가기', hot: true } };
    if (s.story.chapterDone) {
      const nv = G.nextVisit(s);
      const left = (nv.readyAt - now) / 1000;
      return { icon: 'heart', title: left > 0 ? '하루가 또 놀러 와요' : '하루가 오고 있어요!', sub: left > 0 ? `${NG.fmtTime(left)} 뒤 · 2장 「봄」 준비 중` : '조금만 기다려 주세요', time: left > 0 };
    }
    const nv = G.nextVisit(s);
    if (!nv) {
      const p = G.nextPart(s);
      return { icon: 'bike', title: '자전거 부품을 모아요', sub: `${s.bike}/${D.BIKE_PARTS.length} · 다음: ${p.name} ${NG.fmt(p.cost)} · 다 모으면 하루에게 선물해요`, btn: G.canPart(s) ? { act: 'part', text: '사기', hot: true } : { act: 'go', id: 'shop:bike', text: '보러 가기' } };
    }
    const v = nv.visit;
    const title = `다음 이야기 「${v.title}」`;
    const left = (nv.readyAt - now) / 1000;
    if (!nv.met) {
      const r = v.req;
      let sub = v.hint, btn = null;
      // 아직 안 된 조건만 알려 줘요 (뒤에 있는 게 먼저 보여요)
      if (r.cats && s.hired.length < r.cats) { sub = `고양이를 ${r.cats}마리까지 모으면 하루가 와요 (지금 ${s.hired.length}마리)`; btn = { act: 'go', id: 'shop:hire', text: '고용 보기' }; }
      if (r.shop && s.shop < r.shop) { const g = D.SHOP_STAGES[r.shop]; sub = `가게를 ${g.name}${NG.josa(g.name, '으로', '로')} 넓히면 하루가 와요`; btn = G.canStage(s) ? { act: 'go', id: 'shop:stage', text: '넓히러 가기', hot: true } : { act: 'go', id: 'shop:stage', text: '가게 보기' }; }
      if (r.menu && !s.menus.includes(r.menu)) btn = { act: 'tab', id: 'menu', text: '메뉴 보기' };
      if (r.hired && !G.hired(s, r.hired)) btn = { act: 'go', id: 'shop:hire', text: '고용 보기' };
      if (r.decor && !G.has(s, r.decor)) { const d = D.DECOR.find((q) => q.id === r.decor); sub = `하루가 추워 보여요. ${d.name}${NG.josa(d.name, '을', '를')} 들여 볼까요? (${NG.fmt(d.cost)})`; btn = { act: 'tab', id: 'decor', text: '꾸미기 보기' }; }
      if (r.stage === 1 && s.courage.stage < 1) { sub = kongiAt ? `콩이가 손님을 만나며 용기를 내는 중 (${Math.floor(s.courage.meets)}/${D.COURAGE.stage1}명)` : '콩이를 주문대에 세워 손님을 만나게 해 주세요'; btn = counterBtn; }
      if (r.stage === 2 && s.courage.stage < 2) {
        const pg = G.courageProg(s);
        if (s.courage.ready) sub = G.hired(s, 'mochi') ? '콩이가 무언가 결심했어요…' : '콩이가 결심했어요. 모찌를 고용하면 그날이 와요.';
        else if (s.courage.stage === 0) { sub = kongiAt ? `먼저 용기 1단계: 손님을 만나는 중 (${pg.have}/${pg.need}명)` : '콩이를 주문대에 세워 주세요'; btn = counterBtn; }
        else { sub = kongiAt ? `얼어붙은 콩이를 톡 응원해 주세요 (${pg.have}/${pg.need}번)` : '콩이를 주문대에 세워 응원해 주세요'; btn = counterBtn; }
      }
      if (r.parts && s.bike < r.parts) { const p = G.nextPart(s); sub = `자전거 부품을 ${r.parts}개 모으면 하루가 와요 (지금 ${s.bike}개${p ? ` · 다음: ${p.name} ${NG.fmt(p.cost)}` : ''})`; btn = G.canPart(s) ? { act: 'part', text: '부품 사기', hot: true } : { act: 'go', id: 'shop:bike', text: '부품 보기' }; }
      if (left > 0) sub = sub + ` (그리고 하루가 오기까지 ${NG.fmtTime(left)})`; // 숫자만 있으면 뜻을 몰라서 말로
      return { icon: 'lock', title, sub, btn };
    }
    if (left > 0 && nv.dayGate) {
      // 내일 오는 게 뒷이야기면 그 제목도 ("내일 볼 게 없다"로 안 보이게)
      const tk = D.SCHEDULE[G.storyDay(s)], tx = tk && tk.startsWith('side:') && D.SIDE.find((q) => 'side:' + q.id === tk);
      return { icon: 'clock', title, sub: tx ? `내일은 「${tx.title}」 · 하루는 ${dayWord(s, v.id)} 와요` : `하루는 ${dayWord(s, v.id)} 와요 · 오늘 이야기는 다 봤어요`, time: true };
    }
    if (left > 0) {
      const can = G.canCallHaru(s) && left > 600;
      return { icon: 'clock', title, sub: `하루가 오기까지 ${NG.fmtTime(left)}`, time: true, btn: can ? { act: 'callHaru', text: s.iap.adFree ? '1시간 당기기' : '▶ 1시간 당기기', ad: !s.iap.adFree } : null };
    }
    return { icon: 'heart', title: '하루가 오고 있어요!', sub: `「${v.title}」` };
  }
  let goalSig = '';
  function renderGoal() {
    const s = st();
    const el = $('#goal');
    if (!s.story.prologue) { el.hidden = true; return; }
    el.hidden = false;
    const mi = G.canBuyBike(s) || G.haruWaiting(rtm()) || G.kongiTalk(s) || (!s.story.chapterDone && G.todaySide(s)) ? null : missionInfo(); // 하루 맞이하기·콩이 할 말·오늘의 이야기가 먼저
    const g = mi || goalInfo();
    if (!g) return;
    const sig = JSON.stringify(g);
    if (sig !== goalSig) {
      goalSig = sig;
      const b = g.btn ? `<button class="btn sm ${g.btn.hot ? 'hot' : ''}" data-act="${g.btn.act}" data-id="${g.btn.id || ''}">${g.btn.ad ? ic('ad', 'sm') : ''}${esc(g.btn.text)}</button>` : '';
      const row = $('.g-row', el);
      row.classList.toggle('done', !!(mi && mi.done));
      row.innerHTML = `${ic(g.icon, 'g-ic')}<div class="g-main"><b>${mi ? `<small>목표 ${mi.no}</small>` : ''}${esc(g.title)}</b><span>${esc(g.sub)}</span></div>${b}${mi ? `<div class="g-fill"><i style="width:${(mi.pct * 100).toFixed(1)}%"></i></div>` : ''}`;
    }
    // 아래 한 줄: 이야기 (목표가 이야기면 숨김) + 자전거 부품
    const ss = mi ? storyShort() : null;
    const sb = $('.g-story', el);
    sb.hidden = !ss;
    if (ss) { $('span', sb).textContent = ss.text; sb.classList.toggle('warn', !!ss.warn); }
    const n = D.BIKE_PARTS.length;
    $('.piggy .bar i', el).style.width = ((s.bike / n) * 100).toFixed(1) + '%';
    $('.piggy .p-txt', el).textContent = s.story.bikeBought ? '자전거 선물 ♥' : `자전거 ${s.bike}/${n}`;
    $('.piggy', el).classList.remove('off');
    $('.piggy', el).style.width = ss ? '' : '100%';
  }
  // 이야기·자전거 자세히 (아래 한 줄을 누르면)
  UI.bikeInfo = function () {
    const s = st();
    const g = goalInfo();
    const b = g && g.btn ? `<button class="btn wide ${g.btn.hot ? 'hot' : ''}" data-close data-act-g="${g.btn.act}" data-id="${g.btn.id || ''}">${g.btn.ad ? ic('ad', 'sm') : ''}${esc(g.btn.text)}</button>` : '';
    const parts = D.BIKE_PARTS.map((p, i) => `<li class="${i < s.bike ? 'seen' : i === s.bike ? 'next' : 'locked'}"><span>${i < s.bike ? '✓ ' : ''}${esc(p.name)}</span><small>${i < s.bike ? '달았어요' : NG.fmt(p.cost)}</small></li>`).join('');
    UI.modal(`${g ? `<h2>${ic(g.icon)} ${esc(g.title)}</h2><p>${esc(g.sub)}</p>${b}` : ''}
      <h3 class="sub">${ic('bike', 'sm')} 빨간 자전거 부품 ${s.bike} / ${D.BIKE_PARTS.length}</h3>
      <p>가게 돈으로 부품을 하나씩 사면 리어카 옆에서 자전거가 조립돼요. 다 모으고 하루 이야기를 끝까지 보면 선물할 수 있어요.</p>
      <ul class="vlist">${parts}</ul>
      ${G.canPart(s) ? `<button class="btn wide hot" data-close data-act-g="part">${esc(G.nextPart(s).name)} 사기 · ${NG.fmt(G.nextPart(s).cost)}</button>` : ''}`, { onAct: (a, id, el) => UI.act(a, id, false, el) });
  };
  // 하트가 쌓이면: 고양이 자리 → 하트 막대로 하트 하나가 날아가요
  UI.flyHeart = function (cat) {
    const s = st();
    const p = S.catPos(s, cat); if (!p) return;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    UI.renderOpen(); // 첫 쓰다듬기면 하트 줄이 지금 열려요
    const app = $('#app').getBoundingClientRect(), cv = $('#cv').getBoundingClientRect();
    const bar = $('#bHeart .hbar').getBoundingClientRect();
    const c = S.toCss(p.x, p.y - 2);
    const x0 = cv.left + c.x - app.left, y0 = cv.top + c.y - app.top;
    const fill = NG.clamp(s.fever.heart / D.FEVER.need, 0.04, 1);
    const dx = bar.left + bar.width * fill - app.left - x0, dy = bar.top + bar.height / 2 - app.top - y0;
    const el = document.createElement('img');
    el.className = 'flyheart'; el.src = A.icon('heart', 2); el.alt = '';
    el.style.left = x0 + 'px'; el.style.top = y0 + 'px';
    $('#app').appendChild(el);
    const at = (k, sc) => `translate(-50%, -50%) translate(${dx * k}px, ${dy * k - Math.sin(k * Math.PI) * 36}px) scale(${sc})`;
    const a = el.animate([{ transform: at(0, 1.4) }, { transform: at(0.3, 1.25), offset: 0.3 }, { transform: at(0.65, 1.05), offset: 0.65 }, { transform: at(1, 0.6) }], { duration: 620, easing: 'ease-in' });
    a.onfinish = () => {
      el.remove();
      const hp = $('#bHeart'); hp.classList.remove('bump'); void hp.offsetWidth; hp.classList.add('bump');
    };
  };
  // 콩이 용기 막대를 누르면: 용기가 뭔지, 다음 단계에서 콩이가 어떻게 달라지는지
  UI.heartInfo = function () {
    const s = st(), c = s.courage, pg = G.courageProg(s);
    const how = c.stage === 0 ? `손님 앞에서 <b>얼어붙은 콩이를 톡</b> 응원해 주세요. 응원 ${D.COURAGE.cheers1}번이면 1단계가 돼요. (안 눌러도 손님을 ${D.COURAGE.stage1}명 만나면 돼요)`
      : c.stage === 1 ? (c.ready ? '콩이가 무언가 결심했어요. 모찌가 오면 그날이 와요.' : `콩이는 이제 손님 두 명 중 한 명 앞에서만 얼어요. 얼었을 때 응원 ${D.COURAGE.cheers2}번이면 콩이가 결심해요.`)
      : c.stage === 2 ? `이제 얼지 않고 혼자 주문을 받아요. 손님을 더 만나면 씩씩한 가게 얼굴이 돼요.` : '콩이가 다 컸어요!';
    UI.modal(`<h2>콩이의 용기</h2>
      <div class="dx-big"><img src="${A.catIcon('kongi')}" alt=""></div>
      <p>콩이는 손님 앞에만 서면 얼굴이 빨개져서 얼어붙어요. 응원해 주면 조금씩 용기가 생겨요.</p>
      <p>${how}</p>
      <p class="muted">지금 용기 ${c.stage}단계 · ${STAGE_TEXT[c.stage]}${pg && !c.ready ? ` · ${pg.unit} ${NG.fmtNum(pg.have - (pg.from || 0))}/${NG.fmtNum(pg.need - (pg.from || 0))}` : ''}</p>
      ${s.pos.counter !== 'kongi' ? '<button class="btn wide hot" data-close data-act-g="go">콩이를 주문대로</button>' : ''}`, { onAct: (a) => a === 'go' && UI.act('kongiCounter') });
  };

  // ── 몰려오기 단추 ─────────────────────────────
  function renderBoost() {
    const s = st(), now = NG.now();
    // 콩이 용기 (예전 하트 자리): 지금 단계와 다음 단계까지 얼마나 찼는지
    const hp = $('#bHeart'), c = s.courage, pg = G.courageProg(s);
    if (!hp._ic) { hp._ic = 1; const im = $('img', hp); im.src = A.catIcon('kongi'); }
    hp.classList.toggle('on', !!c.ready);
    const nm = D.COURAGE_NAMES[c.stage] || '콩이';
    const ht = !pg ? `${nm} · 다 컸어요!` : c.ready ? `${nm} · 결심했어요…` : `${nm} · ${pg.unit} ${NG.fmtNum(pg.have - (pg.from || 0))}/${NG.fmtNum(pg.need - (pg.from || 0))}`;
    $('.h-txt', hp).textContent = ht;
    $('.hbar i', hp).style.width = (!pg || c.ready ? 100 : NG.clamp((pg.have - (pg.from || 0)) / (pg.need - (pg.from || 0)), 0, 1) * 100).toFixed(0) + '%';
    const b = $('#bRush');
    const on = s.rush.until > now, cd = s.rush.cdUntil > now;
    let t, sub = '';
    if (on) { t = `손님 ×${D.RUSH.mul} 중`; sub = fmtClock((s.rush.until - now) / 1000); }
    else if (s.rush.coupons > 0) { t = `쿠폰 손님 ×${D.RUSH.mul}`; sub = `${s.rush.coupons}장`; }
    else if (cd) { t = `손님 ×${D.RUSH.mul}`; sub = `${fmtClock((s.rush.cdUntil - now) / 1000)} 뒤`; }
    else { t = `${s.iap.adFree ? '' : '▶ '}손님 ×${D.RUSH.mul}`; sub = '3분'; }
    b.disabled = on || (cd && s.rush.coupons <= 0);
    const html = `${ic(s.rush.coupons > 0 && !on ? 'ticket' : 'rush')}<span>${esc(t)}</span><small>${esc(sub)}</small>`;
    if (b._h !== html) { b._h = html; b.innerHTML = html; }
  }
  const fmtClock = (sec) => { sec = Math.max(0, Math.ceil(sec)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; };

  // ── 알림 점 ─────────────────────────────
  function renderBadges() {
    const s = st();
    const unread = Object.values(s.letters).some((l) => !l.read);
    // 빨간 점은 정말 새로운 것만: 처음 만난 손님·안 읽은 편지·새 비밀 (단골·기념품은 이야기책 안의 "새" 표시로만)
    const newDex = D.CUSTOMERS.some((c) => G.dexFresh(s, c.id, 1));
    $('[data-open="book"] .dot').hidden = !(unread || newDex || s.tut.newSecret);
    const claim = s.attend.pending || s.daily.quests.some((q) => !q.claimed && G.questInfo(s, q).done) || (!s.daily.bonusClaimed && s.daily.quests.length && s.daily.quests.every((q) => q.claimed));
    $('[data-open="today"] .dot').hidden = !claim;
    $('[data-open="shop"] .dot').hidden = true; // 상점 단추엔 점을 띄우지 않아요
  }

  // ── 하나씩 열리는 화면 ─────────────────────
  // 처음엔 돈·장면·다음 목표·가게 탭만. 새로 열린 단추는 잠깐 반짝여요
  UI.renderOpen = function () {
    const s = st();
    const got = G.checkOpen(s), o = s.open;
    let changed = false;
    const show = (el, on) => { if (el && el.hidden === !!on) { el.hidden = !on; changed = true; } };
    show($('#boost'), o.heart || o.coupon);
    show($('#bHeart'), o.heart);
    show($('#bRush'), o.coupon);
    show($('#goal .g-strip'), o.story);
    for (const k of ['today', 'book', 'shop']) show($(`[data-open="${k}"]`), o[k]);
    for (const k of ['menu', 'decor', 'cats']) show($(`#tabs [data-tab="${k}"]`), o[k]);
    for (const k of got) {
      const el = $(`[data-open="${k}"]`) || $(`#tabs [data-tab="${k}"]`);
      if (el) { el.classList.add('fresh'); setTimeout(() => el.classList.remove('fresh'), 6000); }
    }
    if (changed) UI.layout();
  };

  // ── 아래 목록 ─────────────────────────────
  // 서랍을 열면 장면을 위로 밀어 올려 고양이·틀·주문대가 서랍 위에 보이게 (연 채로도 누를 수 있게)
  UI.openDrawer = function () {
    if (UI.drawerOpen) return;
    UI.drawerOpen = true; $('#dock').classList.add('open'); UI.dirty = true;
    requestAnimationFrame(() => {
      const cv = $('#cv'), st = $('#stage'), w = st.clientWidth || 1, px = w / 160;
      const visible = st.clientHeight - $('#dock').offsetHeight; // 서랍 위에 남는 장면 높이
      const rows = visible / px, want = 46; // 46줄(고양이 머리)부터
      const top = Math.min(want, 102 - rows); // 아래로는 102줄(주문대·진열장)까지는 보이게
      const shift = Math.max(0, (top - S.view.top) * px);
      cv.style.transform = `translateY(${-shift}px)`;
      UI.placeHint();
    });
  };
  UI.closeDrawer = function () { if (!UI.drawerOpen) return; UI.drawerOpen = false; $('#dock').classList.remove('open'); $('#cv').style.transform = ''; UI.placeHint(); };
  // quiet: 서랍은 열지 않고 탭만 바꿔요 (처음 켤 때)
  UI.setTab = function (t, quiet) {
    UI.tab = t;
    if (!quiet) UI.openDrawer();
    document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
    UI.dirty = true; $('#panel').scrollTop = 0;
  };
  function panelSignature() {
    const s = st();
    const t = UI.tab;
    if (t === 'shop') {
      const nh = G.nextHire(s);
      const hs = nh && G.hireRoom(s) ? nh + (G.canHire(s, nh) ? 'y' : Math.floor((s.money / D.CATS[nh].cost) * 10)) : '-';
      const ns = G.nextStage(s), np = G.nextPart(s);
      const gs = s.open.grow ? `|${s.shop}${ns ? (G.canStage(s) ? 'y' : Math.floor((s.money / ns.cost) * 10)) : ''}|${s.bike}${np ? (G.canPart(s) ? 'y' : Math.floor((s.money / np.cost) * 10)) : ''}` : '';
      return t + hs + gs + Object.keys(D.UPGRADES).map((id) => s.lv[id] + (G.canUp(s, id) ? 'y' : G.upLocked(s, id) ? 'L' : Math.floor((s.money / G.upCost(s, id)) * 10))).join(',') + JSON.stringify(s.pos) + s.courage.stage + s.menus.length + s.decor.length;
    }
    if (t === 'menu') return t + D.MENUS.map((m) => (s.menus.includes(m.id) ? 'o' : s.money >= m.cost ? 'y' : 'n')).join('');
    if (t === 'decor') return t + D.DECOR.map((m) => (G.has(s, m.id) ? 'o' : s.money >= m.cost ? 'y' : 'n')).join('') + JSON.stringify(s.cos) + s.hired.length;
    if (t === 'cats') return t + JSON.stringify(s.pos) + s.hired.length + (G.nextHire(s) && s.money >= D.CATS[G.nextHire(s)].cost ? 'h' : '') + s.courage.stage + Math.floor(s.courage.meets) + JSON.stringify(s.cos) + s.secrets.mochi + Object.values(D.COSMETICS).map((c) => (c.cost && s.money >= c.cost ? 1 : 0)).join('');
    return t;
  }
  function upEffect(id, lv, s) {
    const e = D.eff;
    if (id === 'paw') { const n = (l) => Math.round(G.tapBreads(s, l) * 10) / 10; return [`누를 때 ${n(lv)}개${lv ? ' · 특제 ×' + D.SPECIAL_MUL(Math.min(lv, D.SPECIALS.length)).toFixed(2) : ''}`, `${n(lv + 1)}개 · 새 특제`]; }
    if (id === 'mold') return [`틀 ${e.molds(lv)}개`, `${e.molds(lv + 1)}개`];
    if (id === 'heat') return [`한 판 ${e.bakeTime(lv).toFixed(1)}초`, `${e.bakeTime(lv + 1).toFixed(1)}초`];
    if (id === 'tray') return [`진열장 ${e.trayCap(lv)}개`, `${e.trayCap(lv + 1)}개`];
    if (id === 'sign') return [`손님 ${e.custInterval(lv).toFixed(1)}초마다`, `${e.custInterval(lv + 1).toFixed(1)}초마다`];
    if (id === 'dough') return [`붕어빵 값 ×${e.priceMul(lv).toFixed(2)}`, `×${e.priceMul(lv + 1).toFixed(2)}`];
    return ['', ''];
  }
  function renderPanel() {
    const s = st();
    const p = $('#panel');
    let h = '';
    if (UI.tab === 'shop') {
      // 한 단계 올리면 분당 얼마 늘어나는지 계산해서 보여 주고, 값에 비해 제일 좋은 것에 "추천"
      const base = G.incomePerMin(s);
      const limit = G.lastLimit;
      if (limit === 'counter' && s.pos.counter === 'kongi' && s.courage.stage <= 1) h += `<p class="note">${ic('heart', 'sm')} 지금은 콩이가 얼어서 주문대가 느려요. 콩이를 톡 눌러 응원하면 훨씬 많이 팔아요!</p>`;
      // 다음에 고용할 고양이 (빈자리가 있을 때만)
      const nh = G.nextHire(s);
      if (nh && G.hireRoom(s)) {
        const c = D.CATS[nh], p = Math.min(100, (s.money / c.cost) * 100);
        h += `<div class="item hire ${G.canHire(s, nh) ? 'can' : ''}" data-row="hire"><img class="ic catic" src="${A.catIcon(nh)}" alt="">
          <div class="it-main"><b>${esc(c.name)} 고용하기 <small>${esc(c.job)}</small></b><span>${esc(c.about)}</span></div>
          <button class="buy" data-act="hire" data-id="${nh}" style="--p:${p.toFixed(0)}%">${NG.fmt(c.cost)}</button></div>`;
      }
      // 가게 넓히기 · 자전거 부품 (모찌를 고용하면 열려요)
      if (s.open.grow) {
        const ns = G.nextStage(s);
        if (ns) {
          const p = Math.min(100, (s.money / ns.cost) * 100), nh2 = G.nextHire(s);
          // 다음 가게는 실루엣 "?" (넓히면 짠 하고 나와요)
          h += `<div class="item grow ${G.canStage(s) ? 'can' : ''}" data-row="stage"><span class="sil lkshop"><img src="${S.shopThumb(s.shop + 1, true)}" alt=""><b>?</b></span>
            <div class="it-main"><b>${esc(ns.name)}로 넓히기 <small>지금: ${esc(G.stage(s).name)}</small></b><span>고양이 자리 ${G.stage(s).seats} → ${ns.seats}${ns.seats > G.stage(s).seats && nh2 ? ` (${esc(D.CATS[nh2].name)})` : ''} · 손님 ×${ns.cust} · 값 ×${ns.price}</span><small class="muted">${esc(ns.about)}</small></div>
            <button class="buy" data-act="stage" style="--p:${p.toFixed(0)}%">${NG.fmt(ns.cost)}</button></div>`;
        }
        const np = G.nextPart(s);
        if (np) {
          const p = Math.min(100, (s.money / np.cost) * 100);
          const visit = D.VISITS.find((v) => v.req && v.req.parts === s.bike + 1 && !G.visitDone(s, v.id));
          h += `<div class="item grow ${G.canPart(s) ? 'can' : ''}" data-row="bike">${ic('bike')}
            <div class="it-main"><b>자전거 ${esc(np.name)} <small>${s.bike}/${D.BIKE_PARTS.length}</small></b><span>리어카 옆 빨간 자전거가 조립돼요${visit ? ' · 하루가 다시 와요' : ''}</span></div>
            <button class="buy" data-act="part" style="--p:${p.toFixed(0)}%">${NG.fmt(np.cost)}</button></div>`;
        }
      }
      const gains = {};
      let best = null, bestV = 0;
      for (const id of Object.keys(D.UPGRADES)) {
        if (s.lv[id] >= D.UPGRADES[id].max || G.upLocked(s, id)) continue;
        const t2 = Object.assign({}, s, { lv: Object.assign({}, s.lv, { [id]: s.lv[id] + 1 }) });
        gains[id] = Math.max(0, Math.round(G.incomePerMin(t2) - base));
        const v = gains[id] / G.upCost(s, id);
        if (gains[id] > 0 && v > bestV) { bestV = v; best = id; }
      }
      for (const id of Object.keys(D.UPGRADES)) {
        const u = D.UPGRADES[id], lv = s.lv[id], max = lv >= u.max;
        const [a, b] = upEffect(id, lv, s);
        // 다음 모습은 까만 실루엣 + "?" (몇 번 더 사면 나오는지). 이름은 나와야 알아요
        const look = D.upLook(id, lv), left = look.next ? look.next[0] - lv : 0;
        const nx = id === 'paw' && !max && lv < D.SPECIALS.length ? `<span class="nextlook"><i>다음 특제</i><span class="sil spx"><img src="${specImg(lv + 1, 1)}" alt=""><b>?</b></span><i><em>다음 번!</em></i></span>` : look.next && !max ? `<span class="nextlook prev" data-act="preview" data-id="${id}"><span class="sil"><img src="${S.lookThumb(id, look.tier + 1, true)}" alt=""><b>▶</b></span><i>다음 모습 미리 보기 · ${left <= 1 ? '<em>다음 번!</em>' : `${left}번 더`}</i></span>` : '';
        const thumb = `<img class="lk" src="${S.lookThumb(id, look.tier)}" alt="">`;
        const cost = G.upCost(s, id);
        const g = gains[id] || 0;
        const p = max ? 0 : Math.min(100, (s.money / cost) * 100);
        // 틀은 굽는 고양이가 있어야 더 놓아요
        if (!max && G.upLocked(s, id)) {
          h += `<div class="item max" data-row="${id}">${thumb}
            <div class="it-main"><b>${esc(look.name)} <small>Lv.${lv}/${u.max}</small></b><span>${esc(a)} · 굽는 고양이를 고용하면 틀을 더 놓을 수 있어요</span></div>
            <span class="done">고용 먼저</span></div>`;
          continue;
        }
        h += `<div class="item ${max ? 'max' : G.canUp(s, id) ? 'can' : ''} ${best === id ? 'rec' : ''}" data-row="${id}">${best === id ? '<i class="recb">추천</i>' : ''}${thumb}
          <div class="it-main"><b>${esc(look.name)} <small>Lv.${lv}${max ? ' (최고)' : '/' + u.max}</small></b><span>${max ? esc(a) : `${g > 0 ? `<em>분당 +${NG.fmt(g)}</em> · ` : ''}${esc(a)} → ${esc(b)}`}</span>${nx}</div>
          ${max ? '<span class="done">최고 단계</span>' : `<button class="buy" data-act="up" data-id="${id}" style="--p:${p.toFixed(0)}%">${NG.fmt(cost)}</button>`}</div>`;
      }
      h += `<p class="tip">단추를 꾹 누르고 있으면 ${HOLD_MAX}단계까지 한 번에 올려요. 단추 안이 차오르면 곧 살 수 있어요.</p>`;
    }
    if (UI.tab === 'menu') {
      for (const m of D.MENUS) {
        const own = s.menus.includes(m.id);
        h += `<div class="item ${own ? 'max' : s.money >= m.cost ? 'can' : ''}" data-row="${m.id}"><img class="ic bread" src="${A.breadIcon(m.fill, !own && s.money < m.cost)}" alt="">
          <div class="it-main"><b>${esc(m.name)} 붕어빵 <small>${NG.fmt(m.price)}</small></b><span>${esc(MENU_ABOUT[m.id] || '')}</span>${lureLine(s, m.brings)}</div>
          ${own ? '<span class="done">파는 중</span>' : `<button class="buy" data-act="menu" data-id="${m.id}">${NG.fmt(m.cost)}</button>`}</div>`;
      }
      h += `<p class="tip">메뉴가 늘면 손님이 비싼 붕어빵을 더 자주 골라요.</p>`;
    }
    if (UI.tab === 'decor') {
      // 세트마다: 5칸 줄(가진 것 밝게 · 다음 것 반짝 · 그 뒤는 실루엣) + 다음 아이템 사기
      for (const g of D.DECOR_SETS) {
        const next = G.decorNext(s, g.id), have = g.items.filter((id) => G.has(s, id)).length;
        h += `<div class="dset ${next ? '' : 'done'}"><div class="dset-h"><b>${esc(g.name)}</b><small>${have}/${g.items.length}</small></div><div class="dset-strip">`;
        g.items.forEach((id) => {
          const own = G.has(s, id), isNext = id === next;
          h += `<span class="dslot ${own ? 'own' : isNext ? 'next' : 'sil'}">${decoImg(id, !own && !isNext)}${!own && !isNext ? '<b>?</b>' : ''}</span>`;
        });
        h += '</div>';
        if (next) {
          const m = D.DECOR.find((q) => q.id === next), after = g.items[g.items.indexOf(next) + 1];
          h += `<div class="item ${s.money >= m.cost ? 'can' : ''}" data-row="${m.id}">${decoImg(m.id, false, 'ic deco')}
            <div class="it-main"><b>${esc(m.name)}</b><span>${esc(m.about)}</span>${lureLine(s, m.brings)}${after ? `<small class="nextlook">다음 ${decoImg(after, true, 'sil')} <i>?</i></small>` : `<small class="nextlook">마지막 하나! 다 모으면 ${esc(g.done.split('.')[0])}</small>`}</div>
            <button class="buy" data-act="decor" data-id="${m.id}">${NG.fmt(m.cost)}</button></div>`;
        } else h += `<p class="dset-done">✦ 세트 완성 · ${esc(g.done)}</p>`;
        h += '</div>';
      }
      // 유료 리어카 모양은 상점에만. 이미 가진 것만 여기서 쓰고 벗어요
      const ownedThemes = ['xmas', 'starry', 'goldsign'].filter((id) => s.cos.owned.includes(id));
      if (ownedThemes.length) h += `<h3 class="sub">리어카 모양 바꾸기</h3>`;
      for (const id of ownedThemes) {
        const c = D.COSMETICS[id], own = true;
        const slot = id === 'goldsign' ? 'sign' : 'theme';
        const on = s.cos.equip[slot] === id;
        h += `<div class="item ${own ? 'can' : ''}"><img class="ic deco" src="${A.decorIcon(id)}" alt="">
          <div class="it-main"><b>${esc(c.name)}</b><span>${own ? (on ? '지금 쓰는 중' : '가지고 있어요') : '상점에서 살 수 있어요 · 먼저 입어 볼 수 있어요'}</span></div>
          ${own ? `<button class="buy ${on ? 'ghost' : ''}" data-act="equip" data-id="${slot}:${id}">${on ? '벗기' : '쓰기'}</button>` : `<button class="buy ghost" data-act="tryon" data-id="${id}">입어 보기</button>`}</div>`;
      }
    }
    if (UI.tab === 'cats') {
      h += `<p class="muted cats-sum">고양이 ${s.hired.length} / ${G.seats(s)}자리 · 쓰다듬기 ${NG.fmtNum(s.stats.pets)}번</p>`;
      for (const id of s.hired) {
        const c = D.CATS[id];
        const at = Object.keys(s.pos).find((q) => s.pos[q] === id);
        // 콩이·치즈·모찌는 자리를 바꿔요 (빈자리로도). 새 알바는 자기 일자리에서
        const chips = D.MAIN_CATS.includes(id)
          ? ['left', 'counter', 'right'].map((q) => `<button class="chip ${at === q ? 'on' : ''} ${s.pos[q] ? '' : 'empty'}" data-act="pos" data-id="${q}:${id}">${D.POS[q]}${s.pos[q] ? '' : ' (빈자리)'}</button>`).join('')
          : `<span class="chip on">${esc(c.job)}</span>`;
        const job = `<small class="muted">${esc(c.job)}${c.about ? ' · ' + esc(c.about) : ''} · 쓰다듬은 횟수 ${NG.fmtNum(s.petBy[id] || 0)}번</small>`;
        let extra = '';
        if (id === 'kongi') {
          const st2 = s.courage.stage;
          const pg = G.courageProg(s), goal = pg ? pg.need : 0;
          const pct = pg ? Math.min(100, (pg.have / pg.need) * 100) : 100;
          extra = `<div class="courage"><span>용기 ${st2}단계 · ${STAGE_TEXT[st2]}</span><div class="bar"><i style="width:${pct.toFixed(0)}%"></i></div>
            <small>${goal ? (pg.unit === '응원' ? `얼어붙은 콩이 응원 ${pg.have} / ${goal}번` : `주문대에서 손님 ${pg.have} / ${goal}명`) : '다 컸어요!'}${s.courage.ready ? ' · 무언가 결심했어요…' : ''}</small></div>`;
        }
        if (id === 'mochi') extra = `<small class="muted">${G.has(s, 'cushion') ? '방석 덕에 오래 깨어 있어요' : '20초 일하고 10초 졸아요'}${s.secrets.mochi ? ' · 앞발이 파래요…?' : ''}</small>`;
        if (id === 'cheese') extra = `<small class="muted">${G.has(s, 'plate') ? '시식 접시를 먹어요' : '가끔 진열장의 붕어빵을 몰래 먹어요'}</small>`;
        const outfits = Object.entries(D.COSMETICS).filter(([, v]) => v.cat === id);
        const oh = outfits.map(([oid, v]) => {
          const own = s.cos.owned.includes(oid), on = s.cos.equip[id] === oid;
          const nm = esc(v.name.replace(/^(콩이|모찌|치즈) /, ''));
          if (own) return `<button class="chip ${on ? 'on' : ''}" data-act="equip" data-id="${id}:${oid}">${on ? '✓ ' : ''}${nm}</button>`;
          if (v.cost) return `<button class="chip cosb ${s.money >= v.cost ? 'can' : ''}" data-act="cos" data-id="${oid}">${nm} · ${NG.fmt(v.cost)}</button>`;
          if (!v.product) return `<span class="chip ghost">${nm} · ${esc(v.how)}</span>`;
          return `<button class="chip ghost" data-act="tryon" data-id="${oid}">${nm} 입어 보기</button>`;
        }).join('');
        h += `<div class="catcard"><img class="portrait" src="${A.catIcon(id, s.cos.equip[id])}" alt="">
          <div class="cc-main"><b>${c.name}</b><p>${esc(c.desc)}</p>${job}${extra}<div class="chips">${chips}</div>${oh ? `<div class="chips outfits">${oh}</div>` : ''}</div></div>`;
      }
      // 아직 고용하지 않은 고양이: 차례가 오고 자리가 있으면 바로 고용
      const rest = D.HIRE_ORDER.filter((id) => !s.hired.includes(id));
      if (rest.length) h += `<h3 class="sub">고용할 수 있는 고양이</h3>`;
      for (const id of rest) {
        const c = D.CATS[id], next = id === G.nextHire(s), room = G.hireRoom(s);
        const btn = next && room ? `<button class="buy" data-act="hire" data-id="${id}">${NG.fmt(c.cost)}</button>` : `<span class="done">${next ? '자리가 없어요' : '차례를 기다려요'}</span>`;
        h += `<div class="catcard wait ${next && room && s.money >= c.cost ? 'can' : ''}"><img class="portrait" src="${A.catIcon(id)}" alt="">
          <div class="cc-main"><b>${esc(c.name)} <small class="muted">${esc(c.job)}</small></b><p>${esc(c.desc)}</p>
          <small class="muted">${esc(c.about)}${next && !room ? ' · 가게가 넓어지면 자리가 생겨요' : ''}</small></div>${btn}</div>`;
      }
      h += `<p class="tip">자리를 누르면 서로 바꾸거나 빈자리로 옮겨요. 콩이가 주문대에 서면 손님이 붕어빵 값을 더 내요 (지금 ×${D.KONGI_TIP[s.courage.stage]}, 용기가 클수록 더). 옷은 가게 돈으로 사요 (능력치는 그대로).</p>`;
    }
    p.innerHTML = h;
  }

  // ── 창 (모달) ─────────────────────────────
  const stack = [];
  UI.modalOpen = () => stack.length > 0;
  UI.modal = function (html, opts) {
    opts = opts || {};
    const el = document.createElement('div');
    el.className = 'modal ' + (opts.cls || '');
    el.innerHTML = `<div class="m-box">${opts.noX ? '' : '<button class="m-x" aria-label="닫기">✕</button>'}${html}</div>`;
    document.body.appendChild(el);
    stack.push({ el, opts });
    requestAnimationFrame(() => el.classList.add('show'));
    const openedAt = performance.now();
    el.addEventListener('click', (e) => {
      // 이야기를 넘기던 연타가 막 뜬 창을 바로 닫거나 누르지 않게 잠깐 기다려요
      if (performance.now() - openedAt < MODAL_GUARD) return;
      if ((e.target === el && !opts.noBackdrop) || e.target.closest('.m-x')) { UI.close(el); return; }
      const a = e.target.closest('[data-act-g]');
      if (a && opts.onAct) opts.onAct(a.dataset.actG, a.dataset.id, a);
      if (e.target.closest('[data-close]')) UI.close(el);
    });
    return el;
  };
  UI.close = function (el) {
    const i = stack.findIndex((m) => m.el === el); if (i < 0) return;
    const m = stack.splice(i, 1)[0];
    m.el.classList.remove('show'); setTimeout(() => m.el.remove(), 160);
    if (m.opts.onClose) m.opts.onClose();
  };
  UI.closeTop = function () { if (!stack.length) return false; UI.close(stack[stack.length - 1].el); return true; };
  UI.closeAll = function () { while (stack.length) UI.close(stack[stack.length - 1].el); };

  UI.open = function (what) {
    if (what === 'book') return openBook('story');
    if (what === 'today') return openToday();
    if (what === 'shop') return openShop();
    if (what === 'settings') return openSettings();
  };

  // ── 이야기책 ─────────────────────────────
  function openBook(tab) {
    const el = UI.modal(`<h2>${ic('book')} 이야기책</h2><div class="btabs">
      <button data-bt="story">이야기</button><button data-bt="side">뒷이야기</button><button data-bt="dex">손님</button><button data-bt="letters">편지</button><button data-bt="secrets">비밀</button><button data-bt="combo">조합</button><button data-bt="special">특제</button></div><div class="bbody"></div>`, { cls: 'tall' });
    const body = $('.bbody', el);
    const show = (t) => {
      el.querySelectorAll('[data-bt]').forEach((b) => b.classList.toggle('on', b.dataset.bt === t));
      body.innerHTML = { story: bookStory, side: bookSide, dex: bookDex, letters: bookLetters, secrets: bookSecrets, combo: bookCombo, special: bookSpecial }[t]();
      body.scrollTop = 0;
      if (t === 'dex') G.dexSeeAll(st());
      if (t === 'secrets') st().tut.newSecret = false;
    };
    el.querySelectorAll('[data-bt]').forEach((b) => b.addEventListener('click', () => { AU.fx('page'); show(b.dataset.bt); }));
    body.addEventListener('click', (e) => {
      const r = e.target.closest('[data-replay]'); if (r) { UI.close(el); game.replay(r.dataset.replay); return; }
      const sd = e.target.closest('[data-side]');
      if (sd) {
        UI.close(el); game.openSide(sd.dataset.side);
        return;
      }
      const d = e.target.closest('[data-dex]'); if (d) { dexDetail(d.dataset.dex); return; }
      const l = e.target.closest('[data-letter]'); if (l) { readLetter(l.dataset.letter); setTimeout(() => show('letters'), 50); }
    });
    show(tab);
  }
  // 꾸미기 그림: 세트 새 아이템은 art-decor.js 그림, 예전 7개는 원래 아이콘 (실루엣은 CSS로)
  function decoImg(id, sil, cls) {
    const nu = A.decoIcon && A.decoIcon(id, sil);
    return `<img class="${cls || ''} ${!nu && sil ? 'silf' : ''}" src="${nu || A.decorIcon(id)}" alt="">`;
  }
  UI.decoImg = decoImg;
  // 세트 완성 카드
  UI.revealSet = function (setId) {
    const g = D.DECOR_SETS.find((q) => q.id === setId); if (!g) return;
    const n = D.DECOR_SETS.filter((q) => G.setDone(st(), q.id)).length;
    UI.modal(`<div class="reveal combo"><p class="muted">세트 완성! (${n}/${D.DECOR_SETS.length})</p><div class="rv-img cmbimg"><span class="cparts big setrow">${g.items.map((id) => `<span class="cpi">${decoImg(id)}</span>`).join('')}</span></div>
      <h2>${esc(g.name)}</h2><p class="rv-line">${esc(g.done)}</p><button class="btn wide hot" data-close>좋아요!</button></div>`, { cls: 'rv' });
  };
  // 조합: 찾은 건 이름·효과, 못 찾은 건 ??? + 힌트 (몇 개 갖췄는지)
  // 조합 재료 그림: 가진 건 밝게, 아직 없는 건 까만 실루엣 (찾은 조합은 다 밝게)
  function partImg(p, show) {
    let src;
    if (p.kind === 'look') src = S.lookThumb(p.id, p.tier, !show);
    else if (p.kind === 'cat') src = A.catIcon(p.id);
    else if (p.kind === 'decor') src = A.decorIcon(p.id);
    else if (p.kind === 'menu') src = A.breadIcon(D.MENUS.find((m) => m.id === p.id).fill);
    else src = A.catIcon(D.COSMETICS[p.id].cat, p.id);
    return `<span class="cpi ${p.kind} ${show ? '' : 'sil'}"><img src="${src}" alt=""></span>`;
  }
  const comboParts = (s, c, all) => G.comboParts(s, c).map((p) => partImg(p, all || p.have)).join('<i>+</i>');
  function bookCombo() {
    const s = st();
    const got = D.COMBOS.filter((c) => G.combo(s, c.id)).length;
    let h = `<p class="muted">같이 갖추면 숨은 효과가 터져요. 밝은 그림은 이미 가진 것. ${got}/${D.COMBOS.length} 찾음</p><ul class="vlist combo">`;
    for (const c of D.COMBOS) {
      const has = G.comboParts(s, c).filter((p) => p.have).length, all = G.comboParts(s, c).length;
      if (G.combo(s, c.id)) h += `<li class="seen"><span class="cparts">${comboParts(s, c, true)}</span><span><b>✦ ${esc(c.name)}</b>${G.comboOn(s, c.id) ? '' : ' <small class="muted">(지금은 꺼짐)</small>'}<small>${esc(c.about)}</small></span></li>`;
      else h += `<li class="locked"><span class="cparts">${comboParts(s, c)}</span><span>???${has ? ` <small class="near">${has}/${all} 갖춤</small>` : ''}<small>힌트: ${esc(c.hint)}</small></span></li>`;
    }
    return h + '</ul>';
  }
  // 특제 붕어빵 그림 (data URL, sil 1 = 실루엣)
  const specCache = {};
  function specImg(tier, sil) {
    const k = tier + ':' + (sil || 0);
    if (!specCache[k]) { const c = A.special(tier, sil); specCache[k] = c ? c.toDataURL() : ''; }
    return specCache[k];
  }
  UI.specImg = specImg;
  // 특제 도감: 구워 본 것은 그림·이름, 다음 하나는 실루엣, 그 뒤는 물음표
  function bookSpecial() {
    const s = st(), seen = s.specSeen || 0, N = D.SPECIALS.length;
    let h = `<p class="muted">앞발 힘을 올리면 새 특제 붕어빵이 열려요. 톡톡 눌러 구운 붕어빵이 가끔 특제가 되고, 손님이 고른 맛 그대로 값을 더 받아요. ${seen}/${N}</p><div class="spgrid">`;
    for (let k = 1; k <= N; k++) {
      const sp = D.SPECIALS[k - 1];
      if (k <= seen) h += `<div class="spc seen"><img src="${specImg(k)}" alt=""><b>${esc(sp.name)}</b><small>${esc(sp.line)}</small><i>×${D.SPECIAL_MUL(k).toFixed(2)}</i></div>`;
      else if (k === seen + 1) h += `<div class="spc next"><img src="${specImg(k, 1)}" alt=""><b>???</b><small>앞발 힘 ${k}단계에 열려요</small></div>`;
      else h += `<div class="spc locked"><span>?</span></div>`;
    }
    return h + '</div>';
  }
  // 새 특제 붕어빵 카드
  UI.revealSpecial = function (tier) {
    const sp = D.SPECIALS[tier - 1]; if (!sp) return;
    const nx = D.SPECIALS[tier];
    UI.modal(`<div class="reveal special"><p class="muted">새 특제 붕어빵! (${tier}/${D.SPECIALS.length})</p><div class="rv-img"><img src="${specImg(tier)}" alt="" style="object-fit:contain"></div>
      <h2>${esc(sp.name)}</h2><p class="rv-line">${esc(sp.line)}</p><p class="rv-line"><small>손님이 고른 맛 그대로 특제로 구워서 값을 <b>×${D.SPECIAL_MUL(tier).toFixed(2)}</b> 받아요</small></p>
      ${nx ? `<div class="rv-next"><span class="sil spx"><img src="${specImg(tier + 1, 1)}" alt=""></span><span>다음 특제는… 앞발 힘 ${tier + 1}단계</span></div>` : '<div class="rv-next"><span>특제 붕어빵을 전부 구웠어요!</span></div>'}
      <button class="btn wide hot" data-close>좋아요!</button></div>`, { cls: 'rv' });
  };
  // 조합 발견 카드
  UI.revealCombo = function (id) {
    const c = D.COMBOS.find((q) => q.id === id); if (!c) return;
    const s = st(), got = D.COMBOS.filter((q) => G.combo(s, q.id)).length;
    UI.modal(`<div class="reveal combo"><p class="muted">조합 발견! (${got}/${D.COMBOS.length})</p><div class="rv-img cmbimg"><span class="cparts big">${comboParts(s, c, true)}</span></div>
      <h2>${esc(c.name)}</h2><p class="rv-line">${esc(c.about)}</p><div class="rv-next"><span>아직 ${D.COMBOS.length - got}개가 숨어 있어요 · 이야기책 「조합」에 힌트</span></div>
      <button class="btn wide hot" data-close>좋아요!</button></div>`, { cls: 'rv' });
  };
  // 가게 특기 셋 중 하나 고르기 (닫아도 첫 번째로 골라요)
  UI.pickPerk = function (list) {
    return new Promise((res) => {
      const s = st();
      let done = false;
      const el = UI.modal(`<div class="reveal perk"><p class="muted">가게가 커졌어요! 특기를 하나 골라요</p><h2>어떤 가게가 될까요?</h2>
        <div class="perks">${list.map((p) => `<button class="perkc" data-act-g="perk" data-id="${p.id}">${ic(p.icon)}<b>${esc(p.name)}</b><small>${esc(p.about)}</small>${G.perkN(s, p.id) ? `<i>가진 것 ${G.perkN(s, p.id)}</i>` : ''}</button>`).join('')}</div></div>`, {
        noX: true, noBackdrop: true,
        onAct: (a, id) => { if (done) return; done = true; UI.close(el); const p = D.PERKS.find((q) => q.id === id); UI.toast(`가게 특기 「${p.name}」! ${p.about}`, 'star'); res(id); },
        onClose: () => { if (!done) { done = true; res(list[0].id); } },
      });
    });
  };
  // 뒷이야기: 고양이를 고용하거나 손님을 만나면 가게 돈으로 열어요 (하루 이야기는 팔지 않아요)
  function bookSide() {
    const s = st();
    let h = `<p class="muted">고양이와 손님들의 짧은 이야기. 날마다 하나씩 찾아와요. (오늘은 ${G.storyDay(s)}일째)</p><ul class="vlist side">`;
    // 새 알바가 온 날 (고용하면 바로 열려요, 돈 안 들어요)
    for (const id of D.HIRE_ORDER.slice(2)) if (G.hired(s, id) && D.HIRE_SCENES[id]) h += `<li class="seen"><img class="sic" src="${A.catIcon(id)}" alt=""><span>${esc(D.CATS[id].name)}${NG.josa(D.CATS[id].name, '이', '가')} 온 날</span><button class="btn sm ghost" data-replay="hire_${id}">다시 보기</button></li>`;
    for (const x of D.SIDE.slice().sort((p, q) => G.dayOf('side:' + p.id) - G.dayOf('side:' + q.id))) { // 오는 날 차례로
      const icon = x.need.cat ? A.catIcon(x.need.cat) : A.custIcon(x.need.cust, (s.dex[x.need.cust] || 0) > 0);
      if (G.sideOpen(s, x.id)) h += `<li class="seen"><img class="sic" src="${icon}" alt=""><span>${esc(x.title)}</span><button class="btn sm ghost" data-replay="side_${x.id}">다시 보기</button></li>`;
      else if (G.sideReady(s, x)) h += `<li class="next"><img class="sic" src="${icon}" alt=""><span>${esc(x.title)}</span><button class="btn sm hot" data-side="${x.id}">${ic('book', 'xs')} 보기</button></li>`;
      else if (G.sideMet(s, x)) h += `<li class="locked"><img class="sic" src="${icon}" alt=""><span>${esc(x.title)}</span><small>${G.dayOf('side:' + x.id)}일째에 와요</small></li>`;
      else {
        const who = (x.need.cat ? `${D.CATS[x.need.cat].name}${NG.josa(D.CATS[x.need.cat].name, '을', '를')} 고용하면` : '어떤 손님을 만나면') + ` · ${G.dayOf('side:' + x.id)}일째부터`;
        h += `<li class="locked">${ic('lock', 'sm')}<span>???</span><small>${esc(who)}</small></li>`;
      }
    }
    return h + '</ul>';
  }
  function bookStory() {
    const s = st(), now = NG.now();
    let h = `<div class="chap"><b>${esc(D.CHAPTERS[0].title)}</b><span>${esc(D.CHAPTERS[0].sub)}</span></div><ul class="vlist">`;
    h += `<li class="seen"><span>프롤로그 · 비 오는 밤</span><button class="btn sm ghost" data-replay="prologue">다시 보기</button></li>`;
    if (G.hired(s, 'cheese')) h += `<li class="seen"><span>치즈가 온 날</span><button class="btn sm ghost" data-replay="hire_cheese">다시 보기</button></li>`;
    if (G.hired(s, 'mochi')) h += `<li class="seen"><span>모찌가 온 날</span><button class="btn sm ghost" data-replay="hire_mochi">다시 보기</button></li>`;
    for (const g of D.SHOP_STAGES.slice(1, s.shop + 1)) h += `<li class="seen"><span>${esc(g.name)}</span><button class="btn sm ghost" data-replay="stage_${g.id}">다시 보기</button></li>`;
    D.VISITS.forEach((v, i) => {
      if (G.visitDone(s, v.id)) h += `<li class="seen"><span>${i + 1}. ${esc(v.title)}</span><button class="btn sm ghost" data-replay="${v.id}">다시 보기</button></li>`;
      else if (i === s.story.visit) {
        const nv = G.nextVisit(s);
        const left = nv && nv.readyAt ? (nv.readyAt - now) / 1000 : 0;
        h += `<li class="next"><span>${i + 1}. ${esc(v.title)}</span><small>${nv && !nv.met ? '조건이 남았어요' : left > 0 && nv.dayGate ? `${G.dayOf(v.id)}일째 (${dayWord(s, v.id)})` : left > 0 ? '하루가 오기까지 ' + NG.fmtTime(left) : '곧 와요!'}</small></li>`;
      } else h += `<li class="locked">${ic('lock', 'sm')}<span>${i + 1}. ???</span></li>`;
    });
    h += s.story.chapterDone ? `<li class="seen"><span>끝. 빨간 자전거</span><button class="btn sm ghost" data-replay="finale">다시 보기</button></li>` : `<li class="locked">${ic('lock', 'sm')}<span>끝. ???</span></li>`;
    h += '</ul>';
    for (const c of D.CHAPTERS.slice(1)) {
      const open = s.story.chapterDone && c.id === 2;
      h += `<div class="chap tease ${open ? '' : 'locked'}"><img src="${teaserURL(c.id)}" alt=""><div><b>${esc(c.title)}</b><span>${open ? esc(c.sub) : '???'}</span><small>${esc(open ? '본편은 준비 중이에요. 업데이트를 기다려 주세요.' : c.locked)}</small>${open ? `<button class="btn sm ghost" data-replay="tease2">예고 보기</button>` : ''}</div></div>`;
    }
    return h;
  }
  function teaserURL(n) {
    return A.toURL('teaser' + n, 160, 150, (x) => {
      A.PANELS['tease' + n](x, 1, 0);
      if (!st().story.chapterDone || n === 3) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(20,16,30,.82)'; x.fillRect(0, 0, 160, 150); }
    });
  }
  function bookDex() {
    const s = st();
    const met = D.CUSTOMERS.filter((c) => s.dex[c.id] > 0).length;
    let h = `<p class="muted">만난 손님 ${met} / ${D.CUSTOMERS.length} · 기념품 ${s.gifts.length}개 (하나마다 붕어빵 값 +1%)</p><div class="dex">`;
    for (const c of D.CUSTOMERS) {
      const n = s.dex[c.id] || 0;
      const reg = n >= D.REGULAR_AT;
      const fresh = G.dexFresh(s, c.id);
      h += `<button class="dx ${n ? '' : 'unknown'} ${c.rare ? 'rare' : ''}" data-dex="${c.id}"><img src="${A.custIcon(c.id, n > 0)}" alt=""><b>${n ? esc(c.name) : '???'}</b><small>${n ? (reg ? '★ 단골' : n + '번') : c.rare ? '희귀' : ''}</small>${n ? '' : lureHint(s, c.id, true)}${s.gifts.includes(c.id) ? `<i class="gift">${ic('gift', 'xs')}</i>` : ''}${fresh ? '<i class="new">새</i>' : ''}</button>`;
    }
    return h + '</div>';
  }
  // 못 만난 손님 칸: "○○를 들이면 올지도?" (이미 들였으면 "곧 올지도 몰라요")
  function lureHint(s, id, short) {
    const l = G.lureOf(id); if (!l) return '';
    const nm = short ? l.item.name : l.name;
    const t = G.lured(s, id) ? (short ? '곧 올지도!' : `${nm}${NG.josa(nm, '을', '를')} 들였어요. 곧 올지도 몰라요!`) : `${nm}${NG.josa(nm, '을', '를')} 들이면 올지도?`;
    return short ? `<em class="dxh">${esc(t)}</em>` : esc(t);
  }
  function dexDetail(id) {
    const s = st(), c = D.CUSTOMERS.find((q) => q.id === id), n = s.dex[id] || 0;
    const hint = c.night ? '눈 오는 밤에만 온대요.' : c.rare ? '아주 가끔 와요. 가게가 유명해질수록 자주 와요.' : '가게를 열어 두면 언젠가 와요.';
    const lh = lureHint(s, id);
    if (!n) { UI.modal(`<h2>??? 손님</h2><div class="dx-big"><img src="${A.custIcon(id, false)}" alt=""></div>${lh ? `<p><b>${lh}</b></p>` : ''}<p class="muted">${esc(hint)}</p>`); return; }
    UI.modal(`<h2>${esc(c.name)}</h2><div class="dx-big"><img src="${A.custIcon(id, true)}" alt=""></div>
      <p class="muted">${n}번 왔어요${n >= D.REGULAR_AT ? ' · ★ 단골' : ` · ${D.REGULAR_AT}번 오면 단골이 돼요`}</p>
      <p>· ${esc(c.lines[0])}</p><p>${n >= D.REGULAR_AT ? '· ' + esc(c.lines[1]) : `<span class="muted">· 단골이 되면 이야기가 하나 더 열려요 (${n}/${D.REGULAR_AT})</span>`}</p>
      <p>${s.gifts.includes(id) ? `${ic('gift', 'sm')} 기념품: <b>${esc(c.gift)}</b> (붕어빵 값 +1%)` : '<span class="muted">가끔 기념품을 두고 가요.</span>'}</p>`);
  }
  function bookLetters() {
    const s = st();
    const order = ['l1', 'l2', 'l3', 'l4', 'l5', 'grandma', 'mania', 'dev'];
    let h = '<div class="letters">';
    for (const id of order) {
      const L = s.letters[id], d = D.LETTERS[id];
      if (L) h += `<button class="lt ${L.read ? '' : 'unread'}" data-letter="${id}">${ic('letter')}<b>${esc(d.title)}</b><small>${esc(d.from)}</small>${L.read ? '' : '<i class="dot"></i>'}</button>`;
      else if (id !== 'dev') h += `<div class="lt sealed">${ic('lock', 'sm')}<b>???</b><small>아직 안 온 편지</small></div>`;
    }
    return h + '</div>';
  }
  function readLetter(id) {
    const s = st(), d = D.LETTERS[id];
    s.letters[id].read = true; game.save();
    AU.fx('letter');
    UI.modal(`<div class="paper"><b>${esc(d.title)}</b><p>${esc(d.body).replace(/\n/g, '<br>')}</p><small>- ${esc(d.from)}</small></div>`, { cls: 'letter' });
  }
  function bookSecrets() {
    const s = st();
    const HINTS = { mochi: ['잠든 고양이를 살살 쓰다듬으면…?', '그림 그리는 손님이 단골이 되면…', '1장이 끝나면…'], cheese: ['주문대 위에 가끔 뭔가 놓여 있어요.', '한 번 더 찾아보세요.', '요리사 손님이 단골이 되면…'] };
    let h = '';
    for (const key of ['mochi', 'cheese']) {
      const sec = D.SECRETS[key], got = s.secrets[key];
      h += `<div class="secret"><b>${ic('secret', 'sm')} ${got ? esc(sec.title) : '???'} <small>${got}/3</small></b><ol>`;
      sec.parts.forEach((p, i) => { h += i < got ? `<li>${esc(p)}</li>` : `<li class="muted">??? <small>${esc(HINTS[key][i])}</small></li>`; });
      h += '</ol></div>';
    }
    return h;
  }

  // ── 오늘 (출석·할 일) ─────────────────────────
  function openToday() {
    const s = st();
    G.refreshDaily(s);
    const el = UI.modal(`<h2>${ic('cal')} 오늘</h2><div class="tbody"></div>`, { cls: 'tall' });
    const body = $('.tbody', el);
    const draw = () => {
      let h = '<h3 class="sub">출석 선물 (7일)</h3><div class="attend">';
      D.ATTEND.forEach((r, i) => {
        const day = i + 1;
        const got = day < s.attend.count || (day === s.attend.count && !s.attend.pending);
        const today = day === s.attend.count && s.attend.pending;
        const icn = r.type === 'money' ? 'coin' : r.type === 'rush' ? 'ticket' : 'gift';
        h += `<div class="ad ${got ? 'got' : ''} ${today ? 'today' : ''} ${day === 7 ? 'big' : ''}"><small>${day}일</small>${ic(icn)}<span>${r.type === 'rush' ? '쿠폰 ' + r.n : r.type === 'money' ? r.min + '분치' : '방울 목걸이'}</span>${got ? '<i>✓</i>' : ''}</div>`;
      });
      h += '</div>';
      if (s.attend.pending) h += `<button class="btn wide hot" data-t="attend">오늘 선물 받기</button>`;
      h += '<h3 class="sub">오늘의 할 일</h3>';
      s.daily.quests.forEach((q, i) => {
        const info = G.questInfo(s, q);
        h += `<div class="quest ${q.claimed ? 'claimed' : ''}"><div><b>${esc(info.text)}</b><div class="bar"><i style="width:${((info.prog / q.n) * 100).toFixed(0)}%"></i></div><small>${info.def.money ? NG.fmt(Math.max(0, info.prog)) : Math.max(0, info.prog)} / ${info.def.money ? NG.fmt(q.n) : q.n} · 보상 ${NG.fmt(q.reward)}</small></div>
          ${q.claimed ? '<span class="done">받음</span>' : `<button class="btn sm" data-t="q" data-i="${i}" ${info.done ? '' : 'disabled'}>받기</button>`}</div>`;
      });
      const all = s.daily.quests.every((q) => q.claimed);
      h += `<div class="quest bonus"><div><b>세 개 다 하면</b><small>손님 몰려오기 쿠폰 1장</small></div>${s.daily.bonusClaimed ? '<span class="done">받음</span>' : `<button class="btn sm" data-t="bonus" ${all ? '' : 'disabled'}>받기</button>`}</div>`;
      h += '<p class="tip">할 일은 매일 자정(한국 시간)에 바뀌어요.</p>';
      body.innerHTML = h;
    };
    body.addEventListener('click', (e) => {
      const b = e.target.closest('[data-t]'); if (!b) return;
      if (b.dataset.t === 'attend') { const r = G.claimAttend(s); if (r) AU.fx('gift'); }
      if (b.dataset.t === 'q') { const m = G.claimQuest(s, Number(b.dataset.i)); if (m) AU.fx('buy'); }
      if (b.dataset.t === 'bonus') { if (G.claimDailyBonus(s)) AU.fx('gift'); }
      game.save(); draw();
    });
    draw();
  }

  // ── 상점 (인앱 결제) ─────────────────────────
  function openShop() {
    const s = st();
    s.tut.shopSeen = true;
    const el = UI.modal(`<h2>${ic('shop')} 냥어빵 상점</h2><p class="muted">혼자 만드는 게임이에요. 사 주시면 2장을 더 빨리 만들 수 있어요.</p><div class="sbody"></div>
      ${PF.native ? '<button class="btn ghost wide" data-s="restore">예전에 산 것 다시 받기</button>' : ''}`, { cls: 'tall' });
    const body = $('.sbody', el);
    const draw = () => {
      let h = '';
      // "광고 없이 보상 받기"는 광고를 한 번이라도 본 뒤에 맨 위로 (그 전엔 아래쪽)
      // 맨 위는 냥 꾸러미 (다 산 첫 장사 꾸러미는 숨겨요), 그 아래 복고양이·광고 없이·옷
      const packs = D.PRODUCTS.filter((p) => p.pack && !(p.id === 'starter' && s.iap.starter));
      const list = D.PRODUCTS.filter((p) => !p.pack);
      if ((s.stats.ads || 0) < 1) { const i = list.findIndex((p) => p.id === 'remove_ads'); list.push(list.splice(i, 1)[0]); list.push(list.splice(list.findIndex((p) => p.id === 'tip'), 1)[0]); }
      const g = G.nextGoal(s);
      h += `<h3 class="shd">${ic('coin', 'sm')} 냥 꾸러미</h3><p class="muted shd2">가게가 클수록 많이 들어와요${g && !g.wait && s.money < g.cost ? ` · 다음 「${esc(g.name)}」까지 ${NG.fmt(g.cost - s.money)}` : ''}</p>`;
      for (const p of packs) {
        const amt = G.packAmount(s, p.id), un = G.packReach(s, p.id);
        h += `<div class="prod pack">${p.badge ? `<i class="badge">${esc(p.badge)}</i>` : ''}<img class="pp" src="${productPic(p)}" alt="">
          <div class="pm"><b>${esc(p.name)}</b><em class="amt">+${NG.fmt(amt)}</em><span>${esc(p.about)}</span>${un ? `<span class="unl">${un.n > 1 ? `이걸로 「${esc(un.first.name)}」부터 「${esc(un.last.name)}」까지 ${un.n}개 바로!` : `이걸로 「${esc(un.first.name)}」 바로!`}</span>` : ''}<div class="pb"><button class="btn sm hot" data-s="buy" data-id="${p.id}">${esc(PF.price(p.id))}</button></div></div></div>`;
      }
      h += `<h3 class="shd">${ic('star', 'sm')} 가게 꾸미기·응원</h3>`;
      for (const p of list) {
        const owned = p.type === 'once' && ownsProduct(s, p.id);
        const pic = productPic(p);
        const tryBtn = p.cosmetic && !owned ? `<button class="btn sm ghost" data-s="try" data-id="${p.cosmetic}">입어 보기</button>` : '';
        h += `<div class="prod ${owned ? 'owned' : ''}">${p.badge ? `<i class="badge">${esc(p.badge)}</i>` : ''}<img class="pp" src="${pic}" alt="">
          <div class="pm"><b>${esc(p.name)}</b><span>${esc(p.about)}</span><div class="pb">${tryBtn}${owned ? '<span class="done">가지고 있어요 ✓</span>' : `<button class="btn sm hot" data-s="buy" data-id="${p.id}">${esc(PF.price(p.id))}</button>`}</div></div></div>`;
      }
      body.innerHTML = h;
    };
    el.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-s]'); if (!b) return;
      if (b.dataset.s === 'try') { UI.close(el); UI.tryOn(b.dataset.id); return; }
      if (b.dataset.s === 'buy') { b.disabled = true; const ok = await PF.buy(b.dataset.id); if (ok) { game.grant(b.dataset.id); draw(); } else b.disabled = false; }
      if (b.dataset.s === 'restore') { const list = await PF.restore(); if (list === null) UI.toast('다시 받기를 하지 못했어요.'); else { list.forEach((id) => game.grant(id, true)); UI.toast(list.length ? `${list.length}개를 다시 받았어요.` : '다시 받을 것이 없어요.'); draw(); } }
    });
    draw();
  }
  function ownsProduct(s, id) {
    if (id === 'remove_ads') return s.iap.adFree;
    if (id === 'supporter') return s.iap.supporter;
    if (id === 'lucky') return s.iap.lucky;
    if (id === 'starter') return s.iap.starter;
    const p = D.PRODUCTS.find((q) => q.id === id);
    return p && p.cosmetic ? s.cos.owned.includes(p.cosmetic) : false;
  }
  UI.ownsProduct = ownsProduct;
  function productPic(p) {
    if (p.cosmetic) { const c = D.COSMETICS[p.cosmetic]; if (c.cat) return A.catIcon(c.cat, p.cosmetic); return A.decorIcon(p.cosmetic); }
    if (p.id === 'remove_ads') return A.icon('ad', 3);
    if (p.id === 'supporter') return A.catIcon('kongi', 'scarf');
    if (p.id === 'tip') return A.breadIcon('#f3dc8a');
    if (p.id === 'starter') return A.icon('gift', 3);
    if (p.id === 'nyang_s') return A.icon('pouch', 3);
    if (p.id === 'nyang_m') return A.icon('bundle', 3);
    if (p.id === 'nyang_l') return A.icon('chest', 3);
    if (p.id === 'lucky') return A.toURL('luckyIcon', 9 * A.HD, 12 * A.HD, (x) => x.drawImage(A.lucky(1), 0, 0));
    return A.icon('star', 3);
  }

  // 입어 보기: 20초 동안 장면에 미리 보여 줘요
  let tryTimer = null;
  UI.tryOn = function (cos) {
    const c = D.COSMETICS[cos];
    const prod = D.PRODUCTS.find((p) => p.cosmetic === cos || (cos === 'goldsign' && p.id === 'supporter'));
    S.preview = c.cat ? { cat: c.cat, cos } : c.theme ? { theme: cos } : { sign: cos };
    const bar = $('#tryBar');
    bar.hidden = false;
    bar.innerHTML = `<span>${esc(c.name)} 입어 보는 중</span>${prod ? `<button class="btn sm hot" data-tb="buy">${esc(PF.price(prod.id))}</button>` : ''}<button class="btn sm ghost" data-tb="stop">그만</button>`;
    bar.onclick = async (e) => {
      const b = e.target.closest('[data-tb]'); if (!b) return;
      if (b.dataset.tb === 'buy') { const ok = await PF.buy(prod.id); if (ok) { game.grant(prod.id); const slot = c.cat || (c.theme ? 'theme' : 'sign'); st().cos.equip[slot] = cos; } }
      endTry();
    };
    clearTimeout(tryTimer); tryTimer = setTimeout(endTry, 20000);
    AU.fx('gift');
    window.scrollTo(0, 0);
  };
  function endTry() { S.preview = null; $('#tryBar').hidden = true; clearTimeout(tryTimer); UI.dirty = true; }

  // ── 설정 ─────────────────────────────
  function openSettings() {
    const s = st();
    const el = UI.modal(`<h2>${ic('gear')} 설정</h2>
      <label class="tog"><span>${ic('music', 'sm')} 배경음악</span><input type="checkbox" data-k="music" ${s.settings.music ? 'checked' : ''}></label>
      <label class="tog"><span>${ic('sfx', 'sm')} 효과음</span><input type="checkbox" data-k="sfx" ${s.settings.sfx ? 'checked' : ''}></label>
      ${PF.native ? `<label class="tog"><span>${ic('clock', 'sm')} 하루가 오면 알림</span><input type="checkbox" data-k="notify" ${s.settings.notify !== false ? 'checked' : ''}></label>` : ''}
      <div class="links"><button class="btn ghost wide" data-g="privacy">개인정보처리방침</button><button class="btn ghost wide" data-g="credits">만든 사람·글꼴</button><button class="btn ghost wide danger" data-g="reset">처음부터 다시 하기</button></div>
      <p class="muted center">냥어빵 v${D.VERSION}</p>`);
    el.addEventListener('change', (e) => {
      const k = e.target.dataset.k; if (!k) return;
      s.settings[k] = e.target.checked;
      if (k === 'music') AU.setMusic(e.target.checked);
      if (k === 'sfx') AU.setSfx(e.target.checked);
      if (k === 'notify' && e.target.checked) PF.askNotify();
      game.save();
    });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-g]'); if (!b) return;
      if (b.dataset.g === 'privacy') UI.modal('<h2>개인정보처리방침</h2><iframe class="doc" src="privacy.html"></iframe>', { cls: 'tall' });
      if (b.dataset.g === 'credits') UI.modal(`<h2>만든 사람</h2><p>기획·그림·음악·코드: 냥어빵 (혼자 만들었어요)</p><p>도트 그림과 8비트 음악은 모두 코드로 직접 만들었어요.</p><p>글꼴: 갈무리 Galmuri (SIL Open Font License 1.1, quiple)</p><p class="muted">이 게임은 실제 사람·가게와 관계없는 이야기예요.</p>`);
      if (b.dataset.g === 'reset') {
        UI.confirm('처음부터 다시 할까요?', '가게·이야기·도감이 모두 지워져요. 산 아이템은 상점의 "다시 받기"로 되찾을 수 있어요.', '지우고 다시 하기', () => {
          UI.confirm('정말 지울까요?', '되돌릴 수 없어요.', '네, 지울래요', () => game.reset());
        });
      }
    });
  }
  UI.confirm = function (title, text, yes, onYes) {
    UI.modal(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="row2"><button class="btn ghost" data-close>그만두기</button><button class="btn danger" data-close data-act-g="yes">${esc(yes)}</button></div>`, { onAct: (a) => a === 'yes' && onYes() });
  };

  // ── 돌아왔을 때 ─────────────────────────────
  // 콩이 일기 한 줄: 본 하루 방문 수에 맞는 묶음에서 날마다 하나씩 (같은 날엔 같은 줄)
  UI.diaryLine = function (s) {
    const L = s.story.chapterDone ? D.DIARY_END : D.DIARY[Math.min(s.story.visit, D.DIARY.length - 1)];
    const day = Math.floor((NG.now() + 9 * 3600000) / 86400000);
    return L[day % L.length];
  };
  // 아직 안 된 하루 방문 조건을 짧게: ['콩이 용기 1단계', '자전거 바퀴']
  UI.visitNeeds = function (s, r) {
    const out = [];
    if (!r) return out;
    if (r.hired && !G.hired(s, r.hired)) out.push(`${D.CATS[r.hired].name} 고용`);
    if (r.cats && s.hired.length < r.cats) out.push(`고양이 ${r.cats}마리`);
    if (r.menu && !s.menus.includes(r.menu)) out.push(`${D.MENUS.find((m) => m.id === r.menu).name} 메뉴`);
    if (r.stage && s.courage.stage < r.stage) out.push(`콩이 용기 ${r.stage}단계`);
    if (r.parts && s.bike < r.parts) out.push(`자전거 ${D.BIKE_PARTS[r.parts - 1].name}`);
    if (r.shop && s.shop < r.shop) out.push(D.SHOP_STAGES[r.shop].name);
    if (r.decor && !G.has(s, r.decor)) out.push(D.DECOR.find((d) => d.id === r.decor).name);
    return out;
  };
  // 다음 하루 예고 한 줄
  UI.visitTeaser = function (s) {
    const nv = G.nextVisit(s);
    if (!nv) return G.nextPart(s) ? `자전거 부품을 다 모으면 하루에게 선물할 수 있어요 (${s.bike}/${D.BIKE_PARTS.length})` : '';
    const left = (nv.readyAt - NG.now()) / 1000;
    if (nv.daily) return left > 0 ? `하루가 ${NG.fmtTime(left)} 뒤에 또 놀러 와요` : '하루가 곧 놀러 와요!';
    const t = `다음 이야기 「${esc(nv.visit.title)}」`;
    const need = UI.visitNeeds(s, nv.visit.req);
    if (need.length) return `${t} · ${need.map(esc).join(' + ')}${NG.josa(need[need.length - 1], '이', '가')} 있으면 하루가 와요`;
    if (left > 0 && nv.dayGate) return `${t} · 하루가 ${dayWord(s, nv.visit.id)} 와요`;
    return left > 0 ? `${t} · ${NG.fmtTime(left)} 뒤에 하루가 와요` : `${t} · 하루가 곧 와요!`;
  };
  UI.returnCard = function (r, onDone) {
    const s = st();
    const who = Object.entries(r.who).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const newOnes = who.filter(([id]) => s.dex[id] === r.who[id]);
    const capped = r.awaySec > r.cappedSec + 60;
    const teaser = s.story.prologue ? UI.visitTeaser(s) : '';
    const el = UI.modal(`${s.story.prologue ? `<div class="diary"><img src="${A.catIcon('kongi')}" alt=""><div><small>콩이의 일기</small><p>${esc(UI.diaryLine(s))}</p></div></div>` : ''}
      ${teaser ? `<p class="teaser">${ic('heart', 'sm')} ${teaser}</p>` : ''}
      <h2>가게를 비운 동안</h2><p class="muted">${NG.fmtTime(r.awaySec)} 동안 고양이들이 가게를 지켰어요</p>
      <div class="ret"><div class="big">${ic('coin')} +${NG.fmt(r.money)}</div><small>손님 ${NG.fmtNum(r.served)}명</small></div>
      ${who.length ? `<div class="who">${who.map(([id, n]) => `<div class="w"><img src="${A.custIcon(id, true)}" alt=""><small>${esc(D.CUSTOMERS.find((c) => c.id === id).name)} ${n}</small>${newOnes.some(([q]) => q === id) ? '<i class="new">새</i>' : ''}</div>`).join('')}</div>` : ''}
      ${r.gifts.length ? `<p>${ic('gift', 'sm')} 기념품을 두고 간 손님이 있어요!</p>` : ''}
      ${capped ? `<p class="muted">가게는 ${s.iap.supporter ? 12 : 8}시간까지만 장사해요.${s.iap.supporter ? '' : ' (단골 응원 팩: 12시간)'}</p>` : ''}
      <div class="row2"><button class="btn ghost" data-close>받기</button><button class="btn hot" data-act-g="double">${s.iap.adFree ? '' : ic('ad', 'sm')}2배로 받기</button></div>`,
    { noBackdrop: true, noX: true, onClose: onDone, onAct: async (a, id, b) => {
      if (a !== 'double') return;
      b.disabled = true;
      const ok = s.iap.adFree || (await PF.rewarded('번 돈 2배'));
      if (ok) { s.money += r.money; s.totalEarned += r.money; AU.fx('buy'); game.save(); }
      UI.close(el);
    } });
    AU.fx('coin');
  };

  // ── 짧은 알림 ─────────────────────────────
  let toastQ = [], toastOn = false;
  UI.toast = function (text, icon) {
    toastQ.push({ text, icon });
    if (!toastOn) nextToast();
  };
  function nextToast() {
    if (NG.STORY && NG.STORY.playing) { toastOn = true; setTimeout(nextToast, 600); return; } // 이야기 중엔 기다렸다가
    const t = toastQ.shift(); if (!t) { toastOn = false; return; }
    toastOn = true;
    const el = $('#toast');
    el.innerHTML = (t.icon ? ic(t.icon, 'sm') : '') + `<span>${esc(t.text)}</span>`;
    el.classList.add('show');
    setTimeout(() => { el.classList.remove('show'); setTimeout(nextToast, 220); }, Math.min(4200, 1600 + t.text.length * 45));
  }

  // ── 처음 하는 사람 도움말 (손가락 표시) ─────────
  // target: 'molds' 'cats' 'kongi' (장면 속 그곳 아래에 말풍선) / 'panel' (장면 아래쪽 가운데)
  UI.hint = function (target, text) {
    const h = $('#hint');
    if (!target) { h.hidden = true; UI.hintFor = null; UI.hintAt = null; return; }
    UI.hintFor = text; UI.hintAt = target;
    h.hidden = false; h.textContent = text;
    h.dataset.pos = target;
    UI.placeHint();
  };
  UI.placeHint = function () {
    const h = $('#hint'), t = UI.hintAt;
    if (!t || h.hidden) return;
    // "아래에서 ○○를 올려 보세요": 서랍이 닫혀 있으면 가게 탭을 가리켜요
    if (t === 'panel') {
      h.classList.remove('at'); h.style.top = '';
      h.style.visibility = UI.drawerOpen ? 'hidden' : ''; // 목록이 열려 있으면 이미 보이니 숨겨요
      h.style.bottom = (($('#dock').offsetHeight || 0) + 8) + 'px';
      const tb = $('#tabs [data-tab="shop"]'), sr = $('#stage').getBoundingClientRect();
      if (tb) {
        // 가운데 정렬(translateX -50%)은 그대로 두고, 가운데 자리를 가게 탭 위로 (화면 밖으로 안 나가게)
        const r = tb.getBoundingClientRect(), cx = r.left + r.width / 2 - sr.left, bw = h.offsetWidth || 180;
        const mid = NG.clamp(cx, bw / 2 + 6, sr.width - bw / 2 - 6);
        h.style.left = mid + 'px'; h.style.setProperty('--px', (cx - (mid - bw / 2) - 5) + 'px');
      }
      return;
    }
    h.style.visibility = '';
    h.style.bottom = '';
    const s = st();
    let lx = 25, ly = 93;
    if (t === 'molds') { const p = S.moldPos(s, 0); lx = p.x + 4.5; ly = p.y + 8; }
    if (t === 'counter') { lx = A.CART.catX.counter + 16; ly = 93; }
    if (t === 'kongi' || t === 'cats') { const p = S.catPos(s, t === 'kongi' ? 'kongi' : s.pos.right || s.pos.left || s.pos.counter) || { x: 80, y: 66 }; lx = p.x; ly = 93; }
    const c = S.toCss(lx, ly);
    const bw = h.offsetWidth || 180;
    const left = NG.clamp(c.x - 28, 6, c.w - bw - 6);
    h.classList.add('at');
    h.style.left = left + 'px'; h.style.top = Math.min(c.y + 6, c.h - (h.offsetHeight || 40) - 4) + 'px';
    h.style.setProperty('--ax', NG.clamp(c.x - left - 6, 10, bw - 22) + 'px');
  };
})();
