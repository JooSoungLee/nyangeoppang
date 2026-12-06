// 가게 장면 그리기: 160×150 도트 그림을 그린 뒤 화면 크기로 키우고, 글씨는 화면 해상도로 따로 써요
(function () {
  const A = NG.ART, D = NG.DATA, G = NG.G;
  const R = A.R;
  const W = 160, H = 150;
  const S = (NG.SCENE = {
    panel: null, panelK: 0, act: null, preview: null, tod: 'night',
    floats: [], parts: [], bubbles: {}, fx: { kongiOff: 0, eatT: 0, happy: {}, haruBang: 0 }, custTalk: null,
  });
  const low = A.canvas(W, H);
  const L = low.getContext('2d');
  L.imageSmoothingEnabled = false;
  let cv = null, X = null, dpr = 1, k = 1;

  S.init = function (canvas) { cv = canvas; X = cv.getContext('2d'); S.resize(); };
  S.resize = function () {
    if (!cv) return;
    const r = cv.getBoundingClientRect();
    dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.width = Math.round(r.width * dpr); cv.height = Math.round((r.width * H / W) * dpr);
    k = cv.width / W;
  };
  S.toLogical = function (cx, cy) {
    const r = cv.getBoundingClientRect();
    return { x: ((cx - r.left) / r.width) * W, y: ((cy - r.top) / r.height) * H };
  };

  // ── 배경 (시간대·테마마다 한 번만) ─────────────
  function bgKey(s) { return [S.tod, theme(s), G.visitDone(s, 'v5') ? 1 : 0, s.story.chapterDone ? 1 : 0].join(':'); }
  function theme(s) { return (S.preview && S.preview.theme !== undefined) ? S.preview.theme : s.cos.equip.theme; }
  function drawBg(x, s) {
    const tod = S.tod, th = theme(s);
    const sky = th === 'starry' ? ['#1a1238', '#241848', '#2e1f58', '#3a2768', '#46307a']
      : tod === 'day' ? ['#7fb0e0', '#8fbde6', '#a0c8ea', '#b2d3ee', '#c4def2']
        : tod === 'dusk' ? ['#4a3a78', '#7a4a7a', '#b8607a', '#e0866a', '#f2b070']
          : ['#121430', '#151733', '#191b3c', '#1e1f45', '#24244e'];
    for (let i = 0; i < 5; i++) R(x, 0, i * 8, W, 8, sky[i]);
    if (tod !== 'day' || th === 'starry') {
      for (const [sx, sy] of [[8, 6], [27, 14], [49, 4], [70, 11], [93, 7], [101, 19], [124, 24], [60, 21], [140, 3], [150, 13], [15, 22], [82, 2]]) R(x, sx, sy, 1, 1, tod === 'dusk' ? '#f4d8c8' : '#c9cbe8');
      if (th === 'starry') for (let i = 0; i < 50; i++) { const px = (i * 23) % W; const py = 4 + ((i * 7 + px / 3) % 24); R(x, px, py, 1, 1, i % 3 ? 'rgba(220,210,255,.5)' : '#ffffff'); }
    }
    if (tod === 'night' || th === 'starry') for (let y = -5; y <= 5; y++) for (let q = -5; q <= 5; q++) if (q * q + y * y <= 25 && (q + 2) * (q + 2) + (y - 1) * (y - 1) > 16) R(x, 138 + q, 10 + y, 1, 1, '#f4ecc8');
    if (tod === 'day') { R(x, 18, 8, 14, 3, '#eef4fa'); R(x, 22, 6, 8, 2, '#eef4fa'); R(x, 104, 14, 18, 3, '#eef4fa'); R(x, 109, 12, 9, 2, '#eef4fa'); }
    // 먼 지붕
    const roof = tod === 'day' ? '#6a7890' : tod === 'dusk' ? '#3e2e52' : '#1a1a34';
    for (const [rx, rw, rh] of [[0, 30, 10], [28, 26, 6], [52, 40, 12], [90, 22, 8], [110, 30, 14], [138, 22, 9]]) R(x, rx, 40 - rh, rw, rh, roof);
    // 벽돌 벽
    const wall = tod === 'day' ? ['#9a6a5a', '#875848'] : tod === 'dusk' ? ['#6a4448', '#593a3e'] : ['#4a3438', '#3a282c'];
    R(x, 0, 36, W, 76, wall[0]);
    for (let y = 36; y < 112; y += 5) { R(x, 0, y, W, 1, wall[1]); const off = ((y - 36) / 5) % 2 ? 4 : 0; for (let q = off; q < W; q += 9) R(x, q, y, 1, 5, wall[1]); }
    // 창문
    const lit = tod !== 'day';
    R(x, 2, 48, 14, 20, '#2a1d20'); R(x, 3, 49, 12, 18, lit ? '#f2c879' : '#7aa0c8'); R(x, 8, 49, 1, 18, '#2a1d20'); R(x, 3, 57, 12, 1, '#2a1d20');
    if (lit) R(x, 3, 49, 12, 2, '#ffe3a3');
    R(x, 146, 46, 14, 20, '#2a1d20'); R(x, 147, 47, 12, 18, lit ? '#2b2f4a' : '#7aa0c8'); R(x, 152, 47, 1, 18, '#2a1d20');
    // 전봇대 (하루가 붙인 전단지가 남아 있어요)
    R(x, 150, 0, 4, 112, tod === 'day' ? '#7a7068' : '#3b3540'); R(x, 140, 6, 20, 2, tod === 'day' ? '#7a7068' : '#3b3540');
    if (G.visitDone(s, 'v5')) { R(x, 145, 70, 12, 15, '#f8f4ea'); R(x, 147, 73, 8, 5, '#a7abb5'); R(x, 147, 79, 8, 1, '#8a8296'); R(x, 147, 81, 6, 1, '#8a8296'); }
    // 땅 (눈 쌓인 골목)
    const road = tod === 'day' ? '#8d8a9a' : tod === 'dusk' ? '#4a4058' : '#2e2a3a';
    R(x, 0, 112, W, 38, road); R(x, 0, 112, W, 2, tod === 'day' ? '#b8b4c4' : '#4a4458');
    for (let i = 0; i < 60; i++) R(x, (i * 47) % W, 115 + ((i * 29) % 34), 1, 1, A.shade(road, 1.25));
    for (let q = 0; q < W; q++) if ((q * 7) % 5 < 3) R(x, q, 110 + ((q * 3) % 2), 1, 1, '#e9eef5');
    for (let q = 0; q < W; q += 1) if ((q * 13) % 11 < 4) R(x, q, 147 + ((q * 5) % 3), 1, 1, '#e9eef5');
    if (s.story.chapterDone) A.bike(x, 118, 104); // 1장 뒤: 하루 자전거가 가게 옆에
  }

  // ── 한 장면 ─────────────────────────────
  function catEyes(id, t, s, rt) {
    if (S.fx.happy[id] > 0) return 'happy';
    if (id === 'mochi' && rt.cats.mochi.asleep) return 'blink';
    if (id === 'cheese' && S.fx.eatT > 0) return 'happy';
    if (id === 'kongi') {
      const m = S.act || rt.cats.kongi.mood;
      if (m === 'hide') return 'tight';
      if (m === 'up') return 'happy';
    }
    const seed = { kongi: 0.3, mochi: 1.7, cheese: 2.9 }[id];
    return ((t + seed) % 3.7) < 0.13 ? 'blink' : 'open';
  }
  function cosOf(s, id) {
    if (S.preview && S.preview.cat === id) return S.preview.cos;
    return s.cos.equip[id];
  }
  function moldPos(i) {
    const kk = Math.floor(i / 2);
    return i % 2 === 0 ? { x: 21 + kk * 9, y: 85 } : { x: 103 + kk * 9, y: 85 };
  }
  S.moldPos = moldPos;

  S.frame = function (s, rt, t, dt) {
    if (!X) return;
    if (S.panel) { L.clearRect(0, 0, W, H); A.PANELS[S.panel](L, t, S.panelK); present(null, t); return; }
    const C = A.CART;
    const key = bgKey(s);
    const bg = A.cached('bg:' + key, W, H, (x) => drawBg(x, s));
    L.drawImage(bg, 0, 0);
    // 등불 빛
    if (S.tod !== 'day') for (const [rad, a] of [[30, 0.03], [20, 0.045], [12, 0.06]]) { L.fillStyle = `rgba(255,196,120,${a})`; for (let y = -rad; y <= rad; y++) { const w = Math.floor(Math.sqrt(rad * rad - y * y)); L.fillRect(80 - w, 70 + y, w * 2 + 1, 1); } }
    const th = theme(s);
    const decor = s.decor;
    const sign = (S.preview && S.preview.sign !== undefined) ? S.preview.sign : s.cos.equip.sign;
    const st = { night: S.tod !== 'day', decor, theme: th, goldsign: sign === 'goldsign', menus: s.menus };
    A.drawCartBack(L, st, t);

    // 고양이
    const tgt = { hide: 13, peek: 7, up: -2, normal: 0 };
    const kMood = S.act || rt.cats.kongi.mood || 'normal';
    S.fx.kongiOff = NG.lerp(S.fx.kongiOff, tgt[kMood] ?? 0, Math.min(1, dt * 10));
    for (const f in S.fx.happy) if (S.fx.happy[f] > 0) S.fx.happy[f] -= dt;
    if (S.fx.eatT > 0) S.fx.eatT -= dt;
    for (const pos of ['left', 'counter', 'right']) {
      const id = s.pos[pos];
      let off = 0;
      if (id === 'kongi') off = Math.round(S.fx.kongiOff) - (G.has(s, 'step') && kMood === 'normal' ? 1 : 0);
      if (id === 'mochi' && rt.cats.mochi.asleep) off = 1;
      const img = A.cat(id, catEyes(id, t, s, rt), cosOf(s, id));
      const y = C.catY - A.CAT_TOP + off;
      const hgt = C.counterY - y;
      if (hgt > 0) L.drawImage(img, 0, 0, 32, hgt, C.catX[pos], y, 32, hgt);
      // 굽는 앞발
      if (pos !== 'counter' && !(id === 'mochi' && rt.cats.mochi.asleep)) {
        const sp = id === 'mochi' ? 5 : id === 'kongi' ? 2.5 : 3.5;
        const ph = Math.floor(t * sp) % 2;
        L.drawImage(A.paw(id), C.catX[pos] + 7, 82 - (ph ? 2 : 0)); L.drawImage(A.paw(id), C.catX[pos] + 20, 82 - (ph ? 0 : 2));
      }
      if (id === 'mochi' && rt.cats.mochi.asleep) { R(L, C.catX[pos] + 8, 89, 2, 1, '#7ea8f0'); } // 파란 앞발 끝 (비밀)
      if (id === 'cheese' && S.fx.eatT > 0) L.drawImage(A.mini('done'), C.catX[pos] + 12, C.catY + 13);
    }
    A.drawCartFront(L, st, t);
    // 메뉴판은 왼쪽으로, 가운데는 진열장
    R(L, 50, C.bodyY + 4, 60, 15, '#a8673d'); for (let px = 58; px < 110; px += 10) R(L, px, C.bodyY + 4, 1, 15, '#8f5533');
    drawMenuBoard(L, s);
    drawCase(L, s, rt, t);
    // 붕어빵 틀
    rt.molds.forEach((m, i) => {
      const p = moldPos(i);
      // 무쇠 틀 + 안에서 익어 가는 붕어빵
      R(L, p.x - 1, p.y + 5, 11, 2, '#2a2530'); R(L, p.x, p.y, 9, 6, '#4a4450'); R(L, p.x, p.y, 9, 1, '#6b6570'); R(L, p.x + 8, p.y + 1, 1, 5, '#2e2a33');
      R(L, p.x + 1, p.y + 2, 6, 3, '#1f1c24'); R(L, p.x + 7, p.y + 2, 1, 1, '#1f1c24'); R(L, p.x + 7, p.y + 4, 1, 1, '#1f1c24');
      const q = NG.clamp(m.p, 0, 1);
      const col = q < 0.35 ? '#f3dcae' : q < 0.75 ? '#ecc078' : '#e8a64a';
      const w = Math.max(1, Math.round(6 * q));
      R(L, p.x + 1, p.y + 2, w, 3, col); R(L, p.x + 1, p.y + 2, 1, 1, '#1f1c24'); R(L, p.x + 1, p.y + 4, 1, 1, '#1f1c24');
      if (q >= 1) { R(L, p.x + 7, p.y + 3, 1, 1, col); R(L, p.x + 3, p.y + 3, 1, 1, '#c97f2c'); R(L, p.x + 5, p.y + 3, 1, 1, '#c97f2c'); }
      if (m.flash > 0) { R(L, p.x - 1, p.y - 1, 11, 1, '#fff6d6'); R(L, p.x + 4, p.y - 3, 1, 2, '#fff6d6'); }
      // 김
      if (q > 0.6 && S.tod !== undefined) {
        const ph = ((t * 0.8 + i * 0.37) % 1);
        L.fillStyle = `rgba(240,240,245,${0.4 * (1 - ph)})`; L.fillRect(p.x + 3 + Math.round(Math.sin(t * 3 + i) * 1), p.y - 2 - Math.round(ph * 8), 2, 1);
      }
    });
    if (rt.molds.length) { R(L, 18, 91, 3, 1, '#7a4a2c'); }
    // 꾸미기
    if (G.has(s, 'plate')) A.plate(L, 98, 86);
    if (G.has(s, 'cushion')) { const mp = Object.keys(s.pos).find((p) => s.pos[p] === 'mochi'); R(L, C.catX[mp] + 25, C.counterY - 3, 6, 3, '#f19aa8'); R(L, C.catX[mp] + 25, C.counterY - 3, 6, 1, '#f6b9c2'); R(L, C.catX[mp] + 30, C.counterY, 1, 2, '#f2c94c'); }
    if (rt.notebook) {
      R(L, 58, 86, 6, 5, '#7a4a2c'); R(L, 59, 87, 4, 3, '#f3e6cf'); R(L, 61, 87, 1, 3, '#a8673d');
      if (Math.floor(t * 3) % 2) { R(L, 57, 84, 1, 1, '#fff6d6'); R(L, 65, 85, 1, 1, '#fff6d6'); }
    }
    if (G.has(s, 'stove')) A.stove(L, 2, 100, t);
    if (th === 'xmas') A.tree(L, 152, 112, t);

    // 손님 (뒤에 선 사람부터)
    const cs = rt.customers.slice().sort((a, b) => b.x - a.x);
    for (const c of cs) {
      const f = c.moving || c.state === 'leave' || c.state === 'sad' ? (Math.floor(c.walkPhase) % 2) + 1 : 0;
      const img = A.cust(c.haru ? 'haru' : c.type, f);
      const bob = f === 1 ? -1 : 0;
      L.save();
      if (c.state === 'leave' || c.state === 'sad') { /* 나가는 방향 그대로 */ }
      L.drawImage(img, Math.round(c.x - 15), 146 - 35 + bob);
      L.restore();
      if (c.state === 'sad') { R(L, Math.round(c.x) + 5, 112, 2, 3, '#7ec8e3'); }
      // 주문 말풍선 (맨 앞 손님)
      if (rt.counter.cust === c && rt.counter.phase !== 'story' && c.state !== 'leave') {
        const bx = Math.round(c.x) + 3, by = 104;
        R(L, bx, by, 18, 8, '#ffffff'); R(L, bx + 1, by - 1, 16, 1, '#ffffff'); R(L, bx + 1, by + 8, 16, 1, '#ffffff'); R(L, bx - 1, by + 8, 2, 2, '#ffffff');
        const m = D.MENUS.find((q) => q.id === c.menu);
        L.drawImage(A.mini('done'), bx + 1, by + 2); R(L, bx + 3, by + 3, 2, 2, m ? m.fill : '#7a3b2e');
      }
    }
    // 하루가 오면 콩이 머리 위 느낌표
    if (S.fx.haruBang > 0) {
      S.fx.haruBang -= dt;
      const kp = Object.keys(s.pos).find((p) => s.pos[p] === 'kongi');
      A.grid(L, ['.o.', 'owo', 'owo', 'owo', '.o.', 'owo', '.o.'], C.catX[kp] + 15, 60 + Math.round(S.fx.kongiOff), { o: '#2a2530', w: '#ffffff' });
    }
    // 입자
    for (const p of S.parts) {
      p.t += dt; p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt;
      const a = 1 - p.t / p.life;
      if (p.kind === 'heart') { L.globalAlpha = Math.max(0, a); A.heart(L, Math.round(p.x), Math.round(p.y)); L.globalAlpha = 1; }
      else if (p.kind === 'z') { L.globalAlpha = Math.max(0, a); A.grid(L, ['ooo', '..o', '.o.', 'ooo'], Math.round(p.x), Math.round(p.y), { o: '#e9eef5' }); L.globalAlpha = 1; }
      else if (p.kind === 'spark') { R(L, p.x, p.y, 1, 1, `rgba(255,240,180,${Math.max(0, a)})`); }
      else if (p.kind === 'coin') { R(L, p.x, p.y, 2, 2, '#f2c94c'); R(L, p.x, p.y, 1, 1, '#fff3b0'); }
    }
    S.parts = S.parts.filter((p) => p.t < p.life);
    // 몰려오기 반짝이
    const rushing = s.rush.until > NG.now();
    if (rushing && Math.random() < 0.4) S.parts.push({ kind: 'spark', x: Math.random() * W, y: 100 + Math.random() * 45, vy: -10, t: 0, life: 0.8 });
    // 잠든 모찌 zZ
    if (rt.cats.mochi.asleep && Math.random() < dt * 0.8) { const mp = Object.keys(s.pos).find((p) => s.pos[p] === 'mochi'); S.parts.push({ kind: 'z', x: C.catX[mp] + 24, y: 70, vx: 3, vy: -6, t: 0, life: 2.2 }); }
    A.snow(L, t, 46, 0.8);
    present(s, t, rt);
  };

  function drawMenuBoard(x, s) {
    const C = A.CART;
    R(x, 22, C.bodyY + 4, 38, 15, '#4a2c1c'); R(x, 23, C.bodyY + 5, 36, 13, '#f3e6cf');
    s.menus.forEach((id, i) => {
      const m = D.MENUS.find((q) => q.id === id);
      const px = 25 + (i % 5) * 7, py = C.bodyY + 7;
      x.drawImage(A.mini('done'), px, py); R(x, px + 2, py + 1, 2, 2, m.fill);
      R(x, px + 1, py + 6, 4, 1, '#8a7a6a');
    });
  }
  function drawCase(x, s, rt, t) {
    const C = A.CART;
    const x0 = 64, y0 = C.bodyY + 2, w = 36, h = 18;
    R(x, x0, y0, w, h, '#4a2c1c');
    R(x, x0 + 1, y0 + 1, w - 2, h - 2, S.tod === 'day' ? '#cfe6ee' : '#3a4a5a');
    const cap = D.eff.trayCap(s.lv.tray);
    const n = Math.min(s.tray, 15);
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / 5), col = i % 5;
      x.drawImage(A.mini('done'), x0 + 2 + col * 6 + (row % 2) * 2, y0 + h - 6 - row * 4);
    }
    R(x, x0 + 1, y0 + 1, w - 2, 1, 'rgba(255,255,255,.35)'); R(x, x0 + 3, y0 + 2, 1, h - 5, 'rgba(255,255,255,.18)');
    S.caseFull = s.tray >= cap;
  }

  // ── 화면에 옮기고 글씨 쓰기 ─────────────────
  function txt(str, lx, ly, px, fill, stroke, align) {
    X.font = `${Math.round(px * dpr)}px Galmuri11, 'Malgun Gothic', sans-serif`;
    X.textAlign = align || 'center'; X.textBaseline = 'middle';
    const x = lx * k, y = ly * k;
    if (stroke) { X.lineJoin = 'round'; X.lineWidth = Math.max(2, px * dpr * 0.28); X.strokeStyle = stroke; X.strokeText(str, x, y); }
    X.fillStyle = fill; X.fillText(str, x, y);
  }
  function bubble(str, lx, ly, px) {
    X.font = `${Math.round(px * dpr)}px Galmuri11, 'Malgun Gothic', sans-serif`;
    const tw = X.measureText(str).width, pad = 6 * dpr;
    const bw = tw + pad * 2, bh = px * dpr + pad * 1.4;
    let bx = lx * k - bw / 2; const by = ly * k - bh;
    bx = NG.clamp(bx, 4 * dpr, cv.width - bw - 4 * dpr);
    X.fillStyle = 'rgba(255,255,255,.96)'; X.strokeStyle = '#2a2530'; X.lineWidth = 2 * dpr;
    rrect(bx, by, bw, bh, 6 * dpr); X.fill(); X.stroke();
    X.beginPath(); X.moveTo(lx * k - 4 * dpr, by + bh - 1); X.lineTo(lx * k, by + bh + 6 * dpr); X.lineTo(lx * k + 4 * dpr, by + bh - 1); X.fill();
    X.fillStyle = '#2a2530'; X.textAlign = 'left'; X.textBaseline = 'middle'; X.fillText(str, bx + pad, by + bh / 2);
  }
  function rrect(x, y, w, h, r) { X.beginPath(); X.moveTo(x + r, y); X.arcTo(x + w, y, x + w, y + h, r); X.arcTo(x + w, y + h, x, y + h, r); X.arcTo(x, y + h, x, y, r); X.arcTo(x, y, x + w, y, r); X.closePath(); }

  function present(s, t, rt) {
    X.imageSmoothingEnabled = false;
    X.clearRect(0, 0, cv.width, cv.height);
    X.drawImage(low, 0, 0, cv.width, cv.height);
    if (!s) {
      if (S.panel === 'poster') { txt('고양이를 찾습니다', 71, 39, 12, '#2a2530'); txt('회색 줄무늬 · 콩이', 71, 74, 9, '#4a4458'); }
      if (S.panel === 'cart' || S.panel === 'end') txt('냥어빵', 80, 52.5, 11, '#a83a3a');
      return;
    }
    const C = A.CART;
    // 간판
    const gold = (S.preview && S.preview.sign !== undefined ? S.preview.sign : s.cos.equip.sign) === 'goldsign';
    txt('냥어빵', 80, 52.5, 11, gold ? '#7a4a10' : '#a83a3a');
    if (S.caseFull && rt.molds.length) txt('가득!', 82, C.bodyY + 1, 9, '#fff3b0', '#2a2530');
    // 떠오르는 글씨
    for (const f of S.floats) {
      f.t += 1 / 60;
      const a = 1 - f.t / f.life; if (a <= 0) continue;
      X.globalAlpha = Math.min(1, a * 1.5);
      txt(f.text, f.x, f.y - f.t * f.rise, f.size || 10, f.color || '#fff3b0', '#2a2530');
      X.globalAlpha = 1;
    }
    S.floats = S.floats.filter((f) => f.t < f.life);
    // 생각 풍선
    for (const id in S.bubbles) {
      const b = S.bubbles[id]; b.t -= 1 / 60; if (b.t <= 0) { delete S.bubbles[id]; continue; }
      const pos = Object.keys(s.pos).find((p) => s.pos[p] === id);
      bubble(b.text, C.catX[pos] + 16, 66, 10);
    }
    if (S.custTalk) {
      const ct = S.custTalk; ct.t -= 1 / 60;
      const c = rt.customers.find((q) => q.id === ct.id);
      if (ct.t <= 0 || !c) S.custTalk = null; else bubble(ct.text, c.x, 112, 10);
    }
    // 몰려오기
    if (s.rush.until > NG.now()) {
      const left = Math.ceil((s.rush.until - NG.now()) / 1000);
      txt(`손님 몰려오는 중 ×${D.RUSH.mul}  ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, 80, 7, 10, '#ffe08a', '#2a2530');
    }
    if (S.preview) txt('입어 보는 중', 80, 18, 10, '#ffffff', '#c0392b');
  }

  // ── 일 생겼을 때 ─────────────────────────────
  S.float = (text, x, y, opts) => S.floats.push(Object.assign({ text, x, y, t: 0, life: 1.3, rise: 14 }, opts || {}));
  S.say = (cat, text, sec) => { S.bubbles = {}; S.bubbles[cat] = { text, t: sec || 3.2 }; };
  S.onEvent = function (s, rt, e) {
    const C = A.CART;
    if (e.type === 'coin') {
      if (S.floats.length < 8) S.float('+' + NG.fmt(e.amount), NG.clamp(e.x, 20, 140), 112);
      if (e.pig) S.float('+' + e.pig, NG.clamp(e.x, 20, 140) + 10, 104, { color: '#f6b9c2', size: 9, life: 1.1 });
      if (e.regular) S.parts.push({ kind: 'heart', x: e.x - 2, y: 110, vy: -12, t: 0, life: 1.2 });
    }
    if (e.type === 'eat') { S.fx.eatT = 1.6; }
    if (e.type === 'bake') {
      const p = moldPos(e.i);
      for (let i = 0; i < 2; i++) S.parts.push({ kind: 'spark', x: p.x + 4 + i * 2, y: p.y - 1, vy: -14, vx: (i - 0.5) * 8, t: 0, life: 0.5 });
    }
    if (e.type === 'gift') { for (let i = 0; i < 8; i++) S.parts.push({ kind: 'spark', x: e.x + NG.rand(-6, 6), y: 120 + NG.rand(-8, 8), vy: -18, t: 0, life: 1 }); }
    if (e.type === 'thought' && !S.panel) S.say(e.cat, e.text, 3.4);
    if (e.type === 'haruFront') S.fx.haruBang = 1.4;
  };
  S.pet = function (s, id) {
    const pos = Object.keys(s.pos).find((p) => s.pos[p] === id);
    S.fx.happy[id] = 1.0;
    S.parts.push({ kind: 'heart', x: A.CART.catX[pos] + 13, y: 66, vy: -14, t: 0, life: 1.1 });
  };

  // ── 누른 곳 찾기 ─────────────────────────────
  S.hit = function (s, rt, p) {
    const C = A.CART;
    if (rt.notebook && p.x >= 54 && p.x <= 68 && p.y >= 80 && p.y <= 95) return { kind: 'notebook' };
    let best = null, bd = 1e9;
    rt.molds.forEach((m, i) => {
      const q = moldPos(i); const dx = p.x - (q.x + 4.5), dy = p.y - (q.y + 3);
      const d = dx * dx + dy * dy; if (d < bd && Math.abs(dx) < 8 && Math.abs(dy) < 9) { bd = d; best = { kind: 'mold', i }; }
    });
    if (best) return best;
    for (const pos of ['left', 'counter', 'right']) {
      if (p.x >= C.catX[pos] + 2 && p.x <= C.catX[pos] + 30 && p.y >= 62 && p.y <= 92) return { kind: 'cat', id: s.pos[pos] };
    }
    for (const c of rt.customers) if (!c.haru && Math.abs(p.x - c.x) < 8 && p.y > 108 && p.y < 148) return { kind: 'cust', c };
    if (p.x >= 64 && p.x <= 100 && p.y >= 96 && p.y <= 115) return { kind: 'case' };
    return null;
  };
})();
