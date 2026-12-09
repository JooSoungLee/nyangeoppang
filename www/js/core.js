// 장사 계산: 그림·화면과 상관없이 돌아가요 (tools/sim.mjs에서도 그대로 씀)
(function () {
  const D = NG.DATA;
  const G = (NG.G = {});
  G.env = { night: true }; // main.js가 시계를 보고 정해요

  // ── 새 저장 ─────────────────────────────
  G.newState = function () {
    const now = NG.now();
    const dex = {}; for (const c of D.CUSTOMERS) dex[c.id] = 0;
    return {
      v: 4, created: now, lastSeen: now,
      money: 0, totalEarned: 0, tray: 2,
      shop: 0, // 가게 단계 (D.SHOP_STAGES): 0 = 낡은 리어카
      bike: 0, // 산 자전거 부품 수 (D.BIKE_PARTS)
      lv: { mold: 0, heat: 0, paw: 0, tray: 0, sign: 0, dough: 0 },
      menus: ['pat'], decor: [],
      hired: ['kongi'], // 고용한 고양이: 콩이 혼자 시작해요
      pos: { left: null, counter: 'kongi', right: null }, // 혼자일 땐 콩이가 주문대에서 굽기까지
      open: {}, // 화면에 열린 것 (G.checkOpen): 처음엔 돈·장면·목표·가게 탭만
      petBy: {}, // 고양이마다 쓰다듬은 횟수
      courage: { meets: 0, stage: 0, ready: false, cheers: 0 }, // cheers: 1단계에서 응원한 횟수
      story: { prologue: false, visit: 0, lastVisitAt: now, chapterDone: false, bikeBought: false, haruDailyAt: now, seen: [] },
      dex, haruCount: 0, gifts: [], letters: {}, secrets: { mochi: 0, cheese: 0, mochiTaps: 0 },
      cos: { owned: [], equip: { kongi: null, mochi: null, cheese: null, theme: null, sign: null } },
      iap: { adFree: false, supporter: false, tips: 0 },
      rush: { until: 0, cdUntil: 0, coupons: 0 },
      fever: { heart: 0, until: 0 },
      boost: { bake: 0, cust: 0 }, // 고양이 요구를 들어주면 잠깐 빨라져요 (끝나는 시각)
      sides: [], // 연 뒷이야기 (D.SIDE)
      mission: { i: 0 },
      stats: { served: 0, taps: 0, buys: 0, kongiMeets: 0, earned: 0, pets: 0, lost: 0, sold: 0, cheers: 0, fevers: 0, wants: 0 },
      daily: { day: '', quests: [], bonusClaimed: false },
      attend: { last: '', count: 0, pending: 0 },
      settings: { music: true, sfx: true },
      tut: {},
    };
  };

  // ── 지금 가게 능력치 ─────────────────────────
  G.has = (s, id) => s.decor.includes(id);
  G.hired = (s, id) => s.hired.includes(id);
  G.cheeseEats = (s) => G.hired(s, 'cheese') && !G.has(s, 'plate') && !G.hired(s, 'danchu');
  G.visitDone = (s, id) => s.story.seen.includes(id);
  G.derived = function (s, now) {
    now = now || NG.now();
    const e = D.eff;
    const stg = G.stage(s);
    let custMul = stg.cust; // 가게가 클수록 손님이 많아요
    if (G.has(s, 'plate')) custMul *= 1.1;
    if (G.has(s, 'lights')) custMul *= 1.15;
    if (G.has(s, 'awning')) custMul *= 1.2;
    if (G.hired(s, 'nabi')) custMul *= 1.3; // 나비가 손님을 불러요
    const rushing = s.rush.until > now;
    if (rushing) custMul *= D.RUSH.mul;
    const fever = !!(s.fever && s.fever.until > now);
    if (fever) custMul *= D.FEVER.cust;
    const bst = s.boost || {};
    if (bst.cust > now) custMul *= D.WANTS.nabi.mul;
    const bakeBoost = bst.bake > now ? D.WANTS.latte.mul : 1;
    let priceMul = e.priceMul(s.lv.dough) * (1 + D.GIFT_BONUS * s.gifts.length) * stg.price;
    if (G.has(s, 'radio')) priceMul *= 1.1;
    if (s.courage.stage >= 3) priceMul *= 1.05;
    const menus = D.MENUS.filter((m) => s.menus.includes(m.id));
    let wSum = 0, pSum = 0;
    menus.forEach((m, i) => { wSum += i + 1; pSum += m.price * (i + 1); });
    const buyPlus = G.hired(s, 'kkamang') ? 1 : 0; // 까망이 포장해 주면 하나 더 사 가요
    return {
      molds: e.molds(s.lv.mold), bakeTime: e.bakeTime(s.lv.heat), trayCap: G.trayCap(s),
      bakeBonus: G.hired(s, 'latte') ? 1.3 : 1, buyPlus, buyAvg: (1 + e.buyMax(s.lv.sign)) / 2 + 0.1 + buyPlus,
      custInterval: e.custInterval(s.lv.sign) / custMul, custMul, rushing, fever, bakeMul: (fever ? D.FEVER.bake : 1) * bakeBoost,
      // 몰려오기·신바람 동안엔 주문도 빨리 받아요 (주문대가 막혀 있으면 손님만 늘고 수입은 그대로였어요)
      orderMul: (rushing ? D.RUSH.mul : 1) * (fever ? D.FEVER.cust : 1),
      priceMul, avgPrice: (pSum / wSum) * priceMul,
      patience: 16 * (G.has(s, 'stove') ? 2 : 1),
      offlineEff: D.OFFLINE.eff + (G.has(s, 'stove') ? 0.1 : 0),
      offlineMaxH: s.iap.supporter ? D.OFFLINE.maxHSupporter : D.OFFLINE.maxH,
    };
  };
  // 이 손님을 부르는 메뉴·꾸미기 ({ kind, item } | null), 들여놨으면 오는 몫이 늘어요
  G.lureOf = function (id) {
    const m = D.MENUS.find((x) => x.brings === id); if (m) return { kind: 'menu', item: m, name: m.name + ' 붕어빵' };
    const d = D.DECOR.find((x) => x.brings === id); if (d) return { kind: 'decor', item: d, name: d.name };
    return null;
  };
  G.lured = function (s, id) {
    const l = G.lureOf(id); if (!l) return false;
    return l.kind === 'menu' ? s.menus.includes(l.item.id) : G.has(s, l.item.id);
  };
  G.lureMul = (s, c) => (G.lured(s, c.id) ? (c.rare ? D.LURE.rareMul : D.LURE.mul) : 1);
  G.trayCap = (s) => Math.round(D.eff.trayCap(s.lv.tray) * (G.hired(s, 'danchu') ? 1.5 : 1));
  G.catBake = function (s, rt, cat) {
    const c = D.CATS[cat];
    if (cat === 'mochi' && rt && rt.cats.mochi.asleep) return 0;
    return c.bake;
  };
  G.orderTime = function (s, cat) {
    if (cat === 'kongi') return D.ORDER_TIME.kongi[s.courage.stage];
    return D.ORDER_TIME[cat];
  };
  // ── 굽는 자리 ─────────────────────────────
  // 양옆(굽기)에 고양이가 있으면 거기서 굽고, 아무도 없으면(혼자) 주문대 고양이가 주문대 앞 틀을 같이 구워요
  G.bakers = (s) => { const b = ['left', 'right'].filter((p) => s.pos[p]); return b.length ? b : ['counter']; };
  G.solo = (s) => G.bakers(s)[0] === 'counter';
  // 놓을 수 있는 틀: 굽는 고양이가 늘면 더 놓을 수 있어요
  G.moldCap = (s) => (G.solo(s) ? D.MOLDS_PER_SEAT.counter : G.bakers(s).length * D.MOLDS_PER_SEAT.side);
  // 1분에 굽는 붕어빵 (모찌는 조는 시간을 빼고 어림)
  G.prodPerMin = function (s, d) {
    d = d || G.derived(s);
    const bk = G.bakers(s);
    const mochiAwake = G.has(s, 'cushion') ? 40 / 50 : 20 / 30;
    const bakeOf = (cat) => (cat === 'mochi' ? D.CATS.mochi.bake * mochiAwake : D.CATS[cat].bake);
    let per = 0;
    for (let i = 0; i < d.molds; i++) per += bakeOf(s.pos[bk[i % bk.length]]);
    return per * (G.solo(s) ? D.SOLO_BAKE : 1) * d.bakeBonus * (60 / d.bakeTime) * d.bakeMul;
  };
  // 손님이 기다려 주는 시간·줄 길이: 굽는 속도로 제때 받을 수 있을 만큼만 줄을 서요
  // (가게가 작을 때 빈손으로 돌아가는 손님이 없게. 가게가 커지면 줄이 길어져요)
  G.flow = function (s, d) {
    d = d || G.derived(s);
    const perSec = Math.max(0.01, G.prodPerMin(s, d) / 60);
    const patience = Math.max(d.patience, (1.3 * d.buyAvg) / perSec);
    return { patience, queueMax: NG.clamp(Math.floor((perSec * patience) / d.buyAvg), 1, G.QUEUE_MAX) };
  };
  // 분당 수입 어림 (가게를 비운 동안·보상 계산·화면 표시)
  G.incomePerMin = function (s) {
    const d = G.derived(s);
    const prod = G.prodPerMin(s, d);
    const demand = (60 / d.custInterval) * d.buyAvg;
    const cc = s.pos.counter;
    let ot = G.orderTime(s, cc);
    if (cc === 'mochi') ot *= 30 / 20 * (G.has(s, 'cushion') ? 50 / 40 / 1.5 : 1);
    const counterCap = (60 / (ot / d.orderMul + 0.5)) * d.buyAvg;
    const eat = G.cheeseEats(s) ? 60 / D.CATS.cheese.eatEvery : 0;
    const sold = Math.max(0, Math.min(demand, prod - eat, counterCap));
    G.lastLimit = counterCap <= Math.min(demand, prod - eat) ? 'counter' : demand <= prod - eat ? 'demand' : 'prod';
    return sold * d.avgPrice * G.tip(s);
  };
  // 콩이가 주문대에 서 있으면 손님이 값을 더 내요 (「빨간 자전거」 이야기 뒤엔 10% 더)
  G.tip = (s) => (s.pos.counter === 'kongi' ? D.KONGI_TIP[s.courage.stage] * (G.visitDone(s, 'v7') ? 1.1 : 1) : 1);

  // ── 실행 중 상태 (저장 안 함) ─────────────────
  G.newRuntime = function (s) {
    const rt = {
      t: 0, molds: [], customers: [], spawnT: 2, events: [], nextId: 1,
      cats: { mochi: { asleep: false, t: 0 }, cheese: { eatT: 30 }, kongi: { mood: 'normal', moodT: 0 } },
      counter: { cust: null, phase: 'idle', t: 0 },
      notebookT: NG.rand(240, 420), notebook: 0, thoughtT: NG.rand(25, 50),
      haruWaiting: false, quiet: false,
    };
    G.syncMolds(s, rt);
    return rt;
  };
  G.syncMolds = function (s, rt) {
    const n = D.eff.molds(s.lv.mold);
    while (rt.molds.length < n) rt.molds.push({ p: Math.random() * 0.5, flash: 0 });
  };
  const ev = (rt, type, data) => { if (!rt.quiet) rt.events.push(Object.assign({ type }, data)); };

  // 손님 줄: 맨 앞은 가운데(x=80), 뒤로 갈수록 오른쪽
  G.SLOT_X = [80, 98, 114, 130, 146];
  G.QUEUE_MAX = 5;

  function spawnCustomer(s, rt, opts) {
    const now = NG.now();
    let type;
    if (opts && opts.haru) type = { id: 'haru', name: '하루', buy: [2, 2] };
    else {
      const pool = D.CUSTOMERS.filter((c) => !(c.night && !G.env.night));
      type = NG.pickWeighted(pool, (c) => c.w * G.lureMul(s, c));
    }
    const d0 = G.derived(s, now);
    const [a, b] = type.buy || [1, D.eff.buyMax(s.lv.sign)];
    let want = NG.randi(a, b) + (type.id === 'haru' ? 0 : d0.buyPlus);
    const regular = type.id !== 'haru' && s.dex[type.id] >= D.REGULAR_AT;
    const menus = D.MENUS.filter((m) => s.menus.includes(m.id));
    const menu = type.id === 'haru' && s.menus.includes('cream') ? 'cream' : NG.pickWeighted(menus, (m) => menus.indexOf(m) + 1).id;
    const c = {
      id: rt.nextId++, type: type.id, x: 175, slot: -1, state: opts && opts.haru ? 'wait' : 'walk', want, got: 0, menu,
      patience: G.flow(s, d0).patience * (type.id === 'haru' ? 99 : 1), regular, walkPhase: Math.random() * 6,
      haru: !!(opts && opts.haru), met: false,
    };
    rt.customers.push(c);
    return c;
  }
  // 골목 끝에서 기다리는 하루는 줄에 안 서요 (맞이하기를 누르면 들어와요)
  function queueList(rt) {
    return rt.customers.filter((c) => c.state !== 'leave' && c.state !== 'sad' && c.state !== 'wait');
  }
  function assignSlots(rt) {
    const q = queueList(rt).sort((a, b) => a.id - b.id);
    // 맞이한 하루는 지금 주문받는 손님 바로 다음 (오래 기다리게 하지 않게)
    const h = q.find((c) => c.haru);
    if (h && rt.counter.cust !== h) {
      q.splice(q.indexOf(h), 1);
      const at = rt.counter.cust ? q.indexOf(rt.counter.cust) + 1 : 0;
      q.splice(at, 0, h);
    }
    q.forEach((c, i) => { c.slot = i; });
  }
  G.HARU_WAIT_X = 150;
  G.haruWaiting = (rt) => rt.customers.find((c) => c.haru && c.state === 'wait') || null;
  G.greetHaru = function (rt) {
    const c = G.haruWaiting(rt); if (!c) return null;
    c.state = 'walk';
    return c;
  };

  // ── 한 걸음 ─────────────────────────────
  G.step = function (s, rt, dt) {
    const now = NG.now();
    const d = G.derived(s, now);
    rt.t += dt;
    G.syncMolds(s, rt);

    // 고양이
    const mo = rt.cats.mochi;
    mo.t += dt;
    const awake = G.has(s, 'cushion') ? D.CATS.mochi.awake * 2 : D.CATS.mochi.awake;
    if (!mo.asleep && mo.t > awake) { mo.asleep = true; mo.t = 0; ev(rt, 'sleep', { cat: 'mochi' }); }
    else if (mo.asleep && mo.t > D.CATS.mochi.sleep) { mo.asleep = false; mo.t = 0; }
    if (G.cheeseEats(s)) {
      const ch = rt.cats.cheese;
      ch.eatT -= dt;
      if (ch.eatT <= 0) { ch.eatT = D.CATS.cheese.eatEvery * NG.rand(0.8, 1.2); if (s.tray > 0) { s.tray--; ev(rt, 'eat', { cat: 'cheese' }); } }
    }
    const km = rt.cats.kongi;
    if (km.moodT > 0) { km.moodT -= dt; if (km.moodT <= 0) km.mood = 'normal'; }

    // 붕어빵 굽기: 굽는 자리마다 차례로 틀을 맡아요 (혼자면 주문대 고양이가 느리게)
    const bk = G.bakers(s), solo = G.solo(s);
    rt.molds.forEach((m, i) => {
      if (m.flash > 0) m.flash -= dt;
      const side = bk[i % bk.length];
      const sp = ((G.catBake(s, rt, s.pos[side]) * (solo ? D.SOLO_BAKE : 1) * d.bakeBonus) / d.bakeTime) * d.bakeMul;
      if (m.p < 1) m.p = Math.min(1, m.p + dt * sp);
      if (m.p >= 1 && s.tray < d.trayCap) { s.tray++; m.p = 0; m.flash = 0.25; ev(rt, 'bake', { i }); }
    });

    // 손님 오기
    rt.spawnT -= dt;
    if (rt.spawnT <= 0) {
      rt.spawnT = d.custInterval * NG.rand(0.6, 1.4);
      if (queueList(rt).filter((c) => !c.haru).length < G.flow(s, d).queueMax) spawnCustomer(s, rt);
    }
    assignSlots(rt);

    // 손님 움직임
    for (const c of rt.customers) {
      c.walkPhase += dt * 8;
      if (c.state === 'leave' || c.state === 'sad') { c.x += (c.state === 'sad' ? 34 : -34) * dt; continue; }
      if (c.state === 'wait') { const w = G.HARU_WAIT_X; c.moving = Math.abs(c.x - w) > 0.5; if (c.moving) c.x += Math.sign(w - c.x) * Math.min(Math.abs(w - c.x), 40 * dt); continue; }
      const tx =G.SLOT_X[Math.min(c.slot, G.SLOT_X.length - 1)] + (c.slot >= G.SLOT_X.length ? (c.slot - G.SLOT_X.length + 1) * 14 : 0);
      if (Math.abs(c.x - tx) > 0.5) { c.x += Math.sign(tx - c.x) * Math.min(Math.abs(tx - c.x), 40 * dt); c.moving = true; }
      else c.moving = false;
      // 콩이가 얼어 있는 동안엔 줄 선 손님이 기다려 줘요 (콩이 때문에 손님을 잃지 않게)
      if ((!c.haru || c.state !== 'story') && !rt.counter.shy) {
        c.patience -= dt;
        if (c.patience <= 0 && !c.haru) {
          // 받은 만큼만 내고 가요 (실패해서 잃는 건 없어요)
          if (c.got > 0) pay(s, rt, c, d); else { c.state = 'sad'; s.stats.lost++; ev(rt, 'sad', { id: c.id }); }
          if (rt.counter.cust === c) { rt.counter.cust = null; rt.counter.phase = 'idle'; }
        }
      }
    }
    rt.customers = rt.customers.filter((c) => c.x > -24 && c.x < 190);

    // 주문대
    const front = queueList(rt).find((c) => c.slot === 0 && !c.moving);
    const cc = s.pos.counter;
    const ctr = rt.counter;
    if (front && ctr.cust !== front) {
      ctr.cust = front; ctr.phase = 'order'; ctr.t = G.orderTime(s, cc);
      if (cc === 'kongi' && !front.met) {
        front.met = true;
        G.addMeet(s, rt);
        // 손님 앞에선 숨지 않고 얼굴이 빨개져 얼어붙어요 (숨는 건 하루가 올 때만). 톡 누르면 응원 → 바로 주문
        if (front.haru) { if (!rt.haruChoice) { km.mood = 'hide'; km.moodT = 3; } }
        else if (s.courage.stage === 0 || (s.courage.stage === 1 && Math.random() < D.FREEZE1)) { // 1단계는 두 명 중 한 명꼴로만
          ctr.shy = true; ctr.t = D.FREEZE_SEC[s.courage.stage]; // 알아챌 만큼 얼어 있어요 (안 눌러도 이 시간 뒤엔 혼자 받아요)
          km.mood = s.courage.stage === 0 ? 'fluster' : 'shy'; km.moodT = ctr.t;
          front.patience = Math.max(front.patience, ctr.t + 6);
          ev(rt, 'freeze');
        }
        if (!front.haru) ev(rt, 'kongiHello', { stage: s.courage.stage });
      }
      if (front.haru && !rt.quiet) { front.state = 'story'; ctr.phase = 'story'; ev(rt, 'haruFront', { id: front.id }); }
    }
    if (ctr.cust && ctr.phase === 'order') {
      const sleeping = cc === 'mochi' && rt.cats.mochi.asleep;
      if (!sleeping) ctr.t -= dt * (ctr.shy ? 1 : d.orderMul);
      if (ctr.t <= 0) { ctr.phase = 'serve'; ctr.shy = false; ev(rt, 'order', { id: ctr.cust.id }); }
    }
    if (ctr.cust && ctr.phase === 'serve') {
      const c = ctr.cust;
      const take = Math.min(s.tray, c.want - c.got);
      if (take > 0) { s.tray -= take; c.got += take; c.patience = Math.max(c.patience, 4); }
      if (c.got >= c.want) { pay(s, rt, c, d); ctr.cust = null; ctr.phase = 'idle'; }
    }
    if (ctr.cust && ctr.cust.state === 'sad') { ctr.cust = null; ctr.phase = 'idle'; }
    if (!ctr.cust || ctr.phase !== 'order' || s.pos.counter !== 'kongi') ctr.shy = false;

    // 치즈 수첩·생각 풍선 (화면에서만)
    if (!rt.quiet) {
      rt.notebookT -= dt;
      if (rt.notebookT <= 0) {
        if (rt.notebook > 0) { rt.notebook = 0; rt.notebookT = NG.rand(360, 600); }
        else if (s.secrets.cheese < 3 && G.hired(s, 'cheese') && canCheeseSecret(s)) { rt.notebook = 1; rt.notebookT = 25; ev(rt, 'notebook'); }
        else rt.notebookT = 120;
      }
      // 고양이 요구 말풍선: 한 번에 하나만. 안 들어줘도 조용히 사라져요 (실패 없음)
      if (rt.want && rt.t > rt.want.until) { rt.want = null; ev(rt, 'wantGone'); }
      if (rt.wantT === undefined) rt.wantT = NG.rand(8, 14); // 처음엔 금방 하나
      if (!rt.want) {
        rt.wantT -= dt;
        if (rt.wantT <= 0) {
          rt.wantT = NG.rand(D.WANT.every[0], D.WANT.every[1]);
          const all = s.hired.filter((c) => D.WANTS[c] && (!D.MAIN_CATS.includes(c) || Object.values(s.pos).includes(c)));
          const can = all.length > 1 ? all.filter((c) => c !== rt.lastWant) : all; // 같은 고양이가 연달아 조르지 않게
          if (can.length) { const cat = can[Math.floor(Math.random() * can.length)]; rt.want = { cat, until: rt.t + D.WANT.life }; rt.lastWant = cat; ev(rt, 'want', { cat }); }
        }
      }
      rt.thoughtT -= dt;
      if (rt.thoughtT <= 0) {
        rt.thoughtT = NG.rand(35, 70);
        const cat = NG.pickWeighted(s.hired.filter((c) => D.THOUGHTS[c]), (c) => (c === 'kongi' ? 2 : 1));
        const t = NG.pickWeighted(D.THOUGHTS[cat], () => 1);
        ev(rt, 'thought', { cat, text: cat === 'mochi' && !rt.cats.mochi.asleep ? '(…졸려.)' : t });
      }
    }
  };

  function canCheeseSecret(s) {
    if (s.secrets.cheese === 2) return s.dex.chef >= D.REGULAR_AT;
    return true;
  }

  G.addMeet = function (s, rt, amount) {
    const c = s.courage;
    if (amount) c.meets += amount;
    else { c.meets += G.has(s, 'step') ? 1.5 : 1; s.stats.kongiMeets++; }
    if (c.stage === 0 && c.meets >= D.COURAGE.stage1) { c.stage = 1; ev(rt, 'stage', { stage: 1 }); }
    if (c.stage === 2 && c.meets >= D.COURAGE.stage3) { c.stage = 3; ev(rt, 'stage', { stage: 3 }); }
  };

  function pay(s, rt, c, d) {
    const menu = D.MENUS.find((m) => m.id === c.menu) || D.MENUS[0];
    const n = c.got;
    const kongiAt = s.pos.counter === 'kongi';
    const regular = !!(c.regular && s.courage.stage >= 2 && kongiAt); // 단골은 웃돈
    // 콩이 손님은 값을 더 내고, 응원받은 손님은 1.5배
    const earned = Math.round(menu.price * d.priceMul * n * G.tip(s) * (c.cheered ? D.CHEER.payMul : 1) * (regular ? D.REGULAR_TIP : 1));
    s.money += earned; s.totalEarned += earned; s.stats.earned += earned; s.stats.served++; s.stats.sold += n;
    c.state = 'leave';
    if (c.haru) s.haruCount++;
    else {
      s.dex[c.type] = (s.dex[c.type] || 0) + 1;
      const t = D.CUSTOMERS.find((x) => x.id === c.type);
      if (!s.gifts.includes(c.type) && NG.chance(t.rare ? 0.15 : 0.03)) { s.gifts.push(c.type); ev(rt, 'gift', { cust: c.type, x: c.x }); }
      if (c.type === 'grandma' && s.dex.grandma >= 20) G.giveLetter(s, rt, 'grandma');
      if (c.type === 'mania' && s.dex.mania >= 3) G.giveLetter(s, rt, 'mania');
      if (c.type === 'painter' && s.dex.painter >= D.REGULAR_AT && s.secrets.mochi === 1) { s.secrets.mochi = 2; ev(rt, 'secret', { key: 'mochi', part: 2 }); }
    }
    ev(rt, 'coin', { amount: earned, x: c.x, regular, cheered: !!c.cheered });
  }

  G.giveLetter = function (s, rt, id) {
    if (s.letters[id]) return;
    s.letters[id] = { at: NG.now(), read: false };
    ev(rt, 'letter', { id });
  };

  // ── 하루의 방문 ─────────────────────────────
  G.reqMet = function (s, req) {
    if (!req) return true;
    if (req.menu && !s.menus.includes(req.menu)) return false;
    if (req.hired && !G.hired(s, req.hired)) return false;
    if (req.stage && s.courage.stage < req.stage) return false;
    if (req.decor && !G.has(s, req.decor)) return false;
    if (req.parts && s.bike < req.parts) return false;
    if (req.shop && s.shop < req.shop) return false;
    if (req.cats && s.hired.length < req.cats) return false;
    return true;
  };
  // 다음 방문: { visit, readyAt, met, hint, daily }
  G.nextVisit = function (s) {
    if (!s.story.prologue) return null;
    if (s.story.chapterDone) {
      return { daily: true, readyAt: s.story.haruDailyAt + 3 * 3600 * 1000, met: true };
    }
    const v = D.VISITS[s.story.visit];
    if (!v) return null;
    return { visit: v, readyAt: s.story.lastVisitAt + (s.story.skipWait ? 0 : v.wait * 1000), met: G.reqMet(s, v.req), hint: v.hint };
  };
  G.trySpawnHaru = function (s, rt) {
    if (rt.customers.some((c) => c.haru)) return false;
    const nv = G.nextVisit(s);
    if (!nv || NG.now() < nv.readyAt || !nv.met) return false;
    // 고비 장면이 남아 있으면 6번째 방문은 기다려요
    spawnCustomer(s, rt, { haru: true });
    return true;
  };
  G.finishVisit = function (s, rt) {
    const c = rt.customers.find((x) => x.haru);
    const nv = G.nextVisit(s);
    if (nv && nv.visit) {
      s.story.skipWait = rt.haruChoice === 'peek'; // 고개를 내밀었으면 다음 방문은 바로
      s.story.seen.push(nv.visit.id);
      s.story.visit++;
      s.story.lastVisitAt = NG.now(); s.story.calls = 0;
      if (nv.visit.letter) G.giveLetter(s, rt, nv.visit.letter);
    } else if (nv && nv.daily) s.story.haruDailyAt = NG.now();
    if (c) { c.state = 'queue'; c.patience = 30; rt.counter.phase = 'serve'; rt.counter.cust = c; }
  };
  // 광고 보고 하루 빨리 부르기 (방문마다 몇 번까지)
  G.canCallHaru = function (s) {
    const nv = G.nextVisit(s);
    return !!(nv && nv.visit && NG.now() < nv.readyAt && (s.story.calls || 0) < D.CALL_HARU.perVisit);
  };
  G.callHaru = function (s) {
    if (!G.canCallHaru(s)) return false;
    s.story.lastVisitAt -= D.CALL_HARU.sec * 1000; s.story.calls = (s.story.calls || 0) + 1;
    return true;
  };
  // 고비 장면: 용기 1단계 콩이를 응원한 횟수가 다 차면 (모찌·치즈가 조는 장면이라 둘 다 있어야 해요)
  G.crisisReady = (s) => s.courage.ready && s.courage.stage === 1 && G.hired(s, 'mochi');
  // 콩이가 할 말이 있어요 (저절로 안 뜨고, 콩이·목표 카드를 누르면 장면): 용기 1단계 장면 또는 고비 장면
  G.kongiTalk = (s) => s.story.kongiTalk || (G.crisisReady(s) ? 'crisis' : null);
  // 용기 막대: 지금 단계에서 다음 단계까지 { have, need, unit }
  G.courageProg = function (s) {
    const c = s.courage;
    // 0단계: 응원(cheers1번)과 손님 만나기(stage1명) 중 더 많이 찬 쪽으로 보여 줘요
    if (c.stage === 0) {
      const ch = Math.min(c.cheers1 || 0, D.COURAGE.cheers1), mt = Math.floor(c.meets);
      return ch / D.COURAGE.cheers1 >= mt / D.COURAGE.stage1 ? { have: ch, need: D.COURAGE.cheers1, unit: '응원' } : { have: mt, need: D.COURAGE.stage1, unit: '손님' };
    }
    if (c.stage === 1) return { have: Math.min(c.cheers || 0, D.COURAGE.cheers2), need: D.COURAGE.cheers2, unit: '응원' };
    if (c.stage === 2) return { have: Math.floor(c.meets), need: D.COURAGE.stage3, unit: '손님', from: D.COURAGE.stage1 };
    return null;
  };
  // ── 하루 맞이하기 ─────────────────────────────
  // 하루의 주문: 방문마다 정해진 것, 없으면 슈크림 두 개 (그 메뉴가 없으면 팥)
  G.haruOrder = function (s, v) {
    const o = (v && v.order) || { menu: 'cream', n: 2 };
    const menu = s.menus.includes(o.menu) ? o.menu : s.menus.includes('cream') ? 'cream' : 'pat';
    return { menu, n: o.n || 2 };
  };
  // 건넨 것: 맞으면 하트 3개 + 가게 3분치, 틀려도 1분치 (실패 없음)
  G.haruServe = function (s, rt, ok) {
    const H = D.HARU_ORDER;
    const money = Math.max(300, Math.round((G.incomePerMin(s) * (ok ? H.rightMin : H.wrongMin)) / 10) * 10);
    s.money += money; s.totalEarned += money; s.stats.earned += money;
    if (ok) s.stats.haruRight = (s.stats.haruRight || 0) + 1;
    return money;
  };
  // 고개를 내밀었으면: 용기 + 다음 방문은 기다리지 않아요
  G.haruPeek = function (s, rt) {
    if (s.courage.stage === 1) G.addCheer(s, rt, 2); // 1단계에선 응원 2번만큼
    else if (s.courage.stage < 3) G.addMeet(s, rt, D.HARU_COME.peekCourage);
    s.story.skipWait = true;
  };
  G.passCrisis = function (s) { s.courage.stage = 2; s.courage.ready = false; };
  // 자전거 선물하기 (1장 끝): 부품을 다 모으고 하루 이야기를 다 보면
  G.canBuyBike = (s) => !s.story.bikeBought && s.bike >= D.BIKE_PARTS.length && s.story.visit >= D.VISITS.length;
  G.buyBike = function (s) {
    s.story.bikeBought = true; s.story.chapterDone = true; s.story.haruDailyAt = NG.now();
    s.letters.l5 = { at: NG.now(), read: false };
    if (s.secrets.mochi === 2) s.secrets.mochi = 3;
  };

  // ── 사기 ─────────────────────────────
  G.upCost = (s, id) => D.upCost(id, s.lv[id]);
  G.canUp = (s, id) => s.lv[id] < D.UPGRADES[id].max && !G.upLocked(s, id) && s.money >= G.upCost(s, id);
  // 틀은 굽는 고양이가 있어야 더 놓아요 (고용하면 풀려요)
  G.upLocked = (s, id) => id === 'mold' && D.eff.molds(s.lv.mold + 1) > G.moldCap(s);
  G.buyUp = function (s, rt, id) {
    if (!G.canUp(s, id)) return false;
    s.money -= G.upCost(s, id); s.lv[id]++; s.stats.buys++;
    if (rt) G.syncMolds(s, rt);
    return true;
  };
  G.buyMenu = function (s, id) {
    const m = D.MENUS.find((x) => x.id === id);
    if (!m || s.menus.includes(id) || s.money < m.cost) return false;
    s.money -= m.cost; s.menus.push(id); s.stats.buys++;
    return true;
  };
  G.buyDecor = function (s, id) {
    const m = D.DECOR.find((x) => x.id === id);
    if (!m || G.has(s, id) || s.money < m.cost) return false;
    s.money -= m.cost; s.decor.push(id); s.stats.buys++;
    return true;
  };
  // 자리 바꾸기: 다른 고양이가 있으면 서로 바꾸고, 빈자리면 옮겨요 (주문대는 비울 수 없어요)
  G.setPos = function (s, rt, pos, cat) {
    const other = Object.keys(s.pos).find((p) => s.pos[p] === cat);
    if (!other || other === pos) return false;
    if (!s.pos[pos] && other === 'counter') return false;
    s.pos[other] = s.pos[pos] || null; s.pos[pos] = cat;
    if (rt) { rt.counter.cust = null; rt.counter.phase = 'idle'; rt.counter.shy = false; }
    return true;
  };

  // ── 가게 단계 ─────────────────────────────
  G.stage = (s) => D.SHOP_STAGES[s.shop] || D.SHOP_STAGES[0];
  G.nextStage = (s) => D.SHOP_STAGES[s.shop + 1] || null;
  G.canStage = (s) => { const n = G.nextStage(s); return !!n && s.money >= n.cost; };
  G.buyStage = function (s, rt) {
    if (!G.canStage(s)) return false;
    s.money -= G.nextStage(s).cost; s.shop++; s.stats.buys++;
    return true;
  };
  // ── 자전거 부품 (차례대로) ─────────────────────
  G.nextPart = (s) => D.BIKE_PARTS[s.bike] || null;
  G.canPart = (s) => { const p = G.nextPart(s); return !!p && s.money >= p.cost; };
  G.buyPart = function (s) {
    if (!G.canPart(s)) return false;
    s.money -= G.nextPart(s).cost; s.bike++; s.stats.buys++;
    return true;
  };
  // ── 다음에 살 것 하나 (화면 위 "다음:"): 고용 → 가게 단계 → 자전거 부품 차례 ──
  // { kind: 'hire'|'shop'|'bike', id, name, cost, can, wait: 다른 것이 먼저 필요하면 그 이유 }
  G.nextGoal = function (s) {
    for (const key of D.ROADMAP) {
      const [kind, v] = key.split(':');
      if (kind === 'hire') {
        if (G.hired(s, v)) continue;
        const c = D.CATS[v];
        return { kind, id: v, name: `${c.name} 고용`, cost: c.cost, can: G.canHire(s, v), wait: G.hireRoom(s) ? '' : '자리가 없어요' };
      }
      const n = Number(v);
      if (kind === 'shop') {
        if (s.shop >= n) continue;
        const g = D.SHOP_STAGES[s.shop + 1];
        return { kind, id: g.id, name: `${g.name}로 넓히기`, cost: g.cost, can: G.canStage(s), wait: '' };
      }
      if (kind === 'bike') {
        if (s.bike >= n) continue;
        const p = D.BIKE_PARTS[s.bike];
        return { kind, id: p.id, name: `자전거 ${p.name}`, cost: p.cost, can: G.canPart(s), wait: '' };
      }
    }
    return null;
  };

  // ── 고용 ─────────────────────────────
  G.seats = (s) => G.stage(s).seats; // 가게 단계가 오르면 늘어요
  G.nextHire = (s) => D.HIRE_ORDER.find((id) => !s.hired.includes(id)) || null;
  G.hireRoom = (s) => s.hired.length < G.seats(s); // 빈자리가 있는지
  G.canHire = (s, id) => id === G.nextHire(s) && G.hireRoom(s) && s.money >= D.CATS[id].cost;
  G.hire = function (s, rt, id) {
    if (!G.canHire(s, id)) return false;
    s.money -= D.CATS[id].cost; s.hired.push(id); s.stats.buys++;
    if (D.MAIN_CATS.includes(id)) {
      const empty = () => ['left', 'right'].find((p) => !s.pos[p]);
      // 치즈는 주문대로, 주문대에 있던 고양이(콩이)는 굽기로. 다른 고양이는 빈 굽기 자리로
      if (id === 'cheese') { const prev = s.pos.counter; s.pos.counter = id; const e = empty(); if (prev && e) s.pos[e] = prev; }
      else { const e = empty(); if (e) s.pos[e] = id; }
    }
    if (rt) { rt.counter.cust = null; rt.counter.phase = 'idle'; rt.counter.shy = false; G.syncMolds(s, rt); }
    return true;
  };
  // 틀 누르기: 굽기가 빨라지고, 누를 때마다 동전이 튀어나와 바로 돈이 들어와요
  G.tapValue = function (s, lv) {
    const d = G.derived(s);
    const base = d.avgPrice * D.TAP.price + (G.incomePerMin(s) / 60) * D.TAP.income;
    return Math.max(1, Math.round(base * D.eff.paw(lv === undefined ? s.lv.paw : lv)));
  };
  G.tapMold = function (s, rt, i) {
    const m = rt.molds[i]; if (!m) return 0;
    if (m.p < 1) m.p = Math.min(1, m.p + 0.3);
    m.flash = 0.18; s.stats.taps++;
    const v = G.tapValue(s);
    s.money += v; s.totalEarned += v; s.stats.earned += v;
    rt.taps = (rt.taps || []).filter((x) => rt.t - x[0] < D.TAP.window);
    rt.taps.push([rt.t, v]); rt.lastTap = rt.t;
    ev(rt, 'tap', { i, amount: v });
    return v;
  };
  // 최근 10초 동안 누르기로 번 돈 (마지막으로 누른 지 오래되면 0)
  G.tapRecent = (rt, quiet) => (!rt.taps || rt.t - (rt.lastTap || -99) > (quiet || 2.5) ? 0 : rt.taps.reduce((a, x) => a + (rt.t - x[0] < D.TAP.window ? x[1] : 0), 0));
  // 쓰다듬기: 고양이마다 하는 일이 있어요. 돌려주는 글씨를 고양이 위에 띄워요
  G.PET_CD = 12; // 같은 고양이는 12초에 한 번만 하트·효과
  // 돌려주는 값: text(고양이 위에 띄울 글씨, 효과가 있을 때만), good, heart(하트가 쌓였는지)
  G.petCat = function (s, rt, cat) {
    s.stats.pets++; s.petBy[cat] = (s.petBy[cat] || 0) + 1;
    rt.petCd = rt.petCd || {};
    const heart = false; // 하트는 뺐어요 (쓰다듬으면 고양이가 반응만 해요)
    if (cat === 'mochi' && rt.cats.mochi.asleep && s.secrets.mochi === 0) {
      s.secrets.mochiTaps++;
      if (s.secrets.mochiTaps >= 3) { s.secrets.mochi = 1; ev(rt, 'secret', { key: 'mochi', part: 1 }); }
      if (s.secrets.mochi === 0) return { text: '쿨… (앞발이 왜 파랗지?)', heart };
    }
    // 요구 말풍선이 떠 있는 고양이: 들어주면 귀여운 반응 + 보상
    if (rt.want && rt.want.cat === cat) return G.fulfillWant(s, rt, heart);
    // 말풍선이 없으면 하트만 (자는 모찌는 깨워 줘요)
    if ((rt.petCd[cat] || 0) > rt.t) return { heart };
    rt.petCd[cat] = rt.t + G.PET_CD;
    if (cat === 'mochi' && rt.cats.mochi.asleep) { rt.cats.mochi.asleep = false; rt.cats.mochi.t = 0; return { text: '모찌가 깼어요!', good: 1, heart }; }
    return { heart };
  };
  // 뒷이야기: 고양이를 고용했거나 손님을 만났으면 가게 돈으로 열 수 있어요
  G.sideMet = (s, x) => (x.need.cat ? G.hired(s, x.need.cat) : (s.dex[x.need.cust] || 0) > 0);
  G.sideOpen = (s, id) => (s.sides || []).includes(id);
  G.buySide = function (s, id) {
    const x = D.SIDE.find((q) => q.id === id);
    if (!x || G.sideOpen(s, id) || !G.sideMet(s, x) || s.money < x.cost) return false;
    s.money -= x.cost; s.sides.push(id); s.stats.buys++;
    return true;
  };
  // 요구 들어주기: 가게 8초치 수입 + 하트 2개 + 고양이마다 다른 효과
  G.wantReward = (s) => Math.max(50, Math.round((G.incomePerMin(s) / 60) * D.WANT.incomeSec));
  G.fulfillWant = function (s, rt, hearted) {
    const cat = rt.want.cat, w = D.WANTS[cat], now = NG.now();
    rt.want = null; rt.wantT = NG.rand(D.WANT.every[0], D.WANT.every[1]);
    let money = G.wantReward(s);
    // 콩이 "무서워…"를 쓰다듬는 것도 응원으로 세요 (2026-12-09 AI 테스트: 셋 다 이걸 응원인 줄 알고 눌렀는데 목표가 안 올랐어요)
    let prog = null;
    if (w.fx === 'courage') {
      const st0 = s.courage.stage;
      s.stats.cheers++;
      if (st0 < 2) G.addCheer(s, rt, 1); else if (st0 < 3) G.addMeet(s, rt, w.courage);
      const pg = G.courageProg(s);
      if (s.courage.stage === st0 && pg && pg.unit === '응원') prog = pg;
    }
    if (w.fx === 'full' && G.hired(s, 'cheese')) rt.cats.cheese.eatT = Math.max(rt.cats.cheese.eatT, 0) + 60;
    if (w.fx === 'bake') { s.boost.bake = Math.max(s.boost.bake, now) + D.WANT.boostSec * 1000; if (cat === 'mochi') { rt.cats.mochi.asleep = false; rt.cats.mochi.t = 0; } }
    if (w.fx === 'cust') { s.boost.cust = Math.max(s.boost.cust, now) + D.WANT.boostSec * 1000; rt.spawnT = Math.min(rt.spawnT, 0.3); }
    if (w.fx === 'tray') s.tray = Math.max(s.tray, G.trayCap(s));
    if (w.fx === 'money2') money *= 2;
    s.money += money; s.totalEarned += money; s.stats.earned += money; s.stats.wants++;
    ev(rt, 'wantDone', { cat, money });
    return { text: `${w.done} +${NG.fmt(money)}${prog ? ` · 용기 ${prog.have}/${prog.need}` : ''}`, good: 1, heart: true, want: true, money };
  };
  // 손님 도감: 만남 1 · 단골 2 · 기념품 4. 이야기책에서 본 것보다 늘었으면 빨간 점
  G.dexMask = (s, id) => ((s.dex[id] || 0) > 0 ? 1 : 0) | ((s.dex[id] || 0) >= D.REGULAR_AT ? 2 : 0) | (s.gifts.includes(id) ? 4 : 0);
  G.dexFresh = (s, id, bits) => (G.dexMask(s, id) & ~((s.tut.dexMark || {})[id] || 0) & (bits || 7)) !== 0; // bits 1: 처음 만남만
  G.dexSeeAll = (s) => { s.tut.dexMark = {}; for (const c of D.CUSTOMERS) s.tut.dexMark[c.id] = G.dexMask(s, c.id); };
  // 얼어붙은 콩이 응원하기: 바로 주문을 받고, 그 손님은 값을 1.5배, 용기 조금 더
  G.canCheer = (s, rt) => !!(rt.counter.shy && rt.counter.cust && rt.counter.phase === 'order');
  G.cheer = function (s, rt) {
    if (!G.canCheer(s, rt)) return false;
    const ctr = rt.counter;
    ctr.t = Math.min(ctr.t, 0.25); ctr.shy = false; ctr.cust.cheered = true;
    rt.cats.kongi.mood = 'up'; rt.cats.kongi.moodT = 1.4;
    s.stats.cheers++;
    const st0 = s.courage.stage;
    if (s.courage.stage < 3 && !(s.courage.stage === 1 && s.courage.ready)) G.addMeet(s, rt, D.CHEER.courage);
    G.addCheer(s, rt, 1);
    const pg = G.courageProg(s);
    // 화면: 콩이 위에 크게 "어서 오세요!" + 용기가 얼마나 찼는지 (단계가 바뀌었으면 그 장면이 따로 나와요)
    ev(rt, 'cheer', { prog: s.courage.stage === st0 && pg ? pg : null });
    return true;
  };
  // 응원 횟수: 0단계는 cheers1번이면 1단계, 1단계는 cheers2번이면 결심 → 고비 장면 (main.js)
  G.addCheer = function (s, rt, n) {
    const c = s.courage;
    if (c.stage === 0) {
      c.cheers1 = (c.cheers1 || 0) + n;
      if (c.cheers1 >= D.COURAGE.cheers1) { c.stage = 1; ev(rt, 'stage', { stage: 1 }); }
      return;
    }
    if (c.stage !== 1 || c.ready) return;
    c.cheers = (c.cheers || 0) + n;
    if (c.cheers >= D.COURAGE.cheers2) { c.ready = true; ev(rt, 'ready'); }
  };
  // 하트·신바람은 뺐어요 (2026-12-08). 부르는 곳이 남아 있어도 아무 일 없게
  G.addHeart = () => false;

  // ── 가게 목표 (차례대로 하나씩) ─────────────────
  G.mission = function (s) {
    const m = D.MISSIONS[s.mission.i];
    if (!m) return null;
    let prog = 0, need = 1;
    if (m.stat) { prog = s.stats[m.stat] || 0; need = m.n; }
    else if (m.lv) { prog = s.lv[m.lv]; need = m.n; }
    else if (m.menu) prog = s.menus.includes(m.menu) ? 1 : 0;
    else if (m.decor) prog = G.has(s, m.decor) ? 1 : 0;
    else if (m.counter) prog = s.pos.counter === 'kongi' ? 1 : 0;
    else if (m.courage) prog = s.courage.stage >= m.courage ? 1 : 0;
    else if (m.hire) prog = G.hired(s, m.hire) ? 1 : 0;
    else if (m.shop) prog = s.shop >= m.shop ? 1 : 0;
    else if (m.bike) prog = s.bike >= m.bike ? 1 : 0;
    else if (m.outfit) { prog = s.cos.owned.filter((id) => D.COSMETICS[id] && D.COSMETICS[id].cat).length; need = m.outfit; }
    else if (m.rate) { prog = Math.floor(G.incomePerMin(s)); need = m.rate; }
    else if (m.attend) prog = s.attend.count >= 1 && !s.attend.pending ? 1 : 0;
    else if (m.side) prog = G.sideOpen(s, m.side) ? 1 : 0;
    prog = Math.min(prog, need);
    return { m, prog, need, done: prog >= need, reward: G.missionReward(s, m), no: s.mission.i + 1 };
  };
  G.missionReward = function (s, m) {
    if (m.r.coupon) return { coupon: m.r.coupon };
    // 분당 수입의 몇 분치 (작게: 다음 것을 사려면 조금 더 모아야 해요)
    return { money: Math.max(100, Math.round((G.incomePerMin(s) * m.r.min) / 10) * 10) };
  };
  G.claimMission = function (s) {
    const info = G.mission(s);
    if (!info || !info.done) return null;
    const r = info.reward;
    if (r.money) { s.money += r.money; s.totalEarned += r.money; }
    if (r.coupon) s.rush.coupons += r.coupon;
    s.mission.i++;
    return r;
  };
  // ── 화면에 하나씩 열리는 것 ─────────────────
  // 처음엔 돈·장면·다음 목표·가게 탭만. 할 일이 생길 때 하나씩 열어요
  const curMission = (s) => D.MISSIONS[s.mission.i] || {};
  G.OPEN = {
    heart: (s) => !!s.story.prologue, // 이 자리는 이제 "콩이 용기" 막대 (예전 하트 막대). 처음부터 보여요
    coupon: (s) => s.rush.coupons > 0 || s.rush.cdUntil > 0 || !!s.open.boost, // 손님 몰려오기 단추: 첫 쿠폰을 받을 때 (예전 저장은 그대로)
    story: (s) => s.hired.length >= 2, // 이야기 한 줄·자전거 부품: 치즈가 오면 하루도 와요
    book: (s) => s.hired.length >= 2,
    menu: (s) => s.menus.length > 1 || !!curMission(s).menu, // 메뉴 탭: 첫 메뉴 목표 때
    cats: (s) => s.hired.length >= 3, // 두 번째로 고용할 때 (모찌)
    shop: (s) => s.hired.length >= 3,
    grow: (s) => s.hired.length >= 3 || s.shop > 0 || s.bike > 0, // 가게 넓히기·자전거 부품 (모찌가 오면)
    decor: (s) => s.shop > 0 || s.decor.length > 0, // 꾸미기 탭: 첫 가게 단계 업 때
    today: (s) => s.story.visit >= 1 || !!curMission(s).attend, // 출석 선물 목표 때도
  };
  G.checkOpen = function (s) {
    const got = [];
    for (const k in G.OPEN) if (!s.open[k] && G.OPEN[k](s)) { s.open[k] = 1; got.push(k); }
    return got;
  };
  // 가게 돈으로 사는 고양이 옷 (능력치 없음)
  G.buyCos = function (s, id) {
    const c = D.COSMETICS[id];
    if (!c || !c.cost || s.cos.owned.includes(id) || s.money < c.cost) return false;
    s.money -= c.cost; s.cos.owned.push(id); s.cos.equip[c.cat] = id; s.stats.buys++;
    return true;
  };
  G.tapNotebook = function (s, rt) {
    if (!rt.notebook) return;
    rt.notebook = 0; rt.notebookT = NG.rand(360, 600);
    if (s.secrets.cheese < 3) { s.secrets.cheese++; ev(rt, 'secret', { key: 'cheese', part: s.secrets.cheese }); }
  };
  G.startRush = function (s, fromCoupon) {
    const now = NG.now();
    if (!fromCoupon && s.rush.cdUntil > now) return false;
    if (fromCoupon) { if (s.rush.coupons <= 0) return false; s.rush.coupons--; }
    s.rush.until = Math.max(now, s.rush.until) + D.RUSH.sec * 1000;
    if (!fromCoupon) s.rush.cdUntil = now + D.RUSH.cooldown * 1000;
    return true;
  };

  // ── 가게를 비운 동안 ─────────────────────────
  // 비운 시간의 eff만큼을 빨리 돌려서 계산해요 (하루는 오지 않아요)
  G.offline = function (s, awaySec) {
    const d = G.derived(s);
    const capped = Math.min(awaySec, d.offlineMaxH * 3600);
    const simSec = capped * d.offlineEff;
    const before = { money: s.money, served: s.stats.served, meets: s.courage.meets, gifts: s.gifts.length, dex: Object.assign({}, s.dex), lost: s.stats.lost };
    const rt = G.newRuntime(s); rt.quiet = true;
    const saveRush = s.rush.until, saveFever = s.fever.until; // 비운 동안엔 몰려오기·신바람 효과를 쓰지 않아요
    s.rush.until = 0; s.fever.until = 0;
    const dt = 0.5;
    for (let t = 0; t < simSec; t += dt) G.step(s, rt, dt);
    s.rush.until = saveRush; s.fever.until = saveFever;
    const who = {};
    for (const k in s.dex) if (s.dex[k] > before.dex[k]) who[k] = s.dex[k] - before.dex[k];
    return {
      awaySec, cappedSec: capped, money: s.money - before.money,
      served: s.stats.served - before.served, meets: s.courage.meets - before.meets,
      gifts: s.gifts.slice(before.gifts), who,
    };
  };

  // ── 오늘의 할 일·출석 ─────────────────────────
  G.refreshDaily = function (s) {
    const today = NG.dayKey();
    if (s.daily.day !== today) {
      const pool = D.QUESTS.filter((q) => !q.old).sort(() => Math.random() - 0.5).slice(0, 3);
      const inc = Math.max(3000, G.incomePerMin(s));
      s.daily = {
        day: today, bonusClaimed: false,
        quests: pool.map((q) => {
          const n = q.money ? Math.round(inc * 15 / 100) * 100 : NG.randi(q.n[0], q.n[1]);
          return { id: q.id, n, base: s.stats[q.stat], claimed: false, reward: Math.max(2000, Math.round(inc * 6 / 100) * 100) };
        }),
      };
    }
    if (s.attend.last !== today) {
      s.attend.count = (s.attend.count % 7) + 1;
      s.attend.last = today;
      s.attend.pending = s.attend.count;
    }
  };
  G.questInfo = function (s, q) {
    const def = D.QUESTS.find((x) => x.id === q.id);
    const prog = Math.min(q.n, s.stats[def.stat] - q.base);
    return { def, prog, done: prog >= q.n, text: def.text.replace('{n}', def.money ? NG.fmt(q.n) : q.n) };
  };
  G.claimQuest = function (s, i) {
    const q = s.daily.quests[i];
    if (!q || q.claimed || !G.questInfo(s, q).done) return 0;
    q.claimed = true; s.money += q.reward;
    return q.reward;
  };
  G.claimDailyBonus = function (s) {
    if (s.daily.bonusClaimed || !s.daily.quests.every((q) => q.claimed)) return false;
    s.daily.bonusClaimed = true; s.rush.coupons += 1;
    return true;
  };
  G.claimAttend = function (s) {
    const day = s.attend.pending; if (!day) return null;
    const r = D.ATTEND[day - 1];
    s.attend.pending = 0;
    let amount = 0;
    if (r.type === 'money') { amount = Math.max(3000, Math.round(G.incomePerMin(s) * r.min / 100) * 100); s.money += amount; }
    if (r.type === 'rush') s.rush.coupons += r.n;
    if (r.type === 'cosmetic' && !s.cos.owned.includes(r.id)) s.cos.owned.push(r.id);
    return { r, amount };
  };
})();
