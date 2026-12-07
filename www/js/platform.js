// 휴대폰 기능 연결: 보상형 광고(AdMob), 인앱 결제(Google Play), 알림, 뒤로 가기
// 웹 브라우저에서는 진짜 광고·결제 대신 "시험용" 화면을 띄워요
(function () {
  const D = NG.DATA;
  // vendor/capacitor.js(@capacitor/core)가 registerPlugin을 줘요 (번들러 없이 쓰는 방법)
  const CX = window.capacitorExports || {};
  const cap = CX.Capacitor || window.Capacitor;
  const native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const reg = (name) => (native && CX.registerPlugin ? CX.registerPlugin(name) : null);
  const AdMob = reg('AdMob');
  const Pay = reg('NativePurchases');
  const Notes = reg('LocalNotifications');
  const App = reg('App');

  const PF = (NG.PLATFORM = { native, prices: {}, ready: false, payReady: false });

  PF.init = async function () {
    if (!native) { PF.ready = true; return; }
    try { await AdMob.initialize({ initializeForTesting: D.ADMOB.testing }); loadAd(); } catch (e) { console.warn('광고 준비 실패', e); }
    try {
      const sup = await Pay.isBillingSupported();
      PF.payReady = !!(sup && sup.isBillingSupported);
      if (PF.payReady) {
        const { products } = await Pay.getProducts({ productIdentifiers: D.PRODUCTS.map((p) => p.id), productType: 'inapp' });
        for (const p of products || []) PF.prices[p.identifier] = p.priceString;
      }
    } catch (e) { console.warn('결제 준비 실패', e); }
    PF.ready = true;
  };

  // ── 보상형 광고 ─────────────────────────────
  // 광고는 미리 하나 불러 둬요 (누르고 한참 기다리지 않게)
  let adReady = false, adLoading = null, adBusy = false;
  function loadAd() {
    if (!native || adReady) return Promise.resolve();
    if (!adLoading) {
      adLoading = AdMob.prepareRewardVideoAd({ adId: D.ADMOB.rewarded, isTesting: D.ADMOB.testing })
        .then(() => { adReady = true; })
        .catch((e) => { console.warn('광고 불러오기 실패', e); })
        .finally(() => { adLoading = null; });
    }
    return adLoading;
  }
  // 광고를 끝까지 보면 true
  // 광고를 끝까지 본 횟수를 세요 (상점에서 "광고 없이 보상 받기"를 언제 위로 올릴지)
  PF.rewarded = async function (why) {
    const ok = await showRewarded(why);
    if (ok && NG.game && NG.game.s) NG.game.s.stats.ads = (NG.game.s.stats.ads || 0) + 1;
    return ok;
  };
  async function showRewarded(why) {
    if (!native) return fakeAd(why);
    if (adBusy) return false;
    adBusy = true;
    try {
      if (!adReady) { NG.UI && NG.UI.toast('광고를 불러오고 있어요. 잠깐만요…', 'ad'); await loadAd(); }
      if (!adReady) throw new Error('광고 없음');
      adReady = false;
      const r = await AdMob.showRewardVideoAd();
      return !!r;
    } catch (e) {
      console.warn('광고 실패', e);
      NG.UI && NG.UI.toast('지금은 광고를 불러올 수 없어요. 잠시 뒤에 다시 해 주세요.');
      return false;
    } finally {
      adBusy = false;
      setTimeout(loadAd, 1000);
    }
  };
  function fakeAd(why) {
    return new Promise((done) => {
      const el = document.createElement('div');
      el.className = 'fake-ad';
      el.innerHTML = `<div class="fa-box"><b>광고 자리</b><p>앱에서는 여기서 짧은 광고가 나와요.<br>(웹 시험판이라 진짜 광고는 없어요)</p><p class="fa-why"></p><button class="btn" disabled>3</button></div>`;
      el.querySelector('.fa-why').textContent = why ? '받을 것: ' + why : '';
      document.body.appendChild(el);
      const b = el.querySelector('button');
      let n = 3;
      const iv = setInterval(() => {
        n--; if (n > 0) { b.textContent = n; return; }
        clearInterval(iv); b.disabled = false; b.textContent = '보상 받기';
      }, 700);
      b.onclick = () => { el.remove(); done(true); };
    });
  }

  // ── 인앱 결제 ─────────────────────────────
  PF.price = (id) => PF.prices[id] || (D.PRODUCTS.find((p) => p.id === id) || {}).price || '';
  // 사면 true
  PF.buy = async function (id) {
    const prod = D.PRODUCTS.find((p) => p.id === id);
    if (!native) return fakeBuy(prod);
    if (!PF.payReady) { NG.UI.toast('Google Play 결제를 쓸 수 없는 기기예요.'); return false; }
    try {
      const t = await Pay.purchaseProduct({ productIdentifier: id, productType: 'inapp', quantity: 1 });
      if (prod.type === 'consumable' && t && t.purchaseToken) { try { await Pay.consumePurchase({ purchaseToken: t.purchaseToken }); } catch (e) { console.warn('소비 처리 실패', e); } }
      return !!t;
    } catch (e) {
      const msg = String((e && e.message) || e);
      if (!/cancel/i.test(msg)) NG.UI.toast('결제를 마치지 못했어요. 돈은 나가지 않았어요.');
      return false;
    }
  };
  // 예전에 산 것 다시 받기 (한 번만 사는 것만)
  PF.restore = async function () {
    if (!native) return [];
    try {
      await Pay.restorePurchases();
      const { purchases } = await Pay.getPurchases({ productType: 'inapp' });
      return (purchases || []).filter((p) => !p.purchaseState || p.purchaseState === 'PURCHASED' || p.purchaseState === '1' || p.purchaseState === 1).map((p) => p.productIdentifier);
    } catch (e) { console.warn('복원 실패', e); return null; }
  };
  function fakeBuy(prod) {
    return new Promise((done) => {
      const el = document.createElement('div');
      el.className = 'fake-ad';
      el.innerHTML = `<div class="fa-box"><b></b><p class="fa-price"></p><p>웹 시험판이라 실제로 결제되지 않아요.<br>앱에서는 Google Play 결제 창이 떠요.</p><div class="fa-row"><button class="btn ghost" data-a="no">그만두기</button><button class="btn" data-a="yes">시험으로 받기</button></div></div>`;
      el.querySelector('b').textContent = prod.name;
      el.querySelector('.fa-price').textContent = prod.price;
      document.body.appendChild(el);
      el.onclick = (ev) => { const a = ev.target.dataset && ev.target.dataset.a; if (!a) return; el.remove(); done(a === 'yes'); };
    });
  }

  // ── 알림 (가게를 비운 동안) ─────────────────────
  PF.askNotify = async function () {
    if (!native) return false;
    try { const r = await Notes.requestPermissions(); return r.display === 'granted'; } catch (e) { return false; }
  };
  PF.schedule = async function (list) {
    if (!native) return;
    try {
      await Notes.cancel({ notifications: [{ id: 1 }, { id: 2 }, { id: 3 }] });
      const now = Date.now();
      const ok = list.filter((n) => n.at > now + 30000).map((n) => ({ id: n.id, title: n.title, body: n.body, schedule: { at: new Date(n.at), allowWhileIdle: true }, smallIcon: 'ic_stat_icon' }));
      if (ok.length) await Notes.schedule({ notifications: ok });
    } catch (e) { console.warn('알림 예약 실패', e); }
  };
  PF.cancelAll = async function () { if (native) try { await Notes.cancel({ notifications: [{ id: 1 }, { id: 2 }, { id: 3 }] }); } catch (e) { /* 없음 */ } };

  // ── 뒤로 가기·앱 상태 ─────────────────────────
  PF.onBack = function (fn) { if (native && App) App.addListener('backButton', fn); };
  PF.onState = function (fn) { if (native && App) App.addListener('appStateChange', (s) => fn(s.isActive)); };
  PF.exit = function () { if (native && App) App.exitApp(); };
  PF.openUrl = function (url) { window.open(url, '_blank'); };
})();
