# 편털이 내 주변 편의점 서버 (Cloudflare Worker)

앱이 보낸 위치 근처(반경 1km)의 CU·GS25·세븐일레븐·이마트24 매장을 카카오 로컬 API로 찾아서 돌려줘요.
카카오 REST API 키를 앱 번들에 넣지 않으려고 이 서버를 거쳐요. 말문트기 `server/`와 같은 방식이에요.

- `GET /nearby?lat=37.501&lng=127.039` → `{ radius: 1000, stores: [{ id, brand, name, distance, address, placeUrl }] }`
- 좌표는 약 100m 단위로 뭉개서 조회하고, 저장·로그하지 않아요. 같은 지점은 10분 캐시
- 허용 Origin(`wrangler.toml`의 `ALLOWED_ORIGINS`)에서 온 요청만 받아요
- 요청 제한: IP당 1분 20회, 전체 1분 600회

## 배포

1. [카카오 developers](https://developers.kakao.com)에서 애플리케이션을 만들고 **REST API 키**를 복사 (카카오맵/로컬 API 사용 설정)
2. ```bash
   cd server
   npm install
   npx wrangler login                       # 말문트기와 같은 Cloudflare 계정
   npx wrangler secret put KAKAO_REST_API_KEY   # 1번 키 붙여넣기
   npm run deploy                           # → https://pyeonteori-nearby.<계정>.workers.dev
   ```
3. 루트 `.env.production`의 `VITE_NEARBY_API_URL`에 배포 주소를 넣고 `npm run build`
   (비워 두면 앱에서 '내 주변' 탭이 숨겨져요)

## 개발

```bash
npm test        # 핸들러 단위 테스트 (카카오 호출은 가짜로)
npm run dev     # 로컬 Worker (.dev.vars 에 KAKAO_REST_API_KEY=...)
```
