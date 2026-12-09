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
    danchu: { name: '단추', desc: '턱시도 고양이. 깔끔쟁이라 붕어빵을 자로 잰 듯 줄 세워요.', job: '진열', about: '진열장이 1.5배 · 치즈가 몰래 못 먹게 지켜요', station: 'case', cost: 60000000 },
    latte: { name: '라떼', desc: '샴 고양이. 반죽에 깐깐한 장인이에요. 절대 졸지 않아요.', job: '반죽 준비', about: '모든 틀이 30% 더 빨리 구워져요', station: 'dough', cost: 400000000 },
    kkamang: { name: '까망', desc: '까만 고양이. 말은 없지만 봉투 접는 솜씨는 최고예요.', job: '포장', about: '손님이 한 번에 1개 더 사 가요', station: 'pack', cost: 1500000000 },
  };
  D.HIRE_ORDER = ['cheese', 'mochi', 'nabi', 'danchu', 'latte', 'kkamang'];
  D.MAIN_CATS = ['kongi', 'cheese', 'mochi']; // 굽기·주문대 자리를 바꿀 수 있는 고양이
  // ── 가게 단계: 가게 돈으로 넓혀요. 자리(고용할 수 있는 고양이 수)가 늘고 손님·값도 올라요 ──
  // cust: 손님 배수, price: 붕어빵 값 배수 (처음부터 따진 값). silly: 터무니없는 단계
  D.SHOP_STAGES = [
    { id: 'cart', name: '낡은 리어카', seats: 3, cost: 0, cust: 1, price: 1, about: '콩이가 처음 끌고 나온 리어카예요.' },
    { id: 'tent', name: '포장마차', seats: 4, cost: 900000, cust: 1.2, price: 1.1, about: '주황 천막에 비닐 문. 추운 날에도 손님이 들어와요.' },
    { id: 'shop', name: '작은 가게', seats: 5, cost: 25000000, cust: 1.45, price: 1.25, about: '벽과 문이 있는 진짜 가게. 간판도 커져요.' },
    { id: 'two', name: '2층 붕어빵집', seats: 6, cost: 200000000, cust: 1.75, price: 1.45, about: '위층에 창문이 생겨요. 골목에서 제일 높은 집.' },
    { id: 'street', name: '붕어빵 거리', seats: 7, cost: 800000000, cust: 2.1, price: 1.7, about: '골목 전체가 붕어빵 가게. 다 우리 분점이에요.' },
    { id: 'city', name: '붕어빵 도시', seats: 7, cost: 3000000000, cust: 2.5, price: 2.1, silly: 1, about: '빌딩도 붕어빵 모양. 시장님도 고양이래요.' },
    { id: 'island', name: '붕어빵 섬', seats: 7, cost: 8000000000, cust: 2.9, price: 2.7, silly: 1, about: '붕어빵 모양 섬을 샀어요. 왜냐고요? 묻지 마세요.' },
    { id: 'space', name: '붕어빵 우주정거장', seats: 7, cost: 20000000000, cust: 3.4, price: 3.6, silly: 1, about: '지구엔 자리가 없대요. 그래서 우주로.' },
  ];
  // ── 빨간 자전거: 가게 돈으로 부품을 하나씩 사서 리어카 옆에서 조립해요 ──
  D.BIKE_PARTS = [
    { id: 'wheel', name: '바퀴', cost: 300000 }, // 40만 → 30만 (2026-12-09)
    { id: 'saddle', name: '안장', cost: 10000000 },
    { id: 'basket', name: '바구니', cost: 150000000 },
    { id: 'bell', name: '벨', cost: 500000000 },
    { id: 'paint', name: '빨간 페인트', cost: 1000000000 },
  ];
  D.OLD_BIKE_COST = 300000; // 예전 저금통 (저장 옮길 때만)
  // 화면 위 "다음:" 한 줄 차례. 고용 → 가게 단계 → 자전거 부품이 번갈아 나와요
  D.ROADMAP = ['hire:cheese', 'hire:mochi', 'bike:1', 'shop:1', 'hire:nabi', 'bike:2', 'shop:2', 'hire:danchu', 'bike:3', 'shop:3', 'hire:latte', 'bike:4', 'shop:4', 'bike:5', 'hire:kkamang', 'shop:5', 'shop:6', 'shop:7'];
  D.POS = { left: '왼쪽 굽기', counter: '주문대', right: '오른쪽 굽기' };
  D.SOLO_BAKE = 0.35; // 혼자 일할 때는 주문까지 받느라 굽는 손이 느려요
  D.MOLDS_PER_SEAT = { counter: 2, side: 4 }; // 자리 하나에 놓을 수 있는 틀 (혼자일 땐 주문대 앞에 2개까지)
  // 주문대에서 주문 하나 받는 데 걸리는 시간(초)
  D.ORDER_TIME = { cheese: 1.3, mochi: 1.5, kongi: [2.5, 1.8, 1.1, 0.8] }; // 콩이는 용기 단계별 (얼어붙는 시간 포함)
  // 콩이가 주문대에서 받은 손님은 붕어빵 값을 더 내요 (서툰 인사가 귀엽대요). 느린 만큼 메우고, 용기가 클수록 더
  D.KONGI_TIP = [1.2, 1.3, 1.4, 1.5];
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
  D.COURAGE = { stage1: 25, cheers1: 5, cheers2: 12, stage3: 2000 };
  // 용기 1단계가 되는 짧은 장면 (콩이가 처음으로 "어서 오세요"를 끝까지 말해요)
  D.COURAGE1_SCENE = [
    { who: 'narr', text: '또 손님이 왔어요. 콩이 꼬리가 바르르 떨려요.', act: 'shy' },
    { who: 'kongi', text: '(혼자 연습했잖아. 할 수 있어…)', act: 'shy' },
    { who: 'kongi', text: '어, 어서… 어서 오세요!', act: 'up' },
    { who: 'cheese', text: '콩이야! 방금 끝까지 말했어!' },
    { who: 'narr', text: '콩이 용기 1단계! 이제 손님 두 명 중 한 명 앞에서만 얼어붙어요.' },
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
    heat: { name: '화로', icon: 'flame', max: 25, base: 150, mul: 1.86, about: '더 빨리 구워져요', looks: [[0, '연탄 화로'], [3, '숯불 화로'], [9, '무쇠 화로'], [16, '푸른 불꽃 화로'], [22, '용암 화로']] },
    paw: { name: '앞발 힘', icon: 'paw', max: 25, base: 300, mul: 2.0, keepName: true, about: '틀을 누를 때 버는 돈이 늘어요', looks: [[0, '말랑 앞발'], [3, '꾹꾹 앞발'], [10, '번개 앞발'], [20, '황금 앞발']] },
    tray: { name: '진열장', icon: 'tray', max: 10, base: 400, mul: 2.4, about: '구워 둘 수 있는 붕어빵이 늘어요', looks: [[0, '나무 진열장'], [3, '유리 진열장'], [7, '반짝 진열장']] },
    sign: { name: '간판', icon: 'sign', max: 25, base: 300, mul: 1.88, about: '손님이 더 자주 와요', looks: [[0, '나무 간판'], [4, '네온 간판'], [11, '전광판'], [19, '무지개 전광판']] },
    dough: { name: '반죽 그릇', icon: 'whisk', max: 25, base: 600, mul: 1.84, about: '붕어빵 값을 더 받아요', looks: [[0, '나무 주걱'], [3, '반죽 항아리'], [9, '전동 반죽기'], [17, '황금 반죽기']] },
  };
  // 지금 생김새: { tier, name, next: [레벨, 이름] | null }
  D.upLook = function (id, lv) {
    const L = D.UPGRADES[id].looks; let k = 0;
    for (let i = 0; i < L.length; i++) if (lv >= L[i][0]) k = i;
    return { tier: k, name: L[k][1], next: L[k + 1] || null };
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
  D.TAP = { price: 0.05, income: 0.05, window: 10 };
  D.upCost = (id, lv) => Math.round(D.UPGRADES[id].base * Math.pow(D.UPGRADES[id].mul, lv) / 10) * 10;

  // ── 꾸미기 (한 번 사면 끝) ─────────────────
  D.DECOR = [
    { id: 'step', name: '콩이 발판', cost: 8000, about: '콩이가 발판에 올라서면 덜 무서워해요. 용기가 1.5배 빨리 쌓여요.', brings: 'dog' },
    { id: 'cushion', name: '모찌 방석', cost: 40000, about: '푹신한 방석 덕에 모찌가 두 배 오래 깨어 있어요.', brings: 'courier' },
    { id: 'plate', name: '치즈 시식 접시', cost: 120000, about: '치즈가 쟁반 대신 시식 접시를 먹어요. 시식 냄새에 손님도 10% 더 와요.', brings: 'chef' },
    { id: 'stove', name: '작은 난로', cost: 400000, about: '손님이 두 배 오래 기다려 줘요. 가게를 비운 동안 장사가 10% 더 잘돼요.', brings: 'rider' },
    { id: 'lights', name: '줄전구', cost: 1500000, about: '반짝반짝. 손님이 15% 더 와요.', brings: 'snowman' },
    { id: 'radio', name: '라디오', cost: 5000000, about: '노래가 흐르는 가게. 붕어빵 값을 10% 더 받아요.', brings: 'painter' },
    { id: 'awning', name: '새 천막', cost: 15000000, about: '멀리서도 보이는 큰 천막. 손님이 20% 더 와요.', brings: 'mania' },
  ];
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
  };

  // ── 뒷이야기: 이야기책에서 가게 돈으로 여는 짧은 장면 (고양이·손님). 하루 이야기는 돈으로 팔지 않아요 ──
  // need: 열 수 있는 조건 (cat: 고용한 고양이, cust: 한 번이라도 만난 손님), cost: 가게 돈
  D.SIDE = [
    { id: 'kongi', title: '콩이의 우산', need: { cat: 'kongi' }, cost: 3000, lines: [
      { who: 'narr', text: '콩이는 가게 구석에 작은 노란 우산을 숨겨 둬요.' },
      { who: 'cheese', text: '그 우산, 왜 맨날 닦아? 비도 안 오는데.' },
      { who: 'kongi', text: '(그 비 오는 밤에… 하루가 씌워 준 우산이야.)', act: 'shy' },
      { who: 'kongi', text: '아, 아무것도 아니야! 그, 그냥 예뻐서…', act: 'fluster' },
      { who: 'narr', text: '콩이는 우산을 꼭 접어 다시 숨겼어요.', act: 'normal' },
    ] },
    { id: 'cheese', title: '치즈의 수첩', need: { cat: 'cheese' }, cost: 30000, lines: [
      { who: 'narr', text: '치즈는 손님이 갈 때마다 수첩에 뭔가를 적어요.' },
      { who: 'kongi', text: '치, 치즈… 뭐 적는 거야?' },
      { who: 'cheese', text: '단골 이름이랑 좋아하는 맛. 할머니는 고구마, 학생은 초코.' },
      { who: 'cheese', text: '그리고 맨 뒷장엔… 내가 먹고 싶은 맛.' },
      { who: 'narr', text: '맨 뒷장엔 "치즈 붕어빵 (언젠가)"라고 적혀 있었어요.' },
    ] },
    { id: 'mochi', title: '모찌의 꿈', need: { cat: 'mochi' }, cost: 1500000, lines: [
      { who: 'narr', text: '모찌가 자면서 앞발을 꼼지락거려요.' },
      { who: 'mochi', text: '…음냐… 하늘색… 조금만 더…' },
      { who: 'cheese', text: '잠꼬대도 굽는 얘기가 아니네. 무슨 꿈이야?' },
      { who: 'mochi', text: '…비밀. 쿨.' },
      { who: 'narr', text: '모찌 앞발 끝이 오늘따라 조금 파래 보였어요.' },
    ] },
    { id: 'nabi', title: '나비의 노래', need: { cat: 'nabi' }, cost: 15000000, lines: [
      { who: 'narr', text: '나비는 예전에 지하철역 앞에서 노래했대요.' },
      { who: 'nabi', text: '아무도 안 들어 줬어. 다들 바빴거든.' },
      { who: 'nabi', text: '근데 여기선 내가 부르면 사람들이 와. 붕어빵 냄새 덕분이지만!' },
      { who: 'kongi', text: '나, 나는… 나비 노래 좋아해.', act: 'shy' },
      { who: 'nabi', text: '…그럼 오늘은 너만 들으라고 한 곡 더! 라라~', act: 'normal' },
    ] },
    { id: 'danchu', title: '단추의 자', need: { cat: 'danchu' }, cost: 150000000, lines: [
      { who: 'narr', text: '단추는 언제나 작은 나무 자를 들고 다녀요.' },
      { who: 'cheese', text: '붕어빵 간격까지 재는 건 좀 심하지 않아?' },
      { who: 'danchu', text: '정확히 1센티. 우리 할아버지 양복점의 규칙이야.' },
      { who: 'danchu', text: '가게는 문을 닫았지만… 이 자로 재면 할아버지가 옆에 있는 것 같아.' },
      { who: 'narr', text: '그날 진열장 붕어빵은 유난히 반듯했어요.' },
    ] },
    { id: 'latte', title: '라떼의 반죽', need: { cat: 'latte' }, cost: 900000000, lines: [
      { who: 'narr', text: '라떼는 반죽을 하루에 세 번 맛봐요.' },
      { who: 'latte', text: '물 조금, 설탕 한 꼬집. 날씨가 추우면 조금 더 오래 저어.' },
      { who: 'kongi', text: '그, 그걸 다 외워?' },
      { who: 'latte', text: '처음 붕어빵을 준 사람이 알려 준 비율이야. 잊으면 안 돼.' },
      { who: 'narr', text: '라떼는 그 사람이 누군지는 끝까지 말하지 않았어요.' },
    ] },
    { id: 'kkamang', title: '까망의 봉투', need: { cat: 'kkamang' }, cost: 3000000000, lines: [
      { who: 'narr', text: '까망은 말이 없어요. 대신 봉투를 접어요.' },
      { who: 'narr', text: '어느 날 콩이 앞에 작은 종이 고양이가 놓여 있었어요.' },
      { who: 'kongi', text: '이, 이거… 나야?', act: 'up' },
      { who: 'kkamang', text: '…' },
      { who: 'narr', text: '까망 꼬리가 아주 살짝 흔들렸어요.', act: 'normal' },
    ] },
    { id: 'grandma', title: '할머니의 다섯 개', need: { cust: 'grandma' }, cost: 2000000, lines: [
      { who: 'narr', text: '할머니는 늘 붕어빵을 다섯 개씩 사 가요.' },
      { who: 'guest', text: '손주가 셋, 며느리 하나, 그리고 하나는 영감 몫.' },
      { who: 'cheese', text: '할아버지도 붕어빵 좋아하세요?' },
      { who: 'guest', text: '하늘에서도 좋아할 거야. 젊을 땐 둘이 줄 서서 사 먹었거든.' },
      { who: 'narr', text: '그날 치즈는 봉투에 하나를 더 넣었어요.' },
    ] },
    { id: 'painter', title: '화가의 스케치북', need: { cust: 'painter' }, cost: 60000000, lines: [
      { who: 'narr', text: '화가는 붕어빵을 먹으며 스케치북을 펼쳐요.' },
      { who: 'guest', text: '이 하얀 고양이, 밤에 우리 화실 앞에서 본 것 같은데…' },
      { who: 'mochi', text: '…쿨. (모른 척)' },
      { who: 'guest', text: '그럴 리 없지. 고양이가 그림을 그릴 리가.' },
      { who: 'narr', text: '스케치북 귀퉁이에 파란 발자국이 하나 찍혀 있었어요.' },
    ] },
    { id: 'snowman', title: '눈사람의 눈송이', need: { cust: 'snowman' }, cost: 400000000, lines: [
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
    mom: { name: '하루 엄마', color: '#d9b8e8' },
    guest: { name: '손님', color: '#b8d4f0' },
  };

  // ── 이야기 ─────────────────────────────
  // 그림(panel)이 있는 장면은 story.js가 그려요. act: 장면 속 콩이 움직임
  // 처음 시작할 때는 짧은 프롤로그(6줄). 원래 긴 프롤로그는 이야기책에서 다시 보기로
  D.PROLOGUE_SHORT = [
    { panel: 'rain', who: 'narr', text: '비 오는 겨울밤, 떨던 아기 고양이를 한 아이가 안아 들었어요.' },
    { panel: 'home', who: 'haru', text: '이제 넌 콩이야. 우리 집 고양이.' },
    { panel: 'baby', who: 'narr', text: '그런데 아기 동생은 콩이 곁에만 오면 콜록콜록 기침을 했어요.' },
    { panel: 'leave', who: 'kongi', text: '(…나 때문이구나. 미안해, 하루야.)' },
    { panel: 'cart', who: 'narr', text: '콩이는 몰래 집을 나와, 골목 붕어빵 리어카에서 일하게 되었어요.' },
    { panel: 'cart', who: 'kongi', text: '(하루가 갖고 싶던 빨간 자전거, 꼭 사 줄 거야. 대신 절대 들키지 않게.)' },
  ];
  D.PROLOGUE = [
    { panel: 'rain', who: 'narr', text: '비 오는 겨울밤, 골목에서 작은 고양이가 떨고 있었어요.' },
    { panel: 'rain', who: 'narr', text: '한 아이가 우산을 내려놓고 고양이를 꼭 안아 들었어요.' },
    { panel: 'home', who: 'haru', text: '이제 넌 콩이야. 우리 집 고양이.' },
    { panel: 'home', who: 'narr', text: '콩이는 태어나서 처음으로 따뜻한 밤을 보냈어요.' },
    { panel: 'baby', who: 'narr', text: '봄이 되자 하루에게 아기 동생이 생겼어요.' },
    { panel: 'baby', who: 'narr', text: '그런데 아기는 콩이 곁에만 오면 콜록콜록 기침을 했어요.' },
    { panel: 'baby', who: 'kongi', text: '(…나 때문이구나.)' },
    { panel: 'leave', who: 'narr', text: '어느 밤, 콩이는 아무도 모르게 문을 나섰어요.' },
    { panel: 'leave', who: 'kongi', text: '(미안해, 하루야. 들키면 넌 또 나를 데려가려 할 거야.)' },
    { panel: 'cart', who: 'narr', text: '다시 겨울. 콩이는 골목 붕어빵 리어카에서 일하게 되었어요.' },
    { panel: 'cart', who: 'kongi', text: '(하루가 갖고 싶어 하던 빨간 자전거… 내가 번 돈으로 꼭 사 줄 거야.)' },
    { panel: 'cart', who: 'kongi', text: '(대신, 절대 들키지 않게.)' },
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
  };

  // 콩이가 주문대에서 손님을 맞을 때 하는 말 (용기 단계별)
  D.KONGI_HELLO = [
    ['어, 어서… 오…', '저, 저기… 몇, 몇 개…', '(얼굴이 화끈화끈…)', '(눈, 눈을 못 마주치겠어…)', '어, 어, 어서 오세요…!', '(연습한 대로… 연습한 대로…)'],
    ['어서 오세요…', '몇 개… 드릴까요…?', '(조금 덜 떨린다.)', '따, 따끈해요…'],
    ['어서 오세요!', '또 오셨네요!', '오늘도 두 개 맞으시죠?'],
    ['어서 오세요! 따끈따끈해요!', '오늘도 와 주셨네요!', '추우니까 하나 더 넣었어요!'],
  ];

  // 하루가 찾아오는 날. wait: 지난 방문 뒤 기다리는 시간(초), req: 필요한 조건, hint: 조건이 안 됐을 때 보여 줄 말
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
        { who: 'kongi', text: '(동생… 이제 괜찮아졌을까.)' },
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
      hint: '콩이 용기 1단계 + 자전거 바퀴. 콩이를 주문대에 세워 손님을 만나게 해 주세요.',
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
      id: 'v5', title: '고양이를 찾습니다', wait: 4 * 3600, req: { shop: 1 }, // 하루에 한 번쯤은 진짜 시간을 기다려요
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
        { who: 'haru', text: '생일 선물로 갖고 싶었는데, 엄마가 올해는 어렵대요. 동생 병원비가 많이 들었대요.' },
        { who: 'kongi', text: '(그거, 내가 사 줄 거야. 꼭.)', act: 'peek' },
        { who: 'narr', text: '그날부터 콩이는 손님 한 명 한 명에게 더 힘을 냈어요. (콩이가 받은 손님이 값을 10% 더 내요)' },
      ],
    },
    {
      id: 'v8', title: '함박눈', wait: 8 * 3600, req: { parts: 3 },
      hint: '자전거 부품 3개(바구니까지). 그리고 하룻밤 자고 나면 함박눈이 와요.',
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
      id: 'v10', title: '생일 소원', wait: 120, req: { parts: 4, cats: 5 },
      hint: '자전거 부품 4개(벨까지) + 고양이 다섯 마리가 모이면 하루가 생일 이야기를 해요.',
      lines: [
        { who: 'haru', text: '다음 주가 내 생일이에요!' },
        { who: 'haru', text: '소원은… 콩이가 돌아오는 거. 자전거는 그다음이에요.' },
        { who: 'kongi', text: '(…)', act: 'peek' },
        { who: 'narr', text: '콩이는 그날 밤, 반쯤 조립된 자전거를 오래오래 쳐다봤어요.' },
      ],
      letter: 'l4',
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
    ['하루의 소원은 내가 돌아오는 거래. 자전거를 보다가 잠들었다.', '벨만 남았다. 아니, 페인트도. 조금만 더.'],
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
    l4: { from: '하루', title: '생일 초대장', body: '다음 주 토요일이 내 생일이에요.\n고양이 가게 친구들 다 초대할게요.\n회색 고양이도 꼭 와.\n숨으면 안 돼!' },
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
  };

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
    { text: '얼어붙은 콩이를 톡 응원하기', stat: 'cheers', n: 1, tip: 'kongi', r: { min: 0.1 } },
    { text: '치즈 고용하기', hire: 'cheese', go: 'shop:hire', r: { min: 0.3 } },
    { text: '화로를 2단계로 올리기', lv: 'heat', n: 2, go: 'shop:heat', r: { min: 0.3 } },
    { text: '붕어빵 틀 하나 더 놓기', lv: 'mold', n: 1, go: 'shop:mold', r: { min: 0.3 } },
    { text: '콩이를 다시 주문대에 세우기', counter: 1, r: { min: 0.3 } },
    { text: '간판을 3단계로 올리기', lv: 'sign', n: 3, go: 'shop:sign', r: { min: 0.3 } },
    { text: '얼어붙은 콩이를 5번 응원하기', stat: 'cheers', n: 5, tip: 'kongi', r: { min: 0.3 } },
    // 치즈와 모찌 사이 (2026-12-09): 모찌를 기다리는 동안에도 할 일이 있게. 단계 올리기만 잇달지 않게 선물·그림·이야기를 섞었어요
    // (AI 2차 테스트: 간판 8단계는 분당 +0이라 뺐고, 제일 큰 돈인 출석 첫날 선물이 숨어 있어서 목표로 안내)
    { text: '달력에서 오늘 선물 받기', attend: 1, go: 'today', r: { min: 0.3 } },
    { text: '무쇠 화로로 바꾸기 (화로 9단계)', lv: 'heat', n: 9, go: 'shop:heat', r: { min: 0.3 } },
    { text: '뒷이야기 「치즈의 수첩」 보기', side: 'cheese', go: 'book', r: { min: 0.4 } },
    { text: '손님 100명 받기', stat: 'served', n: 100, r: { min: 0.4 } },
    { text: '모찌 고용하기', hire: 'mochi', go: 'shop:hire', r: { min: 0.5 } },
    { text: '콩이 용기 1단계 만들기', courage: 1, tip: 'kongi', r: { coupon: 1 } }, // 예전: 하트 가득 채우기 (자리 그대로라 저장 번호가 안 어긋나요)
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
    { text: '콩이 용기 2단계 만들기', courage: 2, tip: 'kongi', r: { coupon: 1 } }, // 예전: 신바람 5번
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
    } },
    island: { narr: '도시가 바다 건너까지 퍼져서, 붕어빵 모양 섬을 하나 샀어요. 왜냐고요? 묻지 마세요.', lines: {
      kongi: '(겨울인데… 여긴 여름이야…)',
      cheese: '야자수 열매로 코코넛 붕어빵 만들자!',
      mochi: '해먹… 해먹이 있어… 다녀올게…',
      nabi: '파도 소리 반주 최고야~!',
      danchu: '모래사장에 붕어빵을 줄 세워 봤어.',
      latte: '바닷바람 때문에 반죽이 예민해.',
      kkamang: '…봉투에 모래 들어가.',
    } },
    space: { narr: '이제 지구에는 붕어빵 가게를 열 자리가 없대요. 그래서… 우주로 갔어요.', lines: {
      kongi: '(우주는 넓으니까… 숨을 데가 많아서 좋다.)',
      cheese: '무중력이라 붕어빵이 둥둥 떠다녀! 몰래 먹기 딱 좋겠는데?',
      mochi: '무중력 낮잠… 여기가 천국이야… 쿨.',
      nabi: '우주에선 소리가 안 들린대! 그래도 부를 거야!',
      danchu: '떠다니는 붕어빵도 반듯하게 줄 세우겠어.',
      latte: '반죽이 공처럼 뭉쳐. 흥미롭군.',
      kkamang: '…우주 배달, 시작.',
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
  D.PRODUCTS = [
    { id: 'remove_ads', name: '광고 없이 보상 받기', price: '3,900원', type: 'once', about: '"광고 보고 받기" 버튼을 누르면 광고 없이 바로 보상을 받아요.', badge: '인기' },
    { id: 'supporter', name: '단골 응원 팩', price: '6,900원', type: 'once', about: '광고 없이 보상 받기 + 콩이 빨간 목도리 + 금빛 간판 + 가게를 비워도 12시간까지 장사해요(원래 8시간).', badge: '제일 이득' },
    { id: 'outfit_kongi', name: '콩이 빨간 목도리', price: '1,900원', type: 'once', cosmetic: 'scarf', about: '하루가 좋아하던 색이에요.' },
    { id: 'outfit_mochi', name: '모찌 베레모', price: '1,900원', type: 'once', cosmetic: 'beret', about: '어쩐지 그림을 잘 그릴 것 같은 모자.' },
    { id: 'outfit_cheese', name: '치즈 요리사 모자', price: '1,900원', type: 'once', cosmetic: 'chefhat', about: '수첩 속 비법을 찾을 때까지 벗지 않을 거래요.' },
    { id: 'theme_xmas', name: '크리스마스 리어카', price: '2,900원', type: 'once', cosmetic: 'xmas', about: '트리와 반짝이 전구, 산타 모자 쓴 간판.' },
    { id: 'theme_starry', name: '별빛 리어카', price: '2,900원', type: 'once', cosmetic: 'starry', about: '별 무늬 천막과 은하수 밤하늘.' },
    { id: 'tip', name: '만든 사람에게 붕어빵 사 주기', price: '1,200원', type: 'consumable', about: '혼자 만드는 사람에게 힘이 돼요. 고마움을 담은 편지가 와요.' },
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
