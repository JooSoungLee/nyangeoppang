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
      v: 6, created: now, lastSeen: now,
      money: 0, totalEarned: 0, tray: 2,
      traySp: 0, // 금빛 특제 접시 (보통 진열장과 따로. 특제 손님만 사 가요)
      specSeen: 0, // 구워 본 특제 붕어빵 중 가장 높은 단계 (특제 도감)
      shop: 0, // 가게 단계 (D.SHOP_STAGES): 0 = 낡은 리어카
      bike: 0, // 산 자전거 부품 수 (D.BIKE_PARTS)
      lv: { mold: 0, heat: 0, paw: 0, tray: 0, sign: 0, dough: 0 },
      menus: ['pat'], decor: [],
      hired: ['kongi'], // 고용한 고양이: 콩이 혼자 시작해요
      pos: { left: null, counter: 'kongi', right: null }, // 혼자일 땐 콩이가 주문대에서 굽기까지
      open: {}, // 화면에 열린 것 (G.checkOpen): 처음엔 돈·장면·목표·가게 탭만
      petBy: {}, // 고양이마다 쓰다듬은 횟수
      courage: { meets: 0, stage: 0, lv: 0, hearts: 0, bits: 0, streak: 0, ready: false }, // lv: 용기 10단계 (stage는 예전 4단계, lv에서 계산)
      story: { prologue: false, visit: 0, lastVisitAt: now, startDay: G.dayNum(now), chapterDone: false, bikeBought: false, haruDailyAt: now, seen: [] },
      dex, haruCount: 0, gifts: [], letters: {}, secrets: { mochi: 0, cheese: 0, mochiTaps: 0 },
      cos: { owned: [], equip: { kongi: null, mochi: null, cheese: null, theme: null, sign: null } },
      iap: { adFree: false, supporter: false, tips: 0, starter: false, lucky: false, packs: 0 },
      rush: { until: 0, cdUntil: 0, coupons: 0 },
      fever: { heart: 0, until: 0 },
      boost: { bake: 0, cust: 0 }, // 고양이 요구를 들어주면 잠깐 빨라져요 (끝나는 시각)
      sides: [], // 연 뒷이야기 (D.SIDE)
      combos: [], // 찾은 조합 (D.COMBOS)
      perks: [], // 가게를 넓힐 때 고른 특기 (D.PERKS, 같은 걸 또 고를 수 있어요)
      mission: { i: 0 },
      stats: { served: 0, taps: 0, buys: 0, kongiMeets: 0, earned: 0, pets: 0, lost: 0, sold: 0, cheers: 0, fevers: 0, wants: 0, special: 0, served2: 0 },
      daily: { day: '', quests: [], bonusClaimed: false },
      attend: { last: '', count: 0, pending: 0 },
      settings: { music: true, sfx: true },
      tut: {},
    };
  };

  // ── 지금 가게 능력치 ─────────────────────────
  G.has = (s, id) => s.decor.includes(id);
  G.hired = (s, id) => s.hired.includes(id);
  // ── 꾸미기 세트 ─────────────────────────────
  G.decorSetOf = (id) => D.DECOR_SETS.find((g) => g.items.includes(id)) || null;
  G.decorNext = (s, setId) => { const g = D.DECOR_SETS.find((q) => q.id === setId); return g ? g.items.find((id) => !G.has(s, id)) || null : null; };
  G.setDone = (s, setId) => !G.decorNext(s, setId);
  G.setOpen = (s, g) => (s.shop || 0) >= (g.shop || 0) || g.items.some((id) => G.has(s, id)) || g.items.includes((D.MISSIONS[s.mission.i] || {}).decor); // 이미 산 게 있거나(예전 저장) 지금 목표가 그 세트 물건이면 열려 있어요
  // 꾸미기 작은 효과 + 다 모은 세트 효과를 더해요 (key: cust·price·bake·patience·offline·tray·tap·courage)
  G.decorFx = function (s, key) {
    let v = 0;
    for (const id of s.decor) { const m = D.DECOR.find((x) => x.id === id); if (m && m.fx && m.fx[key]) v += m.fx[key]; }
    for (const g of D.DECOR_SETS) if (g.fx[key] && G.setDone(s, g.id)) v += g.fx[key];
    return v;
  };
  G.cheeseEats = (s) => G.hired(s, 'cheese') && !G.has(s, 'plate') && !G.hired(s, 'danchu');
  G.visitDone = (s, id) => s.story.seen.includes(id);
  // ── 조합·가게 특기 ─────────────────────────────
  G.combo = (s, id) => !!(s.combos && s.combos.includes(id));
  G.perkN = (s, id) => (s.perks || []).filter((p) => p === id).length;
  G.comboMet = function (s, c) {
    const n = c.need;
    if (n.look) for (const id in n.look) if (D.upLook(id, s.lv[id]).tier < n.look[id]) return false;
    if (n.hired && !n.hired.every((id) => G.hired(s, id))) return false;
    if (n.decor && !n.decor.every((id) => G.has(s, id))) return false;
    if (n.menus && !n.menus.every((id) => s.menus.includes(id))) return false;
    if (n.cos && !n.cos.every((id) => Object.values(s.cos.equip || {}).includes(id))) return false;
    return true;
  };
  // 조합 재료 하나하나 (이야기책·발견 카드에 그림으로, 가진 건 밝게)
  G.comboParts = function (s, c) {
    const n = c.need, out = [];
    if (n.look) for (const id in n.look) out.push({ kind: 'look', id, tier: n.look[id], have: D.upLook(id, s.lv[id]).tier >= n.look[id] });
    (n.hired || []).forEach((id) => out.push({ kind: 'cat', id, have: G.hired(s, id) }));
    (n.decor || []).forEach((id) => out.push({ kind: 'decor', id, have: G.has(s, id) }));
    (n.menus || []).forEach((id) => out.push({ kind: 'menu', id, have: s.menus.includes(id) }));
    (n.cos || []).forEach((id) => out.push({ kind: 'cos', id, have: Object.values(s.cos.equip || {}).includes(id) }));
    return out;
  };
  // 새로 갖춘 조합을 찾아요 (찾으면 이벤트 → 발견 카드)
  G.checkCombos = function (s, rt) {
    if (!s.combos) s.combos = [];
    for (const c of D.COMBOS) if (!s.combos.includes(c.id) && G.comboMet(s, c)) { s.combos.push(c.id); if (rt) ev(rt, 'combo', { id: c.id }); }
  };
  // 조합은 갖춘 동안만 효과 (옷을 벗거나 하면 꺼져요. 찾은 기록은 남아요)
  G.comboOn = (s, id) => G.combo(s, id) && G.comboMet(s, D.COMBOS.find((c) => c.id === id));
  // 가게 넓힐 때 고를 특기 셋 (쿠폰은 늘 후보)
  G.perkChoices = function () {
    const pool = D.PERKS.slice(), out = [];
    while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    return out;
  };
  G.takePerk = function (s, id) {
    s.perks = s.perks || [];
    s.perks.push(id);
    if (id === 'coupon') s.rush.coupons += 3;
  };

  G.derived = function (s, now) {
    now = now || NG.now();
    const e = D.eff;
    const stg = G.stage(s);
    let custMul = stg.cust; // 가게가 클수록 손님이 많아요
    custMul *= 1 + 0.08 * G.perkN(s, 'cust');
    if (G.comboOn(s, 'tasting')) custMul *= 1.15;
    if (G.has(s, 'plate')) custMul *= 1.1;
    if (G.has(s, 'lights')) custMul *= 1.15;
    if (G.has(s, 'awning')) custMul *= 1.2;
    if (G.hired(s, 'nabi')) custMul *= 1.3; // 나비가 손님을 불러요
    custMul *= 1 + G.decorFx(s, 'cust');
    const rushing = s.rush.until > now;
    if (rushing) custMul *= D.RUSH.mul;
    const fever = !!(s.fever && s.fever.until > now);
    if (fever) custMul *= D.FEVER.cust;
    const bst = s.boost || {};
    if (bst.cust > now) custMul *= D.WANTS.nabi.mul;
    const bakeBoost = bst.bake > now ? D.WANTS.latte.mul : 1;
    let priceMul = e.priceMul(s.lv.dough) * (1 + D.GIFT_BONUS * s.gifts.length) * stg.price;
    if (G.has(s, 'radio')) priceMul *= 1.1;
    priceMul *= 1 + 0.07 * G.perkN(s, 'price');
    if (G.comboOn(s, 'halfhalf')) priceMul *= 1.1;
    if (G.hired(s, 'hodu')) priceMul *= 1.15; // 호두가 붕어빵마다 얼굴을 그려요
    priceMul *= 1 + G.decorFx(s, 'price');
    if (s.courage.stage >= 3) priceMul *= 1.05;
    if (s.iap.lucky) priceMul *= D.LUCKY_MUL; // 행운의 복고양이 (상점)
    priceMul *= G.lateMul(s); // 생일이 지나도 자전거가 안 됐으면: 하루 친구들이 사 가요 (날마다 더)
    const menus = D.MENUS.filter((m) => s.menus.includes(m.id));
    let wSum = 0, pSum = 0;
    menus.forEach((m, i) => { wSum += i + 1; pSum += m.price * (i + 1); });
    const buyPlus = G.hired(s, 'kkamang') ? 1 : 0; // 까망이 포장해 주면 하나 더 사 가요
    return {
      molds: e.molds(s.lv.mold), bakeTime: e.bakeTime(s.lv.heat), trayCap: G.trayCap(s),
      bakeBonus: (G.hired(s, 'latte') ? 1.3 : 1) * (1 + 0.08 * G.perkN(s, 'bake')) * (G.comboOn(s, 'bluefire') ? 1.2 : 1) * (1 + G.decorFx(s, 'bake')), buyPlus, buyAvg: (1 + e.buyMax(s.lv.sign)) / 2 + 0.1 + buyPlus,
      custInterval: e.custInterval(s.lv.sign) / custMul, custMul, rushing, fever, bakeMul: (fever ? D.FEVER.bake : 1) * bakeBoost,
      // 몰려오기·신바람 동안엔 주문도 빨리 받아요 (주문대가 막혀 있으면 손님만 늘고 수입은 그대로였어요)
      orderMul: (rushing ? D.RUSH.mul : 1) * (fever ? D.FEVER.cust : 1),
      priceMul, avgPrice: (pSum / wSum) * priceMul,
      patience: 16 * (G.has(s, 'stove') ? 2 : 1) * (G.comboOn(s, 'tasting') ? 1.3 : 1) * (1 + G.decorFx(s, 'patience')),
      offlineEff: D.OFFLINE.eff + (G.has(s, 'stove') ? 0.1 : 0) + (G.hired(s, 'bori') ? 0.15 : 0) + G.decorFx(s, 'offline'), // 보리가 비운 동안에도 배달해요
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
  G.trayCap = (s) => Math.round(D.eff.trayCap(s.lv.tray) * (G.hired(s, 'danchu') ? 1.5 : 1)) + G.decorFx(s, 'tray');
  G.caseCap = (s) => Math.ceil(G.trayCap(s) / G.lanes(s)); // 창구가 둘이면 같은 칸 수를 진열장 둘에 나눠 담아요
  G.catBake = function (s, rt, cat) {
    const c = D.CATS[cat];
    if (cat === 'mochi' && rt && rt.cats.mochi.asleep) return G.comboOn(s, 'lullaby') ? c.bake * 0.5 : 0; // 자장가: 잠든 채로 반쯤
    return c.bake;
  };
  G.orderTime = function (s, cat) {
    if (cat === 'kongi') return D.ORDER_TIME.kongi[s.courage.lv || 0];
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
    let mochiAwake = G.has(s, 'cushion') ? 40 / 50 : 20 / 30;
    if (G.comboOn(s, 'lullaby')) mochiAwake += (1 - mochiAwake) * 0.5;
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
  // 손님이 오는 간격 (2026-12-09 사용자: 처음에 손님이 너무 많아요): 간판 값과, 굽기·주문 받는 속도로 받을 수 있는 만큼 중 느린 쪽
  // 받을 수 있는 것보다 조금(1/SPAWN_FIT배) 많이 와서 그냥 둬도 버는 돈은 그대로예요
  G.spawnGap = function (s, d) {
    d = d || G.derived(s);
    const perSec = Math.max(0.01, G.prodPerMin(s, d) / 60), cc = s.pos.counter;
    const ot = (cc ? G.orderTime(s, cc) : 3) / d.orderMul + 0.5;
    const cap = Math.min(perSec / d.buyAvg, 1 / ot);
    return Math.max(d.custInterval, Math.min(D.SPAWN_MAX, D.SPAWN_FIT / cap)); // 너무 휑하지 않게 최대 SPAWN_MAX초
  };
  // 분당 수입 어림 (가게를 비운 동안·보상 계산·화면 표시)
  G.incomePerMin = function (s) {
    const d = G.derived(s);
    const prod = G.prodPerMin(s, d);
    const demand = (60 / d.custInterval) * d.buyAvg;
    const cc = s.pos.counter;
    let ot = G.orderTime(s, cc);
    if (cc === 'mochi') ot *= 30 / 20 * (G.has(s, 'cushion') ? 50 / 40 / 1.5 : 1);
    const counterCap = (60 / (ot / d.orderMul + 0.5)) * d.buyAvg; // 창구가 둘이어도 주문대 고양이는 하나 (번갈아 봐요)
    const eat = G.cheeseEats(s) ? 60 / D.CATS.cheese.eatEvery : 0;
    const sold = Math.max(0, Math.min(demand, prod - eat, counterCap));
    G.lastLimit = counterCap <= Math.min(demand, prod - eat) ? 'counter' : demand <= prod - eat ? 'demand' : 'prod';
    const goldAvg = G.comboOn(s, 'goldfish') ? 1 + (D.GOLDFISH.chance + D.GOLDFISH.perk * G.perkN(s, 'gold')) * (D.GOLDFISH.mul - 1) : 1;
    return sold * d.avgPrice * G.tip(s) * goldAvg;
  };
  // 콩이가 주문대에 서 있으면 손님이 값을 더 내요 (「빨간 자전거」 이야기 뒤엔 10% 더)
  G.kongiTip = (s) => D.KONGI_TIP[s.courage.lv || 0];
  G.tip = (s) => (s.pos.counter === 'kongi' ? G.kongiTip(s) * (G.visitDone(s, 'v7') ? 1.1 : 1) * (1 + 0.1 * G.perkN(s, 'tip')) : 1);

  // ── 실행 중 상태 (저장 안 함) ─────────────────
  G.newRuntime = function (s) {
    const rt = {
      t: 0, molds: [], customers: [], spawnT: 2, events: [], nextId: 1,
      cats: { mochi: { asleep: false, t: 0 }, cheese: { eatT: 30 }, kongi: { mood: 'normal', moodT: 0 } },
      counter: { cust: null, phase: 'idle', t: 0 },
      counter2: { cust: null, phase: 'idle', t: 0 }, // 두 번째 창구 (포장마차부터)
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
  // ── 창구 (2026-12-09): 굽는 틀 + 진열장 + 손님 줄 한 쌍. 포장마차부터 두 쌍
  // 창구가 둘이면 1번 줄은 가운데 진열장 앞에서 왼쪽으로, 2번 줄은 오른쪽 진열장 앞에서 오른쪽으로 서요 (양손으로 우다다)
  G.lanes = (s) => (s.shop >= D.LANE2_SHOP && s.courage.stage >= 2 ? 2 : 1); // 씩씩한 콩이가 2번 창구를 맡아요 (포장마차부터)
  G.LANE_X = { 1: [G.SLOT_X], 2: [[80, 64, 48, 32, 16], [121, 137, 152]] };
  G.laneSlots = (s, k) => G.LANE_X[G.lanes(s)][k] || G.SLOT_X;
  G.laneCap = (s, k) => G.laneSlots(s, k).length;
  G.counters = (rt) => [rt.counter, rt.counter2 || (rt.counter2 = { cust: null, phase: 'idle', t: 0 })];
  G.resetCounters = (rt) => { for (const c of G.counters(rt)) { c.cust = null; c.phase = 'idle'; c.shy = false; } };
  // 어느 창구로 설까: 하루는 언제나 1번, 나머지는 덜 붐비는 줄
  function pickLane(s, rt) {
    const L = G.lanes(s); if (L < 2) return 0;
    const n = [0, 1].map((k) => queueList(rt, k).filter((c) => !c.haru).length / G.laneCap(s, k));
    return n[1] < n[0] ? 1 : n[0] < n[1] ? 0 : Math.random() < 0.5 ? 0 : 1;
  }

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
    const lane = opts && opts.haru ? 0 : opts && opts.lane !== undefined ? opts.lane : pickLane(s, rt);
    const from = G.lanes(s) === 2 && lane === 0 && !(opts && opts.haru) ? -1 : 1; // 들어오는 쪽 (-1 왼쪽, 1 오른쪽)
    const c = {
      id: rt.nextId++, type: type.id, x: from < 0 ? -16 : 175, from, lane, slot: -1, state: opts && opts.haru ? 'wait' : 'walk', want, got: 0, menu,
      patience: G.flow(s, d0).patience * (type.id === 'haru' ? 99 : 1), regular, walkPhase: Math.random() * 6,
      haru: !!(opts && opts.haru), met: false,
      spWant: !(opts && opts.haru) && wantSp(s, rt), // "특제 주세요!" (★)
    };
    rt.customers.push(c);
    return c;
  }
  // 특제 손님: 금빛 접시에 특제가 있을 때만, 접시가 찰수록 자주 (접시에 있는 것보다 많이 오지 않게)
  G.spCap = (s) => { const t = G.specialTier(s); return t ? Math.min(D.SP_PLATE.max, D.SP_PLATE.cap + Math.floor(t / D.SP_PLATE.per)) : 0; };
  function wantSp(s, rt) {
    const n = s.traySp || 0, cap = G.spCap(s); if (!n || !cap) return false;
    const waiting = rt.customers.filter((c) => c.spWant && !c.sp && c.state !== 'leave' && c.state !== 'sad').length;
    if (waiting >= n) return false;
    return Math.random() < D.SP_WANT.base + D.SP_WANT.fill * Math.min(1, n / cap);
  }
  // 골목 끝에서 기다리는 하루는 줄에 안 서요 (맞이하기를 누르면 들어와요)
  function queueList(rt, lane) {
    return rt.customers.filter((c) => c.state !== 'leave' && c.state !== 'sad' && c.state !== 'wait' && (lane === undefined || (c.lane || 0) === lane));
  }
  function assignSlots(rt) {
    assignLane(rt, 1);
    const q = queueList(rt, 0).sort((a, b) => a.id - b.id);
    // 맞이한 하루는 지금 주문받는 손님 바로 다음 (오래 기다리게 하지 않게)
    const h = q.find((c) => c.haru);
    if (h && rt.counter.cust !== h) {
      q.splice(q.indexOf(h), 1);
      const at = rt.counter.cust ? q.indexOf(rt.counter.cust) + 1 : 0;
      q.splice(at, 0, h);
    }
    q.forEach((c, i) => { c.slot = i; });
  }
  function assignLane(rt, k) { queueList(rt, k).sort((a, b) => a.id - b.id).forEach((c, i) => { c.slot = i; }); }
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

    // 손으로 건넨 손님 대신 오는 손님 (조금 뒤에 서둘러 와요)
    if (rt.rushQ && rt.rushQ.length && rt.t >= rt.rushQ[0].t) {
      const q = rt.rushQ.shift(), k = q.lane < G.lanes(s) ? q.lane : 0;
      if (queueList(rt, k).filter((c) => !c.haru).length < G.laneCap(s, k)) { const n = spawnCustomer(s, rt, { lane: k }); n.rush = true; n.x = n.from < 0 ? -12 : 172; ev(rt, 'rush', { id: n.id }); }
    }
    // 손님 오기
    // 북적 게이지: 손을 떼면 천천히 내려가요
    if (rt.jackpot && rt.t >= rt.jackpot) { rt.jackpot = 0; rt.buzz = D.BUZZ.after; rt.lastTap = rt.t; ev(rt, 'jackpotEnd'); }
    const bz = rt.buzz || 0, floor = !rt.quiet && s.courage.stage >= 3 ? D.BUZZ.smile : 0; // 웃는 콩이를 보러 늘 모여요
    if (bz > floor && rt.t - (rt.lastTap || -99) > D.BUZZ.idle && !G.jackpotOn(rt)) rt.buzz = Math.max(floor, bz - D.BUZZ.decay * dt);
    else if (bz < floor) rt.buzz = floor;
    if (!rt.quiet) { stepChal(s, rt, dt); G.cosTalkStep(s, rt, dt); }
    rt.spawnT -= dt * (1 + (rt.buzz || 0) * D.BUZZ.spawn);
    if (rt.spawnT <= 0) {
      rt.spawnT = G.spawnGap(s, d) * NG.rand(0.6, 1.4);
      const k = pickLane(s, rt), qm = Math.round(G.flow(s, d).queueMax + (rt.buzz || 0) * G.LANE_X[G.lanes(s)].flat().length);
      // 그냥 둘 땐 창구가 늘어도 전체 줄 길이는 그대로 (손으로 건네야 손님이 더 와요)
      if (queueList(rt).filter((c) => !c.haru).length < qm && queueList(rt, k).filter((c) => !c.haru).length < G.laneCap(s, k)) spawnCustomer(s, rt, { lane: k });
    }
    assignSlots(rt);

    // 손님 움직임
    for (const c of rt.customers) {
      c.walkPhase += dt * 8;
      // 나가기: 창구 하나면 왼쪽으로 지나가고, 둘이면 온 쪽으로 돌아가요. 그냥 가는 손님도 온 쪽으로
      if (c.state === 'leave' || c.state === 'sad') { const dir = c.state === 'sad' ? (c.from || 1) : G.lanes(s) === 2 ? (c.from || 1) : -1; c.x += dir * 34 * dt; continue; }
      if (c.state === 'wait') { const w = G.HARU_WAIT_X; c.moving = Math.abs(c.x - w) > 0.5; if (c.moving) c.x += Math.sign(w - c.x) * Math.min(Math.abs(w - c.x), 40 * dt); continue; }
      const SX = G.laneSlots(s, c.lane || 0);
      const tx = SX[Math.min(c.slot, SX.length - 1)] + (c.slot >= SX.length ? (c.slot - SX.length + 1) * 14 * Math.sign(SX[SX.length - 1] - SX[0] || 1) : 0);
      if (Math.abs(c.x - tx) > 0.5) { c.x += Math.sign(tx - c.x) * Math.min(Math.abs(tx - c.x), (c.rush ? 40 * D.TAP.rushSpeed : 40) * dt); c.moving = true; }
      else c.moving = false;
      // 콩이가 얼어 있는 동안엔 줄 선 손님이 기다려 줘요 (콩이 때문에 손님을 잃지 않게)
      if ((!c.haru || c.state !== 'story') && !rt.counter.shy) {
        c.patience -= dt;
        if (c.patience <= 0 && !c.haru) {
          // 받은 만큼만 내고 가요 (실패해서 잃는 건 없어요)
          if (c.got > 0) pay(s, rt, c, d); else { c.state = 'sad'; s.stats.lost++; ev(rt, 'sad', { id: c.id }); }
          for (const k of G.counters(rt)) if (k.cust === c) { k.cust = null; k.phase = 'idle'; }
        }
      }
    }
    rt.customers = rt.customers.filter((c) => c.x > -24 && c.x < 190);

    // 주문대
    const front = queueList(rt, 0).find((c) => c.slot === 0 && !c.moving);
    // 창구가 둘이면 주문대 고양이는 한 번에 한 창구만 받아요. 옮길 땐 잠깐 (그냥 둘 땐 창구가 늘어도 빨라지지 않게. 손으로 건네면 둘 다 바로)
    const lanes2 = G.lanes(s) > 1, inOrder = (k) => { const q = G.counters(rt)[k]; return !!(q.cust && q.phase === 'order'); };
    if (lanes2 && !inOrder(rt.turn || 0) && inOrder(1 - (rt.turn || 0))) { rt.turn = 1 - (rt.turn || 0); G.counters(rt)[rt.turn].t += D.LANE_SWITCH; }
    const attend = (k) => !lanes2 || (rt.turn || 0) === k;
    const cc = s.pos.counter;
    const ctr = rt.counter;
    if (front && ctr.cust !== front) {
      ctr.cust = front; ctr.phase = 'order'; ctr.t = G.orderTime(s, cc);
      if (cc === 'kongi' && !front.met) {
        front.met = true;
        G.addMeet(s, rt);
        // 손님 앞에선 숨지 않고 얼굴이 빨개져 얼어붙어요 (숨는 건 하루가 올 때만). 톡 누르면 응원 → 바로 주문
        if (front.haru) { if (!rt.haruChoice) { km.mood = 'hide'; km.moodT = 3; } }
        if (!front.haru) ev(rt, 'kongiHello', { stage: s.courage.stage });
      }
      if (front.haru && !rt.quiet) { front.state = 'story'; ctr.phase = 'story'; ev(rt, 'haruFront', { id: front.id }); }
    }
    if (ctr.cust && ctr.phase === 'order') {
      const sleeping = cc === 'mochi' && rt.cats.mochi.asleep;
      if (!sleeping && attend(0)) ctr.t -= dt * (ctr.shy ? 1 : d.orderMul);
      if (ctr.t <= 0) { ctr.phase = 'serve'; ctr.shy = false; ev(rt, 'order', { id: ctr.cust.id }); }
    }
    if (ctr.cust && ctr.phase === 'serve') {
      const c = ctr.cust;
      const take = Math.min(avail(s, c), c.want - c.got);
      if (take > 0) { takeTray(s, c, take); c.patience = Math.max(c.patience, 4); }
      if (c.got >= c.want) { pay(s, rt, c, d); ctr.cust = null; ctr.phase = 'idle'; }
    }
    if (ctr.cust && ctr.cust.state === 'sad') { ctr.cust = null; ctr.phase = 'idle'; }
    if (!ctr.cust || ctr.phase !== 'order' || s.pos.counter !== 'kongi') ctr.shy = false;
    // 2번 창구: 주문대 고양이가 두 창구를 같이 봐요 (콩이 얼어붙기·하루는 1번 창구에서만)
    const c2 = G.counters(rt)[1];
    if (G.lanes(s) > 1) {
      const f2 = queueList(rt, 1).find((c) => c.slot === 0 && !c.moving);
      if (f2 && c2.cust !== f2) { c2.cust = f2; c2.phase = 'order'; c2.t = G.orderTime(s, cc); }
      if (c2.cust && c2.phase === 'order') { if (!(cc === 'mochi' && rt.cats.mochi.asleep) && attend(1)) c2.t -= dt * d.orderMul; if (c2.t <= 0) { c2.phase = 'serve'; ev(rt, 'order', { id: c2.cust.id }); } }
      if (c2.cust && c2.phase === 'serve') {
        const c = c2.cust, take = Math.min(avail(s, c), c.want - c.got);
        if (take > 0) { takeTray(s, c, take); c.patience = Math.max(c.patience, 4); }
        if (c.got >= c.want) { pay(s, rt, c, d); c2.cust = null; c2.phase = 'idle'; }
      }
      if (c2.cust && c2.cust.state === 'sad') { c2.cust = null; c2.phase = 'idle'; }
    } else if (c2.cust) { c2.cust = null; c2.phase = 'idle'; }

    // 조합 찾기 (1초마다)
    rt.comboT = (rt.comboT || 0) - dt;
    if (rt.comboT <= 0) { rt.comboT = 1; G.checkCombos(s, rt); }
    // 골목 콘서트 조합: 나비가 가끔 노래해서 20초 동안 손님이 몰려와요
    if (G.comboOn(s, 'concert')) {
      if (rt.concertT === undefined) rt.concertT = NG.rand(20, 40);
      rt.concertT -= dt;
      if (rt.concertT <= 0) { rt.concertT = NG.rand(D.CONCERT.every[0], D.CONCERT.every[1]); s.boost = s.boost || {}; s.boost.cust = Math.max(s.boost.cust || 0, now + D.CONCERT.sec * 1000); rt.concertUntil = rt.t + D.CONCERT.sec; ev(rt, 'concert'); }
    }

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
          const all = s.hired.filter((c) => c !== 'kongi' && D.WANTS[c] && (!D.MAIN_CATS.includes(c) || Object.values(s.pos).includes(c)));
          const can = all.length > 1 ? all.filter((c) => c !== rt.lastWant) : all; // 같은 고양이가 연달아 조르지 않게
          if (can.length) { const cat = can[Math.floor(Math.random() * can.length)]; rt.want = { cat, until: rt.t + D.WANT.life, at: rt.t }; rt.lastWant = cat; ev(rt, 'want', { cat }); }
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
    else { c.meets += (G.has(s, 'step') ? 1.5 : 1) * (1 + G.decorFx(s, 'courage')); s.stats.kongiMeets++; }
    // 단계는 용기 도전으로만 올라요 (G.addCheer)
  };

  // 꺼내기: 특제 손님(★)은 금빛 접시의 특제부터, 다른 손님은 보통 진열장에서만 (손님이 고른 맛 그대로 특제로 구웠어요)
  function avail(s, c) { return s.tray + (c && c.spWant ? s.traySp || 0 : 0); }
  G.availFor = avail;
  function takeTray(s, c, n) {
    const sp = c.spWant ? Math.min(s.traySp || 0, n) : 0;
    s.traySp = (s.traySp || 0) - sp; s.tray -= n - sp;
    c.got += n; c.sp = (c.sp || 0) + sp;
  }
  G.specialTier = (s) => Math.min(D.SPECIALS.length, s.lv.paw || 0);
  function pay(s, rt, c, d) {
    const menu = D.MENUS.find((m) => m.id === c.menu) || D.MENUS[0];
    const n0 = c.got, sp = Math.min(c.sp || 0, n0), tier = G.specialTier(s);
    const n = n0 - sp + (tier ? sp * D.SPECIAL_MUL(tier) : sp);
    const kongiAt = s.pos.counter === 'kongi';
    const regular = !!(c.regular && s.courage.stage >= 2 && kongiAt); // 단골은 웃돈
    // 콩이 손님은 값을 더 내고, 응원받은 손님은 1.5배
    // 황금 붕어빵 조합: 가끔 황금 붕어빵이 섞여 8배 (특기 "반짝 행운"이면 더 자주)
    const gold = !c.haru && G.comboOn(s, 'goldfish') && Math.random() < D.GOLDFISH.chance + D.GOLDFISH.perk * G.perkN(s, 'gold');
    const jack = !c.haru && G.jackpotOn(rt);
    const spHit = !!(c.spWant && sp > 0); // 특제를 찾던 손님에게 특제를 건넸어요
    const earned = Math.round(menu.price * d.priceMul * n * G.tip(s) * (c.cheered ? D.CHEER.payMul : 1) * (regular ? D.REGULAR_TIP : 1) * (gold ? D.GOLDFISH.mul : 1) * (jack ? D.BUZZ.jackMul : 1) * (spHit ? D.SP_WANT.mul : 1));
    if (gold) ev(rt, 'goldfish', { x: c.x, amount: earned });
    s.money += earned; s.totalEarned += earned; s.stats.earned += earned; s.stats.served++; s.stats.sold += n0; s.stats.special = (s.stats.special || 0) + sp;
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
    // 작은 하트: 콩이가 주문대에서 받은 손님, 찾던 특제를 건넨 손님 (콩이가 가게에 있으면)
    const kongiHere = Object.values(s.pos).includes('kongi');
    // (비운 동안엔 안 모여요. bitGap초에 한 번)
    if (!rt.quiet && !c.haru && rt.t - (rt.cvBitAt === undefined ? -99 : rt.cvBitAt) >= D.COURAGE.bitGap) {
      const amt = spHit && kongiHere ? D.COURAGE.bit.special : kongiAt && !(c.lane || 0) ? D.COURAGE.bit.serve : 0;
      if (amt) { rt.cvBitAt = rt.t; G.courageBit(s, rt, amt, true); }
    }
    ev(rt, 'coin', { id: c.id, amount: earned, x: c.x, regular, cheered: !!c.cheered, sp, manual: !!c.manual, kongi: kongiAt && !(c.lane || 0) && !c.haru, jack, spHit, gold });
    return earned;
  }

  G.giveLetter = function (s, rt, id) {
    if (s.letters[id]) return;
    s.letters[id] = { at: NG.now(), read: false };
    ev(rt, 'letter', { id });
  };

  // ── 20일 이야기 (D.SCHEDULE): 며칠째인지 ─────────────
  G.dayNum = (t) => Math.floor((t + (9 - D.DAY_START_H) * 3600000) / 86400000); // 한국 새벽 5시에 바뀌는 날 번호
  G.dayStartAt = (n) => n * 86400000 - (9 - D.DAY_START_H) * 3600000;
  G.storyDay = (s) => G.dayNum(NG.now()) - (s.story.startDay || 0) + 1; // 첫날이 1일째
  G.dayOf = (key) => D.SCHEDULE.indexOf(key) + 1; // 그 장면이 열리는 날 (없으면 0 = 언제나)
  G.dayOpensAt = (s, key) => G.dayStartAt((s.story.startDay || 0) + Math.max(1, G.dayOf(key)) - 1);
  // ── 하루 생일 마감 (2026-12-10): 생일 = 「생일 소원」이 열리는 날 (20일째) ──
  G.birthdayDay = () => G.dayOf('v10');
  G.daysLeft = (s) => G.birthdayDay() - G.storyDay(s); // 0 = 오늘이 생일, 음수 = 지났어요
  // 생일 장면을 봤는데 자전거가 아직이면 「늦은 생일 선물」을 기다리는 중
  G.lateGift = (s) => !s.story.chapterDone && G.visitDone(s, 'v10');
  // 늦은 날마다 하루 친구들이 붕어빵을 더 사 가요 (생일날 ×2 → 하루마다 +1, 최대 ×4). 며칠씩 돈만 모으지 않게
  G.lateMul = (s) => (G.lateGift(s) ? 1 + D.LATE_HELP.step * Math.min(D.LATE_HELP.max, 1 + Math.max(0, -G.daysLeft(s))) : 1);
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
    const waitAt = s.story.lastVisitAt + (s.story.skipWait ? 0 : v.wait * 1000), dayAt = G.dayOpensAt(s, v.id);
    // dayGate: 그날이 안 돼서 기다리는 중 (광고로 당길 수 없어요)
    return { visit: v, readyAt: Math.max(waitAt, dayAt), dayGate: dayAt > waitAt && dayAt > NG.now(), met: G.reqMet(s, v.req), hint: v.hint };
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
      G.addHearts(s, rt, 0); // 하루를 만나야 열리는 용기 단계 (용감한 → 웃는)
    } else if (nv && nv.daily) s.story.haruDailyAt = NG.now();
    if (c) { c.state = 'queue'; c.patience = 30; rt.counter.phase = 'serve'; rt.counter.cust = c; }
  };
  // 광고 보고 하루 빨리 부르기 (방문마다 몇 번까지)
  G.canCallHaru = function (s) {
    const nv = G.nextVisit(s);
    return !!(nv && nv.visit && !nv.dayGate && NG.now() < nv.readyAt && (s.story.calls || 0) < D.CALL_HARU.perVisit);
  };
  G.callHaru = function (s) {
    if (!G.canCallHaru(s)) return false;
    s.story.lastVisitAt -= D.CALL_HARU.sec * 1000; s.story.calls = (s.story.calls || 0) + 1;
    return true;
  };
  // 고비 장면: 결심한 콩이 (용기 5) + 모찌가 있으면 (모찌·치즈가 조는 장면이라 둘 다 있어야 해요)
  G.crisisReady = (s) => s.courage.ready && (s.courage.lv || 0) === 5 && G.hired(s, 'mochi');
  // 콩이가 할 말이 있어요 (저절로 안 뜨고, 콩이·목표 카드를 누르면 장면): 떨리는 콩이 장면 또는 고비 장면
  G.kongiTalk = (s) => s.story.kongiTalk || (G.crisisReady(s) ? 'crisis' : null);
  // 용기 막대: 다음 단계까지 { have, need, lv, gate } · gate: 'crisis'(결심한 콩이: 고비 장면을 기다려요) | 'haru'(하트는 다 찼고 하루를 만나야 해요)
  G.courageProg = function (s) {
    const c = s.courage, lv = c.lv || 0, need = D.COURAGE.need[lv];
    if (need === undefined) return null; // 웃는 콩이: 다 컸어요
    if (!need) return { have: 0, need: 0, unit: '♥', lv, gate: 'crisis' };
    const have = Math.min(c.hearts || 0, need);
    return { have, need, unit: '♥', lv, gate: lv === 8 && have >= need && !G.visitDone(s, D.COURAGE.haruGate) ? 'haru' : null };
  };
  // 하트를 더해요. 다 차면 다음 단계 (여러 단계를 한 번에 오를 수도). 오른 단계 수를 돌려줘요
  G.addHearts = function (s, rt, n) {
    const c = s.courage; if (c.lv === undefined) c.lv = 0;
    if (c.lv >= D.COURAGE_NAMES.length - 1) return 0;
    c.hearts = (c.hearts || 0) + Math.max(0, n || 0);
    let ups = 0;
    for (;;) {
      const need = D.COURAGE.need[c.lv];
      if (need === undefined) { c.hearts = 0; break; }
      if (!need) { c.hearts = Math.min(c.hearts, D.COURAGE.bank); break; } // 결심한 콩이: 고비 장면이 먼저
      if (c.hearts < need) break;
      if (c.lv === 8 && !G.visitDone(s, D.COURAGE.haruGate)) { c.hearts = need; break; } // 용감한 콩이: 하루를 만나야
      c.hearts -= need; G.setCourage(s, rt, c.lv + 1); ups++;
    }
    return ups;
  };
  G.addCheer = (s, rt, n) => G.addHearts(s, rt, n); // 예전 이름
  // 작은 하트 조각: 다 모이면 하트 한 칸
  // daily: 손님·특제로 모으는 조각은 하루 bitDay개까지 (우다다로 손님이 몰려도 용기가 한 번에 안 차게)
  G.courageBit = function (s, rt, amt, daily) {
    const c = s.courage, pg = G.courageProg(s); if (!pg || pg.gate) return;
    if (daily) {
      const today = G.storyDay(s); if (c.bitDay !== today) { c.bitDay = today; c.bitN = 0; }
      if ((c.bitN || 0) >= D.COURAGE.bitDay) return;
    }
    c.bits = (c.bits || 0) + amt;
    if (rt) ev(rt, 'cvMini', { amt });
    if (c.bits >= 1 - 1e-9) { const n = Math.floor(c.bits + 1e-9); c.bits = Math.max(0, c.bits - n); if (daily) c.bitN = (c.bitN || 0) + n; if (rt) ev(rt, 'cvBit', { n }); G.addHearts(s, rt, n); }
  };
  G.setCourage = function (s, rt, lv) {
    const c = s.courage, st0 = c.stage;
    c.lv = lv; c.stage = D.COURAGE.stageAt[lv];
    if (lv === 5) { c.ready = true; if (rt) ev(rt, 'ready'); }
    if (c.stage !== st0) G.courageGift(s, rt, c.stage);
    if (rt) ev(rt, 'stage', { stage: c.stage, lv, newStage: c.stage !== st0 });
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
    G.courageBit(s, rt, D.COURAGE.bit.peek); // 하트 한 칸
    s.story.skipWait = true;
  };
  // 고비 장면을 넘기면 씩씩한 콩이 (미리 모아 둔 하트는 이어서)
  G.passCrisis = function (s, rt) { s.courage.ready = false; G.setCourage(s, rt, 6); G.addHearts(s, rt, 0); };
  // 용기 단계 선물: 콩이 옷 (입혀 줘요). 받은 옷 id를 돌려줘요
  G.courageGift = function (s, rt, stage) {
    const id = D.COURAGE_GIFT[stage]; if (!id || s.cos.owned.includes(id)) return null;
    s.cos.owned.push(id); s.cos.equip.kongi = id;
    if (rt) ev(rt, 'cosGift', { id });
    return id;
  };
  // 옷 칭찬: 옷 입은 고양이가 있으면 가끔 주문대 손님이 칭찬하고 고양이가 대답해요
  G.cosTalkStep = function (s, rt, dt) {
    rt.cosT = (rt.cosT === undefined ? NG.rand(8, 16) : rt.cosT) - dt;
    if (rt.cosT > 0) return;
    rt.cosT = NG.rand(D.COS_TALK_EVERY[0], D.COS_TALK_EVERY[1]);
    const c = rt.counter.cust; if (!c || c.haru) return;
    const cats = Object.values(s.pos).filter((id) => id && s.cos.equip[id] && D.COS_TALK[s.cos.equip[id]]);
    if (!cats.length) return;
    const cat = cats[Math.floor(Math.random() * cats.length)];
    ev(rt, 'cosTalk', { cust: c.id, cat, cos: s.cos.equip[cat] });
  };
  // 자전거 선물하기 (1장 끝): 부품을 다 모으고 하루 이야기를 다 보면
  G.canBuyBike = (s) => !s.story.bikeBought && s.bike >= D.BIKE_PARTS.length && s.story.visit >= D.VISITS.length;
  G.buyBike = function (s) {
    s.story.bikeBought = true; s.story.chapterDone = true; s.story.haruDailyAt = NG.now();
    s.story.late = G.daysLeft(s) < 0; // 생일(20일째)이 지났으면 「늦은 생일 선물」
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
    const g = G.decorSetOf(id); if (g && (G.decorNext(s, g.id) !== id || !G.setOpen(s, g))) return false; // 세트 안에서는 차례대로, 가게 단계가 되면
    s.money -= m.cost; s.decor.push(id); s.stats.buys++;
    return true;
  };
  // 자리 바꾸기: 다른 고양이가 있으면 서로 바꾸고, 빈자리면 옮겨요 (주문대는 비울 수 없어요)
  G.setPos = function (s, rt, pos, cat) {
    const other = Object.keys(s.pos).find((p) => s.pos[p] === cat);
    if (!other || other === pos) return false;
    if (!s.pos[pos] && other === 'counter') return false;
    s.pos[other] = s.pos[pos] || null; s.pos[pos] = cat;
    if (rt) G.resetCounters(rt);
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
    if (rt) { G.resetCounters(rt); G.syncMolds(s, rt); }
    return true;
  };
  // ── 누르기 (2026-12-09 개편) ─────────────────
  // 굽는 고양이·틀을 누르면 그 틀이 바로 구워져 진열장으로 (앞발 힘만큼 여러 개, 가끔 특제)
  // 주문대 고양이를 누르면 맨 앞 손님에게 바로 건네고, 그 손님 대신 새 손님이 서둘러 와요
  G.tapBreads = (s, lv) => D.TAP.breads(lv === undefined ? s.lv.paw : lv) * (1 + 0.3 * G.perkN(s, 'paw') + G.decorFx(s, 'tap'));
  G.specChance = (s) => (G.specialTier(s) ? D.TAP.spec + (G.hired(s, 'byeol') ? D.TAP.byeol : 0) : 0);
  // 북적 게이지 올리기 (꽉 차면 대박)
  G.jackpotOn = (rt) => !!rt && (rt.jackpot || 0) > rt.t;
  G.addBuzz = function (s, rt, v) {
    if (G.jackpotOn(rt) || rt.quiet) return;
    rt.buzz = Math.min(1, (rt.buzz || 0) + v);
    if (rt.buzz >= 1) { rt.jackpot = rt.t + D.BUZZ.jackSec; rt.buzz = 1; rt.spawnT = Math.min(rt.spawnT, 0.2); s.stats.jackpots = (s.stats.jackpots || 0) + 1; ev(rt, 'jackpot'); }
  };
  G.tapBake = function (s, rt, i) {
    const m = rt.molds[i]; if (!m) return 0;
    const cap = G.trayCap(s);
    rt.lastTap = rt.t;
    G.addBuzz(s, rt, D.BUZZ.bake);
    const want = G.tapBreads(s);
    let n = Math.max(1, Math.floor(want) + (Math.random() < want % 1 ? 1 : 0));
    // 특제는 금빛 접시로 (접시가 꽉 차면 보통 붕어빵), 나머지는 진열장으로. 진열장이 꽉 차도 접시에 자리가 있으면 특제는 나와요
    let sp = 0; const ch = G.specChance(s), spRoom = Math.max(0, G.spCap(s) - (s.traySp || 0));
    if (s.tray >= cap && !spRoom) { ev(rt, 'trayFull', { i }); return 0; }
    for (let k = 0; k < n; k++) if (sp < spRoom && Math.random() < ch) sp++;
    const norm = Math.max(0, Math.min(n - sp, cap - s.tray));
    n = norm + sp;
    if (!n) { ev(rt, 'trayFull', { i }); return 0; }
    s.tray += norm; s.traySp = (s.traySp || 0) + sp;
    const ripe = m.p >= 0.92; // 다 익어 반짝이던 틀 (효과만 달라요, 값은 같아요)
    m.p = 0; m.flash = 0.18; s.stats.taps++;
    // 번개 앞발부터는 번개가 옆 틀로 튀어 같이 구워져요
    if (D.upLook('paw', s.lv.paw).tier >= 3) { const z = G.comboOn(s, 'electric') ? 0.3 : 0.12; rt.molds.forEach((o) => { if (o !== m && o.p < 1) o.p = Math.min(1, o.p + z); }); }
    const tier = G.specialTier(s);
    if (tier > (s.specSeen || 0)) s.specSeen = tier; // 예전 저장 (특제가 생기기 전에 앞발 힘을 올린 사람)
    ev(rt, 'tapBake', { i, n, sp, ripe });
    return n;
  };
  G.tapMold = G.tapBake; // 예전 이름 (도구들)
  // 고양이를 눌렀을 때 그 고양이가 맡은 틀 (가장 많이 구워진 것)
  G.moldOf = function (s, rt, cat) {
    const pos = Object.keys(s.pos).find((p) => s.pos[p] === cat); if (!pos) return -1;
    const bk = G.bakers(s); let best = -1;
    rt.molds.forEach((m, i) => { if (bk[i % bk.length] === pos && (best < 0 || m.p > rt.molds[best].p)) best = i; });
    return best;
  };
  G.isBaker = (s, cat) => G.bakers(s).some((p) => s.pos[p] === cat);
  // 주문대: 맨 앞 손님에게 바로 건네기. 돌려주는 값 { ok, money } 또는 { why: 'none' | 'bread' }
  G.tapServe = function (s, rt, lane) {
    const cs = G.counters(rt).slice(0, G.lanes(s));
    const ok = (k) => k.cust && !k.cust.haru && k.phase !== 'story';
    // 창구를 안 정했으면 (주문대 고양이를 누름): 바로 건넬 수 있는 창구부터
    if (lane === undefined) {
      const ready = cs.findIndex((k) => ok(k) && avail(s, k.cust) >= k.cust.want - k.cust.got);
      lane = ready >= 0 ? ready : Math.max(0, cs.findIndex(ok));
    }
    const ctr = cs[lane] || cs[0], c = ctr.cust;
    rt.lastTap = rt.t;
    // 콤보: 1초 안에 이어 누르면 올라가요
    const cb = rt.combo || (rt.combo = { n: 0, t: -9 });
    cb.n = rt.t - cb.t <= D.COMBO.gap ? cb.n + 1 : 1; cb.t = rt.t;
    G.addBuzz(s, rt, D.BUZZ.serve);
    if (s.pos.counter === 'mochi' && rt.cats.mochi.asleep) { rt.cats.mochi.asleep = false; rt.cats.mochi.t = 0; }
    if (!c || c.haru || ctr.phase === 'story' || c.state !== 'queue' && c.state !== 'walk') {
      // 주문대에 손님이 없으면: 걸어오는 맨 앞 손님은 바로 주문대로, 줄이 비었으면 "어서 오세요~" 하고 손님을 불러요
      const k = cs.indexOf(ctr) < 0 ? 0 : cs.indexOf(ctr);
      const q = queueList(rt, k).filter((x) => !x.haru).sort((a, b) => a.slot - b.slot)[0];
      if (q && q.slot === 0 && q.moving) { q.x = G.laneSlots(s, k)[0]; q.moving = false; ev(rt, 'tapCall', { lane: k, pulled: true }); return { why: 'pull' }; }
      if (!q && !(rt.rushQ || []).some((r) => r.lane === k && r.t - rt.t < 1.5) && !rt.customers.some((x) => x.haru && x.state !== 'wait')) {
        (rt.rushQ = rt.rushQ || []).push({ t: rt.t + 0.3, lane: k }); ev(rt, 'tapCall', { lane: k }); return { why: 'call' };
      }
      return { why: 'none' };
    }
    if (ctr === rt.counter && G.canCheer(s, rt)) G.cheer(s, rt); // 얼어붙은 콩이는 응원부터
    // 한 번 누르면 한 개씩. 진열장이 비었으면 주문대 고양이가 그 자리에서 하나 구워 건네요 (헛손질 없게)
    let quick = false;
    if (avail(s, c) <= 0) { s.tray += 1; quick = true; }
    const sp0 = c.sp || 0;
    takeTray(s, c, 1);
    const gaveSp = (c.sp || 0) > sp0;
    s.stats.taps++;
    if (c.got < c.want) {
      if (ctr.phase === 'order') ctr.t = Math.max(ctr.t, 0.5); // 누르는 동안엔 고양이가 혼자 다 담아 버리지 않게
      ctr.shy = false;
      ev(rt, 'tapServe', { id: c.id, x: c.x, n: 1, part: true, lane: c.lane || 0, quick, sp: gaveSp, combo: cb.n, got: c.got, want: c.want }); return { ok: true, money: 0 };
    }
    c.manual = true;
    let money = pay(s, rt, c, G.derived(s));

    ctr.cust = null; ctr.phase = 'idle'; ctr.shy = false;
    s.stats.served2 = (s.stats.served2 || 0) + 1;
    rt.taps = (rt.taps || []).filter((x) => rt.t - x[0] < D.TAP.window);
    rt.taps.push([rt.t, money]);
    // 손으로 건넨 만큼 새 손님이 서둘러 와요 (그냥 두면 예전처럼)
    // 텀은 간판(손님 오는 간격)에 맞춰요. 줄은 가게가 받을 수 있는 길이까지만 (처음 작은 가게에서 손님이 끝없이 몰리지 않게)
    const d1 = G.derived(s), k = c.lane || 0, qmax = Math.min(G.laneCap(s, k), G.flow(s, d1).queueMax + 1);
    if (queueList(rt, k).filter((q) => !q.haru).length + (rt.rushQ || []).filter((q) => q.lane === k).length < qmax) (rt.rushQ = rt.rushQ || []).push({ t: rt.t + Math.max(D.TAP.rushDelay, d1.custInterval * D.TAP.rushK), lane: k });
    ev(rt, 'tapServe', { id: c.id, x: c.x, n: 1, money, lane: k, quick, sp: gaveSp, combo: cb.n, done: true });
    return { ok: true, money };
  };
  // 요구 말풍선 누르기: 뜬 지 0.8초가 지나야 돼요 (연타하다 모르고 눌리지 않게)
  G.tapWant = function (s, rt) {
    if (!rt.want || rt.t - (rt.want.at || 0) < D.TAP.wantGuard) return null;
    return G.fulfillWant(s, rt, false);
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
    // 말풍선이 없으면 하트만 (자는 모찌는 깨워 줘요)
    if ((rt.petCd[cat] || 0) > rt.t) return { heart };
    rt.petCd[cat] = rt.t + G.PET_CD;
    if (cat === 'mochi' && rt.cats.mochi.asleep) { rt.cats.mochi.asleep = false; rt.cats.mochi.t = 0; return { text: '모찌가 깼어요!', good: 1, heart }; }
    return { heart };
  };
  // 뒷이야기: 그 고양이를 고용했거나 그 손님을 만났고, 그날(D.SCHEDULE)이 되면 "오늘의 이야기"로 와요 (돈 안 들어요)
  G.sideMet = (s, x) => (!x.late || G.lateGift(s)) && (x.need.cat ? G.hired(s, x.need.cat) : (s.dex[x.need.cust] || 0) > 0);
  G.sideOpen = (s, id) => (s.sides || []).includes(id);
  G.sideDayOk = (s, id) => G.storyDay(s) >= G.dayOf('side:' + id);
  G.sideReady = (s, x) => !G.sideOpen(s, x.id) && G.sideMet(s, x) && G.sideDayOk(s, x.id);
  G.todaySide = (s) => { for (const k of D.SCHEDULE) { if (!k.startsWith('side:')) continue; const x = D.SIDE.find((q) => 'side:' + q.id === k); if (x && G.sideReady(s, x)) return x; } return null; };
  G.openSide = function (s, id) {
    const x = D.SIDE.find((q) => q.id === id);
    if (!x || !G.sideReady(s, x)) return false;
    s.sides.push(id);
    return true;
  };
  G.buySide = G.openSide; // 예전 이름 (시뮬레이터)
  // 요구 들어주기: 가게 8초치 수입 + 하트 2개 + 고양이마다 다른 효과
  G.wantReward = (s) => Math.max(50, Math.round((G.incomePerMin(s) / 60) * D.WANT.incomeSec));
  G.fulfillWant = function (s, rt, hearted) {
    const cat = rt.want.cat, w = D.WANTS[cat], now = NG.now();
    rt.want = null; rt.wantT = NG.rand(D.WANT.every[0], D.WANT.every[1]);
    let money = G.wantReward(s);
    // 콩이 "무서워…"를 쓰다듬는 것도 응원으로 세요 (2026-12-09 AI 테스트: 셋 다 이걸 응원인 줄 알고 눌렀는데 목표가 안 올랐어요)
    let prog = null;
    if (w.fx === 'courage') {
      G.courageBit(s, rt, D.COURAGE.bit.want);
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
  G.canCheer = (s, rt) => !!(rt.counter.shy && rt.counter.cust && rt.counter.phase === 'order'); // 얼어붙기는 없앴어요 (늘 false)
  // ── 용기 도전 (2026-12-09) ─────────────────
  // 가끔 콩이가 "해 볼래…!" (ask) → 콩이를 누르면 4초 동안 도전 (go) → 우다다 응원으로 칸을 채우면 하트 한 칸 + 손님이 큰돈
  G.chalOn = (rt) => !!rt.chal;
  // 오늘 남은 도전 횟수 (날은 새벽 5시에 바뀌어요)
  G.chalLeft = (s) => Math.max(0, D.CHAL.perDay - (s.courage.chalDay === G.storyDay(s) ? s.courage.chalN || 0 : 0));
  G.chalCan = (s) => { if (!s.story.prologue || !Object.values(s.pos).includes('kongi') || s.story.kongiTalk || !G.chalLeft(s)) return false; const pg = G.courageProg(s); return !!pg && pg.gate !== 'crisis'; }; // 하루를 기다리는 동안에도 도전은 돼요 (큰돈)
  function stepChal(s, rt, dt) {
    const ch = rt.chal;
    if (!ch) {
      if (!G.chalCan(s) || rt.customers.some((c) => c.haru && c.state !== 'wait' && c.state !== 'leave')) return;
      if (rt.chalT === undefined) rt.chalT = rt.chalT0 = D.CHAL.first;
      rt.chalT -= dt * (1 + 0.5 * (rt.buzz || 0)); // 북적일수록 조금 자주
      if (rt.chalT <= 0) { rt.chal = { phase: 'ask', until: rt.t + D.CHAL.ask }; ev(rt, 'chalAsk'); }
      return;
    }
    // 그냥 지나가면 금방 다시 (쉬는 시간의 절반). 실패하면 연속 성공이 끊겨요
    if (ch.phase === 'ask' && rt.t > ch.until) { rt.chal = null; chalRest(rt, 0.5); }
    if (ch.phase === 'go' && rt.t > ch.end) { rt.chal = null; chalRest(rt, 0.6); s.courage.streak = 0; ev(rt, 'braveFail'); }
  }
  // 쉬는 시간 (막대의 회색 하트가 이만큼 걸려 차올라요)
  function chalRest(rt, k) { rt.chalT = rt.chalT0 = NG.rand(D.CHAL.every[0], D.CHAL.every[1]) * (k || 1); }
  G.chalRest = (rt) => (rt.chal ? 1 : rt.chalT0 ? NG.clamp(1 - (rt.chalT || 0) / rt.chalT0, 0, 1) : 0);
  G.chalStart = function (s, rt) {
    if (!rt.chal || rt.chal.phase !== 'ask') return false;
    rt.chal = { phase: 'go', end: rt.t + D.CHAL.sec, need: Array.isArray(D.CHAL.need) ? D.CHAL.need[0] : D.CHAL.need, have: 0 };
    rt.cats.kongi.mood = 'shy'; rt.cats.kongi.moodT = D.CHAL.sec;
    ev(rt, 'chalGo');
    return true;
  };
  // 도전 성공: 하트 = 연속 성공 콤보(1 → 2 → 2 → 3) + 그날 첫 3번은 하나 더. 손님이 큰돈
  G.chalHearts = function (s) {
    const c = s.courage, today = G.storyDay(s), S = D.COURAGE.streak;
    const n = c.chalDay === today ? c.chalN || 0 : 0;
    const st = (c.streak || 0) + 1;
    return { base: S[Math.min(st, S.length) - 1], bonus: n < D.COURAGE.daily ? 1 : 0, streak: st };
  };
  G.chalTap = function (s, rt) {
    const ch = rt.chal; if (!ch || ch.phase !== 'go') return false;
    ch.have++;
    ev(rt, 'chalTap', { have: ch.have, need: ch.need });
    if (ch.have < ch.need) return true;
    rt.chal = null; chalRest(rt);
    s.stats.cheers++;
    const c = s.courage, h = G.chalHearts(s), today = G.storyDay(s);
    if (c.chalDay !== today) { c.chalDay = today; c.chalN = 0; }
    c.chalN = (c.chalN || 0) + 1; c.streak = h.streak;
    const lv0 = c.lv || 0, hearts = h.base + h.bonus;
    G.addHearts(s, rt, hearts);
    const money = Math.max(100, Math.round((G.incomePerMin(s) * D.CHAL.rewardMin) / 10) * 10);
    s.money += money; s.totalEarned += money; s.stats.earned += money;
    rt.cats.kongi.mood = 'up'; rt.cats.kongi.moodT = 2;
    ev(rt, 'brave', { money, hearts, base: h.base, bonus: h.bonus, streak: h.streak, prog: (c.lv || 0) === lv0 ? G.courageProg(s) : null });
    return true;
  };
  // 얼어붙기는 없앴어요 (canCheer는 늘 false). 예전 부르는 곳을 위해 남겨 둬요
  G.cheer = function (s, rt) {
    if (!G.canCheer(s, rt)) return false;
    const ctr = rt.counter;
    ctr.t = Math.min(ctr.t, 0.25); ctr.shy = false; ctr.cust.cheered = true;
    s.stats.cheers++; G.addHearts(s, rt, 1);
    ev(rt, 'cheer', { prog: G.courageProg(s) });
    return true;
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
    else if (m.courage) prog = (s.courage.lv || 0) >= m.courage ? 1 : 0;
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

  // ── 냥 꾸러미 (상점): 지금 받으면 얼마인지 ─────────────
  G.packAmount = function (s, id) {
    const p = D.PACKS[id]; if (!p) return 0;
    return Math.max(p.floor, Math.round((G.incomePerMin(s) * p.min) / 1000) * 1000);
  };
  // 이 꾸러미로 "다음:" 차례(D.ROADMAP)를 어디까지 살 수 있는지 { first, last, n } (하나도 못 사면 null)
  // 고양이 자리·가게 단계 순서는 D.ROADMAP이 이미 맞춰 둬서 값만 더해 봐요
  G.packReach = function (s, id) {
    const g = G.nextGoal(s); if (!g || g.wait) return null;
    let left = s.money + G.packAmount(s, id), n = 0, first = null, last = null;
    const hireN = {};
    let shopN = s.shop, bikeN = s.bike;
    for (const key of D.ROADMAP) {
      const [kind, v] = key.split(':');
      let it = null;
      if (kind === 'hire' && !G.hired(s, v) && !hireN[v]) { it = { name: `${D.CATS[v].name} 고용`, cost: D.CATS[v].cost }; hireN[v] = 1; }
      if (kind === 'shop' && shopN < Number(v)) { const st = D.SHOP_STAGES[shopN + 1]; it = { name: `${st.name}로 넓히기`, cost: st.cost }; shopN++; }
      if (kind === 'bike' && bikeN < Number(v)) { const p = D.BIKE_PARTS[bikeN]; if (p) it = { name: `자전거 ${p.name}`, cost: p.cost }; bikeN++; }
      if (!it) continue;
      if (left < it.cost) break;
      left -= it.cost; n++; if (!first) first = it; last = it;
    }
    if (!n || (n === 1 && s.money >= first.cost)) return null; // 지금 돈으로도 살 수 있는 한 개뿐이면 말 안 해요
    return { first, last, n };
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
