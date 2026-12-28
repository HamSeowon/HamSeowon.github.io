# 진행 기록

## Phase 0. 준비 — 완료 (2026-12-27)

**한 일**
- `redesign` 브랜치에서 작업 (main은 건드리지 않음)
- 새로 만든 파일: `css/tokens.css`, `css/scenes.css` (둘 다 빈 파일, 아직 연결 안 함), `js/data/`
- 4.1 수정 5가지
  1. 이름: 히어로 `SELENE` / `HAM` 두 줄, 로고 `Selene Ham` (사례 페이지 로고도 통일), 저작권 표기는 `Seowon Ham` 유지
  2. 학위: `Data Science Major` + `Minor in Applied Financial Modelling`, 소개 문단의 `Modeling`을 `Modelling`으로 수정
  3. 지원 시기: `Open to Internships` / `Available May 2027`
- 이름 아래 한 줄(히어로 문구 = Phase 1 태그라인): `DATA SCIENCE + APPLIED FINANCIAL MODELLING STUDENT` (사용자 확정, 2026-12-28)
  4. Formspree ID: `xqpbnzww`
  5. 링크: 푸터(index, 사례 페이지)와 연락처의 LinkedIn·GitHub·이메일을 실제 주소로 교체
- `portfolio.html`을 `index.html#portfolio`로 넘어가는 리다이렉트로 변경
- 리다이렉트 후 프로젝트가 사라지지 않도록, 기존 프로젝트 카드를 `index.html`의 임시 `#portfolio` 섹션으로 옮김 (Phase 5에서 카세트 캐러셀로 교체)
- 점검 중 발견해서 고침: 사례 페이지가 폰(390px)에서 가로로 넘침(523px) → `.split-grid > * { min-width: 0 }` 추가

**점검 (9.3.1)**: 스크린샷은 `docs/checks/phase-0/`에 있음
- index, portfolio 리다이렉트: 3개 크기 모두 콘솔 에러 0개, 가로 스크롤 없음
- 사례 페이지: 가로 스크롤 없음. 콘솔 에러 1개는 Tableau Public 401 (`shared/DWXPD5Q77`). 배포 중인 main 사이트에서도 같은 에러가 나서 이번 변경과는 무관함. 사용자가 Tableau Public에서 대시보드 공개 설정을 확인해야 함

## Phase 1. 팔레트, 글꼴, 히어로 — 완료 (2026-12-28)

**한 일**
- `css/tokens.css`: 2.3장 변수 + 글꼴 변수 + 움직임 변수(`--ease-soft`, `--dur-*`, 진폭 12px, 주기 4초)
- `css/style.css`: 옛 색 변수를 팔레트 변수로 다시 연결 (규칙 자체는 재사용), 하드코딩된 색 6곳 교체, 버튼 기본 글자색을 `--ink`로
- 글꼴: Inter 제거 → Pretendard(본문), Archivo(제목), Fredoka(히어로만), Space Mono(라벨·코드). index와 사례 페이지 모두
- 내비 4개: About, Portfolio, GitHub, LinkedIn (사례 페이지도 같은 구성)
- 하늘 히어로(`css/scenes.css`): `--pal-2` → `--paper` 그라데이션, CSS 구름 5개, SELENE / HAM 금속 타이틀, 태그라인, 오브젝트 placeholder 6개(테니스공, 커피잔, 마티니잔, 핸드백, 푸딩, 스시)
- 기존 자기소개 문단과 버튼은 임시 `#about` 섹션으로 옮김 (Phase 2에서 소개 문장으로 교체). 초상 자리(SH)는 계획대로 비움
- `js/scenes.js`: Lenis(lerp 0.075) + GSAP ScrollTrigger 연결, 앵커 링크도 Lenis로 이동, 움직임 줄이기면 Lenis 끔
- CDN 버전 고정: gsap 3.12.5, lenis 1.1.13

**계획과 다르게 한 부분 (이유)**
- 태그라인: 하늘 위 흰 글씨는 대비 약 1.9:1이라, 검은 띠 위 흰 글씨(약 18:1)로 표시
- 오브젝트 6개 중 4개만 움직임: 1.1 "한 화면에서 움직이는 요소 5개 이상 금지"를 지키기 위해
- 폼 성공·실패 문구 색: 팔레트 밖 초록·빨강 대신 `--pal-4`·`--ink`
- 폰 타이틀 크기 22vw (14vw로는 너무 작음). 세부 폰 배치는 Phase 6

**점검 (9.3.1)**: 스크린샷은 `docs/checks/phase-1/`에 있음
- 3개 크기 × 3개 페이지: 콘솔 에러 0개 (사례 페이지 Tableau 401 제외), 가로 스크롤 없음, 팔레트 밖 색 없음
- 타이틀: 1440px에서 SELENE 712px, HAM 431px, 각각 한 줄
- Lenis: 휠 한 번에 scrollY가 252 → 781로 여러 프레임에 걸쳐 감속하며 따라감
- 움직임 줄이기: Lenis 꺼짐, 떠 있는 움직임 0개

## 남은 작업
- [ ] 히어로 오브젝트가 아직 6개 placeholder (Phase 3에서 9개로)
- [ ] Tableau 대시보드 401 문제 확인 (사용자: Tableau Public 공유 설정)
- [ ] 9.3 도구 중 Emil Kowalski, Impeccable, Taste 스킬은 아직 설치 안 됨 (Playwright는 Python 버전으로 대신 사용)
- [ ] Phase 1 ~ 8
