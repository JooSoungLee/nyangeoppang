// 가게 장면 그리기: 논리 160×150 칸에 그리되 실제 그림판은 4배(640×600). 배경은 굵은 도트, 고양이·붕어빵은 촘촘한 도트(art-hd.js)
// 글씨는 화면 해상도로 따로 써요
(function () {
  const A = NG.ART, D = NG.DATA, G = NG.G;
  const R = A.R;
  const W = 160, H = 150;
  const S = (NG.SCENE = {
    panel: null, panelK: 0, act: null, stage: null, preview: null, tod: 'night',
    line: null, parts: [], zoom: null, paws: [], tapNum: null, fx: { kongiOff: 0, eatT: 0, happy: {}, haruBang: 0, hop: {} },
    view: { top: 0, rows: 150 }, wantRows: 150,
  });
  const HD = A.HD;
  const low = A.canvas(W * HD, H * HD);
  const L = low.getContext('2d');
  L.imageSmoothingEnabled = false;
  L.setTransform(HD, 0, 0, HD, 0, 0);
  // 지글지글 풍선은 따로 그려서 글자(용기 막대) 위에 얹어요
  const zoomCv = A.canvas(W * HD, H * HD), ZL = zoomCv.getContext('2d');
  ZL.setTransform(HD, 0, 0, HD, 0, 0); ZL.imageSmoothingEnabled = false;
  const q4 = (v) => Math.round(v * HD) / HD; // 촘촘한 칸에 맞추기
  const LIFT = 5; // 고양이를 올려서 얼굴과 앞치마 윗부분까지 보이게 (앞발은 틀 위)
  // 이야기 속 무대(S.stage)가 있으면 그 자리 배치를 써요
  const posOf = (s) => (S.stage && S.stage.pos) || s.pos;
  const mochiAsleep = (rt) => rt.cats.mochi.asleep || !!(S.stage && S.stage.mochiSleep);
  const where = (s, id) => { const P = posOf(s); return Object.keys(P).find((p) => P[p] === id); };
  let cv = null, X = null, dpr = 1, k = 1;

  S.init = function (canvas) { cv = canvas; X = cv.getContext('2d'); S.resize(); };
  // 휴대폰 화면이 짧으면 하늘(위)부터 잘라서 아래 목록 자리를 넓혀요. 이야기 화면에선 언제나 전체
  S.setView = function (rows) { S.wantRows = NG.clamp(Math.round(rows), 100, H); S.resize(); };
  S.resize = function () {
    if (!cv) return;
    const inShop = !!cv.closest('#stage');
    const rows = inShop ? S.wantRows : H;
    const cut = H - rows;
    S.view = { top: Math.min(48, cut), rows }; // 위로 48줄(천막·간판, "다음" 띠 자리)까지, 그 뒤는 아래 길바닥 2줄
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
  // 새 알바 고양이 일자리: 라떼·까망은 창문 안, 나비는 오른쪽 나무 상자 위, 단추는 진열장 앞 길에서
  const STATION = { latte: { win: 'left', sc: 0.5 }, kkamang: { win: 'right', sc: 0.44 }, nabi: { x: 143.5, y: 89, sc: 0.52 }, danchu: { x: 46, y: 128.5, sc: 0.55 } };
  function stationAt(id) {
    const st = STATION[id]; if (!st) return null;
    if (st.win) { const [px, py, w, h] = A.WIN[st.win]; return { x: px + w / 2 - 16 * st.sc, y: py + h - 30 * st.sc + 4, sc: st.sc, clip: [px, py, w, h] }; }
    return st;
  }
  // 장면에서 고양이 머리 위 자리 (말풍선·하트가 나오는 곳)
  function anchor(s, id) {
    const p = where(s, id); if (p) return { x: A.CART.catX[p] + 16, y: 62 };
    if (!G.hired(s, id) || (S.stage && S.stage.pos)) return null;
    const st = stationAt(id); return st ? { x: st.x + 16 * st.sc, y: st.y + 2 } : null;
  }
  S.catPos = (s, id) => { const a = anchor(s, id); return a ? { x: a.x, y: a.y + 4 } : null; };
  const stationOn = (s) => !(S.stage && S.stage.pos) && !S.panel;

  // ── 배경 (시간대·테마마다 한 번만) ─────────────
  function bgKey(s) { return [S.tod, theme(s), G.visitDone(s, 'v5') ? 1 : 0, shopOf(s)].join(':'); }
  const shopOf = (s) => (S.preview && S.preview.shop !== undefined ? S.preview.shop : s.shop || 0);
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
    // 가게 단계 2부터는 배경이 통째로 바뀌어요 (art-shop.js)
    if (shopOf(s) >= 2) {
      if (shopOf(s) < 6) { const roof = tod === 'day' ? '#6a7890' : tod === 'dusk' ? '#3e2e52' : '#1a1a34'; for (const [rx, rw, rh] of [[0, 30, 10], [28, 26, 6], [52, 40, 12], [90, 22, 8], [110, 30, 14], [138, 22, 9]]) R(x, rx, 40 - rh, rw, rh, roof); }
      A.stageBg(x, shopOf(s), tod);
      return;
    }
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
  }

  // ── 한 장면 ─────────────────────────────
  function catEyes(id, t, s, rt) {
    if (S.fx.happy[id] > 0) return 'happy';
    if (s.fever && s.fever.until > NG.now() && !(id === 'kongi' && (S.act || S.hold || rt.cats.kongi.mood) === 'hide')) return 'happy';
    if (id === 'mochi' && mochiAsleep(rt)) return 'blink';
    if (id === 'cheese' && S.fx.eatT > 0) return 'happy';
    if (id === 'kongi') {
      const m = S.act || S.hold || rt.cats.kongi.mood;
      if (m === 'hide') return 'tight';
      if (m === 'fluster' || m === 'shy') return 'shy';
      if (m === 'sad') return 'sad';
      if (m === 'peek') return 'wide';
      if (m === 'up') return 'happy';
    }
    const seed = { kongi: 0.3, mochi: 1.7, cheese: 2.9 }[id] ?? id.length * 0.77;
    return ((t + seed) % 3.7) < 0.13 ? 'blink' : 'open';
  }
  function cosOf(s, id) {
    if (S.preview && S.preview.cat === id) return S.preview.cos;
    return s.cos.equip[id];
  }
  // 틀 자리: 굽는 고양이 앞에 차례로. 혼자일 땐 주문대 고양이 앞에 (1개는 가운데, 2개는 양쪽)
  function moldPos(s, i) {
    const bk = G.bakers({ pos: posOf(s) }), seat = bk[i % bk.length], kk = Math.floor(i / bk.length);
    if (seat === 'counter') return D.eff.molds(s.lv.mold) > 1 ? { x: 69 + kk * 13, y: 85 } : { x: 75.5, y: 85 };
    return seat === 'left' ? { x: 21 + kk * 9, y: 85 } : { x: 103 + kk * 9, y: 85 };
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
    const st = { night: S.tod !== 'day', decor, theme: th, goldsign: sign === 'goldsign', menus: s.menus, noMenu: true, shop: shopOf(s), signTier: D.upLook('sign', s.lv.sign).tier };
    A.drawCartBack(L, st, t);
    if (stationOn(s)) drawStations(s, rt, t, 'back');

    // 고양이
    const tgt = { hide: 13, peek: 7, up: -2, normal: 0, fluster: 1.5, shy: 1, sad: 1 };
    const kMood = S.act || S.hold || rt.cats.kongi.mood || 'normal';
    S.fx.kongiOff = NG.lerp(S.fx.kongiOff, tgt[kMood] ?? 0, Math.min(1, dt * 10));
    for (const f in S.fx.happy) if (S.fx.happy[f] > 0) S.fx.happy[f] -= dt;
    for (const f in S.fx.hop) if (S.fx.hop[f] > 0) S.fx.hop[f] -= dt;
    const fever = !S.panel && s.fever && s.fever.until > NG.now();
    if (S.fx.eatT > 0) S.fx.eatT -= dt;
    const PS = posOf(s), asleep = mochiAsleep(rt), solo = !PS.left && !PS.right;
    for (const pos of ['left', 'counter', 'right']) {
      const id = PS[pos];
      if (!id) continue; // 빈자리
      let off = 0, dx = 0;
      if (id === 'kongi') {
        off = q4(S.fx.kongiOff) - (G.has(s, 'step') && kMood === 'normal' ? 1 : 0);
        if (kMood === 'hide' || kMood === 'fluster' || kMood === 'shy') dx = Math.sin(t * 38) > 0 ? 0.25 : -0.25; // 덜덜 떨어요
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
      // 얼어붙은 콩이: 몸 둘레에 얼음 조각이 반짝여요 (응원할 때라는 걸 한눈에)
      if (id === 'kongi' && pos === 'counter' && rt.counter.shy && !S.panel && !S.stage) drawFrost(L, C.catX[pos], y, hgt, t);
      // 굽는 앞발 (혼자일 땐 주문대에서도 구워요. 얼어붙으면 앞발도 멈춰요)
      if ((pos !== 'counter' || solo) && !(id === 'mochi' && asleep)) {
        const sp = id === 'mochi' ? 5 : id === 'kongi' ? 2.5 : 3.5;
        const frozen = id === 'kongi' && (kMood === 'fluster' || kMood === 'shy' || kMood === 'hide');
        const ph = frozen ? 0 : Math.floor(t * sp) % 2;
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
    // 반죽 그릇 (반죽 레벨마다 생김새: 나무 주걱 → 항아리 → 전동 반죽기 → 황금 반죽기)
    drawDough(L, D.upLook('dough', s.lv.dough).tier, t);
    // 붕어빵 틀 (틀 생김새: 무쇠 → 구리 → 황금) · 불꽃 (화로 생김새: 연탄 → 숯불 → 무쇠 → 푸른 불꽃 → 용암)
    const heatN = 1 + Math.min(3, Math.floor(s.lv.heat / 5));
    const moldTier = D.upLook('mold', s.lv.mold).tier, heatTier = D.upLook('heat', s.lv.heat).tier;
    const FLAME = [['#e0583c', '#ffd25a'], ['#f07a2a', '#ffe08a'], ['#e0583c', '#fff3b0'], ['#3a8ad8', '#bfe8ff'], ['#c03aa0', '#ffb0e0']][heatTier];
    rt.molds.forEach((m, i) => {
      const p = moldPos(s, i);
      // 무쇠 붕어빵 틀: 반죽(하양) → 노릇 → 황금색으로 익어요
      const q = NG.clamp(m.p, 0, 1);
      const stage = q < 0.3 ? 1 : q < 0.6 ? 2 : q < 0.92 ? 3 : 4;
      L.fillStyle = 'rgba(10,8,14,.45)'; L.fillRect(p.x + 0.5, p.y + 6.5, 8.5, 1);
      A.put(L, A.mold(stage, moldTier), p.x, p.y);
      if (moldTier === 2 && Math.floor(t * 2 + i) % 7 === 0) { L.fillStyle = '#ffffff'; L.fillRect(p.x + 1 + ((t * 9 + i * 3) % 7), p.y + 1, 0.5, 0.5); }
      // 틀 밑에서 날름거리는 불꽃 (불 세기가 오르면 늘어요)
      for (let f = 0; f < heatN; f++) {
        const fx2 = p.x + 1.5 + (f + 0.5) * (6 / heatN), fl = 1 + 0.75 * ((Math.sin(t * 17 + i * 2.1 + f * 1.7) + 1) / 2) + (fever ? 0.5 : 0);
        const fl2 = fl * (heatTier >= 2 ? 1.25 : 1);
        L.fillStyle = FLAME[0]; L.fillRect(q4(fx2 - 0.5), q4(p.y + 7.5 - fl2), 1, fl2);
        L.fillStyle = FLAME[1]; L.fillRect(q4(fx2 - 0.25), q4(p.y + 7.5 - fl2 * 0.55), 0.5, fl2 * 0.55);
        if (heatTier >= 1 && Math.random() < dt * 1.5) S.parts.push({ kind: 'spark', x: fx2, y: p.y + 6, vy: -10, vx: NG.rand(-3, 3), t: 0, life: 0.5 });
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
    if (G.has(s, 'cushion') && where(s, 'mochi')) { const mp = where(s, 'mochi'); R(L, C.catX[mp] + 25, C.counterY - 3, 6, 3, '#f19aa8'); R(L, C.catX[mp] + 25, C.counterY - 3, 6, 1, '#f6b9c2'); R(L, C.catX[mp] + 30, C.counterY, 1, 2, '#f2c94c'); }
    if (rt.notebook) {
      R(L, 58, 86, 6, 5, '#7a4a2c'); R(L, 59, 87, 4, 3, '#f3e6cf'); R(L, 61, 87, 1, 3, '#a8673d');
      if (Math.floor(t * 3) % 2) { R(L, 57, 84, 1, 1, '#fff6d6'); R(L, 65, 85, 1, 1, '#fff6d6'); }
    }
    if (G.has(s, 'stove')) A.stove(L, 2, 100, t);
    if (th === 'xmas') A.tree(L, 152, 112, t);
    // 리어카 옆 빨간 자전거: 부품을 살 때마다 조립돼요 (1장 뒤엔 리본 단 하루 자전거)
    if (!S.panel) { if (s.story.chapterDone) A.bike(L, -1, 142); else A.bikeBuildAt(L, s.bike || 0, -2, 126); }
    if (stationOn(s)) drawStations(s, rt, t, 'front');

    // 손님 (뒤에 선 사람부터)
    orders = [];
    const cs = rt.customers.slice().sort((a, b) => (a.state === 'wait') - (b.state === 'wait') || b.x - a.x); // 기다리는 하루는 맨 앞에 보이게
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
    // 틀을 누르면: 앞발 도장 + 지글지글 굽는 붕어빵을 잠깐 크게
    drawPaws(L, s, dt);
    ZL.clearRect(0, 0, W, H);
    drawZoom(ZL, s, rt, t, dt);
    // 입자
    for (const p of S.parts) {
      if (p.g) p.vy += p.g * dt;
      p.t += dt; p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt;
      const a = 1 - p.t / p.life;
      if (p.kind === 'heart') { L.globalAlpha = Math.max(0, a); A.heart(L, q4(p.x), q4(p.y)); L.globalAlpha = 1; }
      else if (p.kind === 'z') { L.globalAlpha = Math.max(0, a); A.grid(L, ['ooo', '..o', '.o.', 'ooo'], Math.round(p.x), Math.round(p.y), { o: '#e9eef5' }); L.globalAlpha = 1; }
      else if (p.kind === 'spark') { R(L, p.x, p.y, 1, 1, `rgba(255,240,180,${Math.max(0, a)})`); }
      else if (p.kind === 'puff') { const al = Math.max(0, a) * 0.9, gr = 1 + p.t * 1.2; L.fillStyle = `rgba(255,255,255,${al})`; L.fillRect(q4(p.x - gr / 2), q4(p.y), q4(gr * 1.5), 1); L.fillRect(q4(p.x - gr / 4), q4(p.y - 0.75), q4(gr), 0.75); }
      else if (p.kind === 'note') { L.globalAlpha = Math.max(0, a); A.grid(L, ['..oo', '..o.', '..o.', 'ooo.', 'oo..'], Math.round(p.x), Math.round(p.y), { o: '#fff3b0' }); L.globalAlpha = 1; }
      else if (p.kind === 'coin') { R(L, p.x, p.y, 2, 2, '#f2c94c'); R(L, p.x, p.y, 1, 1, '#fff3b0'); }
      else if (p.kind === 'bread') { const k2 = NG.clamp(p.t / p.life, 0, 1); const bx = NG.lerp(p.x0, p.x1, k2), by = NG.lerp(p.y0, p.y1, k2) - Math.sin(k2 * Math.PI) * 8; A.put(L, A.mini('golden'), q4(bx), q4(by)); }
    }
    S.parts = S.parts.filter((p) => p.t < p.life);
    // 몰려오기·신바람 반짝이
    const rushing = s.rush.until > NG.now();
    if (fever && Math.random() < 0.5) S.parts.push({ kind: 'spark', x: 20 + Math.random() * 120, y: 62 + Math.random() * 30, vy: -8, t: 0, life: 0.7 });
    if (rushing && Math.random() < 0.4) S.parts.push({ kind: 'spark', x: Math.random() * W, y: 100 + Math.random() * 45, vy: -10, t: 0, life: 0.8 });
    // 잠든 모찌 zZ
    if (asleep && where(s, 'mochi') && Math.random() < dt * 0.8) { const mp = where(s, 'mochi'); S.parts.push({ kind: 'z', x: C.catX[mp] + 24, y: 70, vx: 3, vy: -6, t: 0, life: 2.2 }); }
    if (!A.noSnow(shopOf(s))) A.snow(L, t, 46, 0.8);
    present(s, t, rt);
  };
  // 새 알바 고양이 그리기. back: 창문 안 (라떼·까망), front: 나무 상자 위 나비, 길에 선 단추
  function drawStations(s, rt, t, layer) {
    for (const id of s.hired) {
      const st = stationAt(id); if (!st) continue;
      if ((layer === 'back') !== !!st.clip) continue;
      let off = 0;
      if (S.fx.hop[id] > 0) off -= q4(Math.sin((1 - S.fx.hop[id] / 0.35) * Math.PI) * 1.5);
      const img = A.cat(id, catEyes(id, t, s, rt));
      if (st.clip) {
        const [px, py, w, h] = st.clip;
        L.save(); L.beginPath(); L.rect(px, py, w, h); L.clip();
        A.put(L, img, q4(st.x), q4(st.y + off), st.sc);
        if (id === 'latte') { // 반죽 그릇을 젓는 라떼
          L.fillStyle = '#c9ccd3'; L.fillRect(px + w / 2 - 3.5, py + h - 3, 7, 3); L.fillStyle = '#f3e6cf'; L.fillRect(px + w / 2 - 3, py + h - 3.5, 6, 1);
          const k = Math.sin(t * 6) * 1.2; L.fillStyle = '#a8673d'; L.fillRect(px + w / 2 + k, py + h - 7, 0.6, 4);
        } else { // 봉투 접는 까망
          L.fillStyle = '#c9a06a'; L.fillRect(px + w - 5.5, py + h - 6, 4, 6); L.fillStyle = '#a8804a'; L.fillRect(px + w - 5.5, py + h - 6, 4, 0.75);
          L.fillStyle = '#e8c890'; L.fillRect(px + 1.5, py + h - 2 - (Math.floor(t * 2) % 2), 5, 1);
        }
        L.restore();
        continue;
      }
      if (id === 'nabi') { // 나무 상자 + 노래
        R(L, 144, 104, 16, 8, '#8a5533'); L.fillStyle = '#a8673d'; L.fillRect(144, 104, 16, 0.75); L.fillStyle = '#6e3f24'; L.fillRect(144, 107.75, 16, 0.5); L.fillRect(151.75, 104, 0.5, 8);
        if (Math.random() < 0.012) S.parts.push({ kind: 'note', x: st.x + 4, y: st.y + 2, vx: -5, vy: -7, t: 0, life: 1.8 });
      }
      A.put(L, img, q4(st.x), q4(st.y + off), st.sc);
      if (id === 'danchu') { // 붕어빵 쟁반
        const ty = st.y + 20 * st.sc + off;
        L.fillStyle = '#8a8f9a'; L.fillRect(st.x + 1, ty + 1.75, 15.5, 0.75); L.fillStyle = '#d8dbe2'; L.fillRect(st.x + 0.5, ty + 1.25, 16.5, 0.75);
        for (let i = 0; i < 2; i++) A.put(L, A.mini('golden'), st.x + 2 + i * 7, ty - 2.5);
      }
    }
  }
  // 반죽 그릇 (리어카 왼쪽 끝 조리대 위)
  function drawDough(x, tier, t) {
    if (tier === 0) { R(x, 13, 87, 5, 4, '#e8eef0'); x.fillStyle = '#f3e6cf'; x.fillRect(13.5, 86.5, 4, 1); x.fillStyle = '#a8673d'; x.fillRect(16, 82, 0.75, 6); x.fillStyle = '#c98b54'; x.fillRect(15.6, 81, 1.5, 2); return; }
    if (tier === 1) { x.fillStyle = '#5a341e'; x.fillRect(12.5, 84, 6, 7); x.fillStyle = '#8a5533'; x.fillRect(13, 84.5, 5, 6); x.fillStyle = '#a8673d'; x.fillRect(13, 84.5, 1, 6); x.fillStyle = '#3b2418'; x.fillRect(12, 83.5, 7, 1); x.fillStyle = '#f3e6cf'; x.fillRect(13, 83, 5, 0.75); return; }
    const gold = tier >= 3;
    const b = gold ? ['#f2c94c', '#fff0a0', '#c99a2e'] : ['#c9ccd3', '#eef0f4', '#8a8f9a'];
    x.fillStyle = b[2]; x.fillRect(12.5, 89.5, 6, 1.5); x.fillRect(16.5, 80, 2, 10);
    x.fillStyle = b[0]; x.fillRect(13, 80, 5.5, 2.5); x.fillStyle = b[1]; x.fillRect(13, 80, 5.5, 0.6);
    x.fillStyle = '#e8eef0'; x.fillRect(12.5, 85.5, 4, 4); x.fillStyle = '#f3e6cf'; x.fillRect(13, 85, 3, 1);
    const k = Math.floor(t * 8) % 2; x.fillStyle = b[2]; x.fillRect(14 + k * 0.5, 82.5, 0.5, 3.5);
    if (gold && Math.floor(t * 3) % 4 === 0) { x.fillStyle = '#ffffff'; x.fillRect(14, 80.5, 0.5, 0.5); }
  }

  // 주문 말풍선은 글씨 층(X)에 또렷하게 그려요. 여기선 자리만 모아 두고 present에서 그려요
  let orders = [];
  function orderBubble(cx, menu) { orders.push({ x: cx, menu }); }
  function drawOrder(o) {
    const m = D.MENUS.find((q) => q.id === o.menu) || D.MENUS[0];
    const px = 9, fw = 14, fh = 7; // 붕어빵은 논리 14×7칸
    X.font = `${Math.round(px * dpr)}px Galmuri11, 'Malgun Gothic', sans-serif`;
    const tw = X.measureText(m.name).width, pad = 5 * dpr, gap = 4 * dpr;
    const bw = pad + fw * k + gap + tw + pad, bh = Math.max(fh * k, px * dpr) + pad * 1.4;
    const tipX = (o.x + 2) * k, tipY = (113 - S.view.top) * k, tail = 6 * dpr;
    const bx = NG.clamp(tipX - 12 * dpr, 2 * dpr, cv.width - bw - 2 * dpr), by = tipY - tail - bh;
    X.fillStyle = '#ffffff'; X.strokeStyle = '#4a2c1e'; X.lineWidth = 2 * dpr;
    rrect(bx, by, bw, bh, 6 * dpr); X.fill(); X.stroke();
    const base = NG.clamp(tipX, bx + 9 * dpr, bx + bw - 9 * dpr);
    X.beginPath(); X.moveTo(base - 4 * dpr, by + bh - 1.5 * dpr); X.lineTo(tipX, tipY); X.lineTo(base + 4 * dpr, by + bh - 1.5 * dpr); X.fill();
    X.beginPath(); X.moveTo(base - 4 * dpr, by + bh); X.lineTo(tipX, tipY); X.lineTo(base + 4 * dpr, by + bh); X.stroke();
    const sm = X.imageSmoothingEnabled; X.imageSmoothingEnabled = false;
    const img = A.fish(m.fill);
    X.drawImage(img, bx + pad, by + (bh - fh * k) / 2, fw * k, fh * k);
    X.imageSmoothingEnabled = sm;
    X.fillStyle = '#4a2c1e'; X.textAlign = 'left'; X.textBaseline = 'middle'; X.fillText(m.name, bx + pad + fw * k + gap, by + bh / 2 + dpr);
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
    const caseTier = D.upLook('tray', s.lv.tray).tier;
    A.caseHD(x, x0, y0, w, h, S.tod === 'day', t, caseTier);
    if (caseTier === 2 && Math.floor(t * 3) % 5 === 0) { x.fillStyle = '#ffffff'; x.fillRect(x0 + ((t * 20) % w), y0, 0.75, 0.75); }
    const cap = G.trayCap(s);
    const n = Math.min(s.tray, 15);
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / 5), col = i % 5;
      A.put(x, A.mini('golden'), x0 + 2 + col * 6 + (row % 2) * 2, y0 + h - 6 - row * 4);
    }
    A.caseGlassHD(x, x0, y0, w, h);
    S.caseFull = s.tray >= cap;
  }

  // ── 틀 누르기 손맛 ─────────────────
  // 앞발 힘 생김새: 말랑(분홍) → 꾹꾹(주황) → 번개(노랑, 불똥) → 황금(금빛, 반짝)
  const PAW_C = ['#ffb3c6', '#ff9a4a', '#ffe14d', '#f2c94c'];
  function disc(L, cx, cy, r, col) {
    L.fillStyle = col;
    for (let y = -r; y <= r; y += 0.25) { const w = Math.sqrt(Math.max(0, r * r - y * y)); L.fillRect(q4(cx - w), q4(cy + y), q4(w * 2), 0.25); }
  }
  function drawPaws(L, s, dt) {
    for (const pw of S.paws) {
      pw.t += dt;
      const p = moldPos(s, pw.i);
      L.globalAlpha = NG.clamp(1 - pw.t / pw.life, 0, 1);
      A.grid(L, ['o.o.o', '.....', '.ooo.', '.ooo.'], Math.round(p.x + 2), Math.round(p.y + 1), { o: PAW_C[pw.tier] });
      L.globalAlpha = 1;
    }
    S.paws = S.paws.filter((pw) => pw.t < pw.life);
  }
  // 얼음 테두리: 콩이 그림(32칸 너비) 둘레에 하늘색 얼음 조각, 위쪽엔 눈송이가 깜빡
  function drawFrost(L, x, y, hgt, t) {
    const top = y + 4, bot = y + hgt - 1, l = x + 2, r = x + 30;
    L.fillStyle = 'rgba(170,220,255,.22)'; L.fillRect(l, top, r - l, bot - top); // 살짝 서리
    L.fillStyle = '#bfe8ff';
    for (let i = 0; i < 9; i++) {
      const k = i / 8, yy = top + (bot - top) * k;
      const w = 1 + ((i * 7) % 3) * 0.5;
      L.fillRect(q4(l - w), q4(yy), w, 0.75); L.fillRect(q4(r), q4(yy + 0.5), w, 0.75);
    }
    L.fillStyle = '#ffffff';
    for (let i = 0; i < 4; i++) {
      if (Math.floor(t * 3 + i * 1.7) % 3 === 0) continue;
      const sx = l + 3 + i * 7, sy = top - 2 - (i % 2) * 2;
      L.fillRect(q4(sx), q4(sy - 1), 0.5, 2.5); L.fillRect(q4(sx - 1), q4(sy), 2.5, 0.5);
    }
  }
  // 떠 있는 확대 풍선을 눌렀는지 (눌렀으면 그 틀 번호). 풍선을 눌러도 틀을 누른 걸로 쳐요
  S.zoomAt = function (s, rt, pt) {
    const z = S.zoom; if (!z || !rt.molds[z.i]) return -1;
    const p = moldPos(s, z.i), cx = NG.clamp(p.x + 4.5, 16, W - 16), cy = p.y - 17;
    return (pt.x - cx) ** 2 + (pt.y - cy) ** 2 <= 16 * 16 ? z.i : -1;
  };
  function drawZoom(L, s, rt, t, dt) {
    const z = S.zoom; if (!z) return;
    z.t += dt;
    const m = rt.molds[z.i];
    if (z.t >= z.life || !m) { S.zoom = null; return; }
    const p = moldPos(s, z.i), q = NG.clamp(m.p, 0, 1), stage = q < 0.3 ? 1 : q < 0.6 ? 2 : q < 0.92 ? 3 : 4;
    const k = z.t / z.life, pop = k < 0.12 ? 0.55 + 0.45 * (k / 0.12) : 1 + 0.06 * Math.max(0, 1 - z.t * 8);
    const tier = D.upLook('paw', s.lv.paw).tier, ring = PAW_C[tier];
    const cx = NG.clamp(p.x + 4.5, 16, W - 16), cy = p.y - 17, rad = 14 * pop;
    L.globalAlpha = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1;
    // 말풍선 꼬리 + 둥근 창
    L.fillStyle = ring; L.fillRect(q4(p.x + 3.5), q4(cy + rad - 0.5), 2, 2.5); L.fillRect(q4(p.x + 4), q4(cy + rad + 2), 1, 1);
    disc(L, cx, cy, rad + 1, ring); disc(L, cx, cy, rad, '#2e2228');
    disc(L, cx, cy + 1.5, rad * 0.7, 'rgba(255,140,60,.18)'); // 불빛
    // 틀 속 붕어빵을 크게 (부들부들 떨려요)
    const sc = 2.75 * pop, img = A.mold(stage, D.upLook('mold', s.lv.mold).tier);
    A.put(L, img, q4(cx - 4.5 * sc + Math.sin(t * 47) * 0.2), q4(cy - 3.5 * sc), sc);
    // 지글지글: 기름 거품이 톡톡 터지고 김이 올라와요
    for (let j = 0; j < 7; j++) {
      const ph = (t * 2.7 + j * 0.173) % 1, bx = cx - 9 + ((j * 37) % 18), by = cy - 4 + ((j * 23) % 9);
      const r = 0.25 + ph * 0.75;
      L.fillStyle = `rgba(255,250,228,${0.9 * (1 - ph)})`; L.fillRect(q4(bx), q4(by - ph * 1.5), q4(r), q4(r));
    }
    for (let j = 0; j < 3; j++) {
      const ph = (t * 1.5 + j * 0.33) % 1;
      L.fillStyle = `rgba(245,245,250,${0.65 * (1 - ph)})`; L.fillRect(q4(cx - 5 + j * 5 + Math.sin(t * 6 + j) * 0.75), q4(cy - 8 - ph * 5), 0.75, 1.75);
    }
    if (stage === 4 && Math.floor(t * 8) % 2) { L.fillStyle = '#ffffff'; L.fillRect(q4(cx + 7), q4(cy - 5), 0.75, 0.75); L.fillRect(q4(cx - 8), q4(cy + 3), 0.5, 0.5); }
    L.globalAlpha = 1;
  }

  // ── 화면에 옮기고 글씨 쓰기 ─────────────────
  function txt(str, lx, ly, px, fill, stroke, align) {
    X.font = `${Math.round(px * dpr)}px Galmuri11, 'Malgun Gothic', sans-serif`;
    X.textAlign = align || 'center'; X.textBaseline = 'middle';
    const x = lx * k, y = (ly - S.view.top) * k;
    if (stroke) { X.lineJoin = 'round'; X.lineWidth = Math.max(2, px * dpr * 0.28); X.strokeStyle = stroke; X.strokeText(str, x, y); }
    X.fillStyle = fill; X.fillText(str, x, y);
  }
  // 간판을 가리지 않게: 글자 상자(장면 좌표)가 간판에 겹치면 가까운 옆으로 비켜요
  function dodge(x0, y0, w, h) {
    const R = A.CART.sign;
    if (R && x0 < R.x1 && x0 + w > R.x0 && y0 < R.y1 && y0 + h > R.y0) {
      const left = R.x0 - 1 - w, right = R.x1 + 1;
      const goLeft = x0 + w / 2 <= (R.x0 + R.x1) / 2;
      x0 = goLeft ? (left >= 1 ? left : right) : right + w <= W - 1 ? right : left;
    }
    return NG.clamp(x0, 1, W - 1 - w);
  }
  // 말풍선: 꼬리 끝(lx, ly)이 말하는 쪽. 상자가 비켜나도 꼬리는 말하는 쪽을 가리켜요
  function bubble(str, lx, ly, px, bg, ink) {
    X.font = `${Math.round(px * dpr)}px Galmuri11, 'Malgun Gothic', sans-serif`;
    const tw = X.measureText(str).width, pad = 6 * dpr, tail = 6 * dpr;
    const bw = tw + pad * 2, bh = px * dpr + pad * 1.4;
    const bx = dodge(lx - bw / k / 2, ly - (tail + bh) / k, bw / k, bh / k) * k;
    // 간판 옆으로 비켜났으면: 상자를 고양이 머리 높이까지 내리고, 꼬리는 말하는 고양이 귀 쪽으로
    const side = lx * k < bx + 9 * dpr ? -1 : lx * k > bx + bw - 9 * dpr ? 1 : 0;
    const by = (ly - S.view.top) * k - bh - (side ? 0 : tail);
    X.fillStyle = bg || 'rgba(255,255,255,.96)'; X.strokeStyle = ink || '#2a2530'; X.lineWidth = 2 * dpr;
    rrect(bx, by, bw, bh, 6 * dpr); X.fill(); X.stroke();
    const base = NG.clamp(lx * k, bx + 9 * dpr, bx + bw - 9 * dpr);
    const tip = side ? lx * k - side * 8 * k : base, ty = by + bh + (side ? 4 * k : tail);
    X.beginPath(); X.moveTo(base - 4 * dpr, by + bh - 1.5 * dpr); X.lineTo(tip, ty); X.lineTo(base + 4 * dpr, by + bh - 1.5 * dpr); X.fill();
    X.beginPath(); X.moveTo(base - 4 * dpr, by + bh); X.lineTo(tip, ty); X.lineTo(base + 4 * dpr, by + bh); X.stroke();
    X.fillStyle = ink || '#2a2530'; X.textAlign = 'left'; X.textBaseline = 'middle'; X.fillText(str, bx + pad, by + bh / 2);
  }
  // 장면 위쪽, 간판 위 빈자리의 가운데 (큰 글자 자리)
  function bandY(hl) {
    const R = A.CART.sign, top = S.view.top;
    return Math.max(top + hl / 2 + 1, Math.min((top + R.y0) / 2, R.y0 - hl / 2 - 1));
  }
  // 장면 글자 한 칸 그리기
  function drawLine(s, rt, L) {
    X.globalAlpha = NG.clamp((1 - L.t / L.life) * 3, 0, 1); // 끝에 살짝 사라져요
    if (L.kind === 'big') {
      txt(L.text, 80, bandY((L.size * dpr) / k) - Math.min(L.t, 0.6) * 3, L.size, L.color, L.stroke || '#2a2530');
    } else if (L.kind === 'say') {
      const a = anchor(s, L.cat);
      if (a) bubble(L.text, a.x, a.y, 10);
    } else if (L.kind === 'cust') {
      const c = rt.customers.find((q) => q.id === L.id);
      if (c) bubble(L.text, c.x, 112, 10); else L.t = L.life;
    } else {
      let x = L.x;
      if (L.cat) { const a = anchor(s, L.cat); if (a) x = a.x; }
      const y = L.y - L.t * L.rise;
      X.font = `${Math.round(L.size * dpr)}px Galmuri11, 'Malgun Gothic', sans-serif`;
      const w = X.measureText(L.text).width / k + 2, hl = (L.size * dpr) / k;
      txt(L.text, dodge(x - w / 2, y - hl / 2, w, hl) + w / 2, y, L.size, L.color, '#2a2530');
    }
    X.globalAlpha = 1;
  }
  // 콩이 머리 위 용기 막대 (언제나). 단계 사이에서 얼마나 왔는지
  function courageBar(s) {
    if (S.stage || (NG.STORY && NG.STORY.playing)) return;
    const kp = where(s, 'kongi'); if (!kp) return;
    const c = s.courage, pg = G.courageProg(s);
    const f = !pg || c.ready ? 1 : NG.clamp((pg.have - (pg.from || 0)) / (pg.need - (pg.from || 0)), 0, 1);
    const cx = A.CART.catX[kp] + 16, yc = (65.6 + S.fx.kongiOff - S.view.top) * k;
    X.font = `${Math.round(8 * dpr)}px Galmuri9, Galmuri11, sans-serif`;
    const label = `용기 ${c.stage}`;
    const tw = X.measureText(label).width, bw = 12 * k, bh = Math.max(3 * dpr, 1.4 * k), gap = 3 * dpr, px = 4 * dpr, py = 3 * dpr;
    const total = tw + gap + bw, x0 = cx * k - total / 2;
    X.fillStyle = 'rgba(20,16,30,.78)'; rrect(x0 - px, yc - bh / 2 - py, total + px * 2, bh + py * 2, 4 * dpr); X.fill();
    X.fillStyle = '#f3e6cf'; X.textAlign = 'left'; X.textBaseline = 'middle'; X.fillText(label, x0, yc + 0.5 * dpr);
    const bx = x0 + tw + gap;
    X.fillStyle = '#3e3850'; X.fillRect(bx, yc - bh / 2, bw, bh);
    X.fillStyle = c.ready ? '#ffd25a' : '#9be38a'; X.fillRect(bx, yc - bh / 2, bw * f, bh);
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
    const sTier = D.upLook('sign', s.lv.sign).tier;
    if (gold) txt('냥어빵', 80, 52.5, 11, '#7a4a10');
    else if (sTier === 1) txt('냥어빵', 80, 52.5, 11, '#ffe0f2', '#ff4fa3');
    else if (sTier >= 2) txt('냥어빵', 80, 52.5, 11, sTier === 3 ? `hsl(${Math.floor(t * 90) % 360},90%,70%)` : '#ffd25a', '#2a2530');
    else txt('냥어빵', 80, 52.5, 11, '#a83a3a');
    if (S.caseFull && rt.molds.length) txt('가득!', 82, C.bodyY + 1, 9, '#fff3b0', '#2a2530');
    courageBar(s);
    if (S.zoom) X.drawImage(zoomCv, 0, S.view.top * HD, W * HD, S.view.rows * HD, 0, 0, cv.width, cv.height);
    // 누를 때 번 돈 (지글지글 풍선 위로 살짝 떠올라요)
    if (S.tapNum) {
      const n = S.tapNum; n.t += 1 / 60;
      if (n.t > 0.75 || !rt.molds[n.i]) S.tapNum = null;
      else { const p = moldPos(s, n.i), pop = n.t < 0.08 ? 1.25 : 1; txt(n.text, NG.clamp(p.x + 4.5, 16, W - 16), p.y - 35 - n.t * 7, 9.5 * pop, '#ffe14d', '#2a2530'); }
    }
    for (const o of orders) drawOrder(o);
    // 골목 끝에서 기다리는 하루: 머리 위 "!" (누르면 맞이하기)
    const hw = G.haruWaiting(rt);
    if (hw && !hw.moving && !S.panel && !S.stage) {
      const pulse = 1 + 0.08 * Math.sin(t * 7);
      bubble('하루 왔어요!', hw.x, 110 - Math.abs(Math.sin(t * 4)) * 2, 10 * pulse, '#fff0f3', '#d9556e');
    }
    // 장면 글자는 한 번에 하나만. 얼어붙은 콩이의 응원 풍선이 먼저예요 (큰 글자만 잠깐 덮어요)
    const L = S.line && S.line.t < S.line.life ? S.line : null;
    if (S.line) { S.line.t += 1 / 60; if (!L) S.line = null; }
    const big = !!(L && L.kind === 'big');
    const shy = rt.counter.shy && s.pos.counter === 'kongi' && !S.panel && !S.stage;
    // 고양이 요구 말풍선 (쓰다듬으면 들어줘요). 같은 고양이가 다른 말을 하는 동안엔 잠깐 비켜요
    const wn = rt.want;
    // 콩이가 할 말이 있으면 머리 위 풍선 (누르면 장면). 이때 요구 풍선은 숨어요 (같은 자리로 비켜 겹쳐서)
    const talk = G.kongiTalk(s) && !big && !S.panel && !S.stage && !(NG.STORY && NG.STORY.playing) && !shy;
    if (talk) {
      const a = anchor(s, 'kongi');
      if (a) bubble('할 말이 있대요!', a.x, a.y - Math.abs(Math.sin(t * 4)) * 1.5, 10 * (1 + 0.08 * Math.sin(t * 7)), '#fff0f3', '#d9556e');
    }
    if (wn && !talk && !big && !S.panel && !S.stage && !(NG.STORY && NG.STORY.playing) && !(shy && wn.cat === 'kongi') && !(L && L.cat === wn.cat)) {
      const a = anchor(s, wn.cat);
      if (a) {
        const left = wn.until - rt.t, blink = left < 5 ? 0.55 + 0.45 * Math.abs(Math.sin(t * 6)) : 1; // 사라지기 전엔 깜빡깜빡
        X.globalAlpha = blink;
        bubble(`${D.WANTS[wn.cat].ask}${s.stats.wants ? '' : ' 쓰담쓰담!'}`, a.x, a.y - Math.abs(Math.sin(t * 3)) * 1.2, 10, '#fff7d6', '#b0651c');
        X.globalAlpha = 1;
      }
    }
    if (shy && !big) {
      const pulse = 1 + 0.08 * Math.sin(t * 9);
      bubble('톡! 응원해 주세요', C.catX.counter + 16, 61 - Math.abs(Math.sin(t * 5)) * 1.5, 10 * pulse, '#fff0f3', '#d9556e');
    } else if (L) drawLine(s, rt, L);
    // 몰려오기·신바람은 아래 단추 줄에 시간이 나와요. 장면엔 짧게만 (큰 글자가 뜨면 잠깐 비켜요)
    const vt = S.view.top;
    const nb = typeof document !== 'undefined' && document.getElementById('nextBar');
    if (!big && !(nb && !nb.hidden)) { // "다음" 띠가 있으면 그 뒤에 비치니 안 써요 (아래 단추 줄에 시간이 나와요)
      if (s.fever && s.fever.until > NG.now()) txt('신바람 타임! 굽기 ×2', 80, bandY((11 * dpr) / k), 11, '#ffd25a', '#2a2530');
      else if (s.rush.until > NG.now()) txt(`손님 몰려오는 중 ×${D.RUSH.mul}`, 80, bandY((10 * dpr) / k), 10, '#ffe08a', '#2a2530');
    }
    if (S.preview) txt('입어 보는 중', 80, vt + S.view.rows - 6, 10, '#ffffff', '#c0392b');
  }

  // ── 일 생겼을 때 ─────────────────────────────
  // 장면 글자 한 칸: 중요도(pri)가 같거나 높으면 바꿔 끼우고, 낮으면 버려요
  // 1 동전 · 2 혼잣말 · 3 누른 것에 대한 대답 · 4 큰 글자(신바람·업그레이드·목표)
  function show(o) {
    const cur = S.line;
    if (cur && cur.t < cur.life && cur.pri > o.pri) return false;
    S.line = Object.assign({ t: 0, life: 1.3, rise: 0, size: 10, color: '#fff3b0', pri: 1 }, o);
    return true;
  }
  S.float = (text, x, y, opts) => show(Object.assign({ kind: 'float', text, x, y, rise: 14 }, opts || {}));
  S.say = (cat, text, sec, pri) => show({ kind: 'say', cat, text, life: sec || 3.2, pri: pri || 2 });
  S.talk = (id, text, sec) => show({ kind: 'cust', id, text, life: sec || 2.8, pri: 3 });
  S.big = (text, color, opts) => show(Object.assign({ kind: 'big', text, color, size: 14, life: 1.6, pri: 4 }, opts || {}));
  S.onEvent = function (s, rt, e) {
    const C = A.CART;
    if (e.type === 'coin') {
      // 응원받은 손님은 더 크게, 분홍으로 (응원 덕에 더 벌었다는 걸 알게)
      if (e.cheered) S.float('응원 +' + NG.fmt(e.amount), NG.clamp(e.x, 24, 136), 108, { color: '#ffb0c8', size: 12, life: 1.6, pri: 3 });
      else S.float('+' + NG.fmt(e.amount), NG.clamp(e.x, 20, 140), 112);
      if (e.regular) S.parts.push({ kind: 'heart', x: e.x - 2, y: 110, vy: -12, t: 0, life: 1.2 });
    }
    if (e.type === 'eat') { S.fx.eatT = 1.6; }
    if (e.type === 'tap') {
      const p = moldPos(s, e.i), tier = D.upLook('paw', s.lv.paw).tier;
      // 동전이 톡 튀어나와요
      for (let j = 0; j < 3; j++) if (S.parts.length < 90) S.parts.push({ kind: 'coin', x: p.x + 3.5, y: p.y - 1, vx: NG.rand(-16, 16), vy: NG.rand(-36, -24), g: 100, t: 0, life: 0.6 });
      if (tier >= 2) for (let j = 0; j < 2; j++) S.parts.push({ kind: 'spark', x: p.x + 4.5 + NG.rand(-3, 3), y: p.y + 2, vx: NG.rand(-12, 12), vy: NG.rand(-18, -8), t: 0, life: 0.4 });
      if (S.zoom && S.zoom.i === e.i && S.zoom.t > 0.12) S.zoom.t = 0.12; else S.zoom = { i: e.i, t: 0, life: 0.85 };
      S.paws.push({ i: e.i, t: 0, life: 0.35, tier }); if (S.paws.length > 6) S.paws.shift();
      S.tapNum = { text: '+' + NG.fmt(e.amount), i: e.i, t: 0 };
    }
    if (e.type === 'bake') {
      const p = moldPos(s, e.i);
      for (let i = 0; i < 2; i++) S.parts.push({ kind: 'spark', x: p.x + 4 + i * 2, y: p.y - 1, vy: -14, vx: (i - 0.5) * 8, t: 0, life: 0.5 });
      // 다 구운 붕어빵이 진열장으로 쏙
      if (S.parts.length < 60) S.parts.push({ kind: 'bread', x0: p.x + 2, y0: p.y - 1, x1: 74 + Math.random() * 16, y1: A.CART.bodyY + 9, x: p.x, y: p.y, t: 0, life: 0.5 });
    }
    if (e.type === 'cheer') {
      const kp = where(s, 'kongi'), kx = A.CART.catX[kp];
      // 얼음이 깨지듯 조각이 튀고, 콩이 위에 크게 "어서 오세요!"와 용기가 얼마나 찼는지
      for (let i = 0; i < 10; i++) S.parts.push({ kind: 'spark', x: kx + 4 + Math.random() * 24, y: 66 + Math.random() * 20, vx: NG.rand(-20, 20), vy: NG.rand(-26, -8), t: 0, life: 0.7 });
      const pg = e.prog;
      S.big(pg ? `어서 오세요! · 용기 ${pg.have - (pg.from || 0)}/${pg.need - (pg.from || 0)}` : '어서 오세요!', '#ffd0da', { size: 13, life: 1.6, stroke: '#7a2a3a' });
      S.fx.hop.kongi = 0.35;
    }
    if (e.type === 'fever') {
      for (let i = 0; i < 24; i++) S.parts.push({ kind: 'heart', x: 20 + Math.random() * 120, y: 70 + Math.random() * 30, vx: NG.rand(-8, 8), vy: NG.rand(-22, -10), t: 0, life: 1.4 });
      S.big('신바람 타임!', '#ffd25a', { size: 16, life: 2.2 });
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
  // newLook: 생김새가 바뀐 단계면 새 이름 ("숯불 화로") → 크게 알려 주고 반짝이를 더 많이
  S.upFx = function (s, id, gain, newLook) {
    if (newLook) S.big(`${newLook}${NG.josa(newLook, '으로', '로')} 바뀌었어요!${gain > 0 ? ' 분당 +' + NG.fmt(gain) : ''}`, '#ffd25a', { stroke: '#3b2418', size: 13, life: 2.4 });
    else S.big(gain > 0 ? `분당 +${NG.fmt(gain)}!` : '좋아졌어요!', '#9be38a', { stroke: '#1f2a1a' });
    const C = A.CART;
    const molds = () => (NG.game ? NG.game.rt.molds.map((m, i) => moldPos(s, i)) : []);
    const spots = { heat: molds, mold: molds, paw: molds, tray: () => [{ x: 72, y: C.bodyY + 4 }, { x: 88, y: C.bodyY + 4 }], sign: () => [{ x: 64, y: 50 }, { x: 88, y: 50 }], dough: () => [{ x: 30, y: C.bodyY + 6 }, { x: 44, y: C.bodyY + 6 }] };
    const n = newLook ? 9 : 3;
    for (const p of (spots[id] || spots.dough)()) for (let i = 0; i < n; i++) S.parts.push({ kind: 'spark', x: p.x + 2 + Math.random() * 6, y: p.y + Math.random() * 4, vx: NG.rand(-6, 6) * (newLook ? 2 : 1), vy: NG.rand(-16, -8) * (newLook ? 1.4 : 1), t: 0, life: newLook ? 1.1 : 0.7 });
  };
  S.pet = function (s, id, msg) {
    S.fx.happy[id] = 1.0; S.fx.hop[id] = 0.35;
    // 하트가 쌓이면 하트 막대로 하트가 날아가요(UI.flyHeart). 안 쌓일 땐 깡충 뛰는 것만
    if (msg && msg.text) S.float(msg.text, 0, 64, { cat: id, color: msg.good ? '#fff3b0' : '#ffd0da', size: 10, life: msg.want ? 2.4 : 1.8, rise: 10, pri: 3 });
    // 요구를 들어주면: 하트가 퐁퐁, 반짝이, 크게 깡충
    if (msg && msg.want) {
      const a = anchor(s, id);
      if (a) for (let i = 0; i < 6; i++) S.parts.push({ kind: i % 2 ? 'spark' : 'heart', x: a.x - 8 + i * 3, y: a.y + 8, vx: (i - 2.5) * 7, vy: NG.rand(-22, -12), t: 0, life: 1.1 });
      S.fx.happy[id] = 2.2; S.fx.hop[id] = 0.5;
    }
  };

  // ── 누른 곳 찾기 ─────────────────────────────
  S.hit = function (s, rt, p) {
    const C = A.CART;
    if (rt.notebook && p.x >= 54 && p.x <= 68 && p.y >= 80 && p.y <= 95) return { kind: 'notebook' };
    let best = null, bd = 1e9;
    rt.molds.forEach((m, i) => {
      const q = moldPos(s, i); const dx = p.x - (q.x + 4.5), dy = p.y - (q.y + 3);
      const d = dx * dx + dy * dy; if (d < bd && Math.abs(dx) < 8 && Math.abs(dy) < 9) { bd = d; best = { kind: 'mold', i }; }
    });
    if (best) return best;
    for (const pos of ['left', 'counter', 'right']) {
      if (!s.pos[pos]) continue;
      if (p.x >= C.catX[pos] + 2 && p.x <= C.catX[pos] + 30 && p.y >= 62 && p.y <= 92) return { kind: 'cat', id: s.pos[pos] };
    }
    for (const id of s.hired) {
      const st = stationAt(id); if (!st) continue;
      const w = 32 * st.sc, h = 30 * st.sc;
      if (p.x >= st.x && p.x <= st.x + w && p.y >= st.y && p.y <= st.y + h) return { kind: 'cat', id };
    }
    for (const c of rt.customers) if (!c.haru && Math.abs(p.x - c.x) < 8 && p.y > 108 && p.y < 148) return { kind: 'cust', c };
    if (p.x >= 64 && p.x <= 100 && p.y >= 96 && p.y <= 115) return { kind: 'case' };
    return null;
  };
})();
