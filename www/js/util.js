// 공통 도구: 숫자 표시, 난수, 시간
(function () {
  const NG = (window.NG = window.NG || {});

  // 게임 돈 표시 (단위 냥): 9,999냥까지는 그대로, 그 위로는 만·억·조. 실제 결제 값은 원 (D.PRODUCTS)
  NG.fmt = function (n) {
    n = Math.floor(n || 0);
    if (n < 10000) return n.toLocaleString('ko-KR') + '냥';
    const units = [[1e12, '조'], [1e8, '억'], [1e4, '만']];
    for (const [v, u] of units) {
      if (n >= v) {
        const x = n / v;
        const s = x >= 100 ? Math.floor(x).toLocaleString('ko-KR') : x >= 10 ? x.toFixed(1) : x.toFixed(2);
        return (s.includes('.') ? s.replace(/\.?0+$/, '') : s) + u + '냥'; // 소수점이 있을 때만 뒤의 0을 지워요
      }
    }
    return n + '냥';
  };
  NG.fmtNum = (n) => Math.floor(n || 0).toLocaleString('ko-KR');
  NG.fmtTime = function (sec) {
    sec = Math.max(0, Math.ceil(sec));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    if (h) return `${h}시간 ${m}분`;
    if (m) return `${m}분 ${s}초`;
    return `${s}초`;
  };
  NG.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  NG.lerp = (a, b, k) => a + (b - a) * NG.clamp(k, 0, 1);
  NG.ease = (k) => { k = NG.clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  NG.rand = (a, b) => a + Math.random() * (b - a);
  NG.randi = (a, b) => Math.floor(NG.rand(a, b + 1));
  NG.chance = (p) => Math.random() < p;
  NG.pickWeighted = function (items, w) {
    let sum = 0; for (const it of items) sum += w(it);
    let r = Math.random() * sum;
    for (const it of items) { r -= w(it); if (r <= 0) return it; }
    return items[items.length - 1];
  };
  NG.now = () => Date.now();
  // 한국 시간 기준 날짜 키 (출석·오늘의 할 일)
  NG.dayKey = function (t) {
    const d = new Date((t || Date.now()) + 9 * 3600 * 1000);
    return d.toISOString().slice(0, 10);
  };
  // 조사: 받침이 있으면 a, 없으면 b
  NG.josa = function (word, a, b) {
    const c = word.charCodeAt(word.length - 1);
    if (c < 0xac00 || c > 0xd7a3) return b;
    return (c - 0xac00) % 28 ? a : b;
  };
})();
