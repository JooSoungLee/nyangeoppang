# 냥어빵 — Claude 작업 메모

> **사용자에게 하는 말은 처음부터 끝까지 전부 한국어로.** 작업 중간 안내까지 영어 한 문장도 쓰지 않기.

> **철칙: 게임이 어려우면 절대 안 된다** (2026-12-06 사용자). 실패·패널티·시간 압박·에너지 없음. 할 일은 목표 카드 한 줄 + 바로 가는 버튼. 새 기능도 "처음 하는 사람이 설명 없이 아는가"부터 보기.

## 무엇인가
- 겁 많은 고양이 콩이가 붕어빵을 팔아, 자기를 살려 준 아이 하루에게 빨간 자전거를 사 주는 **도트 방치형 게임**. 구글 플레이 출시가 목표
- GitHub 공개 저장소 `nyangeoppang` (2026-12-06 사용자: 공개). **커밋·push는 사용자가 하라고 할 때만** (처음 올린 건 사용자가 시킴)
- 기획 전체: `docs/design.md` / 출시 순서: `docs/release.md` / 스토어 글: `docs/store-listing.md`
- 예전 시험판(골목 붕어빵) 메모·사연이 정해진 과정: `docs/history-prototype.md`, 파일은 `archive/`
- 한번에 청첩장·RoomFit과는 **별개 프로젝트**

## 정해진 것 (2026-12-06 사용자와)
- 범위: **1장 완성 + 2·3장 예고만**. 1장을 끝까지 하는 사람이 없으면 2장은 만들지 않기
- 콩이는 아기 동생 알레르기 때문에 **스스로** 떠남 (누구 잘못도 아니게)
- 돈 버는 곳: 보상형 광고(누를 때만) + 인앱 결제(광고 없이 보상·응원 팩·옷·리어카 테마·만든 사람에게 붕어빵). **이야기는 돈으로 팔지 않기**, 꾸밈은 능력치 없음, 뽑기 없음
- 궁금하게 만드는 장치(다음 회 제목, 남은 시간, 도감 실루엣, 편지, 비밀, 입어 보기)는 `docs/design.md` 4번

## 시험 조건과 그만둘 기준 (2026-12-05 정함, 결과를 본 뒤 느슨하게 바꾸지 않기)
- 돈은 0원 전제. 시험 동안 광고비 쓰지 않기. 애드센스 승인이 오면 청첩장 돌잔치가 먼저
- 하나라도 걸리면 Claude가 "접으세요"라고 분명히 말하기
  1. 숏폼에 게임을 묻는 반응이 거의 없음 → 세는 법은 `docs/shortform-1.md` "모르는 사람 반응 세는 법"
  2. 소프트런치 D1 30%·D7 8%에 크게 못 미침
- **숏폼 숫자 확인 날짜**: 1번 12-09 밤, 2번 12-10 밤, 3번 12-11 밤 (각 3일 뒤). 사용자가 숫자를 알려 주면 기준대로 판단
- 유튜브 채널·숏폼 영상 기록은 `docs/history-prototype.md` "유튜브 채널"·"숏폼 도트 장면"

## 여는 법·명령
- PC: `www/index.html` 두 번 눌러 열기 (서버 필요 없음). 저장 `localStorage` `nyangeoppang:v1`
- `?dev`: 콘솔에서 `NG.dev.money(n)`, `skip()`(하루 바로), `visit(n)`, `away(초)`(비웠다 돌아온 것처럼), `game`
- `npm run sim` 균형 / `npm run shot` 화면 17장 / `node tools/story-test.mjs` 이야기 전체 시험(통과해야 함) / `node tools/store-shots.mjs` 스토어 스크린샷 / `npm run icons` 아이콘
- 화면 시험은 헤드리스 Edge(`tools/cdp.mjs`). **`msedge.exe`를 통째로 끄지 않기**. 소리가 필요한 건 `Runtime.evaluate`에 `userGesture: true`
- 웹 파일을 고치면 `npm run sync` 후 앱 빌드 (`docs/release.md` 1번). **Gradle은 PowerShell에서** (Git Bash에서 `gradlew.bat`은 실패)

## 코드 구조 (번들러 없음)
- `<script>` 여러 개가 `window.NG` 하나를 나눠 씀 (file://에서도, 시뮬레이터 Node vm에서도 돌게). 순서는 `www/index.html`
- `data.js` 숫자·이야기·상품 → `core.js` 규칙 → `art.js` 도트 그림 → `scene.js` 장면 → `audio.js` 소리 → `platform.js` 광고·결제·알림 → `story.js` 이야기 상자 → `ui.js` 화면 → `main.js` 시작·저장
- 장면은 160×150 작은 캔버스에 그리고 키움 (번지지 않게 `imageSmoothingEnabled = false`). 글씨는 큰 캔버스에 갈무리로
- Capacitor 플러그인은 `www/js/vendor/capacitor.js`(@capacitor/core 복사본)의 `capacitorExports.registerPlugin`으로 (`npm run vendor`)

## 숫자를 바꿀 때
- `data.js`를 고치면 **`npm run sim`으로 1장이 며칠에 끝나는지 확인**. 지금 5일째 아침 (3일보다 빠르거나 8일보다 느리면 다시 맞추기)
- 하루 방문 시간·조건(`D.VISITS`), 용기(`D.COURAGE`), 저금통(`D.PIGGY`, `D.BIKE_COST`), 하루 빨리 부르기(`D.CALL_HARU`)

## 출시 전에 사용자가 할 것 (자세히: `docs/release.md`)
- Play Console 개발자 계정(25달러), AdMob 앱·보상형 광고 단위 → `data.js` `D.ADMOB` + `strings.xml`
- 인앱 상품 8개를 같은 ID로 만들기, `www/privacy.html` 문의 이메일
- 개인 계정은 **12명 × 14일 비공개 테스트** 뒤에 프로덕션 신청
- 서명 열쇠는 `%USERPROFILE%\android-dev\nyangeoppang-release.jks` + `nyangeoppang-signing.properties` (**저장소에 올리지 않기, 따로 백업**)

## 일부러 안 한 것
- 정확한 알람 권한(`SCHEDULE_EXACT_ALARM`): Play 정책상 알람·달력 앱 전용이라 매니페스트에서 뺌. 알림은 대략적인 시간에 와요
- 배너·전면 광고, 뽑기, 에너지 제한, 순위표·채팅 (개인정보·어렵지 않게 원칙)
- 13세 미만 타겟 (가족 정책 심사가 까다로워짐)

## 최근 작업 기록
### 2026-12-06 냥어빵 첫 판
- 시험판을 접고 새로 만듦: 도트 그림·8비트 음악 전부 코드로, 1장 이야기(프롤로그·하루 방문 10회·고비 장면·엔딩) + 2·3장 예고, 업그레이드·메뉴·꾸미기·도감·편지·비밀·출석·오늘의 할 일·손님 몰려오기·입어 보기
- 안드로이드: Capacitor 9, 디버그 APK·서명한 AAB 빌드 확인, 스토어 그림·스크린샷 7장
- 확인: `story-test.mjs` 전부 통과, 화면 사진, 균형 시뮬레이터, 에뮬레이터(안드로이드 15)에서 켜지는지
- **남은 것**: 실제 휴대폰에서 광고·결제·알림 (`docs/release.md` 6번), 사용자가 직접 해 보고 "다음 날 또 열고 싶은지"
