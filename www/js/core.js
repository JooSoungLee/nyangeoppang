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
      v: 1, created: now, lastSeen: now,
      money: 0, totalEarned: 0, piggy: 0, tray: 2,
      lv: { mold: 0, heat: 0, tray: 0, sign: 0, dough: 0 },
      menus: ['pat'], decor: [],
      pos: { left: 'kongi', counter: 'cheese', right: 'mochi' },
      courage: { meets: 0, stage: 0, ready: false },
      story: { prologue: false, visit: 0, lastVisitAt: now, chapterDone: false, bikeBought: false, haruDailyAt: now, seen: [] },
      dex, haruCount: 0, gifts: [], letters: {}, secrets: { mochi: 0, cheese: 0, mochiTaps: 0 },
      cos: { owned: [], equip: { kongi: null, mochi: null, cheese: null, theme: null, sign: null } },
      iap: { adFree: false, supporter: false, tips: 0 },
      rush: { until: 0, cdUntil: 0, coupons: 0 },
      fever: { heart: 0, until: 0 },
      mission: { i: 0 },
      stats: { served: 0, taps: 0, buys: 0, kongiMeets: 0, earned: 0, pets: 0, lost: 0, sold: 0, cheers: 0, fevers: 0 },
      daily: { day: '', quests: [], bonusClaimed: false },
      attend: { last: '', count: 0, pending: 0 },
      settings: { music: true, sfx: true },
      tut: {},
    };
  };

  // ── 지금 가게 능력치 ─────────────────────────
  G.has = (s, id) => s.decor.includes(id);
  G.visitDone = (s, id) => s.story.seen.includes(id);
  G.derived = function (s, now) {
    now = now || NG.now();
    const e = D.eff;
    let custMul = 1;
    if (G.has(s, 'plate')) custMul *= 1.1;
    if (G.has(s, 'lights')) custMul *= 1.15;
    if (G.has(s, 'awning')) custMul *= 1.2;
    const rushing = s.rush.until > now;
    if (rushing) custMul *= D.RUSH.mul;
    const fever = !!(s.fever && s.fever.until > now);
    if (fever) custMul *= D.FEVER.cust;
    let priceMul = e.priceMul(s.lv.dough) * (1 + D.GIFT_BONUS * s.gifts.length);
    if (G.has(s, 'radio')) priceMul *= 1.1;
    if (s.courage.stage >= 3) priceMul *= 1.05;
    const menus = D.MENUS.filter((m) => s.menus.includes(m.id));
    let wSum = 0, pSum = 0;
    menus.forEach((m, i) => { wSum += i + 1; pSum += m.price * (i + 1); });
    return {
      molds: e.molds(s.lv.mold), bakeTime: e.bakeTime(s.lv.heat), trayCap: e.trayCap(s.lv.tray),
      custInterval: e.custInterval(s.lv.sign) / custMul, custMul, rushing, fever, bakeMul: fever ? D.FEVER.bake : 1,
      priceMul, avgPrice: (pSum / wSum) * priceMul,
      patience: 16 * (G.has(s, 'stove') ? 2 : 1),
      offlineEff: D.OFFLINE.eff + (G.has(s, 'stove') ? 0.1 : 0),
      offlineMaxH: s.iap.supporter ? D.OFFLINE.maxHSupporter : D.OFFLINE.maxH,
      piggyMul: G.visitDone(s, 'v7') ? 1.5 : 1,
    };
  };
  G.catBake = function (s, rt, cat) {
    const c = D.CATS[cat];
    if (cat === 'mochi' && rt && rt.cats.mochi.asleep) return 0;
    return c.bake;
  };
  G.orderTime = function (s, cat) {
    if (cat === 'kongi') return D.ORDER_TIME.kongi[s.courage.stage];
    return D.ORDER_TIME[cat];
  };
  // 분당 수입 어림 (가게를 비운 동안·보상 계산·화면 표시)
  G.incomePerMin = function (s) {
    const d = G.derived(s);
    const sides = { left: Math.ceil(d.molds / 2), right: Math.floor(d.molds / 2) };
    const mochiAwake = G.has(s, 'cushion') ? 40 / 50 : 20 / 30;
    const bakeOf = (cat) => (cat === 'mochi' ? D.CATS.mochi.bake * mochiAwake : D.CATS[cat].bake);
    const prod = (sides.left * bakeOf(s.pos.left) + sides.right * bakeOf(s.pos.right)) * (60 / d.bakeTime) * d.bakeMul;
    const buyAvg = (1 + D.eff.buyMax(s.lv.sign)) / 2 + 0.1;
    const demand = (60 / d.custInterval) * buyAvg;
    let ot = G.orderTime(s, s.pos.counter);
    if (s.pos.counter === 'mochi') ot *= 30 / 20 * (G.has(s, 'cushion') ? 50 / 40 / 1.5 : 1);
    const counterCap = (60 / (ot + 0.5)) * buyAvg;
    const eat = s.pos && !G.has(s, 'plate') ? 60 / D.CATS.cheese.eatEvery : 0;
    const sold = Math.max(0, Math.min(demand, prod - eat, counterCap));
    G.lastLimit = counterCap <= Math.min(demand, prod - eat) ? 'counter' : demand <= prod - eat ? 'demand' : 'prod';
    return sold * d.avgPrice;
  };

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
      type = NG.pickWeighted(pool, (c) => c.w);
    }
    const [a, b] = type.buy || [1, D.eff.buyMax(s.lv.sign)];
    let want = NG.randi(a, b);
    const regular = type.id !== 'haru' && s.dex[type.id] >= D.REGULAR_AT;
    const menus = D.MENUS.filter((m) => s.menus.includes(m.id));
    const menu = type.id === 'haru' && s.menus.includes('cream') ? 'cream' : NG.pickWeighted(menus, (m) => menus.indexOf(m) + 1).id;
    const c = {
      id: rt.nextId++, type: type.id, x: 175, slot: -1, state: 'walk', want, got: 0, menu,
      patience: G.derived(s, now).patience * (type.id === 'haru' ? 99 : 1), regular, walkPhase: Math.random() * 6,
      haru: !!(opts && opts.haru), met: false,
    };
    rt.customers.push(c);
    return c;
  }
  function queueList(rt) {
    return rt.customers.filter((c) => c.state !== 'leave' && c.state !== 'sad');
  }
  function assignSlots(rt) {
    const q = queueList(rt).sort((a, b) => a.id - b.id);
    // 하루는 맨 앞이 비면 먼저 (기다리게 하지 않게)
    q.forEach((c, i) => { c.slot = i; });
  }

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
    if (!G.has(s, 'plate')) {
      const ch = rt.cats.cheese;
      ch.eatT -= dt;
      if (ch.eatT <= 0) { ch.eatT = D.CATS.cheese.eatEvery * NG.rand(0.8, 1.2); if (s.tray > 0) { s.tray--; ev(rt, 'eat', { cat: 'cheese' }); } }
    }
    const km = rt.cats.kongi;
    if (km.moodT > 0) { km.moodT -= dt; if (km.moodT <= 0) km.mood = 'normal'; }

    // 붕어빵 굽기 (짝수 번째 틀은 왼쪽, 홀수는 오른쪽 고양이)
    rt.molds.forEach((m, i) => {
      if (m.flash > 0) m.flash -= dt;
      const side = i % 2 === 0 ? 'left' : 'right';
      const sp = (G.catBake(s, rt, s.pos[side]) / d.bakeTime) * d.bakeMul;
      if (m.p < 1) m.p = Math.min(1, m.p + dt * sp);
      if (m.p >= 1 && s.tray < d.trayCap) { s.tray++; m.p = 0; m.flash = 0.25; ev(rt, 'bake', { i }); }
    });

    // 손님 오기
    rt.spawnT -= dt;
    if (rt.spawnT <= 0) {
      rt.spawnT = d.custInterval * NG.rand(0.6, 1.4);
      if (queueList(rt).filter((c) => !c.haru).length < G.QUEUE_MAX) spawnCustomer(s, rt);
    }
    assignSlots(rt);

    // 손님 움직임
    for (const c of rt.customers) {
      c.walkPhase += dt * 8;
      if (c.state === 'leave' || c.state === 'sad') { c.x += (c.state === 'sad' ? 34 : -34) * dt; continue; }
      const tx = G.SLOT_X[Math.min(c.slot, G.SLOT_X.length - 1)] + (c.slot >= G.SLOT_X.length ? (c.slot - G.SLOT_X.length + 1) * 14 : 0);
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
        if (front.haru) { km.mood = 'hide'; km.moodT = 3; }
        else if (s.courage.stage <= 1) {
          ctr.shy = true;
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
      if (!sleeping) ctr.t -= dt;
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
        else if (s.secrets.cheese < 3 && canCheeseSecret(s)) { rt.notebook = 1; rt.notebookT = 25; ev(rt, 'notebook'); }
        else rt.notebookT = 120;
      }
      rt.thoughtT -= dt;
      if (rt.thoughtT <= 0) {
        rt.thoughtT = NG.rand(35, 70);
        const cat = NG.pickWeighted(['kongi', 'mochi', 'cheese'], (c) => (c === 'kongi' ? 2 : 1));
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
    if (c.stage === 1 && !c.ready && c.meets >= D.COURAGE.stage2) { c.ready = true; ev(rt, 'ready'); }
    if (c.stage === 2 && c.meets >= D.COURAGE.stage3) { c.stage = 3; ev(rt, 'stage', { stage: 3 }); }
  };

  function pay(s, rt, c, d) {
    const menu = D.MENUS.find((m) => m.id === c.menu) || D.MENUS[0];
    const n = c.got;
    const earned = Math.round(menu.price * d.priceMul * n);
    s.money += earned; s.totalEarned += earned; s.stats.earned += earned; s.stats.served++; s.stats.sold += n;
    c.state = 'leave';
    let pig = 0;
    if (s.pos.counter === 'kongi') {
      const base = D.PIGGY.base[s.courage.stage];
      pig = base * d.piggyMul;
      if (c.cheered) pig *= D.CHEER.piggyMul;
      if (c.regular && s.courage.stage >= 2) pig += D.PIGGY.regular;
      pig = Math.round(pig);
      if (!s.story.bikeBought) s.piggy = Math.min(D.BIKE_COST, s.piggy + pig); else pig = 0;
    }
    if (c.haru) s.haruCount++;
    else {
      s.dex[c.type] = (s.dex[c.type] || 0) + 1;
      const t = D.CUSTOMERS.find((x) => x.id === c.type);
      if (!s.gifts.includes(c.type) && NG.chance(t.rare ? 0.15 : 0.03)) { s.gifts.push(c.type); ev(rt, 'gift', { cust: c.type, x: c.x }); }
      if (c.type === 'grandma' && s.dex.grandma >= 20) G.giveLetter(s, rt, 'grandma');
      if (c.type === 'mania' && s.dex.mania >= 3) G.giveLetter(s, rt, 'mania');
      if (c.type === 'painter' && s.dex.painter >= D.REGULAR_AT && s.secrets.mochi === 1) { s.secrets.mochi = 2; ev(rt, 'secret', { key: 'mochi', part: 2 }); }
    }
    ev(rt, 'coin', { amount: earned, pig, x: c.x, regular: c.regular && s.courage.stage >= 2 && s.pos.counter === 'kongi' });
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
    if (req.stage && s.courage.stage < req.stage) return false;
    if (req.decor && !G.has(s, req.decor)) return false;
    if (req.piggy && s.piggy < D.BIKE_COST * req.piggy) return false;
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
    return { visit: v, readyAt: s.story.lastVisitAt + v.wait * 1000, met: G.reqMet(s, v.req), hint: v.hint };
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
  // 고비 장면: 콩이가 결심한 뒤 가게를 오래 비웠다 돌아오면
  G.crisisDue = (s, awaySec) => s.courage.ready && s.courage.stage === 1 && awaySec >= D.COURAGE.awayMin * 60;
  G.passCrisis = function (s) { s.courage.stage = 2; s.courage.ready = false; };
  G.canBuyBike = (s) => !s.story.bikeBought && s.piggy >= D.BIKE_COST && s.story.visit >= D.VISITS.length;
  G.buyBike = function (s) {
    s.story.bikeBought = true; s.story.chapterDone = true; s.story.haruDailyAt = NG.now();
    s.letters.l5 = { at: NG.now(), read: false };
    if (s.secrets.mochi === 2) s.secrets.mochi = 3;
  };

  // ── 사기 ─────────────────────────────
  G.upCost = (s, id) => D.upCost(id, s.lv[id]);
  G.canUp = (s, id) => s.lv[id] < D.UPGRADES[id].max && s.money >= G.upCost(s, id);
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
  G.setPos = function (s, rt, pos, cat) {
    const other = Object.keys(s.pos).find((p) => s.pos[p] === cat);
    if (!other || other === pos) return;
    s.pos[other] = s.pos[pos]; s.pos[pos] = cat;
    if (rt) { rt.counter.cust = null; rt.counter.phase = 'idle'; rt.counter.shy = false; }
  };
  G.tapMold = function (s, rt, i) {
    const m = rt.molds[i]; if (!m) return;
    if (m.p < 1) m.p = Math.min(1, m.p + 0.3);
    m.flash = 0.18; s.stats.taps++;
  };
  // 쓰다듬기: 고양이마다 하는 일이 있어요. 돌려주는 글씨를 고양이 위에 띄워요
  G.PET_CD = 12; // 같은 고양이는 12초에 한 번만 효과
  G.petCat = function (s, rt, cat) {
    s.stats.pets++;
    G.addHeart(s, rt, 1);
    if (cat === 'mochi' && rt.cats.mochi.asleep && s.secrets.mochi === 0) {
      s.secrets.mochiTaps++;
      if (s.secrets.mochiTaps >= 3) { s.secrets.mochi = 1; ev(rt, 'secret', { key: 'mochi', part: 1 }); }
      if (s.secrets.mochi === 0) return { text: '쿨… (앞발이 왜 파랗지?)' };
    }
    rt.petCd = rt.petCd || {};
    if ((rt.petCd[cat] || 0) > rt.t) return { text: '골골…' };
    rt.petCd[cat] = rt.t + G.PET_CD;
    if (cat === 'mochi' && rt.cats.mochi.asleep) { rt.cats.mochi.asleep = false; rt.cats.mochi.t = 0; return { text: '모찌가 깼어요!', good: 1 }; }
    if (cat === 'cheese' && !G.has(s, 'plate')) { rt.cats.cheese.eatT = Math.min(rt.cats.cheese.eatT + 25, 120); return { text: '치즈가 꾹 참아요', good: 1 }; }
    if (cat === 'kongi' && s.courage.stage < 3 && !(s.courage.stage === 1 && s.courage.ready)) { G.addMeet(s, rt, 0.5); return { text: '용기가 조금 생겼어요', good: 1 }; }
    return { text: '골골…' };
  };
  // 얼어붙은 콩이 응원하기: 바로 주문을 받고, 저금통 두 배, 용기 조금 더
  G.canCheer = (s, rt) => !!(rt.counter.shy && rt.counter.cust && rt.counter.phase === 'order');
  G.cheer = function (s, rt) {
    if (!G.canCheer(s, rt)) return false;
    const ctr = rt.counter;
    ctr.t = Math.min(ctr.t, 0.25); ctr.shy = false; ctr.cust.cheered = true;
    rt.cats.kongi.mood = 'up'; rt.cats.kongi.moodT = 1.4;
    s.stats.cheers++;
    if (s.courage.stage < 3 && !(s.courage.stage === 1 && s.courage.ready)) G.addMeet(s, rt, D.CHEER.courage);
    G.addHeart(s, rt, 1);
    ev(rt, 'cheer');
    return true;
  };
  // 하트: 가득 차면 신바람 타임
  G.addHeart = function (s, rt, n) {
    const f = s.fever;
    if (f.until > NG.now()) return;
    f.heart = Math.min(D.FEVER.need, f.heart + n);
    if (f.heart >= D.FEVER.need) { f.heart = 0; f.until = NG.now() + D.FEVER.sec * 1000; s.stats.fevers++; if (rt) ev(rt, 'fever'); }
  };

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
    else if (m.outfit) { prog = s.cos.owned.filter((id) => D.COSMETICS[id] && D.COSMETICS[id].cat).length; need = m.outfit; }
    else if (m.rate) { prog = Math.floor(G.incomePerMin(s)); need = m.rate; }
    prog = Math.min(prog, need);
    return { m, prog, need, done: prog >= need, reward: G.missionReward(s, m), no: s.mission.i + 1 };
  };
  G.missionReward = function (s, m) {
    if (m.r.coupon) return { coupon: m.r.coupon };
    return { money: Math.max(300, Math.round((Math.max(9000, G.incomePerMin(s)) * m.r.min) / 100) * 100) };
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
    const before = { money: s.money, piggy: s.piggy, served: s.stats.served, meets: s.courage.meets, gifts: s.gifts.length, dex: Object.assign({}, s.dex), lost: s.stats.lost };
    const rt = G.newRuntime(s); rt.quiet = true;
    const saveRush = s.rush.until, saveFever = s.fever.until; // 비운 동안엔 몰려오기·신바람 효과를 쓰지 않아요
    s.rush.until = 0; s.fever.until = 0;
    const dt = 0.5;
    for (let t = 0; t < simSec; t += dt) G.step(s, rt, dt);
    s.rush.until = saveRush; s.fever.until = saveFever;
    const who = {};
    for (const k in s.dex) if (s.dex[k] > before.dex[k]) who[k] = s.dex[k] - before.dex[k];
    return {
      awaySec, cappedSec: capped, money: s.money - before.money, piggy: s.piggy - before.piggy,
      served: s.stats.served - before.served, meets: s.courage.meets - before.meets,
      gifts: s.gifts.slice(before.gifts), who,
    };
  };

  // ── 오늘의 할 일·출석 ─────────────────────────
  G.refreshDaily = function (s) {
    const today = NG.dayKey();
    if (s.daily.day !== today) {
      const pool = D.QUESTS.slice().sort(() => Math.random() - 0.5).slice(0, 3);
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
