// 고양이 자막 엔진 (2026-12-09): 진짜 AI 없이 조각을 이어 붙여 아주 다양하게
// 고양이 성격 × 상황(외침·건네기·혼잣말·수다·인사) × 시간·눈·손님·용기·옷·옆 고양이·가게 단계·콤보
// 고양이마다 최근 14마디는 다시 안 해요. 글은 짧게 (말풍선 한 줄, 길어야 16자 안팎)
(function () {
  const D = NG.DATA;
  const T = (NG.TALK = {});
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const chance = (p) => Math.random() < p;
  const J = (w, a, b) => w + NG.josa(w, a, b);
  const recent = {};
  // gen()을 몇 번 돌려 최근에 안 한 말을 골라요
  function fresh(cat, gen) {
    let s = '';
    for (let i = 0; i < 10; i++) { s = gen(); if (s && !(recent[cat] || []).includes(s)) break; }
    (recent[cat] = recent[cat] || []).push(s); if (recent[cat].length > 14) recent[cat].shift();
    return s;
  }
  // 콩이 말 더듬기: 첫 글자를 한 번 더 ("부, 불꽃")
  const stut = (w) => (w ? `${w[0]}, ${w}` : w);
  // 콩이 용기 (0~9). 용기 10단계 전 저장은 단계로 어림
  const cvOf = (s) => (s.courage.lv !== undefined ? s.courage.lv : [0, 3, 6, 9][s.courage.stage] || 0);
  const NAME = (id) => (D.CATS[id] ? D.CATS[id].name : '');

  // ── 지금 상황 ─────────────────────────────
  T.ctx = function (s, rt, cat) {
    const h = new Date().getHours();
    const tod = h >= 5 && h < 11 ? 'morning' : h >= 11 && h < 17 ? 'day' : h >= 17 && h < 20 ? 'dusk' : 'night';
    const here = Object.values(s.pos).filter((c) => c && c !== cat);
    const others = s.hired.filter((c) => c !== cat);
    const nb = here.length ? pick(here) : others.length ? pick(others) : null;
    const front = rt && rt.counter && rt.counter.cust;
    const cos = s.cos.equip[cat] && D.COSMETICS[s.cos.equip[cat]];
    const look = D.upLook('paw', s.lv.paw);
    return {
      tod, h, snow: !(NG.ART && NG.ART.noSnow && NG.ART.noSnow(s.shop || 0)), shop: s.shop || 0,
      cv: cvOf(s), nb, cust: front && !front.haru ? front.type : null,
      menu: front ? (D.MENUS.find((m) => m.id === front.menu) || D.MENUS[0]).name : D.MENUS[0].name,
      outfit: cos ? cos.name.replace(/^(콩이|모찌|치즈) /, '') : null,
      tier: look.tier, tierName: look.name, tierShort: look.name.split(' ')[0],
      combo: (rt && rt.combo && rt.combo.n) || 0, jack: !!(rt && NG.G.jackpotOn(rt)),
      // 하루 생일까지 남은 날 (1장 중에만, 아니면 null)과 다음 부품
      left: s.story && s.story.prologue && !s.story.chapterDone ? NG.G.daysLeft(s) : null,
      part: NG.G.nextPart(s) ? NG.G.nextPart(s).name : null,
    };
  };

  // ── 고양이 말투: 끝맺음·추임새 ─────────────────
  const VOICE = {
    kongi: { tail: ['…', '…!', '… (꼬리 꼭)', '…'], tailBrave: ['!', '~!', '냥!', '! 헤헤'], hey: ['저, 저기…', '으앗…', '히익…'], heyBrave: ['헤헤', '좋아!', '앗싸'] },
    cheese: { tail: ['~', '! 히히', '~ 냠', '!'], hey: ['헤이~', '어머', '있잖아', '냠냠'] },
    mochi: { tail: ['…', '… (꾸벅)', '…쿨', '…음냐'], hey: ['음냐…', '흐암…', '…어?'] },
    nabi: { tail: ['~♪', '~ 라라', '♪', '~!'], hey: ['라라~', '♪', '에헴'] },
    danchu: { tail: ['.', '. 반듯.', '!', '. 정렬 완료.'], hey: ['흠흠', '어허', '자,'] },
    latte: { tail: ['.', '. 흠.', '. 완벽해.', ''], hey: ['흠.', '…좋아.', '자.'] },
    kkamang: { tail: ['…', '. (끄덕)', '…', ''], hey: ['…', '(끄덕)', '(골골)'] },
    bori: { tail: ['!', '! 다다다!', '! 출발!', '~!'], hey: ['헥헥', '다다다!', '와!'] },
    hodu: { tail: ['~', '. 좋네~', '… 느긋하게~', '~'], hey: ['음~', '흐음~', '어디 보자~'] },
    byeol: { tail: ['…', '. 별이 그랬어.', '…☆', '.'], hey: ['…있지.', '저기 봐.', '음…'] },
  };
  const brave = (cat, ctx) => cat === 'kongi' && ctx.cv >= 6;
  // 끝맺음을 붙일 때 앞 문장 끝의 문장부호는 떼요 ("팥!. 흠." 같은 일 없게). 괄호 혼잣말엔 안 붙여요
  const tail = (cat, ctx) => { const v = VOICE[cat] || VOICE.cheese; return pick(brave(cat, ctx) ? v.tailBrave : v.tail); };
  function end(line, t) {
    if (!t || /\)$/.test(line)) return line;
    const base = line.replace(/[!~.♪…?]+$/, '');
    if (/\?[!~.♪…]*$/.test(line)) return `${base}?`; // 물음은 물음표로 끝
    return base + t;
  }
  // 말버릇을 붙이되, 15자가 넘으면 그 고양이의 가장 짧은 끝맺음으로 (말풍선이 넘치지 않게)
  function endV(cat, ctx, line) {
    const out = end(line, tail(cat, ctx));
    if ([...out].length <= 15) return out;
    const v = VOICE[cat] || VOICE.cheese, list = brave(cat, ctx) ? v.tailBrave : v.tail;
    return end(line, list.slice().sort((a, b) => a.length - b.length)[0]);
  }
  const hey = (cat, ctx) => { const v = VOICE[cat] || VOICE.cheese; return pick(brave(cat, ctx) ? v.heyBrave : v.hey); };

  // ── 1. 손맛 외침 (계속 누를 때): 3초 작게, 10초 크게, 20초 더 크게 ─────────
  // 콩이는 용기에 따라 "부, 불꽃…" → "불꽃 손맛이다냥~!"
  const SHOUT = {
    kongi: {
      shy: ['{s1}… 손맛…?', '으, 으앗… {s1}…!', '({s}… 해 볼게…)', '{s1} 손맛… 맞나…?', '꾸, 꾹꾹…!', '히익, {s}…!'],
      mid: ['{s} 손맛…! 됐다…!', '영, 영차! {s}!', '{s} 손맛, 해냈어…!', '나도 {s} 손맛…!', '꾹꾹…! 이, 이렇게?'],
      brave: ['{s} 손맛이다냥~!', '받아라! {s} 손맛!', '{s} 손맛 간다냥!', '오늘은 {s} 손맛!', '콩이표 {s} 손맛~!'],
    },
    cheese: ['{s} 손맛 들어간다~!', '꾹꾹 말고 {s}!', '이 맛이지~ {s} 손맛!', '냠 말고 꾹! {s}!', '치즈표 {s} 손맛~', '{s} 손맛, 맛있어져라~'],
    mochi: ['…{s}…손맛… (꾸벅)', '음냐… {s}… 꾹…', '졸려도… {s} 손맛…', '…꾹. …꾹. {s}…', '흐암… {s} 손맛…쿨'],
    nabi: ['♪ {s} 손맛~ 라라~', '{s}의 노래~♪', '꾹꾹 박자 맞춰 {s}~♪', '{s} 손맛 열창~!'],
    danchu: ['{s} 손맛. 정확하게.', '각 맞춰 {s}!', '하나 둘, {s}.', '{s} 손맛, 오차 없음.'],
    latte: ['{s} 손맛. 흠.', '반죽이 웃는다. {s}.', '{s}… 완벽해.', '이게 {s} 손맛이다.'],
    kkamang: ['…{s}.', '(꾹) …{s}.', '…손맛.', '(끄덕) {s}.'],
    bori: ['{s} 손맛 배달 간다!', '다다다! {s}!', '{s} 손맛 출발!', '빠르게 {s}!'],
    hodu: ['{s} 손맛~ 붓 터치처럼~', '느긋하게… {s}~', '{s}로 한 획~', '음~ {s} 좋네~'],
    byeol: ['{s} 손맛… 별이 반짝.', '별처럼 {s}…', '{s}… 하늘에 닿아라.', '{s} 손맛, 소원 하나.'],
  };
  // 작은 외침 (3초): 고양이마다 손버릇
  const SHOUT1 = {
    kongiShy: ['꾸, 꾹꾹…!', '톡, 톡…', '으, 으읏…!', '하, 할 수 있어…', '조, 조물…'], kongi: ['꾹꾹…!', '톡톡톡!', '영차영차!', '조물조물!', '할 수 있다…!'],
    cheese: ['꾹꾹~', '조물조물~', '냠… 아니 꾹!', '톡톡 냠!'], mochi: ['…꾹…', '음냐… 꾹', '…톡…쿨', '…조물…'],
    nabi: ['꾹꾹♪', '톡톡 라라~', '쿵짝 꾹!'], danchu: ['하나, 둘.', '꾹. 꾹.', '정확히 꾹.'], latte: ['꾹.', '조물.', '좋아, 꾹.'],
    kkamang: ['…꾹.', '(꾹)', '…톡.'], bori: ['다다다!', '꾹꾹꾹!', '빠르게!'], hodu: ['꾹~', '톡~ 톡~', '살살~'], byeol: ['꾹…☆', '톡… 반짝.', '꾹, 소원.'],
  };
  // 20초 넘게: 짧고 세게 (말풍선이 커지니 글은 짧게)
  const SHOUT3 = ['{s} 손맛 최대 출력!!', '{s} 손맛 한계 돌파!!', '{s} 손맛 전력으로!!', '불타오른다!! {s}!!', '멈출 수 없어!!', '{s} 손맛 폭발!!', '우다다다다!!'];
  const SHOUT3_CAT = {
    kongiShy: ['{s1}…!! 끝까지…!!', '으, 으아아앗!!', '아, 안 멈출 거야…!!'], kongiMid: ['{s} 손맛…!! 끝까지!!', '나, 나도 할 수 있어!!'], kongi: ['콩이 {s} 손맛 최대다냥!!', '하루야 보고 있어?!'],
    mochi: ['…꾹꾹꾹꾹… (번쩍)', '…눈이 떠졌어…!!'], kkamang: ['…!!', '(꾹꾹꾹꾹)'], cheese: ['간식 걸고 {s}!!', '냠냠 파워!!'],
    nabi: ['고음 간다~!! ♪♪', '{s}의 클라이맥스!!'], danchu: ['오차 0!! {s}!!', '완벽한 각도!!'], latte: ['이게… 진짜다.', '{s}. 극한.'],
    bori: ['최고 속도!! 다다다!!', '{s} 특급 배달!!'], hodu: ['서두르는 중~!!', '걸작 탄생~!!'], byeol: ['별똥별처럼!!', '{s}… 은하까지!!'],
  };
  T.shout = function (cat, level, ctx) {
    return fresh(cat, () => {
      const s = ctx.tierShort, shy = cat === 'kongi' && ctx.cv < 3, s1 = shy ? stut(s) : s;
      const fill = (x) => x.replace('{s1}', s1).replace(/\{s\}/g, s);
      const key = cat === 'kongi' ? (shy ? 'kongiShy' : ctx.cv < 6 ? 'kongiMid' : 'kongi') : cat;
      if (level === 1) return pick(SHOUT1[key === 'kongiMid' ? 'kongi' : key] || SHOUT1.kongi);
      if (level === 3) {
        const own = SHOUT3_CAT[key] || [];
        return fill(own.length && (shy || cat === 'mochi' || cat === 'kkamang' || chance(0.5)) ? pick(own) : pick(SHOUT3));
      }
      let pool = SHOUT[cat] || SHOUT.cheese;
      if (cat === 'kongi') pool = shy ? pool.shy : ctx.cv < 6 ? pool.mid : pool.brave;
      const line = fill(pick(pool));
      // 짧은 말에만 기합을 붙여요 (말풍선 넘치지 않게)
      return !shy && cat !== 'kkamang' && cat !== 'mochi' && [...line].length <= 10 && chance(0.4) ? `${pick(['하앗!', '영차!', '흐앗!'])} ${line}` : line;
    });
  };
  // 우다다를 멈추면 한숨
  const REST = {
    kongi: ['후, 후우…', '하아… 해냈다…', '소, 손이 얼얼해…', '휴… 나 잘했어…?'], kongiBrave: ['후우~ 개운하다냥!', '휴~ 더 할 수 있어!', '헤헤, 땀 났다'],
    cheese: ['휴우~ 배고프다', '아이고 팔이야~', '휴~ 하나만 먹을까?', '후우~ 간식 시간?'],
    mochi: ['…쿨', '흐암… 끝…?', '…잘래…', '음냐… 좀 쉴게…'],
    nabi: ['휴우~ 목 풀자♪', '라~ 한숨 돌리고~', '후~ 앵콜은 이따가♪'],
    danchu: ['휴. 정리 시간.', '후우. 줄 맞추자.', '흠. 땀 닦고.'],
    latte: ['후. 반죽 쉬게 두자.', '흠. 숨 고르기.', '…좋았어.'],
    kkamang: ['…휴.', '(골골)', '…(쭉 기지개)'],
    bori: ['헥헥! 물 한 잔!', '휴! 아직 쌩쌩해!', '후아! 한 바퀴 더?'],
    hodu: ['후아~ 쉬엄쉬엄~', '음~ 붓 좀 씻고~', '휴~ 느긋하게~'],
    byeol: ['…후. 별이 쉬래.', '휴… 구름 보자.', '…잠깐 하늘 볼게.'],
  };
  T.rest = (cat, ctx) => fresh(cat, () => pick(cat === 'kongi' && ctx.cv >= 6 ? REST.kongiBrave : REST[cat] || REST.cheese));
  // 손맛이 새 모습으로 바뀐 뒤 첫 누르기
  T.unlock = (cat, ctx) => fresh(cat, () => {
    const n = ctx.tierName;
    if (cat === 'kongi') return ctx.cv < 3 ? `${stut(n.split(' ')[0])} 손맛… 생겼다…!` : pick([`${n} 해금!!`, `${n}이다냥!!`, `새 손맛! ${n}!`]);
    return pick([`${n} 해금!!`, `${n} 등장!`, `새 손맛! ${n}!`, `${n}… 이거다!`]);
  });

  // ── 2. 건네기 (손님 종류마다) ─────────────────
  const CUST = {
    student: ['공부 힘내세요', '시험 잘 봐요', '머리에 좋은 붕어빵', '숙제 전에 한 입'],
    office: ['오늘도 수고했어요', '야근 화이팅', '부장님 몰래 드세요', '퇴근길 간식이에요'],
    grandma: ['따끈할 때 드세요', '손주분들 거예요', '할머니 또 오세요', '다섯 개 맞죠?'],
    courier: ['언 손 녹이세요', '배달 조심히요', '상자보다 따뜻해요', '한 입 하고 가세요'],
    univ: ['꼬리부터 드세요?', '과제 화이팅', '동아리방에 하나', '졸업하면 놀러 와요'],
    dog: ['멍멍이도 안녕~', '꼬리 흔드는 거 봐', '산책 즐겁게요', '멍멍이 건 없어요'],
    police: ['순찰 수고하세요', '경찰관님 충성!', '골목을 부탁해요', '따끈한 거 하나'],
    rider: ['신호 바뀌기 전에!', '천천히 달려요', '헬멧 위로 김이 폴폴', '배달 화이팅'],
    painter: ['그림 잘 그려지길', '모찌 그려 주세요', '물감 묻지 않게요', '예쁜 그림 기대해요'],
    chef: ['맛 평가 부탁해요', '반죽 비밀은 비밀', '셰프님 입맛에 맞길', '레시피는 안 돼요'],
    mania: ['이번엔 1등이죠?', '전국 최고 붕어빵', '별점 다섯 개요', '마니아님 오셨다'],
    snowman: ['녹지 마세요~', '당근 코 귀여워요', '차갑게 드세요?', '눈송이 잘 받았어요'],
  };
  const MENU_LINE = ['{m} 붕어빵 나왔어요', '따끈한 {m} 붕어빵', '갓 구운 {m} 붕어빵', '{m} 맛있게 드세요', '{m} 꽉 채웠어요', '바삭한 {m} 붕어빵'];
  T.serve = function (cat, ctx) {
    return fresh(cat, () => {
      const c = ctx.cust && CUST[ctx.cust] && chance(0.75) ? pick(CUST[ctx.cust]) : pick(MENU_LINE).replace('{m}', ctx.menu);
      if (cat === 'kongi') return ctx.cv < 3 ? `${stut(c.split(' ')[0])} ${c.split(' ').slice(1).join(' ')}…`.trim() : ctx.cv < 6 ? `${c}…!` : end(c, pick(['냥!', '!', '~!']));
      if (cat === 'mochi') return `…${c}… (꾸벅)`;
      if (cat === 'kkamang') return chance(0.6) ? pick(['…(봉투 쓱)', '…(끄덕, 쓱)', '(골골, 봉투)']) : `…${c}.`;
      if (cat === 'cheese' && chance(0.25)) return pick([`${c}~ 냠`, '하나 남으면 내 거~', '맛있겠다… 꿀꺽']);
      return endV(cat, ctx, c);
    });
  };

  // ── 3. 혼잣말 (시간·눈·가게·옷·옆 고양이) ─────────────
  const TOD = {
    morning: ['아침 공기 좋다', '벌써 아침이네', '햇살이 간질간질', '아침엔 팥이지'],
    day: ['해가 따뜻해', '점심때다', '오늘 손님 많다', '낮잠 자기 좋은 날'],
    dusk: ['노을 예쁘다', '하늘이 주황색', '퇴근 손님 온다', '저녁 냄새 난다'],
    night: ['밤하늘 반짝반짝', '벌써 깜깜해', '달이 붕어빵 같아', '밤에 먹는 붕어빵 최고'],
  };
  const SNOW = ['눈이 소복소복', '눈송이 하나 냠', '발이 시려', '눈사람 만들고 싶다'];
  const SHOP = [['리어카가 삐걱삐걱', '바퀴 기름칠 해야겠다'], ['천막 안은 따뜻해', '비닐 문이 펄럭'], ['우리 가게에 문이 생겼어', '간판이 커졌다'], ['2층 창문으로 골목이 다 보여', '계단 오르기 힘들다'], ['골목이 다 우리 가게야', '분점 손님도 많아'], ['빌딩도 붕어빵 모양이야', '시장님이 고양이래'], ['여기 섬 맞지?', '파도 소리 들려'], ['여기 우주 맞아?', '무중력 붕어빵…']];
  const MUSE = {
    kongi: { shy: ['하루는 지금 뭐 할까', '어서 오세요… 연습', '손님 앞에선 떨려', '꼬리가 자꾸 떨려', '용기 내야지', '자전거… 꼭 사 줄 거야'], brave: ['하루한테 자랑해야지', '오늘은 하나도 안 떨려', '어서 오세요! 잘했지?', '자전거까지 조금만 더', '손님들 다 좋아'] },
    cheese: ['배고프다', '하나만 먹어도 될까', '저 손님 단골이야', '수첩에 적어 둬야지', '오늘 소문 들었어?', '피자 붕어빵 개발 중', '치즈 붕어빵은 왜 없지'],
    mochi: ['오 분만 더', '방석 어디 갔지', '꿈에서도 굽는 중', '졸려', '앞발이 근질근질', '따뜻해서 잠 와'],
    nabi: ['오늘 노래는 뭘로', '목소리 최고 컨디션', '골목 끝까지 들리게', '새 노래 지었어'],
    danchu: ['붕어빵이 삐뚤어졌어', '줄은 반듯하게', '먼지 하나 없게', '치즈가 또 먹었네'],
    latte: ['반죽 온도 좋다', '오늘 반죽 최고', '불 조절이 생명', '대충은 없어'],
    kkamang: ['…', '(봉투 접는 중)', '…좋은 봉투', '(골골)'],
    bori: ['배달 백 건 가자', '골목 지름길 찾았어', '다리가 근질근질', '오늘 몇 바퀴 돌았지'],
    hodu: ['초코로 웃는 얼굴', '이번 붕어빵은 걸작', '서두를 거 없지', '그림 그리기 좋은 날'],
    byeol: ['별이 하나 떨어졌어', '오늘 별자리는 붕어', '구름이 별을 가려', '소원 빌어 볼까'],
  };
  const NB = {
    kongi: { cheese: ['치즈가 있어서 다행이야', '치즈는 안 떨린대'], mochi: ['모찌 또 졸아', '모찌 손 진짜 빠르다'], _: ['{n} 덕분에 힘나', '{n}{이} 웃었다'] },
    cheese: { kongi: ['콩이 많이 컸지', '콩이 오늘 잘한다'], mochi: ['모찌 깨워야 하나', '모찌 코 골아'], danchu: ['단추 무서워…', '단추가 노려봐'], _: ['{n}{이} 하나 줄까?', '{n} 오늘 멋있다'] },
    mochi: { _: ['{n}… 잘 자…', '{n}… 대신 해 줘…'] },
    danchu: { cheese: ['치즈, 그거 내려놔', '치즈 또 먹었지'], _: ['{n}, 줄 맞춰', '{n} 자리 정돈 좋아'] },
    _: { _: ['{n}{이} 열심이네', '{n} 오늘 컨디션 좋대'] },
  };
  // 하루 생일이 다가오면 (2026-12-10): 사흘 남았을 때부터 자주, 그 전엔 콩이만 가끔
  const BDAY = {
    near: { kongi: ['생일까지 {d}일', '{p}만 더…', '시간이 모자라', '오늘 많이 팔아야 해', '하루 생일 곧이야'], cheese: ['D-{d}! 많이 팔자', '생일 선물 대작전', '{p}만 사면 돼!'], mochi: ['생일… 안 졸게', '자전거… 힘낼게'], _: ['생일까지 {d}일!', '자전거 모으자!', '{p}까지 조금만!'] },
    today: { kongi: ['오늘이 생일이야', '하루야 축하해', '오늘 안에 꼭'], cheese: ['오늘이 그날이야!', '케이크는 내가 먹을게'], _: ['생일 축하해 하루!', '오늘이 생일이래!'] },
    late: { kongi: ['늦었지만 꼭', '하루가 기다려 줘', '{p}만 더…'], cheese: ['늦은 선물 작전!', '하루 친구들 또 왔어'], _: ['조금만 더!', '하루 친구들 최고!'] },
  };
  function bday(cat, ctx) {
    const d = ctx.left;
    if (d === null || d === undefined) return null;
    const near = d >= 0 && d <= 3, far = d > 3;
    if (far ? !(cat === 'kongi' && chance(0.12)) : !chance(0.45)) return null;
    const set = far ? { kongi: ['생일까지 {d}일', '자전거… 꼭 사 줄 거야'] } : d === 0 ? BDAY.today : d < 0 ? BDAY.late : BDAY.near;
    const list = set[cat] || set._ || set.kongi;
    const line = pick(list).replace('{d}', String(Math.max(0, d))).replace('{p}', ctx.part || '페인트');
    return ctx.part || !line.includes('만') ? line : null;
  }
  T.idle = function (cat, s, rt) {
    const ctx = T.ctx(s, rt, cat);
    return fresh(cat, () => {
      const r = Math.random();
      let core = bday(cat, ctx);
      if (core) { if (cat === 'mochi' || (cat === 'kongi' && ctx.cv < 6)) return `(${core}…)`; return endV(cat, ctx, core); }
      const muse = MUSE[cat] ? (cat === 'kongi' ? MUSE.kongi[ctx.cv >= 6 ? 'brave' : 'shy'] : MUSE[cat]) : MUSE.cheese;
      if (r < 0.2) core = pick(TOD[ctx.tod]);
      else if (r < 0.3 && ctx.snow) core = pick(SNOW);
      else if (r < 0.4) core = pick(SHOP[Math.min(ctx.shop, SHOP.length - 1)]);
      else if (r < 0.55 && ctx.nb) { const P = (NB[cat] || NB._), list = P[ctx.nb] || P._ || NB._._, n = NAME(ctx.nb); core = pick(list).replace('{n}{이}', J(n, '이', '가')).replace('{n}', n); }
      else if (r < 0.63 && ctx.outfit) core = pick([`이 ${ctx.outfit} 어때?`, `${ctx.outfit} 마음에 들어`, `${J(ctx.outfit, '이', '가')} 따뜻해`]);
      else core = pick(muse);
      if (cat === 'kongi' && ctx.cv < 3 && chance(0.5)) return `(${core}…)`;
      if (cat === 'mochi') return `(${core}…)`;
      if (cat === 'kkamang') return core.startsWith('(') || core === '…' ? core : `…${core}.`;
      const line = endV(cat, ctx, core);
      return chance(0.3) && [...line].length <= 12 ? `${hey(cat, ctx)} ${line}` : line;
    });
  };

  // ── 4. 고양이끼리 수다: [묻는 말, 대답] ─────────────
  const TOPIC = [
    { a: ['배고프지 않아?', '간식 시간 언제야?', '붕어빵 하나 먹을까?'], r: { cheese: ['완전 배고파!', '나 벌써 두 개 먹었지롱'], mochi: ['…먹고 잘래…'], danchu: ['안 돼. 줄 맞춰 놨어.'], kongi: ['나, 나도 조금…'], kkamang: ['…(끄덕)'], _: ['조금만!', '손님 먼저!'] } },
    { a: ['오늘 손님 많다', '골목이 북적북적', '줄이 길어졌어'], r: { kongi: ['떨리지만 괜찮아…!', '다 반가워…!'], nabi: ['내 노래 덕분이지~♪'], bori: ['배달도 늘었어!'], mochi: ['…잠깐 잘게…'], _: ['힘내자!', '좋은 날이다'] } },
    { a: ['하루 언제 와?', '하루 보고 싶다', '하루 자전거 잘 탈까?'], r: { kongi: ['고, 곧 올 거야…!', '내가 꼭 사 줄 거야'], cheese: ['콩이가 제일 기다려~'], byeol: ['별이 곧 온대.'], _: ['곧 오겠지', '자전거 얼른 모으자'] } },
    { a: ['눈 온다!', '밖에 춥지?', '손 시려'], r: { mochi: ['…방석 속으로…'], hodu: ['눈 그림 그려야지~'], bori: ['눈길 달리기 신나!'], _: ['난로 옆으로 와', '붕어빵이 따뜻해'] } },
    { a: ['이 옷 어때?', '나 오늘 멋있지?', '털 정리 했어'], r: { danchu: ['단정하군.'], cheese: ['완전 귀여워~'], kkamang: ['…(엄지)'], _: ['잘 어울려!', '최고야'] } },
    { a: ['졸리지 않아?', '하암…', '낮잠 자고 싶다'], r: { mochi: ['…나 이미 자는 중…'], latte: ['일할 땐 안 졸아.'], bori: ['난 하나도 안 졸려!'], _: ['조금만 참자', '이따 같이 자자'] } },
  ];
  T.chat = function (s, rt, a, b) {
    const ctx = T.ctx(s, rt, a), tp = pick(TOPIC.filter((q, i) => i !== 3 || ctx.snow));
    let qa = pick(tp.a); if (a === 'kongi' && ctx.cv < 3) qa = `저, 저기… ${qa}`; else if (a === 'mochi') qa = `…${qa}…`;
    const rb = pick(tp.r[b] || tp.r._);
    return [fresh(a, () => qa), fresh(b, () => rb)];
  };

  // ── 5. 돌아왔을 때 인사 (비운 시간마다) ─────────────
  const GREET = {
    short: { kongi: ['다, 다녀오셨어요…!', '어, 어서 오세요…!', '와, 왔다…! (꼬리 살랑)', '기, 기다렸어요…'], kongiBrave: ['어서 오세요! 기다렸다냥!', '왔다! 반가워요!', '헤헤, 금방 왔네요!'], cheese: ['왔어? 장사 잘했지롱~', '어머 벌써 왔네~', '왔다! 간식은?'], mochi: ['…어, 왔어…? 쿨', '…음냐… 안녕…'], nabi: ['어서 와~♪', '환영의 노래~♪'], danchu: ['왔군. 정리해 뒀다.', '시간 맞춰 왔네.'], bori: ['왔다! 마중 나갈게!', '헥헥, 반가워!'], _: ['어서 와!', '왔구나!', '반가워!'] },
    long: { kongi: ['보, 보고 싶었어요…!', '오래 기다렸어요…', '오, 오는 줄 알았어요…!'], kongiBrave: ['엄청 기다렸다냥!', '자랑할 거 많아요!', '보고 싶었다냥!'], cheese: ['어디 갔었어~ 소식 많아!', '돈 엄청 모였어!', '하나도 안 먹었어… 진짜야'], mochi: ['…자다 깼어… 반가워…', '…꿈에서 봤어…'], nabi: ['그리움의 노래~♪', '드디어 왔다~♪'], danchu: ['늦었군. 그래도 반갑다.', '가게는 반듯하게 지켰다.'], bori: ['기다리다 열 바퀴 돌았어!', '드디어 왔다!!'], _: ['오래 기다렸어!', '보고 싶었어!', '드디어 왔다!'] },
  };
  const GREET_TOD = { morning: '좋은 아침', day: '좋은 낮', dusk: '좋은 저녁', night: '늦은 밤이네' };
  T.greet = function (s, cat, awaySec) {
    const ctx = T.ctx(s, null, cat), G2 = GREET[awaySec > 3 * 3600 ? 'long' : 'short'];
    return fresh(cat, () => {
      const line = pick(cat === 'kongi' ? (ctx.cv >= 6 ? G2.kongiBrave : G2.kongi) : G2[cat] || G2._);
      return chance(0.3) && cat !== 'kongi' && cat !== 'mochi' && [...line].length <= 9 ? `${GREET_TOD[ctx.tod]}! ${line}` : line;
    });
  };

  // ── 우다다 외침: 몇 번 눌렀는지가 아니라 "얼마나 오래 이어 눌렀는지"로 (2026-12-09 사용자: 1초면 5번은 누르니까)
  // 3초 작게 → 10초 크게 → 20초 더 크게. 손을 떼면 한숨. 같은 고양이 작은 외침·한숨은 15초에 한 번
  const GAP = 1300, COOL = 15000;
  const run = { start: 0, last: 0, lv: 0, cat: null };
  const cool = {}, restCool = {};
  let unlockNext = false;
  T.pendUnlock = () => { unlockNext = true; };
  T.onTap = function (s, rt, cat) {
    const now = performance.now(), SC = NG.SCENE;
    if (now - run.last > GAP) { run.start = now; run.lv = 0; }
    run.last = now; if (cat) run.cat = cat;
    if (!cat || !SC || SC.panel) return;
    const ctx = T.ctx(s, rt, cat);
    if (unlockNext) { unlockNext = false; cool[cat] = now; SC.shout(cat, T.unlock(cat, ctx), 3); return; }
    const sec = (now - run.start) / 1000, lv = sec >= 20 ? 3 : sec >= 10 ? 2 : sec >= 3 ? 1 : 0;
    if (lv <= run.lv) return;
    run.lv = lv;
    if (lv === 1 && now - (cool[cat] || 0) < COOL) return;
    cool[cat] = now;
    SC.shout(cat, T.shout(cat, lv, ctx), lv);
  };
  T.tick = function (s, rt) {
    if (!run.last || run.lv < 1) return;
    const now = performance.now(); if (now - run.last <= GAP) return;
    const cat = run.cat, long = run.lv >= 2; run.lv = 0; run.last = 0;
    if (long && cat && NG.SCENE && NG.SCENE.face) NG.SCENE.face(cat, 'dizzy', 1.6); // 10초 넘게 우다다했으면 어질어질
    if (!cat || !NG.SCENE || NG.SCENE.panel || !Object.values(s.pos).includes(cat) || now - (restCool[cat] || 0) < COOL) return;
    restCool[cat] = now;
    NG.SCENE.say(cat, T.rest(cat, T.ctx(s, rt, cat)), 2.2, 3);
  };
})();
