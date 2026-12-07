// 가게 장면 그리기: 논리 160×150 칸에 그리되 실제 그림판은 4배(640×600). 배경은 굵은 도트, 고양이·붕어빵은 촘촘한 도트(art-hd.js)
// 글씨는 화면 해상도로 따로 써요
(function () {
  const A = NG.ART, D = NG.DATA, G = NG.G;
  const R = A.R;
  const W = 160, H = 150;
  const S = (NG.SCENE = {
    panel: null, panelK: 0, act: null, stage: null, preview: null, tod: 'night',
    floats: [], parts: [], bubbles: {}, fx: { kongiOff: 0, eatT: 0, happy: {}, haruBang: 0, hop: {}, upT: 0, upId: null }, custTalk: null,
    view: { top: 0, rows: 150 }, wantRows: 150,
  });
  const HD = A.HD;
  const low = A.canvas(W * HD, H * HD);
  const L = low.getContext('2d');
  L.imageSmoothingEnabled = false;
  L.setTransform(HD, 0, 0, HD, 0, 0);
  const q4 = (v) => Math.round(v * HD) / HD; // 촘촘한 칸에 맞추기
  const LIFT = 5; // 고양이를 올려서 얼굴과 앞치마 윗부분까지 보이게 (앞발은 틀 위)
  // 이야기 속 무대(S.stage)가 있으면 그 자리 배치를 써요
  const posOf = (s) => (S.stage && S.stage.pos) || s.pos;
  const mochiAsleep = (rt) => rt.cats.mochi.asleep || !!(S.stage && S.stage.mochiSleep);
  const where = (s, id) => { const P = posOf(s); return Object.keys(P).find((p) => P[p] === id); };
  let cv = null, X = null, dpr = 1, k = 1;

  S.init = function (canvas) { cv = canvas; X = cv.getContext('2d'); S.resize(); };
  // 휴대폰 화면이 짧으면 하늘(위)부터 잘라서 아래 목록 자리를 넓혀요. 이야기 화면에선 언제나 전체
  S.setView = function (rows) { S.wantRows = NG.clamp(Math.round(rows), 110, H); S.resize(); };
  S.resize = function () {
    if (!cv) return;
    const inShop = !!cv.closest('#stage');
    const rows = inShop ? S.wantRows : H;
    const cut = H - rows;
    S.view = { top: Math.min(36, cut), rows };
    const r = cv.getBoundingClientRect();
    const cssH = (r.width * rows) / W;
    cv.style.height = cssH + 'px';
    dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(cssH * dpr);
    k = cv.width / W;
  };
  S.toLogical = function (cx, cy) {
    const r = cv.getBoundingClientRect();
    return { x: ((cx - r.left) / r.width) * W, y: ((cy - r.top) / r.height) * S.view.rows + S.view.top };
  };
  // 논리 좌표 → 장면 안 CSS 픽셀 (손가락 도움말 자리)
  S.toCss = function (lx, ly) {
    const r = cv.getBoundingClientRect();
    return { x: (lx / W) * r.width, y: ((ly - S.view.top) / S.view.rows) * r.height, w: r.width, h: r.height };
  };
  S.catPos = (s, id) => { const p = where(s, id); return p ? { x: A.CART.catX[p] + 16, y: 66 } : null; };

  // ── 배경 (시간대·테마마다 한 번만) ─────────────
  function bgKey(s) { return [S.tod, theme(s), G.visitDone(s, 'v5') ? 1 : 0, s.story.chapterDone ? 1 : 0].join(':'); }
  function theme(s) { return (S.preview && S.preview.theme !== undefined) ? S.preview.theme : s.cos.equip.theme; }
  function drawBg(x, s) {
    const tod = S.tod, th = theme(s);
    const sky = th === 'starry' ? ['#1a1238', '#241848', '#2e1f58', '#3a2768', '#46307a']
      : tod === 'day' ? ['#7fb0e0', '#8fbde6', '#a0c8ea', '#b2d3ee', '#c4def2']
        : tod === 'dusk' ? ['#4a3a78', '#7a4a7a', '#b8607a', '#e0866a', '#f2b070']
          : ['#121430', '#151733', '#191b3c', '#1e1f45', '#24244e'];
    // 하늘: 띠 사이를 촘촘한 격자로 섞어서 부드럽게
    for (let i = 0; i < 5; i++) R(x, 0, i * 8, W, 8, sky[i]);
    for (let i = 1; i < 5; i++) { x.fillStyle = sky[i]; for (let q = 0; q < W; q += 0.5) x.fillRect(q, i * 8 - 1 + ((q * 2) % 2 ? 0.5 : 0), 0.25, 0.25); x.fillStyle = sky[i - 1]; for (let q = 0.25; q < W; q += 0.5) x.fillRect(q, i * 8 + ((q * 4) % 2 ? 0.25 : 0), 0.25, 0.25); }
    if (tod !== 'day' || th === 'starry') {
      const sc = tod === 'dusk' ? '#f4d8c8' : '#c9cbe8';
      for (const [sx, sy] of [[8, 6], [27, 14], [49, 4], [70, 11], [93, 7], [101, 19], [124, 24], [60, 21], [140, 3], [150, 13], [15, 22], [82, 2]]) { x.fillStyle = sc; x.fillRect(sx, sy, 0.5, 0.5); }
      for (const [sx, sy] of [[33, 8], [112, 5], [88, 17]]) { x.fillStyle = '#ffffff'; x.fillRect(sx, sy - 0.5, 0.25, 1.25); x.fillRect(sx - 0.5, sy, 1.25, 0.25); }
      for (let i = 0; i < 30; i++) { x.fillStyle = 'rgba(200,200,240,.45)'; x.fillRect((i * 53) % W + 0.25, (i * 13) % 30 + 0.5, 0.25, 0.25); }
      if (th === 'starry') for (let i = 0; i < 50; i++) { const px = (i * 23) % W; const py = 4 + ((i * 7 + px / 3) % 24); x.fillStyle = i % 3 ? 'rgba(220,210,255,.5)' : '#ffffff'; x.fillRect(px, py, 0.5, 0.5); }
    }
    // 초승달 (촘촘하게)
    if (tod === 'night' || th === 'starry') for (let y = -5.5; y <= 5.5; y += 0.25) for (let q = -5.5; q <= 5.5; q += 0.25) {
      const d1 = q * q + y * y, d2 = (q + 2) * (q + 2) + (y - 1) * (y - 1);
      if (d1 <= 25 && d2 > 16) { x.fillStyle = d1 > 21 || d2 < 19 ? '#e2d8a8' : '#f8f0cc'; x.fillRect(138 + q, 10 + y, 0.25, 0.25); }
    }
    if (tod === 'day') { R(x, 18, 8, 14, 3, '#eef4fa'); R(x, 22, 6, 8, 2, '#eef4fa'); R(x, 104, 14, 18, 3, '#eef4fa'); R(x, 109, 12, 9, 2, '#eef4fa'); }
    // 먼 지붕
    const roof = tod === 'day' ? '#6a7890' : tod === 'dusk' ? '#3e2e52' : '#1a1a34';
    for (const [rx, rw, rh] of [[0, 30, 10], [28, 26, 6], [52, 40, 12], [90, 22, 8], [110, 30, 14], [138, 22, 9]]) R(x, rx, 40 - rh, rw, rh, roof);
    // 벽돌 벽
    const wall = tod === 'day' ? ['#9a6a5a', '#875848'] : tod === 'dusk' ? ['#6a4448', '#593a3e'] : ['#4a3438', '#3a282c'];
    // 벽돌: 한 장씩 색이 조금 다르고, 위는 밝게 아래는 어둡게, 줄눈은 가늘게
    R(x, 0, 36, W, 76, wall[1]);
    for (let y = 36, row = 0; y < 112; y += 5, row++) {
      const off = row % 2 ? 4 : 0;
      for (let q = off - 9; q < W; q += 9) {
        const hsh = Math.abs(Math.sin(row * 12.9898 + q * 78.233) * 43758.5453) % 1;
        x.fillStyle = A.shade(wall[0], 0.9 + hsh * 0.2); x.fillRect(q + 0.5, y + 0.5, 8.5, 4.5);
        x.fillStyle = A.shade(wall[0], 1.12 + hsh * 0.1); x.fillRect(q + 0.5, y + 0.5, 8.5, 0.25);
        x.fillStyle = A.shade(wall[0], 0.8); x.fillRect(q + 0.5, y + 4.75, 8.5, 0.25); x.fillRect(q + 8.75, y + 0.5, 0.25, 4.5);
        x.fillStyle = A.shade(wall[0], 0.84); x.fillRect(q + 1.5 + hsh * 5, y + 1.75 + hsh * 2, 0.5, 0.25); x.fillRect(q + 6 - hsh * 3, y + 3, 0.25, 0.25);
      }
    }
    // 창문
    const lit = tod !== 'day';
    R(x, 2, 48, 14, 20, '#2a1d20'); R(x, 3, 49, 12, 18, lit ? '#f2c879' : '#7aa0c8'); R(x, 8, 49, 1, 18, '#2a1d20'); R(x, 3, 57, 12, 1, '#2a1d20');
    if (lit) { R(x, 3, 49, 12, 2, '#ffe3a3'); x.fillStyle = '#e0a85a'; x.fillRect(3, 49, 1.5, 18); x.fillRect(13.5, 49, 1.5, 18); x.fillStyle = '#c98f48'; x.fillRect(4.25, 49, 0.25, 18); x.fillRect(13.5, 49, 0.25, 18); }
    else { x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(4, 50, 0.5, 5); x.fillRect(9.5, 50, 0.5, 3); }
    x.fillStyle = '#4a3438'; x.fillRect(1.5, 67.75, 15, 1); x.fillStyle = '#6a5054'; x.fillRect(1.5, 67.75, 15, 0.25);
    R(x, 146, 46, 14, 20, '#2a1d20'); R(x, 147, 47, 12, 18, lit ? '#2b2f4a' : '#7aa0c8'); R(x, 152, 47, 1, 18, '#2a1d20');
    // 전봇대 (하루가 붙인 전단지가 남아 있어요)
    R(x, 150, 0, 4, 112, tod === 'day' ? '#7a7068' : '#3b3540'); R(x, 140, 6, 20, 2, tod === 'day' ? '#7a7068' : '#3b3540');
    if (G.visitDone(s, 'v5')) { R(x, 145, 70, 12, 15, '#f8f4ea'); R(x, 147, 73, 8, 5, '#a7abb5'); R(x, 147, 79, 8, 1, '#8a8296'); R(x, 147, 81, 6, 1, '#8a8296'); }
    // 땅 (눈 쌓인 골목)
    const road = tod === 'day' ? '#8d8a9a' : tod === 'dusk' ? '#4a4058' : '#2e2a3a';
    R(x, 0, 112, W, 38, road); R(x, 0, 112, W, 2, tod === 'day' ? '#b8b4c4' : '#4a4458');
    for (let i = 0; i < 160; i++) { x.fillStyle = i % 3 ? A.shade(road, 1.18) : A.shade(road, 0.86); x.fillRect(((i * 47.3) % W), 114.5 + ((i * 29.7) % 35), i % 5 ? 0.25 : 0.5, 0.25); }
    // 벽 밑과 길가에 쌓인 눈
    for (let q = 0; q < W; q += 0.25) {
      const hgt = 1.2 + 0.7 * Math.sin(q * 0.55) * Math.sin(q * 0.17 + 2) + 0.3 * Math.sin(q * 2.1);
      x.fillStyle = '#e9eef5'; x.fillRect(q, 112 - hgt, 0.25, hgt + 0.5);
      x.fillStyle = '#c8d0e0'; x.fillRect(q, 112.25, 0.25, 0.25);
      const h2 = 1.6 + 0.9 * Math.sin(q * 0.41 + 1) * Math.sin(q * 0.13);
      x.fillStyle = '#e9eef5'; x.fillRect(q, 150 - h2, 0.25, h2);
      x.fillStyle = '#ffffff'; if (Math.sin(q * 3.3) > 0.7) x.fillRect(q, 150 - h2, 0.25, 0.25);
    }
    if (s.story.chapterDone) A.bike(x, 118, 104); // 1장 뒤: 하루 자전거가 가게 옆에
  }

  // ── 한 장면 ─────────────────────────────
  function catEyes(id, t, s, rt) {
    if (S.fx.happy[id] > 0) return 'happy';
    if (s.fever && s.fever.until > NG.now() && !(id === 'kongi' && (S.act || rt.cats.kongi.mood) === 'hide')) return 'happy';
    if (id === 'mochi' && mochiAsleep(rt)) return 'blink';
    if (id === 'cheese' && S.fx.eatT > 0) return 'happy';
    if (id === 'kongi') {
      const m = S.act || rt.cats.kongi.mood;
      if (m === 'hide') return 'tight';
      if (m === 'fluster' || m === 'shy') return 'shy';
      if (m === 'sad') return 'sad';
      if (m === 'peek') return 'wide';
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
    const bg = A.cached('bg:' + key, W * HD, H * HD, (x) => { x.setTransform(HD, 0, 0, HD, 0, 0); drawBg(x, s); });
    L.drawImage(bg, 0, 0, W, H);
    // 등불 빛
    if (S.tod !== 'day') for (const [rad, a] of [[30, 0.03], [20, 0.045], [12, 0.06]]) { L.fillStyle = `rgba(255,196,120,${a})`; for (let y = -rad; y <= rad; y++) { const w = Math.floor(Math.sqrt(rad * rad - y * y)); L.fillRect(80 - w, 70 + y, w * 2 + 1, 1); } }
    const th = theme(s);
    const decor = s.decor;
    const sign = (S.preview && S.preview.sign !== undefined) ? S.preview.sign : s.cos.equip.sign;
    const st = { night: S.tod !== 'day', decor, theme: th, goldsign: sign === 'goldsign', menus: s.menus, noMenu: true };
    A.drawCartBack(L, st, t);

    // 고양이
    const tgt = { hide: 13, peek: 7, up: -2, normal: 0, fluster: 1.5, shy: 1, sad: 1 };
    const kMood = S.act || rt.cats.kongi.mood || 'normal';
    S.fx.kongiOff = NG.lerp(S.fx.kongiOff, tgt[kMood] ?? 0, Math.min(1, dt * 10));
    for (const f in S.fx.happy) if (S.fx.happy[f] > 0) S.fx.happy[f] -= dt;
    for (const f in S.fx.hop) if (S.fx.hop[f] > 0) S.fx.hop[f] -= dt;
    const fever = !S.panel && s.fever && s.fever.until > NG.now();
    if (S.fx.eatT > 0) S.fx.eatT -= dt;
    const PS = posOf(s), asleep = mochiAsleep(rt);
    for (const pos of ['left', 'counter', 'right']) {
      const id = PS[pos];
      let off = 0, dx = 0;
      if (id === 'kongi') {
        off = q4(S.fx.kongiOff) - (G.has(s, 'step') && kMood === 'normal' ? 1 : 0);
        if (kMood === 'hide' || kMood === 'fluster') dx = Math.sin(t * 38) > 0 ? 0.25 : -0.25; // 덜덜 떨어요
        // 얼굴이 빨개지면 머리에서 김이 폴폴
        if (kMood === 'fluster' && Math.random() < dt * 6) S.parts.push({ kind: 'puff', x: C.catX[pos] + 8 + Math.random() * 15, y: C.catY - 3 + off, vx: NG.rand(-3, 3), vy: -9, t: 0, life: 0.9 });
      }
      if (id === 'mochi' && asleep) off = 1.5 + (Math.sin(t * 2) > 0 ? 0.25 : 0);
      // 쓰다듬으면 폴짝, 신바람 타임엔 다 같이 들썩들썩
      if (S.fx.hop[id] > 0) off -= q4(Math.sin((1 - S.fx.hop[id] / 0.35) * Math.PI) * 2);
      else if (fever && !(id === 'mochi' && asleep)) off -= (Math.floor(t * 4 + (pos === 'counter' ? 1 : 0)) % 2) * 0.75;
      const img = A.cat(id, catEyes(id, t, s, rt), cosOf(s, id));
      const y = C.catY - A.CAT_TOP - LIFT + off;
      const hgt = C.counterY - y;
      if (hgt > 0) A.putPart(L, img, 0, 0, 32, hgt, C.catX[pos] + dx, y);
      // 굽는 앞발
      if (pos !== 'counter' && !(id === 'mochi' && asleep)) {
        const sp = id === 'mochi' ? 5 : id === 'kongi' ? 2.5 : 3.5;
        const ph = Math.floor(t * sp) % 2;
        A.put(L, A.paw(id), C.catX[pos] + 6, 86 - (ph ? 1.5 : 0)); A.put(L, A.paw(id), C.catX[pos] + 20, 86 - (ph ? 0 : 1.5));
      }
      if (id === 'mochi' && asleep) { // 잠든 모찌 앞발 끝이 파래요 (비밀)
        A.put(L, A.paw('mochi'), C.catX[pos] + 9, 87);
        L.fillStyle = '#6f9ee8'; L.fillRect(C.catX[pos] + 9.75, 89.25, 1.25, 1); L.fillRect(C.catX[pos] + 11.5, 89.5, 1, 0.75);
      }
      if (id === 'cheese' && S.fx.eatT > 0) A.put(L, A.mini('golden'), C.catX[pos] + 12.5, C.catY + 10);
    }
    A.drawCartFront(L, st, t);
    // 메뉴판은 왼쪽, 가운데는 진열장
    drawMenuBoard(L, s);
    drawCase(L, s, rt, t);
    // 붕어빵 틀
    const heatN = 1 + Math.min(3, Math.floor(s.lv.heat / 5));
    rt.molds.forEach((m, i) => {
      const p = moldPos(i);
      // 무쇠 붕어빵 틀: 반죽(하양) → 노릇 → 황금색으로 익어요
      const q = NG.clamp(m.p, 0, 1);
      const stage = q < 0.3 ? 1 : q < 0.6 ? 2 : q < 0.92 ? 3 : 4;
      L.fillStyle = 'rgba(10,8,14,.45)'; L.fillRect(p.x + 0.5, p.y + 6.5, 8.5, 1);
      A.put(L, A.mold(stage), p.x, p.y);
      // 틀 밑에서 날름거리는 불꽃 (불 세기가 오르면 늘어요)
      for (let f = 0; f < heatN; f++) {
        const fx2 = p.x + 1.5 + (f + 0.5) * (6 / heatN), fl = 1 + 0.75 * ((Math.sin(t * 17 + i * 2.1 + f * 1.7) + 1) / 2) + (fever ? 0.5 : 0);
        L.fillStyle = '#e0583c'; L.fillRect(q4(fx2 - 0.5), q4(p.y + 7.5 - fl), 1, fl);
        L.fillStyle = '#ffd25a'; L.fillRect(q4(fx2 - 0.25), q4(p.y + 7.5 - fl * 0.55), 0.5, fl * 0.55);
      }
      // 굽는 정도 막대: 다 구워지면 반짝 (진열장이 꽉 차면 기다려요)
      const done = m.p >= 1;
      L.fillStyle = 'rgba(20,16,30,.8)'; L.fillRect(p.x + 0.25, p.y - 2.25, 8.5, 1.25);
      L.fillStyle = done ? (Math.floor(t * 4) % 2 ? '#fff3b0' : '#f4cf78') : q > 0.6 ? '#f4cf78' : '#e8a24a';
      L.fillRect(p.x + 0.5, p.y - 2, 8 * q, 0.75);
      if (m.flash > 0) { L.fillStyle = 'rgba(255,246,214,.85)'; L.fillRect(p.x, p.y - 0.75, 9, 0.5); L.fillRect(p.x + 4.25, p.y - 2.75, 0.5, 1.5); }
      // 김
      if (q > 0.6 && S.tod !== undefined) {
        const ph = ((t * 0.8 + i * 0.37) % 1);
        L.fillStyle = `rgba(240,240,245,${0.45 * (1 - ph)})`; L.fillRect(q4(p.x + 3.5 + Math.sin(t * 3 + i) * 1), q4(p.y - 1.5 - ph * 8), 1.5, 0.75);
      }
    });
    if (rt.molds.length) { R(L, 18, 91, 3, 1, '#7a4a2c'); }
    // 꾸미기
    if (G.has(s, 'plate')) A.plate(L, 98, 86);
    if (G.has(s, 'cushion')) { const mp = where(s, 'mochi'); R(L, C.catX[mp] + 25, C.counterY - 3, 6, 3, '#f19aa8'); R(L, C.catX[mp] + 25, C.counterY - 3, 6, 1, '#f6b9c2'); R(L, C.catX[mp] + 30, C.counterY, 1, 2, '#f2c94c'); }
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
      A.put(L, img, q4(c.x - 15), 146 - 35 + bob);
      L.restore();
      if (c.state === 'sad') { R(L, Math.round(c.x) + 5, 112, 2, 3, '#7ec8e3'); }
      // 주문 말풍선 (맨 앞 손님)
      if (rt.counter.cust === c && rt.counter.phase !== 'story' && c.state !== 'leave') orderBubble(c.x, c.menu);
    }
    // 이야기 속 손님 (첫 장사 날)
    const sc = S.stage && S.stage.cust;
    if (sc) {
      if (sc.x === undefined) sc.x = 178;
      const tx = sc.tx !== undefined ? sc.tx : G.SLOT_X[0];
      const moving = Math.abs(sc.x - tx) > 0.5;
      if (moving) { sc.x += Math.sign(tx - sc.x) * Math.min(Math.abs(tx - sc.x), 40 * dt); sc.ph = (sc.ph || 0) + dt * 8; }
      const f = moving ? (Math.floor(sc.ph) % 2) + 1 : 0;
      A.put(L, A.cust(sc.type, f), q4(sc.x - 15), 146 - 35 + (f === 1 ? -1 : 0));
      if (!moving && sc.order) orderBubble(sc.x, 'pat');
    }
    // 하루가 오면 콩이 머리 위 느낌표
    if (S.fx.haruBang > 0) {
      S.fx.haruBang -= dt;
      const kp = where(s, 'kongi');
      A.grid(L, ['.o.', 'owo', 'owo', 'owo', '.o.', 'owo', '.o.'], C.catX[kp] + 15, 60 + Math.round(S.fx.kongiOff), { o: '#2a2530', w: '#ffffff' });
    }
    // 입자
    for (const p of S.parts) {
      p.t += dt; p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt;
      const a = 1 - p.t / p.life;
      if (p.kind === 'heart') { L.globalAlpha = Math.max(0, a); A.heart(L, q4(p.x), q4(p.y)); L.globalAlpha = 1; }
      else if (p.kind === 'z') { L.globalAlpha = Math.max(0, a); A.grid(L, ['ooo', '..o', '.o.', 'ooo'], Math.round(p.x), Math.round(p.y), { o: '#e9eef5' }); L.globalAlpha = 1; }
      else if (p.kind === 'spark') { R(L, p.x, p.y, 1, 1, `rgba(255,240,180,${Math.max(0, a)})`); }
      else if (p.kind === 'puff') { const al = Math.max(0, a) * 0.9, gr = 1 + p.t * 1.2; L.fillStyle = `rgba(255,255,255,${al})`; L.fillRect(q4(p.x - gr / 2), q4(p.y), q4(gr * 1.5), 1); L.fillRect(q4(p.x - gr / 4), q4(p.y - 0.75), q4(gr), 0.75); }
      else if (p.kind === 'coin') { R(L, p.x, p.y, 2, 2, '#f2c94c'); R(L, p.x, p.y, 1, 1, '#fff3b0'); }
      else if (p.kind === 'bread') { const k2 = NG.clamp(p.t / p.life, 0, 1); const bx = NG.lerp(p.x0, p.x1, k2), by = NG.lerp(p.y0, p.y1, k2) - Math.sin(k2 * Math.PI) * 8; A.put(L, A.mini('golden'), q4(bx), q4(by)); }
    }
    S.parts = S.parts.filter((p) => p.t < p.life);
    // 몰려오기·신바람 반짝이
    const rushing = s.rush.until > NG.now();
    if (fever && Math.random() < 0.5) S.parts.push({ kind: 'spark', x: 20 + Math.random() * 120, y: 62 + Math.random() * 30, vy: -8, t: 0, life: 0.7 });
    if (rushing && Math.random() < 0.4) S.parts.push({ kind: 'spark', x: Math.random() * W, y: 100 + Math.random() * 45, vy: -10, t: 0, life: 0.8 });
    // 잠든 모찌 zZ
    if (asleep && Math.random() < dt * 0.8) { const mp = where(s, 'mochi'); S.parts.push({ kind: 'z', x: C.catX[mp] + 24, y: 70, vx: 3, vy: -6, t: 0, life: 2.2 }); }
    A.snow(L, t, 46, 0.8);
    present(s, t, rt);
  };

  function orderBubble(cx, menu) {
    const bx = Math.round(cx) + 3, by = 104;
    R(L, bx, by, 18, 8, '#ffffff'); R(L, bx + 1, by - 1, 16, 1, '#ffffff'); R(L, bx + 1, by + 8, 16, 1, '#ffffff'); R(L, bx - 1, by + 8, 2, 2, '#ffffff');
    const m = D.MENUS.find((q) => q.id === menu);
    A.put(L, A.fish(m ? m.fill : '#7a3b2e'), bx + 1.5, by + 1.25, 0.75);
  }
  function drawMenuBoard(x, s) {
    const C = A.CART;
    A.menuBoardHD(x, 22, C.bodyY + 4, 38, 15);
    s.menus.forEach((id, i) => {
      const m = D.MENUS.find((q) => q.id === id);
      const px = 24.5 + (i % 5) * 7, py = C.bodyY + 6.5;
      A.put(x, A.mini('golden', m.fill), px, py);
      x.fillStyle = '#9a8a76'; x.fillRect(px + 1, py + 5.5, 5, 0.5); x.fillRect(px + 2, py + 6.5, 3, 0.5);
    });
  }
  function drawCase(x, s, rt, t) {
    const C = A.CART;
    const x0 = 64, y0 = C.bodyY + 2, w = 36, h = 18;
    A.caseHD(x, x0, y0, w, h, S.tod === 'day', t);
    const cap = D.eff.trayCap(s.lv.tray);
    const n = Math.min(s.tray, 15);
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / 5), col = i % 5;
      A.put(x, A.mini('golden'), x0 + 2 + col * 6 + (row % 2) * 2, y0 + h - 6 - row * 4);
    }
    A.caseGlassHD(x, x0, y0, w, h);
    S.caseFull = s.tray >= cap;
  }

  // ── 화면에 옮기고 글씨 쓰기 ─────────────────
  function txt(str, lx, ly, px, fill, stroke, align) {
    X.font = `${Math.round(px * dpr)}px Galmuri11, 'Malgun Gothic', sans-serif`;
    X.textAlign = align || 'center'; X.textBaseline = 'middle';
    const x = lx * k, y = (ly - S.view.top) * k;
    if (stroke) { X.lineJoin = 'round'; X.lineWidth = Math.max(2, px * dpr * 0.28); X.strokeStyle = stroke; X.strokeText(str, x, y); }
    X.fillStyle = fill; X.fillText(str, x, y);
  }
  function bubble(str, lx, ly, px, bg, ink) {
    X.font = `${Math.round(px * dpr)}px Galmuri11, 'Malgun Gothic', sans-serif`;
    const tw = X.measureText(str).width, pad = 6 * dpr;
    const bw = tw + pad * 2, bh = px * dpr + pad * 1.4;
    let bx = lx * k - bw / 2; const by = (ly - S.view.top) * k - bh;
    bx = NG.clamp(bx, 4 * dpr, cv.width - bw - 4 * dpr);
    X.fillStyle = bg || 'rgba(255,255,255,.96)'; X.strokeStyle = ink || '#2a2530'; X.lineWidth = 2 * dpr;
    rrect(bx, by, bw, bh, 6 * dpr); X.fill(); X.stroke();
    X.beginPath(); X.moveTo(lx * k - 4 * dpr, by + bh - 1); X.lineTo(lx * k, by + bh + 6 * dpr); X.lineTo(lx * k + 4 * dpr, by + bh - 1); X.fill();
    X.fillStyle = ink || '#2a2530'; X.textAlign = 'left'; X.textBaseline = 'middle'; X.fillText(str, bx + pad, by + bh / 2);
  }
  function rrect(x, y, w, h, r) { X.beginPath(); X.moveTo(x + r, y); X.arcTo(x + w, y, x + w, y + h, r); X.arcTo(x + w, y + h, x, y + h, r); X.arcTo(x, y + h, x, y, r); X.arcTo(x, y, x + w, y, r); X.closePath(); }

  function present(s, t, rt) {
    X.imageSmoothingEnabled = cv.width < low.width; // 화면이 그림판보다 작으면 부드럽게 줄여요
    X.imageSmoothingQuality = 'high';
    X.clearRect(0, 0, cv.width, cv.height);
    X.drawImage(low, 0, S.view.top * HD, W * HD, S.view.rows * HD, 0, 0, cv.width, cv.height);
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
    // 생각 풍선 (얼어붙은 콩이에겐 응원 풍선이 먼저)
    const shy = rt.counter.shy && s.pos.counter === 'kongi' && !S.panel && !S.stage;
    for (const id in S.bubbles) {
      const b = S.bubbles[id]; b.t -= 1 / 60; if (b.t <= 0) { delete S.bubbles[id]; continue; }
      if (shy && id === 'kongi') continue;
      bubble(b.text, C.catX[where(s, id)] + 16, 66, 10);
    }
    if (shy) {
      const pulse = 1 + 0.08 * Math.sin(t * 9);
      bubble('톡! 응원해 주세요', C.catX.counter + 16, 63 - Math.abs(Math.sin(t * 5)) * 1.5, 10 * pulse, '#fff0f3', '#d9556e');
    }
    if (S.custTalk) {
      const ct = S.custTalk; ct.t -= 1 / 60;
      const c = rt.customers.find((q) => q.id === ct.id);
      if (ct.t <= 0 || !c) S.custTalk = null; else bubble(ct.text, c.x, 112, 10);
    }
    // 몰려오기·신바람은 아래 단추 줄에 시간이 나와요. 장면엔 짧게만
    const vt = S.view.top;
    if (s.fever && s.fever.until > NG.now()) txt('신바람 타임! 굽기 ×2', 80, vt + 6, 11, '#ffd25a', '#2a2530');
    else if (s.rush.until > NG.now()) txt(`손님 몰려오는 중 ×${D.RUSH.mul}`, 80, vt + 6, 10, '#ffe08a', '#2a2530');
    if (S.preview) txt('입어 보는 중', 80, vt + 16, 10, '#ffffff', '#c0392b');
    // 업그레이드를 사면: 분당 얼마 늘었는지 크게
    if (S.fx.upT > 0) {
      S.fx.upT -= 1 / 60;
      const a = Math.min(1, S.fx.upT * 2);
      X.globalAlpha = a;
      txt(S.fx.upText, 80, vt + 22 - (1.6 - S.fx.upT) * 4, 14, '#9be38a', '#1f2a1a');
      X.globalAlpha = 1;
    }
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
      // 다 구운 붕어빵이 진열장으로 쏙
      if (S.parts.length < 60) S.parts.push({ kind: 'bread', x0: p.x + 2, y0: p.y - 1, x1: 74 + Math.random() * 16, y1: A.CART.bodyY + 9, x: p.x, y: p.y, t: 0, life: 0.5 });
    }
    if (e.type === 'cheer') {
      const kp = where(s, 'kongi');
      for (let i = 0; i < 4; i++) S.parts.push({ kind: 'heart', x: A.CART.catX[kp] + 8 + i * 4, y: 68, vx: (i - 1.5) * 6, vy: -16, t: 0, life: 1.1 });
      S.float('힘내, 콩이!', A.CART.catX[kp] + 16, 62, { color: '#ffd0da', size: 11, life: 1.4, rise: 8 });
      S.fx.hop.kongi = 0.35;
    }
    if (e.type === 'fever') {
      for (let i = 0; i < 24; i++) S.parts.push({ kind: 'heart', x: 20 + Math.random() * 120, y: 70 + Math.random() * 30, vx: NG.rand(-8, 8), vy: NG.rand(-22, -10), t: 0, life: 1.4 });
      S.float('신바람 타임!', 80, S.view.top + 30, { color: '#ffd25a', size: 16, life: 2.2, rise: 6 });
    }
    if (e.type === 'gift') { for (let i = 0; i < 8; i++) S.parts.push({ kind: 'spark', x: e.x + NG.rand(-6, 6), y: 120 + NG.rand(-8, 8), vy: -18, t: 0, life: 1 }); }
    if (e.type === 'thought' && !S.panel) S.say(e.cat, e.text, 3.4);
    if (e.type === 'haruFront') S.fx.haruBang = 1.4;
    if (e.type === 'kongiHello' && !S.panel) {
      // 매번 말하면 시끄러워서 가끔만 (처음엔 자주)
      const now = performance.now();
      const gap = e.stage === 0 ? 4000 : e.stage === 1 ? 9000 : 16000;
      if (now - (S.helloAt || 0) > gap) { S.helloAt = now; const L2 = D.KONGI_HELLO[e.stage] || D.KONGI_HELLO[0]; S.say('kongi', L2[Math.floor(Math.random() * L2.length)], 2.4); }
    }
  };
  // 업그레이드 연출: 산 것과 관계있는 곳이 반짝 + 분당 수입 증가
  S.upFx = function (s, id, gain) {
    S.fx.upT = 1.6;
    S.fx.upText = gain > 0 ? `분당 +${NG.fmt(gain)}!` : '좋아졌어요!';
    const C = A.CART;
    const spots = { heat: () => (NG.game ? NG.game.rt.molds.map((m, i) => moldPos(i)) : []), mold: () => (NG.game ? NG.game.rt.molds.map((m, i) => moldPos(i)) : []), tray: () => [{ x: 72, y: C.bodyY + 4 }, { x: 88, y: C.bodyY + 4 }], sign: () => [{ x: 64, y: 50 }, { x: 88, y: 50 }], dough: () => [{ x: 30, y: C.bodyY + 6 }, { x: 44, y: C.bodyY + 6 }] };
    for (const p of (spots[id] || spots.dough)()) for (let i = 0; i < 3; i++) S.parts.push({ kind: 'spark', x: p.x + 2 + Math.random() * 6, y: p.y + Math.random() * 4, vx: NG.rand(-6, 6), vy: NG.rand(-16, -8), t: 0, life: 0.7 });
  };
  S.pet = function (s, id, msg) {
    const pos = Object.keys(s.pos).find((p) => s.pos[p] === id);
    S.fx.happy[id] = 1.0; S.fx.hop[id] = 0.35;
    S.parts.push({ kind: 'heart', x: A.CART.catX[pos] + 13, y: 66, vy: -14, t: 0, life: 1.1 });
    if (msg) S.float(msg.text || msg, NG.clamp(A.CART.catX[pos] + 16, 34, 126), 64, { color: msg.good ? '#fff3b0' : '#ffd0da', size: 10, life: 1.8, rise: 10 });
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
