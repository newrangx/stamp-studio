# 도장 만들기 · 직인 스타일 스튜디오 (stamp-studio)

글자를 넣으면 실시간으로 도장 직인 SVG가 만들어지고, 투명 배경 PNG(1024×1024 고정)·SVG로 저장하는 웹 도구.

- 라이브: https://newrangx.github.io/stamp-studio/
- **도장 크기: 표준 15mm 하나로 고정** (사이즈 선택 UI 없음)
- **도장 모양 2종**: 사각형 / 동그라미(원형)
- **디자인 스타일 5종** — 실제 글자로 렌더된 썸네일을 눌러 바로 비교·선택
  1. 손도장 — 구기(Gugi) · 굵고 귀여운 지글지글 인주 질감(실물 레퍼런스 `당근서비스` 계열)
  2. 기본 직인 — 노토 산스 KR 900 · 깔끔한 고딕, 둥근 모서리
  3. 옛날 도장 — 조선궁서체(눈누) · 고풍, 전통 인장식 세로 열 오른쪽→왼쪽 배치
  4. 관인 · 법인 — 햄렛(Hahmlet 900) · 반듯한 명조 직인, 사각형·원형 모두 두 줄 테두리
  5. 동글 손글씨 — 주아(Jua) · 좌표·글자 크기를 살짝 흔든 캐주얼 손맛(transform 회전은 쓰지 않음: Chrome에서 회전된 SVG 텍스트에 가는 잔상 줄이 생기는 버그 회피)
- 입력: Enter 줄바꿈, 글자 수에 맞는 자동 격자(2자 세로/가로, 4자 2×2, 5~6자 2×3, 7~9자 3×3 …) + 격자 수동 선택
- 세부 조정(접기): 획 굵기 · 테두리 두께 · 지글지글 거친 정도 · 인주 알갱이 · 번짐 · 무늬 다시 뽑기
- 인주 색: 인주 빨강·진홍·주홍·청인·흑인·직접 선택
- 질감: SVG 필터(`feTurbulence` + `feDisplacementMap` 2단, 스페클 `feColorMatrix`+`feComposite`, `feGaussianBlur` 번짐)
- 저장: PNG는 1024×1024px 고정 투명, SVG는 벡터(글꼴을 base64로 내장해 어디서나 같은 모양)
- 글꼴 로딩: 구기·주아·노토 산스 KR·햄렛 = Google Fonts(무료, 저장 시 `text=` 서브셋 woff2를 SVG에 내장) / 조선궁서체 = 눈누·조선일보 무료 배포 원본 woff를 jsDelivr에서 받아 `FontFace`로 등록하고, 저장 시 원본 그대로 내장(초기 렌더 뒤 백그라운드 로드)
- ‘미니 상장에 넣기’: 1024px PNG를 `localStorage['nr_stamp_last_png']`에 저장 후 https://newrangx.github.io/mini-cert-studio/ 로 이동
- 최근 만든 도장: 설정 스냅샷만 `localStorage['nr_stamp_recent']`에 저장(최대 6개), 미리보기는 SVG로 즉석 렌더

## 출처·라이선스
- 실물 도장 이미지 2종(당근서비스 2×3자 둥근 사각, 봉천동 크로키회)의 형태·굵은 획·인주 색(#E5190F 계열)을 분석해 기본값에 반영
- Google Fonts: Gugi, Jua, Noto Sans KR, Hahmlet (SIL Open Font License)
- 조선궁서체: (주)조선일보사 무료 배포 서체, 눈누 등록 (`@noonnu/chosun-gs` 패키지와 동일 원본 `noonfonts_20-04@1.0/ChosunGs.woff`)
- 제작 UI 흐름은 donue.co.kr / stampng.com 참고 (도장 디자인 자체는 위 실물 스타일)
