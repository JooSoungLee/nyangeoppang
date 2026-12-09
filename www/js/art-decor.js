// 꾸미기 세트 아이템 그림 (2026-12-09): 아이템마다 장면 좌표에서 그리는 함수 하나 + 아이콘용 자리(box)
// 장면(scene.js)과 꾸미기 목록 아이콘(A.decorIcon)이 같은 그림을 써요. 좌표는 논리 좌표(160×150), 0.25칸까지
// ctx: { t 시간, kx 콩이 x(콩이 근처 아이템), night, hired 고용한 고양이, flip 팻말 뒤집기, page 공책 장 }
(function () {
  const A = NG.ART;
  const F = (x, c, px, py, w, h) => { x.fillStyle = c; x.fillRect(px, py, w, h); };
  const INK = '#4a3430';
  // 테두리 있는 네모
  const box = (x, px, py, w, h, fill, o) => { F(x, o || INK, px - 0.25, py - 0.25, w + 0.5, h + 0.5); F(x, fill, px, py, w, h); };
  const disc = (x, cx, cy, rx, ry, c) => { x.fillStyle = c; for (let v = -ry; v <= ry; v += 0.25) { const w = rx * Math.sqrt(Math.max(0, 1 - (v * v) / (ry * ry))); if (w > 0.05) x.fillRect(cx - w, cy + v, w * 2, 0.25); } };
  // 작은 붕어 모양 (등·장식용): 몸통 타원 + 꼬리 세모
  function fishShape(x, px, py, w, h, c, dark) {
    disc(x, px + w * 0.42, py + h / 2, w * 0.42 + 0.25, h / 2 + 0.25, dark || INK);
    disc(x, px + w * 0.42, py + h / 2, w * 0.42, h / 2, c);
    for (let i = 0; i <= w * 0.3; i += 0.25) { const k = i / (w * 0.3); F(x, dark || INK, px + w * 0.78 + i, py + h / 2 - k * h / 2 - 0.25, 0.25, k * h + 0.5); F(x, c, px + w * 0.78 + i, py + h / 2 - k * h / 2 + 0.25, 0.25, Math.max(0, k * h - 0.5)); }
    F(x, '#2a2026', px + w * 0.2, py + h * 0.38, 0.5, 0.5); // 눈
  }
  const D = {};
  // ── 콩이의 인사 연습 ──
  D.greet = { ibox: [16, 65, 13, 9], box: [16, 65, 14, 20], draw(x, c) {
    const k = c.kx ?? 22;
    F(x, '#5a341e', k + 1.25, 72, 0.75, 12); // 막대
    box(x, k - 3, 66.5, 10, 6, c.flip ? '#f6b8c4' : '#f8eed8');
    if (c.flip) { disc(x, k + 1, 69.25, 1, 0.9, '#e0566e'); disc(x, k + 3, 69.25, 1, 0.9, '#e0566e'); for (let i = 0; i < 2; i += 0.25) F(x, '#e0566e', k + 0.25 + i, 69.75 + i, 3.5 - i * 2, 0.25); }
    else { F(x, '#7a5644', k - 2, 68.25, 8, 0.5); F(x, '#7a5644', k - 2, 70, 5.5, 0.5); F(x, '#e0566e', k + 4.25, 69.75, 1, 1); }
  } };
  D.wordbook = { box: [38, 84, 16, 10], draw(x, c) {
    const k = (c.kx ?? 22) + 20;
    box(x, k, 88, 9, 4.5, '#fffaf0', '#7a5644');
    F(x, '#c9a06a', k + 4.25, 88, 0.5, 4.5); // 가운데 접힘
    for (let i = 0; i < 3; i++) { F(x, '#b8a890', k + 0.75, 89 + i * 1.1, 3, 0.3); F(x, '#b8a890', k + 5.25, 89 + i * 1.1, i === 2 ? 1.5 : 3, 0.3); }
    if (c.page > 0) { const p = c.page; F(x, '#fffaf0', k + 4.5 - p * 4, 87.5 - Math.sin(p * Math.PI) * 2, 4 * p, 0.5); } // 넘어가는 장
    F(x, '#e0566e', k + 8.25, 87, 0.5, 2); // 책갈피
  } };
  D.mirror = { box: [44, 64, 12, 18], draw(x, c) {
    const k = (c.kx ?? 22) + 29;
    F(x, '#7a5644', k + 2, 72, 0.75, 9); F(x, '#7a5644', k + 0.5, 80.5, 3.75, 0.75);
    disc(x, k + 2.4, 69, 2.9, 3.6, '#7a5644'); disc(x, k + 2.4, 69, 2.3, 3, '#cfe6f2');
    F(x, '#ffffff', k + 1.25, 67, 0.5, 2.5); F(x, '#ffffff', k + 2, 66.25, 0.5, 0.75);
    if (((c.t || 0) % 6) < 0.6) { F(x, '#fff3b0', k + 4.5, 65.5, 0.5, 1.5); F(x, '#fff3b0', k + 4, 66, 1.5, 0.5); }
  } };
  D.opensign = { box: [70, 57, 20, 9], draw(x, c) {
    F(x, '#3b2a2c', 75.5, 58.5, 0.4, 1.5); F(x, '#3b2a2c', 84.1, 58.5, 0.4, 1.5);
    box(x, 73.5, 60, 13, 4.75, '#3f8a5a');
    F(x, '#5fb07a', 73.75, 60.25, 12.5, 0.75);
    const on = c.night || Math.floor((c.t || 0) * 1.5) % 4;
    for (let i = 0; i < 5; i++) F(x, on && (i + Math.floor((c.t || 0) * 3)) % 5 !== 0 ? '#ffe680' : '#2e6a48', 75 + i * 2.25, 61.9, 1.25, 1.25);
  } };
  // ── 붕어빵 주방 도구 ──
  D.tongs = { ibox: [17, 62, 12, 30], box: [18, 62, 10, 30], draw(x) {
    for (let i = 0; i <= 26; i += 0.5) { const px = 21.5 + i * 0.13, py = 64 + i; F(x, '#6a6e78', px, py, 1, 0.5); F(x, '#c9ced8', px + 0.25, py, 0.5, 0.5); F(x, '#6a6e78', px + 1.5 - (i > 22 ? (i - 22) * 0.3 : 0), py, 0.75, 0.5); }
    F(x, '#a8452f', 21.25, 64, 2.75, 2.5);
  } };
  D.kettle = { box: [1, 80, 16, 12], draw(x, c) {
    F(x, '#6e3f24', 2, 90.5, 14, 1.25); F(x, '#a8673d', 2, 90.5, 14, 0.5); // 선반
    disc(x, 9.5, 87.4, 3.6, 3, INK); disc(x, 9.5, 87.4, 3.3, 2.7, '#8fa8c8'); F(x, '#b8cde4', 7.5, 85.5, 1, 2);
    F(x, INK, 9, 83.75, 1, 1); // 뚜껑 손잡이
    for (let i = 0; i < 3; i += 0.25) F(x, INK, 5.5 - i, 87 - i * 0.6, 1, 0.75); // 주둥이
    for (let i = 0; i < 3; i += 0.25) F(x, '#8fa8c8', 5.75 - i, 87.1 - i * 0.6, 0.6, 0.4);
    F(x, INK, 13, 85.5, 0.5, 3); F(x, INK, 12.5, 85.25, 1, 0.5); F(x, INK, 12.5, 88.25, 1, 0.5);
    const ph = ((c.t || 0) * 0.45) % 1; if (ph > 0.6) F(x, '#f3e6cf', 2.4, 85.5 + (ph - 0.6) * 12, 0.5, 0.75); // 마지막 한 방울
  } };
  D.rack = { ibox: [106, 92, 20, 13], box: [104, 92, 36, 14], draw(x, c) {
    F(x, '#5a5e68', 108, 102, 28, 0.5); F(x, '#5a5e68', 108, 99, 28, 0.4);
    for (let i = 0; i <= 28; i += 2) F(x, '#8a8e98', 108 + i, 99, 0.3, 3.5);
    F(x, '#5a5e68', 108.5, 102, 0.5, 2); F(x, '#5a5e68', 135, 102, 0.5, 2);
    for (let i = 0; i < 3; i++) A.put(x, A.mini('golden'), 110 + i * 8.5, 98);
    const t = c.t || 0;
    for (let i = 0; i < 3; i++) { const ph = (t * 0.7 + i * 0.33) % 1; x.fillStyle = `rgba(245,245,250,${0.55 * (1 - ph)})`; x.fillRect(112.5 + i * 8.5 + Math.sin(t * 3 + i) * 0.8, 96.5 - ph * 6, 1.5, 0.75); }
  } };
  D.timer = { box: [74, 82, 12, 12], draw(x, c) {
    disc(x, 80, 91.5, 2.6, 2.2, INK); disc(x, 80, 91.5, 2.3, 1.9, '#f2c94c'); F(x, '#fff6c8', 78.75, 90.25, 1, 0.5);
    const pop = ((c.t || 0) % 8) < 0.7;
    if (pop) { F(x, INK, 79.75, 86, 0.5, 3.5); fishShape(x, 79.5, 84, 4.5, 2.5, '#e0566e'); F(x, '#fff3b0', 85, 84, 0.5, 0.5); F(x, '#fff3b0', 76, 85, 0.5, 0.5); }
    else { F(x, INK, 79.75, 89.25, 0.5, 1); F(x, '#e0566e', 79.25, 88.75, 1.5, 0.75); }
  } };
  D.bags = { ibox: [108, 103, 10, 13], box: [104, 104, 36, 14], draw(x) {
    for (let i = 0; i < 3; i++) {
      const px = 110 + i * 9, py = 106 + (i === 1 ? -0.75 : 0);
      box(x, px, py, 6.5, 8.5, '#d8b583', '#7a5a32'); F(x, '#c9a06a', px, py, 6.5, 1); F(x, '#b08a58', px + 0.5, py + 0.5, 5.5, 0.25);
      box(x, px + 1.25, py + 3, 4, 3, '#cfe6f2', '#7a5a32');
      A.put(x, A.mini('golden'), px + 1.5, py + 3.5, 0.5); F(x, '#2a2026', px + 1.9, py + 4.1, 0.3, 0.3); // 창으로 보이는 붕어 얼굴
    }
  } };
  // ── 가게 앞 풍경 ──
  const SLOTS = [80, 98, 114, 130, 146];
  D.paws = { ibox: [76, 142, 9, 8], box: [72, 142, 82, 8], draw(x) {
    SLOTS.forEach((sx, i) => {
      if (i === 0) { disc(x, sx, 147.5, 1.6, 1.2, '#f19aa8'); for (const [dx, dy] of [[-1.8, -1.6], [-0.6, -2.4], [0.6, -2.4], [1.8, -1.6]]) disc(x, sx + dx, 147.5 + dy, 0.55, 0.55, '#f19aa8'); }
      else { for (const dx of [-1.5, 1.5]) { disc(x, sx + dx, 147.3, 0.9, 1.6, 'rgba(255,255,255,.55)'); } }
    });
  } };
  D.bench = { box: [118, 126, 26, 16], draw(x) {
    F(x, '#4a2e1c', 121, 136.5, 1, 4); F(x, '#4a2e1c', 139, 136.5, 1, 4);
    box(x, 119.5, 133, 22, 2.5, '#a8673d'); F(x, '#c98b54', 119.5, 133, 22, 0.75);
    box(x, 119.5, 128.5, 22, 2, '#a8673d'); F(x, '#4a2e1c', 121, 130.5, 0.75, 2.5); F(x, '#4a2e1c', 139.25, 130.5, 0.75, 2.5);
    F(x, '#c98b54', 119.5, 128.5, 22, 0.5);
  } };
  D.fishlamp = { ibox: [146, 64, 14, 16], box: [146, 62, 14, 86], draw(x, c) {
    if (c.night) { x.fillStyle = 'rgba(255,214,120,.18)'; for (let i = 0; i < 3; i++) x.fillRect(143 - i * 2, 74 + i * 4, 16 + i * 4, 70 - i * 8); fishShape(x, 140, 143, 16, 4, 'rgba(255,226,140,.55)', 'rgba(255,226,140,.0)'); }
    F(x, '#2a2a30', 157, 72, 1.5, 74); F(x, '#5a5e68', 157.25, 72, 0.5, 74); F(x, '#2a2a30', 155.5, 145, 4.5, 1.5);
    F(x, '#2a2a30', 152, 70.5, 6, 0.75);
    fishShape(x, 148, 72, 9, 5, c.night ? '#ffe680' : '#f2a84c');
    if (c.night) { F(x, '#fff6c8', 150, 73.5, 2, 1); }
  } };
  D.photo = { box: [60, 112, 20, 36], draw(x) {
    F(x, '#4a2e1c', 66, 138, 1, 8); F(x, '#4a2e1c', 73, 138, 1, 8);
    fishShape(x, 61, 117, 18, 21, '#f2a84c', '#7a4a2c');
    for (let i = 0; i < 4; i++) F(x, '#d98a3a', 64 + i * 3, 124 + (i % 2) * 2, 2, 0.5); // 비늘
    disc(x, 68.5, 126, 3, 3, '#7a4a2c'); disc(x, 68.5, 126, 2.6, 2.6, '#2a2236'); // 얼굴 구멍
    F(x, '#fff3b0', 62, 119, 3, 1); // 반짝
  } };
  D.lantern = { ibox: [26, 44, 9, 13], box: [24, 44, 114, 14], draw(x, c) {
    const t = c.t || 0;
    [28, 44, 116, 132].forEach((px, i) => {
      const sw = Math.sin(t * 1.6 + i) * 0.6;
      F(x, '#3b2a2c', px + 2, 45, 0.4, 2);
      x.save(); x.translate(px + sw, 47);
      box(x, 0, 0, 4.5, 6, i % 2 ? '#e0566e' : '#f2a84c'); F(x, c.night ? '#fff3b0' : 'rgba(255,255,255,.35)', 0.5, 1, 1, 3.5);
      F(x, '#3b2a2c', -0.25, 0, 5, 0.5); F(x, '#3b2a2c', -0.25, 5.75, 5, 0.5); F(x, '#f2c94c', 2, 6.5, 0.5, 1.5);
      F(x, '#2a2026', 3, 2, 0.5, 0.5); // 붕어 눈
      x.restore();
    });
  } };
  // ── 고양이 쉼터 ──
  D.yarn = { ibox: [40, 139, 12, 9], box: [30, 134, 30, 14], draw(x, c) {
    const t = c.t || 0, px = 46 + Math.sin(t * 0.35) * 12, rot = t * 0.35;
    F(x, '#d0607a', 34, 146.5, px - 34, 0.4); // 풀린 실
    disc(x, px, 144, 2.4, 2.4, '#8a2a40'); disc(x, px, 144, 2.1, 2.1, '#e0708a');
    for (let i = 0; i < 3; i++) { const a = rot * 3 + i; F(x, '#f6b0c0', px + Math.cos(a) * 1.2 - 0.6, 144 + Math.sin(a) * 1.2 - 0.2, 1.25, 0.4); }
  } };
  D.groupphoto = { box: [114, 58, 18, 14], draw(x, c) {
    F(x, '#3b2a2c', 122.75, 58, 0.4, 2.5);
    box(x, 117, 60, 12, 9, '#f8eed8', '#7a4a2c'); F(x, '#c98b54', 117, 60, 12, 0.5);
    const cats = (c.hired && c.hired.length ? c.hired : ['kongi']).slice(0, 10), P = A.CAT_PAL || {};
    cats.forEach((id, i) => { const row = i < 5 ? 0 : 1, col = i % 5, cx = 118.4 + col * 2.2 + (row ? 1.1 : 0), cy = 62.5 + row * 3; const pal = P[id] || {}; disc(x, cx + 0.8, cy + 0.9, 0.95, 0.85, pal.b || '#aeb3bf'); F(x, pal.b || '#aeb3bf', cx, cy, 0.5, 0.5); F(x, pal.b || '#aeb3bf', cx + 1.25, cy, 0.5, 0.5); });
  } };
  // ── 겨울 골목 ──
  D.pot = { box: [132, 76, 12, 16], draw(x) {
    box(x, 136, 87, 5, 4, '#c0623a', '#6a2e1c'); F(x, '#d8784a', 136, 87, 5, 0.75);
    for (const [dx, h] of [[0.5, 4], [2, 5.5], [3.5, 4.5]]) { F(x, '#3f7a3a', 136 + dx, 87 - h, 1.25, h); F(x, '#5fa05a', 136 + dx, 87 - h, 0.5, h); }
    F(x, '#ffffff', 136.25, 81.25, 1.75, 0.75); F(x, '#ffffff', 137.75, 81.25, 1.5, 0.5); F(x, '#ffffff', 139.25, 82.5, 1.5, 0.75); F(x, '#ffffff', 135.75, 86.5, 5.5, 0.6);
  } };
  D.snowman = { box: [143, 108, 17, 32], draw(x, c) {
    F(x, 'rgba(120,140,170,.35)', 144, 137.5, 14, 1.5);
    disc(x, 151, 132, 5.6, 5.2, '#8a9ab0'); disc(x, 151, 132, 5.3, 4.9, '#ffffff');
    disc(x, 151, 124.5, 4, 3.6, '#8a9ab0'); disc(x, 151, 124.5, 3.7, 3.3, '#ffffff');
    F(x, '#2a2026', 149.5, 123.75, 0.6, 0.6); F(x, '#2a2026', 152, 123.75, 0.6, 0.6); F(x, '#f2843a', 150.75, 124.75, 1.25, 0.6);
    F(x, '#2a2026', 151, 130.5, 0.6, 0.6); F(x, '#2a2026', 151, 132.5, 0.6, 0.6);
    for (let i = 0; i < 4; i += 0.5) { F(x, '#6e3f24', 146.5 - i, 128.5 - i * 0.5, 0.5, 0.5); F(x, '#6e3f24', 155.5 + i, 128.5 - i * 0.5, 0.5, 0.5); }
    A.put(x, A.mini('golden'), 147.5, 118.5); // 붕어빵 모자
    F(x, '#e0566e', 148, 121, 7, 0.75); // 목도리 대신 리본
  } };
  A.DECO = D;
  // 장면에 꾸미기 세트 아이템을 그려요 (scene.js가 부름). layer: back(천막 아래·벽) / mid(주문대) / ground(길)
  const LAYER = { greet: 'mid', wordbook: 'mid', mirror: 'mid', opensign: 'back', tongs: 'mid', kettle: 'mid', rack: 'mid', timer: 'mid', bags: 'mid', paws: 'ground', bench: 'ground', fishlamp: 'ground', photo: 'ground', lantern: 'back', yarn: 'ground', groupphoto: 'back', pot: 'mid', snowman: 'ground' };
  A.drawDecoSet = function (x, decor, layer, c) {
    for (const id of decor) if (D[id] && LAYER[id] === layer) D[id].draw(x, c);
  };
  // ── 행운의 복고양이 (상점 lucky): 주문대 위 손 흔드는 인형. up = 앞발을 든 장면 ──
  // 9×12칸. 하얀 몸 + 빨간 방석·목걸이 + 금방울 + 금화, 웃는 눈·ω 입·분홍 볼 (가게 고양이들과 같은 만화풍)
  A.lucky = (up) => A.hd('lucky:' + (up ? 1 : 0), 9, 12, (B) => {
    const { layer, paint, inEll, inTri, curveD } = A._px;
    const W = '#fbf6ec', WS = '#e9dece', WD = '#d6c8b4', RED = '#d9504a', REDL = '#ee7a6e', GOLD = '#f2c94c', GOLDD = '#c99a3e', PINK = '#f3a6b4';
    // 방석
    layer(B, (u, v) => u > 0.5 && u < 8.5 && v > 10.4 && v < 11.7 && !((u < 1 || u > 8) && v > 11.3), (u, v) => (v < 10.8 ? REDL : v > 11.3 ? '#a83a3a' : RED), INK, 0.3);
    // 몸·머리·귀 (한 덩어리 테두리)
    const ear = (u, v) => inTri(u, v, 1.2, 3.6, 1.7, 0.5, 3.7, 2.4) || inTri(u, v, 5.3, 2.4, 7.3, 0.5, 7.8, 3.6);
    const bodyIn = (u, v) => inEll(u, v, 4.5, 8.5, 3.3, 2.4);
    const headIn = (u, v) => inEll(u, v, 4.5, 4.6, 3.45, 2.7);
    layer(B, (u, v) => bodyIn(u, v) || headIn(u, v) || ear(u, v), (u, v) => {
      if (inTri(u, v, 1.75, 3.1, 1.95, 1.3, 3.1, 2.6) || inTri(u, v, 5.9, 2.6, 7.05, 1.3, 7.25, 3.1)) return PINK; // 귀 안
      const sh = headIn(u, v) ? (u - 4.5) * 0.35 + (v - 4.6) * 0.45 : (u - 4.5) * 0.4 + (v - 8.5) * 0.55;
      return sh > 1.15 ? WD : sh > 0.55 ? WS : W;
    }, INK, 0.3);
    // 얼굴: 웃는 눈 ^ ^, ω 입, 분홍 코·볼
    paint(B, (u, v) => {
      if (curveD(u, v, 3.0, 4.85, 0.62, (t) => -0.42 * (1 - t * t)) < 0.2) return INK;
      if (curveD(u, v, 6.0, 4.85, 0.62, (t) => -0.42 * (1 - t * t)) < 0.2) return INK;
      if (inEll(u, v, 4.5, 5.45, 0.32, 0.22)) return '#e2788a';
      if (curveD(u, v, 4.15, 5.85, 0.36, (t) => 0.26 * (1 - t * t)) < 0.17 || curveD(u, v, 4.85, 5.85, 0.36, (t) => 0.26 * (1 - t * t)) < 0.17) return INK;
      if (inEll(u, v, 2.1, 5.7, 0.62, 0.36) || inEll(u, v, 6.9, 5.7, 0.62, 0.36)) return '#f7a8b4';
    });
    // 빨간 목걸이 (턱 아래 띠) + 금방울
    paint(B, (u, v, x, y, cur) => (cur && cur !== INK && v > 6.95 && v < 7.6 && u > 1.7 && u < 7.3 ? (v > 7.4 ? '#a83a3a' : RED) : null));
    layer(B, (u, v) => inEll(u, v, 4.5, 7.65, 0.5, 0.45), (u, v) => (v < 7.5 ? '#fff0a0' : GOLD), '#7a5a10', 0.2);
    // 납작한 금화 (앞발로 안고 있어요)
    layer(B, (u, v) => inEll(u, v, 4.5, 9.25, 1.95, 0.85), (u, v) => {
      if (Math.abs(u - 4.5) < 0.12 && Math.abs(v - 9.25) < 0.45) return GOLDD; // 가운데 줄
      return v < 9.0 && u < 4.2 ? '#fff0a0' : v > 9.75 ? GOLDD : GOLD;
    }, '#7a5a10', 0.25);
    layer(B, (u, v) => inEll(u, v, 2.75, 10.05, 0.7, 0.5) || inEll(u, v, 6.25, 10.05, 0.7, 0.5), () => W, INK, 0.25); // 금화를 쥔 앞발
    // 흔드는 앞발 (오른쪽 위): 들면 귀 옆, 내리면 볼 옆
    const { segD } = A._px, px = up ? 8.0 : 8.25, py = up ? 1.9 : 3.3;
    layer(B, (u, v) => inEll(u, v, px, py, 0.9, 0.95) || segD(u, v, 7.0, 6.6, px, py + 0.5) < 0.7, (u, v) => {
      if (inEll(u, v, px, py - 0.2, 0.36, 0.26)) return PINK; // 젤리
      return u > px + 0.3 ? WS : W;
    }, INK, 0.3);
  });
  // 목록 아이콘: 그 아이템 자리(box)만 잘라서 크게. sil이면 까만 실루엣
  A.decoIcon = function (id, sil) {
    const d = D[id]; if (!d) return null;
    const HD = A.HD, S = 24;
    return A.toURL('deco2:' + id + (sil ? ':s' : ''), S * HD, S * HD, (x) => {
      const [bx, by, bw, bh] = d.ibox || d.box, k = Math.min(S / bw, S / bh) * 0.92;
      x.imageSmoothingEnabled = false;
      x.scale(HD, HD); x.translate((S - bw * k) / 2, (S - bh * k) / 2); x.scale(k, k); x.translate(-bx, -by);
      d.draw(x, { t: 0.3, kx: 22, night: false, hired: ['kongi', 'cheese', 'mochi', 'nabi', 'danchu'] });
      if (sil) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#1a1622'; x.fillRect(0, 0, S * HD, S * HD); }
    });
  };
})();
