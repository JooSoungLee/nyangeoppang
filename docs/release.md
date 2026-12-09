# 구글 플레이에 올리는 법

> 지금 상태 (2026-12-06, 계정은 2026-12-09에 조직 계정으로 정함 → 0번): 앱은 빌드되고, 광고·결제는 **구글 시험용 값**으로 연결돼 있어요. 아래 "출시 전에 바꿀 것"을 하고 Play Console에 올리면 돼요.

## 0. 조직 계정으로 가기 (2026-12-09 정함: 개인 계정의 12명 × 14일 테스트를 못 구해서)

조직 계정은 **비공개 테스트 12명 × 14일 조건이 없어요** (2023-11 뒤에 만든 개인 계정에만 있는 조건). 대신 사업자와 D-U-N-S 번호가 필요해요. 순서가 중요해요: **사업자 등록 → D-U-N-S → Play Console 계정**. 개인 계정을 먼저 만들면 조직으로 바꾸기 번거로우니 기다렸다가 처음부터 조직으로 만들기.

| 순서 | 어디서 | 무엇을 | 걸리는 시간 (대략) |
|---|---|---|---|
| ① 사업자 등록 | 홈택스(hometax.go.kr) → 신청·제출 → 사업자등록 신청(개인) | 상호(예: 냥어빵 스튜디오), 사업장 주소(집 주소 가능), 업종 검색창에 "게임 소프트웨어" 또는 "응용 소프트웨어"로 찾아 고르기. 처음엔 **간이과세자**도 돼요 | 보통 며칠 |
| ② D-U-N-S 번호 | 한국은 **나이스디앤비(NICE D&B)**가 발급. 구글 Play Console 가입 화면의 "D-U-N-S 번호가 없나요?" 링크나 D&B 사이트에서 무료 신청 | 사업자등록증, **영문 상호·영문 주소**(도로명주소 영문 변환), 대표 이름·연락처. 회사 이름·주소를 ①과 똑같이 | 무료는 최대 30일쯤 (보통 1~2주) |
| ③ Play Console 조직 계정 | play.google.com/console → 조직 선택 | D-U-N-S 번호, 조직 이름·주소(D&B에 등록된 것과 **글자까지 같게**), 연락처 전화·이메일(공개됨), 25달러 | 신원·조직 확인 며칠 |
| ④ 결제 프로필 | Play Console → 설정 → 결제 프로필 | 사업자 정보, 정산받을 통장(사업자 명의나 대표 명의) | 바로 |

- 조직 계정은 개발자 이름·주소·연락처가 스토어에 **공개돼요**. 집 주소가 싫으면 비상주 사무실(공유오피스 주소) 쓰는 사람도 많아요. ①②③의 주소는 다 같아야 하니 처음부터 정하고 시작하기
- 인앱 결제로 돈을 받으면 **통신판매업 신고**(정부24, 구청)가 필요한지, 게임을 배급하는 사업자로 **게임제작·배급업 등록**(구청 문화체육 담당)이 필요한지 사업자 등록할 때 세무서·구청에 한 번 물어보기 (1인 개발자는 받는 곳마다 안내가 달라요)
- 게임 등급은 따로 받을 필요 없어요. Play Console의 콘텐츠 등급 설문(IARC)이 우리나라 게임물관리위원회 등급으로 인정돼요

## 1. 앱 빌드하기

이 PC에는 JDK 21과 안드로이드 SDK가 `%USERPROFILE%\android-dev`에 깔려 있어요 (다른 PC는 맨 아래 "새 PC").

```powershell
# 프로젝트 폴더에서 (PowerShell)
npm ci                 # 처음 한 번
npm run sync           # www/ 를 앱 안으로 복사 (웹 파일을 고칠 때마다)

cd android
$env:JAVA_HOME = "$env:USERPROFILE\android-dev\jdk"
$env:ANDROID_HOME = "$env:USERPROFILE\android-dev\sdk"
.\gradlew.bat assembleDebug     # 휴대폰 시험용 APK
.\gradlew.bat bundleRelease     # 플레이 스토어에 올릴 AAB
```

| 만든 파일 | 위치 | 어디에 |
|---|---|---|
| 시험용 APK | `android/app/build/outputs/apk/debug/app-debug.apk` | 내 휴대폰에 바로 깔기 |
| 출시용 AAB | `android/app/build/outputs/bundle/release/app-release.aab` | Play Console에 올리기 |
| 출시용 APK | `android/app/build/outputs/apk/release/app-release.apk` | (서명된 APK, 필요할 때만) |

- **Git Bash에서 `gradlew.bat`을 부르면 "not recognized"로 실패해요.** PowerShell에서 실행하기
- 플레이에 새 판을 올릴 때마다 `android/app/build.gradle`의 `versionCode`를 1씩 올리고 `versionName`도 바꾸기 (같은 번호는 다시 못 올려요)

### 휴대폰에 시험용 APK 깔기
- 방법 1: APK 파일을 휴대폰으로 옮겨서(카톡 나에게 보내기·USB) 눌러 설치. "출처를 알 수 없는 앱 허용"을 물으면 허용
- 방법 2: 휴대폰 개발자 옵션 → USB 디버깅 켜고 USB 연결 → `%USERPROFILE%\android-dev\sdk\platform-tools\adb.exe install -r app-debug.apk`

## 2. 서명 열쇠 (절대 잃어버리지 않기)

- 열쇠: `%USERPROFILE%\android-dev\nyangeoppang-release.jks`
- 비밀번호: `%USERPROFILE%\android-dev\nyangeoppang-signing.properties` (빌드가 자동으로 읽어요, `android/app/build.gradle` 맨 위)
- **둘 다 저장소에 올리지 않아요** (`.gitignore`). 대신 **두 곳 이상에 따로 보관하기** (USB, 개인 클라우드 등)
- Play Console에서 **"Play 앱 서명"을 쓰기** (기본값). 그러면 이 열쇠는 "업로드 키"가 되고, 잃어버려도 Google에 업로드 키 재설정을 요청할 수 있어요
- 다른 PC에서 빌드하려면 두 파일을 같은 위치에 복사하거나, `NYANG_SIGNING` 환경 변수에 properties 파일 경로를 넣기. properties 안의 `storeFile` 경로도 그 PC에 맞게

## 3. 출시 전에 바꿀 것

### 3-1. 광고 (AdMob)
1. https://admob.google.com 에서 앱 추가 (Android, 아직 스토어에 없음으로) → **앱 ID** (`ca-app-pub-…~…`)
2. 광고 단위 → **보상형** 하나 만들기 → **광고 단위 ID** (`ca-app-pub-…/…`)
3. 두 곳 고치기
   - `www/js/data.js` `D.ADMOB`: `appId`, `rewarded`, `testing: false`
   - `android/app/src/main/res/values/strings.xml` `admob_app_id`
4. `npm run sync` 후 다시 빌드
- **내 광고를 내가 여러 번 누르지 않기** (계정 정지 사유). 시험은 `testing: true`일 때만
- 스토어에 올린 뒤 AdMob에서 앱을 스토어와 연결하기
- 한국 이용자만이면 동의 창(GDPR)은 없어도 되지만, 유럽에도 내면 AdMob "개인 정보 보호 및 메시지"에서 동의 메시지를 만들어야 해요

### 3-2. 인앱 상품 (Play Console → 수익 창출 → 제품 → 인앱 상품)
- 상품을 만들려면 **결제 권한이 들어간 AAB를 한 번 올려야** 해요 (내부 테스트 트랙에 올리면 됨)
- 아래 ID를 **똑같이** 만들기 (`www/js/data.js` `D.PRODUCTS`와 같아야 함). 이름·설명은 그대로 붙여 넣어도 돼요

| 상품 ID | 이름 | 값(안) |
|---|---|---|
| `remove_ads` | 광고 없이 보상 받기 | 3,900원 |
| `supporter` | 단골 응원 팩 | 6,900원 |
| `outfit_kongi` | 콩이 빨간 목도리 | 1,900원 |
| `outfit_mochi` | 모찌 베레모 | 1,900원 |
| `outfit_cheese` | 치즈 요리사 모자 | 1,900원 |
| `theme_xmas` | 크리스마스 리어카 | 2,900원 |
| `theme_starry` | 별빛 리어카 | 2,900원 |
| `tip` | 만든 사람에게 붕어빵 사 주기 | 1,200원 (소비성: 여러 번 살 수 있음) |
| `starter` | 첫 장사 꾸러미 | 1,900원 (한 번만) |
| `nyang_s` | 냥 주머니 | 1,200원 (소비성) |
| `nyang_m` | 냥 보따리 | 3,900원 (소비성) |
| `nyang_l` | 냥 금고 | 9,900원 (소비성) |
| `lucky` | 행운의 복고양이 (번 돈 2배) | 9,900원 (한 번만) |

- 게임 화면의 값은 Play에서 받아 온 값으로 바뀌어요 (못 받으면 위 값)
- 결제 시험: Play Console → 설정 → **라이선스 테스트**에 내 구글 계정을 넣으면 돈이 안 나가는 시험 결제가 돼요

### 3-3. 그 밖에
- `www/privacy.html` 맨 아래 **문의 이메일** 칸 채우기 (지금은 `[문의 이메일을 적어 주세요]`)
- 바꾼 뒤 저장소에 push하면 개인정보처리방침 주소도 같이 바뀌어요 (아래 4번)

## 4. 개인정보처리방침 주소

Play Console에 주소가 꼭 필요해요. 이 저장소는 GitHub Pages로 공개돼 있어서 바로 쓸 수 있어요.

- 개인정보처리방침: `https://joosounglee.github.io/nyangeoppang/www/privacy.html`
- 웹에서 해 보기: `https://joosounglee.github.io/nyangeoppang/` (웹판은 광고·결제가 "시험용" 화면이에요)

## 5. Play Console 순서

1. **개발자 계정** 만들기: https://play.google.com/console (등록비 25달러, 한 번만). 신원 확인에 며칠 걸릴 수 있어요
2. **앱 만들기**: 이름 "냥어빵", 기본 언어 한국어, 게임, 무료
3. **앱 콘텐츠** (왼쪽 메뉴 "정책 → 앱 콘텐츠")
   - 개인정보처리방침: 위 4번 주소
   - 광고: **예, 광고가 있음**
   - 앱 액세스: 제한 없음 (로그인 없음)
   - 콘텐츠 등급: 설문 작성 (폭력·공포 없음, 사용자끼리 소통 없음, **디지털 구매 있음**)
   - 타겟층: **13세 이상**을 권해요. 13세 미만을 넣으면 "가족 정책" 대상이 돼서 광고 설정(어린이용 광고만)과 심사가 까다로워져요
   - 데이터 보안: 게임 자체는 아무것도 보내지 않고, **AdMob이 모으는 것만** 적으면 돼요. AdMob 공식 안내(https://developers.google.com/admob/android/privacy/play-data-disclosure)를 보고 그대로 체크 (기기 ID·앱 상호작용·진단 등, 암호화 전송 예, 삭제 요청 방법은 광고 ID 재설정)
   - 광고 ID: **예, 광고에 사용**
4. **스토어 등록정보**: `docs/store-listing.md`의 글 + `store/` 그림
   - 앱 아이콘 `store/icon-512.png`, 그래픽 이미지 `store/feature-1024x500.png`, 휴대폰 스크린샷 `store/screens/*.png` (1080×1920)
5. **테스트 → 출시**
   - **내부 테스트**: AAB 올리고 나(와 몇 명)에게 바로 깔아 보기. 광고·결제·알림을 실제 휴대폰에서 확인
   - **조직 계정이면** 내부 테스트로 확인한 뒤 바로 프로덕션(또는 소프트런치용 비공개 테스트)으로 올려요
   - (개인 계정이었다면) 2023년 11월 뒤에 만든 **개인 개발자 계정은 12명 이상이 14일 연속** 비공개 테스트에 참여해야 프로덕션을 신청할 수 있어요
   - 프로덕션 심사는 보통 며칠

## 6. 실제 휴대폰에서만 확인할 수 있는 것

**준비**: 결제는 Play에서 내려받은 앱에서만 돼요 (APK를 직접 깔면 결제 창이 안 떠요).
1. `versionCode`를 올리고 AAB 빌드 → Play Console → 테스트 → **내부 테스트** → 새 버전에 AAB 올리기
2. 테스터 목록에 내 구글 계정(휴대폰에 로그인된 것) 넣기 → "테스터 참여 링크"를 휴대폰에서 열고 "테스터 되기" → Play 스토어에서 설치
3. 설정 → **라이선스 테스트**에도 같은 계정 넣기 (결제해도 돈이 안 나가요. 결제 창에 "테스트 카드"가 보이면 맞음)
4. 광고는 `D.ADMOB.testing: true`로 한 번, 진짜 ID(`false`)로 한 번. 진짜 광고는 **내가 누르지 말고 보기만** (AdMob에서 내 휴대폰을 "테스트 기기"로 넣어 두면 안전)

**확인할 것**
- 보상형 광고가 나오고 끝까지 보면 보상을 받는지 (시험용 ID면 "Test Ad"가 떠요)
- 결제 창 → 받기 → 앱 껐다 켜도 남아 있는지, "구매 복원"
- 알림 허락 창, 가게를 비운 뒤 알림이 오는지
- 뒤로 가기 두 번 누르면 꺼지는지, 앱을 내렸다 올리면 "그동안 온 손님" 카드
- 글씨·버튼이 작은 화면(360px 폭)에서 잘리지 않는지

## 7. 새 PC에서
1. Node 20 이상, `npm ci`
2. JDK 21 (Adoptium Temurin) → `%USERPROFILE%\android-dev\jdk`
3. Android 명령줄 도구 → `%USERPROFILE%\android-dev\sdk\cmdline-tools\latest`, 그다음 `sdkmanager "platforms;android-37" "build-tools;37.0.0" "platform-tools"` (세미콜론이 든 이름은 cmd에서 쪼개지니 `--package_file=목록.txt`로)
4. `android/local.properties`에 `sdk.dir=C\:/Users/<이름>/android-dev/sdk` (역슬래시를 쓰면 "파일 이름 구문이 잘못되었습니다" 오류. 슬래시로)
5. 서명 열쇠 두 파일 복사 (위 2번)
- 2026-12-07 두 번째 PC에서 해 본 것: 명령줄 도구 `commandlinetools-win-17093898`부터 `sdkmanager`가 "Android CLI"로 바뀌어서 **플랫폼 이름이 `platforms;android-37.0`** (그냥 `android-37`은 "not found"). `--no-metrics`를 붙이면 사용법만 나오고 멈춰요. JDK 21은 `C:\Program Files\Eclipse Adoptium\jdk-21.0.11.10-hotspot`에 이미 있어서 그걸 `JAVA_HOME`으로 씀. `local.properties` 대신 PowerShell에서 `$env:ANDROID_HOME`만 넣어도 빌드됨. 이 PC엔 서명 열쇠가 없어서 시험용 APK만 만듦
