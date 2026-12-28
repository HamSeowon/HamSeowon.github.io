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

### Phase 1 수정 — 비눗방울 타이틀, 하늘 사진, 별 (2026-12-28)
- 타이틀: 금속 질감 → 흰색 투명 비눗방울 이미지(`assets/hero/title-*.webp`). 글자 모양은 Sniglet ExtraBold(OFL), `tools/render_bubble_title.py`로 생성. Fredoka 제거
- 배경: CSS 구름 → 사용자가 고른 하늘 사진(`assets/hero/sky.webp`). 원본이 735×486이라 확대해서 사용
- 오른쪽 아래 코너에 흐릿한 별 7개(SVG, `--pal-2` + 흰색). 별과 겹치지 않게 마티니잔 위치를 옮김
- 스크린샷: `docs/checks/phase-1/phase-1b_*`

### Phase 1 수정 2 — 가운데 정렬, 떠다니는 별·비눗방울 (2026-12-28)
- index 상단바의 상자·검은 선·로고 제거, 링크 4개를 가운데로 (폰에서도 햄버거 없이 4개 모두 보임, 스크롤하면 함께 올라감). 사례 페이지 상단바는 그대로
- 타이틀과 태그라인 가운데 정렬, 태그라인은 검은 띠 없이 흰 글씨 + 청회색 그림자 (사용자 선택, 흰 글씨라 대비가 낮음)
- 오브젝트 placeholder 6개 제거 → 사용자 그림 6장에서 오려낸 `assets/hero/float-*.webp` 23개 배치 (폰 19개). `tools/cut_floaters.py`로 생성
- 1.1의 "움직이는 요소 5개 이상 금지"는 사용자 요청으로 히어로에서는 적용하지 않음. 움직임 줄이기 설정이면 멈춤
- 스크린샷: `docs/checks/phase-1/phase-1c_*`

### Phase 1 수정 3 — 새 오브젝트, 테니스 라켓과 공 (2026-12-28)
- 오브젝트 교체: 헤드폰, 커피, 클립, 큰 비눗방울, 은은한 별 2종 추가 / 파란 별, 물결 고리 제거. 데스크톱 22개, 폰 20개
- 라켓과 테니스공은 왼쪽 아래 코너에 고정 배치. 받은 이미지가 워터마크가 있는 Adobe Stock 미리보기라서 쓰지 않고 `tools/render_tennis.py`로 직접 렌더링 (공은 형광 연두, 사용자 요청으로 팔레트 밖 색)
- 다음 단계 계획: `docs/BALL_GUIDE_PLAN.md` (Phase 2~4를 공 하나로 이어지는 흐름으로 묶음)
- 스크린샷: `docs/checks/phase-1/phase-1d_*`

### Phase 1 수정 4 — 1c 구도로 되돌림 (2026-12-28)
- 오브젝트와 구도를 수정 2(1c)로 되돌리고 큰 별을 8개 → 5개로 줄임. 데스크톱 21개, 폰 17개
- 테니스 라켓은 오른쪽 위 코너(손잡이가 화면 밖으로), 테니스공은 왼쪽 아래 코너
- 상단 링크와 태그라인: 같은 글꼴(Pretendard 700, 0.95rem)·흰색, 태그라인 그림자 제거, 위치를 더 아래로
- 수정 3에서 만든 헤드폰·커피·클립 등(`float-headphones` 등)은 화면에서 뺐지만 파일은 남겨 둠
- 스크린샷: `docs/checks/phase-1/phase-1e_*`
- 추가 조정: 오브젝트 불투명도 0.65 (테니스공 0.85), 상단 링크 대문자, 링크·태그라인 굵기 700 → 500. 스크린샷 `phase-1f_*`

## Phase 2~4 첫 장면: 공이 라켓에 맞고 튕김 (2026-12-28)
- 라켓이 공을 치는 구간은 스크롤 속도와 상관없이 실제 속도(약 1.5초)로 재생. 들어 올림 → 비스듬한 면으로 내리침 → 순간 멈춤 → 끝까지 휘두름, 빛살·잔상·타이틀 흔들림 추가
- `js/ball.js`: 데스크톱·태블릿은 화면을 고정하고 스크롤로 진행(화면 약 1.9개 길이), 폰은 처음 한 번 자동 재생(약 3.5초), 움직임 줄이기는 정지 화면
- 공 이미지를 색(회전)과 빛(고정)으로 나눔. 상단 링크는 히어로 안으로 옮겨 함께 사라짐
- `index.html#portfolio`로 바로 들어와도 고정 구간 길이를 반영해 올바른 위치로 감
- 스크린샷: `docs/checks/phase-2/`

## 남은 작업
- [ ] `docs/BALL_GUIDE_PLAN.md` 구현 (소개 문장 4~6은 사용자 작성 필요)
- [ ] Tableau 대시보드 401 문제 확인 (사용자: Tableau Public 공유 설정)
- [ ] 9.3 도구 중 Emil Kowalski, Impeccable, Taste 스킬은 아직 설치 안 됨 (Playwright는 Python 버전으로 대신 사용)
- [ ] Phase 1 ~ 8
