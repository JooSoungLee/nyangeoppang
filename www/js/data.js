// 게임 데이터: 숫자, 메뉴, 업그레이드, 꾸미기, 손님, 이야기, 상점
(function () {
  const D = (NG.DATA = {});
  D.VERSION = '0.1.0';
  D.SAVE_KEY = 'nyangeoppang:v1';

  // ── 고양이 ─────────────────────────────
  // 콩이 혼자 시작해서 가게 돈으로 한 마리씩 고용해요 (D.HIRE_ORDER 차례). cost: 고용 값, job: 하는 일
  // 콩이·치즈·모찌는 굽기·주문대 자리를 바꿀 수 있고, 새 알바(station)는 자기 일자리에서 일해요 (가게가 넓어지면 자리가 생겨요)
  D.CATS = {
    kongi: { name: '콩이', desc: '회색 줄무늬. 겁이 아주 많아요. 하루에게 꼭 하고 싶은 말이 있어요.', job: '굽기·주문', bake: 0.85 },
    cheese: { name: '치즈', desc: '주황 고양이. 손님이랑 수다 떠는 걸 좋아하고, 쟁반의 붕어빵을 몰래 먹어요.', job: '주문 받기', about: '주문을 척척 받아요. 콩이는 굽기만 하면 돼요.', bake: 1.0, eatEvery: 45, cost: 8000 },
    mochi: { name: '모찌', desc: '하얀 고양이. 손이 제일 빠르지만 자꾸 졸아요.', job: '굽기', about: '굽는 손이 제일 빨라요. 대신 자꾸 졸아요.', bake: 1.6, awake: 20, sleep: 10, cost: 200000 }, // 50만 → 20만 (2026-12-09, 9분 벽)
    // 새 알바: 가게 단계가 올라 자리가 생기면 고용해요
    nabi: { name: '나비', desc: '삼색 고양이. 목청 좋은 노래쟁이. 골목 끝까지 "붕어빵 사세요~" 하고 불러요.', job: '손님 부르기', about: '손님이 30% 더 와요', station: 'call', cost: 5000000 },
    danchu: { name: '단추', desc: '턱시도 고양이. 깔끔쟁이라 붕어빵을 자로 잰 듯 줄 세워요.', job: '진열', about: '진열장이 1.5배 · 치즈가 몰래 못 먹게 지켜요', station: 'case', cost: 180000000 },
    latte: { name: '라떼', desc: '샴 고양이. 반죽에 깐깐한 장인이에요. 절대 졸지 않아요.', job: '반죽 준비', about: '모든 틀이 30% 더 빨리 구워져요', station: 'dough', cost: 1200000000 },
    kkamang: { name: '까망', desc: '까만 고양이. 말은 없지만 봉투 접는 솜씨는 최고예요.', job: '포장', about: '손님이 한 번에 1개 더 사 가요', station: 'pack', cost: 4500000000 },
    // 1장 뒤 (가게 단계 6·7·8에서 자리가 생겨요)
    bori: { name: '보리', desc: '고등어 무늬 고양이. 늘 뛰어다니는 배달꾼. 멈춰 있으면 제자리에서 통통 뛰어요.', job: '배달', about: '가게를 비운 동안 수입이 15% 더 쌓여요', station: 'deliver', cost: 12000000000 },
    hodu: { name: '호두', desc: '갈색 줄무늬 통통 고양이. 느긋한 화가라 붕어빵마다 초코로 얼굴을 그려요.', job: '그림', about: '붕어빵 값을 15% 더 받아요', station: 'paint', cost: 36000000000 },
    byeol: { name: '별이', desc: '은빛 러시안블루. 창틀에 앉아 늘 하늘을 봐요. 말수는 적지만 다 보고 있어요.', job: '별 보기', about: '틀을 누르면 특제 붕어빵이 더 자주 나와요', station: 'sky', cost: 90000000000 },
  };
  D.HIRE_ORDER = ['cheese', 'mochi', 'nabi', 'danchu', 'latte', 'kkamang', 'bori', 'hodu', 'byeol'];
  D.MAIN_CATS = ['kongi', 'cheese', 'mochi']; // 굽기·주문대 자리를 바꿀 수 있는 고양이
  // ── 가게 단계: 가게 돈으로 넓혀요. 자리(고용할 수 있는 고양이 수)가 늘고 손님·값도 올라요 ──
  // cust: 손님 배수, price: 붕어빵 값 배수 (처음부터 따진 값). silly: 터무니없는 단계
  D.SHOP_STAGES = [
    { id: 'cart', name: '낡은 리어카', seats: 3, cost: 0, cust: 1, price: 1, about: '콩이가 처음 끌고 나온 리어카예요.' },
    { id: 'tent', name: '포장마차', seats: 4, cost: 900000, cust: 1.2, price: 1.1, about: '주황 천막에 비닐 문. 추운 날에도 손님이 들어와요.' },
    { id: 'shop', name: '작은 가게', seats: 5, cost: 25000000, cust: 1.45, price: 1.25, about: '벽과 문이 있는 진짜 가게. 간판도 커져요.' },
    { id: 'two', name: '2층 붕어빵집', seats: 6, cost: 600000000, cust: 1.75, price: 1.45, about: '위층에 창문이 생겨요. 골목에서 제일 높은 집.' },
    { id: 'street', name: '붕어빵 거리', seats: 7, cost: 5400000000, cust: 2.1, price: 1.7, about: '골목 전체가 붕어빵 가게. 다 우리 분점이에요.' },
    { id: 'city', name: '붕어빵 도시', seats: 8, cost: 9000000000, cust: 2.5, price: 2.1, silly: 1, about: '빌딩도 붕어빵 모양. 시장님도 고양이래요.' },
    { id: 'island', name: '붕어빵 섬', seats: 9, cost: 24000000000, cust: 2.9, price: 2.7, silly: 1, about: '붕어빵 모양 섬을 샀어요. 왜냐고요? 묻지 마세요.' },
    { id: 'space', name: '붕어빵 우주정거장', seats: 10, cost: 60000000000, cust: 3.4, price: 3.6, silly: 1, about: '지구엔 자리가 없대요. 그래서 우주로.' },
  ];
  // ── 빨간 자전거: 가게 돈으로 부품을 하나씩 사서 리어카 옆에서 조립해요 ──
  D.BIKE_PARTS = [
    { id: 'wheel', name: '바퀴', cost: 300000 }, // 40만 → 30만 (2026-12-09)
    { id: 'saddle', name: '안장', cost: 10000000 },
    { id: 'basket', name: '바구니', cost: 300000000 }, // 20일 이야기에 맞춰 (2026-12-09): 바구니부터 ×2, 단추·2층부터 고양이·가게 ×3
    // 생일 마감 (2026-12-10): 광고 보면 생일에 넉넉히, 광고 없이 하루 2번이면 생일날 겨우, 광고 없이 하루 1번이면 며칠 늦게 (tools/pace.mjs)
    // 벨을 중간(7~18일째)에 사게 나눠서 달력의 "자전거 n/5"가 중간에도 올라가요
    { id: 'bell', name: '벨', cost: 10000000000 },
    { id: 'paint', name: '빨간 페인트', cost: 30000000000 },
  ];
  D.OLD_BIKE_COST = 300000; // 예전 저금통 (저장 옮길 때만)
  // 생일(20일째)이 지나도 자전거가 안 됐으면 하루 친구들이 붕어빵을 사 가요: 값 ×(1 + step × 늦은 날, 최대 max)
  D.LATE_HELP = { step: 1, max: 3 }; // 생일날 ×2 → ×3 → ×4
  // 화면 위 "다음:" 한 줄 차례. 고용 → 가게 단계 → 자전거 부품이 번갈아 나와요
  D.ROADMAP = ['hire:cheese', 'hire:mochi', 'bike:1', 'shop:1', 'hire:nabi', 'bike:2', 'shop:2', 'hire:danchu', 'bike:3', 'shop:3', 'hire:latte', 'bike:4', 'shop:4', 'bike:5', 'hire:kkamang', 'shop:5', 'hire:bori', 'shop:6', 'hire:hodu', 'shop:7', 'hire:byeol'];
  D.POS = { left: '왼쪽 굽기', counter: '주문대', right: '오른쪽 굽기' };
  D.SOLO_BAKE = 0.35; // 혼자 일할 때는 주문까지 받느라 굽는 손이 느려요
  D.MOLDS_PER_SEAT = { counter: 2, side: 4 }; // 자리 하나에 놓을 수 있는 틀 (혼자일 땐 주문대 앞에 2개까지)
  // 주문대에서 주문 하나 받는 데 걸리는 시간(초)
  D.ORDER_TIME = { cheese: 1.3, mochi: 1.5, kongi: [2.5, 2.2, 1.8, 1.6, 1.4, 1.3, 1.1, 1.0, 0.9, 0.8] }; // 콩이는 용기 10단계별
  // 콩이가 주문대에서 받은 손님은 붕어빵 값을 더 내요 (서툰 인사가 귀엽대요). 느린 만큼 메우고, 용기가 클수록 더
  D.KONGI_TIP = [1.2, 1.22, 1.3, 1.32, 1.35, 1.37, 1.4, 1.43, 1.46, 1.5]; // 용기 10단계별
  // 콩이 응원: 용기 0·1단계 콩이는 손님 앞에서 얼어붙어요. 톡 누르면 바로 주문을 받고, 그 손님은 값을 1.5배 내요
  // (안 눌러도 천천히 받아요. 얼어 있는 동안 줄 선 손님은 기다려 줘요: 실패 없음)
  D.CHEER = { payMul: 1.5, courage: 1 };
  D.FREEZE1 = 0.5; // 용기 1단계 콩이가 손님 앞에서 얼어붙는 몫 (0단계는 늘)
  // 얼어붙어 있는 시간(초, 용기 0·1단계). 안 눌러도 이만큼 지나면 콩이가 혼자 받아요 (실패 없음)
  // 예전엔 주문 시간(2.5초)과 같아서 알아채기 전에 풀렸어요 (AI 사용자 테스트 3명 모두 첫 응원을 놓침)
  D.FREEZE_SEC = [6, 5];
  D.REGULAR_TIP = 1.2; // 용기 2단계 콩이가 받은 단골은 웃돈을 얹어 줘요
  // 하트·신바람은 2026-12-08에 뺐어요 (눌러도 달라지는 게 안 보인다는 테스트 결과). 옛 저장의 fever 값은 그냥 둬요
  D.FEVER = { need: 12, sec: 15, bake: 2, cust: 1.5 };
  // 용기: 화면 위 "콩이 용기" 막대로 보여요
  // 0단계 → 1단계: 얼어붙은 콩이를 응원 cheers1번 (안 눌러도 손님 stage1명을 만나면 올라요)
  // 1단계 → 2단계: 응원 cheers2번이면 결심 → 고비 장면. 2단계 → 3단계: 손님 stage3명
  // 용기 단계 이름 (숫자 대신, 콩이가 어떤지로): 얼음 → 떨림 → 씩씩 → 웃음
  // 용기 10단계 (2026-12-09 사용자: 더 잘게 나누고 더 자주 오르게). lv 0~9
  // 예전 4단계(stage 0~3)는 그대로 계산해서 써요: 주문대 값(KONGI_TIP)·주문 시간·2번 창구·단골·하루 방문 조건
  D.COURAGE_NAMES = ['얼음 콩이', '빼꼼 콩이', '떨리는 콩이', '속삭이는 콩이', '인사하는 콩이', '결심한 콩이', '씩씩한 콩이', '수다쟁이 콩이', '용감한 콩이', '웃는 콩이'];
  // need[lv]: 다음 단계까지 하트 (0 = 결심한 콩이: 고비 장면을 봐야 씩씩한 콩이). 용감한 → 웃는은 하트 + 하루 방문(haruGate)을 봐야
  // stageAt[lv]: 예전 단계 · bank: 문 앞에서 미리 모아 둘 수 있는 하트
  // 하트 얻기: 용기 도전 성공 = streak[연속 성공 수] 하트 (1 → 2 → 2 → 3), 그날 첫 daily번은 +1
  //           작은 하트(bit): 콩이가 주문대에서 손님 맞기 = 0.1, 찾던 특제 = 0.25 (둘 다 bitGap초에 한 번, 조각으로 모으는 하트는 하루 bitDay개까지)
//           하루 앞에서 고개 내밀기 = 1, "무서워…" 쓰다듬기 = 0.5
  D.COURAGE = { need: [2, 3, 4, 6, 8, 0, 10, 12, 14], stageAt: [0, 0, 1, 1, 1, 1, 2, 2, 2, 3], haruGate: 'v4', bank: 2, streak: [1, 2, 2, 3], daily: 3, bit: { serve: 0.1, special: 0.25, peek: 1, want: 0.5 }, bitGap: 10, bitDay: 3 };
  // 용기 도전: 가끔 콩이가 "해 볼래…!" → 누르면 sec초 동안 need번 우다다. 하루 몇 번 제한은 없앴어요, 대신 한 번 하면 every초 쉬어요 (막대의 회색 하트가 차오름)
  // perDay: 하루 도전 횟수 (2026-12-10 되살림: 제한이 없으니 한 시간 만에 10단계 가까이 컸어요. 하루 5번이면 씩씩한 1~2일째, 웃는 7일째)
  D.CHAL = { first: 14, every: [60, 120], ask: 12, sec: 4, need: 10, rewardMin: 1.5, perDay: 5 };
  // 용기 1단계가 되는 짧은 장면 (콩이가 처음으로 "어서 오세요"를 끝까지 말해요)
  D.COURAGE1_SCENE = [
    { who: 'narr', text: '또 손님이 왔어요. 콩이 꼬리가 바르르 떨려요.', act: 'shy' },
    { who: 'kongi', text: '(혼자 연습했잖아. 할 수 있어…)', act: 'shy' },
    { who: 'kongi', text: '어, 어서… 어서 오세요!', act: 'up' },
    { who: 'cheese', text: '콩이야! 방금 끝까지 말했어!' },
    { who: 'narr', text: '떨리는 콩이! 아직 떨리지만, 콩이가 받은 손님은 붕어빵 값을 더 내요.' },
  ];

  // ── 메뉴 ─────────────────────────────
  D.MENUS = [
    { id: 'pat', name: '팥', price: 500, cost: 0, fill: '#7a3b2e' },
    { id: 'cream', name: '슈크림', price: 700, cost: 5000, fill: '#f3dc8a', brings: 'office' },
    { id: 'goguma', name: '고구마', price: 900, cost: 80000, fill: '#c98bd9', brings: 'grandma' },
    { id: 'choco', name: '초코', price: 1200, cost: 900000, fill: '#5a3424', brings: 'student' },
    { id: 'pizza', name: '피자', price: 1600, cost: 6000000, fill: '#e0583c', brings: 'univ' },
  ];

  // ── 여러 번 올리는 업그레이드 ─────────────
  // looks: [이 레벨부터, 이름] 몇 단계마다 생김새가 바뀌어 장면에 보여요
  D.UPGRADES = {
    mold: { name: '붕어빵 틀', icon: 'mold', max: 7, base: 900, mul: 5.2, about: '한 번에 굽는 붕어빵이 늘어요', looks: [[0, '무쇠 붕어빵 틀'], [3, '구리 붕어빵 틀'], [6, '황금 붕어빵 틀']] },
    // 첫 생김새 변화는 처음 몇 분 안에 보이게 (2026-12-09: 화로 5→3, 진열장 4→3, 간판 6→4, 반죽 5→3)
    // looks: [레벨, 이름, 등장할 때 한마디]. 다음 모습은 목록에 실루엣으로 보여 줘요 (2026-12-09: 화로·앞발 7단계로)
    heat: { name: '화로', icon: 'flame', max: 25, base: 150, mul: 1.86, about: '더 빨리 구워져요', looks: [[0, '연탄 화로', '콩이가 처음 피운 연탄불'], [3, '숯불 화로', '불똥이 톡톡 튀어요'], [6, '무쇠 화로', '하얗게 달아오른 불'], [10, '푸른 불꽃 화로', '파란 불은 더 뜨겁대요'], [14, '마법 불꽃 화로', '보랏빛 불꽃이 춤춰요'], [18, '용암 화로', '틀 밑에 용암이 부글부글'], [22, '태양 화로', '작은 해가 붕어빵을 구워요']] },
    paw: { name: '손맛', icon: 'paw', max: 25, base: 800, mul: 2.3, keepName: true, about: '누를 때 한 번에 굽는 붕어빵이 늘고, 단계마다 새 특제 붕어빵이 열려요', looks: [[0, '말랑 손맛', '톡! 분홍 발도장'], [3, '꾹꾹 손맛', '꾹 누르면 동그란 물결이 퍼져요'], [6, '불꽃 손맛', '발도장에서 불꽃이 피어올라요'], [9, '번개 손맛', '번개가 옆 틀까지 튀어서 같이 구워요'], [13, '무지개 손맛', '누르면 무지개가 번져요'], [17, '황금 손맛', '누를 때마다 금가루가 날려요'], [21, '별빛 손맛', '별똥별이 떨어져요']] },
    tray: { name: '진열장', icon: 'tray', max: 10, base: 400, mul: 2.4, about: '구워 둘 수 있는 붕어빵이 늘어요', looks: [[0, '나무 진열장'], [3, '유리 진열장'], [7, '반짝 진열장']] },
    sign: { name: '간판', icon: 'sign', max: 25, base: 300, mul: 1.88, about: '손님이 더 자주 와요', looks: [[0, '나무 간판'], [4, '네온 간판'], [11, '전광판'], [19, '무지개 전광판']] },
    dough: { name: '반죽 그릇', icon: 'whisk', max: 25, base: 600, mul: 1.84, about: '붕어빵 값을 더 받아요', looks: [[0, '나무 주걱'], [3, '반죽 항아리'], [9, '전동 반죽기'], [17, '황금 반죽기']] },
  };
  // 지금 생김새: { tier, name, next: [레벨, 이름] | null }
  D.upLook = function (id, lv) {
    const L = D.UPGRADES[id].looks; let k = 0;
    for (let i = 0; i < L.length; i++) if (lv >= L[i][0]) k = i;
    return { tier: k, name: L[k][1], line: L[k][2] || '', next: L[k + 1] || null };
  };
  // 처음엔 손님이 넉넉해서 굽는 속도(불·틀)를 올리면 바로 수입이 늘어요. 굽는 게 빨라지면 간판(손님)이 필요해져요
  D.eff = {
    molds: (lv) => 1 + lv, // 틀 1개로 시작
    bakeTime: (lv) => Math.max(1.5, 6 * Math.pow(0.92, lv)),
    trayCap: (lv) => 6 + 3 * lv,
    custInterval: (lv) => 4.5 / (1 + 0.15 * lv),
    priceMul: (lv) => 1 + 0.08 * lv,
    buyMax: (lv) => 3 + Math.floor(lv / 6), // 간판이 커지면 한 번에 더 많이 사 가요
    paw: (lv) => 1 + 0.25 * lv, // 앞발 힘: 누를 때 버는 돈 배율
  };
  // 틀을 누르면 바로 버는 돈 = (붕어빵 한 개 값의 5% + 가게 1초 수입의 5%) × 앞발 힘. 최근 10초 합계를 위에 보여 줘요
  // 누르기 (2026-12-09 개편): 굽는 고양이·틀을 누르면 그 틀이 바로 구워져 진열장으로, 주문대 고양이를 누르면 맨 앞 손님에게 바로 건네요
  // 손으로 건넨 손님 수만큼 새 손님이 서둘러 와요 (줄은 최대 5명). 그냥 두면 예전처럼 굴러가요
  // breads: 한 번 누를 때 굽는 개수 (앞발 힘 단계) · spec: 누를 때 구운 붕어빵이 특제일 확률 · byeol: 별이가 있으면 더
  D.TAP = { window: 10, breads: (lv) => 1 + Math.floor(lv / 5), spec: 0.3, byeol: 0.15, rushSpeed: 1.8, rushDelay: 0.8, rushK: 0.45, wantGuard: 0.8 };
  // 특제 붕어빵: 앞발 힘 n단계에 n번째가 열려요. 손님이 고른 맛 그대로 특제로 구워서 값을 더 받아요 (맛이 엇갈리지 않게)
  // 주문대 우다다 (2026-12-09): 누를 때마다 한 개씩 건네요. 진열장이 비면 그 자리에서 하나 구워서. 1초 안에 이어 누르면 콤보
  // 팁 = 그 손님 값 × 콤보 × tipPer (최대 tipMax)
  D.COMBO = { gap: 1.0 }; // 콤보는 소리 높이만 (팁은 뺐어요: 눈에 안 보여서)
  // 북적 게이지 (2026-12-09 사용자: "우다다 한 만큼 손님이 몰려오게"): 누르면 차고, 손을 떼면 천천히 내려가요
  // 찬 만큼 손님이 더 자주 오고 줄이 끝까지 차요. 꽉 차면 대박: jackSec초 동안 모든 손님이 jackMul배
  D.SPAWN_FIT = 0.8; D.SPAWN_MAX = 14; // 손님은 굽기·주문 속도로 받을 수 있는 만큼의 1/0.8배까지만 와요 (G.spawnGap)
  D.BUZZ = { smile: 0.3, serve: 0.045, bake: 0.015, idle: 1.2, decay: 0.07, spawn: 3, jackSec: 8, jackMul: 2, after: 0.55, crowd: 8 };
  // 특제를 찾는 손님 (2026-12-09): 특제가 열리면 가끔 "특제 주세요!" 손님. 특제를 건네면 값의 mul배
  // 금빛 특제 접시 (2026-12-09 두 번째): 특제는 보통 진열장과 따로 접시에 모여요. 특제 손님(★)만 사 가요
  // 접시가 비면 특제 손님이 안 오고, 찰수록 자주 와요: base + fill × (접시에 있는 수 / 접시 칸)
  D.SP_WANT = { base: 0.08, fill: 0.3, mul: 4 };
  D.SP_PLATE = { cap: 3, per: 5, max: 8 }; // 접시 칸 = cap + 특제 단계 / per (최대 max)
  // 용기 단계가 오르면 콩이에게 옷 선물
  D.COURAGE_GIFT = { 1: 'ribbon', 2: 'beanie' };
  D.LANE2_SHOP = 1; // 이 가게 단계부터 창구 둘 (포장마차)
  D.LANE_SWITCH = 0.5; // 주문대 고양이가 다른 창구로 옮기는 데 걸리는 초
  D.SPECIAL_MUL = (t) => 1.5 + 0.15 * (t - 1);
  D.SPECIALS = [
    { name: '반짝 설탕 붕어빵', line: '설탕 알갱이가 햇빛에 반짝반짝.' },
    { name: '깨송송 붕어빵', line: '검은깨 흰깨가 송송. 고소한 냄새가 골목 끝까지.' },
    { name: '초코 꼬리 붕어빵', line: '꼬리만 초코에 퐁당. 꼬리부터 먹는 사람 손!' },
    { name: '딸기 크림 붕어빵', line: '머리 위에 딸기 한 알. 아이들이 줄을 서요.' },
    { name: '말차 팥 붕어빵', line: '쌉싸름한 말차에 생크림 한 숟갈.' },
    { name: '꿀단지 붕어빵', line: '꿀이 주르륵. 벌도 한 마리 따라왔어요.' },
    { name: '군고구마 붕어빵', line: '쩍 갈라진 틈으로 노란 속이 모락모락.' },
    { name: '흑백 초코 붕어빵', line: '진한 초코에 하얀 줄무늬, 금박 세 조각.' },
    { name: '눈꽃 붕어빵', line: '한 입 베면 사르르 녹는 눈 결정.' },
    { name: '불꽃 붕어빵', line: '지느러미가 활활! 그래도 혀는 안 데어요.' },
    { name: '바다 붕어빵', line: '파도 비늘에 불가사리. 보글보글 소리가 나요.' },
    { name: '벚꽃 붕어빵', line: '꽃잎이 날리는 날에만 굽는다는 그 붕어빵.' },
    { name: '번개 붕어빵', line: '찌릿! 먹으면 잠이 확 깨요.' },
    { name: '호박 붕어빵', line: '꼭지에 덩굴까지. 진짜 호박인 줄 알았대요.' },
    { name: '냥냥 붕어빵', line: '귀가 쫑긋, 수염이 삐죽. 콩이를 닮았나요?' },
    { name: '무지개 붕어빵', line: '일곱 빛깔 띠. 비 갠 날 구름 한 조각 덤.' },
    { name: '왕관 붕어빵', line: '금박 몸에 보석 왕관. 붕어빵의 임금님.' },
    { name: '보석 붕어빵', line: '깎은 보석처럼 면마다 빛이 달라요.' },
    { name: '솜사탕 붕어빵', line: '몽실몽실 구름에 폭 싸인 붕어빵.' },
    { name: '달빛 붕어빵', line: '밤하늘을 구워 넣었어요. 초승달이 떴어요.' },
    { name: '용 붕어빵', line: '뿔과 갈기, 긴 수염. 물을 거슬러 오른 붕어.' },
    { name: '은하 붕어빵', line: '토성 고리를 두른 성운 붕어빵.' },
    { name: '천사 붕어빵', line: '날개와 금빛 고리. 먹기 아까워요.' },
    { name: '태양 붕어빵', line: '햇살이 사방으로. 들고만 있어도 따뜻해요.' },
    { name: '전설의 별빛 붕어빵', line: '본 사람은 소원이 이뤄진다는 전설의 붕어빵.' },
  ];
  D.upCost = (id, lv) => Math.round(D.UPGRADES[id].base * Math.pow(D.UPGRADES[id].mul, lv) / 10) * 10;

  // ── 꾸미기 (한 번 사면 끝) ─────────────────
  D.DECOR = [
    { id: 'step', name: '콩이 발판', cost: 8000, tags: { courage: 0.5 }, about: '콩이가 발판에 올라서면 덜 무서워해요. 용기가 1.5배 빨리 쌓여요.', brings: 'dog' },
    { id: 'cushion', name: '모찌 방석', cost: 40000, tags: { bake: 0.1 }, about: '푹신한 방석 덕에 모찌가 두 배 오래 깨어 있어요.', brings: 'courier' },
    { id: 'plate', name: '치즈 시식 접시', cost: 120000, tags: { cust: 0.1 }, about: '치즈가 쟁반 대신 시식 접시를 먹어요. 시식 냄새에 손님도 10% 더 와요.', brings: 'chef' },
    { id: 'stove', name: '작은 난로', cost: 400000, tags: { patience: 1, offline: 0.1 }, about: '손님이 두 배 오래 기다려 줘요. 가게를 비운 동안 장사가 10% 더 잘돼요.', brings: 'rider' },
    { id: 'lights', name: '줄전구', cost: 1500000, tags: { cust: 0.15 }, about: '반짝반짝. 손님이 15% 더 와요.', brings: 'snowman' },
    { id: 'radio', name: '라디오', cost: 5000000, tags: { price: 0.1 }, about: '노래가 흐르는 가게. 붕어빵 값을 10% 더 받아요.', brings: 'painter' },
    { id: 'awning', name: '새 천막', cost: 15000000, tags: { cust: 0.2 }, about: '멀리서도 보이는 큰 천막. 손님이 20% 더 와요.', brings: 'mania' },
    // ── 세트 아이템 (2026-12-09): fx = 작은 효과 (cust 손님·price 값·bake 굽기·patience 기다림·offline 비운 동안·tray 진열장 칸·tap 누르기·courage 용기) ──
    // 콩이의 인사 연습
    { id: 'greet', name: '인사 팻말', cost: 25000, fx: { cust: 0.04 }, about: '앞은 "어서 오세요", 뒤는 하트. 콩이가 자꾸 뒤집어 봐요.' },
    { id: 'wordbook', name: '말문 공책', cost: 80000, fx: { courage: 0.3 }, about: '첫 장엔 "어서오…", 응원받을 때마다 한 장씩 넘어가요. 용기가 30% 빨리 쌓여요.' },
    { id: 'mirror', name: '인사 거울', cost: 300000, fx: { price: 0.04 }, about: '콩이가 틈틈이 거울 보고 웃는 연습을 해요.' },
    { id: 'opensign', name: '영업 중 간판', cost: 1200000, fx: { offline: 0.05 }, about: '간판 아래 "영업 중" 판. 불빛이 하나씩 반짝여요.' },
    // 붕어빵 주방 도구
    { id: 'tongs', name: '너무 긴 집게', cost: 15000, fx: { bake: 0.04 }, about: '뜨거운 붕어빵을 멀리서 집어요. 너무 길어서 기둥에 기대 놨어요.' },
    { id: 'kettle', name: '반죽 주전자', cost: 50000, fx: { bake: 0.04 }, about: '주둥이가 뾰족한 주전자. 가끔 마지막 한 방울이 똑.' },
    { id: 'rack', name: '식힘 선반', cost: 200000, fx: { tray: 2 }, about: '갓 구운 붕어빵을 잠깐 올려 둬요. 김이 모락모락. 진열장 칸 +2' },
    { id: 'timer', name: '뒤집기 타이머', cost: 800000, fx: { bake: 0.06 }, about: '때가 되면 붕어 꼬리 바늘이 띵! 튀어나와요.' },
    { id: 'bags', name: '창문 봉투', cost: 3000000, fx: { price: 0.06 }, about: '봉투 창으로 붕어빵 얼굴이 보여요. 꼭 밖을 보게 돌려 담아요.' },
    // 가게 앞 풍경
    { id: 'paws', name: '대기 발자국', cost: 30000, fx: { patience: 0.2 }, about: '줄 설 자리에 붙인 발자국. 맨 앞만 고양이 발이에요.' },
    { id: 'bench', name: '두 칸 벤치', cost: 150000, fx: { cust: 0.05 }, about: '손님이 가끔 앉아서 먹고 가요.' },
    { id: 'fishlamp', name: '붕어 가로등', cost: 600000, fx: { cust: 0.06 }, about: '밤이면 길바닥에 붕어 모양 불빛이 떠요.' },
    { id: 'photo', name: '사진 찍는 붕어판', cost: 2500000, fx: { cust: 0.08 }, about: '얼굴을 쏙 내밀고 찰칵. 손님들이 줄 서서 찍어요.' },
    { id: 'lantern', name: '붕어 종이등', cost: 10000000, fx: { price: 0.08 }, about: '천막 끝에 붕어 모양 등을 줄줄이. 살랑살랑 흔들려요.' },
    // 고양이 쉼터 (방석·시식 접시·라디오와 같이)
    { id: 'yarn', name: '실타래', cost: 500000, fx: { tap: 0.25 }, about: '혼자 데굴데굴 굴러다니는 실타래.' },
    { id: 'groupphoto', name: '가게 식구 사진', cost: 30000000, fx: { price: 0.08 }, about: '고용한 고양이가 늘면 사진도 새로 찍어요.' },
    // 겨울 골목 (난로·줄전구·새 천막과 같이)
    { id: 'pot', name: '눈 맞은 화분', cost: 1000000, fx: { patience: 0.2 }, about: '잎에 눈이 소복이 쌓인 작은 화분.' },
    { id: 'snowman', name: '붕어 눈사람', cost: 80000000, fx: { cust: 0.1 }, about: '붕어빵 모자를 쓴 눈사람. 골목 아이들이 제일 좋아해요.' },
  ];
  // ── 꾸미기 세트: 차례대로 하나씩 열려요. 다음 것은 이름·값, 그 뒤는 실루엣. 다 모으면 세트 효과 ──
  // shop: 이 가게 단계부터 열려요 (2026-12-09: 값을 가게 단계에 묶기. 가게를 넓히면 새 세트가 열리는 게 성장 보상)
  // flag: 세트를 다 모으면 간판 아래 깃발 줄에 이 색 깃발이 하나 걸려요
  // tags (위 예전 7개): 화면에 보여 주는 효과 표시만 (실제 효과는 core.js에서 따로)
  D.DECOR_SETS = [
    { id: 'kongi', name: '콩이의 인사 연습', shop: 0, flag: '#f591ad', items: ['step', 'greet', 'wordbook', 'mirror', 'opensign'], fx: { price: 0.1 }, done: '콩이가 거울 없이도 웃어요. 붕어빵 값 +10%' },
    { id: 'kitchen', name: '붕어빵 주방 도구', shop: 0, flag: '#f2a03a', items: ['tongs', 'kettle', 'rack', 'timer', 'bags'], fx: { bake: 0.12 }, done: '장인의 주방 완성! 굽기 +12%' },
    { id: 'front', name: '가게 앞 풍경', shop: 1, flag: '#7cc576', items: ['paws', 'bench', 'fishlamp', 'photo', 'lantern'], fx: { cust: 0.12 }, done: '골목 명소가 됐어요! 손님 +12%' },
    { id: 'rest', name: '고양이 쉼터', shop: 2, flag: '#7fb0e8', items: ['cushion', 'plate', 'yarn', 'radio', 'groupphoto'], fx: { tap: 0.3 }, done: '고양이들이 신나서 틀을 더 세게 눌러요. 누를 때 붕어빵 +30%' },
    { id: 'winter', name: '겨울 골목', shop: 2, flag: '#e9eef5', items: ['stove', 'pot', 'lights', 'awning', 'snowman'], fx: { offline: 0.1 }, done: '눈 오는 골목에서 제일 따뜻한 가게. 비운 동안 수입 +10%' },
  ];
  // ── 조합: 둘 이상을 갖추면 숨은 효과가 터져요 (이야기책 "조합"에 ??? + 힌트) ──
  // need: look {업그레이드: 생김새 단계 이상}, hired [고양이], decor [꾸미기], menus [메뉴], cos [옷 입힌 것]
  D.COMBOS = [
    { id: 'tasting', name: '시식 대장', need: { hired: ['cheese'], decor: ['plate'] }, hint: '치즈 + 꾸미기 하나', about: '치즈가 손님에게 시식을 건네요. 손님이 15% 더 오고 더 오래 기다려요.' },
    { id: 'electric', name: '전기 구이', need: { look: { paw: 3, mold: 1 } }, hint: '번개 + 구리', about: '번개가 옆 틀로 튈 때 훨씬 더 구워져요.' },
    { id: 'halfhalf', name: '반반 붕어빵', need: { menus: ['cream', 'goguma'] }, hint: '메뉴 둘', about: '슈크림 반 고구마 반! 붕어빵 값을 10% 더 받아요.' },
    { id: 'bluefire', name: '푸른 장인', need: { look: { heat: 3 }, hired: ['latte'] }, hint: '푸른 불 + 반죽 장인', about: '라떼가 푸른 불을 다뤄요. 굽기가 20% 빨라져요.' },
    { id: 'lullaby', name: '자장가', need: { hired: ['mochi'], decor: ['cushion', 'radio'] }, hint: '졸린 고양이 + 꾸미기 둘', about: '라디오 자장가에 모찌가 잠든 채로도 반쯤 구워요.' },
    { id: 'concert', name: '골목 콘서트', need: { hired: ['nabi'], decor: ['lights'] }, hint: '노래쟁이 + 반짝이', about: '나비가 가끔 노래해요. 20초 동안 손님이 몰려와요.' },
    { id: 'goldfish', name: '황금 붕어빵', need: { look: { mold: 2, dough: 3 } }, hint: '황금 + 황금', about: '가끔 황금 붕어빵이 구워져요. 8배 값에 팔려요!' },
    { id: 'cozy', name: '포근한 콩이', need: { decor: ['stove'], cos: ['beanie'] }, hint: '따뜻한 것 + 콩이 옷', about: '털모자를 쓴 콩이가 난로 옆에서 꼬리를 살랑살랑. (기분만 좋아져요)' },
  ];
  // ── 가게 특기: 가게를 넓힐 때 셋 중 하나를 골라요 (같은 걸 또 고르면 겹쳐요) ──
  D.PERKS = [
    { id: 'cust', name: '소문난 가게', about: '손님이 8% 더 와요', icon: 'sign' },
    { id: 'price', name: '고급 반죽', about: '붕어빵 값을 7% 더 받아요', icon: 'whisk' },
    { id: 'bake', name: '불 조절 달인', about: '굽기가 8% 빨라요', icon: 'flame' },
    { id: 'paw', name: '말랑 손맛', about: '누를 때 붕어빵이 30% 더 구워져요', icon: 'paw' },
    { id: 'tip', name: '콩이 팬클럽', about: '콩이 손님이 10% 더 내요', icon: 'heart' },
    { id: 'gold', name: '반짝 행운', about: '황금 붕어빵이 더 자주 나와요 (조합을 찾으면)', icon: 'star' },
    { id: 'coupon', name: '단골 쿠폰', about: '손님 몰려오기 쿠폰 3장 바로', icon: 'ticket' },
  ];
  D.GOLDFISH = { chance: 0.04, mul: 8, perk: 0.03 };
  D.CONCERT = { every: [100, 160], sec: 20 };
  // 메뉴·꾸미기의 brings: 들여놓으면 그 손님이 자주 와요 (오는 몫 3배, 희귀 손님은 6배). 경찰관은 따로 없이 언젠가 와요
  D.LURE = { mul: 3, rareMul: 6 };

  // ── 손님 ─────────────────────────────
  // look: 뒷모습 그림 재료 (art.js), gift: 가끔 두고 가는 기념품
  D.CUSTOMERS = [
    { id: 'student', name: '학생', w: 10, look: { coat: '#3f6fb5', hair: '#2b2230', bag: '#f2c14e' }, gift: '형광펜', lines: ['시험 기간엔 붕어빵 힘으로 버틴대요.', '합격하면 친구들을 다 데려오겠대요.'] },
    { id: 'office', name: '회사원', w: 10, look: { coat: '#3b3f4f', hair: '#1f1a22', case: '#6b4a2e' }, gift: '넥타이핀', lines: ['야근하기 전에 꼭 들러요.', '부장님 몰래 두 개씩 먹는대요.'] },
    { id: 'grandma', name: '할머니', w: 9, buy: [3, 5], look: { coat: '#8a5a9e', hair: '#c9c4cf', bun: 1 }, gift: '털실 뭉치', lines: ['손주 준다며 늘 다섯 개씩 사 가요.', '옛날엔 붕어빵이 한 개 십 원이었대요.'] },
    { id: 'courier', name: '택배 기사', w: 8, look: { coat: '#6b4a2e', hair: '#2b2230', cap: '#8f6a3a', box: 1 }, gift: '뽁뽁이', lines: ['언 손을 녹이러 잠깐 들러요.', '치즈에게 몰래 빈 상자를 하나 주고 가요.'] },
    { id: 'univ', name: '대학생', w: 9, look: { coat: '#5c8a52', hair: '#5a3a28', hood: 1 }, gift: '동아리 전단지', lines: ['붕어빵은 꼬리부터 먹는 파래요.', '졸업하면 붕어빵 가게를 차릴 거래요.'] },
    { id: 'dog', name: '강아지 산책', w: 7, look: { coat: '#c9a97a', hair: '#3a2a20', dog: 1 }, gift: '강아지 간식', lines: ['강아지 이름은 보리예요.', '보리는 콩이만 보면 꼬리를 흔들어요.'] },
    { id: 'police', name: '경찰관', w: 6, look: { coat: '#2b3a5e', hair: '#1f1a22', cap: '#1f2a44', vest: 1 }, gift: '호루라기', lines: ['순찰을 돌다가 꼭 하나씩 사 가요.', '골목에 고양이 전단지를 붙인 아이를 안대요.'] },
    { id: 'rider', name: '배달 라이더', w: 7, look: { coat: '#2e2e36', helmet: '#d9504a' }, gift: '작은 핫팩', lines: ['신호를 기다리는 동안 한 입.', '오늘도 백 건 넘게 달렸대요.'] },
    { id: 'painter', name: '화가', w: 4, look: { coat: '#7a8a9e', hair: '#5a3a28', beret: '#c0392b', paint: 1 }, gift: '몽당 붓', lines: ['모찌를 자꾸 스케치해요.', '모찌 앞발이 왜 파란지 고개를 갸웃해요.'] },
    { id: 'chef', name: '요리사', w: 4, look: { coat: '#e9e6df', hair: '#2b2230', chef: 1 }, gift: '계량스푼', lines: ['반죽 냄새만 맡고도 비율을 맞혀요.', '치즈 수첩에 적힌 재료가 궁금하대요.'] },
    { id: 'mania', name: '붕어빵 마니아', w: 1.2, rare: 1, buy: [5, 5], look: { coat: '#b5543c', hair: '#2b2230', scarf: 1, sack: 1 }, gift: '황금 붕어빵 배지', lines: ['전국의 붕어빵을 다 먹어 봤대요.', '여기는 3등이래요. 1등이 되려면…?'] },
    { id: 'snowman', name: '눈사람', w: 0.5, rare: 1, night: 1, look: { snow: 1 }, gift: '당근 코', lines: ['눈 오는 밤에만 와요.', '돈 대신 반짝이는 눈송이를 내고 가요. 그래도 값은 맞아요.'] },
  ];
  // ── 고양이 요구 말풍선: 가끔 고용한 고양이 하나가 바라는 게 생겨요. 쓰다듬어 들어주면 보상 ──
  // 기다려도 실패는 없어요 (말풍선이 조용히 사라질 뿐). 보상 = 가게 8초치 수입 + 하트 + 고양이마다 다른 효과
  D.WANT = { every: [30, 50], life: 30, incomeSec: 8, hearts: 2, boostSec: 20 };
  D.WANTS = {
    kongi: { ask: '무서워…', done: '용기 뿜뿜!', fx: 'courage', courage: 3 },
    cheese: { ask: '배고파…', done: '배불러~ 꾹 참을게', fx: 'full' },
    mochi: { ask: '졸려…', done: '번쩍! 빨리 구울게', fx: 'bake', mul: 1.3 },
    nabi: { ask: '목이 칼칼…', done: '라라~ 손님 불러요', fx: 'cust', mul: 1.3 },
    danchu: { ask: '삐뚤빼뚤…', done: '반듯반듯! 꽉 채움', fx: 'tray' },
    latte: { ask: '반죽 맛 좀…', done: '완벽해. 빨리 구워', fx: 'bake', mul: 1.3 },
    kkamang: { ask: '…', done: '골골… 두 배!', fx: 'money2' },
    bori: { ask: '헉헉… 물…', done: '충전 완료! 달린다!', fx: 'cust', mul: 1.3 },
    hodu: { ask: '물감이… 똑 떨어졌네', done: '음… 좋네. 두 배로 받자', fx: 'money2' },
    byeol: { ask: '구름이 별을 가려…', done: '보인다. 빨리 굽자', fx: 'bake', mul: 1.3 },
  };

  // ── 뒷이야기: 이야기책에서 가게 돈으로 여는 짧은 장면 (고양이·손님). 하루 이야기는 돈으로 팔지 않아요 ──
  // need: 열 수 있는 조건 (cat: 고용한 고양이, cust: 한 번이라도 만난 손님), cost: 가게 돈
  D.SIDE = [
    { id: 'kongi', title: '콩이의 우산', need: { cat: 'kongi' }, lines: [
      { who: 'narr', text: '콩이는 가게 구석에 작은 노란 우산을 숨겨 둬요.' },
      { who: 'cheese', text: '그 우산, 왜 맨날 닦아? 비도 안 오는데.' },
      { who: 'kongi', text: '(그 비 오는 밤에… 하루가 씌워 준 우산이야.)', act: 'shy' },
      { who: 'kongi', text: '아, 아무것도 아니야! 그, 그냥 예뻐서…', act: 'fluster' },
      { who: 'narr', text: '콩이는 우산을 꼭 접어 다시 숨겼어요.', act: 'normal' },
    ] },
    { id: 'cheese', title: '치즈의 수첩', need: { cat: 'cheese' }, lines: [
      { who: 'narr', text: '치즈는 손님이 갈 때마다 수첩에 뭔가를 적어요.' },
      { who: 'kongi', text: '치, 치즈… 뭐 적는 거야?' },
      { who: 'cheese', text: '단골 이름이랑 좋아하는 맛. 할머니는 고구마, 학생은 초코.' },
      { who: 'cheese', text: '그리고 맨 뒷장엔… 내가 먹고 싶은 맛.' },
      { who: 'narr', text: '맨 뒷장엔 "치즈 붕어빵 (언젠가)"라고 적혀 있었어요.' },
    ] },
    { id: 'mochi', title: '모찌의 꿈', need: { cat: 'mochi' }, lines: [
      { who: 'narr', text: '모찌가 자면서 앞발을 꼼지락거려요.' },
      { who: 'mochi', text: '…음냐… 하늘색… 조금만 더…' },
      { who: 'cheese', text: '잠꼬대도 굽는 얘기가 아니네. 무슨 꿈이야?' },
      { who: 'mochi', text: '…비밀. 쿨.' },
      { who: 'narr', text: '모찌 앞발 끝이 오늘따라 조금 파래 보였어요.' },
    ] },
    { id: 'nabi', title: '나비의 노래', need: { cat: 'nabi' }, lines: [
      { who: 'narr', text: '나비는 예전에 지하철역 앞에서 노래했대요.' },
      { who: 'nabi', text: '아무도 안 들어 줬어. 다들 바빴거든.' },
      { who: 'nabi', text: '근데 여기선 내가 부르면 사람들이 와. 붕어빵 냄새 덕분이지만!' },
      { who: 'kongi', text: '나, 나는… 나비 노래 좋아해.', act: 'shy' },
      { who: 'nabi', text: '…그럼 오늘은 너만 들으라고 한 곡 더! 라라~', act: 'normal' },
    ] },
    { id: 'danchu', title: '단추의 자', need: { cat: 'danchu' }, lines: [
      { who: 'narr', text: '단추는 언제나 작은 나무 자를 들고 다녀요.' },
      { who: 'cheese', text: '붕어빵 간격까지 재는 건 좀 심하지 않아?' },
      { who: 'danchu', text: '정확히 1센티. 우리 할아버지 양복점의 규칙이야.' },
      { who: 'danchu', text: '가게는 문을 닫았지만… 이 자로 재면 할아버지가 옆에 있는 것 같아.' },
      { who: 'narr', text: '그날 진열장 붕어빵은 유난히 반듯했어요.' },
    ] },
    { id: 'latte', title: '라떼의 반죽', need: { cat: 'latte' }, lines: [
      { who: 'narr', text: '라떼는 반죽을 하루에 세 번 맛봐요.' },
      { who: 'latte', text: '물 조금, 설탕 한 꼬집. 날씨가 추우면 조금 더 오래 저어.' },
      { who: 'kongi', text: '그, 그걸 다 외워?' },
      { who: 'latte', text: '처음 붕어빵을 준 사람이 알려 준 비율이야. 잊으면 안 돼.' },
      { who: 'narr', text: '라떼는 그 사람이 누군지는 끝까지 말하지 않았어요.' },
    ] },
    // 생일에 못 맞췄을 때만 (21일째). 늦어진 날이 비지 않게, 하루 친구들이 오는 이유
    { id: 'after', title: '생일 다음 날', need: { cat: 'cheese' }, late: true, lines: [
      { who: 'narr', text: '생일 다음 날 아침, 리어카 앞에 아이들이 줄을 섰어요.', stage: { cust: { type: 'student' } } },
      { who: 'guest', text: '하루가 여기 붕어빵이 세상에서 제일 맛있댔어요!' },
      { who: 'cheese', text: '콩이야, 하루가 친구들을 몽땅 보냈나 봐.' },
      { who: 'kongi', text: '(하루는… 생일날에도 우리 가게 자랑을 했구나.)', act: 'shy' },
      { who: 'kongi', text: '(이번엔 꼭. 바구니에 리본까지 달아서.)', act: 'up' },
    ] },
    { id: 'kkamang', title: '까망의 봉투', need: { cat: 'kkamang' }, lines: [
      { who: 'narr', text: '까망은 말이 없어요. 대신 봉투를 접어요.' },
      { who: 'narr', text: '어느 날 콩이 앞에 작은 종이 고양이가 놓여 있었어요.' },
      { who: 'kongi', text: '이, 이거… 나야?', act: 'up' },
      { who: 'kkamang', text: '…' },
      { who: 'narr', text: '까망 꼬리가 아주 살짝 흔들렸어요.', act: 'normal' },
    ] },
    { id: 'grandma', title: '할머니의 다섯 개', need: { cust: 'grandma' }, lines: [
      { who: 'narr', text: '할머니는 늘 붕어빵을 다섯 개씩 사 가요.' },
      { who: 'guest', text: '손주가 셋, 며느리 하나, 그리고 하나는 영감 몫.' },
      { who: 'cheese', text: '할아버지도 붕어빵 좋아하세요?' },
      { who: 'guest', text: '하늘에서도 좋아할 거야. 젊을 땐 둘이 줄 서서 사 먹었거든.' },
      { who: 'narr', text: '그날 치즈는 봉투에 하나를 더 넣었어요.' },
    ] },
    { id: 'painter', title: '화가의 스케치북', need: { cust: 'painter' }, lines: [
      { who: 'narr', text: '화가는 붕어빵을 먹으며 스케치북을 펼쳐요.' },
      { who: 'guest', text: '이 하얀 고양이, 밤에 우리 화실 앞에서 본 것 같은데…' },
      { who: 'mochi', text: '…쿨. (모른 척)' },
      { who: 'guest', text: '그럴 리 없지. 고양이가 그림을 그릴 리가.' },
      { who: 'narr', text: '스케치북 귀퉁이에 파란 발자국이 하나 찍혀 있었어요.' },
    ] },
    { id: 'snowman', title: '눈사람의 눈송이', need: { cust: 'snowman' }, lines: [
      { who: 'narr', text: '눈 오는 밤, 눈사람 손님이 또 왔어요.' },
      { who: 'guest', text: '붕어빵… 따뜻한 거… 하나만…' },
      { who: 'kongi', text: '그, 그거 드시면 녹지 않아요…?', act: 'fluster' },
      { who: 'guest', text: '조금 녹아도 괜찮아. 이렇게 맛있는데.' },
      { who: 'narr', text: '눈사람은 반짝이는 눈송이를 두고, 조금 작아져서 돌아갔어요.', act: 'normal' },
    ] },
  ];
  D.GIFT_BONUS = 0.01; // 기념품 하나마다 붕어빵 값 +1%
  D.REGULAR_AT = 5; // 이만큼 오면 단골

  // ── 말하는 사람 ─────────────────────────
  D.SPEAKERS = {
    narr: { name: '' },
    haru: { name: '하루', color: '#f2a19b' },
    kongi: { name: '콩이', color: '#c7ccd6' },
    mochi: { name: '모찌', color: '#f4f1ea' },
    cheese: { name: '치즈', color: '#f2b26b' },
    nabi: { name: '나비', color: '#f5c08a' },
    danchu: { name: '단추', color: '#c9c4d2' },
    latte: { name: '라떼', color: '#e8cfa8' },
    kkamang: { name: '까망', color: '#b3abc2' },
    bori: { name: '보리', color: '#c8c09a' },
    hodu: { name: '호두', color: '#d9a070' },
    byeol: { name: '별이', color: '#a9bde0' },
    mom: { name: '하루 엄마', color: '#d9b8e8' },
    guest: { name: '손님', color: '#b8d4f0' },
  };

  // ── 이야기 ─────────────────────────────
  // 그림(panel)이 있는 장면은 story.js가 그려요. act: 장면 속 콩이 움직임
  // 처음 시작할 때는 짧은 프롤로그(6줄). 원래 긴 프롤로그는 이야기책에서 다시 보기로
  D.PROLOGUE_SHORT = [
    { panel: 'rain', who: 'narr', text: '비 오는 겨울밤, 떨던 아기 고양이를 한 아이가 안아 들었어요.' },
    { panel: 'home', who: 'haru', text: '이제 넌 콩이야. 우리 집 고양이.' },
    // 목표를 처음부터 (2026-12-10): 하루 입으로 듣는 소원 + 마지막 그림이 달력 동그라미 (가게 벽 달력과 같은 것)
    { panel: 'homeBike', who: 'haru', text: '빨간 자전거 생기면, 바구니에 너 태우고 달릴 거야!' },
    { panel: 'baby', who: 'narr', text: '그런데 아기 동생은 콩이 곁에만 오면 콜록콜록 기침을 했어요.' },
    { panel: 'leave', who: 'kongi', text: '(…나 때문이구나. 미안해, 하루야.)' },
    { panel: 'cart', who: 'narr', text: '콩이는 몰래 집을 나와, 골목 붕어빵 리어카에서 일하게 되었어요.' },
    { panel: 'cart', who: 'kongi', text: '(하루 생일까지 20일. 빨간 자전거, 내가 사 줄 거야.)' },
    { panel: 'calendar', who: 'narr', text: '콩이는 리어카 옆 달력, 하루 생일에 빨간 동그라미를 쳤어요.' },
    { panel: 'calendar', who: 'kongi', text: '(대신, 절대 들키지 않게.)' },
  ];
  D.PROLOGUE = [
    { panel: 'rain', who: 'narr', text: '비 오는 겨울밤, 골목에서 작은 고양이가 떨고 있었어요.' },
    { panel: 'rain', who: 'narr', text: '한 아이가 우산을 내려놓고 고양이를 꼭 안아 들었어요.' },
    { panel: 'home', who: 'haru', text: '이제 넌 콩이야. 우리 집 고양이.' },
    { panel: 'home', who: 'narr', text: '콩이는 태어나서 처음으로 따뜻한 밤을 보냈어요.' },
    { panel: 'homeBike', who: 'haru', text: '빨간 자전거 생기면, 바구니에 너 태우고 달릴 거야!' },
    { panel: 'baby', who: 'narr', text: '봄이 되자 하루에게 아기 동생이 생겼어요.' },
    { panel: 'baby', who: 'narr', text: '그런데 아기는 콩이 곁에만 오면 콜록콜록 기침을 했어요.' },
    { panel: 'baby', who: 'kongi', text: '(…나 때문이구나.)' },
    { panel: 'leave', who: 'narr', text: '어느 밤, 콩이는 아무도 모르게 문을 나섰어요.' },
    { panel: 'leave', who: 'kongi', text: '(미안해, 하루야. 들키면 넌 또 나를 데려가려 할 거야.)' },
    { panel: 'cart', who: 'narr', text: '다시 겨울. 콩이는 골목 붕어빵 리어카에서 일하게 되었어요.' },
    { panel: 'cart', who: 'kongi', text: '(하루 생일까지 20일. 빨간 자전거… 내가 번 돈으로 꼭 사 줄 거야.)' },
    { panel: 'calendar', who: 'narr', text: '콩이는 리어카 옆 달력, 하루 생일에 빨간 동그라미를 쳤어요.' },
    { panel: 'calendar', who: 'kongi', text: '(대신, 절대 들키지 않게.)' },
  ];

  // 고용 장면: 가게 장면 그대로 (stage: 이 장면에서만 쓰는 자리·손님)
  // 콩이는 손님 앞에선 얼굴이 빨개져 말을 더듬고, 하루 앞에서만 숨어요
  D.HIRE_SCENES = {
    // 치즈: 예전 "첫 장사 날". 혼자 주문대에서 얼어붙은 콩이를 치즈가 도와줘요
    cheese: [
      { who: 'narr', text: '오늘도 콩이 혼자 리어카를 지켜요.', act: 'normal', stage: { pos: { left: null, counter: 'kongi', right: null } } },
      { who: 'kongi', text: '(손님이 오면 눈을 보고, 웃으면서, 크게…)' },
      { who: 'kongi', text: '어서 오세요! 따끈따끈한 붕어빵 있어요!', act: 'up' },
      { who: 'narr', text: '그때, 손님이 리어카 앞에 섰어요.', act: 'normal', stage: { cust: { type: 'student' } } },
      { who: 'kongi', text: '어, 어, 어서… 오…', act: 'fluster', stage: { cust: { type: 'student', order: true } } },
      { who: 'kongi', text: '(얼굴이 화끈화끈… 연습한 말이 하나도 생각 안 나.)' },
      { who: 'guest', text: '저기… 팥 붕어빵 두 개 주세요.' },
      { who: 'cheese', text: '두 개요! 금방 드릴게요~', act: 'shy', stage: { pos: { left: 'kongi', counter: 'cheese', right: null } } },
      { who: 'kongi', text: '누, 누구…세요?', act: 'peek' },
      { who: 'cheese', text: '치즈. 오늘부터 여기 알바야. 붕어빵 하나만 주면 돼.' },
      { who: 'cheese', text: '주문은 내가 받을게. 넌 굽는 것부터 해. 천천히 하면 돼.' },
      { who: 'kongi', text: '(…고마워, 치즈. 다음엔 꼭 내가 말할 거야.)', act: 'normal', stage: { cust: { type: 'student', order: false, tx: -30 } } },
      { who: 'narr', text: '이제 치즈가 주문을 받고, 콩이는 굽기만 해요. 붕어빵이 훨씬 빨리 나와요!' },
    ],
    // 모찌: 처음 왔을 때부터 졸고 있어요
    mochi: [
      { who: 'narr', text: '리어카 옆 빈 상자에서 하얀 고양이가 자고 있었어요.', act: 'normal', stage: { pos: { left: 'kongi', counter: 'cheese', right: 'mochi' }, mochiSleep: true } },
      { who: 'kongi', text: '(어서 오세요… 어서 오세요… 연습, 연습.)', act: 'shy' },
      { who: 'mochi', text: '음냐… 그 인사… 오늘만 백 번째야… 쿨.' },
      { who: 'cheese', text: '얘는 모찌. 손은 제일 빠른데, 반은 자.' },
      { who: 'mochi', text: '…굽는 건… 자면서도 할 수 있어…', act: 'normal' },
      { who: 'narr', text: '모찌가 눈을 반쯤 뜨더니, 붕어빵 틀을 휙휙 뒤집었어요.', stage: { mochiSleep: false } },
      { who: 'kongi', text: '(우와… 엄청 빠르다.)', act: 'up' },
      { who: 'mochi', text: '…다 했다. 쿨.', act: 'normal', stage: { mochiSleep: true } },
      { who: 'narr', text: '모찌는 손이 제일 빠르지만 자꾸 졸아요. 졸면 톡 쓰다듬어 깨워 주세요.' },
    ],
    // ── 새 알바 고용 장면 (성격표·컷 설계: docs/cats.md) ──
    // 처음엔 세 고양이 자리를 고정(pos)해서 일자리 고양이를 숨기고, 새 고양이는 배우(actors)로 걸어 들어와요.
    // 마지막 줄에서 pos: null + 배우 퇴장 → 새 고양이가 가게 일자리에 앉아 있어요. 길 위 배우: y 119.5, sc 0.72
    // 나비: 골목 건너편 길거리 가수. 관객이 붕어빵 줄로 넘어가자 아예 넘어와요
    nabi: [
      { who: 'narr', text: '골목 건너편에서 노랫소리가 들려와요.', act: 'normal', stage: { pos: { left: 'kongi', counter: 'cheese', right: 'mochi' }, actors: { nabi: { x: 175, tx: 140, y: 119.5, legs: 1, eyes: 'happy', sing: true } }, cust: { type: 'student', tx: 118 } } },
      { who: 'nabi', text: '추운 날엔~ 따끈한 게 최고~ ♪ 근데 나는~ 팔 게 없네~ ♪' },
      { who: 'narr', text: '노래를 듣던 사람이 붕어빵 냄새를 따라 리어카 앞으로 갔어요.', stage: { cust: { type: 'student', tx: 80 }, actors: { nabi: { sing: false, eyes: 'wide', mark: '?' } } } },
      { who: 'nabi', text: '…어? 내 관객이 저쪽으로 가잖아?' },
      { who: 'cheese', text: '노래 잘하네. 근데 거기서 부르면 손님이 다 우리 쪽으로 오던데?', stage: { actors: { nabi: { tx: 112, mark: null, eyes: null } } } },
      { who: 'nabi', text: '그럼~ 여기서 부르면~ 더 많이 오겠네~ ♪', stage: { actors: { nabi: { eyes: 'happy', sing: true } } } },
      { who: 'narr', text: '그날부터 나비는 리어카 옆 상자를 무대로 삼았어요.', stage: { pos: null, actors: { nabi: null }, cust: { type: 'student', tx: -30 } } },
      { who: 'kongi', text: '(나도… 저렇게 크게 "어서 오세요" 해 보고 싶다.)', act: 'shy' },
    ],
    // 단추: 이미 몰래 일하고 있었는데 아무도 몰랐어요. 끝까지 무표정
    danchu: [
      { who: 'narr', text: '요즘 아침마다 진열장 붕어빵이 자로 잰 듯 줄 서 있었어요.', act: 'normal', stage: { pos: { left: 'kongi', counter: 'cheese', right: 'mochi' }, actors: { danchu: { x: 66, y: 119.5, legs: 1, prop: 'ruler' } } } },
      { who: 'cheese', text: '콩이, 너야? 이렇게 반듯하게 놓은 거.' },
      { who: 'kongi', text: '아, 아니… 치즈가 한 거 아니었어?', act: 'fluster' },
      { who: 'narr', text: '진열장 앞에서 턱시도 고양이가 자를 대고 있었어요. 아까부터 계속.', act: 'normal' },
      { who: 'kongi', text: '(어, 언제부터…?)', act: 'peek', stage: { actors: { danchu: { tx: 74 } } } },
      { who: 'narr', text: '단추는 대답하기 전에 붕어빵 하나를 1센티 옮겼어요.' },
      { who: 'danchu', text: '지난주 화요일. 오전 6시 12분.' },
      { who: 'cheese', text: '…돈도 안 받고?' },
      { who: 'danchu', text: '삐뚤어진 건 두고 못 본다. 그래서 오늘은 이름표를 받으러 왔다.', stage: { actors: { danchu: { prop: null } } } },
      { who: 'narr', text: '단추는 이름표를 받자마자 1센티 위로 고쳐 달았어요.', act: 'normal', stage: { pos: null, actors: { danchu: null } } },
    ],
    // 라떼: 반죽 공방에 갈 밀가루를 잘못 배달. 냄새를 맡고는 못 떠나요
    latte: [
      { who: 'narr', text: '밀가루 포대를 멘 샴 고양이가 리어카 앞에 섰어요.', act: 'normal', stage: { pos: { left: 'kongi', counter: 'cheese', right: 'mochi' }, actors: { latte: { x: 175, tx: 100, y: 119.5, legs: 1, prop: 'flour' } } } },
      { who: 'latte', text: '반죽 공방에 밀가루 배달. …여긴 붕어빵 가게군. 주소를 잘못 봤어.' },
      { who: 'narr', text: '돌아서던 라떼가 멈췄어요. 코끝이 반죽 그릇 쪽을 향해 있었어요.', stage: { actors: { latte: { tx: 130, mark: '…' } } } },
      { who: 'latte', text: '물이 많아. 설탕은 한 꼬집 모자라고.', stage: { actors: { latte: { tx: 34, mark: null, eyes: 'blink' } } } },
      { who: 'narr', text: '라떼는 허락도 받기 전에 반죽을 딱 세 번 저었어요.', stage: { actors: { latte: { eyes: null } } } },
      { who: 'mochi', text: '…세 번 젓고… 눈도 한 번 안 감았어… 무서워… 쿨.' },
      { who: 'latte', text: '이 반죽을 두고는 못 가. 밀가루 값은 여기서 일해서 갚지.' },
      { who: 'narr', text: '그 밀가루 배달은 다음 날 다른 고양이가 대신 갔대요.', stage: { pos: null, actors: { latte: null } } },
    ],
    // 까망: 봉투 상자 속에 숨어 있던 고양이. 콩이가 처음으로 먼저 손을 내밀어요. 까망은 끝까지 말 대신 물건으로 대답
    kkamang: [
      { who: 'narr', text: '빈 봉투 상자가 자꾸 꿈틀거렸어요.', act: 'normal', stage: { pos: { left: 'kongi', counter: 'cheese', right: 'mochi' }, actors: { kkamang: { x: 114, y: 121, prop: 'box', shake: true, eyes: 'tight' } } } },
      { who: 'kongi', text: '(누, 누가 있어…?)', act: 'peek' },
      { who: 'narr', text: '상자 안에서 까만 고양이가 봉투를 접고 있었어요. 백 장쯤.', stage: { actors: { kkamang: { shake: false, eyes: 'wide' } } } },
      { who: 'kkamang', text: '…' },
      { who: 'kongi', text: '나, 나도 무서우면 숨어. 거기… 계속 있어도 돼.', act: 'shy' },
      { who: 'narr', text: '까망은 대답 대신 봉투 세 장을 가지런히 펴 놓았어요.', act: 'normal', stage: { actors: { kkamang: { eyes: null, prop0: 'envelopes' } } } },
      { who: 'narr', text: '맨 위 봉투엔 작게 "응"이라고 적혀 있었어요.', act: 'up', stage: { pos: null, actors: { kkamang: null } } },
    ],
    // 보리: 쌩 지나갔다가 뒷걸음질로 돌아오는 배달꾼. 멈추면 제자리에서 통통
    bori: [
      { who: 'narr', text: '무언가가 리어카 앞을 쌩 지나갔어요.', act: 'normal', stage: { pos: { left: 'kongi', counter: 'cheese', right: 'mochi' }, actors: { bori: { x: -20, tx: 185, y: 119.5, legs: 1, spd: 140, prop: 'bag' } } } },
      { who: 'narr', text: '…그리고 뒷걸음질로 돌아왔어요.', stage: { actors: { bori: { tx: 96, spd: 35, mark: '!' } } } },
      { who: 'bori', text: '헉, 헉… 방금… 붕어빵 냄새 맞죠?', stage: { actors: { bori: { mark: null, hop: true } } } },
      { who: 'cheese', text: '맞는데… 어디 가던 길이야?' },
      { who: 'bori', text: '골목 끝 할머니네요! 할머니가 "붕어빵 사 와" 하셨어요. 그래서 왔어요!', stage: { actors: { bori: { eyes: 'happy' } } } },
      { who: 'narr', text: '보리 가방엔 골목 사람들 쪽지가 가득했어요. "붕어빵 갖다 주세요" "추워서 못 나가요"', stage: { actors: { bori: { eyes: null, hop: false } } } },
      { who: 'bori', text: '가게 문이 닫혀 있어도 붕어빵은 제가 달릴게요! 헉, 헉.', stage: { pos: null, actors: { bori: null } } },
    ],
    // 호두: 붕어빵을 사더니 먹지 않고 얼굴을 그려서 돌려주는 손님. 늘 느긋한 눈웃음
    hodu: [
      { who: 'narr', text: '느릿느릿 걸어온 갈색 고양이 손님이 붕어빵 하나를 샀어요.', act: 'normal', stage: { pos: { left: 'kongi', counter: 'cheese', right: 'mochi' }, actors: { hodu: { x: 175, tx: 82, y: 119.5, legs: 1, spd: 22, eyes: 'happy' } } } },
      { who: 'hodu', text: '음… 하나 주세요. 천천히요.', stage: { actors: { hodu: { prop: 'bread' } } } },
      { who: 'narr', text: '손님은 붕어빵을 먹지 않고 초코를 찍어 뭔가를 그렸어요.', stage: { actors: { hodu: { prop: 'brush', eyes: null } } } },
      { who: 'kongi', text: '(머, 먹는 게 아니었어…?)', act: 'peek' },
      { who: 'hodu', text: '음… 좋네. 웃는 얼굴. 돌려줄게요.', act: 'normal', stage: { actors: { hodu: { prop: 'facebread', eyes: 'happy' } } } },
      { who: 'cheese', text: '…이거 진열장에 뒀더니 다들 이것만 달래.' },
      { who: 'hodu', text: '그럼 전부 그릴게요. 천천히. 콩이 얼굴도.' },
      { who: 'kongi', text: '(내, 내 얼굴은 빼 줘…)', act: 'fluster', stage: { pos: null, actors: { hodu: null } } },
    ],
    // 별이: 우주정거장 창밖에서 천천히 내려오는 관찰자. 다 보고 있었어요
    byeol: [
      { who: 'narr', text: '창밖에서 은빛 고양이가 천천히 내려왔어요. 망원경을 든 채로.', act: 'normal', stage: { pos: { left: 'kongi', counter: 'cheese', right: 'mochi' }, actors: { byeol: { x: 84, y: 50, ty: 108, spd: 16, float: true, sparkle: true, prop: 'telescope' } } } },
      { who: 'kongi', text: '(우, 우주에서… 고양이가…?)', act: 'peek' },
      { who: 'byeol', text: '…봤어.', stage: { actors: { byeol: { sparkle: false } } } },
      { who: 'cheese', text: '뭘?' },
      { who: 'byeol', text: '망원경으로. 지구에서 제일 맛있는 냄새가 나는 가게.' },
      { who: 'byeol', text: '…그리고 콩이가 처음으로 "어서 오세요"를 끝까지 말한 날.', stage: { actors: { byeol: { eyes: 'blink' } } } },
      { who: 'kongi', text: '(그, 그것까지 봤어…?!)', act: 'fluster', stage: { actors: { byeol: { eyes: null } } } },
      { who: 'narr', text: '별이는 그날부터 창가에서 하늘을 봐요. 가끔은 콩이도 같이요.', act: 'normal', stage: { pos: null, actors: { byeol: null } } },
    ],
  };

  // 콩이가 주문대에서 손님을 맞을 때 하는 말 (용기 단계별)
  D.KONGI_HELLO = [
    ['어, 어서… 오…', '저, 저기… 몇, 몇 개…', '(얼굴이 화끈화끈…)', '(눈, 눈을 못 마주치겠어…)', '어, 어, 어서 오세요…!', '(연습한 대로… 연습한 대로…)'],
    ['어서 오세요…', '몇 개… 드릴까요…?', '(조금 덜 떨린다.)', '따, 따끈해요…'],
    ['어서 오세요!', '또 오셨네요!', '오늘도 두 개 맞으시죠?'],
    ['어서 오세요! 따끈따끈해요!', '오늘도 와 주셨네요!', '추우니까 하나 더 넣었어요!'],
  ];

  // 하루가 찾아오는 날. wait: 지난 방문 뒤 기다리는 시간(초), req: 필요한 조건, hint: 조건이 안 됐을 때 보여 줄 말
  // ── 20일 이야기 (2026-12-09): 하루에 새 장면 하나. 하루 방문과 뒷이야기를 번갈아, 20일째가 「생일 소원」 → 빨간 자전거
  // n번째 칸 = n일째에 열려요 (첫날이 1일째, 날은 한국 새벽 DAY_START_H시에 바뀜). 못 들어온 날 것은 밀려 있다가 들어오면 이어서 봐요
  D.DAY_START_H = 5;
  D.SCHEDULE = ['v1', 'side:kongi', 'v2', 'side:cheese', 'v3', 'side:mochi', 'v4', 'side:grandma', 'v5', 'side:nabi', 'v6', 'side:danchu', 'v7', 'side:painter', 'v8', 'side:latte', 'v9', 'side:snowman', 'side:kkamang', 'v10', 'side:after'];
  // 21일째 'side:after'는 생일에 자전거를 못 맞춘 사람만 봐요 (late: true)
  D.VISITS = [
    {
      id: 'v1', title: '빨간 모자', wait: 60, req: { hired: 'cheese' }, order: { menu: 'pat', n: 2 },
      hint: '가게에 일손이 생기면 하루가 찾아와요. (치즈를 고용해 보세요)',
      lines: [
        { who: 'narr', text: '빨간 모자를 쓴 아이가 리어카 앞에 섰어요.' },
        { who: 'kongi', text: '(…하루다!)', act: 'hide' },
        { who: 'haru', text: '와, 고양이들이 붕어빵을 구워!' },
        { who: 'cheese', text: '어서 와, 꼬마 손님. 뭐 줄까?' },
        { who: 'haru', text: '팥 붕어빵 두 개요! 하나는 동생 거예요.' },
        { who: 'haru', text: '곧 제 생일인데, 빨간 자전거는 올해 안 된대요. 동생 병원비가 많이 들었대요.' },
        { who: 'kongi', text: '(동생이 아팠구나… 자전거는 내가 사 줄게. 꼭.)' },
        { who: 'narr', text: '하루는 붕어빵 봉투를 품에 안고 골목으로 뛰어갔어요.' },
      ],
      after: 'tipCounter',
    },
    {
      id: 'v2', title: '회색 고양이', wait: 90, req: { hired: 'mochi' }, order: { menu: 'pat', n: 1 },
      hint: '모찌를 고용하면 하루가 다시 와요.',
      lines: [
        { who: 'narr', text: '하루가 또 왔어요.' },
        { who: 'kongi', text: '(왜 하필 여기로…)', act: 'hide' },
        { who: 'haru', text: '어? 아까 회색 고양이도 있었는데. 어디 갔지?' },
        { who: 'mochi', text: '음냐… 회색…? 몰라… 쿨.' },
        { who: 'haru', text: '우리 콩이도 회색이었는데.' },
        { who: 'narr', text: '하루는 리어카 밑을 한참 들여다보다 돌아갔어요.' },
      ],
    },
    {
      id: 'v3', title: '슈크림 두 개', wait: 120, req: { menu: 'cream' }, order: { menu: 'cream', n: 2 },
      hint: '하루가 좋아할 만한 메뉴가 있을까요? (메뉴에서 슈크림을 열어 보세요)',
      lines: [
        { who: 'haru', text: '슈크림 붕어빵 생겼어요? 그거 두 개 주세요!' },
        { who: 'haru', text: '동생이 슈크림만 먹어요. 이제 기침도 안 해요.' },
        { who: 'kongi', text: '(다행이다. 정말 다행이다.)', act: 'peek' },
        { who: 'cheese', text: '단골 되겠네. 이름이 뭐야?' },
        { who: 'haru', text: '하루요! 매일 올게요!' },
      ],
      letter: 'l1',
    },
    {
      id: 'v4', title: '분홍 귀', wait: 120, req: { stage: 1, parts: 1 },
      hint: '떨리는 콩이 + 자전거 바퀴. 콩이가 "해 볼래…!" 하면 콩이를 우다다 눌러 주세요.',
      lines: [
        { who: 'narr', text: '오늘은 콩이가 숨지 않고 살짝 고개를 내밀었어요.', act: 'peek' },
        { who: 'haru', text: '…어? 너.' },
        { who: 'kongi', text: '(들켰나?)', act: 'hide' },
        { who: 'haru', text: '너 우리 콩이랑 귀가 똑같다. 콩이도 귀 끝이 분홍색이었거든.' },
        { who: 'haru', text: '콩이가 갑자기 없어졌어. 내가 뭘 잘못했나 봐.' },
        { who: 'kongi', text: '(아니야. 네 잘못이 아니야…)' },
        { who: 'narr', text: '콩이는 끝내 아무 말도 하지 못했어요.' },
      ],
    },
    {
      id: 'v5', title: '고양이를 찾습니다', wait: 120, req: { shop: 1 }, // 예전엔 4시간 대기 (이제 날짜로)
      hint: '포장마차로 넓히면, 몇 시간 뒤 골목에 무언가가 붙어요.',
      lines: [
        { panel: 'poster', who: 'narr', text: '다음 날, 골목 전봇대마다 종이가 붙었어요.' },
        { panel: 'poster', who: 'narr', text: '「고양이를 찾습니다. 회색 줄무늬, 이름은 콩이. 귀 끝이 분홍색이에요.」' },
        { who: 'haru', text: '혹시 이 고양이 본 적 있어요?' },
        { who: 'cheese', text: '음… 글쎄다.' },
        { who: 'narr', text: '치즈가 슬쩍 콩이 쪽을 쳐다봤어요.' },
        { who: 'kongi', text: '(미안해, 하루야.)', act: 'hide' },
      ],
    },
    {
      id: 'v6', title: '늘 먹던 걸로', wait: 120, req: { stage: 2 }, order: { menu: 'cream', n: 2 },
      hint: '얼어붙은 콩이를 응원해 주세요. 응원이 쌓이면 콩이가 혼자 주문을 받는 날이 와요.',
      lines: [
        { who: 'narr', text: '하루가 왔는데, 모찌도 치즈도 바빠 보였어요.' },
        { who: 'kongi', text: '(…내가 해야 해.)', act: 'peek' },
        { who: 'kongi', text: '느, 늘 먹던 걸로…?', act: 'up' },
        { who: 'haru', text: '어떻게 알았어요? 슈크림 두 개!' },
        { who: 'haru', text: '근데 목소리가… 어디서 들어 본 것 같은데.' },
        { who: 'kongi', text: '(심장이 터질 것 같아.)', act: 'hide' },
      ],
      letter: 'l2',
    },
    {
      id: 'v7', title: '빨간 자전거', wait: 120, req: { shop: 2 },
      hint: '작은 가게로 넓히면 하루가 다시 와요.',
      lines: [
        { who: 'haru', text: '오늘 자전거 가게 앞을 지나왔어요. 빨간 자전거가 아직 있었어요.' },
        { who: 'haru', text: '유리창에 코를 대고 한참 봤어요. 이제 생일까지 일주일이에요.' },
        { who: 'kongi', text: '(일주일… 조금만 기다려, 하루야.)', act: 'peek' },
        { who: 'narr', text: '그날부터 콩이는 손님 한 명 한 명에게 더 힘을 냈어요. (콩이가 받은 손님이 값을 10% 더 내요)' },
      ],
      letter: 'l4',
    },
    {
      id: 'v8', title: '함박눈', wait: 120, // 부품 조건은 뺐어요 (2026-12-10: 생일 마감. 이야기는 날짜대로, 자전거는 따라잡기)
      hint: '하룻밤 자고 나면 함박눈이 와요.',
      lines: [
        { who: 'narr', text: '함박눈이 내리는 날, 하루가 리어카 옆에 쪼그려 앉아 있었어요.' },
        { who: 'haru', text: '집에 들어가기 싫어요. 아기가 울면 엄마가 바빠서…' },
        { who: 'cheese', text: '춥다, 꼬마야. 이거 먹어. 공짜야.' },
        { who: 'kongi', text: '(치즈… 고마워.)', act: 'peek' },
        { who: 'haru', text: '여기 오면 우리 집 같아요. 콩이가 있던 때처럼.' },
      ],
      letter: 'l3',
    },
    {
      id: 'v9', title: '난로 앞에서', wait: 120, req: { decor: 'stove', shop: 3 }, order: { menu: 'goguma', n: 1 },
      hint: '하루가 추워 보여요. 꾸미기에서 작은 난로를 들여 볼까요?',
      lines: [
        { who: 'haru', text: '와, 난로다! 손 녹여도 돼요?' },
        { who: 'mochi', text: '…따뜻해… 쿨…' },
        { who: 'haru', text: '회색 고양이야, 너도 이리 와. 안 잡아먹어.' },
        { who: 'kongi', text: '(…조금만. 아주 조금만.)', act: 'up' },
        { who: 'narr', text: '그날 콩이는 처음으로 하루 옆에서 손을 녹였어요.' },
      ],
    },
    {
      id: 'v10', title: '생일 소원', wait: 120, // 생일은 무슨 일이 있어도 20일째 (2026-12-10). 자전거가 다 됐으면 그날 엔딩, 아니면 「늦은 생일 선물」
      hint: '하루 생일이에요.',
      lines: [
        { who: 'haru', text: '오늘 내 생일이에요!' },
        { who: 'haru', text: '소원은… 콩이가 돌아오는 거. 자전거는 그다음이에요.' },
        { who: 'kongi', text: '(…)', act: 'peek' },
      ],
      // 자전거가 다 됐으면 (그날 밤 엔딩으로)
      ready: [
        { who: 'narr', text: '그날 밤, 콩이는 리어카 뒤에 덮어 둔 천을 걷었어요. 빨간 자전거가 반짝였어요.' },
      ],
      // 아직이면: 늦은 생일 선물 (하루 친구들이 붕어빵을 사러 와요 = G.lateMul)
      late: [
        { who: 'narr', text: '콩이는 그날 밤, 천 밑의 덜 된 자전거를 오래오래 쳐다봤어요.' },
        { who: 'kongi', text: '(못 맞췄어… 미안해, 하루야. 조금만 더 기다려 줘.)' },
        { who: 'cheese', text: '늦은 선물이 더 기억에 남는대. 마저 만들자.' },
      ],
    },
  ];
  // 콩이 일기: 가게를 비웠다 돌아오면 창 맨 위에 한 줄. [본 하루 방문 수]번째 줄 묶음에서 날마다 하나씩 (2026-12-09)
  D.DIARY = [
    ['오늘도 "어서 오세요"를 연습했다. 소리는 안 나왔다.', '붕어빵 냄새를 맡으면 하루 생각이 난다. 잘 지낼까.', '치즈가 손님은 안 무섭대. 치즈는 아무것도 안 무서운 것 같다.'],
    ['하루가 왔다. 동생 거라며 두 개를 샀다. 리어카 밑에서 다 들었다.', '빨간 모자를 보면 아직도 숨이 막힌다. 그래도… 반가웠다.'],
    ['하루가 회색 고양이를 찾았다. 나는 숨어 있었다. …미안해.', '모찌는 오늘도 졸았다. 모찌가 졸면 내가 굽는다. 조금 뿌듯했다.'],
    ['동생이 이제 기침을 안 한대. 그 말을 오늘 열 번쯤 떠올렸다.', '하루가 매일 온대. 무섭다. 그리고 기다려진다.'],
    ['하루가 자기 잘못이래. 아니야. 그 말을 못 해서 밤새 귀가 뜨거웠다.', '귀 끝이 분홍색인 게 처음으로 미웠다.'],
    ['전봇대마다 내 얼굴이 붙어 있다. 사진 속 나는 하루 품에서 웃고 있었다.', '치즈가 아무 말도 안 했다. 고마웠다.'],
    ['하루에게 처음 말을 했다. "늘 먹던 걸로." 다섯 글자.', '목소리를 들켰을까. 하루가 웃었으니까 괜찮아.'],
    ['빨간 자전거. 바퀴부터 하나씩. 내가 사 줄 거다.', '손님 한 명, 붕어빵 하나. 그게 다 자전거가 된다.'],
    ['하루가 여기가 집 같대. 나도 그래.', '함박눈이 왔다. 치즈가 준 붕어빵은 원래 치즈 몫이었다.'],
    ['하루 옆에서 손을 녹였다. 따뜻했다. 난로보다 하루가.', '모찌가 난로 앞에서 코를 골았다. 하루가 따라 웃었다.'],
    ['생일에 못 맞췄다. 하루는 웃었다. 그래서 더 미안했다.', '하루 친구들이 우르르 왔다. 하루가 우리 가게 자랑을 했대.', '하루의 소원은 내가 돌아오는 거래. 자전거를 보다가 잠들었다.'],
  ];
  D.DIARY_END = ['하루가 자전거를 타고 골목을 돌았다. 벨 소리가 아직 귀에 남아 있다.', '하루가 오늘도 붕어빵을 사 갔다. 이제는 숨지 않는다. 가끔만.'];
  // 하루를 직접 맞이하기: 하루가 골목 끝에 보이면 콩이가 어떻게 할지 골라요. 실패는 없어요
  D.HARU_COME = {
    ask: '빨간 모자… 하루가 골목 끝에서 다가와요! 콩이는 어떻게 할까요?',
    choices: [
      { id: 'hide', text: '리어카 밑에 숨기', sub: '안전해요' },
      { id: 'swap', text: '다른 고양이와 자리 바꾸기', sub: '주문대를 맡겨요' },
      { id: 'peek', text: '고개를 살짝 내밀기', sub: '용기! 이야기가 한 칸 더' },
    ],
    hide: [{ who: 'narr', text: '콩이는 리어카 밑으로 쏙 숨었어요. 여기선 안 보여요.', act: 'hide' }],
    swap: [{ who: 'narr', text: '콩이는 얼른 {cat}{와} 자리를 바꿨어요. 주문은 {cat}{가} 받아 줄 거예요.', act: 'shy' }],
    peek: [{ who: 'kongi', text: '(…도망만 다닐 순 없어. 살짝만, 아주 살짝만.)', act: 'peek' }],
    // 고개를 내밀었을 때: 들킬 뻔한 장면 (방문 이야기 앞에)
    near: [
      { who: 'haru', text: '어? 방금 리어카 뒤에서 뭐가 빼꼼…', act: 'peek' },
      { who: 'kongi', text: '(히익!)', act: 'hide' },
      { who: 'cheese', text: '바람에 천막이 펄럭였나 봐. 자, 뭐 줄까?' },
      { who: 'narr', text: '들킬 뻔했지만, 콩이 마음이 조금 단단해졌어요. (용기 +5 · 다음 하루 이야기는 기다리지 않아도 돼요)' },
    ],
    peekCourage: 5,
  };
  // 하루의 주문을 골라 건네기: 맞히면 하트 3개 + 가게 3분치, 틀려도 하루는 웃으며 받아 가요 (가게 1분치)
  D.HARU_ORDER = { rightMin: 3, wrongMin: 1, hearts: 3 };
  D.CALL_HARU = { sec: 3600, perVisit: 3 }; // 광고 보고 하루 빨리 부르기: 한 번에 1시간, 방문마다 3번까지

  // 자전거 부품을 다 모아 선물하면: 1장 끝
  // 늦었으면 앞 두 줄을 이걸로 (2026-12-10 생일 마감)
  D.FINALE_LATE = [
    { panel: 'door', who: 'narr', text: '생일이 지나고 며칠 뒤, 늦은 밤. 콩이는 빨간 자전거를 끌고 하루네 집 앞에 섰어요.' },
    { panel: 'door', who: 'kongi', text: '(늦었지만… 생일 축하해, 하루야.)' },
  ];
  // 생일날 맞췄으면 끝에 한 장면 더
  D.FINALE_ONTIME = { panel: 'hug', who: 'narr', text: '그날 밤, 하루는 생일 케이크 촛불을 끄면서 소원을 하나 더 빌었대요.' };
  D.FINALE = [
    { panel: 'door', who: 'narr', text: '늦은 밤, 콩이는 빨간 자전거를 끌고 하루네 집 앞에 섰어요.' },
    { panel: 'door', who: 'kongi', text: '(생일 축하해, 하루야.)' },
    { panel: 'door', who: 'narr', text: '자전거를 세워 두고 돌아서는데, 문이 열렸어요.' },
    { panel: 'door', who: 'haru', text: '…콩아?' },
    { panel: 'hug', who: 'haru', text: '콩아! 콩이 맞지? 어디 갔었어!' },
    { panel: 'hug', who: 'kongi', text: '미안해. 나 때문에 아기가 아팠잖아.' },
    { panel: 'mom', who: 'mom', text: '…그래서 혼자 떠났구나.' },
    { panel: 'mom', who: 'mom', text: '같이 살 수는 없지만, 하루가 가게에는 매일 가도 돼.' },
    { panel: 'mom', who: 'haru', text: '매일 갈게! 약속!' },
    { panel: 'hug', who: 'kongi', text: '…고마워. 하루야, 정말 고마워.' },
    { panel: 'end', who: 'narr', text: '1장 · 겨울, 끝.' },
  ];

  // 고비 장면: 콩이가 결심한 뒤 가게를 비웠다 돌아오면
  D.CRISIS = [
    { who: 'narr', text: '가게를 잠시 비운 사이, 모찌도 치즈도 꾸벅꾸벅 졸고 있었어요.' },
    { who: 'narr', text: '주문대 앞에는 손님이 서 있었고요.' },
    { who: 'kongi', text: '(…아무도 없어. 내가 해야 해.)', act: 'peek' },
    { who: 'kongi', text: '어, 어서 오세요… 몇 개 드릴까요?', act: 'up' },
    { who: 'narr', text: '콩이가 처음으로, 혼자서 주문을 받았어요.' },
    { who: 'narr', text: '새 재주: 단골 기억하기. 다섯 번 넘게 온 손님은 하나씩 더 사 가고, 웃돈도 얹어 줘요.' },
  ];

  // 1장이 끝난 뒤 하루가 놀러 올 때 하는 말
  D.HARU_DAILY = [
    '콩아, 오늘 학교에서 고양이 그림 그렸어!',
    '자전거 타고 왔어! 이제 두발자전거도 탈 수 있어.',
    '동생이 오늘 처음으로 "냥" 했어. 엄마가 깜짝 놀랐어.',
    '슈크림 두 개! 하나는 콩이 거.',
    '모찌는 오늘도 자네. 쉿.',
    '치즈야, 오늘은 내가 하나 사 줄게.',
    '눈사람 만들었는데, 너 닮게 만들었어.',
  ];

  // ── 편지 ─────────────────────────────
  D.LETTERS = {
    l1: { from: '하루', title: '고양이 가게에게', body: '안녕하세요. 저는 하루예요.\n오늘 슈크림 붕어빵 정말 맛있었어요.\n동생이 반 먹고 제가 반 먹었어요.\n매일 갈게요!' },
    l2: { from: '하루', title: '목소리', body: '오늘 주문 받아 준 고양이 목소리가\n우리 콩이 목소리랑 비슷했어요.\n콩이는 말을 못 했는데…\n그냥 그런 느낌이 들었어요.' },
    l3: { from: '하루', title: '치즈에게', body: '치즈야, 공짜 붕어빵 고마워.\n다음엔 내가 용돈 모아서 살게.\n회색 고양이한테도 안부 전해 줘.\n걔는 왜 맨날 숨어?' },
    l4: { from: '하루', title: '생일 초대장', body: '일주일 뒤가 내 생일이에요.\n고양이 가게 친구들 다 초대할게요.\n회색 고양이도 꼭 와.\n숨으면 안 돼!' },
    l5: { from: '하루', title: '콩이에게', body: '콩아, 자전거 고마워.\n근데 자전거보다 네가 더 좋아.\n매일 갈게. 약속했잖아.\n- 하루가' },
    grandma: { from: '할머니 손님', title: '손주 이야기', body: '고양이 양반들, 늘 고마워요.\n우리 손주가 여기 붕어빵만 찾아요.\n추운데 감기 조심하구려.' },
    mania: { from: '붕어빵 마니아', title: '순위 발표', body: '전국 붕어빵 순위를 다시 매겼습니다.\n이 골목 고양이 붕어빵, 1등입니다.\n축하드립니다. 내일 또 오겠습니다.' },
    dev: { from: '만든 사람', title: '붕어빵 고마워요', body: '붕어빵 사 주셔서 고마워요.\n덕분에 2장도 힘내서 만들게요.\n콩이도 고맙대요. (얼굴이 빨개져서)' },
  };

  // ── 비밀 (2·3장 떡밥) ─────────────────────
  D.SECRETS = {
    mochi: {
      title: '모찌의 앞발',
      parts: [
        '잠든 모찌의 앞발 끝이 파랗게 물들어 있어요. 물감일까요?',
        '화가 손님이 두고 간 스케치. 밤하늘 아래 리어카를 그린 그림인데… 그린 사람 서명 자리에 작은 발자국이 찍혀 있어요.',
        '모찌가 밤마다 몰래 무언가를 그려요. (2장 · 봄에서 이어져요)',
      ],
    },
    cheese: {
      title: '치즈의 수첩',
      parts: [
        '「1월 3일. 오늘도 할머니 붕어빵 맛이 안 난다.」',
        '「할머니 반죽엔 뭔가 하나가 더 들어갔다. 그게 뭐였지?」',
        '「요리사 손님한테 물어볼까… 아니야, 내가 찾아야 해.」 (3장 · 여름에서 이어져요)',
      ],
    },
  };
  D.CHAPTERS = [
    { id: 1, title: '1장 · 겨울', sub: '콩이와 빨간 자전거' },
    { id: 2, title: '2장 · 봄', sub: '모찌의 그림', locked: '1장을 끝내면 예고가 열려요. 본편은 준비 중이에요.' },
    { id: 3, title: '3장 · 여름', sub: '치즈의 수첩', locked: '준비 중이에요.' },
  ];

  // 콩이 속마음 (가끔 장면에 떠요)
  D.THOUGHTS = {
    kongi: ['(오늘은 더듬지 말아야지…)', '(어서 오세요… 어서 오세요… 연습, 연습.)', '(하루는 지금 뭐 하고 있을까.)', '(자전거… 조금만 더.)', '(손님 눈을 보면 머리가 하얘져.)', '(붕어빵 냄새 좋다.)'],
    mochi: ['쿨…', '(오 분만 더…)', '(앞발이… 근질근질…)'],
    cheese: ['(하나만… 딱 하나만.)', '(오늘 반죽은 괜찮은데?)', '(수첩 어디 뒀더라.)'],
    nabi: ['붕어빵 사세요~ 랄라~', '(오늘 목 상태 최고!)', '(저 손님, 내 노래 듣고 왔나?)'],
    danchu: ['(삐뚤어졌잖아.)', '(줄은 반듯하게.)', '(치즈, 다 보고 있어.)'],
    latte: ['(반죽 온도 확인.)', '(이 정도면 합격.)', '(졸지 마, 모찌.)'],
    kkamang: ['…', '(…봉투 접기 완료.)', '(…리본도 묶을까.)'],
    bori: ['헉, 헉, 다음 배달은?', '(골목 지도 다 외웠지!)', '멈추면 다리가 근질근질해!'],
    hodu: ['음… 좋네.', '(이 붕어빵은… 윙크하는 얼굴.)', '(초코가 조금 더 있으면 좋겠는데.)'],
    byeol: ['…봤어.', '(오늘은 오리온자리가 잘 보여.)', '(지구에서 보면 우리 가게도 별 같을까.)'],
  };

  // ── 옷 반응 (능력치 없음, 보는 재미만): 손님이 칭찬하고 고양이가 반응해요. 쓰다듬으면 옷 이야기도 ──
  D.COS_TALK = {
    bell: { cust: ['딸랑딸랑~ 방울 소리 좋다', '방울 목걸이 귀여워요!'], cat: ['(딸, 딸랑… 부끄러워…)', '(소리 나서 숨을 수가 없어…)'], pet: ['(딸랑!) …앗.', '(방울, 하루한테도 들릴까?)'] },
    ribbon: { cust: ['어머, 리본 너무 예쁘다!', '분홍 리본 잘 어울려요!'], cat: ['(예, 예쁘대…!)', '(가, 감사합니다… 얼굴 뜨거워…)'], pet: ['(리본 삐뚤어졌나…?)', '(분홍… 하루가 좋아하려나.)'] },
    beanie: { cust: ['털모자 따뜻해 보여요~', '귀가 모자에 쏙 들어갔네!'], cat: ['(따, 따뜻해요… 헤헤.)', '(귀가 근질근질해…)'], pet: ['(포근포근…)', '(눈 와도 괜찮아.)'] },
    flower: { cust: ['꽃핀 꽂은 고양이다!', '봄이 온 것 같아요~'], cat: ['쿨… (꽃향기…)', '(…예쁘다고? 오 분만 더 들을래.)'], pet: ['(꽃향기에 더 졸려…)', '쿨…'] },
    nightcap: { cust: ['잠옷 모자 쓰고 일해요? ㅋㅋ', '졸린 얼굴이랑 딱이에요'], cat: ['(일하는 중… 아마도…)', '쿨… 쿨…'], pet: ['(이 모자 쓰면 꿈에서도 구워.)', '쿨…'] },
    bandana: { cust: ['반다나 멋있어요!', '해적 붕어빵 가게?'], cat: ['헤헤, 멋있지? 붕어빵 하나 더 줄까?', '(…하나 더 주면 내 몫이 줄잖아.)'], pet: ['(반다나 쓰면 반죽이 잘 돼.)', '(맛있는 냄새…)'] },
    glasses: { cust: ['안경 쓴 고양이라니 똑똑해 보여요', '수첩 쓰는 모습이 사장님 같아요'], cat: ['에헴. 오늘 매출은…', '(안경 쓰니까 붕어빵이 더 잘 보여.)'], pet: ['(앗, 안경 비뚤어졌어.)', '(수첩… 수첩…)'] },
    scarf: { cust: ['빨간 목도리 따뜻하겠다~', '목도리 색이 자전거랑 똑같네요!'], cat: ['(빨간색… 자전거 색이랑 같아…)', '(목도리에 얼굴 숨겨도 되나…)'], pet: ['(목도리에 코를 묻으면 덜 무서워.)', '(따뜻해.)'] },
    beret: { cust: ['베레모 쓴 화가 고양이?', '파리 같은 붕어빵 가게!'], cat: ['쿨… (예술은 잠에서 나와…)', '(오 분만… 영감이…)'], pet: ['(베레모… 베개로 써도 되나.)', '쿨…'] },
    chefhat: { cust: ['요리사 모자! 진짜 셰프네요', '맛은 보장이겠다!'], cat: ['당연하지! 셰프 치즈 특제야!', '(셰프는 시식을 해야 하는데…)'], pet: ['(모자가 높아서 천막에 닿겠어.)', '(셰프 치즈, 오늘도 출근.)'] },
  };
  D.COS_TALK_EVERY = [22, 40]; // 초. 손님이 옷을 칭찬하는 간격

  // ── 오늘의 할 일 (매일 3개, 쉬운 것만) ─────────
  D.QUESTS = [
    { id: 'serve', text: '손님 {n}명 받기', n: [20, 40], stat: 'served' },
    { id: 'tap', text: '붕어빵 틀 {n}번 톡 누르기', n: [15, 30], stat: 'taps' },
    { id: 'buy', text: '업그레이드 {n}번 하기', n: [1, 3], stat: 'buys' },
    { id: 'kongi', text: '콩이가 주문대에서 손님 {n}명 만나기', n: [10, 20], stat: 'kongiMeets' },
    { id: 'earn', text: '오늘 {n} 벌기', n: [1, 1], stat: 'earned', money: true },
    { id: 'cat', text: '고양이 쓰다듬기 {n}번', n: [5, 10], stat: 'pets', old: true }, // 하트를 빼서 새로 뽑지 않아요 (옛 저장용)
  ];
  // 가게 목표: 하나씩 차례대로, 지금 바로 할 수 있는 것만. r.coupon = 손님 몰려오기 쿠폰
  // r.min = 분당 수입 몇 분치. 작게 줘요: 보상을 받아도 다음 것을 사려면 20~60초쯤 더 모아야 해요
  // go: 하러 가기 단추 (탭 이름:줄), tip: 장면에서 손가락으로 알려 줄 곳, hire: 고용, shop: 가게 단계, bike: 자전거 부품 수
  D.MISSIONS = [
    { text: '붕어빵 틀을 톡톡 5번 누르기', stat: 'taps', n: 5, tip: 'molds', r: { min: 0.1 } },
    { text: '콩이의 용기 도전 돕기', stat: 'cheers', n: 1, tip: 'kongi', r: { min: 0.1 } },
    { text: '치즈 고용하기', hire: 'cheese', go: 'shop:hire', r: { min: 0.3 } },
    { text: '화로를 2단계로 올리기', lv: 'heat', n: 2, go: 'shop:heat', r: { min: 0.3 } },
    { text: '붕어빵 틀 하나 더 놓기', lv: 'mold', n: 1, go: 'shop:mold', r: { min: 0.3 } },
    { text: '콩이를 다시 주문대에 세우기', counter: 1, r: { min: 0.3 } },
    { text: '간판을 3단계로 올리기', lv: 'sign', n: 3, go: 'shop:sign', r: { min: 0.3 } },
    { text: '콩이의 용기 도전 3번 돕기', stat: 'cheers', n: 3, tip: 'kongi', r: { min: 0.3 } },
    // 치즈와 모찌 사이 (2026-12-09): 모찌를 기다리는 동안에도 할 일이 있게. 단계 올리기만 잇달지 않게 선물·그림·이야기를 섞었어요
    // (AI 2차 테스트: 간판 8단계는 분당 +0이라 뺐고, 제일 큰 돈인 출석 첫날 선물이 숨어 있어서 목표로 안내)
    { text: '달력에서 오늘 선물 받기', attend: 1, go: 'today', r: { min: 0.3 } },
    { text: '무쇠 화로로 바꾸기 (화로 9단계)', lv: 'heat', n: 9, go: 'shop:heat', r: { min: 0.3 } },
    { text: '고양이 말풍선 3번 들어주기', stat: 'wants', n: 3, r: { min: 0.4 } }, // 예전: 뒷이야기 「치즈의 수첩」 (이제 4일째에 오는 이야기라)
    { text: '손님 100명 받기', stat: 'served', n: 100, r: { min: 0.4 } },
    { text: '모찌 고용하기', hire: 'mochi', go: 'shop:hire', r: { min: 0.5 } },
    { text: '떨리는 콩이 만들기', courage: 2, tip: 'kongi', r: { coupon: 1 } }, // 예전: 하트 가득 채우기 (자리 그대로라 저장 번호가 안 어긋나요)
    { text: '반죽 그릇을 3단계로 올리기', lv: 'dough', n: 3, go: 'shop:dough', r: { min: 0.4 } },
    { text: '슈크림 붕어빵 메뉴 열기', menu: 'cream', go: 'menu', r: { min: 0.4 } },
    { text: '붕어빵 틀을 4개로 늘리기', lv: 'mold', n: 3, go: 'shop:mold', r: { min: 0.4 } },
    { text: '자전거 바퀴 사기', bike: 1, go: 'shop:bike', r: { min: 0.5 } },
    { text: '고양이에게 옷 한 벌 사 주기', outfit: 1, go: 'cats', r: { coupon: 1 } },
    { text: '포장마차로 넓히기', shop: 1, go: 'shop:stage', r: { min: 0.6 } },
    { text: '나비 고용하기', hire: 'nabi', go: 'shop:hire', r: { min: 0.6 } },
    { text: '콩이 발판 들여놓기', decor: 'step', go: 'decor', r: { min: 0.5 } },
    { text: '분당 50만 냥 벌기', rate: 500000, go: 'shop', r: { min: 0.5 } },
    { text: '자전거 안장 사기', bike: 2, go: 'shop:bike', r: { min: 0.6 } },
    { text: '씩씩한 콩이 만들기', courage: 6, tip: 'kongi', r: { coupon: 1 } }, // 예전: 신바람 5번
    { text: '고구마 붕어빵 메뉴 열기', menu: 'goguma', go: 'menu', r: { min: 0.6 } },
    { text: '작은 가게로 넓히기', shop: 2, go: 'shop:stage', r: { min: 0.8 } },
    { text: '단추 고용하기', hire: 'danchu', go: 'shop:hire', r: { min: 0.8 } },
    { text: '모찌 방석 들여놓기', decor: 'cushion', go: 'decor', r: { min: 0.6 } },
    { text: '고양이 옷 3벌 모으기', outfit: 3, go: 'cats', r: { coupon: 2 } },
    { text: '자전거 바구니 사기', bike: 3, go: 'shop:bike', r: { min: 0.8 } },
    { text: '화로를 12단계로 올리기', lv: 'heat', n: 12, go: 'shop:heat', r: { min: 0.8 } },
    { text: '2층 붕어빵집으로 넓히기', shop: 3, go: 'shop:stage', r: { min: 1 } },
    { text: '라떼 고용하기', hire: 'latte', go: 'shop:hire', r: { min: 1 } },
    { text: '초코 붕어빵 메뉴 열기', menu: 'choco', go: 'menu', r: { min: 0.8 } },
    { text: '손님 2,000명 받기', stat: 'served', n: 2000, r: { coupon: 2 } },
    { text: '자전거 벨 달기', bike: 4, go: 'shop:bike', r: { min: 1 } },
    { text: '붕어빵 거리로 넓히기', shop: 4, go: 'shop:stage', r: { min: 1 } },
    { text: '까망 고용하기', hire: 'kkamang', go: 'shop:hire', r: { min: 1 } },
    { text: '고양이 옷 6벌 모으기', outfit: 6, go: 'cats', r: { coupon: 3 } },
    { text: '피자 붕어빵 메뉴 열기', menu: 'pizza', go: 'menu', r: { min: 1 } },
    { text: '자전거에 빨간 페인트 칠하기', bike: 5, go: 'shop:bike', r: { min: 1 } },
    { text: '붕어빵 도시로 넓히기 (?!)', shop: 5, go: 'shop:stage', r: { min: 1 } },
    { text: '붕어빵 섬 사기 (??)', shop: 6, go: 'shop:stage', r: { min: 1 } },
    { text: '붕어빵 우주정거장 세우기 (!!!)', shop: 7, go: 'shop:stage', r: { min: 1 } },
    // 끝에 붙여요 (앞 번호가 안 바뀌게). 이미 고용했으면 바로 보상
    { text: '보리 고용하기', hire: 'bori', go: 'shop:hire', r: { min: 1 } },
    { text: '호두 고용하기', hire: 'hodu', go: 'shop:hire', r: { min: 1 } },
    { text: '별이 고용하기', hire: 'byeol', go: 'shop:hire', r: { min: 1 } },
  ];
  // 가게 단계가 오르면: 고용한 고양이들이 한마디씩 (고용한 차례대로)
  D.SHOP_SCENES = {
    tent: { narr: '낡은 리어카에 주황 천막을 씌우고 비닐 문을 달았어요. 이제 어엿한 포장마차예요!', lines: {
      kongi: '(비닐 문이 있으니까… 손님 얼굴이 조금 흐릿해서 좋아.)',
      cheese: '천막 안이 훈훈하네. 손님들 줄 서겠는데?',
      mochi: '…천막 그늘… 낮잠 자기 딱이야… 쿨.',
    } },
    shop: { narr: '드디어 벽과 문과 창문이 있는 작은 가게가 생겼어요!', lines: {
      kongi: '(문 뒤에 숨을 데가 생겼다…!)',
      cheese: '가게 이름은 그대로 냥어빵이지? 간판 크게 달자!',
      mochi: '바람이 안 들어와… 이제 진짜로 잘 수 있어…',
      nabi: '노래가 벽에 울려서 두 배로 크게 들려! 라라~',
    } },
    two: { narr: '가게 위에 2층이 올라갔어요. 위층 창문에서 골목이 다 보여요.', lines: {
      kongi: '(2층에서 보면… 하루네 집도 보일까?)',
      cheese: '2층은 내 수첩 보관 창고로 쓸게.',
      mochi: '2층은 낮잠 방. 방금 정했어.',
      nabi: '창문 열고 부르면 옆 동네까지 들려!',
      danchu: '계단 난간 먼지부터 닦아야겠군.',
    } },
    street: { narr: '붕어빵이 너무 잘 팔려서, 골목 전체가 붕어빵 거리가 됐어요!', lines: {
      kongi: '(옆 가게도 붕어빵… 그 옆도 붕어빵…)',
      cheese: '경쟁자냐고? 아니, 다 우리 분점이야.',
      mochi: '어디서나 붕어빵 냄새… 행복한 꿈인가…',
      nabi: '거리 전체가 내 무대야~!',
      danchu: '거리 깃발 줄이 1밀리 삐뚤어졌어.',
      latte: '반죽이 거리 전체 몫이라니. 각오해.',
    } },
    city: { narr: '붕어빵 거리가 자라고 자라서… 붕어빵 도시가 되었어요. 시장님도 고양이래요.', lines: {
      kongi: '(도, 도시…? 손님이 백만 명…?)',
      cheese: '빌딩이 붕어빵 모양이야. 누가 설계했어?',
      mochi: '…엘리베이터에서 자도 돼…?',
      nabi: '도시 전체 방송으로 노래해도 된대!',
      danchu: '도로 차선이 반듯해서 마음에 들어.',
      latte: '반죽 공장이 세 개는 필요해.',
      kkamang: '…봉투가 모자라.',
      bori: '헉, 헉! 배달 구역이 백 배야! 좋아!',
    } },
    island: { narr: '도시가 바다 건너까지 퍼져서, 붕어빵 모양 섬을 하나 샀어요. 왜냐고요? 묻지 마세요.', lines: {
      kongi: '(겨울인데… 여긴 여름이야…)',
      cheese: '야자수 열매로 코코넛 붕어빵 만들자!',
      mochi: '해먹… 해먹이 있어… 다녀올게…',
      nabi: '파도 소리 반주 최고야~!',
      danchu: '모래사장에 붕어빵을 줄 세워 봤어.',
      latte: '바닷바람 때문에 반죽이 예민해.',
      kkamang: '…봉투에 모래 들어가.',
      bori: '바다 건너 배달? 헤엄쳐 갈게!',
      hodu: '음… 모래에 붕어빵 얼굴 그려도 되나.',
    } },
    space: { narr: '이제 지구에는 붕어빵 가게를 열 자리가 없대요. 그래서… 우주로 갔어요.', lines: {
      kongi: '(우주는 넓으니까… 숨을 데가 많아서 좋다.)',
      cheese: '무중력이라 붕어빵이 둥둥 떠다녀! 몰래 먹기 딱 좋겠는데?',
      mochi: '무중력 낮잠… 여기가 천국이야… 쿨.',
      nabi: '우주에선 소리가 안 들린대! 그래도 부를 거야!',
      danchu: '떠다니는 붕어빵도 반듯하게 줄 세우겠어.',
      latte: '반죽이 공처럼 뭉쳐. 흥미롭군.',
      kkamang: '…우주 배달, 시작.',
      bori: '로켓 배달! 헉헉 안 해도 돼!',
      hodu: '음… 별 모양 붕어빵 얼굴. 좋네.',
      byeol: '…드디어 왔구나.',
    } },
  };
  // 7일 출석 선물
  D.ATTEND = [
    { day: 1, type: 'money', min: 10, text: '10분치 장사 수입' },
    { day: 2, type: 'rush', n: 1, text: '손님 몰려오기 쿠폰 1장' },
    { day: 3, type: 'money', min: 20, text: '20분치 장사 수입' },
    { day: 4, type: 'rush', n: 2, text: '손님 몰려오기 쿠폰 2장' },
    { day: 5, type: 'money', min: 30, text: '30분치 장사 수입' },
    { day: 6, type: 'rush', n: 2, text: '손님 몰려오기 쿠폰 2장' },
    { day: 7, type: 'cosmetic', id: 'bell', text: '콩이 방울 목걸이 (7일 출석 선물)' },
  ];

  // ── 꾸밈 아이템 (능력치 없음, 모양만) ─────────
  D.COSMETICS = {
    bell: { name: '콩이 방울 목걸이', cat: 'kongi', how: '7일 출석 선물' },
    // 가게 돈으로 사는 옷 (cost)
    ribbon: { name: '콩이 분홍 리본', cat: 'kongi', cost: 3000 },
    beanie: { name: '콩이 털모자', cat: 'kongi', cost: 150000 },
    flower: { name: '모찌 꽃핀', cat: 'mochi', cost: 8000 },
    nightcap: { name: '모찌 잠옷 모자', cat: 'mochi', cost: 400000 },
    bandana: { name: '치즈 반다나', cat: 'cheese', cost: 20000 },
    glasses: { name: '치즈 동그란 안경', cat: 'cheese', cost: 900000 },
    scarf: { name: '콩이 빨간 목도리', cat: 'kongi', how: '상점', product: 'outfit_kongi' },
    beret: { name: '모찌 베레모', cat: 'mochi', how: '상점', product: 'outfit_mochi' },
    chefhat: { name: '치즈 요리사 모자', cat: 'cheese', how: '상점', product: 'outfit_cheese' },
    xmas: { name: '크리스마스 리어카', theme: 1, how: '상점', product: 'theme_xmas' },
    starry: { name: '별빛 리어카', theme: 1, how: '상점', product: 'theme_starry' },
    goldsign: { name: '금빛 간판', how: '단골 응원 팩', product: 'supporter' },
  };

  // ── 상점 (인앱 결제) ─────────────────────
  // 냥 꾸러미: 지금 가게의 분당 수입 × min분 (가게가 커져도 쓸모 있게), 작은 가게에서도 섭섭하지 않게 바닥값
  D.PACKS = {
    starter: { min: 720, floor: 150000, coupons: 5 },
    nyang_s: { min: 120, floor: 30000 },
    nyang_m: { min: 600, floor: 200000 },
    nyang_l: { min: 2160, floor: 1000000 },
  };
  D.LUCKY_MUL = 2; // 행운의 복고양이: 번 돈이 언제나 2배
  D.PRODUCTS = [
    { id: 'starter', name: '첫 장사 꾸러미', price: '1,900원', type: 'once', pack: 1, about: '딱 한 번만 살 수 있어요. 가게 12시간치 냥 + 손님 몰려오기 쿠폰 5장.', badge: '한 번만 · 제일 이득' },
    { id: 'nyang_s', name: '냥 주머니', price: '1,200원', type: 'consumable', pack: 1, about: '가게 2시간치 냥이 바로 들어와요.' },
    { id: 'nyang_m', name: '냥 보따리', price: '3,900원', type: 'consumable', pack: 1, about: '가게 10시간치 냥이 바로 들어와요.', badge: '덤 +50%' },
    { id: 'nyang_l', name: '냥 금고', price: '9,900원', type: 'consumable', pack: 1, about: '가게 36시간치 냥이 바로 들어와요.', badge: '덤 +120%' },
    { id: 'lucky', name: '행운의 복고양이', price: '9,900원', type: 'once', about: '주문대 위에서 손을 흔들며 손님을 불러요. 번 돈이 언제나 2배예요. 가게를 비운 동안에도요.' },
    { id: 'remove_ads', name: '광고 없이 보상 받기', price: '3,900원', type: 'once', about: '"광고 보고 받기" 버튼을 누르면 광고 없이 바로 보상을 받아요. 돌아올 때마다 번 돈 2배도 바로. 하루 생일에 넉넉히 맞출 수 있어요.', badge: '인기' },
    { id: 'supporter', name: '단골 응원 팩', price: '6,900원', type: 'once', about: '광고 없이 보상 받기 + 콩이 빨간 목도리 + 금빛 간판 + 가게를 비워도 12시간까지 장사해요(원래 8시간).', badge: '제일 이득' },
    { id: 'outfit_kongi', name: '콩이 빨간 목도리', price: '1,900원', type: 'once', cosmetic: 'scarf', about: '하루가 좋아하던 색이에요.' },
    { id: 'outfit_mochi', name: '모찌 베레모', price: '1,900원', type: 'once', cosmetic: 'beret', about: '어쩐지 그림을 잘 그릴 것 같은 모자.' },
    { id: 'outfit_cheese', name: '치즈 요리사 모자', price: '1,900원', type: 'once', cosmetic: 'chefhat', about: '수첩 속 비법을 찾을 때까지 벗지 않을 거래요.' },
    { id: 'theme_xmas', name: '크리스마스 리어카', price: '2,900원', type: 'once', cosmetic: 'xmas', about: '트리와 반짝이 전구, 산타 모자 쓴 간판.' },
    { id: 'theme_starry', name: '별빛 리어카', price: '2,900원', type: 'once', cosmetic: 'starry', about: '별 무늬 천막과 은하수 밤하늘.' },
    // 'tip'(만든 사람에게 붕어빵 사 주기)은 2026-12-10에 뺐어요: 효과 없는 결제는 환불·별점 위험. 예전에 산 사람의 편지(dev)는 그대로
  ];

  // ── 광고 보상 ─────────────────────────
  D.RUSH = { sec: 180, mul: 2, cooldown: 600 }; // 손님 몰려오기: 3분 동안 2배, 10분에 한 번
  D.OFFLINE = { eff: 0.5, maxH: 8, maxHSupporter: 12 };

  // ── 광고·결제 ID (출시 전에 실제 값으로 바꾸기: docs/release.md) ───
  D.ADMOB = {
    appId: 'ca-app-pub-3940256099942544~3347511713', // 구글 시험용
    rewarded: 'ca-app-pub-3940256099942544/5224354917', // 구글 시험용 보상형
    testing: true,
  };
})();
