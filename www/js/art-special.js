// 특제 붕어빵 25가지 (앞발 힘 1~25단계에 하나씩 열려요)
// 이름만 바꾼 색놀이가 아니게: 단계마다 무늬·모양·장식(딸기, 왕관, 날개, 고리, 불꽃…)이 확실히 달라요
// 그림판 20×14 (논리), 붕어빵은 가운데 14×7. 좌표는 "붕어 칸"(fu 0~12, fv 0~6: 머리 왼쪽, 꼬리 오른쪽)
(function () {
  const A = NG.ART;
  const { layer, paint, ellD, inTri, segD, dith, tone4, fishIn } = A._px;
  const W = 20, H = 14, OX = 3, OY = 4, LW = 14, LH = 7;
  const hash = (i, j, k) => { const n = Math.sin(i * 127.1 + j * 311.7 + (k || 0) * 74.7) * 43758.5453; return n - Math.floor(n); };
  const tri = (x) => 1 - 2 * Math.abs((x % 2 + 2) % 2 - 1); // 삼각파 -1~1
  function hsl(h, s, l) {
    h = ((h % 360) + 360) % 360 / 360;
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = (t) => { t = (t + 1) % 1; const v = t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; return Math.round(v * 255).toString(16).padStart(2, '0'); };
    return '#' + f(h + 1 / 3) + f(h) + f(h - 1 / 3);
  }
  // 반짝이 별(네 갈래)
  const star4 = (f, g, cx, cy, r) => { const dx = Math.abs(f - cx), dy = Math.abs(g - cy); return (dx < r * 0.2 && dy < r) || (dy < r * 0.2 && dx < r) || dx + dy < r * 0.38; };
  const star5 = (f, g, cx, cy, r) => { const a = Math.atan2(g - cy, f - cx) + Math.PI / 2, d = Math.hypot(f - cx, g - cy); const k = Math.abs(((a / (2 * Math.PI / 5)) % 1 + 1) % 1 - 0.5) * 2; return d < r * (0.45 + 0.55 * Math.pow(k, 1.6)); };
  const heart = (f, g, cx, cy, r) => { const x = (f - cx) / r, y = -(g - cy) / r + 0.25; return Math.pow(x * x + y * y - 1, 3) - x * x * y * y * y <= 0; };
  const bodyD = (f, g) => ellD(f, g, 5.35, 3.0, 4.95, 2.6); // 몸통 안쪽이면 1 이하

  // ── 25가지 ─────────────────────────────
  // pal: 테두리 o, 밝은 hi, 바탕 b, 그늘 s, 진한 d · pat(f,g,sh,c,x,y): 무늬 · back/front(L, P): 붕어 뒤·앞 장식
  // scales:false면 비늘 무늬 없이 · eye: 눈 색 바꾸기
  const SP = [];
  const add = (o) => SP.push(o);

  // 1 반짝 설탕: 설탕 알갱이가 반짝
  add({ pal: { o: '#6a3c16', hi: '#ffe8a8', b: '#f2b65c', s: '#d68e3a', d: '#a8641f' },
    pat: (f, g, sh, c, x, y) => { const h = hash(x >> 1, y >> 1, 1); if (h < 0.07) return '#ffffff'; if (h < 0.12) return '#fff6d0'; return null; },
    front: (L) => { L((f, g) => star4(f, g, -0.9, 0.6, 1.1) || star4(f, g, 12.9, 0.2, 0.9) || star4(f, g, 8.6, -1.9, 0.75), () => '#fffbe8', '#e0a030', 0.22); } });
  // 2 깨송송: 검은깨·흰깨가 송송
  add({ pal: { o: '#5a3010', hi: '#f6cf86', b: '#dc9a48', s: '#bd7a30', d: '#93541c' }, scales: false,
    pat: (f, g, sh) => { if (f < 2.4) return null; const r = Math.floor(g / 0.95), o = (r % 2) * 0.6, ci = Math.floor((f + o) / 1.2), cx = (ci + 0.5) * 1.2 - o, cy = (r + 0.5) * 0.95; const k = hash(ci, r, 2); if (k < 0.12) return null; const a = k * 3; const dx = f - cx - (k - 0.5) * 0.35, dy = g - cy; const u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a); const e = (u / 0.36) ** 2 + (v / 0.2) ** 2; if (e <= 1) return k < 0.55 ? (e < 0.3 && u < 0 ? '#5a4a44' : '#1e1614') : (e < 0.35 && u < 0 ? '#ffffff' : '#f6e6c4'); return sh > 0.55 ? '#fff0c0' : null; } });
  // 3 초코 꼬리: 꼬리를 초코에 퐁당 + 무지개 스프링클
  add({ pal: { o: '#5e3415', hi: '#f9d27f', b: '#e9a84c', s: '#c9802d', d: '#a5621f' },
    pat: (f, g, sh, c, x, y) => {
      const edge = 7.9 + 0.35 * Math.sin(g * 3.1);
      if (f > edge) { const h = hash(x >> 1, y >> 1, 3); if (h < 0.09) return ['#ff7aa8', '#7ad0ff', '#ffe066', '#9be37a'][Math.floor(h * 44) % 4]; return sh > 0.3 ? '#9a6a50' : sh > -0.1 ? '#6a3a22' : '#4a2616'; }
      if (f > 2.6 && Math.abs(g - (1.9 + 0.45 * tri(f * 1.7))) < 0.17) return '#5a301c';
      return null;
    } });
  // 4 딸기 크림: 분홍 몸에 크림이 물결, 머리 위에 딸기
  add({ pal: { o: '#7a2f45', hi: '#ffe0ea', b: '#f8a8c0', s: '#e683a2', d: '#c75f82' },
    pat: (f, g, sh) => { if (f > 2.8 && f < 9.6 && (Math.abs(g - (2.1 + 0.32 * Math.sin(f * 2.5))) < 0.21 || Math.abs(g - (3.5 + 0.32 * Math.sin(f * 2.5 + 1.6))) < 0.21)) return sh > -0.2 ? '#fffaf4' : '#f2dde2'; return null; },
    front: (L) => {
      L((f, g) => ellD(f, g, 5.0, -0.55, 0.95, 1.05) <= 1 && g > -1.4, (f, g, x, y) => (Math.hypot(f - 4.7, g + 0.9) < 0.3 ? '#ffb0b8' : hash(x >> 1, y >> 1, 4) < 0.1 ? '#ffe680' : g > -0.1 ? '#c8203a' : '#ec3a52'), '#6a1420', 0.24);
      L((f, g) => inTri(f, g, 4.1, -1.25, 5.0, -2.1, 5.0, -1.1) || inTri(f, g, 5.9, -1.25, 5.0, -2.1, 5.0, -1.1) || inTri(f, g, 4.6, -1.0, 5.0, -2.4, 5.4, -1.0), () => '#5cc24a', '#1f5a1a', 0.2);
    } });
  // 5 말차 팥: 초록 몸에 말차 가루, 머리 위 생크림 + 팥
  add({ pal: { o: '#2f4a22', hi: '#d6eeaa', b: '#9fcb6c', s: '#7cab50', d: '#5a8236' },
    pat: (f, g, sh, c, x, y) => (hash(x >> 1, y >> 1, 5) < 0.08 ? '#eef8d8' : null),
    front: (L) => {
      L((f, g) => ellD(f, g, 4.4, 0.25, 1.35, 0.55) <= 1 || ellD(f, g, 4.4, -0.35, 1.0, 0.48) <= 1 || ellD(f, g, 4.45, -0.85, 0.62, 0.4) <= 1, (f, g) => (f > 4.9 ? '#ece4dc' : '#fffcf6'), '#8a7a6a', 0.22);
      L((f, g) => ellD(f, g, 4.5, -1.35, 0.42, 0.34) <= 1, (f, g) => (Math.hypot(f - 4.38, g + 1.45) < 0.12 ? '#c86a70' : '#6a1e28'), '#3a0e14', 0.18);
    } });
  // 6 꿀단지: 반들반들 호박색에 꿀이 주르륵
  add({ pal: { o: '#7a3e08', hi: '#fff2a8', b: '#ffc840', s: '#f0a020', d: '#c87412' },
    pat: (f, g, sh) => { if (sh > 0.62) return '#fffdf0'; if (f > 2.9 && f < 8.8 && bodyD(f, g) < 0.92) { let d1 = 9, d2 = 9; const R = Math.floor(g / 0.78); for (let r = R - 1; r <= R + 1; r++) { const o = (((r % 2) + 2) % 2) * 0.5; const C = Math.floor(f / 0.9 - o); for (let cc = C - 1; cc <= C + 1; cc++) { const d = Math.hypot(f - (cc + o) * 0.9, g - r * 0.78); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } } if (d2 - d1 < 0.09) return sh > 0.1 ? '#f0a020' : '#d07a10'; } return null; },
    front: (L) => {
      const drips = [[3.4, 6.5], [5.2, 7.2], [7.0, 6.3]];
      L((f, g) => drips.some(([x0, y1]) => (Math.abs(f - x0) < 0.26 && g > 4.8 && g < y1) || Math.hypot(f - x0, g - y1) < 0.42), (f, g) => (drips.some(([x0, y1]) => Math.hypot(f - x0 + 0.14, g - y1 + 0.14) < 0.15) ? '#fffbe0' : '#ffb820'), '#9a5a08', 0.2);
      L((f, g) => ellD(f, g, 11.6, -1.0, 0.75, 0.55) <= 1 || ellD(f, g, 11.2, -1.45, 0.42, 0.4) <= 1 || ellD(f, g, 12.0, -1.45, 0.42, 0.4) <= 1, (f, g) => (ellD(f, g, 11.6, -1.0, 0.75, 0.55) <= 1 ? (Math.abs(f - 11.6) < 0.2 ? '#2a1e10' : '#ffd23a') : '#e8f6ff'), '#3a2a10', 0.18); // 꿀벌
    } });
  // 7 군고구마: 보라 껍질이 갈라지며 노란 속, 모락모락 김
  add({ pal: { o: '#3e1f3e', hi: '#c896c8', b: '#9a5a9a', s: '#7a4280', d: '#5a2c60' }, scales: false,
    pat: (f, g, sh, c, x, y) => {
      const k = Math.abs(g - (2.7 + 0.35 * tri(f * 1.8)));
      if (f > 2.9 && f < 9.2) { if (k < 0.5) return sh > 0.1 ? '#ffe68a' : '#ffcc40'; if (k < 0.66) return '#4a2040'; }
      if (hash(x >> 2, y >> 2, 7) < 0.06) return '#3e1f3e';
      return null;
    },
    front: (L) => { L((f, g) => [[4.3, 0], [5.9, 0.4], [7.4, -0.1]].some(([cx, cy]) => g < cy - 0.2 && g > cy - 2.6 && Math.abs(f - cx - 0.45 * Math.sin((cy - g) * 2.6)) < 0.2), () => '#ffffffd8', null, 0); } });
  // 8 흑백 초코: 진한 초코에 화이트 초코 줄 + 금박
  add({ pal: { o: '#1e0e08', hi: '#8e5e42', b: '#5e3622', s: '#482818', d: '#341a10' }, scales: false,
    pat: (f, g, sh) => { if (sh > 0.55) return '#b08068'; if (((f + g * 0.65) % 1.7 + 1.7) % 1.7 < 0.38 && f > 2.4) return sh > -0.1 ? '#fff4e2' : '#e6d6c0'; return null; },
    front: (L) => { L((f, g) => inTri(f, g, 6.2, 1.2, 6.9, 0.9, 6.6, 1.7) || inTri(f, g, 4.2, 4.1, 4.9, 3.8, 4.7, 4.6) || inTri(f, g, 8.4, 3.1, 8.9, 2.9, 8.8, 3.6), (f, g) => (f + g > 7.7 && f + g < 8.0 ? '#fff6c0' : '#ffd23a'), null, 0); } });
  // 9 눈꽃: 얼음빛 몸에 눈 결정, 머리 위 눈 모자
  add({ pal: { o: '#2f5070', hi: '#ffffff', b: '#e2f2ff', s: '#bcdaf2', d: '#8db6dc' }, scales: false, eye: '#2f5070',
    pat: (f, g) => {
      const cx = 6.0, cy = 3.1;
      for (let k = 0; k < 3; k++) { const a = (k * Math.PI) / 3, ex = Math.cos(a) * 1.6, ey = Math.sin(a) * 1.6; if (segD(f, g, cx - ex, cy - ey, cx + ex, cy + ey) < 0.12) return '#6aa4dc'; for (const sg of [1, -1]) { const bx = cx + sg * ex * 0.6, by = cy + sg * ey * 0.6; if (segD(f, g, bx, by, bx + Math.cos(a + sg * 2.2) * 0.5 * sg, by + Math.sin(a + sg * 2.2) * 0.5 * sg) < 0.1 || segD(f, g, bx, by, bx + Math.cos(a - sg * 2.2) * 0.5 * sg, by + Math.sin(a - sg * 2.2) * 0.5 * sg) < 0.1) return '#6aa4dc'; } }
      if (Math.hypot(f - 9.6, g - 3.0) < 0.2 || Math.hypot(f - 3.8, g - 4.3) < 0.16) return '#ffffff';
      return null;
    },
    front: (L) => {
      L((f, g) => (ellD(f, g, 2.6, 0.8, 1.8, 0.7) <= 1 && g < 1.1) || ellD(f, g, 1.4, 1.3, 0.42, 0.5) <= 1 || ellD(f, g, 3.9, 1.2, 0.35, 0.42) <= 1, (f, g) => (g < 0.5 ? '#ffffff' : '#d8ecff'), '#5a80a8', 0.22);
      L((f, g) => star4(f, g, -0.8, 0.0, 0.9) || star4(f, g, 12.6, -0.6, 0.8), () => '#e8f6ff', '#5a90c8', 0.18);
    } });
  // 10 불꽃: 붉은 몸 위로 불꽃이 활활
  add({ pal: { o: '#6a1408', hi: '#ffe070', b: '#ff9a2a', s: '#f0602a', d: '#c03418' },
    pat: (f, g, sh) => (g > 4.1 && sh < 0.2 ? '#d83a1c' : null),
    back: (L) => {
      const fl = [[3.6, 1.0, 2.4], [5.4, 0.5, 3.2], [7.3, 0.6, 2.6], [9.6, 1.6, 2.0]];
      const inF = (f, g, [cx, base, h], k) => { const t = (base - g) / h; if (t < -0.2 || t > 1) return false; const w = 0.95 * k * Math.sin(Math.PI * Math.min(1, (t + 0.2) / 1.0)) * (1 - t * 0.55); return Math.abs(f - cx - 0.35 * t * Math.sin(t * 5 + cx)) < w; };
      L((f, g) => fl.some((q) => inF(f, g, q, 1)), (f, g) => (fl.some((q) => inF(f, g, q, 0.32)) ? '#fff6c0' : fl.some((q) => inF(f, g, q, 0.62)) ? '#ffd23a' : '#ff5a1e'), '#8a1a08', 0.24);
    },
    front: (L) => { L((f, g) => Math.hypot(f + 0.6, g - 0.4) < 0.2 || Math.hypot(f - 12.4, g + 0.6) < 0.24 || Math.hypot(f - 11.0, g + 1.8) < 0.16, () => '#ffb030', null, 0); } });
  // 11 바다: 파도 비늘 + 보글보글 거품 + 불가사리
  add({ pal: { o: '#123a6a', hi: '#a6e8ff', b: '#3eaaea', s: '#2a82cc', d: '#1a5aa0' }, scales: false, eye: '#0e2a50',
    pat: (f, g, sh) => { const w = ((g * 1.7 + 0.45 * Math.sin(f * 2.8)) % 1 + 1) % 1; if (w < 0.17 && f > 2.5) return sh > 0 ? '#d2f6ff' : '#8ad4f4'; return null; },
    front: (L) => {
      const bub = [[-1.1, 1.2, 0.55], [-1.8, -0.4, 0.4], [-0.6, -1.5, 0.3], [12.8, -1.2, 0.32]];
      L((f, g) => bub.some(([cx, cy, r]) => Math.abs(Math.hypot(f - cx, g - cy) - r) < 0.12), () => '#d8f6ff', null, 0);
      L((f, g) => bub.some(([cx, cy, r]) => Math.hypot(f - cx + r * 0.35, g - cy + r * 0.35) < r * 0.22), () => '#ffffff', null, 0);
      L((f, g) => star5(f, g, 7.6, 3.6, 0.85), (f, g) => (Math.hypot(f - 7.6, g - 3.6) < 0.2 ? '#ffd0a0' : '#ff8a5a'), '#8a2a10', 0.18);
    } });
  // 12 벚꽃: 연분홍에 꽃잎 무늬, 머리 위 벚꽃 한 송이
  add({ pal: { o: '#8a3a55', hi: '#fff4f8', b: '#ffd6e2', s: '#f5aec4', d: '#e086a6' },
    pat: (f, g) => { for (const [cx, cy, a] of [[4.5, 3.6, 0.5], [6.6, 2.0, 2.0], [8.2, 3.7, 1.0], [3.4, 1.9, 2.6], [7.1, 4.6, 0.2]]) { const dx = f - cx, dy = g - cy, u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a); if ((u / 0.42) ** 2 + (v / 0.24) ** 2 <= 1 && !(u > 0.3 && Math.abs(v) < 0.06)) return '#ff8eb4'; } return null; },
    front: (L) => {
      const cx = 2.6, cy = 0.2;
      const petal = (f, g) => { for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5, px = cx + Math.cos(a) * 0.72, py = cy + Math.sin(a) * 0.72; const dx = f - px, dy = g - py, u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a); if ((u / 0.62) ** 2 + (v / 0.48) ** 2 <= 1 && !(u > 0.42 && Math.abs(v) < 0.1)) return true; } return false; };
      L(petal, (f, g) => (Math.hypot(f - cx, g - cy) < 0.6 ? '#ffe4ee' : '#ff9ec2'), '#a83a62', 0.22);
      L((f, g) => Math.hypot(f - cx, g - cy) < 0.3, (f, g) => (Math.hypot(f - cx, g - cy) < 0.14 ? '#ffd23a' : '#ff6a9a'), null, 0);
      L((f, g) => heart(f, g, 12.4, -0.6, 0.38) || heart(f, g, -0.9, -0.2, 0.3), () => '#ffb0cc', '#a83a62', 0.16);
    } });
  // 13 번개: 노란 몸에 검은 번개 띠, 지느러미에서 번개
  add({ pal: { o: '#3a2a00', hi: '#fffcb8', b: '#ffe440', s: '#f5c010', d: '#c89000' }, scales: false,
    pat: (f, g) => { if (f > 2.4 && Math.abs(g - (3.0 + 0.85 * tri(f * 1.25))) < 0.36) return '#2a2430'; return null; },
    front: (L) => {
      const bolt = (pts) => (f, g) => pts.some((p, i) => i && segD(f, g, pts[i - 1][0], pts[i - 1][1], p[0], p[1]) < 0.24);
      const b1 = bolt([[6.2, 0.2], [5.4, -1.0], [6.3, -1.1], [5.5, -2.6]]), b2 = bolt([[8.0, 0.9], [8.9, -0.3], [8.1, -0.4], [9.3, -1.9]]);
      L((f, g) => b1(f, g) || b2(f, g), () => '#fff8a0', '#4a3000', 0.18);
      L((f, g) => star4(f, g, -0.7, 0.9, 0.7) || star4(f, g, 12.6, 0.6, 0.7), () => '#ffffff', '#c89000', 0.16);
    } });
  // 14 호박: 주황 골이 진 호박, 꼭지와 덩굴
  add({ pal: { o: '#6a2c08', hi: '#ffc878', b: '#ff9634', s: '#e87420', d: '#b85410' }, scales: false,
    pat: (f, g, sh) => { const r = ((f + 0.22 * (g - 3) ** 2 + 20) % 1.35); if (f > 2.6 && f < 9.4 && r < 0.17) return sh > 0.2 ? '#f08a28' : '#c85e14'; return null; },
    front: (L) => {
      L((f, g) => (Math.abs(f - 3.0 + 0.25 * (0.7 - g)) < 0.28 && g > -0.6 && g < 1.0), () => '#7a5228', '#3a2010', 0.2);
      L((f, g) => { const dx = f - 4.1, dy = g + 0.2, u = dx * 0.8 + dy * 0.6, v = -dx * 0.6 + dy * 0.8; return (u / 0.95) ** 2 + (v / 0.42) ** 2 <= 1; }, (f, g) => (Math.abs((f - 4.1) * 0.6 - (g + 0.2) * 0.8) < 0.07 ? '#3a8a2a' : '#6cc04a'), '#1e4a14', 0.2);
      L((f, g) => { const d = Math.hypot(f - 1.8, g + 0.2); return Math.abs(d - 0.45) < 0.09 && g < 0.1; }, () => '#4aa83a', null, 0);
    } });
  // 15 냥냥: 붕어빵이 고양이가 됐어요 (귀·수염·ω 입·발바닥)
  add({ pal: { o: '#4a3430', hi: '#ffdcaa', b: '#f8b068', s: '#e6944c', d: '#d5762c' }, scales: false, eye: 'cat',
    pat: (f, g) => {
      if (g < 2.2 && f > 4.0 && f < 9.0 && ((f + 20) % 1.3) < 0.34) return '#d5762c';
      if (ellD(f, g, 2.4, 3.8, 0.55, 0.32) <= 1) return '#ff9aa8';
      if (segD(f, g, 0.65, 3.55, 0.95, 3.85) < 0.1 || segD(f, g, 0.95, 3.85, 1.25, 3.55) < 0.1 || segD(f, g, 1.25, 3.55, 1.55, 3.85) < 0.1) return '#4a3430';
      if (ellD(f, g, 6.4, 3.6, 0.55, 0.5) <= 1 || [[5.6, 2.7], [6.2, 2.45], [6.8, 2.5], [7.3, 2.85]].some(([x0, y0]) => Math.hypot(f - x0, g - y0) < 0.22)) return '#ffb6c2';
      return null;
    },
    front: (L) => {
      L((f, g) => inTri(f, g, 0.9, 1.9, 1.3, -0.8, 2.9, 0.9) || inTri(f, g, 2.7, 1.0, 3.7, -0.9, 4.5, 0.7), (f, g) => (inTri(f, g, 1.35, 1.4, 1.5, -0.1, 2.4, 1.0) || inTri(f, g, 3.1, 0.9, 3.7, -0.2, 4.1, 0.75) ? '#ffaab6' : '#f8b068'), '#4a3430', 0.24);
      L((f, g) => segD(f, g, 0.3, 3.1, -1.7, 2.5) < 0.12 || segD(f, g, 0.3, 3.4, -1.8, 3.5) < 0.12 || segD(f, g, 0.35, 3.7, -1.6, 4.4) < 0.12, () => '#4a3430', null, 0);
    } });
  // 16 무지개: 몸 전체가 일곱 빛깔 띠
  const RB = [['#ff8a8a', '#ff5a6a'], ['#ffc078', '#ff9a3a'], ['#fff08a', '#ffd83a'], ['#a8ee8a', '#6ad04a'], ['#8ad4ff', '#4aa8f0'], ['#b8a0ff', '#8a6af0']];
  add({ pal: { o: '#4a3060', hi: '#ffffff', b: '#ffe6f0', s: '#f0c8e0', d: '#d0a0c8' }, scales: false,
    pat: (f, g, sh) => { const k = Math.floor(((g * 1.15 - f * 0.28 + 20) * 1.0) % 6); const p = RB[k]; if (sh > 0.6) return '#ffffff'; return sh > -0.15 ? p[0] : p[1]; },
    front: (L) => {
      L((f, g) => ellD(f, g, 12.3, 0.9, 0.9, 0.5) <= 1 || ellD(f, g, 11.8, 0.6, 0.55, 0.45) <= 1 || ellD(f, g, 12.8, 0.55, 0.55, 0.45) <= 1, (f, g) => (g > 1.0 ? '#e0e8ff' : '#ffffff'), '#7a80b0', 0.2);
      L((f, g) => star4(f, g, -0.8, 0.5, 0.9) || star4(f, g, 7.4, -1.6, 0.7), () => '#fffbe0', '#d0a040', 0.16);
    } });
  // 17 왕관: 반짝이는 금박 몸에 보석 왕관
  add({ pal: { o: '#5a3a00', hi: '#fffbe0', b: '#ffd84a', s: '#e8b020', d: '#b07a10' }, eye: '#3a2400',
    pat: (f, g, sh) => { if (((f - g * 0.8 + 20) % 3.1) < 0.32) return '#ffffff'; return null; },
    front: (L) => {
      const crown = (f, g) => (f > 0.9 && f < 3.9 && g > -0.2 && g < 0.75) || inTri(f, g, 0.9, 0.0, 1.0, -1.5, 1.9, 0.0) || inTri(f, g, 1.7, 0.0, 2.4, -1.9, 3.1, 0.0) || inTri(f, g, 2.9, 0.0, 3.8, -1.5, 3.9, 0.0);
      L((f, g) => crown(f, g) || Math.hypot(f - 1.0, g + 1.6) < 0.3 || Math.hypot(f - 2.4, g + 2.0) < 0.33 || Math.hypot(f - 3.8, g + 1.6) < 0.3,
        (f, g) => (Math.hypot(f - 2.4, g - 0.28) < 0.3 ? '#e8204a' : Math.hypot(f - 1.4, g - 0.3) < 0.2 || Math.hypot(f - 3.4, g - 0.3) < 0.2 ? '#3a8cff' : Math.hypot(f - 2.4, g + 2.0) < 0.33 ? '#ffffff' : g < -0.3 ? '#ffe680' : g > 0.5 ? '#d89a10' : '#ffc820'), '#5a3a00', 0.24);
      L((f, g) => star4(f, g, -0.6, -0.4, 0.8) || star4(f, g, 12.6, 0.0, 0.7), () => '#ffffff', '#c89a20', 0.16);
    } });
  // 18 보석: 몸이 깎은 보석처럼 면이 져요, 이마에 루비
  add({ pal: { o: '#1a2a5a', hi: '#e8faff', b: '#7ad6ff', s: '#4aa8f0', d: '#5a6ae0' }, scales: false, eye: '#1a2a5a',
    pat: (f, g, sh) => {
      const a = (f + g) / 1.5, b = (f - g + 10) / 1.5, fa = a - Math.floor(a), fb = b - Math.floor(b);
      if (fa < 0.07 || fb < 0.07) return '#ffffff';
      const id = (Math.floor(a) * 3 + Math.floor(b) * 5) % 4;
      const C = [['#a8ecff', '#6acaf8'], ['#c8b4ff', '#9a80f0'], ['#8ae0f0', '#4ab8e0'], ['#e0d4ff', '#b49cf8']][id];
      return sh > (fa > fb ? 0.0 : 0.25) ? C[0] : C[1];
    },
    front: (L) => {
      L((f, g) => Math.abs(f - 2.6) / 0.55 + Math.abs(g - 1.8) / 0.7 <= 1, (f, g) => (f < 2.6 && g < 1.8 ? '#ff8aa8' : '#e8204a'), '#5a0a1e', 0.18);
      L((f, g) => star4(f, g, -0.8, 0.4, 1.0) || star4(f, g, 9.0, -1.3, 0.8) || star4(f, g, 12.8, 1.0, 0.6), () => '#ffffff', '#6a8ae0', 0.16);
    } });
  // 19 솜사탕: 몽실몽실 분홍·하늘 구름에 폭 싸였어요
  add({ pal: { o: '#8a5a9a', hi: '#ffffff', b: '#ffe4f2', s: '#f6c8e4', d: '#d4a8e0' }, scales: false,
    pat: (f, g, sh) => { const w = Math.sin(f * 1.6 + g * 2.2) + Math.sin(f * 0.7 - g * 1.4); if (w > 0.9) return sh > 0 ? '#d6ecff' : '#b0d4f6'; return null; },
    back: (L) => {
      const puffs = []; for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; puffs.push([5.6 + Math.cos(a) * 5.3, 3.0 + Math.sin(a) * 2.9, 0.95 + 0.25 * Math.sin(k * 2.3), k % 2]); }
      L((f, g) => puffs.some(([cx, cy, r]) => Math.hypot(f - cx, g - cy) < r), (f, g) => { const p = puffs.find(([cx, cy, r]) => Math.hypot(f - cx, g - cy) < r); const hi = Math.hypot(f - p[0] + 0.3, g - p[1] + 0.3) < p[2] * 0.45; return p[3] ? (hi ? '#ffffff' : '#cfe6ff') : (hi ? '#ffffff' : '#ffd0ea'); }, '#a07ab8', 0.22);
    },
    front: (L) => { L((f, g) => star4(f, g, 0.4, -1.6, 0.6) || star4(f, g, 11.0, -1.8, 0.55), () => '#ffffff', '#c080c0', 0.14); } });
  // 20 달빛: 밤하늘색 몸에 초승달·별, 은은한 빛
  add({ pal: { o: '#0a0f2a', hi: '#6272c4', b: '#2c387e', s: '#202a66', d: '#151c4c' }, eye: '#ffe680',
    pat: (f, g, sh, c, x, y) => {
      if (Math.hypot(f - 6.3, g - 3.0) < 1.25 && Math.hypot(f - 6.85, g - 2.6) > 1.05) return '#ffe680';
      const h = hash(x >> 1, y >> 1, 20); if (h < 0.05) return '#fff8c0'; if (h < 0.075) return '#a8c0ff';
      return null;
    },
    back: (L) => { L((f, g) => ellD(f, g, 5.8, 3.0, 7.2, 4.2) <= 1, (f, g, x, y) => { const e = ellD(f, g, 5.8, 3.0, 7.2, 4.2); return dith(x, y) + 0.47 > 0.35 + e * 0.7 ? (e < 0.55 ? '#7a9aff' : '#4a62c8') : null; }, null, 0); },
    front: (L) => {
      L((f, g) => Math.hypot(f + 0.6, g + 1.2) < 1.0 && Math.hypot(f + 0.15, g + 1.55) > 0.82, () => '#fff0a0', '#a08020', 0.16);
      L((f, g) => star5(f, g, 11.8, -1.2, 0.55) || star5(f, g, 9.0, -2.4, 0.4), () => '#fff6b0', '#a08020', 0.14);
    } });
  // 21 용: 비취색 몸에 금빛 비늘, 뿔·갈기·긴 수염
  add({ pal: { o: '#0e3a2a', hi: '#a6f4c8', b: '#34c88e', s: '#20a272', d: '#127a52' }, scales: false, eye: '#e8204a',
    pat: (f, g, sh) => { if (f > 3 && f < 9 && bodyD(f, g) < 0.9) { const r = Math.floor(g / 0.7), q = ((f + (r % 2) * 0.45 + 20) % 0.9) - 0.45, w = g - r * 0.7; if (Math.abs(Math.hypot(q, w - 0.05) - 0.42) < 0.07) return '#ffd54a'; } if (g > 4.0) return sh > 0 ? '#fff0b0' : '#f0d070'; return null; },
    back: (L) => { L((f, g) => [3.6, 4.8, 6.0, 7.2, 8.3].some((cx, i) => inTri(f, g, cx - 0.55, 0.9 - i * 0.05, cx + 0.55, 0.9, cx + 0.2, -0.9 + (i % 2) * 0.35)), (f, g) => (g < 0 ? '#ffd54a' : '#e8402a'), '#5a1008', 0.2); },
    front: (L) => {
      L((f, g) => segD(f, g, 2.0, 1.0, 1.1, -0.9) < 0.22 || segD(f, g, 1.1, -0.9, 0.4, -1.2) < 0.16 || segD(f, g, 1.4, -0.2, 2.1, -0.8) < 0.14 || segD(f, g, 3.0, 0.9, 2.6, -1.0) < 0.2 || segD(f, g, 2.6, -1.0, 2.0, -1.5) < 0.15, () => '#ffe48a', '#6a4a00', 0.16);
      const poly = (pts, w) => (f, g) => pts.some((p, i) => i && segD(f, g, pts[i - 1][0], pts[i - 1][1], p[0], p[1]) < w);
      const w1 = poly([[0.4, 3.15], [-0.6, 2.5], [-1.6, 2.8], [-2.4, 2.2]], 0.15), w2 = poly([[0.5, 3.55], [-0.5, 4.4], [-1.5, 4.1], [-2.3, 4.8]], 0.15);
      L((f, g) => w1(f, g) || w2(f, g), () => '#ffd54a', '#6a4a00', 0.1);
    } });
  // 22 은하: 보랏빛 성운에 별이 총총, 토성 고리가 감싸요
  const ring = (f, g) => { const dx = f - 5.6, dy = g - 3.1, a = -0.2, u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a); const d = (u / 7.6) ** 2 + (v / 1.7) ** 2; return d <= 1 && d >= 0.74 ? v : null; };
  const ringCol = (f, g) => { const dx = f - 5.6, dy = g - 3.1, a = -0.2, u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a); const d = (u / 7.6) ** 2 + (v / 1.7) ** 2; return d > 0.92 ? '#ffb070' : d > 0.82 ? '#ffe8c0' : '#f0a080'; };
  add({ pal: { o: '#1a0a3a', hi: '#d8a8ff', b: '#7a44c8', s: '#5a30a0', d: '#3a1c78' }, scales: false,
    pat: (f, g, sh, c, x, y) => {
      const n = Math.sin(f * 1.3 + Math.sin(g * 2.1) * 1.5) + Math.sin(g * 1.7 - f * 0.6);
      const h = hash(x >> 1, y >> 1, 22); if (h < 0.05) return '#ffffff'; if (h < 0.07) return '#ffe0a0';
      if (star4(f, g, 7.3, 2.2, 0.55) || star4(f, g, 4.4, 4.0, 0.4)) return '#ffffff';
      return n > 1.1 ? (sh > 0 ? '#ff9ae0' : '#e060c0') : n > 0.3 ? '#a85cf0' : n > -0.6 ? c : '#3a1c78';
    },
    back: (L) => { L((f, g) => { const v = ring(f, g); return v !== null && v < 0; }, ringCol, '#5a2a1a', 0.16); },
    front: (L) => { L((f, g) => { const v = ring(f, g); return v !== null && v >= 0.15; }, ringCol, '#5a2a1a', 0.16); L((f, g) => star4(f, g, -0.9, 0.0, 0.8) || star4(f, g, 12.4, -1.4, 0.7), () => '#ffffff', '#8a5ad0', 0.14); } });
  // 23 천사: 진주빛 몸에 깃털 날개와 금빛 고리
  add({ pal: { o: '#7a6a8a', hi: '#ffffff', b: '#fbf6ff', s: '#e8def4', d: '#cfc0e0' }, eye: '#4a3a6a',
    pat: (f, g, sh) => (sh > 0.5 ? '#ffffff' : null),
    back: (L) => {
      // 위쪽 깃털부터 (뒤) 아래쪽 깃털 (앞) 차례로 그려서 깃털 사이 선이 보여요
      // 날개: 등에서 부채처럼 펼쳐진 깃털 (긴 것부터 = 뒤)
      const feathers = [[-1.75, 3.9], [-1.4, 4.4], [-1.05, 4.5], [-0.72, 4.1], [-0.4, 3.4]].map(([a, len]) => [5.6 + Math.cos(a) * len * 0.5, 1.0 + Math.sin(a) * len * 0.5, len * 0.5, 0.58, a]);
      feathers.push([6.2, 0.3, 1.6, 0.9, -0.75]);
      for (const [cx, cy, rx, ry, a] of feathers) L((f, g) => { const dx = f - cx, dy = g - cy, u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a); return (u / rx) ** 2 + (v / ry) ** 2 <= 1; }, (f, g) => { const dx = f - cx, dy = g - cy, v = -dx * Math.sin(a) + dy * Math.cos(a); return v < -0.15 ? '#ffffff' : v < 0.25 ? '#f2ecff' : '#dccff0'; }, '#8a7aa8', 0.2);
    },
    front: (L) => {
      L((f, g) => { const d = ellD(f, g, 2.3, -1.2, 1.9, 0.62); return d <= 1 && d >= 0.36; }, (f, g) => (g < -1.35 ? '#fff8c8' : g < -1.0 ? '#ffe066' : '#f0b820'), '#9a6a08', 0.18);
      L((f, g) => star4(f, g, -0.8, 0.2, 0.8) || star4(f, g, 12.6, 0.8, 0.6), () => '#ffffff', '#c0a0e0', 0.14);
    } });
  // 24 태양: 이글이글 햇살이 뻗어 나가요
  add({ pal: { o: '#8a3a00', hi: '#fff8c8', b: '#ffd23a', s: '#ffac1c', d: '#ee7c10' }, eye: '#6a2a00',
    pat: (f, g, sh) => { if (Math.hypot(f - 5.8, g - 3.0) < 1.5) return sh > 0 ? '#fffbe0' : '#ffe680'; if (ellD(f, g, 2.5, 3.9, 0.5, 0.3) <= 1) return '#ff9a5a'; return null; },
    back: (L) => {
      const R = (f, g) => { const dx = (f - 5.6) / 1.4, dy = g - 3.0, a = Math.atan2(dy, dx), d = Math.hypot(dx, dy); return d < 3.4 + 1.4 * Math.pow(Math.abs(Math.cos(a * 6)), 4); };
      L(R, (f, g) => { const d = Math.hypot((f - 5.6) / 1.4, g - 3.0); return d > 3.9 ? '#ff8a1a' : '#ffbe30'; }, '#a84a00', 0.22);
    } });
  // 25 전설의 별빛: 빛깔이 계속 바뀌는 몸, 왕관·날개·별 무리
  add({ pal: { o: '#2a1050', hi: '#ffffff', b: '#ffd8f0', s: '#c8b0ff', d: '#8a70e0' }, scales: true, eye: '#2a1050', legend: true,
    pat: (f, g, sh) => { const l = 0.62 + 0.16 * sh; return hsl(f * 28 + g * 34 + 180, 0.85, Math.min(0.9, Math.max(0.45, l))); },
    back: (L) => {
      L((f, g) => { const dx = (f - 5.6) / 1.5, dy = g - 3.0, a = Math.atan2(dy, dx), d = Math.hypot(dx, dy); return d < 3.2 + 1.8 * Math.pow(Math.abs(Math.cos(a * 4)), 8); }, (f, g) => hsl(Math.atan2(g - 3, f - 5.6) * 57 + 40, 0.9, 0.82), null, 0);
      const feathers = [[7.0, -0.6, 2.7, 0.6, -0.8], [7.8, -1.1, 2.4, 0.52, -1.05], [6.2, 0.1, 2.2, 0.58, -0.5]];
      L((f, g) => feathers.some(([cx, cy, rx, ry, a]) => { const dx = f - cx, dy = g - cy, u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a); return (u / rx) ** 2 + (v / ry) ** 2 <= 1; }), (f, g) => hsl(f * 40 + 200, 0.9, 0.86), '#5a3a8a', 0.2);
    },
    front: (L) => {
      const crown = (f, g) => (f > 1.1 && f < 3.7 && g > 0.0 && g < 0.7) || inTri(f, g, 1.1, 0.1, 1.2, -1.1, 2.0, 0.1) || inTri(f, g, 1.8, 0.1, 2.4, -1.5, 3.0, 0.1) || inTri(f, g, 2.8, 0.1, 3.6, -1.1, 3.7, 0.1);
      L(crown, (f, g) => (Math.hypot(f - 2.4, g - 0.35) < 0.25 ? '#5ad0ff' : g < -0.2 ? '#fff4a0' : '#ffcc30'), '#5a3a00', 0.2);
      L((f, g) => star5(f, g, -0.8, -0.6, 0.75) || star5(f, g, 12.8, -0.9, 0.6) || star4(f, g, 10.4, -2.6, 0.7) || star4(f, g, -1.4, 4.6, 0.6), (f, g) => hsl(f * 30, 0.9, 0.85), '#5a3a8a', 0.16);
    } });

  // ── 그리기 ───────────────────────────
  function drawSpecial(B, sp) {
    const sx = 12 / LW, sy = 6 / LH;
    const F = (u, v) => [(u - OX) * sx, (v - OY) * sy];
    const L = (inside, color, oc, ow) => layer(B, (u, v) => { const [f, g] = F(u, v); return inside(f, g); }, (u, v, x, y) => { const [f, g] = F(u, v); return color(f, g, x, y); }, oc, ow);
    const P = sp.pal;
    if (sp.back) sp.back(L, P);
    L(fishIn, (f, g, x, y) => {
      const dx = (f - 5.3) / 6, dy = (g - 3) / 2.8;
      const sh = 0.28 - 0.25 * dx - 0.62 * dy - 0.3 * (dx * dx + dy * dy) + dith(x, y) * 0.16;
      let c = tone4(sh, P);
      if (sp.scales !== false && f > 4.2 && f < 9.0 && g > 1.1 && g < 4.9 && ellD(f, g, 5.35, 3.0, 4.6, 2.25) <= 1) {
        const a1 = ((f * 0.95 + g) / 1.3) % 1, a2 = ((f * 0.95 - g + 20) / 1.3) % 1;
        if (a1 < 0.17 || a2 < 0.17) c = sh > 0.1 ? P.b : P.s;
      }
      if (sp.pat) { const q = sp.pat(f, g, sh, c, x, y); if (q) c = q; }
      const gd = Math.hypot(f - 1.25, g - 3.0);
      if (Math.abs(gd - 2.6) < 0.2 && f > 2.5 && g > 1.0 && g < 5.0) c = P.d;
      if (f > 9.0 && (segD(f, g, 9.0, 3.0, 11.6, 1.0) < 0.16 || segD(f, g, 9.0, 3.0, 11.6, 5.0) < 0.16 || segD(f, g, 9.3, 3.0, 11.0, 3.0) < 0.14)) c = P.d;
      // 눈: 반짝이 두 개 (고양이 붕어빵은 큰 동그란 눈)
      const er = sp.eye === 'cat' ? 0.78 : 0.66;
      if (Math.hypot(f - 2.05, g - 2.3) < er) c = Math.hypot(f - 1.8, g - 2.05) < 0.26 || Math.hypot(f - 2.3, g - 2.6) < 0.12 ? '#ffffff' : (sp.eye && sp.eye !== 'cat' ? sp.eye : P.o);
      if (sp.eye !== 'cat' && segD(f, g, 0.3, 3.25, 1.1, 3.4) < 0.17) c = P.d;
      return c;
    }, P.o, 0.3);
    if (sp.front) sp.front(L, P);
  }
  // 특제 붕어빵 그림 (20×14 논리 칸). sil = 실루엣(아직 못 본 것)
  A.special = (t, sil) => {
    const sp = SP[t - 1]; if (!sp) return null;
    return A.hd('special:' + t + (sil ? ':sil' : ''), W, H, (B) => drawSpecial(B, sp), sil ? (x) => { x.globalCompositeOperation = 'source-in'; x.fillStyle = sil === 2 ? '#2a2030' : '#6a5a70'; x.fillRect(0, 0, x.canvas.width, x.canvas.height); } : null);
  };
  A.SPECIAL_N = SP.length;
  A.SPECIAL_BOX = { w: W, h: H, fx: OX, fy: OY, fw: LW, fh: LH };
})();
