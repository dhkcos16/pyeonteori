# 편털이 (pyeonteori) — 편의점 1+1 · 2+1 꿀템 파인더 앱인토스 미니앱

CU · GS25 · 세븐일레븐 · 이마트24 행사 상품을 초성으로 찾고, 개당 실질가·4사 최저가를 비교하고,
통신사 할인까지 더한 "오늘 아낀 금액"을 계산·공유하는 CSR 미니앱입니다.

## 개발

```bash
npm install
npm run dev        # 브라우저 + 앱인토스 devtools(mock SDK, AIT 패널)
npm run data       # raw → 정규화·주류 제외 → data-pipeline/output + frontend/public/data
npm test           # 초성·가격계산·주류필터·파이프라인 단위 테스트
npm run build      # data → tsc → vite build → ait build (pyeonteori.ait 생성)
npm run build:web  # .ait 없이 dist/ 만
npm run deploy     # 콘솔 업로드 (API 키 필요, 사용자 PC에서)
```

## 내 주변 편의점

'내 주변' 탭에서 **내 위치로 찾기**를 누르면 반경 1km 안의 4사 편의점을 브랜드별로 가장 가까운 매장 하나씩 보여주고, 그 편의점에서 이번 달 살만한 행사 3개(꿀템 → 타사보다 싼 것 → 한 세트에 많이 아끼는 것)를 골라줘요.

- 위치: 버튼을 눌렀을 때만 `Device.getLocation`으로 요청 (진입 직후 권한 요청 없음). 거절하면 권한 안내 → 그래도 거절이면 '편의점 골라 보기'로 우회. 토스 앱 밖에서는 브라우저 위치 API
- 매장 검색: `server/` (Cloudflare Worker → 카카오 로컬 API). 배포 방법은 [server/README.md](server/README.md)
- `VITE_NEARBY_API_URL`이 비어 있으면 출시 빌드에서 탭이 숨겨져요. 개발 서버와 `VITE_NEARBY_DEMO=true` 빌드는 예시 매장으로 화면을 보여줘요(출시 빌드에서는 쓰지 마세요)
- 지표: `nearby_search`(stores 수), `nearby_denied`, `cart_add`(from: nearby)
- 콘솔 앱 정보에 위치 권한 사용 목적("근처 편의점 찾기")을 적어 주세요

## 실데이터 넣기 (CSV)

편의점 4사는 공개 API가 없어요. 자동 수집은 각사 약관 확인 뒤에 붙이고, 지금은 표로 정리한 행사 목록을 넣어요.

1. `data-pipeline/input/_template/deals.csv` 를 복사해 `data-pipeline/input/2027-01/cu.csv` 처럼 둠 (엑셀·구글 시트에서 'CSV UTF-8'로 저장)
2. 열: `편의점, 상품명, 행사(1+1|2+1), 정상가, 카테고리(선택), 꿀템(선택: Y)` — 머리글 순서·영문(brand,name,promo,price) 무관
3. `npm run import -- 2027-01` → `raw/2027-01/*.json` (잘못된 행은 줄 번호와 함께 알려 주고 건너뜀)
4. `npm run data -- 2027-01` → 주류 제외·정규화·최저가 비교 → 배포 JSON
5. `npm test` 로 주류 0건 확인 후 `npm run build`

## 출시 전 체크

1. 콘솔에 앱 이름 `pyeonteori`로 등록 (다르면 `apps-in-toss.config.ts`의 `appName`을 맞추기)
2. 실데이터를 위 'CSV' 방법으로 넣고 `npm run data` (주류 0건 검증이 테스트·빌드에 걸려 있음)
3. 자연 유입 500명 전에는 `.env.production`의 `VITE_ENABLE_IN_APP_ADS=false` 그대로. 이후 배너·리워드 광고 그룹 ID를 넣고 `true`
4. `npm run build` → `npm run deploy` 또는 콘솔에 `pyeonteori.ait` 업로드
5. 콘솔 QR(`intoss-private://pyeonteori`)로 토스 앱에서 확인: 뒤로가기(장바구니 → 목록 → 종료), 영수증 공유, 새로고침 후 장바구니 유지
6. 앱 정보(전체이용가)와 번들 함께 검수 요청

## 구조
| 경로 | 내용 |
| --- | --- |
| `shared/types/deal.ts` | DealItem · DealDataset · CartItem · RawDeal 타입 |
| `shared/utils/chosung.ts` | 초성 추출·검색 (`ㅋㄹ` → 콜라) |
| `shared/utils/price-calc.ts` | 개당 실질가, 세트 계산, 통신사 할인(1,000원당 100원, 최대 10%), 장바구니 합계, 4사 최저가 |
| `data-pipeline/scripts/alcohol-filter.ts` | 주류·담배 제외 (설계서 키워드 + 주류 브랜드명 보강, 무알콜도 기본 제외) |
| `data-pipeline/scripts/group-compare.ts` | 상품명 정규화 키 (제조사 접두어·표기 흔들림 제거) |
| `data-pipeline/scripts/normalize.ts` | 행사·카테고리 파싱, id 부여, 중복 제거, 주류 누출 시 빌드 중단 |
| `data-pipeline/raw/2026-12/*.json` | **샘플 데이터 (가격은 예시)** — 실데이터 수집기가 같은 형식으로 채우면 됨 |
| `frontend/src/pages` | HomeTab(행사 찾기) · HoneyTopTab(꿀템·비교) · CartSheet(장바구니·체크리스트·정산) |
| `frontend/src/components` | DealCard · SavingsBanner · ReceiptModal · AdBanner · Toast |
| `frontend/src/stores/useCartStore.ts` | Zustand persist: 장바구니·찜·통신사 (달이 바뀌면 장바구니 초기화) |
| `frontend/src/lib/toss.ts` | SDK 호출 모음(말문트기와 같은 방식): 지표 `Analytics.log`, `Share.createLink`+`sendMessage`, `Clipboard`, 햅틱, 배너 `TossAds.attachBanner`, 보상형 광고 — 토스 앱 밖에서도 대체 동작 |
| `apps-in-toss.config.ts` | appName · 클립보드 쓰기 권한 · 내비게이션 바 |

## 환경 변수 (`.env.example` → `.env.production`)
- `VITE_ENABLE_IN_APP_ADS` — 자연 유입 500명 전에는 `false`. `true`면 배너 지면과 꿀템 TOP 리워드 잠금이 켜짐
- `VITE_BANNER_AD_GROUP_ID`, `VITE_REWARDED_AD_GROUP_ID` — 콘솔 발급 광고 그룹 ID (개발 서버에서는 리워드 테스트 ID 자동 사용)
- `VITE_DATA_URL` — CDN JSON 주소 (비우면 번들 내 `data/deals-latest.json`)

지표 이벤트: `cart_add`, `cart_checkout_preview`, `receipt_shared`, `honey_unlock`, `search`

## 정책 체크
- CSR SPA (SSR 없음), `eval`·외부 `location.replace` 미사용
- 상품 이미지 없이 카테고리 이모지 + 타이포 카드 (핫링크·저작권 리스크 없음)
- 진입 시 바텀시트 강제 노출 없음, 장바구니는 history 한 칸 → 시스템 뒤로가기로 닫힘
- 배너 광고는 위아래 24px 여백, 플래그 off 시 렌더링 안 함
- 통신사 할인은 "예상치" 안내 문구 표시

## 남은 일

- 실데이터 수집기 (편의점별 행사 페이지 → `RawDeal[]`), 이용약관·출처 표기 검토
- CDN 업로드 (`.github/workflows/deals-data.yml` 마지막 단계 주석 해제 + 시크릿)
- 번들 크기: TDS·SDK 포함 약 1.2MB(gzip 390KB). 필요하면 코드 분할

## 소리 (ElevenLabs)

효과음(담기·영수증·절약)과 매달 꿀템 음성 브리핑(약 1분)은 ElevenLabs로 **미리 만들어** 앱에 넣어요. 사용자가 들을 때는 API를 부르지 않아요.
키는 환경변수로만 쓰고 파일·커밋에 넣지 않아요. 클라우드에서는 ElevenLabs에 접속이 안 돼서 PC에서 실행해요.

```powershell
$env:ELEVENLABS_API_KEY = "키"      # PowerShell (이 창에서만 유효)
npm run voice -- --sfx              # 효과음 3개 → frontend/public/sounds/ (한 번만)
npm run data -- 2026-12             # 이번 달 데이터
npm run voice -- 2026-12            # 브리핑 → frontend/public/audio/ + data/briefing-latest.json
npm run voice -- --dry              # 키 없이 대본만 확인
```

- 보이스는 기본(프리메이드) 보이스만 써요. 실존 인물·성우 목소리 복제는 쓰지 않아요. `ELEVENLABS_VOICE_ID`로 바꿀 수 있어요.
- 소리는 버튼을 눌렀을 때만 나와요. 헤더의 🔊 버튼으로 효과음을 끌 수 있어요.
- 브리핑 음성은 데이터 달과 맞을 때만 꿀템 탭에 보여요. 매달 데이터를 바꾸면 브리핑도 다시 만들어 주세요.
- 소리 파일이 없으면 효과음은 조용히 넘어가고 브리핑 카드는 숨겨져요.

## 글꼴

영문·숫자는 Geist, 한글은 Pretendard를 앱에 직접 넣었어요 (`frontend/src/assets/fonts/`, 둘 다 SIL OFL, 라이선스는 frontend/public/licenses/).
Pretendard는 KS X 1001 한글 2,350자 + 영문·자모·기호와 지금 데이터에 나오는 글자만 남긴 서브셋(약 440KB)이에요.
제목·큰 숫자는 Paperlogy(OFL, 원본 `fonts-src/paperlogy/`)를 쓰고, 화면 문구 글자만 남긴 서브셋(굵기 2개, 각 22KB)이에요. 화면 문구를 바꾸면 `python tools/subset-fonts.py`로 다시 만드세요.
새 상품명에 드문 글자가 생기면 그 글자만 시스템 글꼴로 보여요. 다시 만들려면 `pyftsubset`(fonttools)로 원본 PretendardVariable.woff2를 서브셋하세요.
