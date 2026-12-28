# 당 몇 조각

AI가 저당이라고 추천한 식품의 당류를 공식 영양성분 자료로 확인해 각설탕으로 보여 주는 휴대폰 웹입니다.

![첫 화면](docs/week.jpg)

## 누가 언제 여나

AI에게 "당 적은 그래놀라 추천해 줘"라고 묻고 마트에 간 사람이, 추천받은 제품을 장바구니에 담기 전에 엽니다. 질문을 고르면(`/q/…`) AI가 추천한 이름과 1회 분량의 당류가 나오고, 자료에서 찾지 못한 이름은 따로 알립니다.

배포: https://leesean2.github.io/dang/ (GitHub Pages). 매주 화요일 GitHub Actions가 AI 답을 받아 다시 빌드합니다.

## 실행

```bash
npm install
cp .env.example .env   # GENRANK_API_KEY 입력
npm run sync           # AI 답 받기
npm run build && npm start
npm test
```

## GenRank API (`https://www.genrank.com/api/v2`)

| 경로 | 쓰임 |
|---|---|
| `GET /runs` | 완료된 측정 주 |
| `GET /models` | AI 모델 이름 |
| `GET /questions/{slug}/results` | 추천 이름과 답 원문. 당류를 말한 줄만 120자까지 저장 |

## 자료

- 영양 값: [전국통합식품영양성분정보(가공식품) 표준데이터](https://www.data.go.kr/data/15100066/standard.do). `data/products.json`의 값은 2026-12-28에 조회 화면에서 옮겼습니다. AI가 추천한 제품에 더해, AI 답에 없던 잘 알려진 시리얼, 단백질바, 두유도 넣고 화면에 따로 표시합니다.
- 1회 분량은 분류별로 그래놀라·과자 30g, 두유 200ml입니다. 각설탕 1조각은 당류 3g입니다.
- AI 이름과 제품의 연결은 사람이 확인한 별칭의 정확 일치만 씁니다.
