// 도트 그림: 고양이·손님·리어카·이야기 그림·아이콘을 전부 코드로 그려요 (그림 파일 없음)
(function () {
  const A = (NG.ART = {});
  const cache = new Map();

  A.canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // 한 번 그린 그림은 기억해 두고 다시 씀
  A.cached = (key, w, h, draw) => {
    let c = cache.get(key);
    if (!c) { c = A.canvas(w, h); const x = c.getContext('2d'); x.imageSmoothingEnabled = false; draw(x); cache.set(key, c); }
    return c;
  };
  const R = (A.R = (x, px, py, w, h, c) => { if (!c) return; x.fillStyle = c; x.fillRect(Math.round(px), Math.round(py), w, h); });
  const disc = (A.disc = (x, cx, cy, r, c) => {
    for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y + r * 0.6)); R(x, cx - w, cy + y, w * 2 + 1, 1, c); }
  });
  const ell = (x, cx, cy, rx, ry, c) => {
    for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.5)))); R(x, cx - w, cy + y, w * 2 + 1, 1, c); }
  };
  A.ell = ell;
  const grid = (A.grid = (x, rows, px, py, pal) => {
    for (let j = 0; j < rows.length; j++) {
      const r = rows[j];
      for (let i = 0; i < r.length; i++) { const c = pal[r[i]]; if (c) R(x, px + i, py + j, 1, 1, c); }
    }
  });
  const mirror = (rows) => rows.map((r) => r + [...r].reverse().join(''));
  const toArr = (rows) => rows.map((r) => r.split(''));
  const fromArr = (rows) => rows.map((r) => r.join(''));

  // ── 고양이 (앞모습, 32×24 + 모자 자리 6) ─────────
  const CAT_BASE = toArr(mirror([
    '................', '................', '.....o..........', '....opo.........',
    '....oppo........', '...oppggoooooooo', '...opgggggggdgdg', '..ogggggggggdgdg',
    '..ogggggggggggdg', '..oddgggeegggggg', '..oggggeweeggggg', '..oddggeeeeggggg',
    '..ogggggeegggggg', '..ogbbgggggglllp', '..ogggggggggllol', '...ogggggggllllo',
    '....ogggggllllll', '.....oooooolllll', '.....oggggglllll', '....ogggggglllll',
    '....ogdgggglllll', '...oggdggggllll.', '...ogggggggllll.', '...ogggggggllll.',
  ]));
  CAT_BASE[10][23] = 'e'; CAT_BASE[10][22] = 'w';
  // 몸 아래 줄 정리
  for (let y = 18; y < 24; y++) for (let x = 0; x < 32; x++) if (CAT_BASE[y][x] === '.' && x > 4 && x < 27) CAT_BASE[y][x] = 'g';
  const EYE_COLS = [[7, 8, 9, 10], [21, 22, 23, 24]];
  function catRows(eyes) {
    const g = CAT_BASE.map((r) => r.slice());
    if (eyes === 'open') return g;
    for (let y = 9; y <= 12; y++) for (let x = 0; x < 32; x++) if ('ew'.includes(g[y][x])) g[y][x] = 'g';
    if (eyes === 'blink') for (const cols of EYE_COLS) for (const x of cols) g[11][x] = 'o';
    if (eyes === 'happy') for (const [a, b, c, d] of EYE_COLS) { g[10][b] = 'o'; g[10][c] = 'o'; g[11][a] = 'o'; g[11][d] = 'o'; }
    if (eyes === 'sad') for (const [a, b, c, d] of EYE_COLS) { g[11][a] = 'o'; g[11][b] = 'e'; g[11][c] = 'e'; g[11][d] = 'o'; g[10][b] = 'w'; g[12][b] = 'o'; g[12][c] = 'o'; }
    if (eyes === 'tight') for (const [a, b, c, d] of EYE_COLS) { g[10][a] = 'o'; g[11][b] = 'o'; g[11][c] = 'o'; g[10][d] = 'o'; }
    return g;
  }
  A.CAT_PAL = {
    kongi: { o: '#3b3440', g: '#a7abb5', d: '#7a7f8b', l: '#eceef1', p: '#f19aa8', b: '#f6b9c2', e: '#2a2530', w: '#ffffff' },
    mochi: { o: '#4a4250', g: '#f4f1ea', d: '#e4ddd0', l: '#ffffff', p: '#f19aa8', b: '#f6c3ca', e: '#2a2530', w: '#ffffff' },
    cheese: { o: '#4a3030', g: '#f2a85b', d: '#cf7a32', l: '#fbe6c8', p: '#f19aa8', b: '#f6b9a2', e: '#2a2530', w: '#ffffff' },
  };
  A.CAT_H = 30; A.CAT_TOP = 6; // 모자 자리
  A.cat = function (id, eyes, cos) {
    return A.cached(`cat:${id}:${eyes}:${cos || ''}`, 32, 30, (x) => {
      grid(x, fromArr(catRows(eyes || 'open')), 0, 6, A.CAT_PAL[id]);
      drawCos(x, cos, id);
    });
  };
  function drawCos(x, cos, id) {
    if (!cos) return;
    const T = 6;
    if (cos === 'bell') {
      R(x, 6, T + 17, 20, 1, '#c0392b'); R(x, 7, T + 18, 18, 1, '#a02c22');
      R(x, 15, T + 18, 2, 3, '#f2c94c'); R(x, 14, T + 19, 4, 1, '#f2c94c'); R(x, 15, T + 18, 1, 1, '#fff3b0'); R(x, 15, T + 20, 2, 1, '#a8781e');
    }
    if (cos === 'scarf') {
      R(x, 5, T + 16, 22, 3, '#d9504a'); R(x, 5, T + 16, 22, 1, '#ef7a6a');
      for (let i = 6; i < 26; i += 3) R(x, i, T + 17, 1, 1, '#b23a34');
      R(x, 20, T + 19, 4, 5, '#d9504a'); R(x, 20, T + 23, 4, 1, '#f3e6cf'); R(x, 21, T + 19, 1, 4, '#b23a34');
    }
    if (cos === 'beret') {
      ell(x, 13, T + 4, 9, 2, '#2f4f8a'); ell(x, 13, T + 3, 8, 2, '#3a5fa0'); R(x, 12, T + 0, 2, 2, '#2f4f8a'); R(x, 8, T + 3, 4, 1, '#5b80c4');
    }
    if (cos === 'chefhat') {
      R(x, 9, 0, 14, 8, '#ffffff'); disc(x, 11, 2, 3, '#ffffff'); disc(x, 20, 2, 3, '#ffffff'); disc(x, 16, 1, 3, '#ffffff');
      R(x, 9, 8, 14, 3, '#e9e6df'); R(x, 9, 10, 14, 1, '#c9c4ba'); R(x, 21, 1, 2, 7, '#e9e6df');
    }
  }
  // 굽는 앞발
  A.paw = (id) => A.cached('paw:' + id, 5, 3, (x) => grid(x, ['.ooo.', 'oglgo', '.ooo.'], 0, 0, A.CAT_PAL[id]));

  // ── 붕어빵 ─────────────────────────────
  const FISH = ['..BBBBBB.BB.', '.ByyyyyyBByB', 'ByByyYyyyyB.', 'ByyyYyyYyyB.', '.ByyyyyyBByB', '..BBBBBB.BB.'];
  A.fish = (fill) => A.cached('fish:' + (fill || ''), 12, 6, (x) => {
    grid(x, FISH, 0, 0, { B: '#6b3f1d', y: '#e8a64a', Y: '#c97f2c' });
    if (fill) { R(x, 4, 2, 2, 2, fill); R(x, 6, 3, 1, 1, fill); }
  });
  const MINI = ['.BBBB.B', 'ByyyyBy', 'ByYyyBy', '.BBBB.B'];
  A.mini = (shade) => A.cached('mini:' + shade, 7, 4, (x) => grid(x, MINI, 0, 0, shade === 'raw' ? { B: '#c9a46a', y: '#f3dcae', Y: '#e6c48c' } : { B: '#6b3f1d', y: '#e8a64a', Y: '#c97f2c' }));

  // ── 손님 (뒷모습, 30×36, 발끝 y=35) ─────────────
  const SKIN = '#f2c9a5', SKIN_D = '#d9a888';
  const shade = (hex, k) => {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
    return '#' + ((f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).padStart(6, '0');
  };
  A.shade = shade;
  function body(x, L, f, o) {
    // o: { cx, top(머리 위), headH, coatH, legH, w(외투 폭) }
    const { cx, top, headH, coatH, legH, w } = o;
    L = Object.assign({ hair: '#2b2230' }, L);
    const coat = L.coat, coatD = shade(coat, 0.72), coatL = shade(coat, 1.15);
    const hy = top, cy = top + headH, ly = cy + coatH, sy = ly + legH;
    const pants = L.pants || '#2b2a38', shoe = L.shoe || '#1f1c26';
    // 다리·신발 (걸음마다 한쪽 다리를 살짝 듦)
    const lift = [f === 1 ? 1 : 0, f === 2 ? 1 : 0];
    R(x, cx - 4, ly, 3, legH - lift[0], pants); R(x, cx + 1, ly, 3, legH - lift[1], pants);
    R(x, cx - 5, sy - lift[0], 4, 2, shoe); R(x, cx + 1, sy - lift[1], 4, 2, shoe);
    // 팔
    R(x, cx - w / 2 - 2, cy + 1, 2, coatH - 3, coatD); R(x, cx + w / 2, cy + 1, 2, coatH - 3, coatD);
    R(x, cx - w / 2 - 2, cy + coatH - 2, 2, 2, L.glove || SKIN); R(x, cx + w / 2, cy + coatH - 2, 2, 2, L.glove || SKIN);
    // 외투
    R(x, cx - w / 2, cy, w, coatH, coat); R(x, cx - w / 2 + 1, cy - 1, w - 2, 1, coat);
    R(x, cx - w / 2, cy, 1, coatH, coatL); R(x, cx + w / 2 - 1, cy, 1, coatH, coatD);
    R(x, cx - w / 2, cy + coatH - 1, w, 1, coatD); R(x, cx, cy + 2, 1, coatH - 3, coatD);
    // 목·머리
    R(x, cx - 2, cy - 1, 4, 1, SKIN_D);
    const hw = 8;
    R(x, cx - hw / 2 - 1, hy + Math.floor(headH / 2) - 1, 1, 2, SKIN); R(x, cx + hw / 2, hy + Math.floor(headH / 2) - 1, 1, 2, SKIN);
    R(x, cx - hw / 2, hy + 1, hw, headH - 2, L.hair); R(x, cx - hw / 2 + 1, hy, hw - 2, headH - 1, L.hair);
    R(x, cx - hw / 2 + 1, hy + 1, 2, 1, shade(L.hair, 1.35));
    return { hy, cy, ly, sy };
  }
  function custDraw(x, id, L, f) {
    const cx = 15;
    if (L.snow) {
      const b = f === 1 ? 1 : 0;
      disc(x, cx, 29 - b, 6, '#f4f6fb'); disc(x, cx, 19 - b, 5, '#ffffff'); R(x, cx - 6, 30 - b, 13, 1, '#d5dbe8');
      R(x, cx - 4, 8 - b, 9, 2, '#2a2530'); R(x, cx - 3, 3 - b, 7, 5, '#2a2530'); R(x, cx - 3, 7 - b, 7, 1, '#c0392b');
      R(x, cx - 5, 23 - b, 11, 2, '#d9504a'); R(x, cx + 2, 25 - b, 2, 4, '#d9504a');
      R(x, cx - 11, 20 - b, 5, 1, '#6b4a2e'); R(x, cx - 12, 19 - b, 1, 1, '#6b4a2e');
      R(x, cx - 7, 18 - b, 2, 1, '#e8823a');
      return;
    }
    const kid = id === 'haru';
    const old = !!L.bun;
    const o = kid ? { cx, top: 13, headH: 8, coatH: 9, legH: 4, w: 10 } : old ? { cx, top: 9, headH: 9, coatH: 13, legH: 3, w: 12 } : { cx, top: 6, headH: 9, coatH: 13, legH: 6, w: 12 };
    if (L.dog) dog(x, 4, 35, f);
    if (L.sack) { ell(x, cx + 5, o.top + 12, 5, 7, '#a07848'); R(x, cx + 3, o.top + 5, 3, 2, '#7a5a34'); }
    const p = body(x, L, f, o);
    if (old) { R(x, cx - 6, p.ly - 1, 12, 3, shade(L.coat, 0.8)); }
    if (L.bag) { R(x, cx - 4, p.cy + 2, 8, 7, L.bag); R(x, cx - 4, p.cy + 2, 8, 1, shade(L.bag, 1.2)); R(x, cx - 3, p.cy + 6, 6, 1, shade(L.bag, 0.75)); R(x, cx - 5, p.cy, 1, 4, shade(L.bag, 0.7)); R(x, cx + 4, p.cy, 1, 4, shade(L.bag, 0.7)); }
    if (L.hood) { R(x, cx - 5, p.cy - 1, 10, 3, shade(L.coat, 0.85)); R(x, cx - 4, p.cy, 8, 1, shade(L.coat, 0.7)); }
    if (L.vest) { R(x, cx - 6, p.cy + 6, 12, 2, '#cde04a'); R(x, cx - 6, p.cy + 9, 12, 1, '#e8eef0'); }
    if (L.scarf) { R(x, cx - 5, p.cy - 1, 10, 2, '#f2c14e'); R(x, cx - 1, p.cy + 1, 3, 5, '#f2c14e'); R(x, cx - 1, p.cy + 5, 3, 1, '#c99a2e'); }
    if (L.case) { R(x, cx + 7, p.ly - 3, 6, 5, L.case); R(x, cx + 9, p.ly - 4, 2, 1, shade(L.case, 0.7)); }
    if (L.box) { R(x, cx + 6, p.cy + 3, 8, 7, '#c99a5e'); R(x, cx + 6, p.cy + 6, 8, 1, '#a8783e'); R(x, cx + 9, p.cy + 3, 1, 3, '#e8d6a8'); }
    if (L.paint) { ell(x, cx - 10, p.cy + 9, 4, 2, '#e9d8b4'); R(x, cx - 12, p.cy + 8, 1, 1, '#d9504a'); R(x, cx - 10, p.cy + 8, 1, 1, '#3a5fa0'); R(x, cx - 8, p.cy + 9, 1, 1, '#f2c14e'); }
    // 모자
    if (L.cap) { R(x, cx - 4, p.hy - 1, 8, 4, L.cap); R(x, cx - 3, p.hy - 2, 6, 1, L.cap); R(x, cx - 2, p.hy + 2, 4, 1, shade(L.cap, 0.7)); }
    if (L.beret) { ell(x, cx, p.hy, 6, 2, L.beret); R(x, cx, p.hy - 3, 1, 1, shade(L.beret, 0.7)); }
    if (L.helmet) { R(x, cx - 5, p.hy - 1, 10, 9, L.helmet); R(x, cx - 4, p.hy - 2, 8, 1, L.helmet); R(x, cx - 1, p.hy - 2, 2, 10, '#f3e6cf'); R(x, cx - 5, p.hy + 6, 10, 1, shade(L.helmet, 0.7)); }
    if (L.chef) { R(x, cx - 4, p.hy - 7, 8, 8, '#ffffff'); disc(x, cx - 2, p.hy - 7, 2, '#ffffff'); disc(x, cx + 2, p.hy - 7, 2, '#ffffff'); R(x, cx - 4, p.hy, 8, 1, '#d9d4ca'); }
    if (L.bun) { disc(x, cx, p.hy - 1, 2, L.hair); R(x, cx - 1, p.hy - 2, 1, 1, shade(L.hair, 1.2)); }
    if (kid) {
      // 하루: 빨간 털모자 + 흰 방울, 양 갈래 머리, 빨간 장갑
      R(x, cx - 5, p.hy - 1, 10, 5, '#d9504a'); R(x, cx - 4, p.hy - 2, 8, 1, '#d9504a'); R(x, cx - 5, p.hy + 3, 10, 1, '#a83a3a');
      for (let i = -4; i < 5; i += 2) R(x, cx + i, p.hy, 1, 3, '#c0443e');
      disc(x, cx, p.hy - 3, 1, '#f3e6cf');
      R(x, cx - 7, p.hy + 5, 2, 4, '#4a3426'); R(x, cx + 5, p.hy + 5, 2, 4, '#4a3426'); R(x, cx - 7, p.hy + 5, 2, 1, '#d9504a'); R(x, cx + 5, p.hy + 5, 2, 1, '#d9504a');
    }
  }
  function dog(x, cx, fy, f) {
    const c = '#d8b07a', d = '#a8804a';
    const b = f === 1 ? 1 : 0;
    R(x, cx - 3, fy - 6, 9, 4, c); R(x, cx - 3, fy - 2, 2, 2 - b, d); R(x, cx + 4, fy - 2, 2, 2 - (f === 2 ? 1 : 0), d);
    R(x, cx - 6, fy - 9, 5, 4, c); R(x, cx - 6, fy - 10, 2, 2, d); R(x, cx - 7, fy - 7, 1, 1, '#2a2530');
    R(x, cx + 6, fy - 8 + (f === 2 ? 1 : 0), 2, 2, c);
    R(x, cx - 2, fy - 7, 10, 1, '#c0392b'); // 목줄 대신 옷
  }
  A.HARU_LOOK = { coat: '#5b7fbf', hair: '#4a3426', pants: '#3d4a6b', shoe: '#a83a3a', glove: '#d9504a' };
  A.cust = function (id, f) {
    const t = id === 'haru' ? { look: A.HARU_LOOK } : NG.DATA.CUSTOMERS.find((c) => c.id === id);
    return A.cached(`cust:${id}:${f}`, 30, 36, (x) => custDraw(x, id, t.look, f));
  };
  // 실루엣 (도감에서 아직 못 만난 손님)
  const silCache = new WeakMap();
  A.silhouette = function (src, color) {
    color = color || '#3a3446';
    let m = silCache.get(src); if (!m) { m = {}; silCache.set(src, m); }
    if (!m[color]) {
      const c = A.canvas(src.width, src.height), x = c.getContext('2d');
      x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, src.width, src.height);
      m[color] = c;
    }
    return m[color];
  };
  // 뒷모습 고양이 (떠나는 장면)
  A.catBack = (col) => A.cached('catBack:' + col, 16, 16, (x) => grid(x, [
    '..o........o....', '.ogo......ogo...', '.oggo....oggo...', '.ogggooooggggo..', 'ogggggggggggggo.', 'ogggggggggggggo.',
    '.ogggggggggggo..', '..ogggggggggo...', '.ogggggggggggo..', 'ogggggggggggggo.', 'ogggggggggggggo.', 'ogggggggggggggoo',
    'ogggggggggggggogo', '.ogggggggggggo.go', '..ooo.....ooo.go.', '..............o..',
  ], 0, 0, { o: '#2a2530', g: col }));

  // ── 앞모습 사람 (이야기 그림용) ─────────────────
  const KID_FRONT = mirror([
    '.......o', '......oW', '....oooo', '...orrrr', '..orrrrr', '..oRRRRR', '..ohhhhh',
    '..ohssss', '..ossess', '..osbsss', '...osssm', '....osss', '...orrrr', '..orrrrr',
    '..occccc', '.occcccc', '.occcccc', '.osccccc', '.occcccc', '..oCCCCC', '..ojjjjj',
    '..ojjjjo', '..ojjjjo', '..okkkko', '..oooooo',
  ]);
  const PEOPLE_PAL = {
    o: '#2a2530', r: '#d9504a', R: '#a83a3a', s: '#f6d2b4', h: '#4a3426', c: '#5b7fbf', C: '#46659b',
    j: '#3d4a6b', k: '#2b2433', m: '#c0605a', W: '#f3e6cf', e: '#2a2530', b: '#f6b9c2',
    v: '#9a7ab8', V: '#7a5a98', H: '#3a2a22', y: '#f4cf78', w: '#ffffff',
  };
  A.kidFront = (happy) => A.cached('kidF:' + (happy ? 1 : 0), 16, 25, (x) => {
    const g = toArr(KID_FRONT);
    if (happy) { for (const c of [4, 11]) { g[8][c] = 's'; g[7][c] = 'o'; } }
    grid(x, fromArr(g), 0, 0, PEOPLE_PAL);
  });
  const MOM_FRONT = mirror([
    '.....ooo', '...ooHHH', '..oHHHHH', '..oHHHHH', '.oHHHsss', '.oHHssss', '.oHHsess', '.oHHsbss',
    '.oHHosss', '.oHH.oss', '.oHH..os', '..oH.ovv', '...ovvvv', '..ovvvvv', '..ovvvvv', '.ovvvVvv',
    '.ovvvVvv', '.osvvVvv', '.ovvvVvv', '..ovvVvv', '..ovvvvv', '..ojjjjj', '..ojjjjj', '..ojjjjo',
    '..ojjjjo', '..ojjjjo', '..ojjjjo', '..okkkko', '..oooooo',
  ]);
  A.momFront = () => A.cached('momF', 16, 29, (x) => grid(x, MOM_FRONT, 0, 0, PEOPLE_PAL));

  // ── 리어카 꾸밈 그림 (장면·아이콘 둘 다 씀) ─────────
  A.stove = (x, px, py, t) => {
    R(x, px + 4, py - 22, 3, 22, '#3b3540'); R(x, px + 4, py - 22, 1, 22, '#5b5560'); R(x, px + 2, py - 24, 7, 2, '#2a2530');
    R(x, px, py, 11, 14, '#2e2a33'); R(x, px + 1, py + 1, 9, 12, '#3b3540'); R(x, px - 1, py, 13, 2, '#2a2530');
    const g = t !== undefined && Math.floor(t * 3) % 2 ? '#ffb347' : '#ff8a3a';
    R(x, px + 3, py + 5, 5, 4, g); R(x, px + 4, py + 6, 3, 2, '#ffe08a');
    R(x, px + 1, py + 14, 2, 2, '#2a2530'); R(x, px + 8, py + 14, 2, 2, '#2a2530');
  };
  A.radio = (x, px, py, t) => {
    R(x, px, py, 12, 8, '#7a4a2c'); R(x, px + 1, py + 1, 10, 6, '#a8673d'); disc(x, px + 4, py + 4, 2, '#3b3540'); R(x, px + 8, py + 2, 2, 1, '#f2c94c'); R(x, px + 8, py + 4, 2, 1, '#f2c94c');
    R(x, px + 9, py - 4, 1, 4, '#8b8f99');
  };
  A.plate = (x, px, py) => { R(x, px, py + 2, 10, 2, '#e9eef5'); R(x, px + 1, py + 4, 8, 1, '#b8bcc6'); R(x, px + 2, py, 3, 2, '#e8a64a'); R(x, px + 6, py + 1, 2, 1, '#c97f2c'); };
  A.cushion = (x, px, py) => { R(x, px, py, 12, 4, '#f19aa8'); R(x, px + 1, py - 1, 10, 1, '#f6b9c2'); R(x, px + 2, py + 4, 1, 2, '#f2c94c'); R(x, px + 9, py + 4, 1, 2, '#f2c94c'); };
  A.step = (x, px, py) => { R(x, px, py, 14, 3, '#c98b54'); R(x, px, py, 14, 1, '#e0a870'); R(x, px + 1, py + 3, 2, 6, '#8f5533'); R(x, px + 11, py + 3, 2, 6, '#8f5533'); R(x, px + 1, py + 6, 12, 1, '#8f5533'); };
  A.bulb = (x, px, py, c) => { R(x, px, py, 2, 2, c); R(x, px, py - 1, 2, 1, '#3b2a2c'); };
  A.tree = (x, px, py, t) => {
    for (let i = 0; i < 4; i++) { const w = 3 + i * 3; R(x, px - w, py - 26 + i * 6, w * 2 + 1, 6, i % 2 ? '#2f7a4a' : '#3a8f58'); }
    R(x, px - 1, py - 2, 3, 4, '#6b4a2e');
    R(x, px - 1, py - 29, 3, 3, '#f2c94c'); R(x, px, py - 30, 1, 5, '#f2c94c');
    const cols = ['#d9504a', '#f2c94c', '#7ec8e3', '#f19aa8'];
    for (let i = 0; i < 9; i++) { const k = (i + Math.floor((t || 0) * 2)) % 4; R(x, px - 8 + ((i * 7) % 17), py - 22 + Math.floor(i * 2.3), 1, 1, cols[k]); }
  };
  A.bike = (x, px, py) => {
    // 빨간 자전거 (옆모습)
    const fr = '#d9504a', tire = '#2a2530';
    for (const wx of [px + 5, px + 25]) { disc(x, wx, py, 6, tire); disc(x, wx, py, 4, '#8a8296'); disc(x, wx, py, 3, 'rgba(0,0,0,0)'); R(x, wx, py, 1, 1, '#c9ccd3'); }
    for (const wx of [px + 5, px + 25]) { for (let y = -3; y <= 3; y++) for (let k = -3; k <= 3; k++) if (k * k + y * y <= 9) R(x, wx + k, py + y, 1, 1, '#4a4458'); R(x, wx, py, 1, 1, '#c9ccd3'); }
    const line = (x0, y0, x1, y1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) R(x, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, 2, 2, fr); };
    line(px + 5, py, px + 13, py - 9); line(px + 13, py - 9, px + 24, py - 9); line(px + 13, py - 9, px + 15, py); line(px + 15, py, px + 5, py);
    line(px + 24, py - 9, px + 25, py); line(px + 15, py, px + 24, py - 9);
    R(x, px + 11, py - 12, 6, 2, '#2a2530'); R(x, px + 23, py - 13, 2, 4, '#3b3540'); R(x, px + 21, py - 14, 6, 1, '#3b3540');
    R(x, px + 18, py - 13, 3, 3, '#f3e6cf'); R(x, px + 19, py - 15, 1, 2, '#f2c94c'); // 리본
  };

  // ── 이야기 그림 (160×150) ─────────────────────
  // k: 같은 그림 안에서 몇 번째 줄인지, t: 시간(초)
  A.PANELS = {};
  const P = A.PANELS;
  const W = 160, H = 150;
  function snow(x, t, n, alpha) {
    for (let i = 0; i < (n || 40); i++) {
      const sp = 6 + ((i * 13) % 9);
      const y = Math.floor((i * 53 + t * sp) % H);
      const px = Math.round(((i * 37) % W) + Math.sin(t * 1.3 + i) * 1.5);
      x.fillStyle = `rgba(235,240,250,${alpha || 0.8})`; x.fillRect(px, y, i % 5 ? 1 : 2, i % 5 ? 1 : 2);
    }
  }
  A.snow = snow;
  function nightSky(x, top, bot) {
    const bands = ['#121430', '#161838', '#1b1d42', '#22224c'];
    for (let i = 0; i < 4; i++) R(x, 0, top + ((bot - top) * i) / 4, W, Math.ceil((bot - top) / 4) + 1, bands[i]);
    for (const [sx, sy] of [[8, 6], [27, 14], [49, 4], [70, 11], [93, 7], [101, 19], [124, 24], [60, 21], [140, 9], [152, 16]]) if (sy + top < bot) R(x, sx, top + sy, 1, 1, '#c9cbe8');
  }
  function moon(x, cx, cy) { for (let y = -6; y <= 6; y++) for (let k = -6; k <= 6; k++) if (k * k + y * y <= 36 && (k + 3) * (k + 3) + (y - 1) * (y - 1) > 25) R(x, cx + k, cy + y, 1, 1, '#f4ecc8'); }
  function bricks(x, y0, y1, base, line) {
    R(x, 0, y0, W, y1 - y0, base);
    for (let y = y0; y < y1; y += 5) { R(x, 0, y, W, 1, line); const off = ((y - y0) / 5) % 2 ? 4 : 0; for (let k = off; k < W; k += 9) R(x, k, y, 1, 5, line); }
  }
  const KONGI_SMALL = () => A.cat('kongi', 'open');
  function catAt(x, id, eyes, px, py, clipH) {
    const c = A.cat(id, eyes);
    const h = clipH || 30;
    x.drawImage(c, 0, 0, 32, h, px, py, 32, h);
  }
  P.rain = (x, t, k) => {
    nightSky(x, 0, 40);
    bricks(x, 30, 120, '#2e2633', '#241e29');
    R(x, 0, 120, W, 30, '#1f1d2a');
    // 가로등
    R(x, 120, 30, 3, 90, '#3b3540'); R(x, 112, 28, 16, 3, '#3b3540'); R(x, 113, 31, 6, 2, '#ffe9a8');
    x.fillStyle = 'rgba(255,220,140,.10)'; x.beginPath(); x.moveTo(113, 33); x.lineTo(80, 132); x.lineTo(150, 132); x.lineTo(119, 33); x.fill();
    // 웅덩이
    R(x, 60, 128, 40, 2, '#3a3a5a'); R(x, 64, 130, 30, 1, '#2e2e4a');
    // 콩이 (떨고 있음)
    const sh = k === 0 && Math.floor(t * 10) % 2 ? 1 : 0;
    catAt(x, 'kongi', k === 0 ? 'sad' : 'open', 52 + sh, 98, 30);
    // 하루
    if (k >= 1) {
      x.drawImage(A.kidFront(true), 88, 102);
      // 내려놓은 우산
      R(x, 108, 124, 18, 2, '#5b7fbf'); R(x, 106, 122, 4, 3, '#5b7fbf'); R(x, 124, 120, 1, 5, '#3b3540');
    } else {
      x.drawImage(A.kidFront(false), 118, 102);
      ell(x, 126, 98, 12, 4, '#5b7fbf'); R(x, 125, 98, 1, 10, '#3b3540');
    }
    // 비
    x.fillStyle = 'rgba(160,180,230,.55)';
    for (let i = 0; i < 60; i++) { const y = ((i * 37 + t * 140) % 160) - 10; const px = (i * 29 + Math.floor(y / 3)) % W; x.fillRect(px, y, 1, 4); }
  };
  P.home = (x, t, k) => {
    R(x, 0, 0, W, H, '#5a4038');
    for (let y = 0; y < 110; y += 8) R(x, 0, y, W, 1, '#634840');
    R(x, 0, 110, W, 40, '#7a5038'); R(x, 0, 110, W, 2, '#8f6040');
    // 창문 (밖은 눈 오는 밤)
    R(x, 18, 20, 44, 40, '#3a2a22'); R(x, 21, 23, 38, 34, '#1b1d42'); R(x, 39, 23, 2, 34, '#3a2a22'); R(x, 21, 39, 38, 2, '#3a2a22');
    // 스탠드 불빛
    x.fillStyle = 'rgba(255,210,140,.13)'; disc(x, 128, 50, 40, 'rgba(255,210,140,.08)');
    R(x, 126, 52, 3, 58, '#3a2a22'); R(x, 116, 40, 22, 12, '#f2c879'); R(x, 116, 50, 22, 2, '#d9a84e');
    // 러그
    ell(x, 80, 132, 52, 8, '#a8524a'); ell(x, 80, 132, 46, 6, '#c0605a');
    x.drawImage(A.kidFront(true), 70, 98);
    // 안긴 콩이
    const c = A.cat('kongi', k === 0 ? 'happy' : 'blink');
    x.drawImage(c, 0, 6, 32, 18, 64, 103, 24, 14);
    if (Math.floor(t * 2) % 2 === 0) heart(x, 96, 92 - ((t * 6) % 10));
    snowIn(x, t, 21, 23, 38, 34);
  };
  function snowIn(x, t, rx, ry, rw, rh) {
    for (let i = 0; i < 12; i++) { const y = ry + ((i * 11 + t * 8) % rh); const px = rx + ((i * 17) % rw); R(x, px, y, 1, 1, '#e9eef5'); }
  }
  function heart(x, px, py) { grid(x, ['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'], px, py, { r: '#f19aa8' }); }
  A.heart = heart;
  P.baby = (x, t, k) => {
    R(x, 0, 0, W, H, '#c9b8a8'); for (let px = 0; px < W; px += 10) R(x, px, 0, 1, 110, '#bba897');
    R(x, 0, 110, W, 40, '#9a7a5a'); R(x, 0, 110, W, 2, '#7a5a3a');
    // 아기 침대
    R(x, 20, 84, 56, 4, '#f3e6cf'); R(x, 20, 112, 56, 3, '#e0cfa8'); for (let px = 22; px < 76; px += 6) R(x, px, 88, 2, 24, '#f3e6cf');
    R(x, 18, 80, 4, 38, '#e0cfa8'); R(x, 74, 80, 4, 38, '#e0cfa8');
    ell(x, 48, 104, 18, 6, '#a8c8e8'); disc(x, 38, 98, 5, '#f6d2b4'); R(x, 36, 98, 1, 1, '#2a2530'); R(x, 40, 98, 1, 1, '#2a2530');
    if (k >= 1) { // 콜록
      const p = (t * 1.5) % 1;
      for (let i = 0; i < 3; i++) { const a = 1 - ((p + i * 0.33) % 1); x.fillStyle = `rgba(150,150,160,${a * 0.7})`; disc(x, 52 + i * 8 + Math.round((1 - a) * 6), 82 - Math.round((1 - a) * 10), 2 + i, x.fillStyle); }
    }
    // 멀찍이 콩이
    catAt(x, 'kongi', k >= 2 ? 'sad' : 'open', 112, 92, 30);
    if (k >= 1) x.drawImage(A.kidFront(false), 90, 106);
  };
  P.leave = (x, t, k) => {
    nightSky(x, 0, 70); moon(x, 130, 18);
    R(x, 0, 60, W, 60, '#2a2236'); R(x, 0, 120, W, 30, '#d8deea'); R(x, 0, 120, W, 1, '#ffffff');
    // 집 문 (빛이 새어 나옴)
    R(x, 20, 64, 34, 56, '#3a2a30'); R(x, 23, 67, 28, 53, '#5a3a30'); R(x, 23, 67, 6, 53, '#ffd98a'); R(x, 24, 68, 4, 51, '#fff0c0');
    x.fillStyle = 'rgba(255,217,138,.18)'; x.beginPath(); x.moveTo(23, 120); x.lineTo(29, 120); x.lineTo(70, 150); x.lineTo(14, 150); x.fill();
    // 발자국
    for (let i = 0; i < 6; i++) R(x, 40 + i * 12, 132 + (i % 2) * 3, 2, 1, '#aab2c6');
    // 콩이 뒷모습 (실루엣)
    const px = 100 + Math.min(20, t * 3);
    x.save(); x.globalAlpha = 0.95;
    const step = Math.floor(t * 4) % 2;
    x.drawImage(A.catBack('#7a7f8b'), Math.round(px), 104 - step);
    x.restore();
    snow(x, t, 30, 0.7);
  };
  P.cart = (x, t, k) => {
    nightSky(x, 0, 40);
    bricks(x, 30, 112, '#4a3438', '#3a282c');
    R(x, 0, 112, W, 38, '#2e2a3a');
    const st = { night: true, decor: [], cats: { left: null, counter: 'kongi', right: null }, eyes: { kongi: k >= 1 ? 'open' : 'blink' } };
    A.drawCart(x, st, t);
    snow(x, t, 40);
  };
  P.poster = (x, t, k) => {
    R(x, 0, 0, W, H, '#b8b0a8'); bricks(x, 0, 150, '#8a6a5e', '#7a5a50');
    R(x, 66, 0, 10, 150, '#6b6560'); R(x, 66, 0, 2, 150, '#7f7973');
    // 종이
    R(x, 40, 30, 62, 80, '#f8f4ea'); R(x, 40, 30, 62, 1, '#ffffff'); R(x, 100, 30, 2, 80, '#e0d8c8');
    R(x, 68, 28, 4, 4, '#c9ccd3');
    const c = A.cat('kongi', 'open');
    x.drawImage(A.cached('posterCat', 32, 30, (q) => { q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(80,80,90,.45)'; q.fillRect(0, 0, 32, 30); }), 0, 6, 32, 20, 55, 48, 32, 20);
    for (let i = 0; i < 4; i++) R(x, 47, 78 + i * 6, 48 - (i % 2) * 10, 1, '#8a8296');
    for (const [px, py] of [[44, 104], [92, 104]]) for (let i = 0; i < 5; i++) R(x, px + i * 2, py, 1, 6, '#b8b0a8');
  };
  P.door = (x, t, k) => {
    nightSky(x, 0, 60); moon(x, 28, 16);
    R(x, 0, 50, W, 80, '#4a3a44'); for (let y = 50; y < 130; y += 6) R(x, 0, y, W, 1, '#3e3038');
    R(x, 0, 128, W, 22, '#d8deea'); R(x, 0, 128, W, 1, '#ffffff');
    // 문
    const open = k >= 2;
    R(x, 92, 58, 40, 70, '#2a1d20');
    if (open) { R(x, 95, 61, 34, 67, '#ffd98a'); R(x, 96, 62, 32, 66, '#fff0c0'); if (k >= 3) x.drawImage(A.silhouette(A.kidFront(false), '#7a5a40'), 104, 100); R(x, 95, 61, 6, 67, '#6a4434'); }
    else { R(x, 95, 61, 34, 67, '#6a4434'); R(x, 124, 92, 3, 3, '#f2c94c'); }
    R(x, 108, 50, 8, 6, '#3b3540'); R(x, 110, 56, 4, 2, '#ffe9a8');
    A.bike(x, 30, 122);
    catAt(x, 'kongi', open ? 'open' : 'happy', 64, 104, 24);
    snow(x, t, 30, 0.7);
  };
  P.hug = (x, t, k) => {
    R(x, 0, 0, W, H, '#5a3a38');
    disc(x, 80, 80, 70, '#6a4642'); disc(x, 80, 80, 52, '#7a524a'); disc(x, 80, 80, 36, '#8a5e52');
    // 크게 그린 하루와 콩이
    x.drawImage(A.kidFront(true), 0, 0, 16, 25, 48, 30, 64, 100);
    const c = A.cat('kongi', k % 2 ? 'blink' : 'happy');
    x.drawImage(c, 0, 6, 32, 20, 56, 82, 48, 30);
    for (let i = 0; i < 4; i++) { const p = ((t * 0.6 + i * 0.25) % 1); heart(x, 30 + i * 30, 70 - p * 50); }
  };
  P.mom = (x, t, k) => {
    R(x, 0, 0, W, H, '#ffd98a'); R(x, 0, 0, W, 8, '#e8b860');
    R(x, 0, 0, 20, H, '#6a4434'); R(x, 140, 0, 20, H, '#6a4434');
    R(x, 20, 126, 120, 24, '#c98b54');
    x.drawImage(A.momFront(), 0, 0, 16, 29, 30, 38, 48, 87);
    x.drawImage(A.kidFront(true), 0, 0, 16, 25, 84, 63, 40, 63);
    const c = A.cat('kongi', 'happy');
    x.drawImage(c, 0, 6, 32, 20, 86, 96, 36, 22);
  };
  P.end = (x, t, k) => {
    nightSky(x, 0, 60); moon(x, 132, 16);
    bricks(x, 40, 112, '#4a3438', '#3a282c');
    R(x, 0, 112, W, 38, '#2e2a3a');
    const st = { night: true, decor: ['lights', 'stove'], cats: { left: 'mochi', counter: 'kongi', right: 'cheese' }, eyes: { kongi: 'happy', mochi: 'blink', cheese: 'happy' }, bike: true };
    A.drawCart(x, st, t);
    x.drawImage(A.cust('haru', 0), 80 - 15, 146 - 35);
    snow(x, t, 50);
  };
  P.tease2 = (x, t) => {
    R(x, 0, 0, W, H, '#1a1838'); for (let i = 0; i < 4; i++) R(x, 0, 90 + i * 15, W, 15, ['#22204a', '#2a2852', '#30305c', '#363866'][i]);
    moon(x, 120, 26);
    for (let i = 0; i < 30; i++) { const y = (i * 41 + t * 10) % 150; const px = (i * 53 + Math.sin(t + i) * 6) % 160; R(x, px, y, 2, 1, '#f6b9c2'); }
    // 이젤과 모찌 실루엣
    R(x, 70, 70, 30, 34, '#e9e0d0'); R(x, 72, 72, 26, 30, '#3a5fa0'); for (let i = 0; i < 8; i++) R(x, 74 + i * 3, 74 + (i * 7) % 24, 2, 2, '#f4ecc8');
    R(x, 84, 104, 2, 30, '#5a4a3a'); R(x, 72, 104, 2, 30, '#5a4a3a'); R(x, 96, 104, 2, 30, '#5a4a3a');
    x.drawImage(A.silhouette(A.cat('mochi', 'blink'), '#0e0c1e'), 0, 6, 32, 24, 30, 106, 32, 24);
    for (let i = 0; i < 4; i++) { R(x, 20 + i * 10, 140 - i * 2, 2, 2, '#7ea8f0'); R(x, 23 + i * 10, 139 - i * 2, 1, 1, '#7ea8f0'); }
  };
  P.tease3 = (x, t) => {
    R(x, 0, 0, W, H, '#f2d48a'); R(x, 0, 100, W, 50, '#d9a860');
    disc(x, 130, 26, 14, '#fff3c0');
    // 펼친 수첩
    R(x, 24, 56, 112, 60, '#7a4a2c'); R(x, 28, 60, 51, 52, '#f8f0dc'); R(x, 81, 60, 51, 52, '#f8f0dc'); R(x, 79, 60, 2, 52, '#c9b890');
    for (let i = 0; i < 6; i++) { R(x, 33, 68 + i * 7, 40 - (i % 3) * 8, 1, '#8a7a6a'); R(x, 86, 68 + i * 7, 38 - ((i + 1) % 3) * 9, 1, '#8a7a6a'); }
    R(x, 100, 96, 14, 10, '#e8a64a'); R(x, 104, 92, 2, 4, '#d9504a');
    x.drawImage(A.silhouette(A.cat('cheese', 'open'), '#5a3a20'), 0, 6, 32, 24, 4, 112, 32, 24);
  };

  // ── 리어카 (장면 + 이야기 그림에서 같이 씀) ─────────
  // st: { night, decor[], cats{left,counter,right}, eyes{}, theme, goldsign, bike, offsets{}, cos{} }
  A.CART = { x0: 18, x1: 142, top: 30, counterY: 91, bodyY: 95, catY: 72, catX: { left: 22, counter: 64, right: 106 } };
  A.drawCartBack = function (x, st, t) {
    const C = A.CART;
    const has = (id) => st.decor && st.decor.includes(id);
    // 기둥
    R(x, C.x0 + 1, 44, 2, 48, '#7a4a2c'); R(x, C.x1 - 3, 44, 2, 48, '#7a4a2c');
    // 차양
    const big = has('awning');
    const theme = st.theme;
    let c1 = '#d9504a', c2 = '#f3e6cf';
    if (big) { c1 = '#3f8a5a'; c2 = '#f3e6cf'; }
    if (theme === 'xmas') { c1 = '#c0392b'; c2 = '#2f7a4a'; }
    if (theme === 'starry') { c1 = '#2b3a6b'; c2 = '#3a4a85'; }
    const ax0 = big ? C.x0 - 6 : C.x0 - 2, ax1 = big ? C.x1 + 6 : C.x1 + 2;
    for (let px = ax0; px < ax1; px++) {
      const k = Math.floor((px - ax0) / 8) % 2;
      const col = k ? c2 : c1;
      R(x, px, C.top, 1, 13, col);
      const m = (px - ax0) % 8; if (m >= 1 && m <= 6) R(x, px, C.top + 13, 1, 1, col); if (m >= 2 && m <= 5) R(x, px, C.top + 14, 1, big ? 2 : 1, col);
    }
    R(x, ax0, C.top, ax1 - ax0, 1, '#3b2a2c'); R(x, ax0, C.top + 12, ax1 - ax0, 1, 'rgba(0,0,0,.18)');
    for (let px = ax0 + 1; px < ax1 - 1; px += 3) R(x, px, C.top - 1, 2, 1, '#e9eef5');
    if (theme === 'starry') for (let i = 0; i < 14; i++) R(x, ax0 + 4 + ((i * 37) % (ax1 - ax0 - 8)), C.top + 2 + ((i * 5) % 9), 1, 1, '#f4ecc8');
    if (theme === 'xmas') for (let px = ax0; px < ax1; px += 4) { R(x, px, C.top + 15 + ((px / 4) % 2), 4, 1, '#2f7a4a'); }
    // 간판 (글씨는 scene.js가 크게)
    const gold = st.goldsign;
    R(x, 58, 47, 44, 11, gold ? '#8a6a1e' : '#4a2c1c'); R(x, 59, 48, 42, 9, gold ? '#f2c94c' : '#f3e6cf');
    if (gold) { R(x, 60, 48, 6, 1, '#fff6c8'); const sh = Math.floor((t * 20) % 60); if (sh < 40) R(x, 59 + sh, 48, 2, 9, 'rgba(255,255,255,.6)'); }
    R(x, 64, 44, 1, 3, '#3b2a2c'); R(x, 95, 44, 1, 3, '#3b2a2c');
    if (theme === 'xmas') { R(x, 92, 44, 8, 3, '#d9504a'); R(x, 98, 42, 3, 2, '#ffffff'); R(x, 92, 46, 9, 1, '#ffffff'); }
    // 줄전구
    if (has('lights') || theme === 'xmas') {
      const cols = theme === 'xmas' ? ['#d9504a', '#3a8f58', '#f2c94c'] : ['#ffd25a', '#f19aa8', '#7ec8e3', '#a8e07a'];
      for (let px = ax0 + 3, i = 0; px < ax1 - 2; px += 7, i++) {
        const on = (i + Math.floor(t * 2)) % 3 !== 0;
        A.bulb(x, px, C.top + 16 + (i % 2), on ? cols[i % cols.length] : '#5a5060');
        if (on) { x.fillStyle = 'rgba(255,230,150,.10)'; x.fillRect(px - 2, C.top + 15, 6, 6); }
      }
    }
    if (has('radio')) {
      A.radio(x, C.x1 - 6, 62, t);
      const p = (t * 0.7) % 1; grid(x, ['.oo', '.o.', 'oo.'], C.x1 - 2 + Math.round(p * 6), 56 - Math.round(p * 10), { o: `rgba(243,230,207,${1 - p})` });
    }
  };
  A.drawCartFront = function (x, st, t) {
    const C = A.CART;
    // 조리대
    R(x, C.x0 - 6, C.counterY, C.x1 - C.x0 + 12, 4, '#d39a64'); R(x, C.x0 - 6, C.counterY, C.x1 - C.x0 + 12, 1, '#e8b884'); R(x, C.x0 - 6, C.counterY + 4, C.x1 - C.x0 + 12, 1, '#4a2c1c');
    // 몸통
    R(x, C.x0, C.bodyY + 1, C.x1 - C.x0, 22, '#a8673d');
    for (let px = C.x0 + 8; px < C.x1; px += 10) R(x, px, C.bodyY + 1, 1, 22, '#8f5533');
    R(x, C.x0, C.bodyY + 22, C.x1 - C.x0, 2, '#6e3f24'); R(x, C.x0, C.bodyY + 1, 1, 23, '#4a2c1c'); R(x, C.x1 - 1, C.bodyY + 1, 1, 23, '#4a2c1c');
    // 메뉴판
    R(x, 50, C.bodyY + 4, 60, 15, '#4a2c1c'); R(x, 51, C.bodyY + 5, 58, 13, '#f3e6cf');
    const menus = st.menus || ['pat'];
    menus.forEach((id, i) => {
      const m = NG.DATA.MENUS.find((q) => q.id === id);
      x.drawImage(A.mini('done'), 53 + i * 11, C.bodyY + 7);
      R(x, 55 + i * 11, C.bodyY + 8, 2, 2, m.fill);
      R(x, 54 + i * 11, C.bodyY + 13, 6, 1, '#8a7a6a');
    });
    // 바퀴
    disc(x, 36, 121, 9, '#2b2433'); disc(x, 36, 121, 7, '#4a4250'); disc(x, 36, 121, 5, '#2e2a3a');
    const a = t * 2;
    for (let i = 0; i < 4; i++) { const ang = a + (i * Math.PI) / 4; R(x, 36 + Math.round(Math.cos(ang) * 4), 121 + Math.round(Math.sin(ang) * 4), 1, 1, '#6a6276'); }
    disc(x, 36, 121, 1, '#8a8296');
    R(x, C.x1 - 14, C.bodyY + 24, 2, 8, '#4a2c1c');
    R(x, C.x1, C.bodyY + 10, 10, 2, '#7a4a2c'); R(x, C.x1 + 8, C.bodyY + 10, 2, 4, '#4a2c1c');
  };
  // 이야기 그림에서 쓰는 간단한 리어카
  A.drawCart = function (x, st, t) {
    const C = A.CART;
    A.drawCartBack(x, st, t);
    for (const pos of ['left', 'counter', 'right']) {
      const id = st.cats[pos]; if (!id) continue;
      const c = A.cat(id, (st.eyes && st.eyes[id]) || 'open');
      const y = C.catY - A.CAT_TOP;
      x.drawImage(c, 0, 0, 32, C.counterY - y, C.catX[pos], y, 32, C.counterY - y);
    }
    A.drawCartFront(x, st, t);
    if (st.decor.includes('stove')) A.stove(x, 2, 100, t);
    if (st.bike) A.bike(x, 120, 136);
  };

  // ── 아이콘 (10×10, 화면 단추용) ─────────────────
  const IP = {
    o: '#2a2530', y: '#f4cf78', Y: '#c99a3e', w: '#ffffff', r: '#d9504a', R: '#a83a3a', b: '#7ea8e0', B: '#4a6aa8',
    g: '#a7abb5', G: '#6b6f7b', k: '#b07a4a', K: '#6e4a2c', p: '#f19aa8', P: '#c9607a', n: '#7ec27a', N: '#3f8a5a',
    s: '#d8dbe2', S: '#8b8f99', f: '#ff8a3a', F: '#ffd25a', c: '#f3e6cf', v: '#b08ad0',
  };
  A.ICONS = {
    coin: ['..oooooo..', '.oyyyyyyo.', 'oywyyyyyYo', 'oyyyYYyyYo', 'oyyYyyYyYo', 'oyyYyyYyYo', 'oyyyYYyyYo', 'oyyyyyyYYo', '.oYYYYYYo.', '..oooooo..'],
    piggy: ['..........', '.o..oooo..', 'opooppppo.', '.oppwopppo', 'opppppppPo', 'oPPpppppPo', '.oppppppo.', '..oPooPo..', '..oo..oo..', '..........'],
    bike: ['..........', '......oo..', '.....r.o..', '..rrrrr...', '..r..r.r..', '.ooo.r.ooo', 'o.r.oro.ro', 'o..o.ro..o', 'o..o..o..o', '.oo....oo.'],
    letter: ['..........', 'oooooooooo', 'occcccccco', 'oocccccooo', 'ocooccoo.o', 'occcrrccco', 'occcrrccco', 'occcccccco', 'oooooooooo', '..........'],
    book: ['.oooooooo.', 'orrrrrrrco', 'orrrrrrrco', 'orryyyrrco', 'orrrrrrrco', 'orrrrrrrco', 'orrrrrrrco', 'oRRRRRRRco', 'occcccccco', '.oooooooo.'],
    cal: ['.o.o..o.o.', 'oooooooooo', 'orrrrrrrro', 'oooooooooo', 'occcccccco', 'occocoocco', 'occcccccco', 'ococcocoro', 'occcccccco', 'oooooooooo'],
    shop: ['..........', '...oooo...', '..o....o..', '.oooooooo.', '.oyyyyyyo.', '.oyyyyyyo.', '.oyyFFyyo.', '.oyyFFyyo.', '.oyyyyyyo.', '.oooooooo.'],
    gear: ['....oo....', '.o.oggo.o.', '.ooggggoo.', '.ogggGggo.', 'oggGoGGggo', 'oggGoGGggo', '.oggGGggo.', '.ooggggoo.', '.o.oggo.o.', '....oo....'],
    ad: ['..........', '.oooooooo.', '.osssssso.', '.osswssso.', '.osswwsso.', '.osswssso.', '.osssssso.', '.oooooooo.', '...o..o...', '..oooooo..'],
    ticket: ['..........', 'oooooooooo', 'oyyyyoyyyo', '.yyyyyyyy.', 'oyrryoyyyo', 'oyrryoyyyo', '.yyyyyyyy.', 'oyyyyoyyyo', 'oooooooooo', '..........'],
    lock: ['...oooo...', '..o....o..', '..o....o..', '.oooooooo.', '.oyyyyyyo.', '.oyyooyyo.', '.oyyooyyo.', '.oyyyyyyo.', '.oYYYYYYo.', '.oooooooo.'],
    clock: ['..oooooo..', '.occccccо.', 'occccocccо', 'occccocccо', 'occccooocо', 'occcccccco', 'occcccccco', 'occcccccco', '.occccccо.', '..oooooo..'],
    gift: ['..r..r....', '...rr.....', 'oooooooooo', 'orrrryrrro', 'oooooyoooo', '.orrryrro.', '.orrryrro.', '.orrryrro.', '.orrryrro.', '.oooooooo.'],
    heart: ['..........', '.oo...oo..', 'oppo.oppo.', 'opwpoppppo', 'oppppppppo', '.oppppppo.', '..oppppo..', '...oppo...', '....oo....', '..........'],
    star: ['....oo....', '....yy....', '...oyyo...', 'oooyyyyooo', '.oyyyyyyo.', '..oyyyyo..', '..oyyyyo..', '.oyyooyyo.', '.oyo..oyo.', '.oo....oo.'],
    music: ['......oooo', '....oooyyo', '....oyyooo', '....oo..o.', '....o...o.', '....o...o.', '..ooo.ooo.', '.oyyooyyo.', '.oyyooyyo.', '..oo..oo..'],
    sfx: ['....o.....', '...oo..o..', '.ooso...o.', 'osssoo.o.o', 'osssoo.o.o', 'osssoo.o.o', '.ooso...o.', '...oo..o..', '....o.....', '..........'],
    check: ['..........', '........oo', '.......ono', '......onno', 'oo...onno.', 'onno.onno.', '.onnonno..', '..onnno...', '...ooo....', '..........'],
    flame: ['....o.....', '...ofo....', '...ofo.o..', '..offoofo.', '..offfffo.', '.offFFffo.', '.ofFFFFfo.', '.ofFwwFfo.', '..ofFFfo..', '...oooo...'],
    mold: ['..........', '.oooooooo.', 'oSSSSSSSSo', 'oSoooooooS', 'oSoyyyyyoS', 'oSoyYyyyoS', 'oSoooooooS', 'oSSSSSSSSo', '.oooooooo.', 'kkk.......'],
    tray: ['..........', '..........', '...y..y...', '..yyyyyyy.', '..yyyyyyy.', 'oooooooooo', 'osssssssso', '.oSSSSSSo.', '..........', '..........'],
    sign: ['..........', '.oooooooo.', '.occccccо.', '.ocrcrcrco', '.occccccо.', '.oooooooo.', '...o..o...', '...k..k...', '...k..k...', '..kk..kk..'],
    whisk: ['.......oo.', '......oko.', '.....oko..', '..ooook...', '.osssoo...', 'osossso...', 'ososso....', 'ossoso....', '.osso.....', '..oo......'],
    cat: ['.o......o.', 'opo....opo', 'oppooooppo', 'oggggggggo', 'ogeggggego', 'oggggggggo', 'ogbggggbgo', 'ogggppgggo', '.oggggggo.', '..oooooo..'],
    secret: ['...oooo...', '..oyyyyo..', '.oyo..oyo.', '.oo...oyo.', '.....oyo..', '....oyo...', '....oyo...', '....oo....', '....oo....', '....oo....'],
    rush: ['..oooooo..', '.offffffo.', 'ofFFFFFFfo', 'ofFwwwwFfo', 'ofFFFwFFfo', 'ofFFwFFFfo', 'ofFwwwwFfo', 'ofFFFFFFfo', '.offffffo.', '..oooooo..'],
    paint: ['..oooooo..', '.occccccо.', 'ocrcccbcco', 'occccccccо', 'ocyccooccо', 'occcco..o.', 'ocncccoo..', '.occcccco.', '..oooooo..', '..........'],
  };
  A.icon = function (name, scale) {
    const g = A.ICONS[name]; if (!g) return '';
    const s = scale || 1;
    const c = A.cached('icon:' + name + ':' + s, 10 * s, 10 * s, (x) => {
      for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) { const col = IP[g[j][i]] || (g[j][i] === 'о' ? IP.o : null); if (col) R(x, i * s, j * s, s, s, col); }
    });
    if (!c._url) c._url = c.toDataURL();
    return c._url;
  };
  // 아무 그림이나 아이콘 주소로 (꾸미기·메뉴·손님)
  A.toURL = function (key, w, h, draw) {
    const c = A.cached('url:' + key, w, h, draw);
    if (!c._url) c._url = c.toDataURL();
    return c._url;
  };
  A.custIcon = (id, met) => A.toURL('ci:' + id + ':' + (met ? 1 : 0), 30, 36, (x) => {
    const src = A.cust(id, 0);
    if (met) x.drawImage(src, 0, 0);
    else { x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#4a4458'; x.fillRect(0, 0, 30, 36); }
  });
  A.catIcon = (id, cos) => A.toURL('cat:' + id + ':' + (cos || ''), 32, 24, (x) => x.drawImage(A.cat(id, 'open', cos), 0, 0, 32, 24, 0, 0, 32, 24));
  A.breadIcon = (fill, locked) => A.toURL('bread:' + fill + (locked ? ':l' : ''), 12, 6, (x) => {
    x.drawImage(A.fish(fill), 0, 0);
    if (locked) { x.globalCompositeOperation = 'source-in'; x.fillStyle = '#4a4458'; x.fillRect(0, 0, 12, 6); }
  });
  A.decorIcon = (id) => A.toURL('decor:' + id, 18, 18, (x) => {
    if (id === 'step') A.step(x, 2, 6);
    if (id === 'cushion') A.cushion(x, 3, 8);
    if (id === 'plate') A.plate(x, 4, 8);
    if (id === 'stove') { x.save(); x.translate(4, 2); A.stove(x, 0, 0, 0); x.restore(); R(x, 8, 0, 3, 2, '#3b3540'); }
    if (id === 'lights') { R(x, 0, 6, 18, 1, '#3b2a2c'); ['#ffd25a', '#f19aa8', '#7ec8e3', '#a8e07a'].forEach((c, i) => A.bulb(x, 1 + i * 5, 8 + (i % 2), c)); }
    if (id === 'radio') A.radio(x, 3, 7, 0);
    if (id === 'awning') { for (let i = 0; i < 18; i++) R(x, i, 4, 1, 8, Math.floor(i / 4) % 2 ? '#f3e6cf' : '#3f8a5a'); R(x, 0, 12, 18, 2, '#3f8a5a'); }
    if (id === 'xmas') A.tree(x, 9, 34 - 18, 0);
    if (id === 'starry') { R(x, 0, 2, 18, 14, '#2b3a6b'); for (const [a, b] of [[3, 4], [9, 7], [14, 3], [6, 11], [13, 12]]) R(x, a, b, 1, 1, '#f4ecc8'); }
    if (id === 'goldsign') { R(x, 1, 5, 16, 8, '#8a6a1e'); R(x, 2, 6, 14, 6, '#f2c94c'); R(x, 3, 6, 3, 1, '#fff6c8'); }
  });
})();
