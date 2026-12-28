// ===== 장면 스크립트 =====
// Phase 1: Lenis(부드러운 스크롤)와 GSAP ScrollTrigger 연결
// Phase 2부터 이 파일에 메인 스크롤 타임라인(900vh pin)이 들어옵니다.

(() => {
  // CDN이 막혀서 라이브러리가 없으면 아무것도 하지 않음 (기본 스크롤로 사이트는 그대로 동작)
  if (!window.gsap || !window.ScrollTrigger || !window.Lenis) return;

  gsap.registerPlugin(ScrollTrigger);

  // 움직임 줄이기 설정이면 Lenis를 켜지 않고 브라우저 기본 스크롤을 씀 (12.1)
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) return;

  // 부드러운 스크롤: lerp 0.075 = 매 프레임 남은 거리의 7.5%만 따라감 (기본 0.1보다 더 미끄러지듯, 5.3)
  const lenis = new Lenis({
    lerp: 0.075,
    smoothWheel: true,
  });

  // Lenis가 스크롤할 때마다 ScrollTrigger에 위치를 알려 줌 (없으면 pin 구간 위치가 어긋남)
  lenis.on('scroll', ScrollTrigger.update);

  // Lenis를 GSAP의 시계(ticker)에 붙여서 두 라이브러리가 같은 프레임에 움직이게 함
  // ticker 시간은 초 단위, Lenis는 밀리초를 받으므로 1000을 곱함
  gsap.ticker.add((time) => lenis.raf(time * 1000));

  // 탭을 오래 비웠다 돌아왔을 때 GSAP이 시간을 건너뛰지 않게 함 (스크롤과 어긋남 방지)
  gsap.ticker.lagSmoothing(0);

  // 같은 페이지 안의 앵커 링크(#about 등)도 Lenis로 부드럽게 이동
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const hash = link.getAttribute('href');
      if (hash.length < 2) return;
      const target = document.querySelector(hash);
      if (!target) return;
      event.preventDefault();
      // 공 장면 안에 들어간 섹션(#about)은 js/ball.js가 스크롤 위치를 알려 줌
      const staged = window.sceneAnchors && window.sceneAnchors[hash];
      if (staged) lenis.scrollTo(staged());
      else lenis.scrollTo(target, { offset: -24 });
      history.pushState(null, '', hash); // 주소창에 #about 등을 남겨서 뒤로 가기·공유 가능
    });
  });

  // 점검(Playwright)과 다음 Phase에서 쓰기 위해 전역에 둠
  window.lenis = lenis;
})();
