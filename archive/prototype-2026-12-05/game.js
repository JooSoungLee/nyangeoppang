/* 골목 붕어빵 시험판: 움직임과 규칙 전부
   모듈이 아니라서 index.html을 그냥 두 번 눌러 열어도 돼요.

   시험할 때 주소 뒤에 붙이는 것 (여러 개 같이 써도 돼요, 예: index.html?reset&fast)
   ?fast       시간이 10배 빨리 가요
   ?away=500   500분 동안 자리를 비웠다가 들어온 것처럼 해요 (돌아왔을 때 카드)
   ?moment     콩이 고비 장면 바로 앞 상태로 만들고 1시간 비운 것처럼 해요
   ?reset      저장한 걸 지우고 처음부터
*/
(function () {
  'use strict';

  const KEY = 'bungeo-cats:v1';
  const Q = new URLSearchParams(location.search);
  const SPEED = Q.has('fast') ? 10 : 1;
  const TICK = SPEED > 1 ? 60 : 200;
  const PRICE = 300;
  const TRAY_MAX = 12;
  const ORDER_PATIENCE = 14; // 주문을 못 하고 기다려 주는 시간(초)
  const FOOD_PATIENCE = 30; // 붕어빵이 모자랄 때 기다려 주는 시간(초)
  const AWAY_CARD = 2 * 60e3; // 이만큼 비우면 돌아왔을 때 카드
  const MOMENT_AWAY = 30 * 60e3; // 고비 장면은 이만큼 비웠다 돌아왔을 때
  const OFFLINE_CAP = 8 * 3600e3; // 비운 동안은 8시간까지만 일해요
  const STAGE_PEEK = 25; // 손님을 이만큼 만나면 빼꼼
  const STAGE_MOMENT = 80; // 이만큼 만나면 고비 장면 준비

  const $ = (id) => document.getElementById(id);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const won = (n) => n.toLocaleString('ko-KR') + '냥';
  const src = (name) => 'assets/cats/' + name + '.png';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // 고양이 셋. poses = 표정 이름: [그림 파일, 화면 높이(px)]
  const CATS = {
    mochi: { name: '모찌', tag: '잠이 많아요', face: 'mochi-awake', bake: 4,
      poses: { idle: ['mochi-awake', 84], sleep: ['mochi-sleepy', 84] } },
    kongi: { name: '콩이', tag: '겁이 많아요', face: 'kongi-idle', bake: 5,
      poses: { idle: ['kongi-idle', 76], scared: ['kongi-scared', 70], peek: ['kongi-peek', 80], hooray: ['kongi-hooray', 84] } },
    cheese: { name: '치즈', tag: '먹는 걸 좋아해요', face: 'cheese', bake: 5,
      poses: { idle: ['cheese', 84] } },
  };
  const IDS = ['mochi', 'kongi', 'cheese'];

  const TRAITS = {
    mochi: () => ({ bake: '빨리 굽지만 자주 졸아요', order: '손님 앞에서도 졸아요',
      bakeIf: '졸 때는 굽기가 잠깐 멈춰요', orderIf: '졸면 손님이 기다리다 가기도 해요' }),
    kongi: () => {
      const s = st.cats.kongi.stage;
      return { bake: '꼼꼼해서 잘 구워요',
        order: ['손님이 오면 숨어 버려요', '빼꼼 내다보며 조금씩 받아요', '한 번 온 손님을 기억해요'][s],
        bakeIf: '손해 없이 잘 구워요',
        orderIf: ['한동안 주문을 몇 개 놓칠 수 있어요', '아직 가끔 놓쳐요. 조금씩 늘고 있어요', '단골이 오면 먼저 알아봐요'][s] };
    },
    cheese: () => ({ bake: '가끔 하나씩 먹어요', order: '손님을 밝게 맞아요',
      bakeIf: '쟁반에서 가끔 하나씩 집어 먹어요', orderIf: '주문을 빠르게 받아요' }),
  };

  // 손님. 꼬마와 할머니는 단골이라 늘 같은 걸 시켜요
  const anyOrder = () => {
    const n = pick([1, 1, 2, 2, 3]);
    return [pick(['팥', '슈크림']) + ' ' + ['하나', '두 개', '세 개'][n - 1] + '요', n];
  };
  const GUESTS = [
    { type: 'kid', w: 25, regular: true, say: () => ['팥 두 개요!', 2], reply: '응! 팥 두 개!' },
    { type: 'adult', w: 30, say: anyOrder },
    { type: 'grandma', w: 20, regular: true, say: () => ['슈크림 세 개 줘요', 3], reply: '아이고, 기억하는구나' },
    { type: 'student', w: 25, say: anyOrder },
  ];
  const CUST_TOP = { kid: 236, adult: 204, grandma: 212, student: 212 };
  const QUEUE_X = [288, 326, 360];
  const SLOT_X = { 'slot-bake0': 14, 'slot-bake1': 84, 'slot-order': 178 };

  /* ───── 저장 ───── */
  function fresh(now) {
    return {
      v: 1, coins: 0, startedAt: now, lastSeen: now, todayDay: 1, todayEarned: 0, tray: 4,
      cats: {
        mochi: { station: 'bake' },
        kongi: { station: 'bake', practice: 0, stage: 0 },
        cheese: { station: 'order' },
      },
      diary: [{ t: now, cat: 'all', text: '골목 붕어빵 문을 열었다. 알바생은 모찌, 콩이, 치즈.' }],
      diarySeen: 0, pendingMoment: false, flags: {}, eaten: 0, naps: 0,
      stats: { baked: 0, sold: 0, missed: 0 },
    };
  }
  function load(now) {
    if (Q.has('reset')) localStorage.removeItem(KEY);
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.v === 1) return s;
    } catch (e) { /* 깨진 저장은 새로 시작 */ }
    return fresh(now);
  }
  function save() {
    st.lastSeen = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* 저장 못 해도 게임은 계속 */ }
  }

  const now0 = Date.now();
  const st = load(now0);

  // 화면에만 쓰고 저장하지 않는 것
  const rt = {
    t: 0, guests: [], spawnIn: 1.5, nextId: 1,
    bake: { mochi: 0, kongi: 0, cheese: 0 },
    nap: { sleeping: false, left: rand(8, 16) },
    eatIn: rand(20, 35), eatingUntil: 0, wishIn: rand(12, 24), hoorayUntil: 0,
    zz: null, said: {}, trayShown: -1, cardsHtml: '', returnMoment: false, toastT: 0,
  };

  /* ───── 날짜·돈·일지 ───── */
  function dayOf(ts) {
    const a = new Date(st.startedAt); a.setHours(0, 0, 0, 0);
    const b = new Date(ts); b.setHours(0, 0, 0, 0);
    return Math.round((b - a) / 864e5) + 1;
  }
  function clock(ts) {
    const d = new Date(ts), h = d.getHours();
    return (h < 12 ? '오전 ' : '오후 ') + ((h % 12) || 12) + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function rollDay() {
    const d = dayOf(Date.now());
    if (d !== st.todayDay) { st.todayDay = d; st.todayEarned = 0; }
  }
  function addCoins(n) { rollDay(); st.coins += n; st.todayEarned += n; }

  function note(cat, text, extra) {
    st.diary.push(Object.assign({ t: Date.now(), cat, text }, extra || {}));
    if (st.diary.length > 200) st.diary.shift();
    if ($('diaryBg').hidden) $('openDiary').classList.add('new');
    else renderDiary();
  }

  /* ───── 자리 ───── */
  const stationOf = (id) => st.cats[id].station;
  const orderCat = () => IDS.find((id) => stationOf(id) === 'order');
  const bakers = () => IDS.filter((id) => stationOf(id) === 'bake');
  const canWork = (id) => !(id === 'mochi' && rt.nap.sleeping);

  const catEls = {};
  function buildCats() {
    for (const id of IDS) {
      const el = document.createElement('div');
      el.className = 'cat';
      for (const [pose, [file, h]] of Object.entries(CATS[id].poses)) {
        const img = new Image();
        img.src = src(file); img.alt = ''; img.className = 'pose';
        img.dataset.pose = pose; img.style.height = h + 'px';
        el.appendChild(img);
      }
      catEls[id] = { el, pose: null, cls: null, slot: null };
    }
  }
  function placeCats() {
    const b = bakers();
    const map = { 'slot-bake0': b[0], 'slot-bake1': b[1], 'slot-order': orderCat() };
    for (const [slot, id] of Object.entries(map)) {
      const c = catEls[id];
      if (c.el.parentNode !== $(slot)) $(slot).appendChild(c.el);
      c.slot = slot;
    }
  }

  // 지금 보여 줄 표정과 움직임: [표정, 클래스]
  function lookOf(id) {
    if (id === 'mochi') return rt.nap.sleeping ? ['sleep', 'nod'] : ['idle', 'breathe'];
    if (id === 'cheese') return ['idle', 'breathe'];
    if (rt.hoorayUntil > rt.t) return ['hooray', ''];
    if (stationOf('kongi') !== 'order') return ['idle', 'breathe'];
    const g = rt.guests[0];
    if (!g || g.state !== 'order' || g.planCat !== 'kongi') return ['idle', 'breathe'];
    const p = g.plan, since = rt.t - g.planAt;
    switch (p.look) {
      case 'hide': return ['scared', 'hide shake'];
      case 'shy': return since < p.delay ? ['scared', 'hide shake'] : ['scared', 'peek'];
      case 'peek': return ['peek', 'peek'];
      case 'peekhide': return since < p.delay ? ['peek', 'peek'] : ['scared', 'hide shake'];
      default: return ['idle', 'breathe'];
    }
  }
  function setLook(id, pose, cls) {
    const c = catEls[id];
    if (c.pose !== pose) {
      for (const img of c.el.children) img.classList.toggle('on', img.dataset.pose === pose);
      c.pose = pose;
    }
    if (c.cls !== cls) { c.el.className = 'cat ' + cls; c.cls = cls; }
  }
  // 말풍선을 띄울 자리 (머리 위)
  function catHead(id) {
    const [pose, cls] = lookOf(id);
    const h = CATS[id].poses[pose][1];
    const off = cls.includes('hide') ? 40 : cls.includes('peek') ? 18 : 0;
    return { x: SLOT_X[catEls[id].slot] + 40, y: 270 - h + off - 28 };
  }

  /* ───── 말풍선·알림 ───── */
  function place(b, x, y) {
    const w = b.offsetWidth, min = w / 2 + 4, max = 390 - w / 2 - 4;
    b.style.left = Math.max(min, Math.min(max, x)) + 'px';
    b.style.top = y + 'px';
  }
  function bubble(x, y, text, cls, ms) {
    const b = document.createElement('div');
    b.className = 'bubble' + (cls ? ' ' + cls : '');
    b.textContent = text;
    $('bubbles').appendChild(b);
    place(b, x, y);
    if (ms) setTimeout(() => b.remove(), ms / Math.min(SPEED, 3));
    return b;
  }
  // 같은 고양이·손님이 새로 말하면 앞 말풍선은 지워요 (겹치지 않게)
  function sayCat(id, text, cls, ms) {
    if (rt.said[id]) rt.said[id].remove();
    const h = catHead(id);
    rt.said[id] = bubble(h.x, h.y, text, cls, ms || 2200);
  }
  function sayGuest(g, text, cls, ms) {
    if (g.said) g.said.remove();
    g.said = bubble(g.x + 25, CUST_TOP[g.kind.type] - 34, text, cls, ms || 2200);
  }
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg; t.classList.add('on');
    clearTimeout(rt.toastT);
    rt.toastT = setTimeout(() => t.classList.remove('on'), 2600);
  }

  /* ───── 손님 ───── */
  function weighted(list) {
    let r = Math.random() * list.reduce((a, x) => a + x.w, 0);
    for (const x of list) { r -= x.w; if (r < 0) return x; }
    return list[0];
  }
  function spawnGuest() {
    const kind = weighted(GUESTS);
    const [line, count] = kind.say();
    const el = document.createElement('div');
    el.className = 'cust ' + kind.type;
    el.innerHTML = '<i class="head"></i><i class="body"></i>';
    el.style.transitionDuration = (1.2 / SPEED) + 's';
    el.style.left = '400px';
    $('customers').appendChild(el);
    void el.offsetWidth; // 다음 자리로 걸어 들어오게
    rt.guests.push({ id: rt.nextId++, kind, line, count, el, state: 'walk', x: 400, arriveAt: 0, wait: 0, plan: null, met: false });
    layoutQueue();
  }
  function layoutQueue() {
    rt.guests.forEach((g, i) => {
      const x = QUEUE_X[i];
      if (g.x !== x) { g.x = x; g.el.style.left = x + 'px'; g.arriveAt = rt.t + 1.2; }
      g.el.style.zIndex = 7 - i;
    });
  }
  function leave(g, missed, line) {
    if (line) sayGuest(g, line, 'small', 1800);
    if (missed) st.stats.missed++;
    g.state = 'leave';
    g.el.style.zIndex = 4;
    g.el.style.left = '430px';
    setTimeout(() => g.el.remove(), 1300 / SPEED);
    rt.guests = rt.guests.filter((x) => x !== g);
    layoutQueue();
  }
  function serve(g) {
    st.tray -= g.count;
    const pay = g.count * PRICE;
    addCoins(pay);
    st.stats.sold += g.count;
    sayGuest(g, '+' + won(pay), 'tag', 1400);
    leave(g, false);
  }

  // 콩이가 주문대에서 손님을 한 명 만날 때마다 연습이 쌓여요
  function meetKongi(quiet) {
    const k = st.cats.kongi;
    k.practice++;
    if (k.stage === 0 && !st.flags.firstHide) {
      st.flags.firstHide = true;
      note('kongi', '콩이에게 주문 받기를 맡겨 봤다. 손님이 오자 계산대 밑으로 숨어 버렸다.');
    }
    if (k.stage === 0 && k.practice >= STAGE_PEEK) {
      k.stage = 1;
      note('kongi', '콩이가 계산대 뒤에서 빼꼼 고개를 내밀었다. 아직 목소리는 작지만 도망가지는 않았다.');
      if (!quiet) toast('콩이가 빼꼼 고개를 내밀었어요');
    }
    if (k.stage === 1 && k.practice >= STAGE_MOMENT && !st.pendingMoment) {
      st.pendingMoment = true;
      note('kongi', '콩이가 오늘은 뭔가 결심한 얼굴이다.');
      if (!quiet) toast('콩이가 뭔가 결심한 얼굴이에요');
    }
  }

  // 맨 앞 손님의 주문을 누가 어떻게 받을지 정해요
  function planOrder(g) {
    const id = orderCat();
    let p;
    if (id === 'cheese') p = { delay: 0.3, dur: 1.5, ok: true, hi: '어서 오세요!' };
    else if (id === 'mochi') p = { delay: 0.5, dur: 2.5, ok: true, hi: '어서 와요~' };
    else {
      if (!g.met) { g.met = true; meetKongi(); }
      const s = st.cats.kongi.stage;
      if (s === 0) {
        p = Math.random() < 0.25
          ? { delay: 2, dur: 4, ok: true, hi: '어서… 오세요…', small: true, look: 'shy' }
          : { delay: 0, ok: false, look: 'hide' };
      } else if (s === 1) {
        p = Math.random() < 0.65
          ? { delay: 0.8, dur: 3.5, ok: true, hi: '어서 오세요…', small: true, look: 'peek' }
          : { delay: 2, ok: false, look: 'peekhide' };
      } else {
        p = g.kind.regular
          ? { delay: 0.3, dur: 1.6, ok: true, hi: '늘 드시던 걸로요?', look: 'regular' }
          : { delay: 0.3, dur: 1.5, ok: true, hi: '어서 오세요!' };
      }
    }
    g.plan = p; g.planCat = id; g.planAt = rt.t; g.prog = 0; g.saidHi = false;
  }

  function afterOrder(g) {
    const p = g.plan;
    if (p.look === 'shy' && !st.flags.firstHello) {
      st.flags.firstHello = true;
      note('kongi', "콩이가 처음으로 '어서 오세요'라고 했다. 아주 작은 목소리였다.");
    }
    if (p.look === 'regular') {
      rt.hoorayUntil = rt.t + 1.6;
      const kid = g.kind.type === 'kid';
      sayGuest(g, kid && !st.flags.kidSaw ? '오늘은 안 숨었네!' : g.kind.reply, '', 2000);
      if (kid && !st.flags.kidSaw) {
        st.flags.kidSaw = true;
        note('kongi', "꼬마 손님이 '오늘은 안 숨었네!' 하고 웃었다. 콩이 귀가 빨개졌다.");
      }
      const n = st.flags.regularToasts || 0;
      if (n < 3) { st.flags.regularToasts = n + 1; toast('콩이가 단골 손님을 알아봤어요'); }
    }
  }

  /* ───── 매 순간 ───── */
  function tickMochi(dt) {
    const n = rt.nap;
    n.left -= dt;
    if (n.left > 0) return;
    n.sleeping = !n.sleeping;
    n.left = n.sleeping ? rand(7, 11) : rand(15, 21);
    if (n.sleeping) {
      st.naps++;
      if (st.naps >= 3 && !st.flags.paint) paintHint();
    }
  }
  function tickCheese(dt) {
    if (stationOf('cheese') !== 'bake') return;
    rt.eatIn -= dt;
    if (rt.eatIn > 0) return;
    rt.eatIn = rand(32, 48);
    if (st.tray <= 0) return;
    st.tray--; st.eaten++;
    rt.eatingUntil = rt.t + 2.5;
    sayCat('cheese', '냠', 'tag', 1400);
    if (st.eaten >= 3 && !st.flags.notebook) notebookHint();
  }
  function tickWish(dt) {
    const k = st.cats.kongi;
    if (stationOf('kongi') !== 'bake' || k.stage >= 2 || st.pendingMoment) return;
    rt.wishIn -= dt;
    if (rt.wishIn > 0) return;
    rt.wishIn = rand(40, 55);
    sayCat('kongi', '나도… 주문 받아\n보고 싶은데…', 'small', 3600);
    if (!st.flags.wish) {
      st.flags.wish = true;
      note('kongi', '콩이가 굽다 말고 자꾸 주문대 쪽을 쳐다본다.');
    }
  }
  function tickBake(dt) {
    for (const id of bakers()) {
      if (!canWork(id) || st.tray >= TRAY_MAX) continue;
      rt.bake[id] += dt;
      if (rt.bake[id] >= CATS[id].bake) { rt.bake[id] = 0; st.tray++; st.stats.baked++; }
    }
  }
  function tickSpawn(dt) {
    rt.spawnIn -= dt;
    if (rt.spawnIn > 0) return;
    rt.spawnIn = rand(5, 9);
    if (rt.guests.length < 3) spawnGuest();
  }
  function tickOrder(dt) {
    const g = rt.guests[0];
    if (!g) return;
    if (g.state === 'walk' && rt.t >= g.arriveAt) {
      g.state = 'order'; g.wait = 0;
      planOrder(g);
      // 콩이가 단골을 알아볼 땐 손님이 말하기 전에 콩이가 먼저 말해요
      if (g.plan.look !== 'regular') sayGuest(g, g.line, '', 2200);
    }
    if (g.state === 'order') {
      const oc = orderCat();
      if (g.planCat !== oc) planOrder(g);
      const p = g.plan;
      g.wait += dt;
      const started = p.ok && rt.t - g.planAt >= p.delay && canWork(oc);
      if (started) {
        if (!g.saidHi) { g.saidHi = true; sayCat(oc, p.hi, p.small ? 'small' : '', 2000); }
        g.prog += dt;
        if (g.prog >= p.dur) { g.state = 'food'; g.foodWait = 0; afterOrder(g); }
      }
      if (g.state === 'order') {
        if (!g.askedAgain && g.wait > 5 && !g.saidHi) { g.askedAgain = true; sayGuest(g, '저기요…?', 'small', 2000); }
        if (g.wait > ORDER_PATIENCE) leave(g, true, '다음에 올게요…');
      }
    }
    if (g.state === 'food') {
      if (st.tray >= g.count) serve(g);
      else {
        g.foodWait += dt;
        if (g.foodWait > FOOD_PATIENCE) leave(g, true, '너무 오래 걸리네…');
      }
    }
  }

  function paintHint() { st.flags.paint = true; note('mochi', '모찌 앞발에 물감이 묻어 있었다. 밤에 뭘 하는 걸까?'); }
  function notebookHint() { st.flags.notebook = true; note('cheese', '치즈가 붕어빵을 먹고 수첩에 뭔가 적었다.'); }

  /* ───── 그리기 ───── */
  function doing(id) {
    const order = stationOf(id) === 'order';
    if (id === 'mochi') return rt.nap.sleeping ? '꾸벅꾸벅 조는 중' : order ? '손님 맞이 중' : '열심히 굽는 중';
    if (id === 'cheese') return rt.eatingUntil > rt.t ? '몰래 먹는 중' : order ? '손님 맞이 중' : '열심히 굽는 중';
    const k = st.cats.kongi;
    if (st.pendingMoment) return '다음에 보여 줄 게 있대요';
    if (!order) return k.stage < 2 ? '굽다가 주문대를 힐끔힐끔' : '열심히 굽는 중';
    const cls = lookOf('kongi')[1];
    if (cls.includes('hide')) return '숨어 있어요';
    if (cls.includes('peek')) return '빼꼼 내다보는 중';
    return k.stage === 2 ? '손님 맞이 중' : '주문대 앞에서 쭈뼛쭈뼛';
  }
  function renderCards() {
    const html = IDS.map((id) => {
      const order = stationOf(id) === 'order';
      const dot = id === 'kongi' && (st.pendingMoment || (!order && st.cats.kongi.stage < 2));
      return '<button class="card' + (order ? ' order' : '') + '" type="button" data-cat="' + id + '" aria-label="' + CATS[id].name + ' 자리 바꾸기">'
        + (dot ? '<span class="dot" aria-hidden="true"></span>' : '')
        + '<span class="face"><img src="' + src(CATS[id].face) + '" alt=""></span>'
        + '<b>' + CATS[id].name + '</b>'
        + '<span class="where">' + (order ? '주문 받기' : '굽기') + '</span>'
        + '<span class="doing">' + doing(id) + '</span></button>';
    }).join('');
    if (html !== rt.cardsHtml) { $('cards').innerHTML = html; rt.cardsHtml = html; }
  }
  function renderZz() {
    if (rt.nap.sleeping && !rt.zz) rt.zz = bubble(0, 0, '쿨쿨…', 'zz');
    if (!rt.nap.sleeping && rt.zz) { rt.zz.remove(); rt.zz = null; }
    if (rt.zz) { const h = catHead('mochi'); place(rt.zz, h.x + 18, h.y + 4); }
  }
  function render() {
    for (const id of IDS) { const [pose, cls] = lookOf(id); setLook(id, pose, cls); }
    renderZz();
    if (st.tray !== rt.trayShown) { $('tray').innerHTML = '<i></i>'.repeat(st.tray); rt.trayShown = st.tray; }
    $('coins').textContent = won(st.coins);
    $('today').textContent = '+' + won(st.todayEarned);
    $('dayLabel').textContent = '영업 ' + dayOf(Date.now()) + '일째';
    renderCards();
  }
  function fitScene() {
    const s = $('sceneWrap').clientWidth / 390;
    $('app').style.setProperty('--s', s);
    $('scene').style.transform = 'scale(' + s + ')';
    $('sceneWrap').style.minHeight = 340 * s + 'px';
    // 벽이 넉넉하게 남으면 가운데에 간판
    const extra = $('sceneWrap').clientHeight - 340 * s;
    $('shopSign').hidden = extra < 90;
    $('shopSign').style.top = (34 * s + (extra + 16 * s) / 2) + 'px';
  }

  /* ───── 자리 바꾸기 판 ───── */
  let sheet = null;
  // 자리를 옮기면 같이 바뀌는 고양이
  function swapWith(id, to) {
    if (to === stationOf(id)) return null;
    if (to === 'order') return orderCat();
    return ['cheese', 'mochi', 'kongi'].find((x) => x !== id);
  }
  function openAssign(id) {
    sheet = { id, choice: stationOf(id) };
    const t = TRAITS[id]();
    $('assignFace').innerHTML = '<img src="' + src(CATS[id].face) + '" alt="">';
    $('assignName').textContent = CATS[id].name;
    $('assignTag').textContent = CATS[id].tag;
    $('assignTraits').innerHTML = '<dt>굽기</dt><dd>' + t.bake + '</dd><dt>주문 받기</dt><dd>' + t.order + '</dd>';
    renderChoices();
    openLayer('assignBg');
  }
  function renderChoices() {
    const { id, choice } = sheet;
    const t = TRAITS[id]();
    $('assignChoices').innerHTML = [['bake', '굽기', t.bakeIf], ['order', '주문 받기', t.orderIf]].map(([s, label, why]) =>
      '<button class="choice" type="button" data-s="' + s + '" aria-pressed="' + (choice === s) + '">'
      + '<span class="radio" aria-hidden="true"></span><span><b>' + label + '</b><small>' + why + '</small></span></button>').join('');
    const other = swapWith(id, choice);
    $('assignNote').textContent = !other ? ''
      : choice === 'order' ? '지금 주문 받는 ' + CATS[other].name + '는 굽기로 가요'
        : '주문 받기는 ' + CATS[other].name + '가 맡아요';
    $('assignOk').textContent = choice === stationOf(id) ? '그대로 두기' : '이렇게 맡기기';
  }
  function applyAssign() {
    const { id, choice } = sheet;
    const other = swapWith(id, choice);
    if (other) {
      st.cats[other].station = choice === 'order' ? 'bake' : 'order';
      st.cats[id].station = choice;
      placeCats();
      const taker = orderCat();
      toast(taker === 'kongi' && st.cats.kongi.stage === 0
        ? '콩이가 떨리는 얼굴로 주문대에 섰어요'
        : CATS[taker].name + '가 주문 받기를 맡았어요');
      save();
    }
    closeLayers();
  }

  /* ───── 영업 일지 ───── */
  let diaryTab = 'all';
  function renderDiary() {
    const tabs = [['all', '전체'], ['mochi', '모찌'], ['kongi', '콩이'], ['cheese', '치즈']];
    $('diaryTabs').innerHTML = tabs.map(([k, label]) =>
      '<button type="button" data-tab="' + k + '" aria-pressed="' + (diaryTab === k) + '">' + label + '</button>').join('');
    const list = st.diary.filter((e) => diaryTab === 'all' || e.cat === diaryTab).slice().reverse();
    $('diaryList').innerHTML = list.length
      ? list.map((e) => '<li' + (e.special ? ' class="special"' : '') + '><span class="when">' + dayOf(e.t) + '일째 · ' + clock(e.t) + '</span>'
        + esc(e.text) + (e.special ? '<span class="stamp">처음!</span>' : '') + '</li>').join('')
      : '<li class="empty">아직 적힌 게 없어요</li>';
  }
  function openDiary() {
    renderDiary();
    $('openDiary').classList.remove('new');
    openLayer('diaryBg');
  }

  /* ───── 자리를 비운 동안 ───── */
  function runAway(ms) {
    const sec = Math.min(ms, OFFLINE_CAP) / 1000;
    const n = Math.round(sec / 60 * 2); // 1분에 손님 두 명쯤
    const oc = orderCat();
    const k = st.cats.kongi;
    let fish = 0, missed = 0;
    for (let i = 0; i < n; i++) {
      let rate;
      if (oc === 'kongi') { meetKongi(true); rate = [0.25, 0.6, 1][k.stage]; }
      else rate = oc === 'cheese' ? 0.95 : 0.7;
      if (Math.random() < rate) fish += pick([1, 1, 2, 2, 2, 3]); else missed++;
    }
    addCoins(fish * PRICE);
    st.stats.sold += fish; st.stats.baked += fish; st.stats.missed += missed;
    st.tray = TRAY_MAX;
    // 같은 날 여러 번 들어와도 일지에는 하루 한 번만
    if (oc === 'kongi' && sec >= 1800 && k.stage < 2 && st.flags.practiceDay !== dayOf(Date.now())) {
      st.flags.practiceDay = dayOf(Date.now());
      note('kongi', '콩이가 혼자 남아서 인사 연습을 했다.');
    }
    if (sec >= 3600 && !st.flags.paint) paintHint();
    if (sec >= 3600 && stationOf('cheese') === 'bake' && !st.flags.notebook) notebookHint();
    return { ms, capped: ms > OFFLINE_CAP, baked: fish, coins: fish * PRICE, missed, kongi: oc === 'kongi',
      moment: st.pendingMoment && ms >= MOMENT_AWAY };
  }
  function showReturn(r) {
    const min = Math.round(Math.min(r.ms, OFFLINE_CAP) / 60e3);
    const h = Math.floor(min / 60), m = min % 60;
    const span = (h ? h + '시간 ' : '') + (m || !h ? m + '분' : '').trim();
    $('returnSub').textContent = r.capped
      ? '8시간 동안 고양이들이 일했어요 (가게는 8시간까지 열어요)'
      : span.trim() + ' 동안 고양이들이 일했어요';
    let rows = '<div class="row"><span>구운 붕어빵</span><b>' + r.baked + '개</b></div>'
      + '<div class="row"><span>받은 돈</span><b>+' + won(r.coins) + '<span class="ok">받았어요</span></b></div>';
    if (r.missed) {
      rows += '<div class="row"><span>놓친 주문' + (r.kongi ? '<small>콩이가 주문 받기를 연습했어요</small>' : '') + '</span><b>' + r.missed + '개</b></div>';
    }
    $('returnRows').innerHTML = rows;
    $('returnMoment').hidden = !r.moment;
    $('returnOk').textContent = r.moment ? '콩이 보러 가기' : '영업하기';
    rt.returnMoment = r.moment;
    openLayer('returnBg');
  }

  /* ───── 고비 장면 ───── */
  function showMoment() {
    const m = $('moment');
    m.hidden = false;
    m.querySelector('.moment-stage').style.zoom = Math.min(1, innerWidth / 390);
    m.classList.remove('play');
    void m.offsetWidth;
    m.classList.add('play');
  }
  function finishMoment() {
    const k = st.cats.kongi;
    k.stage = 2;
    st.pendingMoment = false;
    note('kongi', '처음으로 혼자 주문을 받았다. 숨어서 손님들을 다 기억해 두고 있었다.', { special: true });
    $('moment').hidden = true;
    $('moment').classList.remove('play');
    save();
    toast(stationOf('kongi') === 'order' ? '이제 콩이가 단골을 알아봐요' : '콩이에게 주문 받기를 맡겨 보세요');
  }

  /* ───── 판 열고 닫기 ───── */
  function openLayer(id) { closeLayers(); $(id).hidden = false; }
  function closeLayers() { for (const id of ['assignBg', 'diaryBg', 'returnBg']) $(id).hidden = true; }

  /* ───── 시작 ───── */
  if (Q.has('moment')) {
    const k = st.cats.kongi;
    k.stage = 1; k.practice = STAGE_MOMENT; st.pendingMoment = true;
    if (stationOf('kongi') !== 'order') { st.cats[orderCat()].station = 'bake'; k.station = 'order'; }
    if (!Q.has('away')) st.lastSeen = now0 - 60 * 60e3;
  }
  if (Q.has('away')) st.lastSeen = now0 - Number(Q.get('away')) * 60e3;

  buildCats();
  placeCats();
  // 아래 판(카드)이 그려진 뒤에도 크기가 바뀌니 크기가 바뀔 때마다 다시 맞춰요
  new ResizeObserver(fitScene).observe($('sceneWrap'));
  if (st.diary.length > (st.diarySeen || 0)) $('openDiary').classList.add('new');
  rollDay();

  const away = now0 - st.lastSeen;
  if (away >= AWAY_CARD) showReturn(runAway(away));
  render();
  save();

  // 누르기
  $('cards').addEventListener('click', (e) => {
    const c = e.target.closest('.card');
    if (c) openAssign(c.dataset.cat);
  });
  $('assignChoices').addEventListener('click', (e) => {
    const c = e.target.closest('.choice');
    if (!c) return;
    sheet.choice = c.dataset.s;
    renderChoices();
  });
  $('assignOk').addEventListener('click', applyAssign);
  $('assignCancel').addEventListener('click', closeLayers);
  $('openDiary').addEventListener('click', () => { st.diarySeen = st.diary.length; openDiary(); });
  $('diaryClose').addEventListener('click', closeLayers);
  $('diaryTabs').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    diaryTab = b.dataset.tab;
    renderDiary();
  });
  $('returnOk').addEventListener('click', () => {
    closeLayers();
    if (rt.returnMoment) { rt.returnMoment = false; showMoment(); }
  });
  $('momentOk').addEventListener('click', finishMoment);
  for (const id of ['assignBg', 'diaryBg']) {
    $(id).addEventListener('click', (e) => { if (e.target === e.currentTarget) closeLayers(); });
  }
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('returnBg').hidden) closeLayers(); });

  // 다른 앱에 갔다 오면 비운 동안 일한 걸 정산해요
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { save(); return; }
    const gone = Date.now() - st.lastSeen;
    last = performance.now();
    if (gone >= AWAY_CARD) { showReturn(runAway(gone)); save(); }
  });
  addEventListener('pagehide', save);

  let last = performance.now();
  let saveIn = 5;
  setInterval(() => {
    if (document.hidden) return;
    const p = performance.now();
    const dt = Math.min(p - last, 1000) / 1000 * SPEED;
    last = p;
    rt.t += dt;
    rollDay();
    tickMochi(dt); tickCheese(dt); tickWish(dt); tickBake(dt); tickSpawn(dt); tickOrder(dt);
    render();
    saveIn -= dt / SPEED;
    if (saveIn <= 0) { saveIn = 5; save(); }
  }, TICK);
})();
