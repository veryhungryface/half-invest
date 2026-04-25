# HALF·INVEST

사상 최고가(ATH) 대비 현재가가 **−40% 이하**(60% 라인)이거나 **−50% 이하**(절반)로 떨어진 종목을 알려주는 투자 모니터링 대시보드.

## 실행

```bash
npm install
npm run dev
# open http://localhost:3000
```

처음 실행 시 SQLite DB가 `data/app.db`에 생성되고 시드 워치리스트가 자동 입력됩니다. 상단 우측 **새로고침** 버튼을 누르면 모든 종목의 가격·ATH·알림 상태를 갱신합니다.

## 주요 기능

- **3-pane 트레이딩 데스크 레이아웃**: 좌측 워치리스트, 중앙 차트, 우측 알림 피드 + 종목 메타.
- **lightweight-charts** 기반 가격 차트, ATH·−40%·−50% 가로선 표시. 1M / 3M / 6M / 1Y / 5Y / MAX 범위.
- **알림 룰**: `ratio = price / ATH`. `ratio ≤ 0.5` → `half`, `0.5 < ratio ≤ 0.6` → `sixty`. 깜빡임 방지 히스테리시스(0.52 / 0.62).
- **브라우저 알림**: 페이지 첫 로드 시 권한 요청. 새로 트리거된 알림에 데스크톱 노티 발송.
- **워치리스트 CRUD**: 좌하단 "+ 종목 추가" 버튼으로 심볼 추가. 행 hover 시 ✕ 로 삭제.
- **자산군**: 미국주식 / 한국주식 / 암호화폐 / 원자재 / ETF / 외환.

## 시드 종목 (Yahoo Finance 심볼 규칙)

| 심볼 | 이름 | 자산군 |
|---|---|---|
| AAPL · NVDA · TSLA | Apple · NVIDIA · Tesla | 미국주식 |
| SPY | S&P 500 ETF | ETF |
| 005930.KS · 000660.KS · 035720.KS | 삼성전자 · SK하이닉스 · 카카오 | 한국주식(KOSPI) |
| 247540.KQ | 에코프로비엠 | 한국주식(KOSDAQ) |
| BTC-USD · ETH-USD | Bitcoin · Ethereum | 암호화폐 |
| GC=F · CL=F | 금 선물 · WTI 원유 | 원자재 |

추가 종목은 동일한 Yahoo Finance 심볼을 그대로 입력하면 됩니다 (예: `MSFT`, `QQQ`, `^GSPC`, `EURUSD=X`).

## 데이터 소스

Yahoo Finance 공개 차트 엔드포인트(`query1.finance.yahoo.com/v8/finance/chart`)를 직접 호출합니다. 자체 호스팅 서버에서 실행 시 별도 API 키는 필요 없습니다. 응답은 자산별로 LRU 캐시(시세 30s · 1Y/5Y 기록 1h · MAX 24h)에 저장되어 외부 호출량을 최소화합니다.

## 알림 임계 변경

`src/lib/alerts.ts` 상단의 상수를 조정하면 됩니다.

```ts
const HALF = 0.5;
const SIXTY = 0.6;
```

## v1 미포함

인증·다중 사용자, WebSocket 실시간 스트림, 이메일/SMS 알림, 백테스트, 모바일 반응형, 프로덕션 Docker 배포.
