# OG 카드 렌더

`public/og.png`(1200×630)를 코드로 재현한다. 디자인 토큰은 `DESIGN.md`와 `src/app/globals.css`를 따른다.

```sh
npm run og:build        # = node scripts/og/render.mjs
```

- 결과물: `public/og.png` (Vercel이 정적 파일로 서빙, `src/app/layout.tsx`의 `openGraph.images[0].url`이 이 경로)
- 카드 마크업: `scripts/og/card.html` — 1200×630 고정, 외부 CDN 없음
- 폰트: `scripts/og/fonts/geist-latin.woff2`, `geist-mono-latin.woff2` (Geist, SIL Open Font License 1.1, Google Fonts에서 내려받음). 한글은 로컬 `Noto Sans CJK KR` 폴백.
- 렌더 요구사항: Node + Playwright 브라우저, `fonts-noto-cjk` (`fc-match "Noto Sans CJK KR"`로 확인). 없으면 스크립트가 설치 명령을 출력하고 exit 1.
- 스크립트가 스스로 검증한다: 폰트 로드, 이미지 로드, `[data-fit]` 넘침 0, 문서 크기, PNG 헤더 1200×630.
