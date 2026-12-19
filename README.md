# 도장 만들기 · 직인 시안 스튜디오 (stamp-studio)

글자를 넣으면 실시간으로 굵고 둥근 손도장 직인 SVG가 생성되고, 투명 배경 PNG(512/1024/2048)·SVG로 저장하는 웹 도구.

- 라이브: https://newrangx.github.io/stamp-studio/
- 입력 즉시 렌더: 글자 수에 맞춰 자동 격자(2자 세로, 4자 2×2, 5~6자 2줄×3자, 7~9자 3×3 …) + 줄바꿈/격자 수동 선택
- 도장 모양: 둥근 사각 / 각진 사각 / 원형 / 타원형, 모서리 곡률·테두리 두께 조절
- 질감: SVG 필터(`feTurbulence` + `feDisplacementMap` 2단, 스페클 `feColorMatrix`+`feComposite`, `feGaussianBlur` 번짐)
- PNG 저장: 현재 글자만 담은 글꼴 서브셋(woff2)을 `@font-face`로 SVG 안에 base64 내장 → `Image`로 래스터화 (필터·글꼴 동일)
- ‘미니 상장에 넣기’: `localStorage['nr_stamp_last_png']`에 저장 후 https://newrangx.github.io/mini-cert-studio/ 로 이동

## 출처·참고
- 실물 도장 이미지 2종(당근서비스 2×3자 둥근 사각, 봉천동 크로키회)의 형태·비율·굵은 획·인주 색(#E5190F 계열)을 분석해 기본값에 반영
- 제작 UI 흐름은 donue.co.kr / stampng.com 참고 (도장 디자인 자체는 위 실물 스타일)
