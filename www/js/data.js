// 게임 데이터: 숫자, 메뉴, 업그레이드, 꾸미기, 손님, 이야기, 상점
(function () {
  const D = (NG.DATA = {});
  D.VERSION = '0.1.0';
  D.SAVE_KEY = 'nyangeoppang:v1';

  // ── 고양이 ─────────────────────────────
  D.CATS = {
    kongi: { name: '콩이', desc: '회색 줄무늬. 겁이 아주 많아요. 하루에게 꼭 하고 싶은 말이 있어요.', bake: 0.85 },
    mochi: { name: '모찌', desc: '하얀 고양이. 손이 제일 빠르지만 자꾸 졸아요.', bake: 1.6, awake: 20, sleep: 10 },
    cheese: { name: '치즈', desc: '주황 고양이. 손님이랑 수다 떠는 걸 좋아하고, 쟁반의 붕어빵을 몰래 먹어요.', bake: 1.0, eatEvery: 45 },
  };
  D.POS = { left: '왼쪽 굽기', counter: '주문대', right: '오른쪽 굽기' };
  // 주문대에서 주문 하나 받는 데 걸리는 시간(초)
  D.ORDER_TIME = { cheese: 1.3, mochi: 1.5, kongi: [6.0, 3.2, 1.1, 0.8] }; // 콩이는 용기 단계별
  // 콩이 응원: 용기 0·1단계 콩이는 손님 앞에서 얼어붙어요. 톡 누르면 바로 주문을 받고 저금통이 두 배로 차요
  // (안 눌러도 천천히 받아요. 얼어 있는 동안 줄 선 손님은 기다려 줘요: 실패 없음)
  D.CHEER = { piggyMul: 2, courage: 1 };
  // 하트·신바람: 고양이를 쓰다듬으면 하트가 모이고, 가득 차면 잠깐 굽기 2배·손님 1.5배
  D.FEVER = { need: 12, sec: 15, bake: 2, cust: 1.5 };
  D.COURAGE = { stage1: 25, stage2: 120, stage3: 2000, awayMin: 20 }; // 고비 장면: 결심한 뒤 20분 넘게 비웠다 돌아오면

  // ── 메뉴 ─────────────────────────────
  D.MENUS = [
    { id: 'pat', name: '팥', price: 500, cost: 0, fill: '#7a3b2e' },
    { id: 'cream', name: '슈크림', price: 700, cost: 5000, fill: '#f3dc8a' },
    { id: 'goguma', name: '고구마', price: 900, cost: 80000, fill: '#c98bd9' },
    { id: 'choco', name: '초코', price: 1200, cost: 900000, fill: '#5a3424' },
    { id: 'pizza', name: '피자', price: 1600, cost: 6000000, fill: '#e0583c' },
  ];

  // ── 여러 번 올리는 업그레이드 ─────────────
  D.UPGRADES = {
    mold: { name: '붕어빵 틀', icon: 'mold', max: 6, base: 900, mul: 5.2, about: '한 번에 굽는 붕어빵이 늘어요' },
    heat: { name: '불 세기', icon: 'flame', max: 25, base: 150, mul: 1.86, about: '더 빨리 구워져요' },
    tray: { name: '큰 쟁반', icon: 'tray', max: 10, base: 400, mul: 2.4, about: '구워 둘 수 있는 붕어빵이 늘어요' },
    sign: { name: '간판', icon: 'sign', max: 25, base: 300, mul: 1.88, about: '손님이 더 자주 와요' },
    dough: { name: '반죽 비법', icon: 'whisk', max: 25, base: 600, mul: 1.84, about: '붕어빵 값을 더 받아요' },
  };
  // 처음엔 손님이 넉넉해서 굽는 속도(불·틀)를 올리면 바로 수입이 늘어요. 굽는 게 빨라지면 간판(손님)이 필요해져요
  D.eff = {
    molds: (lv) => 2 + lv,
    bakeTime: (lv) => Math.max(1.5, 6 * Math.pow(0.92, lv)),
    trayCap: (lv) => 6 + 3 * lv,
    custInterval: (lv) => 4.5 / (1 + 0.15 * lv),
    priceMul: (lv) => 1 + 0.08 * lv,
    buyMax: (lv) => 3 + Math.floor(lv / 6), // 간판이 커지면 한 번에 더 많이 사 가요
  };
  D.upCost = (id, lv) => Math.round(D.UPGRADES[id].base * Math.pow(D.UPGRADES[id].mul, lv) / 10) * 10;

  // ── 꾸미기 (한 번 사면 끝) ─────────────────
  D.DECOR = [
    { id: 'step', name: '콩이 발판', cost: 8000, about: '콩이가 발판에 올라서면 덜 무서워해요. 용기가 1.5배 빨리 쌓여요.' },
    { id: 'cushion', name: '모찌 방석', cost: 40000, about: '푹신한 방석 덕에 모찌가 두 배 오래 깨어 있어요.' },
    { id: 'plate', name: '치즈 시식 접시', cost: 120000, about: '치즈가 쟁반 대신 시식 접시를 먹어요. 시식 냄새에 손님도 10% 더 와요.' },
    { id: 'stove', name: '작은 난로', cost: 400000, about: '손님이 두 배 오래 기다려 줘요. 가게를 비운 동안 장사가 10% 더 잘돼요.' },
    { id: 'lights', name: '줄전구', cost: 1500000, about: '반짝반짝. 손님이 15% 더 와요.' },
    { id: 'radio', name: '라디오', cost: 5000000, about: '노래가 흐르는 가게. 붕어빵 값을 10% 더 받아요.' },
    { id: 'awning', name: '새 천막', cost: 15000000, about: '멀리서도 보이는 큰 천막. 손님이 20% 더 와요.' },
  ];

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
  D.GIFT_BONUS = 0.01; // 기념품 하나마다 붕어빵 값 +1%
  D.REGULAR_AT = 5; // 이만큼 오면 단골

  // ── 말하는 사람 ─────────────────────────
  D.SPEAKERS = {
    narr: { name: '' },
    haru: { name: '하루', color: '#f2a19b' },
    kongi: { name: '콩이', color: '#c7ccd6' },
    mochi: { name: '모찌', color: '#f4f1ea' },
    cheese: { name: '치즈', color: '#f2b26b' },
    mom: { name: '하루 엄마', color: '#d9b8e8' },
    guest: { name: '손님', color: '#b8d4f0' },
  };

  // ── 이야기 ─────────────────────────────
  // 그림(panel)이 있는 장면은 story.js가 그려요. act: 장면 속 콩이 움직임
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

  // 첫 장사 날: 프롤로그 바로 뒤. 가게 장면 그대로 (stage: 이 장면에서만 쓰는 자리·손님)
  // 콩이는 손님 앞에선 얼굴이 빨개져 말을 더듬고, 하루 앞에서만 숨어요
  D.FIRST_SHIFT = [
    { who: 'narr', text: '첫 장사 날 저녁. 아직 손님은 아무도 없어요.', act: 'normal', stage: { pos: { left: 'cheese', counter: 'kongi', right: 'mochi' }, mochiSleep: true } },
    { who: 'kongi', text: '(손님이 오면 눈을 보고, 웃으면서, 크게…)' },
    { who: 'kongi', text: '어, 어서… 오세…요…', act: 'shy' },
    { who: 'kongi', text: '(아니야, 너무 작아. 다시.)', act: 'normal' },
    { who: 'kongi', text: '어서 오세요! 따끈따끈한 붕어빵 있어요!', act: 'up' },
    { who: 'cheese', text: '…너 아까부터 누구한테 인사해?', act: 'shy' },
    { who: 'kongi', text: '아, 아무한테도 안 했어!', act: 'fluster' },
    { who: 'mochi', text: '음냐… 그 인사… 오늘만 백 번째야… 쿨.' },
    { who: 'narr', text: '그때, 첫 손님이 리어카 앞에 섰어요.', act: 'normal', stage: { cust: { type: 'student' } } },
    { who: 'kongi', text: '어, 어, 어서… 오…', act: 'fluster', stage: { cust: { type: 'student', order: true } } },
    { who: 'kongi', text: '(얼굴이 화끈화끈… 연습한 말이 하나도 생각 안 나.)' },
    { who: 'guest', text: '저기… 팥 붕어빵 두 개 주세요.' },
    { who: 'cheese', text: '두 개요! 금방 드릴게요~', act: 'shy', stage: { pos: { left: 'kongi', counter: 'cheese', right: 'mochi' } } },
    { who: 'cheese', text: '주문은 내가 받을게. 넌 굽는 것부터 해. 천천히 하면 돼.' },
    { who: 'kongi', text: '(…고마워, 치즈. 다음엔 꼭 내가 말할 거야.)', act: 'normal', stage: { cust: { type: 'student', order: false, tx: -30 } } },
    { who: 'narr', text: '콩이는 손님 앞에만 서면 얼굴이 빨개져요. 그래도 손님을 만날수록 조금씩 용기가 생길 거예요.' },
  ];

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
      id: 'v1', title: '빨간 모자', wait: 150,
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
      id: 'v2', title: '회색 고양이', wait: 20 * 60,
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
      id: 'v3', title: '슈크림 두 개', wait: 2 * 3600, req: { menu: 'cream' },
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
      id: 'v4', title: '분홍 귀', wait: 4 * 3600, req: { stage: 1 },
      hint: '콩이를 주문대에 세워 손님을 만나게 해 주세요. 조금씩 용기가 생겨요.',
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
      id: 'v5', title: '고양이를 찾습니다', wait: 6 * 3600,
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
      id: 'v6', title: '늘 먹던 걸로', wait: 6 * 3600, req: { stage: 2 },
      hint: '콩이가 혼자 주문을 받을 수 있을 만큼 용기를 내야 해요.',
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
      id: 'v7', title: '빨간 자전거', wait: 8 * 3600,
      lines: [
        { who: 'haru', text: '오늘 자전거 가게 앞을 지나왔어요. 빨간 자전거가 아직 있었어요.' },
        { who: 'haru', text: '생일 선물로 갖고 싶었는데, 엄마가 올해는 어렵대요. 동생 병원비가 많이 들었대요.' },
        { who: 'kongi', text: '(그거, 내가 사 줄 거야. 꼭.)', act: 'peek' },
        { who: 'narr', text: '그날부터 콩이는 손님 한 명 한 명에게 더 힘을 냈어요. (저금통에 모이는 돈이 1.5배가 돼요)' },
      ],
    },
    {
      id: 'v8', title: '함박눈', wait: 8 * 3600, req: { piggy: 0.3 },
      hint: '콩이의 저금통이 30%쯤 차면 하루가 다시 와요.',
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
      id: 'v9', title: '난로 앞에서', wait: 8 * 3600, req: { decor: 'stove' },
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
      id: 'v10', title: '생일 소원', wait: 8 * 3600, req: { piggy: 0.7 },
      hint: '콩이의 저금통이 70%쯤 차면 하루가 다시 와요.',
      lines: [
        { who: 'haru', text: '다음 주가 내 생일이에요!' },
        { who: 'haru', text: '소원은… 콩이가 돌아오는 거. 자전거는 그다음이에요.' },
        { who: 'kongi', text: '(…)', act: 'peek' },
        { who: 'narr', text: '콩이는 그날 밤, 저금통을 오래오래 쳐다봤어요.' },
      ],
      letter: 'l4',
    },
  ];
  D.BIKE_COST = 300000;
  D.PIGGY = { base: [1, 2, 3, 4], regular: 2 }; // 콩이가 주문대에서 받은 손님 한 명당 저금통에 넣는 돈
  D.CALL_HARU = { sec: 3600, perVisit: 3 }; // 광고 보고 하루 빨리 부르기: 한 번에 1시간, 방문마다 3번까지

  // 저금통이 다 차서 자전거를 사면: 1장 끝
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
    { who: 'narr', text: '새 재주: 단골 기억하기. 다섯 번 넘게 온 손님은 하나씩 더 사 가고, 저금통에 웃돈이 들어와요.' },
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
  };

  // ── 오늘의 할 일 (매일 3개, 쉬운 것만) ─────────
  D.QUESTS = [
    { id: 'serve', text: '손님 {n}명 받기', n: [20, 40], stat: 'served' },
    { id: 'tap', text: '붕어빵 틀 {n}번 톡 누르기', n: [15, 30], stat: 'taps' },
    { id: 'buy', text: '업그레이드 {n}번 하기', n: [1, 3], stat: 'buys' },
    { id: 'kongi', text: '콩이가 주문대에서 손님 {n}명 만나기', n: [10, 20], stat: 'kongiMeets' },
    { id: 'earn', text: '오늘 {n} 벌기', n: [1, 1], stat: 'earned', money: true },
    { id: 'cat', text: '고양이 쓰다듬기 {n}번', n: [5, 10], stat: 'pets' },
  ];
  // 가게 목표: 하나씩 차례대로, 지금 바로 할 수 있는 것만. r.min = 분당 수입 몇 분치, r.coupon = 손님 몰려오기 쿠폰
  // go: 하러 가기 단추 (탭 이름), tip: 장면에서 손가락으로 알려 줄 곳
  D.MISSIONS = [
    { text: '붕어빵 틀을 톡톡 5번 누르기', stat: 'taps', n: 5, tip: 'molds', r: { min: 1 } },
    { text: '불 세기를 2단계로 올리기', lv: 'heat', n: 2, go: 'shop', r: { min: 1 } },
    { text: '붕어빵 30개 팔기', stat: 'sold', n: 30, r: { min: 1.5 } },
    { text: '붕어빵 틀 하나 더 놓기', lv: 'mold', n: 1, go: 'shop', r: { min: 1.5 } },
    { text: '고양이를 쓰다듬어 하트 가득 채우기', stat: 'fevers', n: 1, tip: 'cats', r: { coupon: 1 } },
    { text: '간판을 3단계로 올리기', lv: 'sign', n: 3, go: 'shop', r: { min: 2 } },
    { text: '콩이를 주문대에 세우기', counter: 1, r: { min: 2 } },
    { text: '얼어붙은 콩이를 3번 응원하기', stat: 'cheers', n: 3, tip: 'kongi', r: { min: 2 } },
    { text: '반죽 비법을 3단계로 올리기', lv: 'dough', n: 3, go: 'shop', r: { min: 2 } },
    { text: '슈크림 붕어빵 메뉴 열기', menu: 'cream', go: 'menu', r: { min: 3 } },
    { text: '고양이에게 옷 한 벌 사 주기', outfit: 1, go: 'cats', r: { coupon: 1 } },
    { text: '콩이 발판 들여놓기', decor: 'step', go: 'decor', r: { min: 3 } },
    { text: '붕어빵 틀을 4개로 늘리기', lv: 'mold', n: 2, go: 'shop', r: { min: 3 } },
    { text: '분당 5만 원 벌기', rate: 50000, go: 'shop', r: { min: 3 } },
    { text: '손님 300명 받기', stat: 'served', n: 300, r: { min: 4 } },
    { text: '신바람 타임 5번 열기', stat: 'fevers', n: 5, tip: 'cats', r: { coupon: 1 } },
    { text: '고구마 붕어빵 메뉴 열기', menu: 'goguma', go: 'menu', r: { min: 4 } },
    { text: '모찌 방석 들여놓기', decor: 'cushion', go: 'decor', r: { min: 4 } },
    { text: '고양이 옷 3벌 모으기', outfit: 3, go: 'cats', r: { coupon: 2 } },
    { text: '불 세기를 12단계로 올리기', lv: 'heat', n: 12, go: 'shop', r: { min: 5 } },
    { text: '분당 30만 원 벌기', rate: 300000, go: 'shop', r: { min: 5 } },
    { text: '초코 붕어빵 메뉴 열기', menu: 'choco', go: 'menu', r: { min: 5 } },
    { text: '손님 2,000명 받기', stat: 'served', n: 2000, r: { coupon: 2 } },
    { text: '고양이 옷 6벌 모으기', outfit: 6, go: 'cats', r: { coupon: 3 } },
    { text: '피자 붕어빵 메뉴 열기', menu: 'pizza', go: 'menu', r: { min: 6 } },
  ];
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
