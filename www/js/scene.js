// 가게 장면 그리기: 논리 160×150 칸에 그리되 실제 그림판은 4배(640×600). 배경은 굵은 도트, 고양이·붕어빵은 촘촘한 도트(art-hd.js)
// 글씨는 화면 해상도로 따로 써요
(function () {
  const A = NG.ART, D = NG.DATA, G = NG.G;
  const R = A.R;
  const W = 160, H = 150;
  const S = (NG.SCENE = {
    panel: null, panelK: 0, act: null, stage: null, preview: null, tod: 'night',
    line: null, parts: [], zoom: null, paws: [], tapNum: null, fx: { kongiOff: 0, eatT: 0, happy: {}, haruBang: 0, hop: {}, bow: {}, face: {} },
    view: { top: 0, rows: 150 }, wantRows: 150,
  });
  const HD = A.HD;
  // 긴 휴대폰 화면 (2026-12-09 서랍 화면): 장면 위로 TOPX줄(벽·하늘), 아래로 BOTX줄(길)을 이어 그려 화면 끝까지 채워요
  // 논리 좌표는 그대로 (위는 y<0, 아래는 y>150). 아래 띠·서랍이 늘린 길 위에 얹혀요
  const TOPX = 40, BOTX = 90, FULL = H + TOPX + BOTX;
  S.EXT = { top: TOPX, bot: BOTX };
  const low = A.canvas(W * HD, FULL * HD);
  const L = low.getContext('2d');
  L.imageSmoothingEnabled = false;
  L.setTransform(HD, 0, 0, HD, 0, TOPX * HD);
  // 지글지글 풍선은 따로 그려서 글자(용기 막대) 위에 얹어요
  const zoomCv = A.canvas(W * HD, FULL * HD), ZL = zoomCv.getContext('2d');
  ZL.setTransform(HD, 0, 0, HD, 0, TOPX * HD); ZL.imageSmoothingEnabled = false;
  const q4 = (v) => Math.round(v * HD) / HD; // 촘촘한 칸에 맞추기
  const LIFT = 5; // 고양이를 올려서 얼굴과 앞치마 윗부분까지 보이게 (앞발은 틀 위)
  // 이야기 속 무대(S.stage)가 있으면 그 자리 배치를 써요
  const posOf = (s) => (S.stage && S.stage.pos) || s.pos;
  const mochiAsleep = (rt) => rt.cats.mochi.asleep || !!(S.stage && S.stage.mochiSleep);
  const where = (s, id) => { const P = posOf(s); return Object.keys(P).find((p) => P[p] === id); };
  // ── 손맛 효과 (2026-12-10, 게임 필): 멈칫(히트 스톱) · 화면 흔들림 · 틀 눌림 · 손님 통통 ──
  // 멈칫·흔들림은 큰일에만 (우다다 중에 계속 흔들리면 멀미 나요). 기기에서 '동작 줄이기'를 켰으면 멈칫·흔들림은 안 해요
  const calm = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const J = (S.juice = { stop: 0, shT: 0, shDur: 0, shAmp: 0, press: {}, cust: {} });
  S.hitStop = (sec) => { if (!calm()) J.stop = Math.min(0.15, Math.max(J.stop, sec)); };
  // amp: 논리 칸 (1 = 장면 한 칸). 지금 흔들림보다 약하면 무시
  S.shake = (amp, sec) => { if (calm()) return; const cur = J.shDur > 0 ? J.shAmp * (J.shT / J.shDur) : 0; if (amp < cur) return; J.shAmp = amp; J.shT = J.shDur = sec || 0.25; };
  // 멈칫 동안엔 게임 시간이 안 흘러요 (main.js가 매 순간 물어봐요)
  S.stopDt = (dt) => { if (J.stop > 0) { J.stop -= dt; return 0; } return dt; };
  const PRESS = 0.16, CHOP = 0.3;
  S.pressMold = (i) => { J.press[i] = PRESS; };
  S.custHop = (id) => { if (id !== undefined) J.cust[id] = CHOP; };
  // 동그란 파동 (r: 퍼지는 크기, 기본 9칸)
  const wave = (x, y, c, life, r, delay) => { if (S.parts.length < 190) S.parts.push({ kind: 'ring', x, y, c, t: -(delay || 0), life, r }); };
  let cv = null, X = null, dpr = 1, k = 1;

  S.init = function (canvas) { cv = canvas; X = cv.getContext('2d'); S.resize(); };
  // 휴대폰 화면이 짧으면 하늘(위)부터 잘라서 아래 목록 자리를 넓혀요. 이야기 화면에선 언제나 전체
  // rows: 장면에 보일 줄 수, bot: 아래 띠가 덮는 줄 수 (그만큼 길을 아래로 늘려 장면이 띠 위에 다 보이게)
  S.setView = function (rows, bot) { S.wantRows = NG.clamp(Math.round(rows), 100, FULL); S.wantBot = NG.clamp(Math.round(bot || 0), 0, BOTX); S.resize(); };
  S.resize = function () {
    if (!cv) return;
    const inShop = !!cv.closest('#stage');
    let rows = inShop ? S.wantRows : H, top;
    const need = H + (inShop ? S.wantBot || 0 : 0); // 가게 장면 + 아래 띠가 덮는 길
    if (rows >= need) top = -Math.min(TOPX, rows - need); // 남으면 위로 벽·하늘을 늘려요
    else top = Math.min(48, need - rows); // 모자라면 위(하늘·천막)부터 48줄까지 잘라요
    rows = Math.min(rows, H + BOTX - top);
    S.view = { top, rows };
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
  const STATION = { latte: { win: 'left', sc: 0.5 }, kkamang: { win: 'right', sc: 0.44 }, nabi: { x: 143.5, y: 89, sc: 0.52 }, danchu: { x: 49, y: 128.5, sc: 0.55 },
    // 1장 뒤: 보리는 왼쪽 길(배달 가방), 호두는 왼쪽 나무 상자 위(초코 붓), 별이는 왼쪽 창 아래 선반(하늘 보기)
    bori: { x: 30, y: 126, sc: 0.55, legs: 1 }, hodu: { x: 22, y: 99.5, sc: 0.5, legs: 1 }, byeol: { x: 1.5, y: 67.5, sc: 0.42 } };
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
  const shopOf = (s) => (S.fx.reveal && !S.fx.reveal.done ? S.fx.reveal.from : S.preview && S.preview.shop !== undefined ? S.preview.shop : s.shop || 0);
  // 가게를 넓힐 때 연출 (끝나면 풀려요)
  S.revealStage = (from, name) => new Promise((res) => { S.fx.reveal = { from, name, t: 0, res }; });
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
    // 코믹 표정 (2026-12-09): 외침 > <, 어질어질, 으쓱, 윙크. 수줍은 콩이는 외칠 때도 질끈 감아요
    const fc = S.fx.face[id];
    if (fc && fc.t > 0) return fc.look === 'yell' && id === 'kongi' && (s.courage.lv || 0) < 3 ? 'tight' : fc.look;
    if (S.fx.happy[id] > 0) return id === 'latte' ? 'wink' : 'happy';
    if (s.fever && s.fever.until > NG.now() && !(id === 'kongi' && (S.act || S.hold || rt.cats.kongi.mood) === 'hide')) return 'happy';
    if (id === 'mochi' && mochiAsleep(rt)) return 'blink';
    if (id === 'cheese' && S.fx.eatT > 0) return 'tongue'; // 몰래 냠, 혀 날름
    if (id === 'latte' && (t % 11) < 0.5) return 'wink'; // 가끔 찡긋
    if (id === 'kongi' && G.has(s, 'mirror') && !(S.act || S.hold || rt.cats.kongi.mood) && (t % 9) < 0.7) return 'happy'; // 거울 보고 웃는 연습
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

  // 땀방울: 머리 옆에서 주르륵 흘러내리고 다시 (만화처럼 파란 물방울)
  function drawSweat(L, x, y, t) {
    const k = (t * 1.4) % 1, yy = q4(y + k * 2.5);
    L.globalAlpha = k > 0.8 ? (1 - k) * 5 : 1;
    R(L, x + 0.5, yy, 0.5, 0.5, '#4a6a8a'); R(L, x + 0.25, yy + 0.5, 1, 0.75, '#4a6a8a'); R(L, x, yy + 1.25, 1.5, 1.25, '#4a6a8a'); R(L, x + 0.25, yy + 2.5, 1, 0.5, '#4a6a8a');
    R(L, x + 0.5, yy + 0.5, 0.5, 0.75, '#a8daf7'); R(L, x + 0.25, yy + 1.25, 1, 1.25, '#a8daf7'); R(L, x + 0.25, yy + 1.25, 0.5, 0.5, '#ffffff');
    L.globalAlpha = 1;
  }
  // ── 하루 생일 달력 (2026-12-10): 리어카 왼쪽 벽. 날이 바뀌고 처음 보면 콩이가 오늘 칸에 X ──
  const CAL = { x: 3, y: 70, w: 13, h: 14.5 };
  function drawCalendar(s, t, dt) {
    S.calBox = null;
    if (!s.story.prologue || s.story.chapterDone || S.stage) return;
    const day = G.storyDay(s), left = G.daysLeft(s);
    const busy = (NG.STORY && NG.STORY.playing) || (NG.UI && NG.UI.modalOpen && NG.UI.modalOpen());
    if ((s.story.calDay || 0) < day && !busy) {
      const first = !s.story.calDay && day <= 1;
      s.story.calDay = day;
      if (!first) { S.fx.calT = 0; S.fx.calSay = false; }
    }
    let newX = 0, bump = 0;
    if (S.fx.calT !== undefined) {
      S.fx.calT += dt;
      const c = S.fx.calT;
      newX = NG.clamp((c - 0.35) / 0.7, 0, 1);
      bump = c < 0.35 ? c / 0.35 : c < 1.6 ? 1 : Math.max(0, 1 - (c - 1.6) / 0.4);
      if (c > 1.05 && !S.fx.calSay) {
        S.fx.calSay = true;
        const who = where(s, 'kongi') ? 'kongi' : null;
        const line = left > 0 ? `(하루 생일까지 ${left}일…!)` : left === 0 ? '(오늘이 하루 생일이야!)' : '(늦었지만… 꼭 줄 거야.)';
        if (who) S.say(who, line, 3, 3);
        wave(CAL.x + CAL.w / 2, CAL.y + CAL.h / 2, '#f07a6a', 0.45, 10);
      }
      if (c > 2.2) S.fx.calT = undefined;
    }
    const done = Math.min(20, day - 1) - (newX < 1 && S.fx.calT !== undefined ? 1 : 0);
    const sc = 1 + 0.35 * bump, cx = CAL.x + CAL.w / 2, cy = CAL.y + CAL.h / 2;
    L.save(); L.translate(cx, cy); L.scale(sc, sc); L.translate(-cx, -cy);
    R(L, cx - 0.25, CAL.y - 2, 0.5, 2, '#8a8296'); // 못
    A.calendar(L, CAL.x, CAL.y, CAL.w, CAL.h, { done, today: day - 1 <= 19 ? day - 1 : -1, ring: 1, newX: S.fx.calT !== undefined ? newX : 0, late: left < 0 });
    L.restore();
    S.calBox = { x: cx, y: CAL.y + CAL.h * sc / 2 + CAL.h / 2 + 2.8, text: left > 0 ? `D-${left}` : left === 0 ? '오늘 생일!' : '늦은 선물', hot: left <= 3 };
  }
  // 하루가 오면 자전거에 덮는 천 (k = 덮인 정도 0~1, 위에서 툭 떨어져요)
  function drawCover(x, k) {
    const dy = (1 - k) * -14;
    x.save(); x.globalAlpha = Math.min(1, k * 1.6); x.translate(0, dy);
    const pts = [[-3, 147.5], [-0.5, 134], [5, 129], [12, 131], [18.5, 127.5], [23, 130], [25.5, 136], [25, 147.5]]; // 뒷바퀴 반쪽은 보여요 (천 밑에 자전거가 있다는 게 보이게)
    x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath();
    x.fillStyle = '#7d6e8f'; x.fill(); x.strokeStyle = '#2a2530'; x.lineWidth = 0.5; x.stroke();
    x.strokeStyle = '#958aa6'; x.lineWidth = 0.5;
    for (const [a, b, c, d] of [[5, 130, 3, 146], [12, 132, 11, 146], [18.5, 128.5, 20, 146]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }
    x.fillStyle = '#5e536e'; x.fillRect(-2.5, 145.5, 27, 2);
    x.restore();
  }
  S.frame = function (s, rt, t, dt) {
    if (!X) return;
    if (S.panel) { L.clearRect(0, -TOPX, W, FULL); A.PANELS[S.panel](L, t, S.panelK); present(null, t); return; }
    const C = A.CART;
    if (J.shT > 0) J.shT = Math.max(0, J.shT - dt);
    const key = bgKey(s);
    const bg = A.cached('bg:' + key, W * HD, H * HD, (x) => { x.setTransform(HD, 0, 0, HD, 0, 0); drawBg(x, s); });
    L.drawImage(bg, 0, 0, W, H);
    if (S.view.top < 0 || S.view.top + S.view.rows > H) extendBg(bg);
    // 등불 빛
    if (S.tod !== 'day') for (const [rad, a] of [[30, 0.03], [20, 0.045], [12, 0.06]]) { L.fillStyle = `rgba(255,196,120,${a})`; for (let y = -rad; y <= rad; y++) { const w = Math.floor(Math.sqrt(rad * rad - y * y)); L.fillRect(80 - w, 70 + y, w * 2 + 1, 1); } }
    const th = theme(s);
    const decor = s.decor;
    const sign = (S.preview && S.preview.sign !== undefined) ? S.preview.sign : s.cos.equip.sign;
    const st = { night: S.tod !== 'day', decor, theme: th, goldsign: sign === 'goldsign', menus: s.menus, noMenu: true, shop: shopOf(s), signTier: lookT(s, 'sign') };
    A.drawCartBack(L, st, t);
    // 꾸미기 세트 아이템 (art-decor.js): 천막 아래·벽에 거는 것
    const dctx = { t, kx: A.CART.catX[where(s, 'kongi') || 'left'], night: S.tod !== 'day', hired: s.hired, flip: Math.floor(t / 3) % 2 === 1, page: S.fx.pageT > 0 ? 1 - S.fx.pageT / 0.6 : 0 };
    if (S.fx.pageT > 0) S.fx.pageT -= dt;
    drawFlags(L, s, t);
    A.drawDecoSet(L, decor, 'back', dctx);
    if (stationOn(s)) drawStations(s, rt, t, 'back');
    drawCalendar(s, t, dt);

    // 고양이
    const tgt = { hide: 13, peek: 7, up: -2, normal: 0, fluster: 1.5, shy: 1, sad: 1 };
    const kMood = S.act || S.hold || rt.cats.kongi.mood || 'normal';
    S.fx.kongiOff = NG.lerp(S.fx.kongiOff, tgt[kMood] ?? 0, Math.min(1, dt * 10));
    for (const f in S.fx.happy) if (S.fx.happy[f] > 0) S.fx.happy[f] -= dt;
    for (const f in S.fx.hop) if (S.fx.hop[f] > 0) S.fx.hop[f] -= dt;
    const fever = !S.panel && s.fever && s.fever.until > NG.now();
    if (S.fx.eatT > 0) S.fx.eatT -= dt;
    const PS = posOf(s), asleep = mochiAsleep(rt), solo = !PS.left && !PS.right;
    // 막혔을 때 땀방울 (2026-12-09): 붕어빵이 모자라 손님이 기다리면 굽는 고양이가, 줄이 길게 밀리면 주문대 고양이가
    const front = rt.counter && rt.counter.cust;
    const starve = !!(front && !front.haru && rt.counter.phase === 'serve' && G.availFor(s, front) <= 0);
    S.fx.starveT = starve ? (S.fx.starveT || 0) + dt : 0;
    const qn = rt.customers.filter((c) => !c.haru && c.state === 'queue').length;
    const busy = !starve && qn >= 3 && s.tray > 0;
    const nowS = t0(), run = S.tapRun, tapping = run && nowS - run.last < 1.3, hardTap = tapping && nowS - run.start > 3;
    for (const f in S.fx.bow) if (S.fx.bow[f] > 0) S.fx.bow[f] -= dt;
    for (const f in S.fx.face) if (S.fx.face[f].t > 0) S.fx.face[f].t -= dt;
    const BK = G.bakers({ pos: PS });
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
      // 손님에게 봉투를 건네고 꾸벅 (고개가 살짝 내려갔다 올라와요)
      if (S.fx.bow[id] > 0) off += q4(Math.sin((1 - S.fx.bow[id] / 0.45) * Math.PI) * 1.5);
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
      const isBaker = (pos !== 'counter' || solo) && !(id === 'mochi' && asleep);
      if (isBaker) {
        // 굽는 동작 (2026-12-09): 그 고양이 틀이 익는 정도에 맞춰 반죽 붓기 → 뒤집기 → 꺼내기. 누르는 동안엔 빠르고 크게
        const frozen = id === 'kongi' && (kMood === 'fluster' || kMood === 'shy' || kMood === 'hide');
        let mi = -1; rt.molds.forEach((m, i) => { if (BK[i % BK.length] === pos && (mi < 0 || m.p < rt.molds[mi].p)) mi = i; });
        const q = mi >= 0 ? NG.clamp(rt.molds[mi].p, 0, 1) : 0.3, mine = tapping && run.seat === pos;
        let la = 0, ra = 0; // 앞발이 들린 높이
        if (frozen) { la = ra = 0; }
        else if (mine) { const ph = Math.floor(t * 12) % 2; la = ph ? 2.5 : 0; ra = ph ? 0 : 2.5; }
        else if (q < 0.12) { la = 3 + Math.sin(t * 9) * 0.5; ra = 0; if (mi >= 0 && Math.random() < dt * 5) { const mp = moldPos(s, mi); S.parts.push({ kind: 'spark', c: '#fff6e0', x: mp.x + 3 + Math.random() * 3, y: mp.y - 1, vx: 0, vy: 6, t: 0, life: 0.25 }); } } // 반죽을 주르륵
        else if (q > 0.45 && q < 0.55) { la = ra = 2.5; } // 틀을 휙 뒤집어요
        else if (q >= 0.92) { la = 0; ra = 2 + Math.sin(t * 6) * 0.5; } // 다 익었나 집어 봐요
        else { const sp = id === 'mochi' ? 5 : id === 'kongi' ? 2.5 : 3.5, ph = Math.floor(t * sp * 0.6) % 2; la = ph ? 1.25 : 0; ra = ph ? 0 : 1.25; }
        A.put(L, A.paw(id), C.catX[pos] + 6, 86 - q4(la)); A.put(L, A.paw(id), C.catX[pos] + 20, 86 - q4(ra));
        if (!mine && q > 0.45 && q < 0.55 && mi >= 0 && !(S.fx.flip || {})[mi]) { (S.fx.flip = S.fx.flip || {})[mi] = 1; const mp = moldPos(s, mi); for (let k = 0; k < 3; k++) S.parts.push({ kind: 'spark', x: mp.x + 4.5, y: mp.y - 1, vx: NG.rand(-10, 10), vy: NG.rand(-16, -8), t: 0, life: 0.35 }); }
        if (q < 0.4 && mi >= 0 && S.fx.flip) S.fx.flip[mi] = 0;
      }
      // 땀방울: 손님을 기다리게 한 지 1.2초가 넘으면 굽는 고양이, 줄이 밀리면 주문대 고양이, 오래 우다다하면 누른 고양이
      const sweat = (isBaker && S.fx.starveT > 1.2) || (pos === 'counter' && busy) || (hardTap && run.seat === pos);
      if (sweat && !S.stage) drawSweat(L, C.catX[pos] + 25.5, y + A.CAT_TOP + 1, t + (pos === 'left' ? 0.4 : pos === 'right' ? 0.8 : 0));
      if (id === 'mochi' && asleep) { // 잠든 모찌 앞발 끝이 파래요 (비밀)
        A.put(L, A.paw('mochi'), C.catX[pos] + 9, 87);
        L.fillStyle = '#6f9ee8'; L.fillRect(C.catX[pos] + 9.75, 89.25, 1.25, 1); L.fillRect(C.catX[pos] + 11.5, 89.5, 1, 0.75);
      }
      if (id === 'cheese' && S.fx.eatT > 0) A.put(L, A.mini('golden'), C.catX[pos] + 12.5, C.catY + 10);
    }
    A.drawCartFront(L, st, t);
    // 메뉴판은 왼쪽, 가운데는 진열장
    drawMenuBoard(L, s);
    if (plateOn(s)) drawPlate(L, s, t);
    drawCase(L, s, rt, t);
    // 반죽 그릇 (반죽 레벨마다 생김새: 나무 주걱 → 항아리 → 전동 반죽기 → 황금 반죽기)
    drawDough(L, lookT(s, 'dough'), t);
    // 붕어빵 틀 (틀 생김새: 무쇠 → 구리 → 황금) · 불꽃 (화로 생김새: 연탄 → 숯불 → 무쇠 → 푸른 불꽃 → 용암)
    const heatN = 1 + Math.min(3, Math.floor(s.lv.heat / 5));
    const moldTier = lookT(s, 'mold'), heatTier = lookT(s, 'heat');
    rt.molds.forEach((m, i) => {
      const p = moldPos(s, i);
      // 무쇠 붕어빵 틀: 반죽(하양) → 노릇 → 황금색으로 익어요
      const q = NG.clamp(m.p, 0, 1);
      const stage = q < 0.3 ? 1 : q < 0.6 ? 2 : q < 0.92 ? 3 : 4;
      // 틀 뒤에서 타오르는 불 (화로 생김새마다 색·크기, 높은 단계는 틀을 감싸요)
      drawFire(L, p.x, p.y, heatTier, heatN, t, dt, i, fever);
      L.fillStyle = 'rgba(10,8,14,.45)'; L.fillRect(p.x + 0.5, p.y + 6.5, 8.5, 1);
      // 누르면 틀이 납작 눌렸다가 → 길쭉 튀어 오르고 → 제자리 (밑동은 그대로)
      const pr = J.press[i] || 0;
      if (pr > 0) {
        J.press[i] = pr - dt;
        const kq = 1 - pr / PRESS, w = Math.sin(kq * Math.PI * 2) * (1 - kq);
        L.save(); L.translate(p.x + 4.5, p.y + 7); L.scale(1 + 0.22 * w, 1 - 0.3 * w); A.put(L, A.mold(stage, moldTier), -4.5, -7); L.restore();
      } else A.put(L, A.mold(stage, moldTier), p.x, p.y);
      if (moldTier === 2 && Math.floor(t * 2 + i) % 7 === 0) { L.fillStyle = '#ffffff'; L.fillRect(p.x + 1 + ((t * 9 + i * 3) % 7), p.y + 1, 0.5, 0.5); }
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
    A.drawDecoSet(L, decor, 'mid', dctx);
    if (G.has(s, 'plate')) A.plate(L, 98, 86);
    // 행운의 복고양이 (상점): 주문대 오른쪽 끝에서 손을 흔들고, 가끔 금빛 반짝
    if (s.iap.lucky) {
      // 주문대 고양이와 오른쪽 고양이 사이 빈칸 (쟁반이 거기 있으면 주문대 오른쪽 끝)
      const lx = !G.has(s, 'plate') ? 96.5 : G.has(s, 'pot') ? 141.25 : 138, ly = C.counterY - 11.75;
      A.put(L, A.lucky(Math.floor(t * 2.2) % 2 === 0), lx, ly);
      const k = Math.floor(t * 3) % 9;
      if (k < 2) { R(L, lx + (k ? 1 : 7.5), ly + (k ? 3 : 1), 0.75, 0.75, '#fff3b0'); R(L, lx + (k ? 0.75 : 7.25), ly + (k ? 3.25 : 1.25), 1.25, 0.25, '#ffe9a0'); }
    }
    if (G.has(s, 'cushion') && where(s, 'mochi')) { const mp = where(s, 'mochi'); R(L, C.catX[mp] + 25, C.counterY - 3, 6, 3, '#f19aa8'); R(L, C.catX[mp] + 25, C.counterY - 3, 6, 1, '#f6b9c2'); R(L, C.catX[mp] + 30, C.counterY, 1, 2, '#f2c94c'); }
    if (rt.notebook) {
      R(L, 58, 86, 6, 5, '#7a4a2c'); R(L, 59, 87, 4, 3, '#f3e6cf'); R(L, 61, 87, 1, 3, '#a8673d');
      if (Math.floor(t * 3) % 2) { R(L, 57, 84, 1, 1, '#fff6d6'); R(L, 65, 85, 1, 1, '#fff6d6'); }
    }
    if (G.has(s, 'stove')) A.stove(L, 2, 100, t);
    if (th === 'xmas') A.tree(L, 152, 112, t);
    // 리어카 옆 빨간 자전거: 부품을 살 때마다 조립돼요 (1장 뒤엔 리본 단 하루 자전거)
    if (!S.panel) {
      if (s.story.chapterDone) A.bike(L, -1, 142);
      else {
        A.bikeBuildAt(L, s.bike || 0, -2, 126);
        // 하루가 골목에 보이면 콩이가 자전거에 천을 덮어요 (들키면 안 되는 선물, 2026-12-10)
        const hide = rt.customers.some((c) => c.haru) || !!(S.stage && S.stage.cust && S.stage.cust.type === 'haru');
        S.fx.cover = NG.clamp((S.fx.cover || 0) + (hide ? dt * 5 : -dt * 2.5), 0, 1);
        if ((s.bike || 0) > 0 && S.fx.cover > 0.01) drawCover(L, S.fx.cover);
      }
    }
    if (stationOn(s)) drawStations(s, rt, t, 'front');

    A.drawDecoSet(L, decor, 'ground', dctx); // 길에 놓는 것 (손님 뒤)
    if (!S.stage) decoLife(s, t, dt, rt);
    // 손님 (뒤에 선 사람부터)
    orders = [];
    const cs = (S.stage && S.stage.actors ? [] : rt.customers).slice().sort((a, b) => (a.state === 'wait') - (b.state === 'wait') || b.x - a.x); // 기다리는 하루는 맨 앞에 보이게
    for (const c of cs) {
      const f = c.moving || c.state === 'leave' || c.state === 'sad' ? (Math.floor(c.walkPhase) % 2) + 1 : 0;
      const img = A.cust(c.haru ? 'haru' : c.type, f);
      // 붕어빵을 받으면 손님이 통통 (기뻐서 살짝 뛰어요)
      const ch = J.cust[c.id] || 0;
      if (ch > 0) { J.cust[c.id] = ch - dt; if (J.cust[c.id] <= 0) delete J.cust[c.id]; }
      const bob = (f === 1 ? -1 : 0) - (ch > 0 ? q4(Math.sin((1 - ch / CHOP) * Math.PI) * 2.5) : 0);
      L.save();
      if (c.state === 'leave' || c.state === 'sad') { /* 나가는 방향 그대로 */ }
      A.put(L, img, q4(c.x - 15), 146 - 35 + bob);
      L.restore();
      if (c.state === 'sad') { R(L, Math.round(c.x) + 5, 112, 2, 3, '#7ec8e3'); }
      if (c.rush && c.moving && c.state === 'walk') { const ph = Math.floor(t * 12) % 2; for (let k = 0; k < 3; k++) R(L, q4(c.x + 9 + k * 1.5 + ph), 122 + k * 6, 3 - k * 0.5, 0.5, '#ffffffaa'); }
      // 주문 말풍선 (맨 앞 손님)
      const atCounter = G.counters(rt).some((k) => k.cust === c && k.phase !== 'story') && c.state !== 'leave';
      if (atCounter) orderBubble(c.x, c.menu, c.spWant && !c.sp);
      // 특제 손님: 머리 위에 금별 ★ (주문대에선 "특제 주세요!" 말풍선이 대신)
      if (c.spWant && !c.sp && c.state !== 'leave' && c.state !== 'sad') {
        if (!atCounter) A.put(L, A.goldStar(), q4(c.x - 4.7), q4(103 + bob + Math.sin(t * 5 + c.id) * 0.75), 1.5);
        if (Math.random() < dt * 2) S.parts.push({ kind: 'star', x: c.x + NG.rand(-7, 7), y: 112 + NG.rand(0, 20), t: 0, life: 0.5 });
      }
    }
    if (!S.stage) drawCrowd(s, rt, t, dt);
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
    drawActors(t, dt);
    // 하루가 오면 콩이 머리 위 느낌표
    if (S.fx.haruBang > 0) {
      S.fx.haruBang -= dt;
      const kp = where(s, 'kongi');
      A.grid(L, ['.o.', 'owo', 'owo', 'owo', '.o.', 'owo', '.o.'], C.catX[kp] + 15, 60 + Math.round(S.fx.kongiOff), { o: '#2a2530', w: '#ffffff' });
    }
    // 틀을 누르면: 앞발 도장 + 지글지글 굽는 붕어빵을 잠깐 크게
    drawPaws(L, s, dt);
    ZL.clearRect(0, -TOPX, W, FULL);
    drawZoom(ZL, s, rt, t, dt);
    // 가게 넓히기: 옛 가게에 공사 먼지가 피어오르다 → 번쩍 → 새 가게 + 색종이, 고양이들 폴짝
    const rv = S.fx.reveal;
    if (rv) {
      rv.t += dt;
      if (!rv.done && Math.random() < dt * 45) S.parts.push({ kind: 'dust', x: 14 + Math.random() * 132, y: 58 + Math.random() * 62, vx: NG.rand(-8, 8), vy: NG.rand(-10, -3), t: 0, life: NG.rand(0.6, 1.1) });
      if (!rv.done && rv.t > 1.4) {
        rv.done = true; S.fx.flash = 0.55; S.hitStop(0.1); S.shake(3, 0.5);
        S.big(`${rv.name} 완성!`, '#ffd25a', { stroke: '#3b2418', size: 15, life: 2.4 });
        for (const id of s.hired) S.fx.hop[id] = 0.35;
        for (let i = 0; i < 80; i++) S.parts.push({ kind: 'conf', c: ['#ff6b8a', '#ffd25a', '#7ec8e3', '#a8e07a', '#ffffff'][i % 5], x: 10 + Math.random() * 140, y: 40 + Math.random() * 25, vx: NG.rand(-16, 16), vy: NG.rand(-32, -8), g: 42, t: 0, life: NG.rand(1.3, 2.1) });
      }
      if (rv.t > 3.2) { S.fx.reveal = null; if (rv.res) rv.res(); }
    }
    // 창구가 둘이 되면 (가게 넓히기 이야기가 끝난 뒤) 한 번 알려 줘요
    if (!S.fx.reveal && !S.stage && !S.panel && !(NG.STORY && NG.STORY.playing) && G.lanes(s) > 1 && !s.tut.lane2) {
      {
        { s.tut.lane2 = 1; S.big('창구가 두 개! 양손으로 우다다', '#ffd25a', { stroke: '#3b2418', size: 13, life: 3 }); for (const [cx, cw] of casesOf(s)) for (let i = 0; i < 10; i++) S.parts.push({ kind: 'spark', x: cx + Math.random() * cw, y: A.CART.bodyY + 4 + Math.random() * 12, vy: -16, vx: NG.rand(-8, 8), t: 0, life: 0.9 }); }
      }
    }
    // 찾은 조합은 장면에 늘 보여요 (산 게 눈에 남게)
    if (!S.stage) comboFx(s, rt, t, dt);
    // 입자
    for (const p of S.parts) {
      if (p.g) p.vy += p.g * dt;
      p.t += dt; p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt;
      const a = 1 - p.t / p.life;
      if (p.kind === 'heart') { L.globalAlpha = Math.max(0, a); A.heart(L, q4(p.x), q4(p.y)); L.globalAlpha = 1; }
      else if (p.kind === 'z') { L.globalAlpha = Math.max(0, a); A.grid(L, ['ooo', '..o', '.o.', 'ooo'], Math.round(p.x), Math.round(p.y), { o: '#e9eef5' }); L.globalAlpha = 1; }
      else if (p.kind === 'spark') { if (p.c) { L.globalAlpha = Math.max(0, a); R(L, p.x, p.y, 1, 1, p.c); L.globalAlpha = 1; } else R(L, p.x, p.y, 1, 1, `rgba(255,240,180,${Math.max(0, a)})`); }
      else if (p.kind === 'puff') { const al = Math.max(0, a) * 0.9, gr = 1 + p.t * 1.2; L.fillStyle = `rgba(255,255,255,${al})`; L.fillRect(q4(p.x - gr / 2), q4(p.y), q4(gr * 1.5), 1); L.fillRect(q4(p.x - gr / 4), q4(p.y - 0.75), q4(gr), 0.75); }
      else if (p.kind === 'note') { L.globalAlpha = Math.max(0, a); const nt = ['..oo', '..o.', '..o.', 'ooo.', 'oo..'], nx = Math.round(p.x), ny = Math.round(p.y); if (p.c) for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) A.grid(L, nt, nx + ox, ny + oy, { o: '#5a3a2a' }); A.grid(L, nt, nx, ny, { o: p.c || '#fff3b0' }); L.globalAlpha = 1; }
      else if (p.kind === 'dust') { const al = Math.max(0, a) * 0.95, gr = 3.5 + p.t * 7; L.fillStyle = `rgba(232,222,200,${al})`; L.fillRect(q4(p.x - gr / 2), q4(p.y - gr / 3), q4(gr), q4(gr * 0.66)); }
      else if (p.kind === 'conf') { L.globalAlpha = Math.max(0, Math.min(1, a * 2)); R(L, q4(p.x), q4(p.y), Math.sin(p.t * 12 + p.x) > 0 ? 1.25 : 0.5, 0.75, p.c); L.globalAlpha = 1; }
      else if (p.kind === 'coin') { const cc = Array.isArray(p.c) ? p.c[(p.x * 7 | 0) % p.c.length] : p.c || '#f2c94c'; R(L, p.x, p.y, 2, 2, cc); R(L, p.x, p.y, 1, 1, '#fff3b0'); }
      else if (p.kind === 'ring') { if (p.t >= 0) { const r = 2 + (p.t / p.life) * (p.r || 9); L.globalAlpha = Math.max(0, a); L.fillStyle = p.c; for (let k2 = 0; k2 < 20; k2++) { const an = k2 / 20 * Math.PI * 2; L.fillRect(q4(p.x + Math.cos(an) * r), q4(p.y + Math.sin(an) * r * 0.7), 0.75, 0.75); } L.globalAlpha = 1; } }
      else if (p.kind === 'bolt' || p.kind === 'shoot') {
        const n = p.kind === 'bolt' ? 6 : 1; let px = p.x0, py = p.y0;
        L.globalAlpha = Math.max(0, a);
        for (let k2 = 1; k2 <= n; k2++) {
          const f = k2 / n, nx = NG.lerp(p.x0, p.x1, f) + (k2 < n ? NG.rand(-2.5, 2.5) : 0), ny = NG.lerp(p.y0, p.y1, f);
          const steps = Math.ceil(Math.hypot(nx - px, ny - py) * 2);
          for (let q = 0; q <= steps; q++) { const lx = NG.lerp(px, nx, q / steps), ly = NG.lerp(py, ny, q / steps); if (p.kind === 'bolt') { R(L, q4(lx - 0.5), q4(ly), 1.25, 0.5, '#fff7b0'); R(L, q4(lx - 0.25), q4(ly), 0.5, 0.5, '#ffffff'); } else { const tl = q / steps; if (tl > 1 - p.t / p.life - 0.4 && tl < 1 - p.t / p.life + 0.1) R(L, q4(lx), q4(ly), 0.75, 0.75, tl > 0.9 - p.t / p.life ? '#ffffff' : '#bfe8ff'); } }
          px = nx; py = ny;
        }
        L.globalAlpha = 1;
      }
      else if (p.kind === 'star') { L.globalAlpha = Math.max(0, a); R(L, q4(p.x - 0.75), q4(p.y), 2, 0.5, '#fff3b0'); R(L, q4(p.x), q4(p.y - 0.75), 0.5, 2, '#fff3b0'); R(L, q4(p.x), q4(p.y), 0.5, 0.5, '#ffffff'); L.globalAlpha = 1; }
      else if (p.kind === 'bread') {
        const k2 = NG.clamp((p.t - (p.delay || 0)) / (p.life - (p.delay || 0)), 0, 1); if (p.t < (p.delay || 0)) continue;
        const bx = NG.lerp(p.x0, p.x1, k2), by = NG.lerp(p.y0, p.y1, k2) - Math.sin(k2 * Math.PI) * (p.arc || 8);
        if (p.sp) { A.put(L, A.special(p.sp), q4(bx - 2.5), q4(by - 2.5), 0.6); if (Math.random() < 0.5) S.parts.push({ kind: 'star', x: bx + Math.random() * 7, y: by + Math.random() * 4, t: 0, life: 0.35 }); }
        else A.put(L, A.mini('golden'), q4(bx), q4(by));
      }
      else if (p.kind === 'spsold') {
        const k2 = p.t / p.life, sc = k2 < 0.2 ? 0.5 + k2 * 3.5 : 1.2, a2 = k2 > 0.7 ? (1 - k2) / 0.3 : 1;
        L.globalAlpha = Math.max(0, a2);
        const img = A.special(p.tier); A.put(L, img, q4(p.x - 10 * sc * 0.8), q4(p.y - 14 - k2 * 10 - 7 * sc * 0.8), sc * 0.8);
        L.globalAlpha = 1;
        if (Math.random() < 0.6) S.parts.push({ kind: 'star', x: p.x + NG.rand(-9, 9), y: p.y - 18 - k2 * 10 + NG.rand(-5, 5), t: 0, life: 0.4 });
      }
      else if (p.kind === 'bag') {
        // 손님에게 건네는 종이봉투
        const k2 = NG.clamp(p.t / p.life, 0, 1), bx = NG.lerp(p.x0, p.x1, k2), by = NG.lerp(p.y0, p.y1, k2) - Math.sin(k2 * Math.PI) * 10;
        R(L, q4(bx - 2), q4(by - 2.5), 4.5, 5, '#5a3a1e'); R(L, q4(bx - 1.5), q4(by - 2), 3.5, 4, p.sp ? '#ffe9a8' : '#e8c890'); R(L, q4(bx - 1.5), q4(by - 2), 3.5, 0.75, '#c9a46a');
        if (p.sp) R(L, q4(bx - 0.25), q4(by - 0.5), 1, 1, '#ff6b8a');
      }
    }
    S.parts = S.parts.filter((p) => p.t < p.life);
    // 몰려오기·신바람 반짝이
    const rushing = s.rush.until > NG.now();
    if (fever && Math.random() < 0.5) S.parts.push({ kind: 'spark', x: 20 + Math.random() * 120, y: 62 + Math.random() * 30, vy: -8, t: 0, life: 0.7 });
    if (rushing && Math.random() < 0.4) S.parts.push({ kind: 'spark', x: Math.random() * W, y: 100 + Math.random() * 45, vy: -10, t: 0, life: 0.8 });
    // 잠든 모찌 zZ
    if (asleep && where(s, 'mochi') && Math.random() < dt * 0.8) { const mp = where(s, 'mochi'); S.parts.push({ kind: 'z', x: C.catX[mp] + 24, y: 70, vx: 3, vy: -6, t: 0, life: 2.2 }); }
    if (!A.noSnow(shopOf(s))) A.snow(L, t, Math.round(46 * S.view.rows / H), 0.8, S.view.top, S.view.top + S.view.rows);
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
      if (id === 'byeol') { // 창 아래 작은 선반 + 가끔 반짝 (하늘 보는 버릇일 뿐, 능력과는 상관없어요)
        R(L, 0, 79.5, 18, 1.25, '#8a5533'); L.fillStyle = '#a8673d'; L.fillRect(0, 79.5, 18, 0.5);
        if (Math.random() < 0.01) S.parts.push({ kind: 'star', x: st.x + 4 + Math.random() * 8, y: st.y - 2, vy: -3, t: 0, life: 1.2 });
      }
      if (id === 'bori' && !(S.fx.hop.bori > 0) && Math.random() < 0.004) S.fx.hop.bori = 0.35; // 제자리 통통 (멈추면 다리가 근질근질)
      if (st.legs) catLegs(L, id, st.x, st.y + off, st.sc);
      if (id === 'nabi') { // 나무 상자 + 노래
        R(L, 144, 104, 16, 8, '#8a5533'); L.fillStyle = '#a8673d'; L.fillRect(144, 104, 16, 0.75); L.fillStyle = '#6e3f24'; L.fillRect(144, 107.75, 16, 0.5); L.fillRect(151.75, 104, 0.5, 8);
        if (Math.random() < 0.012) S.parts.push({ kind: 'note', x: st.x + 4, y: st.y + 2, vx: -5, vy: -7, t: 0, life: 1.8 });
      }
      A.put(L, img, q4(st.x), q4(st.y + off), st.sc);
      if (id === 'bori') catProp(L, 'bagR', st.x, st.y + off, st.sc, t);
      if (id === 'hodu') catProp(L, 'brush', st.x, st.y + off, st.sc, t);
      if (id === 'byeol' && (t % 9) < 3) catProp(L, 'look', st.x, st.y + off, st.sc, t);
      if (id === 'danchu') { // 붕어빵 쟁반
        const ty = st.y + 20 * st.sc + off;
        L.fillStyle = '#8a8f9a'; L.fillRect(st.x + 1, ty + 1.75, 15.5, 0.75); L.fillStyle = '#d8dbe2'; L.fillRect(st.x + 0.5, ty + 1.25, 16.5, 0.75);
        for (let i = 0; i < 2; i++) A.put(L, A.mini('golden'), st.x + 2 + i * 7, ty - 2.5);
      }
    }
  }
  // 꾸미기가 살아 움직이는 것: 벤치에 가끔 손님이 앉아 먹고, 사진 붕어판에서 가끔 찰칵
  // 세트 깃발 줄 (2026-12-09): 꾸미기 세트를 다 모을 때마다 간판 아래 줄에 그 세트 색 깃발이 하나씩
  function drawFlags(L, s, t) {
    if (S.stage) return;
    const done = D.DECOR_SETS.filter((g) => G.setDone(s, g.id));
    if (!done.length) return;
    // 가운데(영업 중 간판 자리)는 비우고 양쪽 끝부터 하나씩
    const R0 = A.CART.sign, x0 = R0.x0 - 1, x1 = R0.x1 + 1, y0 = R0.y1 + 0.5;
    const SLOT = [x0 + 3.5, x1 - 3.5, x0 + 9.5, x1 - 9.5, x0 + 15.5];
    const sag = (x) => y0 + Math.sin(((x - x0) / (x1 - x0)) * Math.PI) * 2;
    L.fillStyle = '#cdb08a'; for (let x = x0; x <= x1; x += 0.25) L.fillRect(q4(x), q4(sag(x)), 0.25, 0.25);
    const nf = S.fx.flagNew;
    if (nf && nf.t > 0) nf.t -= 1 / 60;
    done.forEach((g, i) => {
      const fx = SLOT[i % SLOT.length] + Math.sin(t * 2 + i) * 0.25, fy = sag(fx);
      const pop = nf && nf.id === g.id && nf.t > 0 ? Math.abs(Math.sin((1 - nf.t / 1.2) * Math.PI * 3)) * (nf.t / 1.2) * 2.5 : 0;
      // 삼각 깃발 (테두리 + 색 + 밝은 줄)
      for (let r = 0; r < 6; r++) {
        const w = 5 - r * 0.8, y = fy + r * 0.75 - pop;
        R(L, q4(fx - w / 2 - 0.25), q4(y), q4(w + 0.5), 0.75, '#5a3a2a');
        if (w > 0.6) R(L, q4(fx - w / 2 + 0.25), q4(y), q4(w - 0.5), 0.75, r === 1 ? '#ffffff' : g.flag);
      }
      if (Math.floor(t * 1.3 + i * 0.7) % 9 === 0) R(L, q4(fx - 1), q4(fy + 0.75 - pop), 0.5, 0.5, '#ffffff');
    });
  }
  // 세트를 다 모으면: 색종이 + 새 깃발이 통통
  S.setDoneFx = function (setId) {
    S.fx.flagNew = { id: setId, t: 1.2 };
    const g = D.DECOR_SETS.find((q) => q.id === setId), cols = [g ? g.flag : '#ffd25a', '#ffd25a', '#ff9ec2', '#9be38a', '#a8daf7'];
    for (let i = 0; i < 44; i++) S.parts.push({ kind: 'conf', c: cols[i % cols.length], x: NG.rand(30, 130), y: A.CART.sign.y1 - NG.rand(0, 12), vx: NG.rand(-16, 16), vy: NG.rand(-34, -10), g: 42, t: 0, life: NG.rand(1.4, 2.2) });
  };
  // 꾸미기가 일하는 게 보이게 (2026-12-09): 효과가 날 때 그 물건에서 효과 그림이 피어올라요
  // 손님 = 음표, 값 = 동전, 굽기 = 불꽃, 기다림 = 하트, 누르기 = 반짝이, 진열장 = 김, 용기 = 분홍 하트
  const DECO_AT = { step: () => { const p = where(NG.game.s, 'kongi'); return p ? [A.CART.catX[p] + 10, 90, 12, 4] : null; }, cushion: () => { const p = where(NG.game.s, 'mochi'); return p ? [A.CART.catX[p] + 25, 88, 6, 3] : null; }, plate: () => [98, 86, 10, 4], stove: () => [2, 100, 12, 14], lights: () => [30, 48, 100, 4], radio: () => [140, 80, 10, 8], awning: () => [30, 40, 100, 6] };
  const decoWorkAt = {};
  function decoKinds(m) { return Object.assign({}, m.tags || {}, m.fx || {}); }
  S.decoWork = function (s, kind, gap) {
    if (S.stage || S.panel || !s.decor.length) return;
    const now = t0(); if (now - (decoWorkAt[kind] || 0) < (gap || 2.5)) return;
    const own = D.DECOR.filter((m) => s.decor.includes(m.id) && decoKinds(m)[kind]);
    if (!own.length) return;
    const m = own[Math.floor(Math.random() * own.length)];
    const bx = A.DECO[m.id] ? (A.DECO[m.id].ibox || A.DECO[m.id].box) : DECO_AT[m.id] ? DECO_AT[m.id]() : null;
    if (!bx) return;
    decoWorkAt[kind] = now;
    const x = bx[0] + bx[2] / 2, y = bx[1] + Math.min(4, bx[3] / 3);
    const P = S.parts;
    if (kind === 'cust') P.push({ kind: 'note', c: '#ffd0da', x: x - 1, y, vx: NG.rand(-4, 4), vy: -10, t: 0, life: 1.1 });
    else if (kind === 'price') for (let k = 0; k < 3; k++) P.push({ kind: 'coin', c: '#f2c94c', x: x + NG.rand(-3, 3), y, vx: NG.rand(-8, 8), vy: NG.rand(-20, -12), g: 60, t: 0, life: 0.7 });
    else if (kind === 'bake') for (let k = 0; k < 4; k++) P.push({ kind: 'spark', c: k % 2 ? '#ffb44a' : '#ff7a3a', x: x + NG.rand(-3, 3), y, vx: NG.rand(-6, 6), vy: NG.rand(-16, -8), t: 0, life: 0.55 });
    else if (kind === 'patience' || kind === 'courage') P.push({ kind: 'heart', x, y, vx: NG.rand(-3, 3), vy: -10, t: 0, life: 1.0 });
    else if (kind === 'tap') for (let k = 0; k < 5; k++) P.push({ kind: 'spark', x: x + NG.rand(-4, 4), y: y + NG.rand(-2, 2), vx: NG.rand(-10, 10), vy: NG.rand(-12, -4), t: 0, life: 0.45 });
    else if (kind === 'tray') P.push({ kind: 'puff', x, y, vx: 0, vy: -8, t: 0, life: 0.9 });
    S.fx.decoPing = { id: m.id, t: 0.35 };
  };
  function decoLife(s, t, dt, rt) {
    // 기다려 주는 물건: 줄이 길면 가끔 하트
    if (rt && rt.customers.filter((c) => c.state === 'queue' && !c.haru).length >= 2) S.decoWork(s, 'patience', 7);
    if (G.has(s, 'bench')) {
      const b = S.fx.bench || (S.fx.bench = { t: 6, who: null });
      b.t -= dt;
      if (b.t <= 0) {
        if (b.who) { b.who = null; b.t = NG.rand(12, 25); }
        else { const met = D.CUSTOMERS.filter((q) => (s.dex[q.id] || 0) > 0 && !q.night); b.who = met.length ? met[Math.floor(Math.random() * met.length)].id : 'student'; b.t = 7; }
      }
      if (b.who) { // 앉은 손님: 위쪽만 그려서 벤치에 앉은 것처럼 + 붕어빵 한 입
        const img = A.cust(b.who, 0), lw = img.lw || img.width, lh = img.lh || img.height;
        L.drawImage(img, 0, 0, img.width, img.height * 0.72, 123, 133 - lh * 0.72 + 2, lw, lh * 0.72);
        A.put(L, A.mini('golden'), 131, 128.5 + (Math.floor(t * 1.5) % 2) * 0.5);
      }
    }
    if (G.has(s, 'photo') && Math.random() < dt / 14) {
      for (let i = 0; i < 10; i++) S.parts.push({ kind: 'star', x: 64 + Math.random() * 10, y: 120 + Math.random() * 10, vy: -6, t: 0, life: 0.7 });
      S.float('찰칵!', 69, 116, { color: '#ffffff', size: 8, pri: 1, life: 1 });
    }
  }
  // 고양이 그림은 가슴까지라서, 길에 서 있는 고양이는 아랫몸·앞치마·발을 그려 줘요
  function ell(L, ex, ey, rx, ry, col) {
    L.fillStyle = col;
    for (let v = -ry; v <= ry; v += 0.25) { const w = rx * Math.sqrt(Math.max(0, 1 - (v * v) / (ry * ry))); if (w > 0.05) L.fillRect(q4(ex - w), q4(ey + v), Math.max(0.25, q4(w * 2)), 0.25); }
  }
  function catLegs(L, id, x, y, sc) {
    const P = A.CAT_PAL[id] || A.CAT_PAL.kongi, K = P.o || '#4a3430';
    const cx = x + 16 * sc, top = y + 27 * sc;
    ell(L, cx, top + 3 * sc, 10.4 * sc + 0.5, 6 * sc + 0.5, K); ell(L, cx, top + 3 * sc, 10.4 * sc, 6 * sc, P.b);
    R(L, q4(cx - 5.8 * sc), q4(top - 0.5), q4(11.6 * sc), q4(6 * sc), '#b8452f'); R(L, q4(cx - 5.2 * sc), q4(top - 0.5), q4(10.4 * sc), q4(5.3 * sc), '#fbf1de');
    for (const dx of [-5, 5]) { ell(L, cx + dx * sc, top + 8.6 * sc, 3.2 * sc + 0.4, 1.9 * sc + 0.4, K); ell(L, cx + dx * sc, top + 8.6 * sc, 3.2 * sc, 1.9 * sc, P.pawB || P.b); }
  }
  // 고양이 소품 (이야기 장면·가게 대기 동작에서 같이 써요)
  function catProp(L, kind, x, y, sc, t) {
    const cx = x + 16 * sc, hy = y + 6 * sc; // hy: 머리 위쪽
    if (kind === 'bagR') { const bx = x + 32 * sc - 1; R(L, bx, y + 19 * sc, 7, 7, '#5a2a1e'); R(L, bx + 0.5, y + 19 * sc + 0.5, 6, 6, '#d8503a'); R(L, bx + 0.5, y + 19 * sc + 2.5, 6, 0.75, '#f2c94c'); }
    else if (kind === 'bag') { R(L, x - 5, y + 19 * sc, 7, 7, '#5a2a1e'); R(L, x - 4.5, y + 19 * sc + 0.5, 6, 6, '#d8503a'); R(L, x - 4.5, y + 19 * sc + 2.5, 6, 0.75, '#f2c94c'); R(L, x - 2, y + 15 * sc, 0.75, 4 * sc + 0.5, '#5a2a1e'); }
    else if (kind === 'flour') { R(L, x + 24 * sc, y + 14 * sc, 9, 11, '#7a6a52'); R(L, x + 24 * sc + 0.5, y + 14 * sc + 0.5, 8, 10, '#f3ead6'); R(L, x + 24 * sc + 2, y + 14 * sc + 4, 5, 2.5, '#c9a06a'); }
    else if (kind === 'ruler') { R(L, x + 18 * sc, y + 22 * sc, 12, 1.5, '#e8c060'); for (let i = 0; i < 6; i++) R(L, x + 18 * sc + i * 2, y + 22 * sc, 0.5, 0.75, '#7a5a2a'); }
    else if (kind === 'envelopes') { for (let i = 0; i < 3; i++) { R(L, x + 1 + i * 6, y + 25 * sc, 5, 3.5, '#8a6a3a'); R(L, x + 1.5 + i * 6, y + 25 * sc + 0.5, 4, 2.5, '#e8c890'); } }
    else if (kind === 'brush') { const k = Math.sin(t * 4) * 1.2; R(L, cx + 5 + k, y + 17 * sc, 0.6, 5, '#a8673d'); R(L, cx + 4.7 + k, y + 17 * sc + 4.5, 1.2, 1.5, '#5a341e'); A.put(L, A.mini('golden'), x + 2, y + 24 * sc); R(L, x + 4, y + 24 * sc + 1.2, 0.5, 0.5, '#3b2418'); R(L, x + 6, y + 24 * sc + 1.2, 0.5, 0.5, '#3b2418'); }
    else if (kind === 'telescope') { for (let i = 0; i < 8; i++) R(L, cx + 4 + i * 0.9, hy + 8 - i * 0.9, 1.75, 1.75, i < 2 ? '#c9a06a' : '#6a7aa0'); }
    else if (kind === 'look') { R(L, cx - 0.5, hy - 3, 0.5, 0.5, '#fff3b0'); R(L, cx + 3, hy - 5, 0.5, 0.5, '#ffffff'); }
    else if (kind === 'box') { R(L, x - 1, y + 18 * sc, 32 * sc + 2, 16 * sc, '#7a5a32'); R(L, x - 0.5, y + 18 * sc + 0.5, 32 * sc + 1, 16 * sc - 0.5, '#c9a06a'); R(L, x - 0.5, y + 18 * sc + 0.5, 32 * sc + 1, 1, '#e0b880'); }
    else if (kind === 'bread') { A.put(L, A.mini('golden'), cx - 3.5, y + 22 * sc); }
    else if (kind === 'facebread') { A.put(L, A.mini('golden'), cx - 3.5, y + 22 * sc); R(L, cx - 2, y + 22 * sc + 1, 0.5, 0.5, '#3b2418'); R(L, cx, y + 22 * sc + 1, 0.5, 0.5, '#3b2418'); R(L, cx - 1.5, y + 22 * sc + 2.25, 1.5, 0.4, '#3b2418'); }
  }
  // 배우가 나오는 장면에선 진짜 손님은 안 그려요 (위 281줄 근처). 이야기 장면 배우: stage.actors = { 고양이id: { x, y, tx, ty, sc, spd, eyes, prop, prop0, mark, legs, sing, shake, float, sparkle } }
  // 걸어오기(tx·ty로 움직여요), 표정(eyes: open·blink·happy·sad·tight·wide·shy·sleepy), 소품(prop 앞, prop0 뒤), 머리 위 표시(mark: ! ? … ♪)
  function drawActors(t, dt) {
    const acts = S.stage && S.stage.actors; if (!acts) return;
    for (const id in acts) {
      const a = acts[id]; if (!a) continue;
      const sc = a.sc || 0.72, spd = a.spd || 45;
      if (a.x === undefined) a.x = a.tx !== undefined ? a.tx : 80;
      if (a.y === undefined) a.y = a.ty !== undefined ? a.ty : 124;
      const tx = a.tx !== undefined ? a.tx : a.x, ty = a.ty !== undefined ? a.ty : a.y;
      const dx = tx - a.x, dy = ty - a.y, dist = Math.hypot(dx, dy), moving = dist > 0.3;
      if (moving) { const k = Math.min(dist, spd * dt) / dist; a.x += dx * k; a.y += dy * k; a.ph = (a.ph || 0) + dt * 12; }
      else if (a.hop) a.ph = (a.ph || 0) + dt * 12; // 제자리 뛰기
      const bob = a.float ? Math.sin(t * 2) * 1 : (moving && !a.float) || a.hop ? -Math.abs(Math.sin(a.ph)) * 1.5 : 0;
      const jit = a.shake ? (Math.floor(t * 20) % 2 ? 0.25 : -0.25) : 0;
      const x = q4(a.x + jit), y = q4(a.y + bob);
      if (a.prop0) catProp(L, a.prop0, x, y, sc, t);
      if (a.legs) catLegs(L, id, x, y, sc);
      const eyes = a.eyes || (((t + id.length) % 3.3) < 0.12 ? 'blink' : 'open');
      A.put(L, A.cat(id, eyes), x, y, sc);
      if (a.prop) catProp(L, a.prop, x, y, sc, t);
      if (a.mark) {
        const mx = x + 16 * sc, my = y + 2;
        if (a.mark === '!') A.grid(L, ['.o.', 'owo', 'owo', 'owo', '.o.', 'owo', '.o.'], Math.round(mx) - 1, Math.round(my) - 8, { o: '#2a2530', w: '#ffffff' });
        else txt(a.mark, mx, my - 3, 9, '#ffffff', '#2a2530');
      }
      if (a.sing && Math.random() < dt * 5) S.parts.push({ kind: 'note', c: ['#ff8fb1', '#ffd25a', '#8fd3ff'][Math.random() * 3 | 0], x: x + 16 * sc, y: y + 2, vx: NG.rand(-10, 10), vy: NG.rand(-12, -6), t: 0, life: 1.4 });
      if (a.sparkle && Math.random() < dt * 4) S.parts.push({ kind: 'star', x: x + Math.random() * 32 * sc, y: y + Math.random() * 20 * sc, vy: -4, t: 0, life: 0.9 });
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
  function orderBubble(cx, menu, sp) { orders.push({ x: cx, menu, sp }); }
  function drawOrder(o) {
    const m = D.MENUS.find((q) => q.id === o.menu) || D.MENUS[0];
    const px = 9, fw = 14, fh = 7; // 붕어빵은 논리 14×7칸
    X.font = `${Math.round(px * dpr)}px Galmuri11, 'Malgun Gothic', sans-serif`;
    const label = o.sp ? '특제 주세요!' : m.name;
    const tw = X.measureText(label).width, pad = 5 * dpr, gap = 4 * dpr;
    const bw = pad + fw * k + gap + tw + pad, bh = Math.max(fh * k, px * dpr) + pad * 1.4;
    const tipX = (o.x + 2) * k, tipY = (113 - S.view.top) * k, tail = 6 * dpr;
    const bx = NG.clamp(tipX - 12 * dpr, 2 * dpr, cv.width - bw - 2 * dpr), by = tipY - tail - bh;
    X.fillStyle = o.sp ? '#fff4c8' : '#ffffff'; X.strokeStyle = o.sp ? '#c9702a' : '#4a2c1e'; X.lineWidth = 2 * dpr;
    rrect(bx, by, bw, bh, 6 * dpr); X.fill(); X.stroke();
    const base = NG.clamp(tipX, bx + 9 * dpr, bx + bw - 9 * dpr);
    X.beginPath(); X.moveTo(base - 4 * dpr, by + bh - 1.5 * dpr); X.lineTo(tipX, tipY); X.lineTo(base + 4 * dpr, by + bh - 1.5 * dpr); X.fill();
    X.beginPath(); X.moveTo(base - 4 * dpr, by + bh); X.lineTo(tipX, tipY); X.lineTo(base + 4 * dpr, by + bh); X.stroke();
    const sm = X.imageSmoothingEnabled; X.imageSmoothingEnabled = false;
    const tier = o.sp ? G.specialTier(NG.game.s) : 0;
    if (tier) { const sp = A.special(tier); X.drawImage(sp, bx + pad - 3 * k * 0.7, by + (bh - fh * k) / 2 - 4 * k * 0.7, 20 * k * 0.7, 14 * k * 0.7); }
    else X.drawImage(A.fish(m.fill), bx + pad, by + (bh - fh * k) / 2, fw * k, fh * k);
    X.imageSmoothingEnabled = sm;
    X.fillStyle = o.sp ? '#9a4a10' : '#4a2c1e'; X.textAlign = 'left'; X.textBaseline = 'middle'; X.fillText(label, bx + pad + fw * k + gap, by + bh / 2 + dpr);
  }
  function drawMenuBoard(x, s) {
    const C = A.CART;
    // 특제가 열리면 메뉴판을 줄이고 옆에 금빛 특제 접시를 놓아요
    if (plateOn(s)) {
      A.menuBoardHD(x, 22, C.bodyY + 4, 20, 15);
      s.menus.forEach((id, i) => { const m = D.MENUS.find((q) => q.id === id); A.put(x, A.mini('golden', m.fill), 23.5 + (i % 2) * 8.5, C.bodyY + 5.5 + Math.floor(i / 2) * 4.3); });
      return;
    }
    A.menuBoardHD(x, 22, C.bodyY + 4, 38, 15);
    s.menus.forEach((id, i) => {
      const m = D.MENUS.find((q) => q.id === id);
      const px = 24.5 + (i % 5) * 7, py = C.bodyY + 6.5;
      A.put(x, A.mini('golden', m.fill), px, py);
      x.fillStyle = '#9a8a76'; x.fillRect(px + 1, py + 5.5, 5, 0.5); x.fillRect(px + 2, py + 6.5, 3, 0.5);
    });
  }
  // ── 금빛 특제 접시 (2026-12-09): 특제는 보통 진열장과 따로 여기에 모여요. 특제 손님(★)만 사 가요 ──
  // 찰수록 뒤가 환하게 빛나고, 비면 다음에 구울 특제가 실루엣으로. 몇 개인지는 글씨 층에 동그란 숫자로
  S.PLATE = { x: 43, w: 19, h: 18 };
  const plateOn = (s) => G.specialTier(s) > 0;
  S.plateOn = plateOn;
  const PLATE_SPOTS = [[-7.8, -5.4], [0.2, -5.4], [-3.8, -8.9], [-7.4, -12.3], [0, -12.3]];
  S.plateSpot = (i) => { const C = A.CART, P = S.PLATE, cx = P.x + P.w / 2, py = C.bodyY + 2 + P.h - 4; const q = PLATE_SPOTS[Math.min(i, 4)]; return { x: cx + q[0] + 3.8, y: py + q[1] + 2.6 }; };
  function drawPlate(x, s, t) {
    const C = A.CART, P = S.PLATE, x0 = P.x, y0 = C.bodyY + 2, w = P.w, h = P.h;
    const tier = G.specialTier(s), cap = G.spCap(s), n = Math.min(s.traySp || 0, cap);
    // 금테 두른 자주색 벨벳 받침
    x.fillStyle = '#3a2606'; x.fillRect(x0 - 0.25, y0 - 0.25, w + 0.5, h + 0.5);
    x.fillStyle = '#d9a830'; x.fillRect(x0, y0, w, h);
    x.fillStyle = '#fff0a0'; x.fillRect(x0, y0, w, 0.5);
    x.fillStyle = '#5a1a34'; x.fillRect(x0 + 1, y0 + 1, w - 2, h - 2);
    x.fillStyle = '#74264a'; x.fillRect(x0 + 1, y0 + 1, w - 2, 0.75);
    x.fillStyle = '#4a1229'; for (let i = 0; i < 5; i++) x.fillRect(x0 + 2.5 + i * 3.4, y0 + 1.75, 0.25, h - 4.5); // 벨벳 결
    // 특제가 있으면 뒤가 환해져요 (많을수록 더)
    if (n) { x.globalAlpha = (0.18 + 0.32 * n / cap) * (0.8 + 0.2 * Math.sin(t * 4)); x.fillStyle = '#ffe9a0'; x.fillRect(x0 + 1.5, y0 + 1.5, w - 3, h - 4); x.globalAlpha = 1; }
    const cx = x0 + w / 2, py = y0 + h - 4;
    A.put(x, A.goldPlate(), x0, py - 2);
    if (!n) { x.globalAlpha = 0.45; A.put(x, A.special(tier, true), cx - 3.8, py - 5.4, 0.38); x.globalAlpha = 1; }
    for (let i = 0; i < Math.min(n, PLATE_SPOTS.length); i++) {
      const [ox, oy] = PLATE_SPOTS[i];
      A.put(x, A.special(tier), q4(cx + ox), q4(py + oy), 0.38);
      if (((t * 2.3 + i * 0.41) % 1) < 0.16) { x.fillStyle = '#ffffff'; x.fillRect(q4(cx + ox + 2 + (i * 3) % 4), q4(py + oy + 1), 0.75, 0.75); }
    }
    if (S.fx.plateFlash > 0) { x.globalAlpha = Math.min(0.6, S.fx.plateFlash); x.fillStyle = '#fff3b0'; x.fillRect(x0, y0, w, h); x.globalAlpha = 1; S.fx.plateFlash -= 1 / 60; }
  }
  // 접시 위 동그란 숫자 (글씨 층). 꽉 차면 금색으로 통통
  function plateBadge(s, t) {
    const C = A.CART, P = S.PLATE, cap = G.spCap(s), n = Math.min(s.traySp || 0, cap);
    if (!n) return;
    const full = n >= cap, r = (full ? 4.4 : 3.8) * (full ? 1 + 0.08 * Math.sin(t * 8) : 1) * dpr * 1.35;
    const bx = (P.x + P.w - 1) * k, by = (C.bodyY + 2.5 - S.view.top) * k;
    X.beginPath(); X.arc(bx, by, r, 0, Math.PI * 2); X.fillStyle = full ? '#ffd25a' : '#ff6b8a'; X.fill(); X.lineWidth = 2 * dpr; X.strokeStyle = '#2a2530'; X.stroke();
    X.font = `${Math.round(9 * dpr)}px Galmuri11, 'Malgun Gothic', sans-serif`; X.textAlign = 'center'; X.textBaseline = 'middle';
    X.fillStyle = full ? '#3b2418' : '#ffffff'; X.fillText(String(n), bx, by + 0.5 * dpr);
  }
  // 진열장 자리: 창구 하나면 가운데, 둘이면 가운데 + 오른쪽 (2번 창구)
  S.CASES = { 1: [[64, 36]], 2: [[64, 36], [104, 34]] };
  const casesOf = (s) => S.CASES[G.lanes(s)] || S.CASES[1];
  // 붕어빵이 날아갈 진열장: 오른쪽 틀은 오른쪽 진열장으로
  S.caseFor = (s, x) => { const cs = casesOf(s); return cs.length > 1 && x > 92 ? 1 : 0; };
  function drawCase(x, s, rt, t) {
    const C = A.CART;
    const cs = casesOf(s), y0 = C.bodyY + 2, h = 18;
    const caseTier = lookT(s, 'tray');
    const all = s.tray; // 특제는 금빛 접시에 따로 (drawPlate)
    cs.forEach(([x0, w], k) => {
      A.caseHD(x, x0, y0, w, h, S.tod === 'day', t, caseTier);
      if (caseTier === 2 && Math.floor(t * 3 + k) % 5 === 0) { x.fillStyle = '#ffffff'; x.fillRect(x0 + ((t * 20) % w), y0, 0.75, 0.75); }
      // 같은 진열장 칸을 창구 수만큼 나눠 담아요
      const n = Math.min(15, k === 0 ? Math.ceil(all / cs.length) : Math.floor(all / cs.length));
      for (let i = n - 1; i >= 0; i--) {
        const row = Math.floor(i / 5), col = i % 5, px = x0 + 2 + col * Math.min(6, (w - 8) / 4.4) + (row % 2) * 2, py = y0 + h - 6 - row * 4;
        A.put(x, A.mini('golden'), px, py);
      }
      if (S.fx.caseFlash > 0) { x.globalAlpha = Math.min(0.6, S.fx.caseFlash); x.fillStyle = '#fff3b0'; x.fillRect(x0, y0, w, h); x.globalAlpha = 1; }
      A.caseGlassHD(x, x0, y0, w, h);
    });
    if (S.fx.caseFlash > 0) S.fx.caseFlash -= 1 / 60;
    S.caseFull = s.tray >= G.trayCap(s);
  }

  // ── 화로 불 (7단계): [바깥, 안, 심지] 색 · 높이 · 퍼짐 · 빛 ─────────────
  const HEAT = [
    { c: ['#b8402a', '#f07a2a', '#ffd25a'], h: 2.2, w: 0 },
    { c: ['#d9503a', '#ff9a3a', '#ffe08a'], h: 3.0, w: 0.4, spark: 1.5 },
    { c: ['#e0583c', '#ffc890', '#ffffff'], h: 3.8, w: 0.8, spark: 2, glow: 'rgba(255,200,140,.16)' },
    { c: ['#2a5ad8', '#5ab0ff', '#e8f6ff'], h: 4.8, w: 1.2, spark: 2.5, glow: 'rgba(90,170,255,.2)', sc: '#bfe8ff' },
    { c: ['#6a2ac8', '#c06aff', '#ffe0ff'], h: 5.8, w: 1.6, spark: 3.5, glow: 'rgba(190,110,255,.22)', sc: '#f0c0ff' },
    { c: ['#a82a10', '#ff5a1a', '#ffd040'], h: 6.6, w: 2.0, spark: 4, glow: 'rgba(255,90,30,.24)', sc: '#ffb060', lava: 1 },
    { c: ['#ff8a20', '#ffe060', '#ffffff'], h: 8.0, w: 2.6, spark: 5, glow: 'rgba(255,230,120,.3)', sc: '#fff3b0', sun: 1 },
  ];
  function drawFire(L, x, y, tier, n, t, dt, i, fever) {
    const T = HEAT[Math.min(tier, HEAT.length - 1)];
    const cnt = n + tier, x0 = x + 0.5 - T.w, span = 8 + T.w * 2, base = y + 7.5;
    if (T.glow) { L.fillStyle = T.glow; L.fillRect(q4(x0 - 1.5), q4(base - T.h - 1.5), q4(span + 3), q4(T.h + 2.5)); L.fillRect(q4(x0 - 0.5), q4(base - T.h * 1.3), q4(span + 1), q4(T.h * 1.3)); }
    if (T.sun) { const r = 2 + Math.sin(t * 4 + i) * 0.4; for (let a = 0; a < 8; a++) { const ang = a * Math.PI / 4 + t; L.fillStyle = 'rgba(255,240,160,.5)'; L.fillRect(q4(x + 4.5 + Math.cos(ang) * (6 + r)), q4(y + 3 + Math.sin(ang) * (5 + r)), 0.75, 0.75); } }
    for (let f = 0; f < cnt; f++) {
      const fx = x0 + (f + 0.5) * (span / cnt);
      const wob = (Math.sin(t * (13 + tier) + i * 2.1 + f * 1.7) + 1) / 2;
      const h = T.h * (0.65 + 0.35 * wob) * (f === 0 || f === cnt - 1 ? 0.7 : 1) + (fever ? 0.6 : 0);
      L.fillStyle = T.c[0]; L.fillRect(q4(fx - 0.6), q4(base - h), 1.25, q4(h));
      L.fillStyle = T.c[1]; L.fillRect(q4(fx - 0.35), q4(base - h * 0.7), 0.75, q4(h * 0.7));
      L.fillStyle = T.c[2]; L.fillRect(q4(fx - 0.15), q4(base - h * 0.35), 0.5, q4(h * 0.35));
      if (T.spark && Math.random() < dt * T.spark / cnt * 2) S.parts.push({ kind: 'spark', c: T.sc, x: fx, y: base - h, vy: -10 - tier * 2, vx: NG.rand(-3, 3), t: 0, life: 0.5 + tier * 0.06 });
    }
    if (T.lava) for (let b = 0; b < 3; b++) { const ph = (t * 0.9 + b * 0.33 + i * 0.2) % 1; L.fillStyle = `rgba(255,${120 + b * 40},40,${0.9 * (1 - ph)})`; L.fillRect(q4(x + 1 + b * 3), q4(base + 0.5 - ph * 2), 1, 1); }
  }

  // ── 틀 누르기 손맛 ─────────────────
  // 앞발 힘 생김새 7단계: 말랑 분홍 발도장 → 꾹꾹 물결 → 불꽃 → 번개(옆 틀까지) → 무지개 → 황금 금화 비 → 별빛 별똥별
  const PAW_C = ['#ffb3c6', '#ff9a4a', '#ff6a3a', '#ffe14d', '#b08ad0', '#f2c94c', '#bfe8ff'];
  function disc(L, cx, cy, r, col) {
    L.fillStyle = col;
    for (let y = -r; y <= r; y += 0.25) { const w = Math.sqrt(Math.max(0, r * r - y * y)); L.fillRect(q4(cx - w), q4(cy + y), q4(w * 2), 0.25); }
  }
  // ── 조합 장면 효과 ─────────────────────────────
  function comboFx(s, rt, t, dt) {
    const C = A.CART, P = S.parts, on = (id) => G.comboOn(s, id), room = P.length < 150;
    // 전기 구이: 틀 사이로 가끔 파직
    if (on('electric') && rt.molds.length > 1 && room && Math.random() < dt * 0.6) {
      const a = Math.floor(Math.random() * rt.molds.length), b = (a + 1) % rt.molds.length, pa = moldPos(s, a), pb = moldPos(s, b);
      P.push({ kind: 'bolt', x0: pa.x + 4.5, y0: pa.y + 2, x1: pb.x + 4.5, y1: pb.y + 2, t: 0, life: 0.15 });
    }
    // 자장가: 라디오에서 잠든 모찌에게 음표
    if (on('lullaby') && rt.cats.mochi.asleep && where(s, 'mochi') && room && Math.random() < dt * 1.5) {
      const mp = where(s, 'mochi');
      P.push({ kind: 'note', x: C.x1 - 6, y: 60, vx: (C.catX[mp] + 16 - (C.x1 - 6)) / 1.6, vy: -2, t: 0, life: 1.6 });
    }
    // 골목 콘서트: 나비가 노래하는 동안 음표가 쏟아지고 반짝
    if (rt.concertUntil > rt.t && room && Math.random() < dt * 8) {
      const st = stationAt('nabi'), nx = st ? st.x + 4 : 140, ny = st ? st.y - 6 : 90;
      P.push({ kind: 'note', c: ['#ff8fb1', '#ffd25a', '#8fd3ff', '#b6f08a'][Math.random() * 4 | 0], x: nx + NG.rand(-4, 4), y: ny, vx: NG.rand(-26, -4), vy: NG.rand(-16, -6), t: 0, life: 1.8 });
    }
    // 포근한 콩이: 가끔 하트
    if (on('cozy') && where(s, 'kongi') && room && Math.random() < dt * 0.5) { const kp = where(s, 'kongi'); P.push({ kind: 'heart', x: C.catX[kp] + 10 + Math.random() * 12, y: 66, vy: -6, t: 0, life: 1.4 }); }
    // 시식 대장: 치즈 앞에 시식 이쑤시개 붕어빵
    if (on('tasting') && where(s, 'cheese')) { const cp = where(s, 'cheese'); A.put(L, A.mini('golden'), C.catX[cp] + 24, 84 + Math.sin(t * 3) * 0.5); R(L, C.catX[cp] + 27, 82.5, 0.5, 2, '#e8d4a8'); }
  }
  // ── 업그레이드 생김새 그림 (목록·등장 카드): sil이면 까만 실루엣 (다음 모습은 궁금하게) ─────
  const thumbCache = new Map();
  S.lookThumb = function (id, tier, sil) {
    const key = id + ':' + tier + ':' + (sil ? 1 : 0);
    if (thumbCache.has(key)) return thumbCache.get(key);
    const HDp = A.HD, c = A.canvas(24 * HDp, 16 * HDp), x = c.getContext('2d');
    x.imageSmoothingEnabled = false; x.scale(HDp, HDp);
    if (id === 'mold') A.put(x, A.mold(4, tier), 4.8, 2.4, 1.6);
    else if (id === 'heat') { x.save(); x.translate(-1.5, -2); x.scale(1.5, 1.5); drawFire(x, 4.5, 4, tier, 4, 0.3, 0, 0, false); A.put(x, A.mold(4, 0), 4.5, 4); x.restore(); }
    else if (id === 'paw') {
      const col = PAW_C[tier];
      if (tier >= 1) { x.fillStyle = col; x.globalAlpha = 0.35; for (let k2 = 0; k2 < 28; k2++) { const an = k2 / 28 * Math.PI * 2; x.fillRect(12 + Math.cos(an) * 10, 8 + Math.sin(an) * 6.5, 0.75, 0.75); } x.globalAlpha = 1; }
      // 동그란 젤리 발바닥: 테두리 → 색 → 밝은 점
      const pads = [[12, 9.6, 3.1], [7.6, 5.6, 1.55], [10.4, 3.6, 1.55], [13.6, 3.6, 1.55], [16.4, 5.6, 1.55]];
      for (const [px, py, r] of pads) disc(x, px, py, r + 0.6, '#3b2a2c');
      for (const [px, py, r] of pads) disc(x, px, py, r, col);
      for (const [px, py, r] of pads) disc(x, px - r * 0.35, py - r * 0.35, r * 0.32, 'rgba(255,255,255,.75)');
      if (tier === 2) for (const [fx, fh] of [[9, 3], [12, 4], [15, 3]]) { x.fillStyle = '#ff6a3a'; x.fillRect(fx, 3 - fh, 1, fh); x.fillStyle = '#ffd25a'; x.fillRect(fx + 0.25, 3 - fh * 0.5, 0.5, fh * 0.5); }
      if (tier === 3) { x.fillStyle = '#fff7b0'; for (const [bx, by] of [[18, 0], [17, 2], [18.5, 3], [17.5, 5]]) x.fillRect(bx, by, 1.25, 2); }
      if (tier === 4) RAINBOW.forEach((cc, k2) => { x.fillStyle = cc; x.fillRect(3 + k2 * 3.3, 14, 2, 1.25); });
      if (tier === 5) for (const [bx, by] of [[3, 2], [19, 3], [4, 12], [20, 12]]) { x.fillStyle = '#f2c94c'; x.fillRect(bx, by, 2, 2); x.fillStyle = '#fff3b0'; x.fillRect(bx, by, 1, 1); }
      if (tier >= 6) for (const [bx, by] of [[3, 3], [20, 2], [19, 12], [4, 12]]) { x.fillStyle = '#fff3b0'; x.fillRect(bx - 0.75, by, 2, 0.5); x.fillRect(bx, by - 0.75, 0.5, 2); }
    }
    else if (id === 'tray') { A.caseHD(x, 2, 2, 20, 12, true, 0, tier); for (let k2 = 0; k2 < 6; k2++) A.put(x, A.mini('golden'), 3.5 + (k2 % 3) * 6, 8 - Math.floor(k2 / 3) * 4); A.caseGlassHD(x, 2, 2, 20, 12); }
    else if (id === 'sign') { x.save(); x.translate(1, 5); x.scale(0.5, 0.5); A.put(x, A.signHD(['wood', 'neon', 'led', 'rainbow'][tier] || 'rainbow'), 0, 0); x.restore(); x.fillStyle = tier ? '#ffd25a' : '#a83a3a'; x.font = '4px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('냥어빵', 12, 7.9); }
    else if (id === 'dough') { x.save(); x.translate(-8.15, -103.15); x.scale(1.3, 1.3); drawDough(x, tier, 0.2); x.restore(); }
    if (sil) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#231c2e'; x.fillRect(0, 0, c.width, c.height); }
    const url = c.toDataURL();
    thumbCache.set(key, url);
    return url;
  };
  // 가게 단계 그림 (앞쪽 가게만, 배경 없이). sil이면 실루엣
  S.shopThumb = function (n, sil) {
    const key = 'shop:' + n + ':' + (sil ? 1 : 0);
    if (thumbCache.has(key)) return thumbCache.get(key);
    const c = A.canvas(320, 200), x = c.getContext('2d');
    x.imageSmoothingEnabled = false; x.scale(2, 2); x.translate(0, -30);
    const st = { night: false, decor: [], theme: null, shop: n, signTier: 0, noMenu: true, menus: [] };
    A.drawCartBack(x, st, 0); A.drawCartFront(x, st, 0);
    A.menuBoardHD(x, 22, A.CART.bodyY + 4, 38, 15); A.caseHD(x, 64, A.CART.bodyY + 2, 36, 18, true, 0, 0); A.caseGlassHD(x, 64, A.CART.bodyY + 2, 36, 18);
    if (sil) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#231c2e'; x.fillRect(0, 0, c.width, c.height); }
    const url = c.toDataURL(); thumbCache.set(key, url); return url;
  };
  // 앞발 단계마다 누를 때 나가는 것 (장풍처럼: 다음 앞발은 뭐가 나갈지 궁금하게)
  const RAINBOW = ['#ff6b8a', '#ffb04a', '#ffe14d', '#a8e07a', '#7ec8e3', '#b08ad0'];
  function pawFx(s, rt, i, p, tier) {
    const P = S.parts, room = () => P.length < 160, cx = p.x + 4.5, cy = p.y + 3;
    const coin = (c, n, sp) => { for (let j = 0; j < n; j++) if (room()) P.push({ kind: 'coin', c, x: p.x + 3.5, y: p.y - 1, vx: NG.rand(-sp, sp), vy: NG.rand(-38, -24), g: 100, t: 0, life: 0.65 }); };
    if (tier < 4) coin(null, 3, 16);
    // 어느 앞발이든: 누른 자리에 작은 파동 + 김이 폭
    if (tier === 0) wave(cx, cy, '#fff3b0', 0.22, 6);
    for (let j = 0; j < 2; j++) if (room()) P.push({ kind: 'puff', x: cx + NG.rand(-3, 3), y: p.y - 1, vx: NG.rand(-5, 5), vy: -16, t: 0, life: 0.45 });
    if (tier === 1) P.push({ kind: 'ring', x: cx, y: cy, c: PAW_C[1], t: 0, life: 0.4 });
    if (tier === 2) { P.push({ kind: 'ring', x: cx, y: cy, c: '#ff6a3a', t: 0, life: 0.35 }); for (let j = 0; j < 8; j++) if (room()) P.push({ kind: 'spark', c: j % 2 ? '#ffd25a' : '#ff6a3a', x: cx + NG.rand(-4, 4), y: p.y + 2, vx: NG.rand(-6, 6), vy: NG.rand(-26, -12), t: 0, life: 0.55 }); }
    if (tier === 3) {
      // 번개: 하늘에서 내려꽂히고 옆 틀들로 튀어요 (튄 틀도 조금 더 구워져요: core.js tapMold)
      P.push({ kind: 'bolt', x0: cx + NG.rand(-6, 6), y0: S.view.top + 2, x1: cx, y1: cy, t: 0, life: 0.22 });
      rt.molds.forEach((m, j) => { if (j !== i) { const q = moldPos(s, j); P.push({ kind: 'bolt', x0: cx, y0: cy, x1: q.x + 4.5, y1: q.y + 3, t: 0, life: 0.2 }); } });
      S.fx.flash = Math.max(S.fx.flash || 0, 0.06);
    }
    if (tier === 4) { coin(RAINBOW, 6, 22); for (let j = 0; j < 6; j++) P.push({ kind: 'ring', x: cx, y: cy, c: RAINBOW[j], t: -j * 0.03, life: 0.45 }); }
    if (tier === 5) { coin('#f2c94c', 4, 18); for (let j = 0; j < 12; j++) if (room()) P.push({ kind: 'coin', c: '#f2c94c', x: cx + NG.rand(-14, 14), y: S.view.top + NG.rand(0, 10), vx: NG.rand(-4, 4), vy: NG.rand(10, 30), g: 90, t: 0, life: 1.0 }); }
    if (tier >= 6) { coin('#bfe8ff', 3, 16); P.push({ kind: 'shoot', x0: cx + 30, y0: cy - 34, x1: cx, y1: cy, t: 0, life: 0.3 }); for (let j = 0; j < 10; j++) if (room()) P.push({ kind: 'star', x: cx, y: cy, vx: NG.rand(-28, 28), vy: NG.rand(-30, 6), g: 30, t: 0, life: 0.7 }); }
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
    let tw = X.measureText(str).width;
    // 좁은 화면에서 긴 말이 밖으로 나가지 않게 글씨를 줄여요
    const room = X.canvas.width - 16 * dpr;
    if (tw + 12 * dpr > room) { px = Math.max(7, px * room / (tw + 12 * dpr)); X.font = `${Math.round(px * dpr)}px Galmuri11, 'Malgun Gothic', sans-serif`; tw = X.measureText(str).width; }
    const pad = 6 * dpr, tail = 6 * dpr;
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
      if (a) bubble(L.text, a.x, a.y, L.size || 10, L.bg, L.ink);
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
    if (!pg) return; // 다 컸으면 머리 위엔 아무것도
    if (NG.game && NG.game.rt && NG.game.rt.chal && NG.game.rt.chal.phase === 'go') return; // 도전 중엔 도전 막대가 대신
    // 글자 없이: 응원할 칸이 몇 개 안 되면 얼음 칸이 하나씩 하트로, 많으면 막대
    const n = pg.need - (pg.from || 0), have = c.ready ? n : Math.min(n, pg.have - (pg.from || 0));
    if (n <= 0) return; // 결심한 콩이: 머리 위엔 "할 말이 있어요" 풍선이 대신
    const px = 3 * dpr, py = 2.5 * dpr;
    if (n <= 12) {
      const cw = (n <= 6 ? 2.6 : 1.7) * k, gap = 0.7 * k, w0 = n * cw + (n - 1) * gap, x0 = cx * k - w0 / 2, ch = cw;
      X.fillStyle = 'rgba(20,16,30,.72)'; rrect(x0 - px, yc - ch / 2 - py, w0 + px * 2, ch + py * 2, 4 * dpr); X.fill();
      for (let i = 0; i < n; i++) {
        const xx = x0 + i * (cw + gap);
        X.fillStyle = i < have ? (c.ready ? '#ffd25a' : '#ff8fb0') : 'rgba(150,210,240,.45)';
        X.fillRect(xx, yc - ch / 2, cw, ch);
        if (i < have) { X.fillStyle = 'rgba(255,255,255,.55)'; X.fillRect(xx, yc - ch / 2, cw * 0.4, ch * 0.4); }
      }
    } else {
      const bw = 14 * k, bh = Math.max(3 * dpr, 1.4 * k), x0 = cx * k - bw / 2;
      X.fillStyle = 'rgba(20,16,30,.72)'; rrect(x0 - px, yc - bh / 2 - py, bw + px * 2, bh + py * 2, 4 * dpr); X.fill();
      X.fillStyle = '#3e3850'; X.fillRect(x0, yc - bh / 2, bw, bh);
      X.fillStyle = '#9be38a'; X.fillRect(x0, yc - bh / 2, bw * f, bh);
    }
  }
  function rrect(x, y, w, h, r) { X.beginPath(); X.moveTo(x + r, y); X.arcTo(x + w, y, x + w, y + h, r); X.arcTo(x + w, y + h, x, y + h, r); X.arcTo(x, y + h, x, y, r); X.arcTo(x, y, x + w, y, r); X.closePath(); }

  // 늘린 위·아래: 배경 맨 위 줄무늬를 위로, 맨 아래 길을 아래로 이어 그리고 끝으로 갈수록 살짝 어둡게
  function extendBg(bg) {
    const v = S.view, strip = 3;
    for (let y = 0; y > v.top; y -= strip) L.drawImage(bg, 0, 0, W * HD, strip * HD, 0, y - strip, W, strip);
    // 아래 길: 배경 아래쪽에서 제일 많이 쓴 길 색으로 고르게 칠하고 잔돌·눈 점 몇 개 (줄무늬 반복은 눈 둑이 겹쳐 보여서)
    if (!bg._road) bg._road = roadColor(bg);
    const end = v.top + v.rows;
    L.fillStyle = bg._road.base; L.fillRect(0, H, W, end - H);
    for (let i = 0; i < 140; i++) { const px = (i * 37) % W, py = H + ((i * 53) % Math.max(1, end - H)); L.fillStyle = i % 3 ? bg._road.dark : bg._road.light; L.fillRect(px, py, i % 7 ? 1 : 2, 1); }
    for (let y = v.top; y < 0; y++) { L.fillStyle = `rgba(12,10,20,${(0.5 * (-y / TOPX)).toFixed(3)})`; L.fillRect(0, y, W, 1); }
    for (let y = H; y < v.top + v.rows; y++) { L.fillStyle = `rgba(12,10,20,${(0.55 * Math.min(1, (y - H) / 50)).toFixed(3)})`; L.fillRect(0, y, W, 1); }
  }
  // 배경 아래 30줄에서 가장 많이 쓴 어두운 색 (길) + 조금 밝은·어두운 색
  function roadColor(bg) {
    const d = bg.getContext('2d').getImageData(0, (H - 30) * HD, W * HD, 30 * HD).data, n = {};
    for (let i = 0; i < d.length; i += 4 * 7) { const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; if (l > 170 || d[i + 3] < 200) continue; const k = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; n[k] = (n[k] || 0) + 1; }
    const best = Number(Object.keys(n).sort((p, q) => n[q] - n[p])[0] || 0x3a3448);
    const r = (best >> 16) & 255, g = (best >> 8) & 255, bl = best & 255, hex = (k) => '#' + [r, g, bl].map((v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0')).join('');
    return { base: hex(1), dark: hex(0.82), light: hex(1.25) };
  }
  const t0 = () => performance.now() / 1000;
  // 업그레이드 "미리 보기": 3초 동안 다음 생김새를 장면에 (S.lookPrev = { id, tier, until })
  const lookT = (s, id) => (S.lookPrev && S.lookPrev.id === id && performance.now() < S.lookPrev.until ? S.lookPrev.tier : D.upLook(id, s.lv[id]).tier);
  S.lookT = lookT;
  // ── 구경꾼 (북적 게이지만큼 아래 길에 모여요, 살짝 어둡게 = 줄 선 손님과 구별) ──
  S.crowd = [];
  const dimCust = (type, f) => { const c = A.cached('dim:' + type + ':' + f, 30 * HD, 36 * HD, (x) => {
    const src = A.cust(type, f); x.drawImage(src, 0, 0);
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(24,18,36,.42)'; x.fillRect(0, 0, src.width, src.height);
  }); c.lw = 30; c.lh = 36; return c; };
  function drawCrowd(s, rt, t, dt) {
    const want = Math.round((G.jackpotOn(rt) ? 1 : rt.buzz || 0) * D.BUZZ.crowd);
    const here = S.crowd.filter((c) => !c.leave);
    if (here.length < want && Math.random() < dt * 6) {
      const from = Math.random() < 0.5 ? -1 : 1, types = D.CUSTOMERS.filter((c) => !c.rare);
      const type = types[Math.floor(Math.random() * types.length)].id;
      S.crowd.push({ type, x: from < 0 ? -14 : 174, tx: 10 + ((S.crowd.length * 47 + Math.random() * 30) % 140), y: 16 + Math.random() * 8, ph: Math.random() * 6, from });
    } else if (here.length > want && Math.random() < dt * 2) { const c = here[0]; c.leave = true; c.tx = c.from < 0 ? -20 : 180; }
    S.crowd.sort((a, b) => a.y - b.y);
    for (const c of S.crowd) {
      const d = c.tx - c.x, moving = Math.abs(d) > 0.6;
      if (moving) c.x += Math.sign(d) * Math.min(Math.abs(d), 46 * dt);
      const f = moving ? (Math.floor(t * 8 + c.ph) % 2) + 1 : 0;
      const bob = !moving && G.jackpotOn(rt) ? -Math.abs(Math.sin(t * 9 + c.ph)) * 2 : 0; // 대박 땐 들썩들썩
      A.put(L, dimCust(c.type, f), q4(c.x - 15), q4(146 - 35 + c.y + bob));
      if (!moving && Math.random() < dt * 0.25) S.parts.push({ kind: Math.random() < 0.5 ? 'heart' : 'spark', x: c.x, y: 111 + c.y - 4, vy: -10, t: 0, life: 0.8 });
    }
    S.crowd = S.crowd.filter((c) => !(c.leave && Math.abs(c.tx - c.x) < 1));
  }
  function present(s, t, rt) {
    X.imageSmoothingEnabled = cv.width < low.width; // 화면이 그림판보다 작으면 부드럽게 줄여요
    X.imageSmoothingQuality = 'high';
    X.setTransform(1, 0, 0, 1, 0, 0);
    X.clearRect(0, 0, cv.width, cv.height);
    // 화면 흔들림: 장면·글자를 통째로 조금씩 밀어요 (점점 잦아들게)
    const sh = s && J.shT > 0 && J.shDur > 0 ? J.shAmp * (J.shT / J.shDur) * k : 0;
    if (sh) X.setTransform(1, 0, 0, 1, Math.round(NG.rand(-sh, sh)), Math.round(NG.rand(-sh, sh)));
    X.drawImage(low, 0, (S.view.top + TOPX) * HD, W * HD, S.view.rows * HD, 0, 0, cv.width, cv.height);
    if (!s) {
      if (S.panel === 'poster') { txt('고양이를 찾습니다', 71, 39, 12, '#2a2530'); txt('회색 줄무늬 · 콩이', 71, 74, 9, '#4a4458'); }
      if (S.panel === 'cart' || S.panel === 'end') txt('냥어빵', 80, 52.5, 11, '#a83a3a');
      return;
    }
    const C = A.CART;
    // 달력 아래 D-day (생일까지 사흘 남으면 빨갛게)
    if (S.calBox) { const b = S.calBox; txt(b.text, b.x + 0.5, b.y, b.text.length > 4 ? 7 : 8, b.hot ? '#ffd0c8' : '#fff3dc', b.hot ? '#a8302a' : '#3a282c'); }
    // 간판
    const gold = (S.preview && S.preview.sign !== undefined ? S.preview.sign : s.cos.equip.sign) === 'goldsign';
    const sTier = lookT(s, 'sign');
    if (gold) txt('냥어빵', 80, 52.5, 11, '#7a4a10');
    else if (sTier === 1) txt('냥어빵', 80, 52.5, 11, '#ffe0f2', '#ff4fa3');
    else if (sTier >= 2) txt('냥어빵', 80, 52.5, 11, sTier === 3 ? `hsl(${Math.floor(t * 90) % 360},90%,70%)` : '#ffd25a', '#2a2530');
    else txt('냥어빵', 80, 52.5, 11, '#a83a3a');
    if (S.caseFull && rt.molds.length) for (const [cx, cw] of casesOf(s)) txt('가득!', cx + cw / 2, C.bodyY + 1, 9, '#fff3b0', '#2a2530');
    if (plateOn(s)) plateBadge(s, t);
    courageBar(s);
    if (S.zoom) X.drawImage(zoomCv, 0, (S.view.top + TOPX) * HD, W * HD, S.view.rows * HD, 0, 0, cv.width, cv.height);
    // 누를 때 번 돈 (지글지글 풍선 위로 살짝 떠올라요)
    if (S.tapNum) {
      const n = S.tapNum; n.t += 1 / 60;
      if (n.t > 0.75 || !rt.molds[n.i]) S.tapNum = null;
      else { const p = moldPos(s, n.i), pop = n.t < 0.08 ? 1.25 : 1; txt(n.text, NG.clamp(p.x + 4.5, 16, W - 16), p.y - 35 - n.t * 7, 9.5 * pop, n.sp ? '#ffd0f0' : '#ffe14d', n.sp ? '#6a1a5a' : '#2a2530'); }
    }
    for (const o of orders) drawOrder(o);
    // 업그레이드 미리 보기 띠
    if (S.lookPrev && performance.now() < S.lookPrev.until && !S.stage) txt(`미리 보기 · ${S.lookPrev.name}`, 80, Math.max(S.view.top + 14, 30), 12, '#fff3b0', '#2a2530');
    // 대박 동안: 리어카 위에 "대박! ×2" 띠가 계속 (한 칸짜리 글씨에 밀리지 않게)
    if (G.jackpotOn(rt) && !S.stage) { const pulse = 1 + 0.06 * Math.sin(t * 10); txt(`대박! 손님 전부 ×${D.BUZZ.jackMul}`, 80, Math.max(S.view.top + 14, 30), 15 * pulse, '#ffe14d', '#5a3a10'); }
    // 콩이가 얼어붙으면 1번 줄 손님들이 "…" (줄이 멈췄다는 걸 보이게)
    if (rt.counter.shy && !S.stage) for (const c of rt.customers) if (!(c.lane || 0) && !c.haru && (c.state === 'queue' || c.state === 'walk') && c !== rt.counter.cust) txt('…', NG.clamp(c.x, 8, 152), 106 + Math.sin(t * 4 + c.id) * 0.8, 10, '#ffffff', '#2a2530');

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
    // 용기 도전: "해 볼래…!" 풍선 → 누르면 4초, 머리 위에 응원 막대와 남은 시간
    const ch = rt.chal, a0 = ch && !S.panel && !S.stage && !(NG.STORY && NG.STORY.playing) ? anchor(s, 'kongi') : null;
    if (a0 && ch.phase === 'ask') bubble('해 볼래…!', a0.x, a0.y - Math.abs(Math.sin(t * 5)) * 2, 10.5 * (1 + 0.1 * Math.sin(t * 8)), '#fff7d6', '#c9702a');
    if (a0 && ch.phase === 'go') {
      const f = ch.have / ch.need, left = Math.max(0, (ch.end - rt.t) / D.CHAL.sec), bw = 30 * k, bh = 4 * dpr, x0 = a0.x * k - bw / 2, y0 = (a0.y - 6 - S.view.top) * k;
      X.fillStyle = 'rgba(20,16,30,.85)'; rrect(x0 - 4 * dpr, y0 - 4 * dpr, bw + 8 * dpr, bh + 11 * dpr, 4 * dpr); X.fill();
      X.fillStyle = '#3e3850'; X.fillRect(x0, y0, bw, bh);
      X.fillStyle = '#ff8fb0'; X.fillRect(x0, y0, bw * f, bh);
      X.fillStyle = '#ffd25a'; X.fillRect(x0, y0 + bh + 2 * dpr, bw * left, 1.5 * dpr); // 남은 시간
      txt('응원해요!', a0.x, a0.y - 10 - Math.abs(Math.sin(t * 9)) * 1, 9, '#ffd0da', '#7a2a3a');
    }
    if (talk) {
      const a = anchor(s, 'kongi');
      if (a) bubble('할 말이 있대요!', a.x, a.y - Math.abs(Math.sin(t * 4)) * 1.5, 10 * (1 + 0.08 * Math.sin(t * 7)), '#fff0f3', '#d9556e');
    }
    if (wn && !talk && !big && !S.panel && !S.stage && !(NG.STORY && NG.STORY.playing) && !(shy && wn.cat === 'kongi') && !(L && L.cat === wn.cat)) {
      const a = anchor(s, wn.cat);
      if (a) {
        const left = wn.until - rt.t, blink = left < 5 ? 0.55 + 0.45 * Math.abs(Math.sin(t * 6)) : 1; // 사라지기 전엔 깜빡깜빡
        X.globalAlpha = blink;
        const age = rt.t - (wn.at || 0), grow = age < 0.25 ? 0.4 + (age / 0.25) * 0.75 : age < 0.4 ? 1.15 - ((age - 0.25) / 0.15) * 0.15 : 1;
        bubble(`${D.WANTS[wn.cat].ask}${s.stats.wants ? '' : ' 톡!'}`, a.x, a.y - Math.abs(Math.sin(t * 3)) * 1.2, 10 * grow, '#fff7d6', '#b0651c');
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
    if (S.preview && !S.panel) { const a = S.preview.cat && anchor(s, S.preview.cat); if (a) txt('미리 보기', a.x, a.y - 3 - Math.abs(Math.sin(t * 4)), 9, '#fff3b0', '#c0392b'); }
    if (S.fx.flash > 0) { S.fx.flash -= 1 / 60; X.fillStyle = `rgba(255,252,235,${Math.min(1, S.fx.flash * 1.7)})`; X.fillRect(0, 0, cv.width, cv.height); }
    if (sh) X.setTransform(1, 0, 0, 1, 0, 0);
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
  // 우다다 외침 (talk.js): 1 작게 · 2 노란 풍선 · 3 더 큰 노란 풍선 + 깡충 + 반짝이
  S.shout = (cat, text, lv) => {
    const ok = show({ kind: 'say', cat, text, life: lv >= 3 ? 2.2 : lv === 2 ? 1.8 : 1.3, pri: lv >= 2 ? 3 : 2, size: lv >= 3 ? 12 : lv === 2 ? 11 : 10, bg: lv >= 2 ? (lv >= 3 ? '#ffe08a' : '#fff3b0') : undefined, ink: lv >= 2 ? '#5a2a10' : undefined });
    if (!ok || lv < 2) return;
    S.fx.hop[cat] = lv >= 3 ? 0.35 : 0.2; S.face(cat, 'yell', lv >= 3 ? 1.4 : 0.9);
    const g = NG.game, a = g && anchor(g.s, cat);
    if (a) for (let i = 0; i < (lv >= 3 ? 10 : 4); i++) S.parts.push({ kind: 'spark', x: a.x + NG.rand(-10, 10), y: a.y + NG.rand(-2, 8), vx: NG.rand(-24, 24), vy: NG.rand(-30, -10), t: 0, life: 0.6 });
  };
  // 잠깐 표정 바꾸기: yell(외침) · dizzy(어질어질) · smug(으쓱) · wink · tongue
  S.face = (cat, look, sec) => { if (cat) S.fx.face[cat] = { look, t: sec || 1.2 }; };
  // 고양이 둘이 주고받는 말 (앞 사람 말이 끝나면 대답)
  S.chat = (a, b, qa, rb) => { if (show({ kind: 'say', cat: a, text: qa, life: 2.2, pri: 2 })) setTimeout(() => { if (!S.panel) show({ kind: 'say', cat: b, text: rb, life: 2.4, pri: 2 }); }, 2300); };
  S.big = (text, color, opts) => show(Object.assign({ kind: 'big', text, color, size: 14, life: 1.6, pri: 4 }, opts || {}));
  // 이어 누르기 (땀방울·빠른 앞발): 1.3초 안에 또 누르면 이어져요
  function tapRun(seat) { const n = t0(), r = S.tapRun; if (!r || n - r.last > 1.3) S.tapRun = { start: n, last: n, seat }; else { r.last = n; r.seat = seat; } }
  const SP_YAY = ['이거야!!', '이거예요!!', '특제다!!', '찾았다!!', '우와아!!', '이 냄새야!!', '바로 이거!!', '꺄아 특제!!'];
  S.onEvent = function (s, rt, e) {
    const C = A.CART;
    if (e.type === 'coin') {
      // 번 돈 숫자는 장면에 안 써요 (말풍선에 가려서). 동전이 위 돈 칸으로 날아가고 거기서 "+○냥" (UI.coinFly)
      const cx = NG.clamp(e.x, 24, 136);
      if (e.spHit) {
        // 찾던 특제! 그 특제가 손님 위로 크게 떠오르고, 동전 분수, 손님이 "이거야!!"
        const tier = G.specialTier(s);
        S.parts.push({ kind: 'spsold', tier, x: cx, y: 106, t: 0, life: 1.3 });
        for (let j = 0; j < 22; j++) if (S.parts.length < 200) S.parts.push({ kind: 'coin', c: j % 2 ? '#ffd25a' : '#ff9ec2', x: cx, y: 104, vx: NG.rand(-34, 34), vy: NG.rand(-60, -30), g: 95, t: 0, life: 1.1 });
        S.talk(e.id, SP_YAY[Math.floor(Math.random() * SP_YAY.length)], 1.8);
        S.face(s.pos.counter, 'smug', 1.6);
        // 찾던 특제를 받는 순간: 멈칫 → 쿵 흔들 → 분홍·금빛 파동 세 겹, 손님이 펄쩍
        S.hitStop(0.09); S.shake(2.2, 0.3); S.custHop(e.id);
        wave(cx, 106, '#ffe14d', 0.45, 18); wave(cx, 106, '#ff9ec2', 0.4, 13, 0.05); wave(cx, 106, '#ffffff', 0.32, 8, 0.1);
        if (NG.AUDIO) NG.AUDIO.fx('special');
      }
      else if (e.jack) { for (let j = 0; j < 5; j++) S.parts.push({ kind: 'coin', c: '#f2c94c', x: e.x, y: 106, vx: NG.rand(-18, 18), vy: NG.rand(-36, -20), g: 90, t: 0, life: 0.8 }); }
      else if (e.manual) { for (let j = 0; j < 2; j++) S.parts.push({ kind: 'coin', c: '#f2c94c', x: e.x, y: 108, vx: NG.rand(-12, 12), vy: NG.rand(-28, -16), g: 90, t: 0, life: 0.6 }); }
      // 콩이가 받은 손님은 값을 더 내요 = 분홍 동전 "콩이 팁" (2026-12-10: 이득이 돈에 섞여 안 보였어요)
      if (e.kongi) {
        for (let j = 0; j < 2; j++) S.parts.push({ kind: 'coin', c: '#ff9ec2', x: cx, y: 106, vx: NG.rand(-14, 14), vy: NG.rand(-30, -18), g: 90, t: 0, life: 0.7 });
        const now = performance.now();
        if (now - (S.tipAt || 0) > 20000) { S.tipAt = now; S.float(`콩이 팁 ×${G.kongiTip(s)}`, cx, 98, { color: '#ffc4dc', size: 9, life: 1.4, pri: 1 }); }
      }
      if (e.regular) S.parts.push({ kind: 'heart', x: e.x - 2, y: 110, vy: -12, t: 0, life: 1.2 });
      else if (Math.random() < 0.3) S.parts.push({ kind: 'heart', x: e.x + NG.rand(-3, 3), y: 106, vy: -9, t: 0, life: 1.0 }); // 맛있겠다! 손님 하트
      // 주문대 고양이가 봉투를 건네고 꾸벅 (손으로 건넨 건 봉투가 이미 날아갔어요)
      const bc = s.pos.counter;
      if (bc && !S.stage) {
        S.fx.bow[bc] = 0.45;
        if (!e.manual && S.parts.length < 170) S.parts.push({ kind: 'bag', sp: !!e.sp, x0: A.CART.catX.counter + 16, y0: 86, x1: NG.clamp(e.x, 16, 150), y1: 118, t: 0, life: 0.3 });
      }
      // 가끔 주문대 고양이가 손님에게 한마디 (손님 종류에 맞춰)
      const cp = s.pos.counter, now = performance.now();
      if (NG.TALK && cp && !S.panel && !e.spHit && now - (S.serveSayAt || 0) > 14000 && Math.random() < 0.22) {
        const c = rt.customers.find((q) => q.id === e.id), ctx = NG.TALK.ctx(s, rt, cp);
        if (c && !c.haru) { ctx.cust = c.type; ctx.menu = (D.MENUS.find((m) => m.id === c.menu) || D.MENUS[0]).name; }
        if (S.say(cp, NG.TALK.serve(cp, ctx), 2.2, 2)) S.serveSayAt = now;
      }
    }
    if (e.type === 'eat') { S.fx.eatT = 1.6; }
    if (e.type === 'coin') S.decoWork(s, 'price', 3);
    if (e.type === 'order') S.decoWork(s, 'cust', 3);
    if (e.type === 'bake') { S.decoWork(s, 'bake', 2.5); if (Math.random() < 0.3) S.decoWork(s, 'tray', 4); }
    if (e.type === 'tapBake') S.decoWork(s, 'tap', 1.5);
    if (e.type === 'cvMini' || e.type === 'brave') { S.decoWork(s, 'courage', 1); if (G.has(s, 'wordbook')) S.fx.pageT = 0.6; }
    if (e.type === 'goldfish') {
      // 황금 붕어빵이 팔렸어요: 금화 분수 + 큰 글씨
      for (let j = 0; j < 18; j++) if (S.parts.length < 170) S.parts.push({ kind: 'coin', c: '#f2c94c', x: e.x, y: 104, vx: NG.rand(-26, 26), vy: NG.rand(-50, -26), g: 90, t: 0, life: 1.0 });
      S.big('황금 붕어빵!', '#ffd25a', { stroke: '#5a3a10', size: 14, life: 1.8 });
      S.hitStop(0.07); S.shake(1.8, 0.25); wave(e.x, 106, '#ffe14d', 0.42, 16);
    }
    if (e.type === 'tapBake') {
      // 누르면 그 틀이 바로 구워져 진열장으로 우다다다 (특제는 반짝이며)
      const p = moldPos(s, e.i), tier = D.upLook('paw', s.lv.paw).tier, spT = G.specialTier(s);
      pawFx(s, rt, e.i, p, tier);
      S.pressMold(e.i);
      // 다 익어 반짝이던 틀을 누르면 "딱 좋아!": 아주 잠깐 멈칫 + 살짝 흔들 + 금빛 파동 두 겹
      if (e.ripe) {
        S.hitStop(0.05); S.shake(0.7, 0.14);
        wave(p.x + 4.5, p.y + 3, '#ffe14d', 0.32, 13); wave(p.x + 4.5, p.y + 3, '#ffffff', 0.26, 8, 0.04);
        for (let j = 0; j < 6; j++) if (S.parts.length < 190) S.parts.push({ kind: 'star', x: p.x + 4.5, y: p.y + 2, vx: NG.rand(-26, 26), vy: NG.rand(-30, -8), g: 40, t: 0, life: 0.5 });
      }
      if (e.sp) wave(p.x + 4.5, p.y + 3, '#ff9ec2', 0.3, 10);
      tapRun(G.bakers({ pos: posOf(s) })[e.i % G.bakers({ pos: posOf(s) }).length]);
      S.paws.push({ i: e.i, t: 0, life: 0.35, tier }); if (S.paws.length > 6) S.paws.shift();
      const show = Math.min(e.n, 6);
      const [cx0, cw0] = casesOf(s)[S.caseFor(s, p.x)];
      // 보통 붕어빵은 진열장으로, 특제는 반짝이며 금빛 접시로
      for (let k = 0; k < show; k++) {
        if (S.parts.length >= 160) break;
        const sp = k < e.sp, ps = sp ? S.plateSpot(Math.max(0, (s.traySp || 1) - 1 - k)) : null;
        S.parts.push({ kind: 'bread', sp: sp ? spT : 0, x0: p.x + 1 + k, y0: p.y - 1, x1: sp ? ps.x - 2 : cx0 + 4 + Math.random() * (cw0 - 10), y1: sp ? ps.y - 1 : A.CART.bodyY + 9 + Math.random() * 4, t: 0, delay: k * 0.06, life: (sp ? 0.55 : 0.42) + k * 0.06, arc: sp ? 14 : 9 + k * 1.5 });
      }
      if (e.sp) S.fx.plateFlash = 0.5;
      S.tapNum = { text: e.sp ? `특제 +${e.sp}!` : e.ripe ? `딱 좋아! +${e.n}개` : `+${e.n}개`, i: e.i, t: 0, sp: !!e.sp };
    }
    if (e.type === 'trayFull') {
      S.fx.caseFlash = 0.45;
      const now = performance.now();
      if (now - (S.fullAt || 0) > 2500) { S.fullAt = now; S.float('진열장 가득! 주문대를 눌러 건네요', 80, A.CART.bodyY - 2, { color: '#fff3b0', size: 10, life: 1.6, pri: 3 }); }
    }
    if (e.type === 'needBread') {
      const now = performance.now();
      if (now - (S.needAt || 0) > 2000) { S.needAt = now; S.float('붕어빵이 없어요! 틀을 눌러요', 80, A.CART.bodyY - 2, { color: '#ffd0da', size: 10, life: 1.5, pri: 3 }); }
    }
    if (e.type === 'tapServe') {
      // 누를 때마다 붕어빵 한 개가 손님에게 휙 (진열장이 비었으면 주문대 고양이 손에서 막 구운 것)
      const [gx0, gw0] = casesOf(s)[Math.min(e.lane || 0, casesOf(s).length - 1)], tx = NG.clamp(e.x, 16, 150);
      const ps = e.sp ? S.plateSpot(s.traySp || 0) : null;
      const fx0 = ps ? ps.x : e.quick ? A.CART.catX.counter + 16 : gx0 + gw0 / 2, fy0 = ps ? ps.y : e.quick ? 86 : A.CART.bodyY + 6;
      if (e.done) S.parts.push({ kind: 'bag', sp: !!e.sp, x0: fx0, y0: fy0, x1: tx, y1: 118, t: 0, life: 0.24 });
      else if (S.parts.length < 170) S.parts.push({ kind: 'bread', sp: e.sp ? G.specialTier(s) : 0, x0: fx0, y0: fy0, x1: tx - 3, y1: 114, t: 0, life: 0.22, arc: 9 });
      if (e.sp) S.fx.plateFlash = 0.4;
      if (e.quick) for (let k = 0; k < 3; k++) S.parts.push({ kind: 'spark', x: fx0 + NG.rand(-3, 3), y: fy0 - 2, vx: NG.rand(-10, 10), vy: NG.rand(-18, -8), t: 0, life: 0.35 });
      if (e.done) for (let k = 0; k < 5; k++) S.parts.push({ kind: 'spark', x: tx + NG.rand(-4, 4), y: 116 + NG.rand(-3, 3), vx: NG.rand(-14, 14), vy: NG.rand(-20, -8), t: 0, life: 0.5 });
      const cp = s.pos.counter; if (cp) S.fx.hop[cp] = 0.18;
      S.custHop(e.id);
      // 주문을 다 채우면 손님 발밑에 파동, 콤보 10·20·30…마다 멈칫 + 흔들 + 큰 파동
      if (e.done) wave(tx, 118, '#fff3b0', 0.28, 9);
      if (e.combo && e.combo % 10 === 0) { S.hitStop(0.04); S.shake(1, 0.2); wave(tx, 112, '#ffe14d', 0.4, 16); }
      tapRun('counter');
      if (e.combo >= 3) S.combo = { n: e.combo, at: t0() };
      if (NG.AUDIO) NG.AUDIO.fx('tapCoin', e.combo || 1);
    }
    if (e.type === 'jackpot') {
      // 대박! 금화가 하늘에서 쏟아지고 큰 글씨
      for (let j = 0; j < 46; j++) S.parts.push({ kind: 'coin', c: j % 3 ? '#f2c94c' : '#ffe9a0', x: NG.rand(6, 154), y: S.view.top + NG.rand(-20, 10), vx: NG.rand(-8, 8), vy: NG.rand(14, 44), g: 70, t: 0, life: NG.rand(1.2, 2) });
      // 대박 터지는 순간: 크게 멈칫 + 번쩍 + 쾅 흔들, 리어카 한가운데서 파동
      S.hitStop(0.12); S.shake(3, 0.45); S.fx.flash = Math.max(S.fx.flash || 0, 0.22);
      wave(80, 95, '#ffe14d', 0.6, 40); wave(80, 95, '#ffffff', 0.5, 28, 0.08);
      if (NG.AUDIO) NG.AUDIO.fx('rush');
    }
    if (e.type === 'tapCall') {
      const cp = s.pos.counter;
      if (cp) { S.fx.hop[cp] = 0.3; if (performance.now() - (S.callAt || 0) > 900) { S.callAt = performance.now(); S.say(cp, e.pulled ? '이쪽이에요~!' : '어서 오세요~!', 1.2, 2); } }
    }
    if (e.type === 'stage') {
      // 용기 단계가 올라요: 얼음이 와장창 깨지고 콩이가 폴짝, 새 이름
      const kp = where(s, 'kongi'), kx = kp ? A.CART.catX[kp] + 16 : 80;
      for (let i = 0; i < 26; i++) S.parts.push({ kind: 'spark', x: kx + NG.rand(-14, 14), y: 70 + NG.rand(-10, 14), vx: NG.rand(-36, 36), vy: NG.rand(-40, -6), t: 0, life: 0.9 });
      for (let i = 0; i < 10; i++) S.parts.push({ kind: 'heart', x: kx + NG.rand(-12, 12), y: 74, vx: NG.rand(-10, 10), vy: NG.rand(-24, -12), t: 0, life: 1.4 });
      S.fx.hop.kongi = 0.5;
      S.big(`${D.COURAGE_NAMES[e.lv !== undefined ? e.lv : e.stage] || '콩이'}!`, '#ffd0da', { size: 15, life: 2.2, stroke: '#7a2a3a' });
      S.hitStop(0.12); S.shake(2.4, 0.4); wave(kx, 76, '#ff9ec2', 0.55, 26); wave(kx, 76, '#ffffff', 0.45, 16, 0.08);
    }
    if (e.type === 'bake') {
      const p = moldPos(s, e.i);
      for (let i = 0; i < 2; i++) S.parts.push({ kind: 'spark', x: p.x + 4 + i * 2, y: p.y - 1, vy: -14, vx: (i - 0.5) * 8, t: 0, life: 0.5 });
      // 다 구운 붕어빵이 진열장으로 쏙
      const [bx0, bw0] = casesOf(s)[S.caseFor(s, p.x)];
      if (S.parts.length < 60) S.parts.push({ kind: 'bread', x0: p.x + 2, y0: p.y - 1, x1: bx0 + 8 + Math.random() * (bw0 - 18), y1: A.CART.bodyY + 9, x: p.x, y: p.y, t: 0, life: 0.5 });
    }
    if (e.type === 'cosTalk') {
      const ct = D.COS_TALK[e.cos]; if (!ct) return;
      S.talk(e.cust, ct.cust[Math.floor(Math.random() * ct.cust.length)], 2.2);
      setTimeout(() => { S.say(e.cat, ct.cat[Math.floor(Math.random() * ct.cat.length)], 2.2, 3); S.fx.happy[e.cat] = 1; S.fx.hop[e.cat] = 0.3; const a = anchor(s, e.cat); if (a) for (let i = 0; i < 4; i++) S.parts.push({ kind: 'heart', x: a.x + NG.rand(-6, 6), y: a.y + 6, vy: -12, t: 0, life: 1 }); }, 1700);
    }
    if (e.type === 'cosGift') { S.fx.hop.kongi = 0.5; }
    if (e.type === 'chalTap') {
      const kp = where(s, 'kongi'); if (kp) { const kx = A.CART.catX[kp] + 16; S.fx.hop.kongi = 0.15; S.parts.push({ kind: 'heart', x: kx + NG.rand(-8, 8), y: 70, vx: NG.rand(-8, 8), vy: NG.rand(-22, -12), t: 0, life: 0.7 }); wave(kx, 74, '#ffb3c6', 0.22, 7); }
    }
    if (e.type === 'brave') {
      // 해냈어요: 콩이가 또박또박 "어서 오세요!" + 하트·반짝이 + 손님이 큰돈
      const kp = where(s, 'kongi'), kx = kp ? A.CART.catX[kp] + 16 : 80;
      for (let i = 0; i < 16; i++) S.parts.push({ kind: i % 2 ? 'heart' : 'spark', x: kx + NG.rand(-12, 12), y: 72 + NG.rand(-6, 8), vx: NG.rand(-24, 24), vy: NG.rand(-32, -10), t: 0, life: 1.0 });
      for (let j = 0; j < 10; j++) S.parts.push({ kind: 'coin', c: '#f2c94c', x: kx, y: 90, vx: NG.rand(-26, 26), vy: NG.rand(-44, -22), g: 90, t: 0, life: 0.9 });
      S.fx.hop.kongi = 0.4;
      S.hitStop(0.08); S.shake(1.5, 0.25); wave(kx, 76, '#ff9ec2', 0.42, 18);
      // 하트 몇 개를 받았는지 크게 (연속으로 해낼수록 늘어요)
      if (e.prog) S.big(`어서 오세요! ${"♥".repeat(Math.min(4, e.hearts || 1))}${e.streak >= 2 ? ` ${e.streak}연속!` : ''}`, '#ffd0da', { size: 13, life: 1.9, stroke: '#7a2a3a' });
    }
    if (e.type === 'cheer') {
      const kp = where(s, 'kongi'), kx = A.CART.catX[kp];
      S.fx.pageT = 0.6; // 말문 공책이 한 장 넘어가요
      // 얼음이 깨지듯 조각이 튀고, 콩이 위에 크게 "어서 오세요!"와 용기가 얼마나 찼는지
      for (let i = 0; i < 10; i++) S.parts.push({ kind: 'spark', x: kx + 4 + Math.random() * 24, y: 66 + Math.random() * 20, vx: NG.rand(-20, 20), vy: NG.rand(-26, -8), t: 0, life: 0.7 });
      const pg = e.prog;
      S.big(pg ? `어서 오세요! ♥ ${pg.have - (pg.from || 0)}/${pg.need - (pg.from || 0)}` : '어서 오세요!', '#ffd0da', { size: 13, life: 1.6, stroke: '#7a2a3a' });
      S.fx.hop.kongi = 0.35;
    }
    if (e.type === 'fever') {
      for (let i = 0; i < 24; i++) S.parts.push({ kind: 'heart', x: 20 + Math.random() * 120, y: 70 + Math.random() * 30, vx: NG.rand(-8, 8), vy: NG.rand(-22, -10), t: 0, life: 1.4 });
      S.big('신바람 타임!', '#ffd25a', { size: 16, life: 2.2 });
    }
    if (e.type === 'gift') { for (let i = 0; i < 8; i++) S.parts.push({ kind: 'spark', x: e.x + NG.rand(-6, 6), y: 120 + NG.rand(-8, 8), vy: -18, t: 0, life: 1 }); }
    if (e.type === 'thought' && !S.panel) {
      // 정해 둔 혼잣말 반, 조각을 이어 붙인 말 반. 자리에 고양이가 둘 이상이면 가끔 수다
      const TK = NG.TALK, here = Object.values(s.pos).filter(Boolean), r = Math.random();
      if (TK && here.length >= 2 && r < 0.35) {
        const a = here[Math.floor(Math.random() * here.length)], others = here.filter((c) => c !== a), b = others[Math.floor(Math.random() * others.length)];
        const [qa, rb] = TK.chat(s, rt, a, b); S.chat(a, b, qa, rb);
      } else if (TK && r < 0.75 && here.includes(e.cat)) S.say(e.cat, TK.idle(e.cat, s, rt), 3.2);
      else S.say(e.cat, e.text, 3.4);
    }
    if (e.type === 'haruFront') { S.fx.haruBang = 1.4; S.shake(0.6, 0.15); } // 콩이가 화들짝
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
    if (id === 'paw' && newLook && NG.TALK) NG.TALK.pendUnlock(); // 다음에 누르면 "○○ 손맛 해금!!"
    if (newLook) S.big(`${newLook}${NG.josa(newLook, '으로', '로')} 바뀌었어요!${gain > 0 ? ' 분당 +' + NG.fmt(gain) : ''}`, '#ffd25a', { stroke: '#3b2418', size: 13, life: 2.4 });
    else S.big(gain > 0 ? `분당 +${NG.fmt(gain)}!` : '좋아졌어요!', '#9be38a', { stroke: '#1f2a1a' });
    const C = A.CART;
    const molds = () => (NG.game ? NG.game.rt.molds.map((m, i) => moldPos(s, i)) : []);
    const spots = { heat: molds, mold: molds, paw: molds, tray: () => [{ x: 72, y: C.bodyY + 4 }, { x: 88, y: C.bodyY + 4 }], sign: () => [{ x: 64, y: 50 }, { x: 88, y: 50 }], dough: () => [{ x: 30, y: C.bodyY + 6 }, { x: 44, y: C.bodyY + 6 }] };
    const n = newLook ? 9 : 3;
    for (const p of (spots[id] || spots.dough)()) for (let i = 0; i < n; i++) S.parts.push({ kind: 'spark', x: p.x + 2 + Math.random() * 6, y: p.y + Math.random() * 4, vx: NG.rand(-6, 6) * (newLook ? 2 : 1), vy: NG.rand(-16, -8) * (newLook ? 1.4 : 1), t: 0, life: newLook ? 1.1 : 0.7 });
  };
  // 냥 꾸러미를 받으면: 하늘에서 금화가 우수수 + 큰 글씨
  S.packRain = function (amount) {
    for (let j = 0; j < 40; j++) S.parts.push({ kind: 'coin', c: j % 3 ? '#f2c94c' : '#ffe9a0', x: NG.rand(10, 150), y: NG.rand(-30, 10), vx: NG.rand(-8, 8), vy: NG.rand(10, 40), g: 70, t: 0, life: NG.rand(1.2, 1.9) });
    S.shake(1.5, 0.3);
    if (NG.UI && NG.UI.coinFly) NG.UI.coinFly(amount, { lx: 80, ly: 70 }, { n: 10, big: true });
  };
  S.wantPop = function (cat) {
    const a = NG.game && anchor(NG.game.s, cat); if (!a) return;
    for (let i = 0; i < 12; i++) { const an = (i / 12) * Math.PI * 2; S.parts.push({ kind: 'spark', x: a.x + Math.cos(an) * 6, y: a.y - 6 + Math.sin(an) * 3, vx: Math.cos(an) * 30, vy: Math.sin(an) * 18 - 6, t: 0, life: 0.45 }); }
    wave(a.x, a.y - 6, '#fff3b0', 0.3, 11); // 말풍선이 퐁 터지는 파동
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
  // 2026-12-10 넓힘 (사용자: 네 손가락으로 난타하면 헛손질이 많음): 틀 ±8×9 → ±9×10.5, 고양이 위아래 4칸씩·양옆 2칸씩,
  // 진열장 양옆 3칸·아래 4칸, 그리고 리어카 앞판 어디를 눌러도 가장 가까운 진열장(= 건네기)
  S.hit = function (s, rt, p) {
    const C = A.CART;
    if (rt.notebook && p.x >= 54 && p.x <= 68 && p.y >= 80 && p.y <= 95) return { kind: 'notebook' };
    let best = null, bd = 1e9;
    rt.molds.forEach((m, i) => {
      const q = moldPos(s, i); const dx = p.x - (q.x + 4.5), dy = p.y - (q.y + 3);
      const d = dx * dx + dy * dy; if (d < bd && Math.abs(dx) < 9 && Math.abs(dy) < 10.5) { bd = d; best = { kind: 'mold', i }; }
    });
    if (best) return best;
    for (const pos of ['left', 'counter', 'right']) {
      if (!s.pos[pos]) continue;
      if (p.x >= C.catX[pos] && p.x <= C.catX[pos] + 32 && p.y >= 58 && p.y <= 94) return { kind: 'cat', id: s.pos[pos] };
    }
    for (const id of s.hired) {
      const st = stationAt(id); if (!st) continue;
      const w = 32 * st.sc, h = 30 * st.sc;
      if (p.x >= st.x && p.x <= st.x + w && p.y >= st.y && p.y <= st.y + h) return { kind: 'cat', id };
    }
    const cs = casesOf(s);
    for (let k = 0; k < cs.length; k++) if (p.x >= cs[k][0] - 3 && p.x <= cs[k][0] + cs[k][1] + 3 && p.y >= 94 && p.y <= 118) return { kind: 'case', lane: k };
    // 리어카 앞판 (진열장 사이·옆): 가장 가까운 진열장
    if (cs.length && p.y >= 92 && p.y <= 118 && p.x >= cs[0][0] - 14 && p.x <= cs[cs.length - 1][0] + cs[cs.length - 1][1] + 14) {
      let k0 = 0, kd = 1e9;
      cs.forEach((c, k) => { const d = Math.abs(p.x - (c[0] + c[1] / 2)); if (d < kd) { kd = d; k0 = k; } });
      return { kind: 'case', lane: k0 };
    }
    for (const c of rt.customers) if (!c.haru && Math.abs(p.x - c.x) < 8 && p.y > 108 && p.y < 148) return { kind: 'cust', c };
    return null;
  };
})();
