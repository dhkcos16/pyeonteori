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

## 출시 전 체크

1. 콘솔에 앱 이름 `pyeonteori`로 등록 (다르면 `apps-in-toss.config.ts`의 `appName`을 맞추기)
2. 실데이터로 `data-pipeline/raw/<YYYY-MM>/*.json` 채우고 `npm run data` (주류 0건 검증이 테스트·빌드에 걸려 있음)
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
