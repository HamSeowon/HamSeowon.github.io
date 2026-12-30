// ===== 테니스공 장면 (docs/BALL_GUIDE_PLAN.md) =====
// 공이 튀어 오름 → 라켓이 내리침(스매시) → 바닥에 꽂혀 크게 튀어 오르는 동안 하늘이 걷힘 → 소개 문장을 한 화면에 하나씩 안내. 둘째로 넘어갈 때 데이지 들판(js/field.js)이 자라남.
// → 들판이 내려앉고 카세트(js/carousel.js)가 떠오르면 공이 릴에 들어가 릴이 돌기 시작.
// → 공이 릴에서 나와 연락 문장 옆에 앉고 들판이 낮게 다시 자람.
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
  const tint = $('#tint');
  const about = $('#about');
  const portfolio = $('#portfolio');
  const contact = $('#contact');
  const letter = $('.letter');
  const deck = window.tapeDeck;
  const reelBall = $('.reel-ball');
  const canvas = $('#daisyField');
  const field = window.createDaisyField ? window.createDaisyField(canvas) : null;
  const steps = gsap.utils.toArray('.about-step');   // 문장과 그 아래 카드
  const lines = steps.map((el) => el.querySelector('.about-line'));
  const ghosts = gsap.utils.toArray('.ball-ghost');
  if (!hero || !rig || !racket || !deck) return;

  // 장면 시각표
  const T = {
    press: 4, swing: 11.2, hit: 14, leave: 15, land: 18.6,
    s: [31, 50, 69, 93, 118],              // 데스크톱: 소개 문장 1, 2, 3에 닿는 시각, 카세트 릴에 들어가는 시각, 연락 문장에 닿는 시각
    end: 125,
    land2: 30, land3: 38, rest: 43 };      // 폰: 두 번째·세 번째 튕김, 멈춤
  const HOP = [0, 9, 9, 10, 11];                 // 그 문장까지 뛰어가는 데 걸리는 시간
  // 들판: 첫 문장 뒤 아래에서 자라남 → 둘째 문장 자리가 열림 → 열린 자리가 공을 따라 가운데로 옮겨 감
  const FIELD = { grow: [39, 49], open: [44.5, 51.5], move: [60, 69.5] };
  const OUT = [80, 90];                    // 셋째 문장과 들판이 물러나고 배경이 흰색으로
  const TAPE = [84, 91.5];                 // 카세트가 떠오름
  const EJECT = T.s[4] - HOP[4];           // 공이 릴에서 튀어나오는 시각
  const LAST = { out: [EJECT + 1.5, EJECT + 6], bg: [EJECT + 1, EJECT + 9], grow: [EJECT + 2, EJECT + 12] };   // 카세트가 물러남, 배경이 다시 연초록, 들판이 낮게 자람
  const TINT = [28, 39];                   // 배경이 연초록으로 물드는 시각
  const AUTO = { from: 2, to: 21, speed: 13, scroll: 4 };  // 이 구간은 초당 13단위로 저절로 재생. 스크롤은 4단위만 차지
  const VH_PER_UNIT = 6;                   // 스크롤 1단위 = 화면 높이의 6%
  const SCROLL_UNITS = AUTO.from + AUTO.scroll + (T.end - AUTO.to);

  // 폰 연락 들판용, 화면 밖 빈자리: 문장 자리는 비우지 않고 맨 아랫줄만 옅어져 아래 배경과 이어지게 함
  const NOWHERE = { x: -1e5, y: 0, rx: 1, ry: 1, open: 1 };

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
      const endSize = W >= 1280 ? 56 : 44;
      // 정거장: 문장 첫 줄의 왼쪽
      const beside = (box, el) => ({ x: box.offsetLeft + el.offsetLeft - endSize * 0.95, y: box.offsetTop + el.offsetTop + parseFloat(getComputedStyle(el).lineHeight) / 2 });
      const spots = steps.map((box, i) => beside(box, lines[i]));
      const reel = deck.reel(hero);
      // .contact-say는 #contact(화면 전체) 바로 안에 있어 offset이 곧 화면 좌표
      spots.push(reel, beside($('.contact-say'), $('#contact .about-line')));
      // 들판에서 문장이 놓일 빈자리
      const room = (el) => ({ x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight / 2, rx: el.offsetWidth * 0.5 + W * 0.13, ry: el.offsetHeight * 0.5 + H * 0.2 });
      g.gap2 = room(steps[1]);
      g.gap3 = room(steps[2]);
      g.gapLast = { ...room($('.contact-say')), open: 1 };
      g.gapLast.ry -= H * 0.05;
      tint.style.setProperty('--tx', `${spots[0].x}px`);
      tint.style.setProperty('--ty', `${spots[0].y}px`);
      if (field) field.resize(W, H);
      Object.assign(g, { endSize, reelSize: reel.size, spots, floor: H * 0.72, x1: W * 0.64, hop: [0, H * 0.24, H * 0.3, H * 0.2, H * 0.26] });
    }
  }

  const hopAt = (a, b, k, h) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) - h * 4 * k * (1 - k) });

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
    if (g.spots) {
      const [s1, s2, s3, reel, last] = g.spots;
      if (t < T.s[0]) {                    // 바닥에서 크게 튀어 첫 문장 옆으로
        const k = part(t, T.land, T.s[0]);
        return hopAt({ x: x1, y: floor }, s1, k, Math.max(H * 0.22, (floor - s1.y) * 0.55));
      }
      for (const [i, a, b] of [[1, s1, s2], [2, s2, s3], [3, s3, reel], [4, reel, last]]) {
        if (t >= T.s[i] - HOP[i] && t < T.s[i]) return hopAt(a, b, part(t, T.s[i] - HOP[i], T.s[i]), hop[i]);
      }
      if (t >= T.s[3] && t < T.s[4]) return { x: reel.x, y: reel.y };   // 릴 안
      const i = t >= T.s[4] ? 4 : t >= T.s[2] ? 2 : t >= T.s[1] ? 1 : 0;
      const k = part(t, T.s[i], T.s[i] + 2.6);   // 닿은 뒤 작게 한 번 더 튐
      return hopAt(g.spots[i], g.spots[i], k, g.endSize * 0.45);
    }
    if (t < T.land2) return arc(T.land, T.land2, x1, x2, hop);
    if (t < T.land3) return arc(T.land2, T.land3, x2, x3, hop * 0.42);
    return arc(T.land3, T.rest, x3, x4, hop * 0.12);
  }

  // 릴에 들어간 뒤: turned = 릴과 함께 돈 각도, lift = 카세트를 넘길 때 튀어 오른 정도 0~1
  const ride = { turned: 0, lift: 0, side: 1 };

  function draw(t) {
    const p = ballAt(t);
    const { start, floor, H } = g;
    let size = lerp(g.size, g.endSize, part(t, T.land, T.land2));
    if (g.spots) {
      size = lerp(size, g.reelSize, ease('power1.in')(part(t, T.s[3] - HOP[3] * 0.6, T.s[3])));
      size = lerp(size, g.endSize, ease('power1.out')(part(t, EJECT, EJECT + HOP[4] * 0.6)));
      if (t < EJECT) {
        p.y -= ride.lift * g.reelSize * 2.6;
        size *= 1 + ride.lift * 0.25;
      }
    }
    const touch = g.spots ? T.s : [T.land2, T.land3];
    gsap.set(rig, { x: p.x - start.x, y: p.y - start.y, scale: size / g.size });

    // 바닥과 라켓 면에서는 위아래로 납작해지고, 내리꽂힐 때는 진행 방향으로 길어짐
    const flat = 0.13 * pulse(t, T.press - 0.8, 1.2, 1.4) + 0.3 * pulse(t, T.hit + 0.3, 0.4, 0.9)
      + 0.24 * pulse(t, T.land, 0.2, 1.5)
      + touch.reduce((sum, at, i) => sum + (g.spots || !i ? 0.15 : 0.06) * pulse(t, at, 0.4, 1.6), 0)
      + (g.spots ? 0.1 * (pulse(t, T.s[1] - HOP[1], 1, 0.8) + pulse(t, T.s[2] - HOP[2], 1, 0.8) + pulse(t, T.s[3] - HOP[3], 1, 0.8) + pulse(t, EJECT, 1, 0.8)) : 0);   // 뛰기 전 움츠림
    const smash = t > T.leave && t < T.land ? Math.sin(Math.PI * part(t, T.leave, T.land)) : 0;
    const dir = (Math.atan2(floor - g.hit.y, g.x1 - g.hit.x) * 180) / Math.PI - 90;
    gsap.set(squash, {
      rotation: dir * smash,
      scaleX: 1 + flat - 0.18 * smash,
      scaleY: 1 - flat + 0.3 * smash,
      y: flat * g.size * 0.5 * (t > T.press + 2 && t < T.leave ? -1 : 1),   // 라켓에서는 위쪽 면에 붙음
    });
    gsap.set(spin, {
      rotation: ride.turned + (t < T.hit ? 160 * part(t, T.press, T.hit) : lerp(160, -720, ease('sine.out')(part(t, T.leave, g.spots ? T.s[2] : T.rest)))) - dir * smash,
    });

    // 스매시 잔상
    ghosts.forEach((el, i) => {
      const back = t - (i + 1) * 0.42;
      const on = back > T.leave && t < T.land + 1.6 && back < T.land;
      const q = on ? ballAt(back) : p;
      gsap.set(el, { x: q.x, y: q.y, xPercent: -50, yPercent: -50, width: g.size * (0.94 - i * 0.09), opacity: on ? 0.42 - i * 0.07 : 0 });
    });

    // 그림자가 깔릴 바닥: 처음엔 땅, 그다음엔 가까운 문장의 줄
    let ground = floor;
    if (g.spots && t > (T.land + T.s[0]) / 2) {
      ground = g.spots[t > T.s[4] - HOP[4] / 2 ? 4 : t > T.s[2] - HOP[2] / 2 ? 2 : t > T.s[1] - HOP[1] / 2 ? 1 : 0].y;
    }

    // 바닥 그림자: 공이 가까울수록 작고 진해짐
    const near = 1 - gsap.utils.clamp(0, 1, Math.abs(ground - p.y) / (H * (ground === floor ? 0.5 : 0.12)));
    gsap.set(shadow, {
      x: p.x, y: ground + size * 0.52, xPercent: -50, yPercent: -50,
      width: size * lerp(1.9, 1.05, near),
      opacity: t > T.leave && !(g.spots && t > T.s[3] - HOP[3] * 0.6 && t < T.s[4] - 2) ? 0.45 * near * near : 0,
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
  const root = document.documentElement;
  const token = (name) => getComputedStyle(root).getPropertyValue(name).trim();
  const PAPER = token('--paper');
  const MINT = token('--bg-mint');
  // 페이지 배경색은 여기서만 정함. tinted: 연초록으로 물든 정도 0~1
  const mixBg = gsap.utils.interpolate(PAPER, MINT);
  let lastBg = '';
  const paintBg = (tinted) => {
    const bg = mixBg(tinted);
    if (bg !== lastBg) root.style.setProperty('--bg', lastBg = bg);
  };
  const resetBg = () => { root.style.removeProperty('--bg'); lastBg = ''; };

  // 폰: 카세트 쪽 공을 가운데 카세트의 릴 자리에 맞춤
  const placeReelBall = () => {
    const r = deck.reel(reelBall.offsetParent);
    Object.assign(reelBall.style, { width: `${r.size}px`, height: `${r.size}px`, left: `${r.x - r.size / 2}px`, top: `${r.y - r.size / 2}px` });
  };

  const mm = gsap.matchMedia();

  mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
    // 소개, 카세트, 연락 섹션을 고정된 화면 안으로 옮김 (끝나면 제자리로)
    const homes = [about, portfolio, contact].map((el) => {
      const home = document.createComment(el.id);
      el.before(home);
      hero.append(el);
      el.classList.add('is-staged');
      return () => { el.classList.remove('is-staged'); home.replaceWith(el); };
    });
    measure(false);
    const clock = { t: 0 };
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
    tl.fromTo(clock, { t: 0 }, { t: T.end, duration: T.end, onUpdate: () => draw(clock.t) }, 0);
    addSwing(tl);

    // 하늘이 멀어지다가 흰 배경만 남음
    tl.fromTo('.sky', { scale: 1, borderRadius: 0 }, { scale: 0.6, borderRadius: 48, duration: 13, ease: 'sine.inOut' }, T.land)
      .to('.sky', { autoAlpha: 0, duration: 7 }, 22.5)
      .to('.hero-nav', { autoAlpha: 0, duration: 4 }, T.land)
      .fromTo('.scroll-cue', { autoAlpha: 1 }, { autoAlpha: 0, duration: 2 }, 1)   // 스크롤을 시작하면 바로 사라짐
      .fromTo('.sky-hero-inner', { y: 0 }, { y: () => -window.innerHeight * 0.45, duration: 11, ease: 'power1.in' }, T.land)
      .to('.sky-hero-inner', { autoAlpha: 0, duration: 7 }, 20.5)
      .to(racket, { x: () => g.swing.x + g.W * 0.4, duration: 5, ease: 'power2.in' }, 21);

    // 공이 바닥을 때린 충격으로 나머지 오브젝트가 공에 가까운 오른쪽부터 떨어짐. 값은 순번으로 정해 항상 같음
    const others = gsap.utils.toArray('.floater').filter((el) => el !== rig && el !== racket);
    // data-rest가 있는 것은 바닥에 내려앉아 첫 문장과 함께 있다가, 둘째 문장으로 넘어갈 때 사라짐
    const shadows = [];
    others.sort((a, b) => b.offsetLeft - a.offsetLeft).forEach((el, i) => {
      const at = T.land + (i / others.length) * 4 + ((i * 29) % 10) / 10;
      const turn = (i % 2 ? 1 : -1) * (60 + ((i * 47) % 90));
      if (!el.dataset.rest) {
        tl.fromTo(el, { '--fy': '0vh', '--fr': '0deg' }, { '--fy': '125vh', '--fr': `${turn}deg`, duration: 7, ease: 'power2.in' }, at);
        return;
      }
      const [x, y, tilt, sink] = el.dataset.rest.split(' ').map(Number);
      const dx = () => (g.W * x) / 100 - el.offsetLeft - el.offsetWidth / 2;
      const dy = (up = 0) => () => `${(g.H * y) / 100 - el.offsetTop - el.offsetHeight * (1 - sink) - up * g.H}px`;
      const fr = tilt - parseFloat(el.style.getPropertyValue('--r'));
      const shade = document.createElement('div');
      shade.className = 'rest-shadow';
      el.parentNode.prepend(shade);
      shadows.push(shade);
      const gone = FIELD.grow[0] - 2 + (i % 4) * 0.4;
      tl.fromTo(el, { '--fx': '0px', '--fr': '0deg' }, { '--fx': () => `${dx()}px`, '--fr': `${fr}deg`, duration: 8, ease: 'sine.out' }, at)
        .fromTo(el, { '--fy': '0px' }, { '--fy': dy(), duration: 5, ease: 'power2.in' }, at)
        .to(el, { '--fy': dy(0.05), duration: 1.1, ease: 'sine.out' }, at + 5)      // 작게 두 번 튐
        .to(el, { '--fy': dy(), duration: 1.1, ease: 'sine.in' }, at + 6.1)
        .to(el, { '--fy': dy(0.012), duration: 0.5, ease: 'sine.out' }, at + 7.2)
        .to(el, { '--fy': dy(), duration: 0.5, ease: 'sine.in' }, at + 7.7)
        .fromTo(el, { '--k': 1, opacity: 0.65 }, { '--k': 0, opacity: 0.95, duration: 5 }, at)
        .fromTo(shade, { opacity: 0, x: () => (g.W * x) / 100, y: () => (g.H * y) / 100, xPercent: -50, yPercent: -60, width: () => el.offsetWidth * 0.8 }, { opacity: 0.4, duration: 1.5 }, at + 4)
        // 들판이 자라기 시작하면 바닥 아래로 내려가며 사라짐
        .to(el, { '--fy': dy(-0.3), duration: 4, ease: 'power2.in' }, gone)
        .to(el, { autoAlpha: 0, duration: 3.4, ease: 'power1.in' }, gone)
        .to(shade, { autoAlpha: 0, duration: 1.5 }, gone);
    });

    // 배경: 첫 문장 자리에서 연초록이 번짐. 다 번지면 페이지 배경도 같은 색으로 바꿔 아래와 이어짐
    tl.set(tint, { visibility: 'visible' }, TINT[0])
      .fromTo(tint, { '--tr': 0 }, { '--tr': 185, duration: TINT[1] - TINT[0], ease: 'sine.inOut' }, TINT[0]);

    // 공이 닿는 순간 문장이 나타나고, 다음 문장으로 떠나면 사라짐
    steps.forEach((el, i) => {
      tl.fromTo(el, { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 3, ease: 'power2.out' }, T.s[i]);
      if (i < 2) tl.to(el, { autoAlpha: 0, y: -16, duration: 3.5, ease: 'power1.in' }, i ? FIELD.move[0] - 2 : FIELD.grow[0] - 1.5);
    });
    // 문장 아래 카드와 도구는 공이 닿은 뒤 하나씩
    const follow = (els, at, each) => gsap.utils.toArray(els).forEach((el, i) =>
      tl.fromTo(el, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 2.4, ease: 'power2.out' }, at + i * each));
    follow('.about-more', T.s[0] + 1, 0);
    [1, 2].forEach((i) => follow(steps[i].querySelectorAll('.now-list > div'), T.s[i] + 1, 0.6));
    follow('#about .hero-actions', T.s[2] + 4, 0);
    // 셋째 문장이 물러나고, 연초록이 흰색으로 옅어지고, 카세트가 떠오름
    // (이때부터 배경은 페이지 배경색 하나로 바뀌므로 번진 물감 층은 끔)
    tl.set(tint, { visibility: 'hidden' }, OUT[0])
      .to(steps[2], { autoAlpha: 0, y: -16, duration: 3.5, ease: 'power1.in' }, OUT[0])
      .fromTo(portfolio, { autoAlpha: 0, y: () => g.H * 0.12 }, { autoAlpha: 1, y: 0, duration: TAPE[1] - TAPE[0], ease: 'power2.out' }, TAPE[0]);
    // 공이 릴에서 나오면 카세트가 물러나고, 편지지와 연락 문장이 나타남
    tl.to(portfolio, { autoAlpha: 0, y: () => -g.H * 0.1, duration: LAST.out[1] - LAST.out[0], ease: 'power1.in' }, LAST.out[0])
      .fromTo(letter, { autoAlpha: 0, y: () => g.H * 0.12 }, { autoAlpha: 1, y: 0, duration: 6, ease: 'power2.out' }, T.s[4] - 5)
      .fromTo('.contact-say', { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 3, ease: 'power2.out' }, T.s[4]);
    tl.set({}, {}, T.end);

    // 들판은 스크롤이 멈춰 있어도 바람에 계속 흔들림 (초당 30번 그림)
    let shown = false;
    let lastPaint = 0;
    const paint = (time) => {
      if (!field) return;
      const last = now > EJECT;             // 연락 장면: 화면 아래쪽에만 낮게
      const grow = last ? 0.5 * ease('sine.out')(part(now, ...LAST.grow)) : part(now, ...FIELD.grow) * (1 - ease('sine.inOut')(part(now, ...OUT)));
      const inView = window.scrollY < st.end + window.innerHeight;
      if (grow <= 0 || !inView) {
        if (shown) { field.clear(); shown = false; }
        return;
      }
      if (time - lastPaint < 1 / 31) return;
      lastPaint = time;
      shown = true;
      const p = ballAt(now);
      if (last) {
        field.render({ time, grow, clearings: [g.gapLast], ball: { x: p.x, y: p.y, r: g.endSize * 1.5 } });
        return;
      }
      // 빈자리가 옮겨 가는 동안은 살짝 오므라들었다 다시 열림
      const k = ease('sine.inOut')(part(now, ...FIELD.move));
      const gap = { open: ease('sine.inOut')(part(now, ...FIELD.open)) * (1 - 0.4 * Math.sin(Math.PI * k)) };
      ['x', 'y', 'rx', 'ry'].forEach((key) => { gap[key] = lerp(g.gap2[key], g.gap3[key], k); });
      field.render({ time, grow, clearings: [gap], ball: { x: p.x, y: p.y, r: g.endSize * 1.5 } });
    };

    const pageBg = () => paintBg(now >= TINT[1] ? 1 - part(now, ...OUT) + part(now, ...LAST.bg) : 0);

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
    // 공이 릴에 들어가 있는 동안: 릴과 함께 돌고, 카세트를 넘기면 튀어 올라 다음 릴로
    const offTurn = deck.onTurn((by) => {
      ride.side = Math.sign(by);
      gsap.killTweensOf(ride, 'lift');
      gsap.timeline().to(ride, { lift: 1, duration: 0.34, ease: 'power2.out' }).to(ride, { lift: 0, duration: 0.4, ease: 'power2.in' });
    });
    let playing = false;
    const roll = (time, ms) => {
      const inside = now >= T.s[3] && now < EJECT;
      if (inside !== playing) { playing = inside; deck.play(inside); }
      if (!inside || window.scrollY > st.end + window.innerHeight) return;
      ride.turned -= (Math.min(ms, 50) / 1000) * (360 / 3.2);
      draw(now);
    };
    gsap.ticker.add(step);
    gsap.ticker.add(roll);
    gsap.ticker.add(paint);
    gsap.ticker.add(pageBg);
    draw(0);
    window.ballScene = { get now() { return now; }, set now(v) { now = goal = v; tl.time(v); }, st };   // 점검용

    // 링크의 About, Portfolio, Contact: 첫 문장, 카세트, 연락 문장이 나온 지점으로 이동 (고정된 화면이라 요소 위치로는 찾을 수 없음)
    const scrollFor = (t) => () => st.start + ((st.end - st.start) * (AUTO.from + AUTO.scroll + t - AUTO.to)) / SCROLL_UNITS;
    window.sceneAnchors = { '#about': scrollFor(T.s[0] + 4), '#portfolio': scrollFor(T.s[3] + 4), '#contact': scrollFor(T.s[4] + 5) };

    return () => {
      gsap.ticker.remove(step);
      gsap.ticker.remove(pageBg);
      resetBg();
      gsap.ticker.remove(paint);
      delete window.sceneAnchors;
      homes.forEach((back) => back());
      offTurn();
      gsap.ticker.remove(roll);
      shadows.forEach((el) => el.remove());
      deck.play(false);
      Object.assign(ride, { turned: 0, lift: 0 });
      clear();
    };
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

    // 배경: 소개로 들어오면서 연초록으로 물듦
    const pageBg = () => {
      // 소개에 들어올 때 물들고, 카세트에서 흰색, 연락에서 다시 연초록
      const vh = window.innerHeight;
      const topOf = (el) => el.getBoundingClientRect().top;
      paintBg((1 - part(topOf(about), vh * 0.2, vh * 0.8)) * part(topOf(portfolio), vh * 0.45, vh * 0.95) + 1 - part(topOf(contact), vh * 0.4, vh * 0.95));
    };
    gsap.ticker.add(pageBg);

    // 소개: 문장마다 화면 가운데쯤에서 또렷해지고, 지나가면 사라짐
    const extra = [() => { gsap.ticker.remove(pageBg); resetBg(); }];
    lines.forEach((el, i) => {
      gsap.fromTo(el, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top 60%', end: 'top 25%', scrub: 0.6 } });
      if (i < 2) gsap.fromTo(el, { opacity: 1 }, { opacity: 0, ease: 'none', immediateRender: false, scrollTrigger: { trigger: steps[i].lastElementChild, start: 'bottom 62%', end: 'bottom 36%', scrub: 0.6 } });
    });
    // 첫 화면의 오브젝트 몇 개가 첫 문장 아래로 떨어져 놓였다가, 둘째 문장으로 가면 사라짐
    const fallen = document.createElement('div');
    fallen.className = 'fallen';
    fallen.setAttribute('aria-hidden', 'true');
    document.querySelectorAll('[data-rest]').forEach((el) => {
      const [x, y, tilt, sink] = el.dataset.rest.split(' ').map(Number);
      const img = new Image(el.width, el.height);
      img.src = el.src;
      img.alt = '';
      const w = parseFloat(el.style.getPropertyValue('--mw')) * 0.8;
      Object.assign(img.style, { width: `${w}vw`, left: `${x - w / 2}%`, bottom: `${97 - y}%`, translate: `0 ${sink * 100}%`, rotate: `${tilt}deg` });
      fallen.append(img);
    });
    steps[0].prepend(fallen);
    const items = [...fallen.children];
    const tumble = gsap.timeline({ scrollTrigger: { trigger: steps[0], start: 'top 45%', toggleActions: 'play none none reverse' } });
    items.forEach((el, i) => {
      const at = ((i * 3) % 7) * 0.08;
      tumble.fromTo(el, { y: () => -window.innerHeight * 0.6 }, { y: 0, duration: 1.1, ease: 'bounce.out' }, at)
        .fromTo(el, { rotation: i % 2 ? 100 : -100 }, { rotation: 0, duration: 1.1, ease: 'sine.out' }, at)
        .fromTo(el, { autoAlpha: 0 }, { autoAlpha: 0.95, duration: 0.25 }, at);
    });
    const vanish = gsap.fromTo(fallen, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: 60, ease: 'none', scrollTrigger: { trigger: steps[0], start: 'bottom 72%', end: 'bottom 45%', scrub: 0.6 } });
    extra.push(() => { [tumble, vanish].forEach((a) => { a.scrollTrigger.kill(); a.kill(); }); fallen.remove(); });
    if (field) {
      const [, s2, s3] = steps;
      let clearings = [];
      const fit = () => {
        // 둘째 문장부터 아래로 깔고, 문장과 버튼 자리는 비워 둠
        const w = about.clientWidth;
        const top = s2.offsetTop - window.innerHeight * 0.06;
        field.resize(w, about.clientHeight - top);
        // 묶음의 처음(문장)부터 끝(카드, 버튼)까지
        const room = (box) => {
          const from = box.firstElementChild.offsetTop;
          const to = box.lastElementChild.offsetTop + box.lastElementChild.offsetHeight;
          return { x: w / 2, y: box.offsetTop + (from + to) / 2 - top, rx: w * 0.72, ry: (to - from) / 2 + 130, open: 1 };
        };
        clearings = [room(s2), room(s3)];
      };
      fit();
      let lastPaint = 0;
      const paint = (time) => {
        const r = canvas.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight || time - lastPaint < 1 / 31) return;
        lastPaint = time;
        field.render({ time, soft: true, grow: 1.1, clearings });
      };
      gsap.ticker.add(paint);
      ScrollTrigger.addEventListener('refresh', fit);
      extra.push(() => { gsap.ticker.remove(paint); ScrollTrigger.removeEventListener('refresh', fit); });
    }
    // 연락: 아래쪽에 들판이 낮게 깔리고, 공이 문장 위로 떨어져 튕김
    const meadow = window.createDaisyField ? window.createDaisyField($('#contactField')) : null;
    if (meadow) {
      const lay = () => meadow.resize(contact.clientWidth, window.innerHeight * 0.42);
      lay();
      let lastPaint = 0;
      const paint = (time) => {
        const box = $('#contactField').getBoundingClientRect();
        if (box.bottom < 0 || box.top > window.innerHeight || time - lastPaint < 1 / 31) return;
        lastPaint = time;
        meadow.render({ time, soft: true, grow: 0.9, clearings: [NOWHERE] });
      };
      gsap.ticker.add(paint);
      ScrollTrigger.addEventListener('refresh', lay);
      extra.push(() => { gsap.ticker.remove(paint); ScrollTrigger.removeEventListener('refresh', lay); });
    }
    const land = gsap.timeline({ scrollTrigger: { trigger: contact, start: 'top 55%' } })
      .fromTo('.contact-ball', { y: -200, autoAlpha: 0 }, { y: 0, duration: 1.1, ease: 'bounce.out' })
      .to('.contact-ball', { autoAlpha: 1, duration: 0.2 }, 0)
      .fromTo('.contact-ball img:first-child', { rotation: -200 }, { rotation: 0, duration: 1.1, ease: 'power2.out' }, 0);
    extra.push(() => { land.scrollTrigger.kill(); land.kill(); gsap.set(['.contact-ball', '.contact-ball img:first-child'], { clearProps: 'all' }); });

    // 카세트가 보이면 공이 위에서 떨어져 릴에 들어가고, 릴이 돌기 시작
    placeReelBall();
    const drop = gsap.timeline({ scrollTrigger: { trigger: '.tape-view', start: 'top 45%' } })
      .fromTo(reelBall, { y: -220, autoAlpha: 0, scale: 1.5 }, { y: 0, scale: 1, duration: 0.7, ease: 'power2.in' })
      .to(reelBall, { autoAlpha: 1, duration: 0.2 }, 0)
      .add(() => deck.play(true))
      .to(reelBall.firstElementChild, { rotation: '-=360', duration: 3.2, ease: 'none', repeat: -1 });
    const offTurn = deck.onTurn(() => {
      gsap.timeline().to(reelBall, { y: -100, duration: 0.34, ease: 'power2.out', overwrite: 'auto' }).to(reelBall, { y: 0, duration: 0.4, ease: 'power2.in' });
    });
    ScrollTrigger.addEventListener('refresh', placeReelBall);
    extra.push(() => {
      drop.scrollTrigger.kill();
      drop.kill();
      offTurn();
      deck.play(false);
      ScrollTrigger.removeEventListener('refresh', placeReelBall);
      gsap.set([reelBall, reelBall.firstElementChild], { clearProps: 'all' });
    });
    return () => { extra.forEach((f) => f()); clear(); };
  });

  // index.html#portfolio처럼 바로 들어온 경우: 고정 구간만큼 길어진 뒤의 위치로 맞춤.
  // 글꼴·이미지가 늦게 와서 높이가 또 바뀔 수 있으므로, 방문자가 직접 스크롤하기 전까지 몇 번 다시 맞춤
  let touched = false;
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((type) =>
    window.addEventListener(type, () => { touched = true; }, { once: true, passive: true }));
  const align = () => {
    ScrollTrigger.refresh();
    const target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (touched || !target || target === hero) return;
    const staged = window.sceneAnchors?.[location.hash];
    const top = staged ? staged() : target.getBoundingClientRect().top + window.scrollY - 24;
    if (window.lenis) {
      window.lenis.resize();
      window.lenis.scrollTo(top, { immediate: true, force: true });
    } else {
      window.scrollTo(0, top);
    }
  };
  window.addEventListener('load', () => {
    align();
    document.fonts?.ready.then(align);
    setTimeout(align, 600);
  });
})();
