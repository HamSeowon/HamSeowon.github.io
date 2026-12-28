// ===== 테니스공 장면 (docs/BALL_GUIDE_PLAN.md) =====
// 공이 튀어 오름 → 라켓이 내리침(스매시) → 바닥에 꽂혀 크게 튀어 오르는 동안 하늘이 걷힘 → 튕기다 멈춤.
// 데스크톱·태블릿: 화면을 고정하고 스크롤로 진행. 단, 치는 구간(AUTO)은 스크롤 속도와 상관없이 실제 속도로 재생
// 폰: 고정 없이 한 번 자동 재생 / 움직임 줄이기: 실행 안 함

(() => {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  const $ = (s) => document.querySelector(s);
  const hero = $('.sky-hero');
  const rig = $('#tennisBall');            // 공 위치·크기
  const squash = $('#ballSquash');         // 눌림
  const spin = $('#ballSpin');             // 회전 (빛 층은 돌지 않음)
  const racket = $('#racket');             // 라켓 위치·휘두름 (손잡이 끝이 중심)
  const face = $('#racketFace');           // 라켓 면의 기울기
  const burst = $('#hitBurst');
  const shadow = $('#ballShadow');
  const trail = $('#ballTrail');
  const ghosts = gsap.utils.toArray('.ball-ghost');
  if (!hero || !rig || !racket) return;

  // 장면 시각표
  const T = { press: 4, swing: 11.2, hit: 14, leave: 15, land: 18.6, land2: 30, land3: 38, rest: 43, end: 47 };
  const AUTO = { from: 2, to: 21, speed: 13, scroll: 4 };  // 이 구간은 초당 13단위로 저절로 재생. 스크롤은 4단위만 차지
  const VH_PER_UNIT = 6;                   // 스크롤 1단위 = 화면 높이의 6%
  const SCROLL_UNITS = AUTO.from + AUTO.scroll + (T.end - AUTO.to);

  const ease = gsap.parseEase;
  const lerp = (a, b, k) => a + (b - a) * k;
  const part = (t, a, b) => gsap.utils.clamp(0, 1, (t - a) / (b - a));
  const bez = (a, c, b, k) => (1 - k) * (1 - k) * a + 2 * (1 - k) * k * c + k * k * b;
  // 닿는 순간(at)에 눌렸다가 돌아오는 정도: 0 → 1 → 0
  const pulse = (t, at, before, after) =>
    t < at ? ease('power2.in')(part(t, at - before, at)) : 1 - ease('power2.out')(part(t, at, at + after));

  // 공·라켓의 실제 자리에서 경로를 계산 (화면 크기가 바뀌면 다시 계산)
  let g;
  function measure(phone) {
    const W = hero.clientWidth;
    const H = hero.clientHeight;
    const size = rig.offsetWidth;
    const start = { x: rig.offsetLeft + size / 2, y: rig.offsetTop + size / 2 };

    // 손잡이 끝(회전 중심)에서 라켓 머리 가운데까지
    const vx = racket.offsetWidth * (0.33 - 0.92);
    const vy = racket.offsetHeight * (0.68 - 0.04);
    const reach = Math.hypot(vx, vy);
    const handle = { x: racket.offsetLeft + racket.offsetWidth * 0.92, y: racket.offsetTop + racket.offsetHeight * 0.04 };
    // 맞는 순간: 라켓이 거의 가로로 누워 손잡이는 화면 오른쪽 끝, 머리는 왼쪽을 향함 → 면이 아래를 봄
    const tilt = 10;
    const head = { x: W - reach * 0.95, y: H * (phone ? 0.27 : 0.34) };
    const rad = (tilt * Math.PI) / 180;
    const grip = { x: head.x + reach * Math.cos(rad), y: head.y - reach * Math.sin(rad) };
    const hit = { x: head.x, y: head.y + size * 0.42 };   // 공은 줄 바로 아래에서 맞음

    g = {
      W, H, size, start, hit, reach,
      swing: { x: grip.x - handle.x, y: grip.y - handle.y, r: (Math.atan2(vy, -vx) * 180) / Math.PI - tilt },
    };
    if (phone) {
      const y = start.y;
      Object.assign(g, { endSize: size, floor: y, x1: W * 0.56, x2: W * 0.47, x3: start.x + W * 0.03, x4: start.x, hop: H * 0.2 });
    } else {
      Object.assign(g, { endSize: W >= 1280 ? 56 : 44, floor: H * 0.7, x1: W * 0.64, x2: W * 0.55, x3: W * 0.515, x4: W * 0.5, hop: H * 0.5 });
    }
  }

  // 시각 t에서 공의 자리. t만으로 정해지므로 거꾸로 가도 똑같이 되감김
  function ballAt(t) {
    const { start, hit, floor, hop, x1, x2, x3, x4, W, H } = g;
    const arc = (a, b, xa, xb, h) => {
      const k = part(t, a, b);
      return { x: lerp(xa, xb, k), y: floor - h * 4 * k * (1 - k) };
    };
    if (t < T.press) return { x: start.x, y: start.y };
    if (t < T.hit) {                       // 토스처럼 올라가다 꼭대기에서 느려짐
      const k = ease('sine.out')(part(t, T.press, T.hit));
      return { x: bez(start.x, W * 0.6, hit.x, k), y: bez(start.y, H * 0.3, hit.y, k) };
    }
    if (t < T.leave) {                     // 줄에 붙은 채 살짝 밀림
      return { x: hit.x, y: hit.y + g.size * 0.16 * part(t, T.hit, T.leave) };
    }
    if (t < T.land) {                      // 스매시: 곧고 빠르게
      const k = part(t, T.leave, T.land);
      return { x: lerp(hit.x, x1, k), y: lerp(hit.y + g.size * 0.16, floor, k) };
    }
    if (t < T.land2) return arc(T.land, T.land2, x1, x2, hop);
    if (t < T.land3) return arc(T.land2, T.land3, x2, x3, hop * 0.42);
    return arc(T.land3, T.rest, x3, x4, hop * 0.12);
  }

  function draw(t) {
    const p = ballAt(t);
    const { start, floor, H } = g;
    const size = lerp(g.size, g.endSize, part(t, T.land, T.land2));
    gsap.set(rig, { x: p.x - start.x, y: p.y - start.y, scale: size / g.size });

    // 바닥과 라켓 면에서는 위아래로 납작해지고, 내리꽂힐 때는 진행 방향으로 길어짐
    const flat = 0.13 * pulse(t, T.press - 0.8, 1.2, 1.4) + 0.3 * pulse(t, T.hit + 0.3, 0.4, 0.9)
      + 0.24 * pulse(t, T.land, 0.2, 1.5) + 0.13 * pulse(t, T.land2, 0.5, 1.8) + 0.06 * pulse(t, T.land3, 0.4, 1.4);
    const smash = t > T.leave && t < T.land ? Math.sin(Math.PI * part(t, T.leave, T.land)) : 0;
    const dir = (Math.atan2(floor - g.hit.y, g.x1 - g.hit.x) * 180) / Math.PI - 90;
    gsap.set(squash, {
      rotation: dir * smash,
      scaleX: 1 + flat - 0.18 * smash,
      scaleY: 1 - flat + 0.3 * smash,
      y: flat * g.size * 0.5 * (t > T.press + 2 && t < T.leave ? -1 : 1),   // 라켓에서는 위쪽 면에 붙음
    });
    gsap.set(spin, {
      rotation: (t < T.hit ? 160 * part(t, T.press, T.hit) : lerp(160, -720, ease('sine.out')(part(t, T.leave, T.rest)))) - dir * smash,
    });

    // 스매시 잔상
    ghosts.forEach((el, i) => {
      const back = t - (i + 1) * 0.42;
      const on = back > T.leave && t < T.land + 1.6 && back < T.land;
      const q = on ? ballAt(back) : p;
      gsap.set(el, { x: q.x, y: q.y, xPercent: -50, yPercent: -50, width: g.size * (0.94 - i * 0.09), opacity: on ? 0.42 - i * 0.07 : 0 });
    });

    // 바닥 그림자: 공이 가까울수록 작고 진해짐
    const near = 1 - gsap.utils.clamp(0, 1, (floor - p.y) / (H * 0.5));
    gsap.set(shadow, {
      x: p.x, y: floor + size * 0.52, xPercent: -50, yPercent: -50,
      width: size * lerp(1.9, 1.05, near),
      opacity: t > T.leave ? 0.45 * near * near : 0,
    });
  }

  // 라켓: 들어 올림 → 내리침 → 맞는 순간 잠깐 버팀 → 끝까지 휘두름
  function addSwing(tl) {
    const at = (dx, dy, dr) => ({
      x: () => g.swing.x + g.reach * dx,
      y: () => g.swing.y + g.reach * dy,
      rotation: () => g.swing.r + dr,
    });
    tl.fromTo(racket, { x: 0, y: 0, rotation: 0 }, { ...at(0.04, 0.02, 50), duration: T.swing - 2.5, ease: 'sine.inOut' }, 2.5)
      .to(racket, { ...at(0, 0, 4), duration: T.hit - T.swing, ease: 'power3.in' }, T.swing)
      .to(racket, { ...at(-0.01, 0.03, -3), duration: T.leave - T.hit }, T.hit)
      .to(racket, { ...at(-0.1, 0.16, -78), duration: 4.5, ease: 'power3.out' }, T.leave)
      // 면: 정면 → 비스듬히 (맞을 때 가장 얇게 보임)
      .fromTo(face, { '--face': 1 }, { '--face': 0.8, duration: T.swing - 2.5 }, 2.5)
      .to(face, { '--face': 0.42, duration: T.hit - T.swing, ease: 'power2.in' }, T.swing)
      .to(face, { '--face': 0.75, duration: 4.5, ease: 'power2.out' }, T.leave)
      // 떠다니는 움직임을 멈추고 또렷하게
      .fromTo([rig, racket], { '--k': 1 }, { '--k': 0, duration: 3 }, 0)
      .fromTo(rig, { opacity: 0.85 }, { opacity: 1, duration: 3 }, 0)
      .fromTo(racket, { opacity: 0.65 }, { opacity: 1, duration: 3 }, 0)
      // 충격: 빛살이 퍼지고 타이틀이 살짝 흔들림
      .fromTo(burst, { opacity: 0 }, { opacity: 1, duration: 0.15 }, T.hit)
      .fromTo(burst, { x: () => g.hit.x, y: () => g.hit.y, xPercent: -50, yPercent: -50, width: () => g.size * 3.4, scale: 0.35 },
        { scale: 1.15, duration: 3, ease: 'power3.out' }, T.hit)
      .to(burst, { opacity: 0, duration: 2 }, T.hit + 1)
      .to('.hero-title', { keyframes: { x: [0, 8, -6, 4, -2, 0], y: [0, 5, -3, 2, 0, 0] }, duration: 3.5 }, T.hit)
      .set('.hero-objects', { zIndex: 2 }, T.leave);        // 맞은 뒤에는 공이 타이틀 앞으로 나옴
  }

  const clear = () => gsap.set([rig, squash, spin, shadow, racket, face, burst, ...ghosts], { clearProps: 'all' });
  const mm = gsap.matchMedia();

  mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
    measure(false);
    const clock = { t: 0 };
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
    tl.fromTo(clock, { t: 0 }, { t: T.end, duration: T.end, onUpdate: () => draw(clock.t) }, 0);
    addSwing(tl);

    // 하늘이 멀어지다가 흰 배경만 남음
    tl.fromTo('.sky', { scale: 1, borderRadius: 0 }, { scale: 0.6, borderRadius: 48, duration: 13, ease: 'sine.inOut' }, T.land)
      .to('.sky', { autoAlpha: 0, duration: 7 }, 22.5)
      .to('.hero-nav', { autoAlpha: 0, duration: 4 }, T.land)
      .fromTo('.sky-hero-inner', { y: 0 }, { y: () => -window.innerHeight * 0.45, duration: 11, ease: 'power1.in' }, T.land)
      .to('.sky-hero-inner', { autoAlpha: 0, duration: 7 }, 20.5)
      .to(racket, { x: () => g.swing.x + g.W * 0.4, duration: 5, ease: 'power2.in' }, 21);

    // 공이 바닥을 때린 충격으로 나머지 오브젝트가 공에 가까운 오른쪽부터 떨어짐. 값은 순번으로 정해 항상 같음
    const others = gsap.utils.toArray('.floater').filter((el) => el !== rig && el !== racket);
    others.sort((a, b) => b.offsetLeft - a.offsetLeft).forEach((el, i) => {
      const turn = (i % 2 ? 1 : -1) * (60 + ((i * 47) % 90));
      tl.fromTo(el, { '--fy': '0vh', '--fr': '0deg' },
        { '--fy': '125vh', '--fr': `${turn}deg`, duration: 7, ease: 'power2.in' },
        T.land + (i / others.length) * 4 + ((i * 29) % 10) / 10);
    });

    // 멈춘 자리에서 다음 길을 알려 주는 점선이 내려감
    tl.fromTo(trail, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: T.end - T.land3 }, T.land3);

    let goal = 0;                          // 스크롤이 가리키는 시각
    let now = 0;                           // 화면에 보이는 시각
    const st = ScrollTrigger.create({
      trigger: hero,
      start: 'top top',
      end: () => `+=${(window.innerHeight * SCROLL_UNITS * VH_PER_UNIT) / 100}`,
      pin: true,
      onUpdate: read,
      onRefresh: (self) => {
        measure(false);
        tl.time(0).invalidate().time(now);
        draw(now);
        read(self);
      },
    });
    function read(self) {
      const s = self.progress * SCROLL_UNITS;
      if (s < AUTO.from) goal = s;
      else goal = AUTO.to + Math.max(0, s - AUTO.from - AUTO.scroll);
    }

    const step = (time, ms) => {
      if (now === goal) return;
      const dt = Math.min(ms, 50) / 1000;
      const gap = goal - now;
      const dirn = Math.sign(gap);
      if (st.progress === 1 && window.scrollY > st.end + window.innerHeight) {
        now = goal;                        // 이미 지나쳐서 안 보이면 바로 맞춤
      } else if ((dirn > 0 && now >= AUTO.from && now < AUTO.to) || (dirn < 0 && now > AUTO.from && now <= AUTO.to)) {
        // 치는 구간: 실제 속도. 스크롤이 많이 앞서가면 조금 빨라짐
        const edge = dirn > 0 ? AUTO.to : AUTO.from;
        const rate = AUTO.speed * (1 + Math.max(0, Math.abs(gap) - 19) / 12);
        now += dirn * Math.min(rate * dt, Math.abs(edge - now));
      } else {
        // 나머지: 물 흐르듯 따라가되, 치는 구간 앞에서는 끊기지 않게 최소 속도를 둠
        const move = Math.max(Math.abs(gap) * (1 - Math.exp(-dt / 0.35)), 1.2 * dt);
        now += dirn * Math.min(move, Math.abs(gap));
        if (dirn > 0 && now > AUTO.from && now - move < AUTO.from) now = AUTO.from;
        if (dirn < 0 && now < AUTO.to && now + move > AUTO.to) now = AUTO.to;
      }
      tl.time(now);
    };
    gsap.ticker.add(step);
    draw(0);
    window.ballScene = { get now() { return now; }, set now(v) { now = goal = v; tl.time(v); }, st };   // 점검용

    return () => { gsap.ticker.remove(step); clear(); };
  });

  mm.add('(max-width: 767px) and (prefers-reduced-motion: no-preference)', () => {
    measure(true);
    const clock = { t: 0 };
    const tl = gsap.timeline({ delay: 1, defaults: { ease: 'none' } });
    tl.fromTo(clock, { t: 0 }, { t: T.rest, duration: T.rest, onUpdate: () => draw(clock.t) }, 0);
    addSwing(tl);
    tl.to(racket, { x: 0, y: 0, rotation: 0, duration: 14, ease: 'sine.inOut' }, 22)
      .to(face, { '--face': 1, duration: 14, ease: 'sine.inOut' }, 22)
      .to([rig, racket], { '--k': 1, duration: 6 }, T.rest)
      .to(rig, { opacity: 0.85, duration: 6 }, T.rest)
      .to(racket, { opacity: 0.65, duration: 6 }, T.rest);
    tl.timeScale(AUTO.speed);
    return clear;
  });

  // index.html#portfolio처럼 바로 들어온 경우: 고정 구간만큼 길어진 뒤의 위치로 다시 맞춤
  window.addEventListener('load', () => {
    ScrollTrigger.refresh();
    const target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (!target || target === hero) return;
    if (window.lenis) window.lenis.scrollTo(target, { offset: -24, immediate: true, force: true });
    else target.scrollIntoView();
  });
})();
