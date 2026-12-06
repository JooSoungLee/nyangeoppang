# 냥어빵 — 겁쟁이 고양이의 붕어빵 가게

<p align="center"><img src="store/feature-1024x500.png" alt="냥어빵" width="720"></p>

겁 많은 고양이 **콩이**가 붕어빵을 팔아서, 자기를 살려 준 아이 **하루**에게 빨간 자전거를 사 주려고 해요.
그런데 하루만 오면 콩이는 숨어 버려요.

도트 그림 방치형 게임이에요. 안드로이드(구글 플레이) 앱으로 만들었고, 웹 브라우저에서도 그대로 돌아가요.

| | | | |
|---|---|---|---|
| ![](store/screens/01-hide.png) | ![](store/screens/02-shop.png) | ![](store/screens/04-crisis.png) | ![](store/screens/06-dex.png) |

## 바로 해 보기

- **웹에서 바로**: https://joosounglee.github.io/nyangeoppang/
- **PC**: `www/index.html`을 두 번 눌러 열면 끝이에요 (서버도 설치도 필요 없어요)
- **휴대폰**: `docs/release.md`대로 APK를 만들어 설치
- 웹에서는 광고·결제 대신 "시험용" 화면이 떠요 (실제로 돈이 나가지 않아요)
- 주소 뒤에 `?dev`를 붙이면 개발자 콘솔에서 `NG.dev.money(100000)`, `NG.dev.skip()`(하루 바로 부르기) 같은 시험 도구를 쓸 수 있어요

## 어떤 게임인가요

- 고양이 알바 셋: 겁쟁이 **콩이**, 자꾸 조는 **모찌**, 몰래 먹는 **치즈**
- 붕어빵 틀을 톡톡 누르면 빨리 구워지고, 안 눌러도 알아서 장사해요. 앱을 꺼 둬도 가게는 열려 있어요
- 하루가 가끔 찾아올 때마다 이야기가 한 칸씩 열려요 (1장 10회 + 프롤로그·고비 장면·엔딩)
- 콩이를 주문대에 세우면 용기가 쌓여요. 콩이가 받은 손님 돈만 자전거 저금통에 들어가요
- 업그레이드 5종, 메뉴 5종, 꾸미기 7종, 손님 도감 12명, 편지, 비밀 두 개(2·3장 예고)
- **어렵지 않게**: 실패·시간 제한·에너지 없음. 할 일은 늘 화면에 한 줄로 알려 줘요
- 광고는 "광고 보고 받기"를 직접 누를 때만. 이야기는 돈으로 팔지 않아요

자세한 기획은 [`docs/design.md`](docs/design.md)에 있어요.

## 만든 방법

- **그림**: 전부 코드로 그린 도트 (`www/js/art.js` 배경·이야기 그림, `www/js/art-hd.js` 고양이·사람·붕어빵·리어카). 장면 좌표는 160×150, 실제로는 4배 촘촘하게 그려요
- **음악·효과음**: Web Audio로 직접 만든 8비트 (`www/js/audio.js`)
- **글꼴**: [갈무리 Galmuri](https://github.com/quiple/galmuri) (SIL Open Font License 1.1)
- **앱**: [Capacitor](https://capacitorjs.com) 9. 번들러 없이 `<script>` 파일 여러 개가 `window.NG` 하나를 나눠 써요
  - 광고 `@capacitor-community/admob` · 결제 `@capgo/native-purchases` · 알림 `@capacitor/local-notifications` · 뒤로 가기 `@capacitor/app`

## 폴더

| 위치 | 무엇 |
|---|---|
| `www/` | 게임 전부 (앱 안에 그대로 들어가요) |
| `www/js/data.js` | 숫자·이야기·손님·상품 (게임을 고칠 때 제일 먼저 볼 곳) |
| `www/js/core.js` | 규칙 (굽기·손님·돈·비운 동안 계산) |
| `www/js/scene.js` · `art.js` · `art-hd.js` | 장면 그리기 · 도트 그림 |
| `www/js/ui.js` · `story.js` · `main.js` | 화면 · 이야기 상자 · 시작과 저장 |
| `www/js/platform.js` | 광고·결제·알림 연결 (웹에서는 시험용 화면) |
| `www/privacy.html` | 개인정보처리방침 |
| `android/` | 안드로이드 프로젝트 (Capacitor) |
| `tools/` | 균형 시뮬레이터, 화면 사진, 이야기 시험, 아이콘·스토어 그림 만들기 |
| `store/` | 스토어 아이콘·대표 그림·스크린샷 |
| `docs/` | 기획서, 출시 안내, 스토어 글 |
| `shorts/` | 유튜브 쇼츠용 장면 |
| `archive/` | 처음 만든 시험판 (2026-12-05) |

## 명령

```
npm ci                      # 처음 한 번
npm run sim                 # 균형 시뮬레이터: 며칠째에 무엇이 열리는지
npm run shot                # 화면 사진 17장 (shots/)
node tools/story-test.mjs   # 이야기 전체 시험 (프롤로그 → 고비 → 엔딩 → 2장 예고)
node tools/store-shots.mjs  # 스토어 스크린샷 (store/screens/)
npm run icons               # 앱 아이콘·스플래시·스토어 그림
npm run sync                # www/ 를 안드로이드 앱으로 복사
```

화면 시험은 Microsoft Edge를 화면 없이 띄워서 돌려요 (`tools/cdp.mjs`, 경로가 다르면 `EDGE` 환경 변수).
안드로이드 빌드·플레이 스토어 출시는 [`docs/release.md`](docs/release.md)를 봐 주세요.

## 라이선스

- 코드·그림·음악: 모든 권리는 만든 사람에게 있어요 (공개 저장소지만 오픈 소스 라이선스는 아니에요)
- 갈무리 글꼴: SIL Open Font License 1.1 (`www/fonts/OFL.txt`)
