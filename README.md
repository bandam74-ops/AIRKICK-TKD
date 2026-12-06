# 에어킥 태권도장 (AIR KICK Taekwondo)

정적 홈페이지 (GitHub Pages) — https://bandam74-ops.github.io/AIRKICK-TKD/

## 구조 (로드맵 기준)
- `index.html` — 1P 에어킥 / 2P 연혁 / 3P 단체 (+명예의 전당) / 4P 수련생 / 5P AK TEAM
- `team-poomsae.html` — 선수단(자유품새단): 소개 · 단원 · 대회 기록 · 입단 신청 · AK FORM 지도법
- `team-demo.html` — 시범단
- `ak-student.html` — 출석 체크 · AK 포인트(스탬프) · 명예의 전당 · 훈련일지 · 경력관리 · 규칙
- `ak-consult.html` — 상담: 입관 상담(수련비 안내) + 2트랙 (TRACK 1 대학입시 분석 = taekwondo-admission, TRACK 2 태권잡스 = taekwonjobs 사이트 임베드)
- `ak-operator.html` — 운영자 (직책별 업무 · 업무 분담표 · 주장진 역할 · 운행/정차 구역 · 청소 · 입관 상담 매뉴얼 · 수련생 체크 · 스탬프 · 업무체크)
- `assets/js/ak-data.js` — 상점/벌점 규칙, 등급제, 운행 루트, 청소 배분 데이터
- `assets/js/ak-app.js` — 출석 · 포인트 계산기 · 청소 · 운행 · 단원 프로필 동작

## 담당
허찬회 코치 「에어킥 홈페이지 아이디어」 반영: 시범단, 운행, 청소, 수련생 개인 데이터, 규칙, 출석, AK 포인트, 1P 상담 카드 버튼.
「에어킥 웹 추가사항」 반영: 1P 문구 · 수업 목록, 선수단 페이지 전면 개편(AK FORM), 지도진 업무 분담표 · 주장진 역할 · 정차 구역 · 입관 상담 매뉴얼, 수련비, 훈련일지 개편, 경력 이름/종목, AK 포인트 스탬프.

출석/포인트/청소 데이터는 시연용으로 브라우저(localStorage)에만 저장됩니다. 실제 운영에는 로그인과 서버 저장이 필요합니다.
