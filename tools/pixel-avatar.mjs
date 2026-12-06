// 채널 프로필 사진 (콩이 32×32를 46칸 바탕 가운데에): 왼쪽 절반만 그리고 오른쪽은 거울처럼 뒤집어서 붙여요.
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const PAL = {
  '.': null,
  o: [59, 52, 64, 255],    // 테두리
  g: [167, 171, 181, 255], // 회색 털
  d: [122, 127, 139, 255], // 줄무늬
  l: [236, 238, 241, 255], // 밝은 털(입가)
  p: [241, 154, 168, 255], // 분홍(귀 안·코)
  b: [246, 185, 194, 255], // 볼터치
  e: [42, 37, 48, 255],    // 눈
  w: [255, 255, 255, 255], // 눈 반짝
  a: [244, 207, 120, 255], // 앞치마
  A: [217, 168, 78, 255],  // 앞치마 그늘·끈
  s: [0, 0, 0, 38],        // 바닥 그림자
};

const LEFT = [
  '................', // 0
  '................', // 1
  '.....o..........', // 2
  '....opo.........', // 3
  '....oppo........', // 4
  '...oppggoooooooo', // 5
  '...opgggggggdgdg', // 6
  '..ogggggggggdgdg', // 7
  '..ogggggggggggdg', // 8
  '..oddgggeegggggg', // 9
  '..oggggeweeggggg', // 10
  '..oddggeeeeggggg', // 11
  '..ogggggeegggggg', // 12
  '..ogbbgggggglllp', // 13
  '..ogggggggggllol', // 14
  '...ogggggggllllo', // 15
  '....ogggggllllll', // 16
  '.....oooooolllll', // 17
  '.....ogggggAllll', // 18
  '....ogggggAaaaaa', // 19
  '....ogdgggaaaaaa', // 20
  '...oggdgggaaaaaa', // 21
  '...oggggAAAAAAAA', // 22
  '...ogdgaaaaaaaaa', // 23
  '...ogggaaaaaaAAA', // 24
  '...ogdgaaaaaaAaa', // 25
  '...ogggaaaaaaAAA', // 26
  '...ogggaaaaaaaaa', // 27
  '...ogggAAAAAAAAA', // 28
  '...ogggolllogggg', // 29
  '....oooooooooooo', // 30
  '................', // 31
];

const grid = LEFT.map((r, y) => {
  if (r.length !== 16) throw new Error(`${y}번째 줄 길이 ${r.length}`);
  return (r + [...r].reverse().join('')).split('');
});

// 거울로 뒤집으면 안 되는 곳: 오른쪽 눈 반짝이도 왼쪽 위에, 꼬리는 오른쪽에만, 바닥 그림자
const set = (x, y, c) => { grid[y][x] = c; };
set(23, 10, 'e'); set(22, 10, 'w');
const tail = [
  [19, [[29, 'o'], [30, 'o']]],
  [20, [[28, 'o'], [29, 'd'], [30, 'g'], [31, 'o']]],
  [21, [[29, 'g'], [30, 'd'], [31, 'o']]],
  [22, [[29, 'd'], [30, 'g'], [31, 'o']]],
  [23, [[29, 'g'], [30, 'o']]],
  [24, [[29, 'd'], [30, 'o']]],
  [25, [[29, 'g'], [30, 'o']]],
  [26, [[29, 'g'], [30, 'o']]],
  [27, [[29, 'd'], [30, 'o']]],
  [28, [[29, 'g'], [30, 'o']]],
  [29, [[29, 'g'], [30, 'o']]],
  [30, [[29, 'o']]],
];
for (const [y, cells] of tail) for (const [x, c] of cells) set(x, y, c);


// PNG 만들기 (배경 깔고 크게 키움)
const PADX = 7, PADY = 6, N = 46, S = 18, W = N * S, H = N * S, BG = [27, 30, 64];
const raw = Buffer.alloc((W * 4 + 1) * H);
for (let y = 0; y < H; y++) {
  raw[y * (W * 4 + 1)] = 0;
  for (let x = 0; x < W; x++) {
    const gy = Math.floor(y / S) - PADY, gx = Math.floor(x / S) - PADX; const c = (gy >= 0 && gy < 32 && gx >= 0 && gx < 32) ? PAL[grid[gy][gx]] : null;
    let [r, g, b] = BG;
    if (c) { const a = c[3] / 255; r = Math.round(c[0] * a + r * (1 - a)); g = Math.round(c[1] * a + g * (1 - a)); b = Math.round(c[2] * a + b * (1 - a)); }
    const i = y * (W * 4 + 1) + 1 + x * 4;
    raw[i] = r; raw[i + 1] = g; raw[i + 2] = b; raw[i + 3] = 255;
  }
}
const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (buf) => { let c = -1; for (const v of buf) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const cr = Buffer.alloc(4); cr.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, cr]);
};
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6;
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
]);
writeFileSync(process.argv[2], png);
console.log('저장:', process.argv[2]);
