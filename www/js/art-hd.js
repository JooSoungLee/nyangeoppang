// 촘촘한 도트 그림 (논리 1칸 = 4픽셀): 고양이·앞발·붕어빵·붕어빵 틀
// 모양을 수식으로 정하고 한 픽셀씩 칠해요. 명암은 빛 방향(왼쪽 위)으로 3~4단계 + 격자 디더링
(function () {
  const A = NG.ART;
  const HD = (A.HD = 4);
  const cache = new Map();

  // ── 그림판 ─────────────────────────────
  const rgbaCache = {};
  function rgba(c) {
    let v = rgbaCache[c]; if (v) return v;
    let h = c.slice(1); if (h.length === 3) h = h.split('').map((q) => q + q).join('');
    v = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), h.length >= 8 ? parseInt(h.slice(6, 8), 16) : 255];
    rgbaCache[c] = v; return v;
  }
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.47);
  const dith = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
  function Buf(lw, lh) { const w = Math.round(lw * HD), h = Math.round(lh * HD); return { lw, lh, w, h, a: new Array(w * h).fill(null) }; }
  // 모양 하나: inside(u,v)인 곳을 color로 칠하고, 바깥 ow(논리 칸)만큼 테두리 oc
  function layer(B, inside, color, oc, ow) {
    const { w, h, a } = B;
    const m = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inside((x + 0.5) / HD, (y + 0.5) / HD)) m[y * w + x] = 1;
    if (oc && ow) {
      const r = Math.max(1, Math.round(ow * HD)); const offs = [];
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if ((dx || dy) && dx * dx + dy * dy <= r * r + 0.6) offs.push(dx, dy);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (m[y * w + x]) continue;
        for (let i = 0; i < offs.length; i += 2) { const X = x + offs[i], Y = y + offs[i + 1]; if (X >= 0 && Y >= 0 && X < w && Y < h && m[Y * w + X]) { a[y * w + x] = oc; break; } }
      }
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) { const c = color((x + 0.5) / HD, (y + 0.5) / HD, x, y); if (c) a[y * w + x] = c; }
    return m;
  }
  // 덧칠: fn이 색을 돌려주는 곳만
  function paint(B, fn, box) {
    const { w, h, a } = B;
    const x0 = box ? Math.max(0, Math.floor(box[0] * HD)) : 0, x1 = box ? Math.min(w, Math.ceil(box[2] * HD)) : w;
    const y0 = box ? Math.max(0, Math.floor(box[1] * HD)) : 0, y1 = box ? Math.min(h, Math.ceil(box[3] * HD)) : h;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = y * w + x; const c = fn((x + 0.5) / HD, (y + 0.5) / HD, x, y, a[i]); if (c) a[i] = c; }
  }
  function toCanvas(B) {
    const c = A.canvas(B.w, B.h); const x = c.getContext('2d');
    const img = x.createImageData(B.w, B.h);
    for (let i = 0; i < B.a.length; i++) { const col = B.a[i]; if (!col) continue; const [r, g, b, al] = rgba(col); img.data[i * 4] = r; img.data[i * 4 + 1] = g; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = al; }
    x.putImageData(img, 0, 0);
    c.lw = B.lw; c.lh = B.lh;
    return c;
  }
  function hd(key, lw, lh, draw, post) {
    let c = cache.get(key);
    if (!c) { const B = Buf(lw, lh); draw(B); c = toCanvas(B); if (post) { const x = c.getContext('2d'); x.imageSmoothingEnabled = false; post(x); } cache.set(key, c); }
    return c;
  }
  A.hd = hd;
  // 촘촘한 그림을 논리 크기로 놓기
  A.put = (x, img, px, py, sc) => { const s = sc || 1; x.drawImage(img, px, py, (img.lw || img.width) * s, (img.lh || img.height) * s); };
  // 일부만 (좌표는 논리 칸)
  A.putPart = (x, img, sx, sy, sw, sh, dx, dy, dw, dh) => {
    const f = img.lw ? img.width / img.lw : 1;
    if (sw <= 0 || sh <= 0) return;
    x.drawImage(img, sx * f, sy * f, sw * f, sh * f, dx, dy, dw === undefined ? sw : dw, dh === undefined ? sh : dh);
  };

  // ── 모양 계산 ───────────────────────────
  const ellD = (u, v, cx, cy, rx, ry) => ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2;
  const inEll = (u, v, cx, cy, rx, ry) => ellD(u, v, cx, cy, rx, ry) <= 1;
  function inTri(u, v, ax, ay, bx, by, cx, cy) {
    const d1 = (u - bx) * (ay - by) - (ax - bx) * (v - by), d2 = (u - cx) * (by - cy) - (bx - cx) * (v - cy), d3 = (u - ax) * (cy - ay) - (cx - ax) * (v - ay);
    return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
  }
  function segD(u, v, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay; const t = Math.max(0, Math.min(1, ((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy || 1)));
    const qx = ax + t * dx - u, qy = ay + t * dy - v; return Math.sqrt(qx * qx + qy * qy);
  }
  // 곡선(y = cy + f(t), t는 -1~1)까지의 거리
  function curveD(u, v, cx, cy, half, f) {
    let best = 9;
    for (let i = 0; i <= 24; i++) { const t = -1 + i / 12; const px = cx + t * half, py = cy + f(t); const d = Math.hypot(u - px, v - py); if (d < best) best = d; }
    return best;
  }
  const shrinkTri = (t, k, dy) => { const cx = (t[0] + t[2] + t[4]) / 3, cy = (t[1] + t[3] + t[5]) / 3; return [0, 1, 2].flatMap((i) => [cx + (t[i * 2] - cx) * k, cy + (t[i * 2 + 1] - cy) * k + (dy || 0)]); };
  const tone4 = (s, P) => (s > 0.42 ? P.hi : s > 0.0 ? P.b : s > -0.32 ? P.s : P.d);

  // ── 고양이 (귀여운 만화풍: 굵은 갈색 테두리, 거의 단색, 동그랗고 반짝이는 눈, ω 입, 분홍 볼, 앞치마) ─────
  // 32×30 (위 6칸은 모자 자리). 눈: open(고양이마다 기본 얼굴), blink 감음, happy 웃음, sad 슬픔, tight 겁먹음(><), wide 깜짝, shy 부끄러움
  const INK = '#4a3430';
  const CP = {
    // look: 기본 눈 (teary 촉촉한 큰 눈 + 걱정 눈썹, sleepy 반쯤 감은 눈, dot 동그란 점 눈)
    kongi: { o: INK, b: '#aeb3bf', s: '#989eac', t: '#767c8b', ear: '#f4b4bc', stripes: 1, look: 'teary' },
    mochi: { o: INK, b: '#fffdf8', s: '#ebe4da', t: '#e3d9cc', ear: '#f6b8c0', stripes: 0, look: 'sleepy' },
    cheese: { o: INK, b: '#f6aa60', s: '#e3914a', t: '#d5762c', ear: '#f7b4a8', stripes: 1, look: 'dot' },
    // 새 알바: pattern = 무늬 (calico 삼색 얼룩, tux 턱시도 흰 주둥이, point 샴 귀·얼굴), iris = 눈 색 (까만 털에서도 보이게)
    nabi: { o: INK, b: '#fffaf2', s: '#eee4d6', ear: '#f6b8c0', stripes: 0, look: 'dot', pattern: 'calico' },
    danchu: { o: '#261e26', b: '#4d4855', s: '#3f3a47', ear: '#e8a4b0', stripes: 0, look: 'dot', iris: '#f2cf4a', pattern: 'tux', wb: '#fffaf2', ws: '#e9e1d6', pawB: '#fffaf2', pawS: '#e9e1d6' },
    latte: { o: INK, b: '#f8eedd', s: '#ead9be', ear: '#c99a8a', stripes: 0, look: 'dot', iris: '#7cb6ee', pattern: 'point', pt: '#7a5644', pts: '#614435', ptm: '#c4a185', ptm2: '#b38f73', pawB: '#7a5644', pawS: '#614435' },
    kkamang: { o: '#1f1a21', b: '#4e4957', s: '#403b48', ear: '#d98c9a', stripes: 0, look: 'dot', iris: '#f4cf48' },
    // 1장 뒤 알바: 보리 고등어(갈회색 줄무늬, 초록 눈), 호두 갈색 줄무늬, 별이 러시안블루(무늬 없음, 초록 눈)
    bori: { o: INK, b: '#b5ad98', s: '#9d957f', t: '#5e574a', ear: '#f0b0b4', stripes: 1, look: 'dot', iris: '#8cc85a' },
    hodu: { o: INK, b: '#c08a5c', s: '#a87448', t: '#74482a', ear: '#f2b0a4', stripes: 1, look: 'dot', iris: '#e0a83a' },
    byeol: { o: '#3a3e4c', b: '#9aa6bc', s: '#8592aa', ear: '#d6a8b8', stripes: 0, look: 'dot', iris: '#6fdca0' },
  };
  A.CAT_PAL = CP;
  A.CAT_H = 30; A.CAT_TOP = 6;
  A.cat = function (id, eyes, cos) {
    eyes = eyes || 'open';
    return hd(`cat:${id}:${eyes}:${cos || ''}`, 32, 30, (B) => drawCat(B, id, eyes, cos));
  };
  const inRoundTri = (u, v, t, r) => inTri(u, v, ...t) || Math.min(segD(u, v, t[0], t[1], t[2], t[3]), segD(u, v, t[2], t[3], t[4], t[5]), segD(u, v, t[4], t[5], t[0], t[1])) < r;
  function drawCat(B, id, eyes, cos) {
    const P = CP[id] || CP.kongi;
    const K = P.o || INK; // 까만 고양이는 더 진한 테두리
    const O = 6, HX = 16, HY = O + 11.6, HRX = 13.2, HRY = 8.6;
    const look = eyes === 'open' ? P.look : eyes;
    const inHead = (u, v) => Math.pow(Math.abs(u - HX) / HRX, 2.3) + Math.pow(Math.abs(v - HY) / HRY, 2.3) <= 1;
    const earL = [5.3, O + 7.4, 11.8, O + 4.0, 6.0, O + 1.3], earR = [32 - 5.3, O + 7.4, 32 - 11.8, O + 4.0, 32 - 6.0, O + 1.3];
    const inEar = (u, v) => inRoundTri(u, v, earL, 1.1) || inRoundTri(u, v, earR, 1.1);
    // 몸 + 앞치마 (주문대 위로 살짝 보여요)
    layer(B, (u, v) => inEll(u, v, 16, O + 27.6, 10.6, 8.4), (u, v) => (u > 22 ? P.s : P.b), K, 0.5);
    layer(B, (u, v) => roundRect(u, v, 10.3, O + 21.0, 21.7, O + 32, 1.0) || segD(u, v, 11.1, O + 21.6, 12.6, O + 18.0) < 0.55 || segD(u, v, 20.9, O + 21.6, 19.4, O + 18.0) < 0.55, (u, v) => {
      if (!roundRect(u, v, 10.3, O + 21.0, 21.7, O + 32, 1.0)) return '#b8452f'; // 어깨끈
      if (u < 10.9 || u > 21.1 || v < O + 21.6) return '#b8452f'; // 테두리
      return '#fbf1de';
    }, K, 0.4);
    // 머리 + 귀 (테두리 한 번에)
    layer(B, (u, v) => inHead(u, v) || inEar(u, v), (u, v) => {
      if (inHead(u, v)) { const dx = (u - HX) / HRX, dy = (v - (HY - 1.8)) / HRY; return dx * dx * 0.85 + dy * dy > 1.0 && v > HY ? P.s : P.b; }
      return u > 16 ? P.s : P.b;
    }, K, 0.55);
    // 무늬 (새 알바)
    const fur = (c) => c === P.b || c === P.s;
    if (P.pattern === 'calico') paint(B, (u, v, x, y, cur) => { // 왼쪽 귀·이마는 주황, 오른쪽 귀 쪽은 고동색 얼룩 (가장자리는 울퉁불퉁)
      if (!fur(cur)) return;
      const sh = cur === P.s, wob = 0.45 * Math.sin(u * 1.9 + v * 1.1);
      if (ellD(u, v, 8.4, O + 6.6, 6.5 + wob, 5.4 + wob * 0.6) <= 1) return sh ? '#dd8a3c' : '#f3a656';
      if (ellD(u, v, 24.6, O + 4.4, 5.0 + wob, 4.2) <= 1) return sh ? '#3c302e' : '#54433e';
    });
    if (P.pattern === 'tux') paint(B, (u, v, x, y, cur) => { // 하얀 주둥이 + 이마의 흰 줄
      if (!fur(cur)) return;
      if (ellD(u, v, 16, O + 16.3, 5.8, 3.9) <= 1 || inTri(u, v, 16, O + 7.4, 13.6, O + 14.6, 18.4, O + 14.6)) return cur === P.s ? P.ws : P.wb;
    });
    if (P.pattern === 'point') paint(B, (u, v, x, y, cur) => { // 귀와 눈·코 둘레가 진한 갈색 (가장자리는 한 단계 옅게)
      if (!fur(cur)) return;
      const sh = cur === P.s;
      if (inEar(u, v) && !inHead(u, v)) return sh ? P.pts : P.pt;
      const d = ellD(u, v, 16, O + 13.9, 8.6, 5.3);
      if (d < 0.62) return sh ? P.pts : P.pt;
      if (d < 1) return sh ? P.ptm2 : P.ptm;
    });
    // 귀 안쪽
    const inL = shrinkTri(earL, 0.5, 0.7), inR = shrinkTri(earR, 0.5, 0.7);
    paint(B, (u, v, x, y, cur) => { if (cur && cur !== K && (inRoundTri(u, v, inL, 0.55) || inRoundTri(u, v, inR, 0.55))) return P.ear; }, [0, O, 32, O + 9]);
    // 줄무늬 (이마 세 줄 + 볼 옆 두 줄)
    if (P.stripes) paint(B, (u, v, x, y, cur) => {
      if (!cur || cur === K || !inHead(u, v)) return;
      const fv = v - O;
      if (fv > 3.1 && fv < 7.9 && Math.abs(u - 16) < 0.8 * (1 - (fv - 3.1) / 4.8) + 0.18) return P.t;
      for (const sx of [1, -1]) {
        const mx = (q) => (sx === 1 ? q : 32 - q);
        if (segD(u, v, mx(12.7), O + 3.9, mx(13.5), O + 6.7) < 0.55 - 0.07 * Math.max(0, fv - 4)) return P.t;
        if (segD(u, v, mx(3.0), O + 12.0, mx(5.6), O + 12.5) < 0.45 || segD(u, v, mx(3.3), O + 14.1, mx(5.4), O + 14.3) < 0.4) return P.t;
      }
    }, [0, O, 32, O + 21]);
    // 앞치마 붕어빵 무늬
    drawFish(B, 14.2, O + 22.2, 3.6, 1.8, BREAD.golden);
    // 볼
    const shy = look === 'shy';
    paint(B, (u, v, x, y, cur) => {
      if (!cur || cur === K || !inHead(u, v)) return;
      for (const cx of [7.9, 24.1]) {
        const d = ellD(u, v, cx, O + 15.3, shy ? 2.6 : 1.9, shy ? 1.35 : 1.0);
        if (d > 1) continue;
        if (shy) for (const k of [-1.0, 0, 1.0]) if (segD(u, v, cx + k + 0.4, O + 14.6, cx + k - 0.4, O + 15.9) < 0.18) return '#d9556e';
        return d < 0.55 ? (shy ? '#f27f92' : '#f59aa6') : (shy ? '#f59aa6' : '#f8bcc3');
      }
    }, [0, O + 12, 32, O + 18]);
    // 눈
    const EY = O + 12.3;
    for (const [cx, side] of [[11.3, -1], [20.7, 1]]) drawEye(B, P, look, cx, EY, side, inHead);
    // 코 + 입
    paint(B, (u, v) => {
      if (inRoundTri(u, v, [15.45, O + 14.05, 16.55, O + 14.05, 16, O + 14.75], 0.2)) return v < O + 14.2 ? '#f2a0aa' : '#d9707c';
    }, [14, O + 13.5, 18, O + 15.2]);
    paint(B, (u, v) => {
      const my = O + 15.05;
      // 코믹 표정 (2026-12-09): 외칠 때 크게 벌린 입, 어질어질 물결 입, 한쪽만 올라간 으쓱 입
      if (look === 'yell') { const d = ellD(u, v, 16, O + 16.45, 2.15, 1.75); if (d > 1 || v < O + 14.95) return; if (d > 0.68 || v < O + 15.2) return K; return v > O + 17.05 ? '#e46a7e' : '#8a3040'; }
      if (look === 'dizzy') { if (Math.abs(u - 16) < 1.9 && Math.abs(v - (O + 15.7 + 0.32 * Math.sin((u - 16) * 4.2))) < 0.19) return K; return; }
      if (look === 'smug') { if (curveD(u, v, 16.2, O + 15.4, 1.5, (q) => (q > 0 ? -0.55 * q * q : 0.12 * q)) < 0.2) return K; if (segD(u, v, 16, O + 14.75, 16, O + 15.2) < 0.16) return K; return; }
      if (look === 'tight' || look === 'shy') { if (Math.abs(u - 16) < 1.7 && Math.abs(v - (O + 15.5 + 0.28 * Math.sin((u - 16) * 3.3))) < 0.19) return K; return; }
      if (look === 'sad') { const d = Math.hypot(u - 16, v - (O + 16.7)); if (Math.abs(d - 0.95) < 0.19 && v < O + 16.3) return K; return; }
      if (look === 'wide' || look === 'sleepy') {
        const d = Math.hypot(u - 16, v - (O + 15.95));
        if (Math.abs(d - 0.55) < 0.18) return K;
        if (d < 0.4) return '#c95a6a';
        if (segD(u, v, 16, O + 14.75, 16, O + 15.35) < 0.15) return K;
        return;
      }
      if (segD(u, v, 16, O + 14.75, 16, my) < 0.16) return K;
      for (const k of [-1, 1]) { const d = Math.hypot(u - (16 + k * 0.78), v - my); if (Math.abs(d - 0.78) < 0.18 && v > my - 0.05) return K; }
      if (look === 'happy' && inEll(u, v, 16, O + 16.25, 0.95, 0.75) && v > O + 15.85) return v > O + 16.4 ? '#e46a7e' : '#8a3040';
      if (look === 'tongue' && inEll(u, v, 16.85, O + 16.35, 0.62, 0.85) && v > O + 15.5) return Math.hypot(u - 16.85, v - (O + 16.6)) < 0.18 ? '#d9556e' : '#f591ad'; // 혀 날름
    }, [12, O + 14, 20, O + 18.6]);
    // 땀·눈물·콧물 방울
    if (look === 'tight' || look === 'shy') layer(B, (u, v) => inEll(u, v, 27.0, O + 7.0, 0.85, 1.05) || inTri(u, v, 27.0, O + 4.9, 26.2, O + 6.8, 27.8, O + 6.8), (u, v) => (Math.hypot(u - 26.7, v - (O + 6.8)) < 0.3 ? '#ffffff' : '#a8daf7'), '#4a6a8a', 0.25);
    if (look === 'sad') for (const tx of [8.6, 23.4]) layer(B, (u, v) => inEll(u, v, tx, O + 15.0, 0.55, 0.75) || inTri(u, v, tx, O + 13.7, tx - 0.5, O + 14.8, tx + 0.5, O + 14.8), () => '#a8daf7', '#4a6a8a', 0.2);
    if (id === 'mochi' && eyes === 'blink') layer(B, (u, v) => Math.hypot(u - 18.7, v - (O + 15.2)) < 1.4, (u, v) => (Math.hypot(u - 18.3, v - (O + 14.7)) < 0.45 ? '#ffffff' : '#d6ecfb'), '#7fb0d8', 0.22);
    drawCos(B, P, cos, O);
  }
  function drawEye(B, P, look, cx, cy, side, inHead) {
    const K = P.o || INK;
    // 코믹 표정의 눈: 외침 = > <, 혀 날름 = 웃는 눈, 윙크 = 한쪽만 감기
    if (look === 'yell') look = 'tight';
    else if (look === 'tongue') look = 'happy';
    else if (look === 'wink') look = side < 0 ? 'happy' : P.look;
    const box = [cx - 3.6, cy - 4.6, cx + 3.6, cy + 3.4];
    const brows = (inner, outer) => paint(B, (u, v) => { if (segD(u, v, cx - side * 1.3, cy - inner, cx + side * 1.6, cy - outer) < 0.24) return K; }, box);
    const shine = (ex, ey, r1, r2) => (u, v) => Math.hypot(u - (ex - r1 * 0.75), v - (ey - r1 * 0.95)) < r1 * 0.42 || Math.hypot(u - (ex + r1 * 0.4), v - (ey + r2 * 0.45)) < r1 * 0.18;
    if (look === 'teary' || look === 'sad' || look === 'dot' || look === 'shy') {
      const big = P.iris && look === 'dot'; // 색 있는 눈은 조금 크게
      const rx = big ? 1.75 : look === 'dot' ? 1.4 : look === 'shy' ? 1.2 : 1.8, ry = big ? 1.95 : look === 'dot' ? 1.6 : look === 'shy' ? 1.4 : 2.05;
      const ex = look === 'shy' ? cx - 0.5 : cx, ey = look === 'shy' ? cy + 0.6 : look === 'sad' ? cy + 0.2 : cy;
      const sh = shine(ex, ey, Math.max(rx, ry), ry);
      paint(B, (u, v) => {
        if (!inEll(u, v, ex, ey, rx, ry)) return;
        if (sh(u, v)) return '#ffffff';
        if (P.iris && !inEll(u, v, ex, ey + 0.1, rx * 0.48, ry * 0.74)) return P.iris; // 동공 둘레 색
        if ((look === 'teary' || look === 'sad') && inEll(u, v, ex, ey + ry * 0.55, rx * 0.72, ry * 0.32)) return '#5a4a58'; // 촉촉한 아래 반짝임
        return '#2b1f1d';
      }, box);
      if (look === 'teary' || look === 'sad' || look === 'shy') brows(3.5, 2.75);
      return;
    }
    if (look === 'dizzy') { // 빙글빙글 소용돌이 눈
      paint(B, (u, v) => {
        const dx = u - cx, dy = v - cy, d = Math.hypot(dx, dy); if (d > 1.95) return;
        const a = Math.atan2(dy, dx) * side, r = 0.35 + ((a + Math.PI) / (2 * Math.PI)) * 0.75;
        for (const k of [0, 0.75]) if (Math.abs(d - (r + k)) < 0.22) return K;
      }, box);
      return;
    }
    if (look === 'smug') { // 반쯤 내리깐 눈, 눈동자는 옆으로 + 한쪽 올린 눈썹
      paint(B, (u, v) => {
        const lid = cy - 0.35;
        if (Math.abs(v - lid) < 0.26 && Math.abs(u - cx) < 2.0) return K;
        if (v > lid && inEll(u, v, cx + 0.55, cy + 0.35, 1.35, 1.15)) return Math.hypot(u - cx, v - (cy + 0.1)) < 0.3 ? '#ffffff' : '#2b1f1d';
      }, box);
      paint(B, (u, v) => { if (segD(u, v, cx - side * 1.4, cy - 2.3, cx + side * 1.4, cy - 2.9) < 0.22) return K; }, box);
      return;
    }
    if (look === 'sleepy') {
      paint(B, (u, v) => {
        const lid = cy - 0.05 + side * (u - cx) * 0.06;
        if (Math.abs(v - lid) < 0.26 && Math.abs(u - cx) < 1.95) return K;
        if (v > lid && inEll(u, v, cx, cy + 0.2, 1.55, 1.35)) return Math.hypot(u - (cx - 0.5), v - (cy + 0.55)) < 0.3 ? '#ffffff' : '#2b1f1d';
      }, box);
      return;
    }
    if (look === 'wide') {
      paint(B, (u, v) => {
        const d = ellD(u, v, cx, cy, 1.95, 2.15);
        if (d > 1) return;
        if (d > 0.72) return K;
        if (Math.hypot(u - cx, v - (cy + 0.2)) < 0.75) return Math.hypot(u - (cx - 0.25), v - (cy - 0.05)) < 0.22 ? '#ffffff' : '#2b1f1d';
        return '#ffffff';
      }, box);
      return;
    }
    paint(B, (u, v) => {
      if (look === 'blink') return curveD(u, v, cx, cy + 0.2, 1.75, (t) => 0.55 * (1 - t * t)) < 0.3 ? K : undefined;
      if (look === 'happy') return curveD(u, v, cx, cy + 0.55, 1.75, (t) => -0.85 * (1 - t * t)) < 0.32 ? K : undefined;
      if (look === 'tight') {
        const tipX = cx - side * 1.25, endX = cx + side * 1.45;
        return Math.min(segD(u, v, endX, cy - 1.55, tipX, cy), segD(u, v, tipX, cy, endX, cy + 1.55)) < 0.32 ? K : undefined;
      }
    }, box);
  }
  function drawCos(B, P, cos, O) {
    if (!cos) return;
    if (cos === 'ribbon') { // 오른쪽 귀 옆 분홍 리본
      const K = [21.4, O + 3.7];
      const Lp = [K[0], K[1], 18.2, O + 1.5, 18.4, O + 5.3], Rp = [K[0], K[1], 24.7, O + 1.2, 24.9, O + 5.0];
      layer(B, (u, v) => inRoundTri(u, v, Lp, 0.6) || inRoundTri(u, v, Rp, 0.6), (u, v) => {
        if (Math.hypot(u - (u < K[0] ? 19.2 : 23.6), v - (O + 2.2)) < 0.55) return '#fcd3de';
        return v > K[1] + 0.7 ? '#e46d8d' : '#f591ad';
      }, INK, 0.4);
      layer(B, (u, v) => inEll(u, v, K[0], K[1] + 0.1, 1.05, 1.15), (u, v) => (v > K[1] + 0.4 ? '#d95a7c' : '#ee7f9d'), INK, 0.35);
    }
    if (cos === 'beanie') { // 귀 사이에 얹은 털모자 + 방울
      const cy = O + 5.4;
      layer(B, (u, v) => (inEll(u, v, 16, cy, 8.1, 5.6) && v < O + 7.2) || Math.hypot(u - 16, v - (O - 0.9)) < 1.9, (u, v, x) => {
        if (Math.hypot(u - 16, v - (O - 0.9)) < 1.9) return Math.hypot(u - 15.4, v - (O - 1.5)) < 0.7 ? '#ffffff' : v > O - 0.4 ? '#eadcc4' : '#fff6e6';
        if (v > O + 5.0) return ((x >> 2) % 3 === 0) ? '#c9832c' : '#e0a040';
        if (Math.abs(v - (O + 2.6)) < 0.45) return '#d9504a';
        return u > 20.5 ? '#e5ae4c' : '#f4c35e';
      }, INK, 0.45);
    }
    if (cos === 'flower') { // 왼쪽 귀 옆 파란 꽃핀 (모찌 앞발 색)
      const fx = 10.4, fy = O + 3.7;
      const petal = (u, v) => { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5; if (Math.hypot(u - (fx + Math.cos(a) * 1.45), v - (fy + Math.sin(a) * 1.45)) < 1.25) return true; } return false; };
      layer(B, (u, v) => petal(u, v) || Math.hypot(u - fx, v - fy) < 1, (u, v) => {
        const d = Math.hypot(u - fx, v - fy);
        if (d < 0.75) return d < 0.3 ? '#fff8d0' : '#f6c94c';
        return v > fy + 0.6 ? '#7aa6e0' : '#9cc4f2';
      }, INK, 0.38);
    }
    if (cos === 'nightcap') { // 오른쪽으로 축 늘어진 잠옷 모자
      const spine = [];
      for (let i = 0; i <= 40; i++) { const t = i / 40; const ax = 16, ay = O + 4.2, bx = 16.8, by = O - 4.2, cx = 25.0, cy = O - 0.6; spine.push([(1 - t) * (1 - t) * ax + 2 * (1 - t) * t * bx + t * t * cx, (1 - t) * (1 - t) * ay + 2 * (1 - t) * t * by + t * t * cy, 7.2 * (1 - t) + 0.5 * t]); }
      const trimTop = (u) => O + 3.6 + 0.028 * (u - 16) ** 2;
      const inCap = (u, v) => v < trimTop(u) + 0.6 && spine.some(([x, y, w]) => Math.hypot(u - x, v - y) < w);
      layer(B, inCap, (u, v) => {
        if ((Math.round(u * 0.9) + Math.round(v * 0.9)) % 4 === 0 && Math.hypot(u - Math.round(u * 0.9) / 0.9, v - Math.round(v * 0.9) / 0.9) < 0.3) return '#eef3ff';
        return u > 19.5 && v > O ? '#6f8fcf' : '#86a6e2';
      }, INK, 0.45);
      layer(B, (u, v) => Math.abs(u - 16) < 7.9 && v >= trimTop(u) && v <= trimTop(u) + 1.5, (u, v) => (v > trimTop(u) + 0.9 ? '#e6e0d6' : '#ffffff'), INK, 0.4);
      layer(B, (u, v) => Math.hypot(u - 25.4, v - (O + 0.1)) < 1.45, (u, v) => (Math.hypot(u - 25.0, v - (O - 0.3)) < 0.5 ? '#ffffff' : v > O + 0.5 ? '#e6e0d6' : '#fbf8f2'), INK, 0.38);
    }
    if (cos === 'bandana') { // 목에 두른 빨간 물방울 반다나
      layer(B, (u, v) => {
        const top = O + 18.5 + 0.012 * (u - 16) ** 2;
        return (Math.abs(u - 16) < 9.2 && v >= top && v <= top + 1.5) || inRoundTri(u, v, [12.4, O + 19.4, 19.6, O + 19.4, 16, O + 22.0], 0.4);
      }, (u, v) => {
        const gx = Math.round(u / 1.8) * 1.8, gy = Math.round((v - (Math.round(u / 1.8) % 2 ? 0.9 : 0)) / 1.8) * 1.8 + (Math.round(u / 1.8) % 2 ? 0.9 : 0);
        if (Math.hypot(u - gx, v - gy) < 0.36) return '#fbe9df';
        return u > 20 ? '#c4423c' : '#de5248';
      }, INK, 0.4);
    }
    if (cos === 'glasses') { // 동그란 갈색 안경
      const EY = O + 12.3;
      paint(B, (u, v) => {
        for (const ex of [11.3, 20.7]) {
          const d = Math.hypot(u - ex, v - EY);
          if (Math.abs(d - 2.5) < 0.3) return '#6a4028';
          if (d < 2.2 && segD(u, v, ex - 1.5, EY - 0.4, ex - 0.4, EY - 1.5) < 0.2) return '#ffffff';
        }
        if (segD(u, v, 13.8, EY - 0.3, 18.2, EY - 0.3) < 0.22 && v < EY - 0.1 + 0.05 * Math.abs(u - 16)) return '#6a4028';
        if (segD(u, v, 8.8, EY - 0.5, 3.6, EY - 1.1) < 0.2 || segD(u, v, 23.2, EY - 0.5, 28.4, EY - 1.1) < 0.2) return '#6a4028';
      }, [3, EY - 3.2, 29, EY + 3.2]);
    }
    if (cos === 'bell') {
      layer(B, (u, v) => { const top = O + 19.3 + 0.014 * (u - 16) ** 2; return Math.abs(u - 16) < 7.8 && v >= top && v <= top + 1.0; },
        (u, v) => (v < O + 19.55 + 0.014 * (u - 16) ** 2 ? '#ec6a5a' : '#d9504a'), INK, 0.35);
      layer(B, (u, v) => inEll(u, v, 16, O + 21.3, 1.35, 1.3), (u, v) => {
        if (Math.hypot(u - 15.55, v - (O + 20.85)) < 0.42) return '#fff4b8';
        if (Math.abs(v - (O + 21.55)) < 0.13 && Math.abs(u - 16) < 0.9) return '#7a5410';
        return v > O + 21.7 ? '#e0a83a' : '#f6c94c';
      }, INK, 0.35);
    }
    if (cos === 'scarf') {
      layer(B, (u, v) => {
        const top = O + 18.7 + 0.012 * (u - 16) ** 2;
        if (Math.abs(u - 16) < 10.0 && v >= top && v <= top + 2.2) return true;
        return u > 19.4 && u < 23.0 && v > O + 20 && v < O + 24 - (u - 19.4) * 0.1;
      }, (u, v, x) => {
        if (v > O + 23.2 && u > 19.4) return ((x >> 2) % 2) ? '#f3e6cf' : '#e0cfb0';
        if (((u * 1.6 + v) % 1.5) < 0.3) return '#c0443e';
        return '#e45a4c';
      }, INK, 0.4);
    }
    if (cos === 'beret') {
      layer(B, (u, v) => inEll(u, v, 14.2, O + 3.1, 9.0, 2.3) || inEll(u, v, 14.6, O + 1.6, 7.0, 2.5) || Math.hypot(u - 15.4, v - (O - 1.1)) < 0.75,
        (u, v) => (v > O + 3.6 || u > 19 ? '#3a5fa0' : '#5a80c8'), INK, 0.45);
    }
    if (cos === 'chefhat') {
      layer(B, (u, v) => Math.hypot(u - 11.4, v - (O - 1.5)) < 2.8 || Math.hypot(u - 16, v - (O - 2.6)) < 3.2 || Math.hypot(u - 20.6, v - (O - 1.5)) < 2.8 || (u > 9.6 && u < 22.4 && v > O - 1.4 && v < O + 3.8),
        (u, v) => (v > O + 1.6 ? (v > O + 3.0 ? '#ddd6c8' : '#efebe2') : u > 18.5 ? '#f1eee7' : '#ffffff'), INK, 0.45);
    }
  }

  // ── 사람 뒷모습 (손님·하루) 30×36 ──────────────────
  // 손님은 리어카를 보고 서 있어서 뒷모습이에요. look 재료(data.js)는 예전 그대로 써요
  const OUT = INK, SKIN = '#fbdcc4', SKIN_S = '#efc0a4';
  // 사람·강아지는 고양이와 같은 만화풍: 테두리는 모두 갈색으로 굵게, 명암은 두 단계, 점무늬(디더링) 없이
  const inkLayer = (B, inside, color, oc, ow) => layer(B, inside, color, oc ? INK : oc, oc ? Math.max(ow || 0, 0.42) : ow);
  const flat = (s, P) => (s > 0.62 ? P.hi : s > -0.22 ? P.b : P.s);
  const palOf = (c) => ({ hi: A.shade(c, 1.22), b: c, s: A.shade(c, 0.84), d: A.shade(c, 0.68) });
  A.cust = function (id, f) {
    const t = id === 'haru' ? { look: A.HARU_LOOK } : NG.DATA.CUSTOMERS.find((c) => c.id === id);
    return hd('cust:' + id + ':' + (f || 0), 30, 36, (B) => drawPerson(B, id, t.look, f || 0));
  };
  function drawPerson(B, id, L, f) {
    const layer = inkLayer, tone4 = flat, dith = () => 0;
    const cx = 15;
    if (L.snow) { drawSnowman(B, f); return; }
    const kid = id === 'haru', old = !!L.bun;
    const o = kid ? { top: 12, headH: 9, coatH: 9, legH: 4, w: 10 } : old ? { top: 8, headH: 10.4, coatH: 12.6, legH: 3, w: 12 } : { top: 5, headH: 10.4, coatH: 12.6, legH: 6, w: 12 };
    const hy = o.top, cy = hy + o.headH, ly = cy + o.coatH, sy = ly + o.legH, hw = o.w / 2;
    const CP = palOf(L.coat), HP = palOf(L.hair || '#2b2230'), PP = palOf(L.pants || '#2b2a38');
    const shoe = L.shoe || '#1f1c26';
    const lift = [f === 1 ? 1 : 0, f === 2 ? 1 : 0];
    const shadeXY = (u, v, x, y, u0, v0, sw, sh, k) => 0.28 - (u - u0) / sw * (k || 0.9) - (v - v0) / sh * 0.3 + dith(x, y) * 0.18;
    // 등에 멘 커다란 자루 (몸 뒤)
    if (L.sack) {
      layer(B, (u, v) => inEll(u, v, cx + 5.2, hy + 12.5, 5, 7) || inEll(u, v, cx + 4.6, hy + 4.9, 1.7, 1.4), (u, v, x, y) => {
        if (v < hy + 6.1) return v < hy + 4.6 ? '#9a7a4a' : '#6e5030';
        const k = shadeXY(u, v, x, y, cx + 3, hy + 9, 10, 14, 0.8);
        if (((x * 5 + y * 3) % 13) === 0) return '#7a5a34';
        return k > 0.32 ? '#c9a06a' : k > -0.1 ? '#ad8550' : '#8a663c';
      }, OUT, 0.32);
    }
    // 다리 + 신발
    for (const [side, lf] of [[-1, lift[0]], [1, lift[1]]]) {
      const x0 = side < 0 ? cx - 4.1 : cx + 0.9;
      layer(B, (u, v) => u > x0 && u < x0 + 3.2 && v > ly - 0.6 && v < sy - lf + 0.4, (u, v, x, y) => {
        const k = 0.2 - (u - x0) / 3.2 * 0.9 + dith(x, y) * 0.2;
        return k > 0.05 ? PP.b : k > -0.35 ? PP.s : PP.d;
      }, OUT, 0.3);
      layer(B, (u, v) => inEll(u, v, x0 + 1.6 + side * 0.4, sy - lf + 0.75, 2.2, 1.15) && v < sy - lf + 1.7, (u, v, x, y) => (v < sy - lf + 0.35 ? A.shade(shoe, 1.6) : shoe), OUT, 0.3);
    }
    // 할머니 긴 치마
    if (old) layer(B, (u, v) => v > ly - 1.4 && v < ly + 1.8 && Math.abs(u - cx) < hw + 0.5 - (v - ly) * 0.1, (u, v, x, y) => (((u * 2) | 0) % 2 ? A.shade(L.coat, 0.66) : A.shade(L.coat, 0.74)), OUT, 0.3);
    // 외투 (어깨는 둥글게, 아래로 갈수록 조금 넓게)
    const coatHW = (v) => hw + 0.7 * (v - cy) / o.coatH;
    const inCoat = (u, v) => (v > cy + 1.2 && v < ly + 0.2 && Math.abs(u - cx) < coatHW(v)) || (inEll(u, v, cx, cy + 1.7, hw - 0.1, 1.9) && v > cy - 0.3);
    const mCoat = layer(B, inCoat, (u, v, x, y) => {
      const k = shadeXY(u, v, x, y, cx, cy, o.w, o.coatH);
      let c = tone4(k, CP);
      if (v > cy + 2.4 && Math.abs(u - cx) < 0.2 && v < ly - 0.6) c = CP.d; // 등 솔기
      if (v > ly - 0.7) c = CP.d; // 밑단
      if (Math.abs(v - (cy + o.coatH * 0.62)) < 0.18 && Math.abs(u - cx) < coatHW(v) - 0.6) c = CP.s; // 허리 주름
      return c;
    }, OUT, 0.32);
    // 후드
    if (L.hood) layer(B, (u, v) => inEll(u, v, cx, cy + 1.4, 4.3, 2.5) && v > cy - 0.6, (u, v, x, y) => {
      if (inEll(u, v, cx, cy + 0.6, 2.8, 1.2)) return A.shade(L.coat, 0.5);
      return tone4(shadeXY(u, v, x, y, cx, cy, 8, 4) - 0.15, CP);
    }, OUT, 0.28);
    // 형광 조끼 (경찰관)
    if (L.vest) paint(B, (u, v, x, y, cur) => {
      if (!mCoat[y * B.w + x] || cur === OUT || v < cy + 0.9 || v > ly - 0.9 || Math.abs(u - cx) > coatHW(v) - 0.5) return;
      if (Math.abs(v - (cy + 5.6)) < 0.42 || Math.abs(v - (cy + 8.8)) < 0.42) return dith(x, y) > 0.2 ? '#ffffff' : '#d7dde3';
      const k = shadeXY(u, v, x, y, cx, cy, o.w, o.coatH);
      return k > 0.3 ? '#e2f06a' : k > -0.1 ? '#c9dc3e' : '#a8bb2a';
    });
    // 책가방
    if (L.bag) {
      const BP = palOf(L.bag);
      layer(B, (u, v) => u > cx - 4.3 && u < cx + 4.3 && v > cy + 1.6 && v < cy + 9.8 && !((u < cx - 3.4 || u > cx + 3.4) && (v < cy + 2.4 || v > cy + 9.0)), (u, v, x, y) => {
        if (Math.abs(v - (cy + 4.4)) < 0.2) return BP.d; // 덮개 끝
        if (u > cx - 2.6 && u < cx + 2.6 && v > cy + 5.8 && v < cy + 9.0) return Math.abs(v - (cy + 6.5)) < 0.16 ? BP.d : BP.s; // 앞주머니
        return tone4(shadeXY(u, v, x, y, cx, cy + 2, 8.6, 8), BP);
      }, OUT, 0.3);
      paint(B, (u, v) => { if (Math.hypot(u - cx, v - (cy + 4.7)) < 0.45) return '#e8e2d0'; }, [cx - 1, cy + 4, cx + 1, cy + 5.4]);
    }
    // 목도리 (마니아)
    if (L.scarf) layer(B, (u, v) => (v > cy - 0.7 && v < cy + 1.5 && Math.abs(u - cx) < 4.0 - (v - cy) * 0.3) || (u > cx - 0.4 && u < cx + 1.9 && v > cy + 0.8 && v < cy + 7.4), (u, v, x, y) => {
      if (v > cy + 6.6) return (x >> 1) % 2 ? '#f2c14e' : '#c99a2e'; // 술
      if (((v * 2.2) | 0) % 2 === 0) return '#d9a536';
      return u < cx + 0.3 && v < cy + 1.5 ? '#ffd56a' : '#f2c14e';
    }, OUT, 0.26);
    // 팔·손 (외투 옆)
    for (const sd of [-1, 1]) {
      const ax = cx + sd * (hw + 0.2), ay = cy + 1.8, bx = cx + sd * (hw + 1.05), by = ly - 2.6;
      layer(B, (u, v) => segD(u, v, ax, ay, bx, by) < 1.25, (u, v, x, y) => {
        const k = 0.05 - sd * 0.35 - (v - cy) / o.coatH * 0.25 + dith(x, y) * 0.2;
        return k > 0.1 ? CP.b : k > -0.3 ? CP.s : CP.d;
      }, OUT, 0.3);
      const glove = L.glove;
      layer(B, (u, v) => Math.hypot(u - bx, v - (by + 1.25)) < 1.0, (u, v) => (glove ? (v < by + 1.0 ? A.shade(glove, 1.2) : glove) : v < by + 1.0 ? SKIN : SKIN_S), OUT, 0.28);
    }
    // 목·귀·머리
    layer(B, (u, v) => u > cx - 1.5 && u < cx + 1.5 && v > cy - 1.2 && v < cy + 0.4, () => SKIN_S, null, 0);
    const hrx = kid ? 4.7 : 5.0;
    for (const sd of [-1, 1]) layer(B, (u, v) => inEll(u, v, cx + sd * (hrx + 0.05), hy + o.headH * 0.55, 0.8, 1.15), (u, v) => (sd < 0 ? SKIN : SKIN_S), OUT, 0.26);
    const hcy = hy + o.headH / 2 + 0.2, hry = o.headH / 2;
    layer(B, (u, v) => inEll(u, v, cx, hcy, hrx, hry) && v < hy + o.headH - 0.3 + 0.35 * Math.cos((u - cx) * 1.6), (u, v, x, y) => {
      const dx = (u - cx) / hrx, dy = (v - hcy) / hry;
      let k = 0.3 - 0.45 * dx - 0.55 * dy - 0.25 * (dx * dx + dy * dy) + dith(x, y) * 0.15;
      // 머릿결 (가는 곡선 몇 줄)
      for (const q of [-2.2, -0.7, 0.9, 2.3]) if (Math.abs(u - (cx + q + 0.5 * dy * Math.sign(q || 1))) < 0.16 && dy > -0.55) k -= 0.35;
      if (Math.abs(dx + 0.35) < 0.18 && dy > -0.75 && dy < -0.35) return HP.hi; // 윤기
      return tone4(k, HP);
    }, OUT, 0.32);
    // 머리 장식·모자
    if (old) layer(B, (u, v) => Math.hypot(u - cx, v - (hy + 0.9)) < 2.2, (u, v, x, y) => {
      if (Math.abs(v - (hy + 0.9)) < 0.18 && u > cx - 1.4) return '#c9a44a'; // 비녀
      return tone4(0.3 - (u - cx) / 2.2 * 0.5 - (v - hy) / 2.2 * 0.6 + dith(x, y) * 0.2, HP);
    }, OUT, 0.3);
    if (L.cap) {
      const KP = palOf(L.cap);
      layer(B, (u, v) => inEll(u, v, cx, hy + 2.6, 4.75, 2.9) && v < hy + 3.6, (u, v, x, y) => {
        if (v > hy + 2.7) return u > cx - 1.1 && u < cx + 1.1 ? '#e8e0cc' : KP.d; // 뒤 조절끈
        if (Math.hypot(u - cx, v - hy) < 0.55) return KP.d;
        return tone4(shadeXY(u, v, x, y, cx, hy, 9.5, 3.5), KP);
      }, OUT, 0.3);
      if (id === 'police') paint(B, (u, v) => { if (inEll(u, v, cx, hy + 2.6, 4.75, 2.9) && Math.abs(v - (hy + 2.25)) < 0.28 && !(u > cx - 1.1 && u < cx + 1.1)) return '#d4af37'; }, [cx - 5, hy, cx + 5, hy + 4]);
    }
    if (L.beret) {
      const KP = palOf(L.beret);
      layer(B, (u, v) => inEll(u, v, cx - 0.5, hy + 1.2, 5.6, 1.9) || Math.hypot(u - (cx + 0.4), v - (hy - 0.9)) < 0.55, (u, v, x, y) => tone4(shadeXY(u, v, x, y, cx, hy, 11, 3.5), KP), OUT, 0.3);
    }
    if (L.helmet) {
      const KP = palOf(L.helmet);
      layer(B, (u, v) => inEll(u, v, cx, hy + 4.3, 5.2, 5.1) && v < hy + 8.6, (u, v, x, y) => {
        if (v > hy + 7.7) return '#2a2530';
        if (Math.abs(u - cx) < 0.85) return v < hy + 2 ? '#ffffff' : '#ece4d2';
        if (Math.hypot(u - (cx - 2.4), v - (hy + 1.8)) < 0.8) return '#ffffff';
        return tone4(shadeXY(u, v, x, y, cx, hy + 1, 10, 8), KP);
      }, OUT, 0.34);
    }
    if (L.chef) {
      layer(B, (u, v) => (u > cx - 4.1 && u < cx + 4.1 && v > hy - 0.6 && v < hy + 1.8) || Math.hypot(u - (cx - 2.3), v - (hy - 2.4)) < 2.4 || Math.hypot(u - (cx + 2.3), v - (hy - 2.4)) < 2.4 || Math.hypot(u - cx, v - (hy - 3.4)) < 2.6, (u, v, x, y) => {
        if (v > hy - 0.4) return v > hy + 1.1 ? '#d6d0c4' : '#ece8e0';
        if (Math.abs(u - (cx - 1.2)) < 0.15 || Math.abs(u - (cx + 1.2)) < 0.15) return '#dcd6ca';
        const k = 0.35 - (u - cx) / 9 - (v - hy + 3) / 6 + dith(x, y) * 0.2;
        return k > 0.2 ? '#ffffff' : k > -0.2 ? '#f0ede6' : '#dcd6cc';
      }, '#7a7468', 0.3);
    }
    if (kid) {
      // 하루: 빨간 털모자 + 흰 방울, 양 갈래 머리, 빨간 장갑
      for (const sd of [-1, 1]) {
        layer(B, (u, v) => inEll(u, v, cx + sd * 4.9, hy + 6.3, 1.15, 1.8), (u, v, x, y) => tone4(0.2 - sd * 0.3 - (v - hy - 6) * 0.2 + dith(x, y) * 0.2, HP), OUT, 0.26);
        layer(B, (u, v) => inEll(u, v, cx + sd * 4.6, hy + 4.7, 0.75, 0.55), () => '#d9504a', OUT, 0.2);
      }
      layer(B, (u, v) => inEll(u, v, cx, hy + 2.8, 4.95, 3.4) && v < hy + 4.9, (u, v, x, y) => {
        if (v > hy + 3.4) return ((x >> 1) % 2) ? '#a83a3a' : '#bf453e'; // 접은 단
        const k = shadeXY(u, v, x, y, cx, hy, 10, 4);
        if (((u - cx + 20) % 1.3) < 0.24) return '#b83c36'; // 골
        return k > 0.3 ? '#ef6a5c' : k > -0.1 ? '#d9504a' : '#b5403a';
      }, OUT, 0.32);
      layer(B, (u, v) => Math.hypot(u - cx, v - (hy - 0.7)) < 1.75, (u, v, x, y) => (Math.hypot(u - (cx - 0.5), v - (hy - 1.2)) < 0.7 ? '#ffffff' : dith(x, y) > 0.1 ? '#e6dcc8' : '#f6efe2'), OUT, 0.28);
    }
    // 손에 든 것
    const rhx = cx + hw + 1.05, rhy = ly - 1.35;
    if (L.case) {
      const KP = palOf(L.case);
      layer(B, (u, v) => (u > rhx - 2.3 && u < rhx + 3.9 && v > rhy + 0.6 && v < rhy + 5.0) || (segD(u, v, rhx - 0.3, rhy + 0.6, rhx + 1.6, rhy + 0.6) < 0.3 && v < rhy + 0.7), (u, v, x, y) => {
        if (v < rhy + 0.75) return KP.d;
        if (Math.abs(v - (rhy + 1.9)) < 0.18) return KP.d;
        if (Math.hypot(u - (rhx + 0.8), v - (rhy + 1.9)) < 0.35) return '#e8c25a';
        return tone4(shadeXY(u, v, x, y, rhx, rhy, 6, 5), KP);
      }, OUT, 0.3);
    }
    if (L.box) {
      layer(B, (u, v) => u > cx + 4.2 && u < cx + 12.3 && v > cy + 2.6 && v < cy + 9.8, (u, v, x, y) => {
        if (Math.abs(v - (cy + 5.9)) < 0.45) return '#d8c49a'; // 테이프
        if (Math.abs(u - (cx + 8.3)) < 0.12) return '#8a6634';
        const k = shadeXY(u, v, x, y, cx + 6, cy + 3, 8, 7);
        return k > 0.25 ? '#d9ae72' : k > -0.15 ? '#c99a5e' : '#a8783e';
      }, OUT, 0.3);
    }
    if (L.paint) {
      const px = cx - hw - 3.4, py = ly - 0.8;
      layer(B, (u, v) => inEll(u, v, px, py, 2.8, 1.45) && Math.hypot(u - (px + 1.3), v - (py + 0.55)) > 0.6, (u, v, x, y) => {
        for (const [dx, dy, c] of [[-1.6, -0.2, '#d9504a'], [-0.4, -0.75, '#3a7fd0'], [0.9, -0.6, '#f2c14e'], [-0.9, 0.6, '#5fae5a']]) if (Math.hypot(u - px - dx, v - py - dy) < 0.5) return c;
        return v < py ? '#f0e2c2' : '#d8c49e';
      }, OUT, 0.26);
    }
    if (L.dog) drawDog(B, f, cx - hw - 1.05, ly - 1.35);
  }
  // 산책하는 강아지 (보리): 옆모습, 사람 왼쪽
  function drawDog(B, f, hx, hy) {
    const layer = inkLayer, tone4 = flat, dith = () => 0;
    const fy = 35.6, c1 = '#e2bd86', c2 = '#c99c62', c3 = '#a8804a';
    const wag = f === 1 ? -0.6 : f === 2 ? 0.6 : 0;
    const legs = [[2.6, f === 1], [4.1, f === 2], [7.2, f === 2], [8.7, f === 1]];
    for (const [lx, up] of legs) layer(B, (u, v) => u > lx && u < lx + 1.05 && v > fy - 4.2 && v < fy - (up ? 0.9 : 0.25), (u) => (u < lx + 0.5 ? c2 : c3), OUT, 0.24);
    layer(B, (u, v) => segD(u, v, 9.8, fy - 5.2, 11.3, fy - 7.6 + wag) < 0.45, () => c2, OUT, 0.24);
    layer(B, (u, v) => inEll(u, v, 6.0, fy - 4.6, 4.0, 2.1) || Math.hypot(u - 2.4, v - (fy - 6.8)) < 1.95 || inEll(u, v, 0.9, fy - 6.1, 1.25, 0.85), (u, v, x, y) => {
      if (u > 3.9 && u < 8.6 && v > fy - 6.6 && v < fy - 3.6) return ((x >> 1) + (y >> 1)) % 2 ? '#c0392b' : '#a83228'; // 빨간 옷
      const k = 0.3 - (v - fy + 7) / 4 + dith(x, y) * 0.2;
      return k > 0.1 ? c1 : c2;
    }, OUT, 0.26);
    layer(B, (u, v) => inEll(u, v, 3.3, fy - 6.9, 0.75, 1.35), () => c3, OUT, 0.2); // 처진 귀
    paint(B, (u, v) => {
      if (Math.hypot(u - 1.7, v - (fy - 7.2)) < 0.32) return '#1d1823';
      if (Math.hypot(u + 0.05, v - (fy - 6.3)) < 0.4) return '#1d1823';
    }, [0, fy - 9, 4, fy - 5]);
    // 목줄
    paint(B, (u, v) => { if (segD(u, v, hx, hy, 3.9, fy - 6.2) < 0.17) return '#8a2a24'; });
  }
  function drawSnowman(B, f) {
    const layer = inkLayer, tone4 = flat, dith = () => 0;
    const cx = 15, b = f === 1 ? 0.5 : 0;
    const tone = (u, v, x, y, ccx, ccy, r) => {
      const k = 0.3 - (u - ccx) / r * 0.4 - (v - ccy) / r * 0.55 + dith(x, y) * 0.2;
      return k > 0.35 ? '#ffffff' : k > -0.05 ? '#eef2fa' : k > -0.4 ? '#d3dbea' : '#b8c2d8';
    };
    for (const sd of [-1, 1]) layer(B, (u, v) => segD(u, v, cx + sd * 5, 25 - b, cx + sd * 10.6, 21 - b) < 0.36 || segD(u, v, cx + sd * 9, 22.1 - b, cx + sd * 9.6, 20.2 - b) < 0.3, () => '#6b4a2e', null, 0);
    layer(B, (u, v) => Math.hypot(u - cx, v - (29.4 - b)) < 6.2, (u, v, x, y) => tone(u, v, x, y, cx, 29.4 - b, 6.2), '#5a6680', 0.3);
    layer(B, (u, v) => Math.hypot(u - cx, v - (19.3 - b)) < 4.8, (u, v, x, y) => tone(u, v, x, y, cx, 19.3 - b, 4.8), '#5a6680', 0.3);
    layer(B, (u, v) => inTri(u, v, cx - 4.4, 18.9 - b, cx - 6.4, 19.5 - b, cx - 4.4, 20.1 - b), () => '#e8823a', '#7a3a10', 0.2); // 당근 코 끝
    layer(B, (u, v) => (v > 23.3 - b && v < 25.1 - b && Math.abs(u - cx) < 4.3) || (u > cx + 1.2 && u < cx + 3.2 && v > 24.4 - b && v < 29.4 - b), (u, v, x, y) => (v > 28.6 - b ? ((x >> 1) % 2 ? '#d9504a' : '#a83a3a') : ((v * 2) | 0) % 2 ? '#d9504a' : '#c0443e'), '#5a1c1c', 0.26);
    layer(B, (u, v) => inEll(u, v, cx, 14.7 - b, 5.0, 0.95) || (u > cx - 3.2 && u < cx + 3.2 && v > 8.2 - b && v < 14.6 - b), (u, v) => {
      if (v > 12.6 - b && v < 13.8 - b && u > cx - 3.2 && u < cx + 3.2) return '#c0392b';
      if (u < cx - 1.9 && v < 12.6 - b) return '#4a4458';
      return '#2a2530';
    }, '#0e0c12', 0.3);
  }

  // ── 리어카 (움직이지 않는 부분은 한 번만 그려 두고, 전구·바퀴살만 매번) ─────
  const WD = { hi: '#e2ac78', b: '#c98b54', s: '#a8673d', d: '#8f5533', dd: '#6e3f24', o: '#3b2418' };
  // 세로 나뭇결: 판자마다 결이 조금씩 달라요
  function grainV(u, v, plank) { return Math.sin((u + 0.7 * Math.sin(v * 0.33 + plank * 1.9) + plank * 3.1) * 5.2); }
  function grainH(u, v) { return Math.sin((v + 0.35 * Math.sin(u * 0.21) + 0.2 * Math.sin(u * 0.07 + 1)) * 6.3); }
  const roundRect = (u, v, x0, y0, x1, y1, r) => {
    if (u < x0 || u > x1 || v < y0 || v > y1) return false;
    const cx = u < x0 + r ? x0 + r : u > x1 - r ? x1 - r : u, cy = v < y0 + r ? y0 + r : v > y1 - r ? y1 - r : v;
    return Math.hypot(u - cx, v - cy) <= r;
  };
  // 천막 (차양): 줄무늬 천 + 아래 물결 + 위에 쌓인 눈
  A.awningHD = (c1, c2, big) => {
    const C = A.CART;
    const ax0 = big ? C.x0 - 6 : C.x0 - 2, ax1 = big ? C.x1 + 6 : C.x1 + 2, aw = ax1 - ax0, ah = big ? 19 : 18;
    return hd('awning:' + c1 + c2 + (big ? 1 : 0), aw, ah, (B) => {
      const P1 = palOf(c1), P2 = palOf(c2);
      const sc = big ? 3.2 : 2.4; // 물결 깊이
      const inA = (u, v) => {
        if (v < 1.2 || u < 0 || u > aw) return false;
        if (v < 14.2) return true;
        const m = (u % 8) - 4;
        return (m * m) / 14 + ((v - 14.2) / sc) ** 2 <= 1;
      };
      layer(B, inA, (u, v, x, y) => {
        const k = Math.floor(u / 8) % 2, P = k ? P2 : P1;
        const t = (u % 8) / 8;
        let sh = 0.32 - Math.abs(t - 0.45) * 0.7 - (v - 2) / 14 * 0.35 + dith(x, y) * 0.14;
        if (v > 12.4 && v < 13.4) sh -= 0.45; // 접힌 그늘
        if (v < 2.3) sh += 0.4; // 위 말이 부분 빛
        return tone4(sh, P);
      }, '#2e1f24', 0.32);
      // 위 쇠막대
      paint(B, (u, v) => { if (v >= 0.9 && v < 1.7) return v < 1.2 ? '#6a5a60' : '#3b2a2c'; });
      // 눈이 조금 쌓였어요
      paint(B, (u, v, x, y) => { const top = 1.0 - 0.55 * (0.5 + 0.5 * Math.sin(u * 0.9) * Math.sin(u * 0.37 + 1)); if (v >= top - 0.6 && v < 1.0 + 0.25 * Math.sin(u * 1.3)) return dith(x, y) > 0.3 ? '#cfd8e8' : '#f1f5fb'; });
    });
  };
  // 간판 (글씨는 scene.js가 화면 해상도로). kind: wood 나무 · gold 금빛(상점) · neon 네온 · led 전광판 · rainbow 무지개 전광판
  A.signHD = (kind) => hd('sign:' + kind, 44, 11, (B) => {
    const gold = kind === 'gold';
    if (kind === 'neon' || kind === 'led' || kind === 'rainbow') {
      layer(B, (u, v) => roundRect(u, v, 0, 0, 44, 11, 0.8), (u, v, x, y) => {
        const inner = u > 1.1 && u < 42.9 && v > 1.1 && v < 9.9;
        if (!inner) return v < 1.1 ? '#4a4458' : '#2a2530';
        if (kind === 'neon') { const edge = Math.min(u - 1.1, 42.9 - u, v - 1.1, 9.9 - v); if (edge < 0.45) return '#ff8ad0'; if (edge < 0.8) return '#a83a7a'; return dith(x, y) > 0.4 ? '#22182a' : '#1c1424'; }
        const du = (u - 1.6) % 1.4, dv = (v - 1.6) % 1.4, ring = u < 2.6 || u > 41.4 || v < 2.6 || v > 8.4;
        if (ring && du < 0.7 && dv < 0.7) return kind === 'rainbow' ? ['#ff6b8a', '#ffd25a', '#a8e07a', '#7ec8e3', '#b08ad0'][Math.floor(u / 3 + v / 3) % 5] : '#ffd25a';
        return '#121018';
      }, '#0c0a10', 0.3);
      return;
    }
    const F = gold ? { hi: '#c9a03e', b: '#a8822a', s: '#8a6a1e', d: '#6a4e12' } : WD;
    layer(B, (u, v) => roundRect(u, v, 0, 0, 44, 11, 0.8), (u, v, x, y) => {
      const inner = u > 1.1 && u < 42.9 && v > 1.1 && v < 9.9;
      if (!inner) return tone4(0.2 - (v - 5.5) / 6 * 0.6 - (u < 1.1 ? -0.3 : u > 42.9 ? 0.3 : 0) + grainH(u, v) * 0.12 + dith(x, y) * 0.1, F);
      if (gold) { const k = 0.3 - (v - 1) / 9 * 0.6 + dith(x, y) * 0.12; return k > 0.25 ? '#fbe08a' : k > -0.05 ? '#f2c94c' : '#dcae36'; }
      if (v < 1.8) return '#d9c8a8'; // 안쪽 그늘
      return dith(x, y) > 0.36 ? '#ece0c4' : '#f6ecd6';
    }, '#24160f', 0.3);
    paint(B, (u, v) => { for (const nx of [2.1, 41.9]) if (Math.hypot(u - nx, v - 5.5) < 0.42) return gold ? '#fff2b0' : '#d8c8a8'; });
  });
  A.signKind = (st) => (st.goldsign ? 'gold' : ['wood', 'neon', 'led', 'rainbow'][st.signTier || 0]);
  // 바퀴 타이어 (바퀴살은 매번 그려요)
  A.wheelHD = () => hd('wheel', 20, 20, (B) => {
    layer(B, (u, v) => { const d = Math.hypot(u - 10, v - 10); return d < 9.2 && d > 5.3; }, (u, v, x, y) => {
      const d = Math.hypot(u - 10, v - 10), a = Math.atan2(v - 10, u - 10);
      if (d > 7.1) { if (((a * 14 / Math.PI) | 0) % 2 === 0 && d > 8.4) return '#1c1822'; return (u + v < 18) ? '#4a4250' : '#2b2433'; }
      return d > 6.2 ? (u + v < 19 ? '#8a8296' : '#5a5266') : '#3b3446';
    }, '#120f16', 0.3);
    layer(B, (u, v) => Math.hypot(u - 10, v - 10) < 1.4, (u, v) => (Math.hypot(u - 9.6, v - 9.6) < 0.6 ? '#c9c2d4' : '#8a8296'), '#1c1822', 0.25);
  });
  // 앞쪽 몸통·조리대 (메뉴판은 scene.js가 따로 그리면 noMenu). 가게 단계마다 재질이 달라요 (0 리어카만 손잡이·바퀴)
  // 이 그림의 가운데(메뉴판·진열장 자리)는 가려지니, 단계 차이는 오른쪽 몸통·아래 띠·조리대에서 잘 보이게
  A.cartBodyHD = (stage) => (stage ? storeBodyHD(stage) : cartBodyWood());
  const cartBodyWood = () => hd('cartBody', 140, 36, (B) => {
    const C = A.CART, X0 = C.x0 - 6, Y0 = C.counterY; // 이 그림 (0,0) = 장면 (12, 91)
    const bx0 = C.x0 - X0, bx1 = C.x1 - X0, by0 = C.bodyY + 1 - Y0, by1 = C.bodyY + 24 - Y0;
    // 다리 + 손잡이 (몸통 뒤)
    layer(B, (u, v) => u > C.x1 - 14 - X0 && u < C.x1 - 12 - X0 && v > by1 - 1 && v < 35.5, (u) => (u < C.x1 - 13 - X0 ? WD.d : WD.dd), WD.o, 0.3);
    layer(B, (u, v) => (u > bx1 - 0.5 && u < bx1 + 10 && v > C.bodyY + 10 - Y0 && v < C.bodyY + 12 - Y0) || (u > bx1 + 8 && u < bx1 + 10 && v > C.bodyY + 10 - Y0 && v < C.bodyY + 14.5 - Y0), (u, v) => (v < C.bodyY + 10.7 - Y0 ? WD.s : WD.d), WD.o, 0.3);
    // 몸통 판자
    layer(B, (u, v) => u > bx0 && u < bx1 && v > by0 - 1 && v < by1, (u, v, x, y) => {
      if (v > by1 - 2) return v < by1 - 1.6 ? WD.d : WD.dd; // 아래 띠
      if (v < by0) return '#5a341e'; // 조리대 그늘
      const rel = u - bx0 - 8; const plank = Math.floor((rel + 10) / 10);
      const pm = ((rel % 10) + 10) % 10;
      if (pm < 0.5) return WD.dd; // 판자 틈
      if (pm < 0.85) return WD.hi;
      const g = grainV(u, v, plank);
      let k = 0.05 - (u - bx0) / (bx1 - bx0) * 0.25 - (v - by0) / 24 * 0.15 + dith(x, y) * 0.12;
      if (g > 0.82) k -= 0.35; else if (g < -0.9) k += 0.2;
      if (Math.hypot(u - (bx0 + 8 + plank * 10 - 5), v - (by0 + 1.6)) < 0.38) return '#4a2c1c'; // 못
      return k > 0.12 ? WD.b : k > -0.25 ? WD.s : WD.d;
    }, WD.o, 0.3);
    // 조리대 (가로 판)
    layer(B, (u, v) => u > 0 && u < 136 && v > 0 && v < 4, (u, v, x, y) => {
      if (v < 0.6) return '#f0c48e';
      if (v > 3.4) return WD.d;
      const g = grainH(u, v);
      let k = 0.3 - (v / 4) * 0.4 + dith(x, y) * 0.1;
      if (g > 0.86) k -= 0.3;
      return k > 0.2 ? '#e8b884' : k > -0.05 ? '#d39a64' : '#b88050';
    }, WD.o, 0.3);
  });

  // ── 가게 단계별 앞쪽 몸통 재질 (u: 몸통 왼쪽부터, v: 몸통 위부터, W·H: 몸통 크기) ─────
  const GOLD = '#e0b24a';
  const STORE = {
    // 1 포장마차: 주황 비닐 치마 (주름·물결 밑단) + 흰 글씨 띠 + 오른쪽에 종이 메뉴
    1: {
      inside: (u, v, W, H) => v < H + 1.4 + 1.1 * Math.sin(u * 0.9),
      body: (u, v, x, y, W, H) => {
        if (v < 0) return '#7a3a14';
        if (v > 2.6 && v < 5.4) return v < 3.1 || v > 4.9 ? '#d9403a' : '#f6ecd6';
        const fold = Math.sin(u * 0.9 + Math.sin(v * 0.25) * 0.8);
        return tone4(0.12 + fold * 0.38 - v / H * 0.25 + dith(x, y) * 0.12, palOf('#e8873a'));
      },
      top: (u, v, x, y) => (v < 0.7 ? '#eef1f5' : v > 3.3 ? '#6a6e78' : dith(x, y) + (u % 9) / 30 > 0.35 ? '#c9ccd3' : '#b0b4bc'),
      post: (B, bx0, bx1) => {
        for (const mx of [bx1 - 34, bx1 - 22, bx1 - 10]) {
          layer(B, (u, v) => u > mx && u < mx + 8 && v > 12 && v < 22, (u, v) => (v > 14.5 && v < 21 && Math.floor((v - 14.5) / 1.6) % 1 === 0 && (v - 14.5) % 1.6 < 0.5 && u > mx + 1.2 && u < mx + 6.8 ? '#c0504a' : '#fbf3e0'), '#5a3a2a', 0.25);
          layer(B, (u, v) => u > mx + 3.2 && u < mx + 4.8 && v > 10.8 && v < 13.2, () => '#8a6a4a', '#3b2418', 0.2); // 집게
        }
      },
    },
    // 2 작은 가게: 하얀 타일 + 나무 걸레받이, 돌 조리대
    2: {
      body: (u, v, x, y, W, H) => {
        if (v < 0) return '#6a6660';
        if (v > H - 3) return v < H - 2.5 ? WD.hi : v > H - 0.8 ? WD.dd : WD.s;
        const row = Math.floor(v / 2.6), tu = (u + (row % 2) * 2.5) % 5, tv = v % 2.6;
        if (tu < 0.4 || tv < 0.4) return '#b8b2a8';
        if (tu < 1.1 && tv < 1.1) return '#ffffff';
        return dith(x, y) - v / H * 0.3 > 0.1 ? '#f6f3ec' : '#e8e3d8';
      },
      top: (u, v, x, y) => (v < 0.7 ? '#d8d6d2' : v > 3.3 ? '#5a5854' : (Math.sin(u * 3.1) * Math.sin(u * 1.7 + v * 5) > 0.6 ? '#7a7672' : dith(x, y) > 0.2 ? '#a8a4a0' : '#98948f')),
    },
    // 3 2층 붕어빵집: 짙은 호두나무 판넬 + 금테, 크림 대리석 조리대
    3: {
      body: (u, v, x, y, W, H) => {
        if (v < 0) return '#2e1a10';
        if ((v > 0.4 && v < 1.1) || (v > H - 3 && v < H - 2.3)) return GOLD;
        if (v > H - 2.3) return '#3a2216';
        const pu = u % 15.5, P = palOf('#6a3e26');
        if (pu < 1.2 || pu > 14.3 || v < 2.4 || v > H - 4.2) return pu < 0.5 ? '#2e1a10' : P.d;
        const inner = pu > 2.6 && pu < 12.9 && v > 3.8 && v < H - 5.6;
        if (!inner) return (pu < 2.6 || v < 3.8) ? P.hi : P.s; // 볼록한 판 테두리
        return tone4(0.1 - v / H * 0.3 + grainV(u, v, Math.floor(u / 15.5)) * 0.14 + dith(x, y) * 0.1, P);
      },
      top: (u, v, x, y) => (v < 0.7 ? '#fffaf0' : v > 3.3 ? '#a8946e' : Math.abs(Math.sin(u * 0.31 + v * 1.4 + Math.sin(u * 0.11) * 2)) < 0.07 ? '#c9b89a' : '#efe6d6'),
    },
    // 4 붕어빵 거리: 민트색 칠한 판자 + 크림 띠 + 붕어빵 동그라미 무늬
    4: {
      body: (u, v, x, y, W, H) => {
        if (v < 0) return '#2e5a4a';
        if (v < 1.6 || v > H - 2.6) return v > H - 0.8 || (v > 1.1 && v < 1.6) ? '#c9b48e' : '#f3e6cf';
        const pm = u % 6;
        if (pm < 0.45) return '#3f7a68';
        return tone4(0.15 - (u / W) * 0.25 - v / H * 0.15 + (pm < 0.9 ? 0.4 : 0) + dith(x, y) * 0.12, palOf('#7fc8b0'));
      },
      top: (u, v, x, y) => (v < 0.7 ? '#f6d6a8' : v > 3.3 ? WD.d : grainH(u, v) > 0.86 ? '#c99a64' : '#e8c08a'),
      post: (B, bx0, bx1) => {
        for (const cx of [bx1 - 30, bx1 - 12]) {
          layer(B, (u, v) => Math.hypot(u - cx, v - 14) < 5, () => '#fbf3e0', '#3f7a68', 0.3);
          layer(B, (u, v) => ((u - cx - 0.6) / 2.6) ** 2 + ((v - 14) / 1.5) ** 2 <= 1 || inTri(u, v, cx + 1.6, 14, cx + 3.6, 12.4, cx + 3.6, 15.6), (u, v) => (v < 13.6 ? '#f4b860' : '#e0903a'), '#8a4a1a', 0.2);
          paint(B, (u, v) => (Math.hypot(u - (cx - 1.4), v - 13.6) < 0.35 ? '#3b2418' : null));
        }
      },
    },
    // 5 붕어빵 도시: 흰 대리석 + 크롬 받침 + 푸른 LED 줄, 검은 화강암 조리대
    5: {
      body: (u, v, x, y, W, H) => {
        if (v < 0) return '#1a1a20';
        if (v < 0.9) return '#7ef0ff';
        if (v > H - 2.2) return v < H - 1.7 ? '#eef1f5' : v > H - 0.7 ? '#5a5e68' : '#a8acb6';
        if (Math.abs(Math.sin(u * 0.33 + v * 0.8 + Math.sin(u * 0.12 + v * 0.3) * 2.4)) < 0.06) return '#aab0ba';
        if (Math.abs(Math.sin(u * 0.21 - v * 0.5 + 1.3)) < 0.035) return '#c9ced6';
        return dith(x, y) - u / W * 0.3 > 0.05 ? '#f4f5f7' : '#e6e8ec';
      },
      top: (u, v, x, y) => (v < 0.7 ? '#7a7a86' : v > 3.3 ? '#101014' : (Math.sin(u * 7.3 + v * 3.1) * Math.sin(u * 2.9) > 0.7 ? '#5a5a66' : '#26262e')),
    },
    // 6 붕어빵 섬: 대나무 기둥 + 짚 술, 밝은 나무 조리대
    6: {
      inside: (u, v, W, H) => v < H + 0.8 + 2.2 * Math.abs(Math.sin(u * 1.7)),
      body: (u, v, x, y, W, H) => {
        if (v < 0) return '#5a4a1a';
        if (v > H - 3.5) return Math.sin(u * 3.3) > 0 ? '#e8d48a' : '#c9b060'; // 짚 술
        const pole = Math.floor(u / 3.1), t = (u % 3.1) / 3.1;
        if (t < 0.08) return '#5a4a1a';
        if ((v + pole * 3.7) % 7 < 0.55) return '#8a7a30'; // 마디
        return tone4(0.42 - Math.abs(t - 0.35) * 1.3 - v / H * 0.15 + dith(x, y) * 0.1, palOf('#c9b45a'));
      },
      top: (u, v, x, y) => (v < 0.7 ? '#f6dcaa' : v > 3.3 ? '#8a6a3a' : grainH(u, v) > 0.8 ? '#b88a50' : '#d9b27a'),
    },
    // 7 우주정거장: 은빛 금속판 + 못 + 푸른 불빛 띠, 하얀 조리대
    7: {
      body: (u, v, x, y, W, H) => {
        if (v < 0) return '#3a4250';
        const pu = u % 20.5;
        if (pu < 0.5) return '#3a4250';
        if (v > H - 4.2 && v < H - 3.2) return '#5ae0ff';
        if (v > H - 1.2) return '#4a5262';
        if ((pu < 2.2 || pu > 18.6) && (Math.abs(v - 2) < 0.6 || Math.abs(v - (H - 6)) < 0.6) && (pu % 18.6) < 2.2) return '#e8eef6'; // 못
        return tone4(0.2 - v / H * 0.4 + Math.sin(v * 9) * 0.06 + (pu < 1 ? 0.4 : 0) + dith(x, y) * 0.08, palOf('#8a94a8'));
      },
      top: (u, v) => (v < 0.7 ? '#ffffff' : v > 3.3 ? '#7ec8e3' : v > 2.6 ? '#c9d6e3' : '#e8ecf2'),
    },
  };
  function storeBodyHD(stage) {
    return hd('storeBody:' + stage, 140, 36, (B) => {
      const C = A.CART, X0 = C.x0 - 6, Y0 = C.counterY;
      const bx0 = C.x0 - X0, bx1 = C.x1 - X0, by0 = C.bodyY + 1 - Y0, by1 = C.bodyY + 24 - Y0;
      const M = STORE[stage] || STORE[7], W = bx1 - bx0, H = by1 - by0;
      layer(B, (u, v) => u > bx0 && u < bx1 && v > by0 - 1 && (M.inside ? M.inside(u - bx0, v - by0, W, H) : v < by1), (u, v, x, y) => M.body(u - bx0, v - by0, x, y, W, H), '#2a1e1c', 0.3);
      layer(B, (u, v) => u > 0 && u < 136 && v > 0 && v < 4, M.top, '#2a1e1c', 0.3);
      if (M.post) M.post(B, bx0, bx1, by0, by1);
    });
  }
  // 기둥: 가게 단계마다 재질 (리어카·가게 나무 · 포장마차 쇠파이프 · 2층 호두나무 · 거리 민트 · 도시 크롬 · 섬 대나무 · 우주 금속)
  const PILLAR = { 1: { o: '#2a2a30', d: '#6a6e78', s: '#9aa0aa', hi: '#e8eef6' }, 3: { o: '#1e120a', d: '#4a2a18', s: '#6a3e26', hi: GOLD }, 4: { o: '#2e5a4a', d: '#5fa890', s: '#7fc8b0', hi: '#f3e6cf' }, 5: { o: '#2a2e38', d: '#8a8e98', s: '#c9ccd3', hi: '#ffffff' }, 6: { o: '#5a4a1a', d: '#a8943a', s: '#c9b45a', hi: '#f0e4a0' }, 7: { o: '#2a3040', d: '#6a7488', s: '#8a94a8', hi: '#7ef0ff' } };
  // 천막 색: 가게 단계마다
  const AWN = { 1: ['#e8873a', '#dc7a30'], 2: ['#3f5fa0', '#f3e6cf'], 3: ['#8a2a3a', '#f2d58a'], 4: ['#5fb89a', '#f3e6cf'], 5: ['#26262e', GOLD], 6: ['#f2c94c', '#f3e6cf'], 7: ['#8a94a8', '#d8dee8'] };
  A.drawCartBack = function (x, st, t) {
    const C = A.CART;
    const has = (id) => st.decor && st.decor.includes(id);
    const shop = st.shop || 0;
    // 기둥
    const PL = PILLAR[shop] || WD;
    for (const px of [C.x0 + 1, C.x1 - 3]) {
      x.fillStyle = PL.o; x.fillRect(px - 0.25, 44, 2.5, 48);
      x.fillStyle = PL.d; x.fillRect(px, 44, 2, 48);
      x.fillStyle = PL.s; x.fillRect(px, 44, 1, 48);
      x.fillStyle = PL.hi; x.fillRect(px + 0.25, 44, 0.5, 48);
      if (shop === 6) for (let y = 47; y < 92; y += 7) { x.fillStyle = PL.o; x.fillRect(px, y, 2, 0.5); } // 대나무 마디
    }
    const big = has('awning');
    const theme = st.theme;
    let [c1, c2] = AWN[shop] || ['#d9504a', '#f3e6cf'];
    if (big && !shop) { c1 = '#3f8a5a'; c2 = '#f3e6cf'; } // 새 천막: 리어카면 초록 큰 천막, 가게면 그 가게 색 그대로 크게
    if (theme === 'xmas') { c1 = '#c0392b'; c2 = '#2f7a4a'; }
    if (theme === 'starry') { c1 = '#2b3a6b'; c2 = '#3a4a85'; }
    const ax0 = big ? C.x0 - 6 : C.x0 - 2, ax1 = big ? C.x1 + 6 : C.x1 + 2;
    A.put(x, A.awningHD(c1, c2, big), ax0, C.top - 1);
    if (shop === 1 && A.tentFx) A.tentFx(x, t, st.night);
    if (shop === 4 && A.buntingFx) A.buntingFx(x, t, ax0 + 2, ax1 - 2, C.top + 18.6);
    if (theme === 'starry') for (let i = 0; i < 14; i++) { const sx = ax0 + 4 + ((i * 37) % (ax1 - ax0 - 8)), sy = C.top + 2 + ((i * 5) % 9); x.fillStyle = '#f4ecc8'; x.fillRect(sx, sy, 0.75, 0.75); x.fillRect(sx - 0.5, sy + 0.25, 1.75, 0.25); }
    if (theme === 'xmas') for (let px = ax0; px < ax1; px += 2) { x.fillStyle = (px / 2) % 2 ? '#2f7a4a' : '#3a8f58'; x.fillRect(px, C.top + 15.5 + Math.sin(px * 0.4) * 0.6, 2, 1.25); }
    // 간판 (간판 레벨에 따라 나무 → 네온 → 전광판 → 무지개 전광판)
    const sk = A.signKind(st);
    if (sk === 'neon' && st.night) { x.fillStyle = 'rgba(255,120,200,.10)'; x.fillRect(55, 44, 50, 17); }
    A.put(x, A.signHD(sk), 58, 47);
    if (sk === 'led' || sk === 'rainbow') { const k = Math.floor(t * 6) % 30; x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(59.6 + k * 1.4, 47.6, 0.7, 0.7); x.fillRect(100.2 - k * 1.4, 56.6, 0.7, 0.7); }
    if (st.goldsign) { const sh = (t * 20) % 60; if (sh < 40) { x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(59 + sh, 48, 1.5, 9); x.fillRect(59 + sh + 2, 48, 0.5, 9); } }
    x.fillStyle = '#3b2a2c'; x.fillRect(64.25, 43.5, 0.5, 3.5); x.fillRect(95.25, 43.5, 0.5, 3.5);
    if (theme === 'xmas') { x.fillStyle = '#d9504a'; x.fillRect(92, 44, 8, 3); x.fillStyle = '#ffffff'; x.fillRect(98, 42, 3, 2); x.fillRect(92, 46, 9, 1); }
    // 줄전구
    if (has('lights') || theme === 'xmas') {
      const cols = theme === 'xmas' ? ['#d9504a', '#3a8f58', '#f2c94c'] : ['#ffd25a', '#f19aa8', '#7ec8e3', '#a8e07a'];
      x.fillStyle = '#3b2a2c';
      for (let px = ax0 + 1; px < ax1 - 1; px += 0.5) x.fillRect(px, C.top + 16.2 + Math.abs(Math.sin((px - ax0 - 3) / 7 * Math.PI)) * 0.9, 0.5, 0.3);
      for (let px = ax0 + 3, i = 0; px < ax1 - 2; px += 7, i++) {
        const on = (i + Math.floor(t * 2)) % 3 !== 0;
        const c = on ? cols[i % cols.length] : '#5a5060', by = C.top + 16.6 + (i % 2) * 0.5;
        if (on) { x.fillStyle = 'rgba(255,230,150,.10)'; x.fillRect(px - 2, by - 1, 6, 6); x.fillStyle = 'rgba(255,230,150,.12)'; x.fillRect(px - 1, by, 4, 4); }
        x.fillStyle = '#3b2a2c'; x.fillRect(px + 0.5, by - 0.5, 1, 0.75);
        x.fillStyle = c; x.fillRect(px + 0.25, by + 0.25, 1.5, 2); x.fillRect(px + 0.5, by + 2.25, 1, 0.5);
        if (on) { x.fillStyle = 'rgba(255,255,255,.8)'; x.fillRect(px + 0.5, by + 0.5, 0.5, 0.75); }
      }
    }
    if (has('radio')) {
      A.radio(x, C.x1 - 6, 62, t);
      const p = (t * 0.7) % 1; A.grid(x, ['.oo', '.o.', 'oo.'], C.x1 - 2 + Math.round(p * 6), 56 - Math.round(p * 10), { o: `rgba(243,230,207,${1 - p})` });
    }
  };
  A.drawCartFront = function (x, st, t) {
    const C = A.CART;
    const shop = st.shop || 0;
    A.put(x, A.cartBodyHD(shop), C.x0 - 6, C.counterY);
    // 단계마다 움직이는 것: 도시 LED 불빛, 우주 깜빡이 불
    if (shop === 5) { const a = 0.18 + 0.1 * Math.sin(t * 3); x.fillStyle = `rgba(126,240,255,${a})`; x.fillRect(C.x0, C.bodyY + 1, C.x1 - C.x0, 3); }
    if (shop >= 7) for (let i = 0; i < 6; i++) { const on = (Math.floor(t * 3) + i) % 3 === 0; x.fillStyle = on ? ['#ff6b8a', '#7ef0ff', '#ffd25a'][i % 3] : '#4a5262'; x.fillRect(C.x1 - 36 + i * 5.5, C.bodyY + 19.6, 1.5, 0.75); }
    if (!st.noMenu) {
      menuBoardHD(x, 50, C.bodyY + 4, 60, 15);
      (st.menus || ['pat']).forEach((id, i) => {
        const m = NG.DATA.MENUS.find((q) => q.id === id);
        A.put(x, A.mini('golden', m.fill), 53 + i * 11, C.bodyY + 7);
        x.fillStyle = '#9a8a76'; x.fillRect(54 + i * 11, C.bodyY + 12.75, 5, 0.5);
      });
    }
    if (shop) return; // 바퀴는 리어카일 때만
    // 바퀴
    A.put(x, A.wheelHD(), 26, 111);
    x.strokeStyle = '#6a6276'; x.lineWidth = 0.5; x.beginPath();
    for (let i = 0; i < 4; i++) { const ang = t * 2 + (i * Math.PI) / 4; x.moveTo(36 - Math.cos(ang) * 5.2, 121 - Math.sin(ang) * 5.2); x.lineTo(36 + Math.cos(ang) * 5.2, 121 + Math.sin(ang) * 5.2); }
    x.stroke();
    x.fillStyle = '#1c1822'; x.fillRect(34.75, 119.75, 2.5, 2.5); x.fillStyle = '#a8a0b4'; x.fillRect(35.25, 120.25, 1.5, 1.5); x.fillStyle = '#e0dae8'; x.fillRect(35.25, 120.25, 0.5, 0.5);
  };
  // 메뉴판·진열장 틀 (scene.js도 씀)
  function menuBoardHD(x, px, py, w, h) {
    x.fillStyle = '#24160f'; x.fillRect(px - 0.25, py - 0.25, w + 0.5, h + 0.5);
    x.fillStyle = '#6e3f24'; x.fillRect(px, py, w, h);
    x.fillStyle = '#8f5533'; x.fillRect(px, py, w, 0.5);
    x.fillStyle = '#f6ecd6'; x.fillRect(px + 1, py + 1, w - 2, h - 2);
    x.fillStyle = '#e6d6b6'; x.fillRect(px + 1, py + 1, w - 2, 0.75);
    x.fillStyle = '#c9b48e'; for (const [ax, ay] of [[px + 1.75, py + 1.75], [px + w - 2.25, py + 1.75]]) x.fillRect(ax, ay, 0.5, 0.5);
  }
  A.menuBoardHD = menuBoardHD;
  // tier: 진열장 생김새 (0 나무 · 1 유리(하얀 틀) · 2 반짝(금빛 틀))
  A.caseHD = function (x, x0, y0, w, h, day, t, tier) {
    const P = [['#24160f', '#6e3f24', '#a8673d'], ['#3a4048', '#d8e0e4', '#ffffff'], ['#4a3606', '#d9a830', '#fff0a0']][tier || 0];
    x.fillStyle = P[0]; x.fillRect(x0 - 0.25, y0 - 0.25, w + 0.5, h + 0.5);
    x.fillStyle = P[1]; x.fillRect(x0, y0, w, h);
    x.fillStyle = P[2]; x.fillRect(x0, y0, w, 0.5);
    // 안쪽: 따뜻한 불빛
    const bands = day ? ['#d8eef4', '#cfe6ee', '#c4dde6', '#b9d3dd'] : ['#6a5440', '#5a4838', '#4a3e34', '#3e3530'];
    const ih = h - 2;
    bands.forEach((c, i) => { x.fillStyle = c; x.fillRect(x0 + 1, y0 + 1 + (ih * i) / 4, w - 2, ih / 4 + 0.05); });
    if (!day) { x.fillStyle = 'rgba(255,200,120,.25)'; x.fillRect(x0 + 1, y0 + 1, w - 2, 1); x.fillStyle = '#ffd98a'; x.fillRect(x0 + w / 2 - 3, y0 + 1, 6, 0.5); }
    // 받침 판
    x.fillStyle = '#c9c2d4'; x.fillRect(x0 + 1, y0 + h - 1.75, w - 2, 0.5);
  };
  A.caseGlassHD = function (x, x0, y0, w, h) {
    x.fillStyle = 'rgba(255,255,255,.28)'; x.fillRect(x0 + 1, y0 + 1, w - 2, 0.5);
    x.fillStyle = 'rgba(255,255,255,.16)';
    for (let i = 0; i < h - 3; i += 0.5) { x.fillRect(x0 + 3 + i * 0.35, y0 + 1.5 + i, 0.75, 0.5); x.fillRect(x0 + 5.5 + i * 0.35, y0 + 1.5 + i, 0.25, 0.5); }
  };

  // ── 이야기 그림 속 사람 앞모습 (하루·엄마·아기) ─────────────
  // S배 크게 그릴 수 있어요 (포옹 장면처럼 크게 나올 때도 촘촘하게). 모양 좌표는 S=1 기준
  function scaledOps(B, S) {
    return {
      lay: (inside, color, oc, ow) => inkLayer(B, (u, v) => inside(u / S, v / S), (u, v, x, y) => color(u / S, v / S, x, y), oc, ow),
      pnt: (fn) => paint(B, (u, v, x, y, cur) => fn(u / S, v / S, x, y, cur)),
    };
  }
  const KID = { hat: { hi: '#ef6a5c', b: '#d9504a', s: '#bf453e', d: '#a83a3a' }, hair: { hi: '#7a5a44', b: '#5a4030', s: '#4a3426', d: '#3a2a1e' }, coat: { hi: '#7d9ed6', b: '#5b7fbf', s: '#4c6ca6', d: '#3f5a8c' }, pants: '#3d4a6b', shoe: '#a83a3a' };
  A.kidFront = (happy, S) => {
    S = S || 1;
    return hd('kidF:' + (happy ? 1 : 0) + ':' + S, 16 * S, 25 * S, (B) => {
      const { lay, pnt } = scaledOps(B, S); const tone4 = flat, dith = () => 0;
      const sh = (u, v, x, y, u0, w, v0, h) => 0.28 - (u - u0) / w * 0.9 - (v - v0) / h * 0.3 + dith(x, y) * 0.16;
      // 다리·신발
      for (const lx of [4.6, 8.4]) {
        lay((u, v) => u > lx && u < lx + 3.0 && v > 19.8 && v < 23.4, (u, v, x, y) => (u < lx + 1.2 ? A.shade(KID.pants, 1.15) : KID.pants), OUT, 0.3);
        lay((u, v) => inEll(u, v, lx + 1.5 + (lx < 8 ? -0.3 : 0.3), 23.8, 2.0, 1.0) && v < 24.7, (u, v) => (v < 23.4 ? '#d0504a' : KID.shoe), OUT, 0.3);
      }
      // 팔 (외투 뒤)
      for (const sd of [-1, 1]) {
        lay((u, v) => segD(u, v, 8 + sd * 5.0, 14.4, 8 + sd * 5.9, 18.6) < 1.25, (u, v, x, y) => tone4(0.05 - sd * 0.4 + dith(x, y) * 0.2, KID.coat), OUT, 0.3);
        lay((u, v) => Math.hypot(u - (8 + sd * 6.0), v - 19.6) < 1.05, (u, v) => (v < 19.3 ? '#ef6a5c' : '#d9504a'), OUT, 0.28);
      }
      // 외투 (단추 세 개)
      lay((u, v) => (v > 14.2 && v < 20.6 && Math.abs(u - 8) < 5.0 + (v - 14.2) * 0.22) || (inEll(u, v, 8, 14.6, 5.0, 1.6) && v > 13.2), (u, v, x, y) => {
        if (Math.abs(u - 8) < 0.16 && v > 14) return KID.coat.d;
        for (const by of [15.6, 17.4, 19.2]) if (Math.hypot(u - 8.7, v - by) < 0.34) return '#f3e6cf';
        if (v > 19.9) return KID.coat.d;
        return tone4(sh(u, v, x, y, 8, 12, 14, 7), KID.coat);
      }, OUT, 0.32);
      // 목도리
      lay((u, v) => (v > 12.3 && v < 14.1 && Math.abs(u - 8) < 4.4 - Math.abs(v - 13.2) * 0.3) || (u > 9.4 && u < 11.1 && v > 13.4 && v < 17.4), (u, v, x, y) => {
        if (v > 16.7) return (x >> 1) % 2 ? '#d9504a' : '#a83a3a';
        if (((v * 2.4) | 0) % 2 === 0) return '#bf453e';
        return u < 8 && v < 13.4 ? '#ef6a5c' : '#d9504a';
      }, OUT, 0.28);
      // 양 갈래 머리 (얼굴 옆)
      for (const sd of [-1, 1]) {
        lay((u, v) => inEll(u, v, 8 + sd * 5.5, 10.6, 1.05, 1.8), (u, v, x, y) => tone4(0.2 - sd * 0.3 - (v - 10) * 0.2 + dith(x, y) * 0.2, KID.hair), OUT, 0.26);
        lay((u, v) => inEll(u, v, 8 + sd * 5.15, 9.0, 0.6, 0.45), () => '#d9504a', OUT, 0.2);
      }
      // 머리카락 (뒤) + 얼굴
      lay((u, v) => inEll(u, v, 8, 8.4, 5.3, 4.6), (u, v, x, y) => tone4(0.1 - (u - 8) / 6 * 0.5 + dith(x, y) * 0.2, KID.hair), OUT, 0.32);
      lay((u, v) => inEll(u, v, 8, 9.5, 4.45, 3.75), (u, v, x, y) => {
        const fringe = 7.0 + 0.45 * Math.abs(Math.sin((u - 8) * 1.9)) + (Math.abs(u - 8) > 3 ? (Math.abs(u - 8) - 3) * 0.9 : 0);
        if (v < fringe) return tone4(0.35 - (u - 8) / 6 * 0.5 - (v - 5) / 3 * 0.2 + dith(x, y) * 0.2, KID.hair);
        if (Math.abs(u - 8 + 1.2) < 0.4 && v < fringe + 0.35) return KID.hair.hi;
        return v > 12.3 || u > 11.8 ? SKIN_S : SKIN;
      }, OUT, 0.3);
      // 눈·볼·입
      pnt((u, v) => {
        for (const ex of [5.9, 10.1]) {
          if (happy) { if (Math.abs(Math.hypot(u - ex, v - 10.0) - 0.75) < 0.19 && v < 9.95) return '#2a2530'; }
          else {
            if (inEll(u, v, ex, 9.6, 0.68, 0.85)) return Math.hypot(u - (ex - 0.22), v - 9.3) < 0.26 ? '#ffffff' : '#2b1f1d';
          }
        }
        for (const bx of [4.7, 11.3]) if (inEll(u, v, bx, 11.0, 1.0, 0.48)) return '#f4a9b4';
        if (happy) { if (inEll(u, v, 8, 11.55, 0.85, 0.65) && v > 11.4) return v > 11.85 ? '#e46a7e' : '#8a3040'; }
        else if (Math.abs(Math.hypot(u - 8, v - 11.0) - 0.6) < 0.16 && v > 11.3) return '#8a3040';
      });
      // 털모자 + 방울
      lay((u, v) => inEll(u, v, 8, 5.3, 5.5, 4.0) && v < 6.3, (u, v, x, y) => {
        if (v > 4.7) return ((x >> 1) % 2) ? KID.hat.d : KID.hat.s; // 접은 단
        if (((u - 8 + 20) % 1.25) < 0.22) return KID.hat.d;
        return tone4(sh(u, v, x, y, 8, 11, 1.5, 4), KID.hat);
      }, OUT, 0.32);
      lay((u, v) => Math.hypot(u - 8, v - 1.35) < 1.35, (u, v, x, y) => (Math.hypot(u - 7.6, v - 1.0) < 0.5 ? '#ffffff' : dith(x, y) > 0.1 ? '#e6dcc8' : '#f6efe2'), OUT, 0.28);
    });
  };
  const MOM = { hair: { hi: '#5a4234', b: '#3a2a22', s: '#30221c', d: '#241914' }, top: { hi: '#b898d0', b: '#9a7ab8', s: '#86689f', d: '#7a5a98' } };
  A.momFront = (S) => {
    S = S || 1;
    return hd('momF:' + S, 16 * S, 29 * S, (B) => {
      const { lay, pnt } = scaledOps(B, S); const tone4 = flat, dith = () => 0;
      // 긴 머리 (뒤)
      lay((u, v) => inEll(u, v, 8, 6.8, 5.6, 5.4) || (u > 2.6 && u < 13.4 && v > 6 && v < 12.6 - Math.abs(u - 8) * 0.05), (u, v, x, y) => {
        const k = 0.15 - (u - 8) / 6 * 0.5 - (v - 4) / 10 * 0.3 + dith(x, y) * 0.2;
        if (Math.abs(Math.sin(u * 2.6)) < 0.12 && v > 7) return MOM.hair.d;
        return tone4(k, MOM.hair);
      }, OUT, 0.32);
      // 다리·신발
      for (const lx of [4.9, 8.3]) {
        lay((u, v) => u > lx && u < lx + 2.8 && v > 20.6 && v < 27.6, (u) => (u < lx + 1.1 ? '#4c5a7e' : '#3d4a6b'), OUT, 0.3);
        lay((u, v) => inEll(u, v, lx + 1.4, 27.9, 1.9, 0.9) && v < 28.7, () => '#2b2433', OUT, 0.3);
      }
      // 팔
      for (const sd of [-1, 1]) {
        lay((u, v) => segD(u, v, 8 + sd * 4.4, 13.6, 8 + sd * 5.0, 19.6) < 1.2, (u, v, x, y) => tone4(0.05 - sd * 0.4 + dith(x, y) * 0.2, MOM.top), OUT, 0.3);
        lay((u, v) => Math.hypot(u - (8 + sd * 5.0), v - 20.5) < 0.95, (u, v) => (v < 20.2 ? SKIN : SKIN_S), OUT, 0.26);
      }
      // 가디건 + 안에 흰 옷
      lay((u, v) => (v > 13.0 && v < 21.2 && Math.abs(u - 8) < 4.4 + (v - 13) * 0.12) || (inEll(u, v, 8, 13.6, 4.4, 1.5) && v > 12.2), (u, v, x, y) => {
        const d = Math.abs(u - 8);
        if (d < 1.3 + (v - 12.5) * 0.12 && v < 18.5) return v < 13.4 ? SKIN_S : dith(x, y) > 0.3 ? '#e6dac4' : '#f3e6cf';
        if (d < 1.7 + (v - 12.5) * 0.12) return MOM.top.d; // 가디건 앞섶
        if (v > 20.5) return MOM.top.d;
        if (Math.abs(v - 18.2) < 0.7 && d > 2.2 && d < 3.6) return Math.abs(v - 17.6) < 0.16 ? MOM.top.d : MOM.top.s; // 주머니
        return tone4(0.28 - (u - 8) / 9 * 0.9 - (v - 13) / 8 * 0.3 + dith(x, y) * 0.16, MOM.top);
      }, OUT, 0.32);
      // 목·얼굴
      lay((u, v) => u > 6.9 && u < 9.1 && v > 10 && v < 12.8, () => SKIN_S, null, 0);
      lay((u, v) => inEll(u, v, 8, 7.4, 3.55, 4.0), (u, v, x, y) => {
        const part = 4.6 + Math.abs(u - 7.2) * 0.55; // 가르마
        if (v < part && !(u > 7.0 && u < 7.4)) return tone4(0.3 - (u - 8) / 4 * 0.5 + dith(x, y) * 0.2, MOM.hair);
        if (u < 5.2 && v < 9.5) return tone4(0.1 + dith(x, y) * 0.2, MOM.hair);
        if (u > 10.8 && v < 9.5) return tone4(-0.2 + dith(x, y) * 0.2, MOM.hair);
        return u > 10 || v > 10.4 ? SKIN_S : SKIN;
      }, OUT, 0.3);
      pnt((u, v) => {
        for (const ex of [6.6, 9.4]) if (Math.abs(Math.hypot(u - ex, v - 8.1) - 0.62) < 0.17 && v < 8.05) return '#2a2530'; // 웃는 눈
        for (const bx of [5.8, 10.2]) if (inEll(u, v, bx, 9.1, 0.8, 0.4)) return '#f4b3bc';
        if (Math.abs(Math.hypot(u - 8, v - 9.2) - 0.55) < 0.15 && v > 9.45) return '#a84a50';
      });
    });
  };
  // 요람 속 아기 (24×12): 이불 + 얼굴
  A.babyHD = (cough) => hd('baby:' + (cough ? 1 : 0), 24, 12, (B) => {
    const layer = inkLayer, dith = () => 0;
    layer(B, (u, v) => inEll(u, v, 13.5, 7.6, 10, 3.9), (u, v, x, y) => {
      if (((Math.round(u * 1.2) + Math.round(v * 1.2)) % 5 === 0) && dith(x, y) > 0) return '#ffffff';
      const k = 0.3 - (u - 13) / 20 * 0.6 - (v - 6) / 4 * 0.4 + dith(x, y) * 0.16;
      return k > 0.3 ? '#cfe2f6' : k > -0.05 ? '#a8c8e8' : '#8fb2d8';
    }, '#3a4a6a', 0.3);
    layer(B, (u, v) => Math.hypot(u - 5.5, v - 5.2) < 3.6, (u, v, x, y) => (Math.hypot(u - 4.8, v - 4.4) < 2.6 ? SKIN : SKIN_S), OUT, 0.3);
    paint(B, (u, v) => {
      if (segD(u, v, 5.1, 1.9, 6.0, 1.2) < 0.25 || segD(u, v, 6.0, 1.2, 6.7, 1.9) < 0.22) return '#7a5a44'; // 머리카락 한 가닥
      for (const ex of [4.0, 7.0]) if (Math.abs(Math.hypot(u - ex, v - 4.6) - 0.55) < 0.16 && v > 4.7) return '#2a2530'; // 감은 눈
      for (const bx of [3.4, 7.6]) if (inEll(u, v, bx, 6.0, 0.7, 0.35)) return '#f4a9b4';
      if (cough) { if (inEll(u, v, 5.5, 6.9, 0.55, 0.5)) return '#a84a50'; }
      else if (Math.abs(u - 5.5) < 0.45 && Math.abs(v - 6.8) < 0.14) return '#a84a50';
    }, [0, 0, 10, 10]);
  });
  // 떠나는 콩이 뒷모습 (16×16)
  A.catBack = (col) => hd('catBack:' + col, 16, 16, (B) => {
    const layer = inkLayer, tone4 = flat, dith = () => 0;
    const P = palOf(col);
    layer(B, (u, v) => segD(u, v, 12.0, 12.2, 14.4, 7.0) < 0.85 || segD(u, v, 14.4, 7.0, 13.4, 4.6) < 0.8, (u, v, x, y) => ((Math.floor(v * 1.1) % 2) ? P.s : P.d), OUT, 0.3);
    layer(B, (u, v) => inEll(u, v, 7.6, 11.6, 5.1, 3.9) || inEll(u, v, 7.6, 5.6, 3.9, 3.4) || inTri(u, v, 4.0, 4.6, 4.6, 0.6, 7.0, 3.0) || inTri(u, v, 11.2, 4.6, 10.6, 0.6, 8.2, 3.0), (u, v, x, y) => {
      const k = 0.3 - (u - 7.6) / 6 * 0.6 - (v - 6) / 8 * 0.5 + dith(x, y) * 0.18;
      if (v > 7.8 && Math.abs(Math.sin((v - 7.8) * 2.1)) < 0.22 && Math.abs(u - 7.6) < 4.2) return P.d; // 등 줄무늬
      if (v < 8.6 && Math.abs(u - 7.6) < 0.35 && v > 2.8) return P.d;
      return tone4(k, P);
    }, OUT, 0.32);
    paint(B, (u, v) => { if (inTri(u, v, 4.5, 4.0, 4.9, 1.6, 6.3, 3.0) || inTri(u, v, 10.7, 4.0, 10.3, 1.6, 8.9, 3.0)) return '#c98a96'; });
  });

  // 하트 (5×5): 쓰다듬기·이야기 그림
  const heartImg = () => hd('heart', 5, 5, (B) => {
    layer(B, (u, v) => Math.hypot(u - 1.45, v - 1.6) < 1.25 || Math.hypot(u - 3.55, v - 1.6) < 1.25 || inTri(u, v, 0.28, 2.0, 4.72, 2.0, 2.5, 4.6), (u, v, x, y) => {
      if (Math.hypot(u - 1.3, v - 1.2) < 0.45) return '#ffffff';
      return u + v * 0.6 < 4.2 + dith(x, y) * 0.5 ? '#f7a8b8' : '#e57a92';
    }, '#7a2a3e', 0.25);
  });
  A.heart = (x, px, py) => A.put(x, heartImg(), px, py);
  // 작은 금별 (6×6): 특제 손님 머리 위 ★
  const STAR_P = (() => { const P = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 1.2 : 2.75; P.push([3 + Math.cos(a) * r, 3.25 + Math.sin(a) * r]); } return P; })();
  const inStar = (u, v) => { let c = false; for (let i = 0, j = STAR_P.length - 1; i < STAR_P.length; j = i++) { const [xi, yi] = STAR_P[i], [xj, yj] = STAR_P[j]; if ((yi > v) !== (yj > v) && u < ((xj - xi) * (v - yi)) / (yj - yi) + xi) c = !c; } return c; };
  A.goldStar = () => hd('goldstar', 6, 6, (B) => {
    layer(B, inStar, (u, v, x, y) => (Math.hypot(u - 2.4, v - 2.4) < 0.5 ? '#ffffff' : v < 2.6 + dith(x, y) * 0.4 ? '#fff3b0' : v < 4.1 ? '#ffd25a' : '#e8a630'), '#5a3a10', 0.3);
  });
  // 금빛 특제 접시 (19×8): 굽 달린 둥근 금접시. 위에 특제 붕어빵을 쌓아요
  A.goldPlate = () => hd('goldplate', 19, 8, (B) => {
    layer(B, (u, v) => u > 7.6 && u < 11.4 && v > 4.2 && v < 7.6, (u, v) => (v > 6.8 ? '#a07a1e' : u < 9 ? '#f2c94c' : '#c99a2e'), '#4a3606', 0.3);
    layer(B, (u, v) => inEll(u, v, 9.5, 3.6, 8.9, 2.0), (u, v, x, y) => {
      if (inEll(u, v, 9.5, 3.3, 6.6, 1.15)) return v < 3.0 ? '#e8b840' : '#d9a830'; // 안쪽 오목
      if (Math.hypot(u - 3.6, v - 3.0) < 0.5 || Math.hypot(u - 15.2, v - 2.6) < 0.35) return '#ffffff';
      return v < 2.9 + dith(x, y) * 0.5 ? '#fff0a0' : v < 4.4 ? '#f2c94c' : '#c99a2e';
    }, '#4a3606', 0.3);
  });

  // ── 꾸미기 물건 (난로·라디오·접시·방석·발판·트리·자전거) ─────────
  const METAL = { hi: '#6a6276', b: '#4a4452', s: '#3b3540', d: '#2a2530' };
  const stoveImg = () => hd('stove', 13, 41, (B) => {
    const L = (u, v) => [u - 1, v - 24]; // 난로 자리 기준 좌표
    // 연통
    layer(B, (u, v) => { const [x, y] = L(u, v); return (x > 4 && x < 7 && y > -22.5 && y < 0.5) || (x > 2.5 && x < 8.5 && y > -24 && y < -22); }, (u, v, px, py) => {
      const [x, y] = L(u, v);
      if (y < -22) return y < -23.4 ? METAL.hi : METAL.s;
      if (((y + 30) % 6) < 0.5) return METAL.d; // 마디
      return x < 5.0 ? METAL.hi : x < 6.2 ? METAL.b : METAL.s;
    }, '#16131a', 0.3);
    // 다리
    for (const lx of [1, 8]) layer(B, (u, v) => { const [x, y] = L(u, v); return x > lx && x < lx + 2 && y > 13 && y < 16; }, () => METAL.d, '#16131a', 0.25);
    // 배불뚝이 몸통
    layer(B, (u, v) => { const [x, y] = L(u, v); return (inEll(x, y, 5.5, 7.6, 5.6, 6.6) && y > 1) || (x > -0.6 && x < 11.6 && y > 0 && y < 2.2); }, (u, v, px, py) => {
      const [x, y] = L(u, v);
      if (y < 2.2) return y < 0.6 ? METAL.hi : METAL.s; // 윗테
      if (x > 2.6 && x < 8.4 && y > 4.6 && y < 9.6) return '#1c1820'; // 문
      if (Math.abs(y - 11.6) < 0.2) return METAL.d;
      for (const [rx, ry] of [[1.6, 4], [9.4, 4], [1.6, 11], [9.4, 11]]) if (Math.hypot(x - rx, y - ry) < 0.35) return METAL.hi; // 리벳
      return tone4(0.25 - (x - 5.5) / 6 * 0.8 - (y - 7) / 7 * 0.3 + dith(px, py) * 0.18, METAL);
    }, '#16131a', 0.3);
    // 문 창살
    paint(B, (u, v) => { const [x, y] = L(u, v); if (y > 4.6 && y < 9.6 && x > 2.6 && x < 8.4 && (Math.abs(x - 4.5) < 0.2 || Math.abs(x - 6.5) < 0.2)) return METAL.d; });
  });
  A.stove = (x, px, py, t) => {
    A.put(x, stoveImg(), px - 1, py - 24);
    const on = t === undefined ? 0 : Math.floor(t * 6) % 3;
    x.fillStyle = 'rgba(255,170,80,.18)'; x.fillRect(px - 2, py + 3, 15, 9);
    x.fillStyle = on === 1 ? '#ffb347' : '#ff8a3a'; x.fillRect(px + 2.75, py + 6, 5.5, 3.5);
    x.fillStyle = '#ffd86a'; x.fillRect(px + 3.5 + (on === 2 ? 0.5 : 0), py + 6.75, 3, 2);
    x.fillStyle = '#fff3c0'; x.fillRect(px + 4.5, py + 7.25 + (on ? 0.25 : 0), 1, 1);
    x.fillStyle = '#2a2530'; x.fillRect(px + 4.25, py + 5, 0.5, 4.75); x.fillRect(px + 6.25, py + 5, 0.5, 4.75);
  };
  const radioImg = () => hd('radio', 13, 13, (B) => {
    const L = (u, v) => [u, v - 5];
    paint(B, (u, v) => { const [x, y] = L(u, v); if (segD(x, y, 9.4, 0, 11.2, -4.6) < 0.2) return '#a8adb8'; if (Math.hypot(x - 11.2, y + 4.6) < 0.4) return '#e0e4ea'; });
    layer(B, (u, v) => { const [x, y] = L(u, v); return roundRect(x, y, 0, 0, 12, 8, 1.4); }, (u, v, px, py) => {
      const [x, y] = L(u, v);
      if (Math.hypot(x - 4.2, y - 4.2) < 2.6) { // 스피커 망
        if (Math.hypot(x - 4.2, y - 4.2) > 2.2) return '#c9a06a';
        return ((px >> 1) + (py >> 1)) % 2 ? '#3b3540' : '#5a5060';
      }
      if (x > 7.6 && x < 11 && y > 1.4 && y < 3.4) return y < 1.9 ? '#fff3c0' : '#f2d27a'; // 다이얼 창
      if (Math.abs(x - 9.3) < 0.15 && y > 1.4 && y < 3.4) return '#c0392b';
      for (const kx of [8.4, 10.2]) if (Math.hypot(x - kx, y - 5.6) < 0.75) return Math.hypot(x - kx + 0.25, y - 5.35) < 0.3 ? '#fff6c8' : '#d4af37';
      return tone4(0.25 - x / 12 * 0.6 - y / 8 * 0.3 + Math.sin((y + Math.sin(x * 0.7)) * 5) * 0.08 + dith(px, py) * 0.12, WD);
    }, WD.o, 0.3);
  });
  A.radio = (x, px, py) => A.put(x, radioImg(), px, py - 5);
  const plateImg = () => hd('plate', 10, 6, (B) => {
    layer(B, (u, v) => inEll(u, v, 5, 4.0, 4.8, 1.5), (u, v, px, py) => (inEll(u, v, 5, 3.8, 3.4, 0.9) ? '#dde3ec' : v < 4 ? '#ffffff' : '#c8ced8'), '#5a6680', 0.25);
    drawFish(B, 1.2, 0.6, 4.6, 2.7, BREAD.done);
    drawFish(B, 4.6, 1.2, 4.6, 2.7, BREAD.golden);
  });
  A.plate = (x, px, py) => A.put(x, plateImg(), px, py - 1);
  const cushionImg = () => hd('cushion', 12, 7, (B) => {
    for (const tx of [1.6, 10.4]) layer(B, (u, v) => u > tx - 0.45 && u < tx + 0.45 && v > 4.6 && v < 6.6, (u, v) => (v > 6 ? '#e0a830' : '#f2c94c'), '#7a5a10', 0.2);
    layer(B, (u, v) => roundRect(u, v, 0.4, 0.6, 11.6, 5.4, 1.8), (u, v, px, py) => {
      if (Math.hypot(u - 6, v - 3) < 0.45) return '#c9607a'; // 단추
      const k = 0.3 - (u - 6) / 12 * 0.6 - (v - 2) / 4 * 0.6 + dith(px, py) * 0.16;
      return k > 0.3 ? '#fac3cc' : k > -0.05 ? '#f19aa8' : '#d97e8e';
    }, '#7a2a3e', 0.28);
  });
  A.cushionImg = cushionImg;
  A.cushion = (x, px, py) => A.put(x, cushionImg(), px, py - 1);
  const stepImg = () => hd('step', 14, 9, (B) => {
    for (const lx of [1, 11]) layer(B, (u, v) => u > lx && u < lx + 2 && v > 2.5 && v < 9, (u) => (u < lx + 0.8 ? WD.s : WD.d), WD.o, 0.25);
    layer(B, (u, v) => u > 1.5 && u < 12.5 && v > 5.6 && v < 6.6, () => WD.d, WD.o, 0.2);
    layer(B, (u, v) => roundRect(u, v, 0, 0, 14, 3, 0.6), (u, v, px, py) => (v < 0.7 ? WD.hi : grainH(u, v) > 0.8 ? WD.s : WD.b), WD.o, 0.28);
  });
  A.step = (x, px, py) => A.put(x, stepImg(), px, py);
  const treeImg = () => hd('tree', 19, 33, (B) => {
    const cx = 9.5;
    layer(B, (u, v) => u > cx - 1.3 && u < cx + 1.3 && v > 28 && v < 32.5, (u) => (u < cx ? '#8a5a3a' : '#6b4a2e'), '#2a1a10', 0.25);
    const tiers = [[6, 4.2, 11], [11, 6.2, 16.5], [16.5, 7.8, 22.5], [22, 9.2, 29]];
    layer(B, (u, v) => tiers.some(([top, hw, bot]) => v > top && v < bot && Math.abs(u - cx) < hw * (v - top) / (bot - top) + 0.4), (u, v, px, py) => {
      const t = tiers.find(([top, hw, bot]) => v > top && v < bot && Math.abs(u - cx) < hw * (v - top) / (bot - top) + 0.4);
      const [top, hw, bot] = t; const rel = (v - top) / (bot - top);
      if (rel > 0.82 && Math.sin(u * 2.4) > 0.2) return '#e9eef5'; // 가지 끝 눈
      const k = 0.25 - (u - cx) / hw * 0.6 - rel * 0.3 + dith(px, py) * 0.2;
      return k > 0.3 ? '#5aaf72' : k > -0.05 ? '#3a8f58' : k > -0.35 ? '#2f7a4a' : '#24603a';
    }, '#123020', 0.3);
    // 장식 공
    for (const [bx, by, c] of [[7.6, 13.6, '#d9504a'], [12, 19.2, '#f2c94c'], [6.4, 21.4, '#7ec8e3'], [11.4, 26.2, '#d9504a'], [5.4, 27, '#f19aa8'], [9.6, 9.8, '#7ec8e3']]) {
      layer(B, (u, v) => Math.hypot(u - bx, v - by) < 0.8, (u, v) => (Math.hypot(u - bx + 0.3, v - by + 0.3) < 0.3 ? '#ffffff' : c), '#2a1a20', 0.2);
    }
    // 별
    layer(B, (u, v) => { const a = Math.atan2(v - 4, u - cx), d = Math.hypot(u - cx, v - 4); return d < 1.2 + 1.2 * Math.max(0, Math.cos(a * 5 + Math.PI / 2)); }, (u, v) => (v < 3.8 ? '#fff3a0' : '#f2c94c'), '#7a5a10', 0.25);
  });
  A.tree = (x, px, py, t) => {
    A.put(x, treeImg(), px - 9.5, py - 31);
    const cols = ['#d9504a', '#f2c94c', '#7ec8e3', '#f19aa8'];
    for (let i = 0; i < 9; i++) { const k = (i + Math.floor((t || 0) * 2)) % 4; x.fillStyle = cols[k]; x.fillRect(px - 7 + ((i * 7) % 15), py - 21 + i * 2.3, 0.75, 0.75); }
  };
  // 빨간 자전거 (옆모습, 리본)
  const bikeImg = () => hd('bike', 33, 23, (B) => {
    const O = (u, v) => [u - 1, v - 16]; // 자전거 자리 기준 (뒷바퀴 왼쪽 아래)
    const FR = { hi: '#f07a6a', b: '#d9504a', s: '#b83c36', d: '#8a2a26' };
    for (const wx of [5, 25]) {
      layer(B, (u, v) => { const [x, y] = O(u, v); const d = Math.hypot(x - wx, y); return d < 6.2 && d > 4.4; }, (u, v) => {
        const [x, y] = O(u, v); const d = Math.hypot(x - wx, y);
        return d > 5.2 ? (y < -2 ? '#4a4458' : '#2a2530') : (y < 0 ? '#c9ccd3' : '#8a8296');
      }, '#16131a', 0.25);
      paint(B, (u, v) => { const [x, y] = O(u, v); const d = Math.hypot(x - wx, y); if (d > 4.4 || d < 0.6) return; const a = Math.atan2(y, x - wx); if (Math.abs(Math.sin(a * 4)) * d < 0.22) return '#a8adb8'; });
      layer(B, (u, v) => { const [x, y] = O(u, v); return Math.hypot(x - wx, y) < 0.9; }, () => '#c9ccd3', '#2a2530', 0.2);
    }
    const tubes = [[5, 0, 13, -9], [13, -9, 24, -9], [13, -9, 15, 0], [15, 0, 5, 0], [24, -9, 25, 0], [15, 0, 24, -9]];
    layer(B, (u, v) => { const [x, y] = O(u, v); return tubes.some(([a, b, c, d]) => segD(x, y, a, b, c, d) < 0.75); }, (u, v, px, py) => {
      const [x, y] = O(u, v); const k = 0.2 - (y + 5) / 10 * 0.5 + dith(px, py) * 0.2;
      return k > 0.25 ? FR.hi : k > -0.1 ? FR.b : FR.s;
    }, '#3a1214', 0.28);
    // 페달
    layer(B, (u, v) => { const [x, y] = O(u, v); return Math.hypot(x - 15, y) < 1.2 || segD(x, y, 15, 0, 16.6, 1.8) < 0.35; }, () => '#3b3540', '#16131a', 0.2);
    // 안장·손잡이
    layer(B, (u, v) => { const [x, y] = O(u, v); return inEll(x, y, 13.6, -10.6, 2.8, 0.9) || segD(x, y, 13.2, -10, 13, -9) < 0.4; }, (u, v) => (O(u, v)[1] < -10.9 ? '#4a4458' : '#2a2530'), '#0e0c12', 0.25);
    layer(B, (u, v) => { const [x, y] = O(u, v); return segD(x, y, 24, -9, 24.6, -12.6) < 0.45 || segD(x, y, 22.4, -13.2, 27, -13.2) < 0.5; }, (u, v) => (O(u, v)[0] > 26 ? '#2a2530' : '#6a6276'), '#16131a', 0.25);
    // 선물 리본
    layer(B, (u, v) => { const [x, y] = O(u, v); return inEll(x, y, 18.4, -11.8, 1.3, 0.9) || inEll(x, y, 20.6, -11.8, 1.3, 0.9) || segD(x, y, 19.5, -11.6, 18.8, -9.6) < 0.35 || segD(x, y, 19.5, -11.6, 20.4, -9.6) < 0.35; }, (u, v) => {
      const [x, y] = O(u, v); return Math.hypot(x - 19.5, y + 11.7) < 0.5 ? '#c99a2e' : y < -12 ? '#ffe08a' : '#f2c94c';
    }, '#6a4a0e', 0.22);
  });
  A.bike = (x, px, py) => A.put(x, bikeImg(), px - 1, py - 16);
  // 조립 중인 자전거 (n = 산 부품 수): 1 바퀴(회색 뼈대) · 2 안장 · 3 바구니 · 4 벨 · 5 빨간 페인트
  A.bikeBuild = (n) => hd('bikeb:' + n, 33, 23, (B) => {
    const O = (u, v) => [u - 1, v - 16];
    const FR = n >= 5 ? { hi: '#f07a6a', b: '#d9504a', s: '#b83c36', o: '#3a1214' } : { hi: '#d8dbe2', b: '#a7abb5', s: '#7a7f8a', o: '#2a2e38' };
    for (const wx of [5, 25]) {
      layer(B, (u, v) => { const [x, y] = O(u, v); const d = Math.hypot(x - wx, y); return d < 6.2 && d > 4.4; }, (u, v) => {
        const [x, y] = O(u, v); const d = Math.hypot(x - wx, y);
        return d > 5.2 ? (y < -2 ? '#4a4458' : '#2a2530') : (y < 0 ? '#c9ccd3' : '#8a8296');
      }, '#16131a', 0.25);
      paint(B, (u, v) => { const [x, y] = O(u, v); const d = Math.hypot(x - wx, y); if (d > 4.4 || d < 0.6) return; const a = Math.atan2(y, x - wx); if (Math.abs(Math.sin(a * 4)) * d < 0.22) return '#a8adb8'; });
      layer(B, (u, v) => { const [x, y] = O(u, v); return Math.hypot(x - wx, y) < 0.9; }, () => '#c9ccd3', '#2a2530', 0.2);
    }
    const tubes = [[5, 0, 13, -9], [13, -9, 24, -9], [13, -9, 15, 0], [15, 0, 5, 0], [24, -9, 25, 0], [15, 0, 24, -9]];
    layer(B, (u, v) => { const [x, y] = O(u, v); return tubes.some(([a, b, c, d]) => segD(x, y, a, b, c, d) < 0.75); }, (u, v, px, py) => {
      const [x, y] = O(u, v); const k = 0.2 - (y + 5) / 10 * 0.5 + dith(px, py) * 0.2;
      return k > 0.25 ? FR.hi : k > -0.1 ? FR.b : FR.s;
    }, FR.o, 0.28);
    layer(B, (u, v) => { const [x, y] = O(u, v); return Math.hypot(x - 15, y) < 1.2 || segD(x, y, 15, 0, 16.6, 1.8) < 0.35; }, () => '#3b3540', '#16131a', 0.2);
    layer(B, (u, v) => { const [x, y] = O(u, v); return segD(x, y, 24, -9, 24.6, -12.6) < 0.45 || segD(x, y, 22.4, -13.2, 27, -13.2) < 0.5; }, (u, v) => (O(u, v)[0] > 26 ? '#2a2530' : '#6a6276'), '#16131a', 0.25);
    if (n >= 2) layer(B, (u, v) => { const [x, y] = O(u, v); return inEll(x, y, 13.6, -10.6, 2.8, 0.9) || segD(x, y, 13.2, -10, 13, -9) < 0.4; }, (u, v) => (O(u, v)[1] < -10.9 ? '#6a4a3a' : '#4a3028'), '#1a0e0a', 0.25);
    if (n >= 3) layer(B, (u, v) => { const [x, y] = O(u, v); return x > 25.2 && x < 31.4 && y > -12.6 && y < -8.6; }, (u, v, px, py) => {
      const [x, y] = O(u, v); if (y < -12.1) return '#d9a868';
      return (Math.floor(x * 2 + y * 2) + Math.floor(x * 2 - y * 2)) % 2 ? '#c9955a' : '#a8763e';
    }, '#5a3a1a', 0.25);
    if (n >= 4) layer(B, (u, v) => { const [x, y] = O(u, v); return Math.hypot(x - 22.8, y + 14.1) < 0.95; }, (u, v) => (O(u, v)[1] < -14.3 ? '#fff0a0' : '#f2c94c'), '#7a5a10', 0.22);
  });

  // ── 굽는 앞발 (6×4) ─────────────────────────
  A.paw = (id) => hd('paw:' + id, 6, 4, (B) => {
    const P = CP[id] || CP.kongi;
    layer(B, (u, v) => inEll(u, v, 3, 2.15, 2.55, 1.55), (u, v) => (v > 2.7 ? P.pawS || P.s : P.pawB || P.b), INK, 0.42);
    paint(B, (u, v, x, y, cur) => { if (cur && cur !== INK && (segD(u, v, 2.2, 2.6, 2.2, 3.4) < 0.13 || segD(u, v, 3.8, 2.6, 3.8, 3.4) < 0.13)) return INK; });
  });

  // ── 붕어빵 ─────────────────────────────
  // 기본 크기 12×6 기준으로 모양을 정하고, 작은 것(7×4)은 비율만 줄여요
  const BREAD = {
    raw: { o: '#a5874f', hi: '#fff4da', b: '#f5e1b6', s: '#e4c792', d: '#cfb07a' },
    light: { o: '#8a6430', hi: '#fde6ac', b: '#f1c97c', s: '#dca95b', d: '#c08a40' },
    golden: { o: '#6a3c16', hi: '#f9d27f', b: '#e9a84c', s: '#c9802d', d: '#a5621f' },
    done: { o: '#5e3415', hi: '#f6c46c', b: '#df963f', s: '#b96f27', d: '#93541c' },
  };
  A.BREAD = BREAD;
  function fishIn(fu, fv) {
    const body = ellD(fu, fv, 5.35, 3.0, 4.95, 2.6) <= 1;
    const tail = inTri(fu, fv, 8.3, 3.0, 11.9, 0.3, 11.9, 5.7) && !inTri(fu, fv, 10.9, 3.0, 12.3, 1.5, 12.3, 4.5);
    const fin = ellD(fu, fv, 6.4, 0.8, 2.3, 0.75) <= 1 && fv < 1.3;
    const belly = ellD(fu, fv, 6.6, 5.25, 1.5, 0.55) <= 1;
    return body || tail || fin || belly;
  }
  function drawFish(B, ox, oy, lw, lh, P, fill) {
    const sx = 12 / lw, sy = 6 / lh;
    const F = (u, v) => [(u - ox) * sx, (v - oy) * sy];
    const bite = fill ? (fu, fv) => Math.hypot(fu - 1.2, fv - 0.2) : null;
    const BR = 2.3;
    const ow = lw >= 10 ? 0.32 : 0.26;
    layer(B, (u, v) => { const [fu, fv] = F(u, v); return fishIn(fu, fv) && !(bite && bite(fu, fv) < BR); }, (u, v, x, y) => {
      const [fu, fv] = F(u, v);
      if (bite) { const d = bite(fu, fv); if (d < BR + 0.45) return '#fbeacb'; if (d < BR + 1.6) return fill; }
      const dx = (fu - 5.3) / 6, dy = (fv - 3) / 2.8;
      let s = 0.28 - 0.25 * dx - 0.62 * dy - 0.3 * (dx * dx + dy * dy) + dith(x, y) * 0.16;
      let c = tone4(s, P);
      // 비늘 (마름모 무늬)
      if (fu > 4.2 && fu < 9.0 && fv > 1.1 && fv < 4.9 && ellD(fu, fv, 5.35, 3.0, 4.6, 2.25) <= 1) {
        const a1 = ((fu * 0.95 + fv) / 1.3) % 1, a2 = ((fu * 0.95 - fv + 20) / 1.3) % 1;
        if (a1 < 0.17 || a2 < 0.17) c = s > 0.1 ? P.b : P.s;
      }
      // 아가미
      const gd = Math.hypot(fu - 1.25, fv - 3.0);
      if (Math.abs(gd - 2.6) < 0.2 && fu > 2.5 && fv > 1.0 && fv < 5.0) c = P.d;
      // 꼬리 결
      if (fu > 9.0 && (segD(fu, fv, 9.0, 3.0, 11.6, 1.0) < 0.16 || segD(fu, fv, 9.0, 3.0, 11.6, 5.0) < 0.16 || segD(fu, fv, 9.3, 3.0, 11.0, 3.0) < 0.14)) c = P.s;
      // 눈·입
      if (Math.hypot(fu - 2.05, fv - 2.3) < 0.62) c = Math.hypot(fu - 1.85, fv - 2.1) < 0.24 ? '#fff4dc' : P.o;
      if (segD(fu, fv, 0.3, 3.25, 1.1, 3.4) < 0.17) c = P.d;
      return c;
    }, P.o, ow);
  }
  // 특제 붕어빵(art-special.js)이 같은 도구로 그려요
  A._px = { layer, paint, ellD, inEll, inTri, segD, curveD, dith, tone4, fishIn, INK };
  // 큰 붕어빵 (12×6). fill이 있으면 한 입 베어 문 자리에 속이 보여요
  A.fish = (fill) => hd('fish:' + (fill || ''), 12, 6, (B) => drawFish(B, 0, 0, 12, 6, BREAD.golden, fill));
  // 작은 붕어빵 (7×4): shade = raw | light | golden | done
  A.mini = (shade, fill) => hd('mini:' + shade + ':' + (fill || ''), 7, 4, (B) => drawFish(B, 0, 0, 7, 4, BREAD[shade] || BREAD.golden, fill));

  // ── 붕어빵 틀 (9×7): 무쇠 판에 붕어빵 모양 홈, stage 0 빈 틀 ~ 4 다 익음 ─────
  // tier: 생김새 (0 무쇠 · 1 구리 · 2 황금)
  const MOLD_P = [
    { hi: '#77707f', lo: '#2c2832', l: '#5e5866', b: '#48424f', o: '#16141a', g1: '#121015', g2: '#1d1a22', g3: '#5a5462' },
    { hi: '#e8a878', lo: '#5a2a12', l: '#c47a4a', b: '#a8603a', o: '#2a1206', g1: '#3a1a0c', g2: '#4a2410', g3: '#d08a5a' },
    { hi: '#fff0a0', lo: '#7a5a10', l: '#f2c94c', b: '#d9a830', o: '#4a3606', g1: '#5a420a', g2: '#6a4e0c', g3: '#f8d870' },
  ];
  A.mold = (stage, tier) => hd('mold:' + stage + ':' + (tier || 0), 9, 7, (B) => {
    const M = MOLD_P[tier || 0];
    layer(B, (u, v) => u > 0.35 && u < 8.65 && v > 0.8 && v < 6.6 && !((u < 1.1 || u > 7.9) && (v < 1.5 || v > 5.9) && Math.hypot(u < 1.1 ? u - 1.1 : u - 7.9, v < 1.5 ? v - 1.5 : v - 5.9) > 0.75),
      (u, v, x, y) => (v < 1.35 ? M.hi : v > 5.95 ? M.lo : u < 0.9 ? M.l : M.b), M.o, 0.3);
    // 붕어빵 모양 홈
    paint(B, (u, v, x, y) => {
      const fu = (u - 1.0) * 12 / 7, fv = (v - 1.75) * 6 / 4;
      if (fishIn(fu, fv)) return fv < 1.4 ? M.g1 : M.g2;
      if (fishIn(fu, fv - 0.55)) return M.g3; // 홈 아래 가장자리 빛
    });
  }, stage > 0 ? (x) => { x.drawImage(A.mini(['raw', 'raw', 'light', 'golden', 'done'][stage]), 1.0 * HD, 1.75 * HD); } : null);
})();
