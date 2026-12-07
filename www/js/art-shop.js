// 가게 단계 그림: 단계마다 배경·건물이 바뀌어요 (2 작은 가게 ~ 7 우주정거장. 0·1은 scene.js의 골목 그대로)
// 알바 고양이 일자리(창문·상자), 리어카 옆 조립 중인 자전거도 여기서 그려요
// 화면이 작으면 장면 위쪽(하늘)이 잘려요: 단계가 바뀐 게 잘 보이도록 양옆·고양이 뒤 벽·바닥을 주로 바꿔요
(function () {
  const A = NG.ART;
  const W = 160;
  const F = (x, c, px, py, w, h) => { x.fillStyle = c; x.fillRect(px, py, w, h); };
  const hash = (a, b) => Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1;
  // 시간대 색: 낮엔 그대로, 저녁·밤엔 어둡게 (불 켜진 창은 그대로 밝게)
  const toneOf = (tod) => { const k = tod === 'day' ? 1 : tod === 'dusk' ? 0.8 : 0.6; return (c) => (k === 1 ? c : A.shade(c, k)); };
  // 알바 고양이가 들어갈 창문 자리 (골목 그림의 창문과 같은 자리): 왼쪽 라떼, 오른쪽 까망
  A.WIN = { left: [2, 48, 14, 20], right: [147, 47, 12, 18] };

  function glass(x, T, px, py, w, h, lit) {
    const g = lit ? ['#ffe3a3', '#f2c879', '#e0a85a'] : [T('#b9d6ee'), T('#94bce0'), T('#7aa0c8')];
    F(x, g[1], px, py, w, h); F(x, g[0], px, py, w, Math.max(1, h * 0.22)); F(x, g[2], px, py + h - 1, w, 1);
    if (!lit) { F(x, 'rgba(255,255,255,.4)', px + 1, py + 1, 0.5, h * 0.45); F(x, 'rgba(255,255,255,.25)', px + 2, py + 1, 0.25, h * 0.3); }
  }
  // 나무 창틀 창문
  function woodWin(x, T, r, lit, cross) {
    const [px, py, w, h] = r;
    F(x, T('#3b2418'), px - 1.25, py - 1.25, w + 2.5, h + 2.5); F(x, T('#6e3f24'), px - 1, py - 1, w + 2, h + 2); F(x, T('#a8673d'), px - 1, py - 1, w + 2, 0.5);
    glass(x, T, px, py, w, h, lit);
    if (cross) { F(x, T('#6e3f24'), px + w / 2 - 0.5, py, 1, h); F(x, T('#6e3f24'), px, py + h * 0.45, w, 1); }
    F(x, T('#5a3420'), px - 1.5, py + h + 1, w + 3, 1.25); F(x, T('#8a5533'), px - 1.5, py + h + 1, w + 3, 0.4); // 창턱
  }
  // 눈 쌓인 보도 (2·3단계): 네모 돌
  function sidewalk(x, T, base) {
    F(x, T(base), 0, 112, W, 38);
    for (let y = 112, row = 0; y < 150; y += 6, row++) {
      F(x, T(A.shade(base, 0.82)), 0, y, W, 0.4);
      for (let q = (row % 2) * 6; q < W; q += 12) F(x, T(A.shade(base, 0.86)), q, y, 0.4, 6);
    }
    for (let i = 0; i < 90; i++) F(x, T(A.shade(base, i % 2 ? 1.1 : 0.9)), (i * 47.3) % W, 113 + ((i * 29.7) % 36), 0.5, 0.25);
    snowLine(x, 112, 150);
  }
  function snowLine(x, y0, y1) {
    for (let q = 0; q < W; q += 0.25) {
      const hgt = 1.0 + 0.6 * Math.sin(q * 0.55) * Math.sin(q * 0.17 + 2) + 0.3 * Math.sin(q * 2.1);
      F(x, '#e9eef5', q, y0 - hgt, 0.25, hgt + 0.5);
      if (y1) { const h2 = 1.4 + 0.8 * Math.sin(q * 0.41 + 1) * Math.sin(q * 0.13); F(x, '#e9eef5', q, y1 - h2, 0.25, h2); }
    }
  }
  // 붕어빵 모양 (간판·깃발·탑)
  function fishShape(x, cx, cy, w, h, body, dark, eye) {
    for (let y = -h / 2; y < h / 2; y += 0.25) {
      const k = 1 - (2 * y / h) ** 2;
      const half = (w * 0.38) * Math.sqrt(Math.max(0, k));
      F(x, Math.abs(y) < h * 0.18 ? body : dark, cx - w * 0.12 - half, cy + y, half * 2, 0.25);
    }
    // 꼬리
    for (let i = 0; i < w * 0.3; i += 0.25) { const hh = (i / (w * 0.3)) * h * 0.45; F(x, dark, cx + w * 0.22 + i, cy - hh, 0.25, hh * 2); }
    if (eye) F(x, eye, cx - w * 0.36, cy - h * 0.12, Math.max(0.5, w * 0.06), Math.max(0.5, w * 0.06));
  }

  // ── 2 작은 가게 · 3 2층 붕어빵집: 회벽과 나무 기둥, 선반, 큰 창, 나무 문 ─────────
  function facade(x, tod, two) {
    const T = toneOf(tod), lit = tod !== 'day';
    const top = two ? 0 : 30;
    const wall = two ? '#f2d9a4' : '#eadcc0', wallS = two ? '#dfc188' : '#d6c4a2';
    F(x, T(wall), 0, top, W, 112 - top);
    for (let i = 0; i < 260; i++) F(x, T(i % 2 ? wallS : A.shade(wall, 1.04)), (i * 37.7) % W, top + ((i * 23.3) % (112 - top)), 0.5, 0.25);
    if (two) {
      // 2층: 창문 둘 + 꽃 화분, 작은 발코니 난간
      for (const px of [22, 118]) {
        woodWin(x, T, [px, 7, 20, 14], lit, true);
        F(x, T('#7a4a2c'), px - 1, 22.5, 22, 2.5);
        for (let i = 0; i < 7; i++) { F(x, ['#e0583c', '#f19aa8', '#f2c94c'][i % 3], px + 0.5 + i * 3, 21 - (i % 2), 1.5, 1.5); F(x, T('#3f8a5a'), px + i * 3, 22, 2.5, 0.75); }
      }
      F(x, T('#5a3420'), 0, 26, W, 1); for (let px = 1; px < W; px += 3) F(x, T('#6e3f24'), px, 27, 0.75, 4); F(x, T('#5a3420'), 0, 30.5, W, 1.25);
      // 2층 간판: 큰 붕어빵
      fishShape(x, 80, 15, 22, 9, '#f2b35a', '#d98a3a', '#3b2418');
    }
    // 처마 들보
    F(x, T('#5a3420'), 0, 31.5, W, 3); F(x, T('#a8673d'), 0, 31.5, W, 0.6);
    // 아래 나무 판자벽
    F(x, T('#8a5533'), 0, 92, W, 20);
    for (let px = 0; px < W; px += 6) { F(x, T('#6e3f24'), px, 92, 0.5, 20); F(x, T('#a8673d'), px + 0.5, 92, 0.4, 20); }
    F(x, T('#5a3420'), 0, 91, W, 1.25);
    // 기둥
    for (const px of [18, 140]) { F(x, T('#4a2c1c'), px - 0.25, 34, 3, 78); F(x, T('#7a4a2c'), px, 34, 2.5, 78); F(x, T('#a8673d'), px + 0.4, 34, 0.6, 78); }
    // 선반: 팥 단지·붕어빵 상자·유리병 (고양이 머리 위 벽)
    for (const [sx, ex] of [[22, 56], [104, 138]]) {
      F(x, T('#4a2c1c'), sx, 58.5, ex - sx, 1.75); F(x, T('#a8673d'), sx, 58.5, ex - sx, 0.5);
      for (let i = 0; sx + 2 + i * 7 < ex - 4; i++) {
        const jx = sx + 2 + i * 7, kind = (i + (sx > 80 ? 1 : 0)) % 3;
        if (kind === 0) { F(x, T('#b85a44'), jx, 53.5, 4.5, 5); F(x, T('#d9745a'), jx, 53.5, 1, 5); F(x, T('#e8d2a8'), jx + 0.5, 52.5, 3.5, 1.25); F(x, T('#f3e6cf'), jx + 1, 55.5, 2.5, 1.5); }
        else if (kind === 1) { F(x, T('#e8b884'), jx, 55, 5.5, 3.5); F(x, T('#c98b54'), jx, 57.5, 5.5, 1); F(x, T('#a83a3a'), jx + 1.5, 55.75, 2.5, 1); }
        else { F(x, T('#8fb8dc'), jx + 0.5, 53, 3.5, 5.5); F(x, T('#f2c94c'), jx + 0.75, 55.5, 3, 3); F(x, 'rgba(255,255,255,.5)', jx + 1, 53.5, 0.5, 2.5); F(x, T('#3b2a2c'), jx + 0.25, 52.25, 4, 0.9); }
      }
    }
    // 왼쪽: 큰 가게 창 (따뜻한 불빛) · 아래 화분
    woodWin(x, T, A.WIN.left, true, false);
    F(x, T('#7a4a2c'), 2, 72, 14, 5); F(x, T('#5a3420'), 2, 76, 14, 1);
    for (let i = 0; i < 6; i++) F(x, ['#3f8a5a', '#5aa86a'][i % 2], 2.5 + i * 2.2, 69 + (i % 2), 2, 3);
    for (let i = 0; i < 3; i++) F(x, ['#f19aa8', '#f2c94c', '#e0583c'][i], 4 + i * 4, 68.5, 1.5, 1.5);
    // 오른쪽: 작은 창 + 나무 문 (동그란 창, 손잡이, 붕어빵 모양 걸이 간판)
    woodWin(x, T, A.WIN.right, lit, false);
    F(x, T('#3b2418'), 144.5, 71.5, 15.5, 40.5); F(x, T('#7a4a2c'), 145, 72, 15, 40); F(x, T('#a8673d'), 145, 72, 15, 0.6);
    for (let y = 75; y < 110; y += 9) F(x, T('#6e3f24'), 146.5, y, 12, 0.5);
    F(x, T('#6e3f24'), 152.25, 72, 0.5, 40);
    for (let y = -3; y <= 3; y += 0.25) { const w = Math.sqrt(9 - y * y); F(x, lit ? '#f2c879' : T('#94bce0'), 152.5 - w, 80 + y, w * 2, 0.25); }
    F(x, T('#f2c94c'), 147, 92, 1.25, 2.5);
    if (two) { // 걸이 화분
      for (const cx of [9, 151]) { F(x, T('#3b2a2c'), cx, 34.5, 0.4, 3); F(x, T('#b85a44'), cx - 3, 37.5, 6.4, 3); for (let i = 0; i < 5; i++) F(x, ['#3f8a5a', '#f19aa8'][i % 2], cx - 3.5 + i * 1.6, 36 - (i % 2), 1.5, 1.6); for (let i = 0; i < 4; i++) F(x, T('#3f8a5a'), cx - 3 + i * 2, 40.5, 0.5, 2 + (i % 2) * 2); }
    }
    sidewalk(x, T, two ? '#c9b8a6' : '#b8b4c4');
  }

  // ── 4 붕어빵 거리: 양옆에 이웃 붕어빵 가게, 알록달록 벽, 붉은 벽돌 길 ─────────
  function street(x, tod) {
    const T = toneOf(tod), lit = tod !== 'day';
    // 뒤 벽: 알록달록 벽돌 + 포스터
    F(x, T('#c98a6a'), 0, 30, W, 82);
    for (let y = 30, row = 0; y < 112; y += 4, row++) {
      const off = row % 2 ? 4 : 0;
      for (let q = off - 8; q < W; q += 8) { const h = hash(row, q); F(x, T(['#d99a78', '#c9806a', '#e0aa84', '#c98a6a'][Math.floor(h * 4)]), q + 0.4, y + 0.4, 7.4, 3.4); }
    }
    // 포스터 (붕어빵 축제)
    for (const [px, c] of [[24, '#f2c94c'], [42, '#7ec8e3'], [108, '#f19aa8'], [126, '#a8e07a']]) {
      F(x, T('#f8f0dc'), px, 48, 11, 13); F(x, T(c), px + 1, 49, 9, 8); fishShape(x, px + 5.5, 53, 7, 4, T('#e8a64a'), T('#c97f2c'), '#3b2418'); F(x, T('#a83a3a'), px + 1, 58.5, 9, 1); F(x, T('#8a8296'), px + 2, 60, 7, 0.5);
    }
    // 왼쪽 이웃 가게 (파란 천막)
    const awn = (px, w, c1) => { for (let q = 0; q < w; q += 3) F(x, T((q / 3) % 2 ? '#f3e6cf' : c1), px + q, 40, 3, 7); for (let q = 0; q < w; q += 3) { F(x, T((q / 3) % 2 ? '#f3e6cf' : c1), px + q + 0.25, 47, 2.5, 1); } F(x, T('#2e1f24'), px, 39.5, w, 0.6); };
    F(x, T('#6e8ab0'), 0, 47, 17, 45); awn(0, 17, '#3f6fb0');
    glass(x, T, 1, 52, 14, 14, true); fishShape(x, 8, 59, 10, 5, '#f2b35a', '#d98a3a', '#3b2418');
    F(x, T('#4a5a7a'), 0, 80, 17, 12); F(x, T('#8aa0c8'), 0, 80, 17, 1);
    // 오른쪽 이웃 가게 (분홍 천막)
    F(x, T('#c98aa0'), 143, 47, 17, 45); awn(143, 17, '#d9608a');
    woodWin(x, T, A.WIN.right, true, false);
    F(x, T('#8a4a62'), 143, 80, 17, 12); F(x, T('#e0a8bc'), 143, 80, 17, 1);
    fishShape(x, 151, 86, 10, 5, '#f2b35a', '#d98a3a', '#3b2418');
    // 가로등 (붕어빵 등)
    F(x, T('#2a2530'), 19, 30, 1.25, 82);
    fishShape(x, 21, 32, 8, 4, lit ? '#ffe08a' : '#f2c94c', lit ? '#f2b35a' : '#d9a03a', '#3b2418');
    // 붉은 벽돌 길
    F(x, T('#9a5a4a'), 0, 112, W, 38);
    for (let y = 112, row = 0; y < 150; y += 3, row++) {
      F(x, T('#7a4438'), 0, y, W, 0.35);
      for (let q = (row % 2) * 3; q < W; q += 6) F(x, T('#7a4438'), q, y, 0.35, 3);
    }
    for (let i = 0; i < 40; i++) F(x, T('#b87060'), (i * 47.3) % W, 113 + ((i * 29.7) % 36), 1, 0.5);
    snowLine(x, 112, 150);
  }

  // ── 5 붕어빵 도시: 빌딩 숲, 붕어빵 탑, 전광판, 아스팔트와 횡단보도 ─────────
  function city(x, tod) {
    const T = toneOf(tod), lit = tod !== 'day';
    const bld = [[0, 18, 4], [16, 16, 12], [30, 22, 0], [50, 14, 18], [96, 16, 14], [110, 22, 2], [130, 14, 10], [142, 18, 0]];
    for (const [bx, bw, by] of bld) {
      const c = T(['#5a6a8a', '#4a5878', '#6a7898'][Math.floor(hash(bx, bw) * 3)]);
      F(x, c, bx, by, bw, 112 - by); F(x, A.shade(c, 1.15), bx, by, 1, 112 - by); F(x, A.shade(c, 0.85), bx + bw - 1, by, 1, 112 - by);
      for (let wy = by + 3; wy < 108; wy += 4) for (let wx = bx + 2; wx < bx + bw - 2; wx += 3) {
        const on = hash(wx, wy) > (lit ? 0.35 : 0.8);
        F(x, on ? (lit ? '#ffe08a' : '#cfe6f6') : T('#2e3850'), wx, wy, 1.75, 2.25);
      }
    }
    // 가운데: 지붕 위로 솟은 붕어빵 탑 (빌딩 꼭대기에 세운 큰 붕어빵)
    F(x, T('#3a4660'), 74, 22, 12, 90);
    for (let wy = 25; wy < 108; wy += 4) for (let wx = 75.5; wx < 84; wx += 3) F(x, hash(wx, wy) > (lit ? 0.35 : 0.8) ? (lit ? '#ffe08a' : '#cfe6f6') : T('#2e3850'), wx, wy, 1.75, 2.25);
    for (let y = 0; y < 22; y += 0.25) { const k = 1 - ((y - 11) / 11) ** 2; const half = 2 + 6 * Math.max(0, k); F(x, T(Math.abs(y - 11) < 3 ? '#f2b35a' : '#d98a3a'), 80 - half, y, half * 2, 0.25); }
    F(x, '#2a1d18', 77.5, 6, 1.5, 1.5);
    // 전광판 (왼쪽)
    F(x, '#1a1a24', 1, 70, 15, 11); F(x, lit ? '#ffd25a' : '#f2c94c', 1.5, 70.5, 14, 0.5);
    fishShape(x, 8.5, 75.5, 10, 5, '#f2b35a', '#d98a3a', '#3b2418');
    for (let i = 0; i < 7; i++) F(x, ['#ff6b8a', '#ffd25a', '#7ec8e3'][i % 3], 2 + i * 2, 79.5, 1, 0.75);
    // 오른쪽 창 (까망 자리)
    F(x, T('#3a4660'), 145, 45, 15, 24); glass(x, T, ...A.WIN.right, true);
    // 아스팔트 + 횡단보도
    F(x, T('#4a4a58'), 0, 112, W, 38);
    F(x, T('#8a8a98'), 0, 112, W, 2); F(x, T('#6a6a78'), 0, 114, W, 0.5);
    for (let q = 96; q < W; q += 6) F(x, T('#e9eef5'), q, 130, 3.5, 16);
    for (let q = 0; q < 90; q += 10) F(x, T('#f2c94c'), q, 137.5, 6, 0.75);
    for (let i = 0; i < 70; i++) F(x, T(i % 2 ? '#5a5a68' : '#3e3e4a'), (i * 47.3) % W, 115 + ((i * 29.7) % 34), 0.5, 0.25);
  }

  // ── 6 붕어빵 섬: 바다, 모래, 야자수, 돛단배 (눈 대신 햇살) ─────────
  function island(x, tod) {
    const sky = tod === 'day' ? ['#6ec8ee', '#82d2f0', '#98dcf2', '#aee4f4', '#c4ecf6'] : tod === 'dusk' ? ['#5a3a88', '#9a4a88', '#e0706a', '#f2a060', '#f8c878'] : ['#0e1a3a', '#12224a', '#16285a', '#1c3068', '#223878'];
    for (let i = 0; i < 5; i++) F(x, sky[i], 0, i * 8, W, 8.5);
    if (tod === 'day') { for (let y = -6; y <= 6; y += 0.25) { const w = Math.sqrt(36 - y * y); F(x, '#fff3b0', 138 - w, 12 + y, w * 2, 0.25); } F(x, '#ffffff', 136, 10, 2, 2); }
    else if (tod === 'night') { for (let i = 0; i < 40; i++) F(x, i % 4 ? 'rgba(220,220,255,.6)' : '#ffffff', (i * 37) % W, (i * 13) % 34, 0.5, 0.5); for (let y = -5; y <= 5; y += 0.25) { const w = Math.sqrt(25 - y * y); F(x, '#f8f0cc', 138 - w, 10 + y, w * 2, 0.25); } }
    else { for (let y = -7; y <= 7; y += 0.25) { const w = Math.sqrt(49 - y * y); F(x, '#ffb070', 120 - w, 38 + y, w * 2, 0.25); } }
    const T = toneOf(tod);
    // 바다
    const sea = [T('#2a7ab8'), T('#2e88c4'), T('#3496d0'), T('#3aa4da')];
    for (let i = 0; i < 4; i++) F(x, sea[i], 0, 38 + i * 9, W, 9);
    for (let i = 0; i < 46; i++) { const wx = (i * 31.7) % W, wy = 40 + ((i * 17.3) % 32); F(x, 'rgba(255,255,255,.55)', wx, wy, 2.5 + (i % 3), 0.4); }
    // 수평선 위 붕어빵 섬
    fishShape(x, 34, 37.5, 26, 6, T('#5aa86a'), T('#3f8a5a'), null);
    F(x, T('#f0d8a0'), 22, 39.5, 22, 1);
    // 돛단배
    F(x, T('#8a5533'), 112, 56, 10, 2.5); F(x, T('#a8673d'), 113, 58.5, 8, 0.75); F(x, T('#3b2a2c'), 116.5, 46, 0.6, 10);
    for (let i = 0; i < 9; i++) F(x, T('#f8f0dc'), 117.2, 46 + i, 4 - i * 0.4, 1);
    // 모래사장
    F(x, T('#f0d8a0'), 0, 74, W, 76);
    for (let q = 0; q < W; q += 0.5) { const h = 1.2 + 0.8 * Math.sin(q * 0.3); F(x, 'rgba(255,255,255,.75)', q, 73.5 - h * 0.3, 0.5, h); }
    for (let i = 0; i < 150; i++) F(x, T(i % 3 ? '#d8bc84' : '#fff0c8'), (i * 47.3) % W, 76 + ((i * 29.7) % 73), 0.5, 0.5);
    // 불가사리·조개
    const star = (cx, cy) => { F(x, T('#e0705a'), cx - 2, cy, 5, 1); F(x, T('#e0705a'), cx, cy - 2, 1, 5); F(x, T('#e0705a'), cx - 1, cy + 1.5, 1, 1.5); F(x, T('#e0705a'), cx + 1, cy + 1.5, 1, 1.5); };
    star(54, 140); star(150, 116);
    F(x, T('#f8e8f0'), 8, 144, 3, 2); F(x, T('#e0b8c8'), 8.5, 145, 2, 0.5);
    // 야자수 (양옆)
    for (const [bx, dir] of [[7, 1], [153, -1]]) {
      for (let y = 112; y > 46; y -= 0.5) { const cx = bx + dir * Math.sin((112 - y) / 70 * 1.2) * 5; F(x, T((Math.floor(y) % 4) < 2 ? '#8a6a44' : '#a8845a'), cx - 1.5, y, 3, 0.5); }
      const tx = bx + dir * 4.6, ty = 46;
      for (let a = 0; a < 6; a++) {
        const ang = (a / 6) * Math.PI * 2 + 0.3;
        for (let r = 0; r < 11; r += 0.5) { const px = tx + Math.cos(ang) * r, py = ty + Math.sin(ang) * r * 0.5 + (r * r) / 30; F(x, T(r < 6 ? '#3f8a5a' : '#5aa86a'), px - 1, py - 0.75, 2, 1.5); }
      }
      F(x, T('#6a4a2c'), tx - 1.5, ty, 1.5, 1.5); F(x, T('#6a4a2c'), tx + 0.5, ty + 0.5, 1.5, 1.5);
    }
    // 까망·라떼 창: 대나무 오두막 창
    for (const r of [A.WIN.left, A.WIN.right]) {
      const [px, py, w, h] = r;
      F(x, T('#c9a46a'), px - 2, py - 3, w + 4, h + 5); F(x, T('#a8844a'), px - 2, py - 3, w + 4, 1.5);
      for (let q = px - 2; q < px + w + 2; q += 2) F(x, T('#8a6a3a'), q, py - 3, 0.4, h + 5);
      glass(x, T, px, py, w, h, true);
    }
  }

  // ── 7 붕어빵 우주정거장: 큰 창 밖은 우주, 지구, 붕어빵 행성, 쇠 바닥 ─────────
  function space(x) {
    for (let i = 0; i < 10; i++) F(x, ['#07061a', '#0a0920', '#0d0b28', '#100d30', '#130f38', '#161140', '#1a1448', '#1e1750', '#221a58', '#261d60'][i], 0, i * 10, W, 10);
    for (let i = 0; i < 120; i++) { const px = (i * 53.3) % W, py = (i * 31.7) % 98; F(x, i % 7 ? 'rgba(220,220,255,.55)' : '#ffffff', px, py, i % 11 ? 0.5 : 1, i % 11 ? 0.5 : 1); }
    for (const [sx, sy] of [[30, 12], [96, 8], [70, 40]]) { F(x, '#ffffff', sx, sy - 1, 0.5, 2.5); F(x, '#ffffff', sx - 1, sy, 2.5, 0.5); }
    // 지구 (오른쪽)
    for (let y = -17; y <= 17; y += 0.25) for (let q = -17; q <= 17; q += 0.5) {
      const d = q * q + y * y; if (d > 289) continue;
      const land = Math.sin(q * 0.35 + 1) * Math.cos(y * 0.3) + Math.sin(q * 0.12 - y * 0.2) > 0.75;
      const cloud = Math.sin(q * 0.6 + y * 0.9) > 0.92;
      let c = cloud ? '#f4f6fa' : land ? '#5aa86a' : '#3a7bd5';
      if (q + y > 12) c = A.shade(c, 0.6); else if (d > 240) c = A.shade(c, 0.8);
      F(x, c, 146 + q, 62 + y, 0.5, 0.25);
    }
    for (let y = -18; y <= 18; y += 0.25) { const w = Math.sqrt(Math.max(0, 324 - y * y)); F(x, 'rgba(120,180,255,.25)', 146 - w, 62 + y, 0.5, 0.25); }
    // 붕어빵 행성 (왼쪽 위) + 고리
    fishShape(x, 14, 34, 22, 12, '#f2b35a', '#d98a3a', '#3b2418');
    for (let a = 0; a < Math.PI * 2; a += 0.02) F(x, 'rgba(220,200,255,.7)', 14 + Math.cos(a) * 15, 34 + Math.sin(a) * 3.5, 0.5, 0.5);
    // 창틀 (쇠 기둥·가로대)
    for (const px of [0, 17, 141, 158]) { F(x, '#3a3f4c', px, 30, 2, 70); F(x, '#6a7080', px, 30, 0.5, 70); }
    F(x, '#3a3f4c', 0, 96, W, 4); F(x, '#8a90a0', 0, 96, W, 0.6); for (let q = 3; q < W; q += 8) F(x, '#c9ccd3', q, 97.8, 0.75, 0.75);
    // 쇠 바닥 + 빛 띠
    F(x, '#3a3f4c', 0, 100, W, 50);
    for (let y = 100; y < 150; y += 8) F(x, '#2a2e38', 0, y, W, 0.5);
    for (let q = 0; q < W; q += 16) F(x, '#2a2e38', q, 100, 0.5, 50);
    for (let i = 0; i < 40; i++) F(x, '#4a505e', (i * 47.3) % W, 101 + ((i * 29.7) % 48), 1, 0.5);
    F(x, '#5ae0f0', 0, 100, W, 0.75); F(x, 'rgba(90,224,240,.25)', 0, 100.75, W, 1.5);
    F(x, '#5ae0f0', 0, 112, W, 0.4);
    // 동그란 창 (라떼·까망 자리)
    for (const r of [A.WIN.left, A.WIN.right]) {
      const [px, py, w, h] = r;
      F(x, '#5a6070', px - 2, py - 2, w + 4, h + 4); F(x, '#8a90a0', px - 2, py - 2, w + 4, 0.6);
      glass(x, (c) => c, px, py, w, h, true);
      for (const [rx, ry] of [[px - 1.25, py - 1.25], [px + w + 0.5, py - 1.25], [px - 1.25, py + h + 0.5], [px + w + 0.5, py + h + 0.5]]) F(x, '#c9ccd3', rx, ry, 0.75, 0.75);
    }
  }

  // 단계 배경 그리기 (2 이상). true면 scene.js 골목 그림 대신 이걸 써요
  A.stageBg = function (x, n, tod) {
    if (n === 2) facade(x, tod, false);
    else if (n === 3) facade(x, tod, true);
    else if (n === 4) street(x, tod);
    else if (n === 5) city(x, tod);
    else if (n === 6) island(x, tod);
    else if (n >= 7) space(x);
    else return false;
    return true;
  };
  A.noSnow = (n) => n >= 6; // 섬·우주엔 눈이 안 와요

  // ── 포장마차 (1단계~): 비닐 문, 빨간 등 (매번 그려요, 리어카 뒤쪽 위에) ─────────
  A.tentFx = function (x, t, night) {
    for (const [px, w] of [[9, 10], [141, 10]]) {
      F(x, 'rgba(210,228,240,.20)', px, 46, w, 66);
      for (let q = 0; q < w; q += 2.5) { F(x, 'rgba(255,255,255,.30)', px + q + 0.5, 46, 0.4, 66); F(x, 'rgba(120,140,160,.18)', px + q + 1.6, 46, 0.5, 66); }
      F(x, 'rgba(230,240,248,.45)', px, 46, w, 1.25); F(x, 'rgba(160,180,200,.35)', px, 110, w, 2);
    }
    for (const cx of [14, 146]) {
      const sw = Math.sin(t * 1.6 + cx) * 0.4;
      F(x, '#3b2a2c', cx + 0.75, 45.5, 0.4, 2.5);
      if (night) { x.fillStyle = 'rgba(255,120,80,.12)'; x.fillRect(cx - 4 + sw, 46, 10, 12); }
      for (let y = 0; y < 7; y += 0.25) { const w = 2.6 * Math.sqrt(Math.max(0, 1 - ((y - 3.5) / 3.6) ** 2)); F(x, y < 1.2 || y > 5.8 ? '#a82a2a' : '#d9403a', cx + 1 - w + sw, 48 + y, w * 2, 0.25); }
      F(x, '#f2c94c', cx - 0.5 + sw, 47.5, 3, 0.75); F(x, '#f2c94c', cx - 0.5 + sw, 55, 3, 0.75);
      F(x, night ? '#ffe08a' : '#f07a6a', cx + 0.25 + sw, 50, 0.75, 3);
      F(x, '#d9403a', cx + 0.75 + sw, 55.75, 0.5, 2);
    }
  };
  // 붕어빵 거리: 천막 밑에 알록달록 깃발 줄
  A.buntingFx = function (x, t, x0, x1, y) {
    const cols = ['#e0583c', '#f2c94c', '#7ec8e3', '#a8e07a', '#f19aa8'];
    F(x, '#3b2a2c', x0, y, x1 - x0, 0.3);
    for (let q = x0 + 2, i = 0; q < x1 - 3; q += 5, i++) {
      const sw = Math.sin(t * 2 + i) * 0.3;
      for (let k = 0; k < 4; k += 0.25) F(x, cols[i % cols.length], q + k * 0.5 + sw * (k / 4), y + 0.3 + k, 3 - k, 0.25);
    }
  };

  // ── 조립 중인 빨간 자전거: n = 산 부품 수 (1 바퀴 · 2 안장 · 3 바구니 · 4 벨 · 5 빨간 페인트) ─
  A.bikeBuildAt = function (x, n, px, py) { if (n > 0) A.put(x, A.bikeBuild(n), px, py); };
})();
