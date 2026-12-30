// ===== 카세트 갤러리 =====
// 카세트를 원통 둘레에 세워 두고, 화살표를 누르면 회전문처럼 원통 전체가 한 칸 돌아감.
// 가운데 카세트의 왼쪽 릴에 테니스공이 들어감 (공의 움직임은 js/ball.js).

(() => {
  const deck = document.querySelector('.tape-deck');
  const projects = window.PROJECTS;
  if (!deck || !projects) return;

  const count = projects.length;
  const step = 360 / count;
  const two = (n) => String(n + 1).padStart(2, '0');
  const make = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  };

  const REEL = `<svg viewBox="-50 -50 100 100"><g class="wheel"><circle class="pack" r="48"/><circle class="hub" r="36"/>${
    [0, 60, 120, 180, 240, 300].map((a) => `<rect class="tooth" x="-4" y="-36" width="8" height="11" transform="rotate(${a})"/>`).join('')}</g></svg>`;

  // ---------- 카세트 만들기 ----------
  const ring = deck.querySelector('.tape-ring');
  const tapes = projects.map((p, i) => {
    const live = p.status === 'live';
    const el = make(live ? 'a' : 'div', `tape ${live ? 'is-live' : 'is-soon'}`);
    if (live) el.href = p.link;
    el.setAttribute('aria-label', live ? `${p.name}: view project` : `${p.name || `Project ${two(i)}`}: coming soon`);
    el.style.setProperty('--angle', `${i * step}deg`);

    const front = make('div', 'tape-front');
    const spine = make('div', 'tape-spine', `No.${two(i)}`);
    const label = make('div', 'tape-label');
    const reels = make('div', 'tape-reels');
    reels.innerHTML = `<div class="reel">${REEL}</div><div class="reel">${REEL}</div>`;
    const box = make('div', 'tape-title');
    const words = make('span', '', live ? p.short : 'Coming\nsoon!');
    box.append(words);
    const foot = make('div', 'tape-foot');
    foot.append(make('span', '', `VOL. ${two(i)}`), make('span', 'tape-pill', live ? 'View project' : 'Soon'));
    label.append(make('p', 'tape-brand', 'Selene mix-tape'), reels, box, foot);
    front.append(spine, label);
    el.append(front, make('div', 'tape-side is-left'), make('div', 'tape-side is-right'));
    [...el.children].forEach((c) => c.setAttribute('aria-hidden', 'true'));
    ring.append(el);
    return el;
  });

  // 제목을 칸에 꽉 차게: 들어가는 가장 큰 글자 크기를 이진 탐색으로 찾음
  const fit = () => tapes.forEach((el) => {
    const box = el.querySelector('.tape-title');
    const words = box.firstChild;
    const pad = parseFloat(getComputedStyle(box).paddingLeft) * 2;
    let lo = 8;
    let hi = 120;
    for (let n = 0; n < 12; n++) {
      const mid = (lo + hi) / 2;
      words.style.fontSize = `${mid}px`;
      if (words.offsetWidth <= box.clientWidth - pad && words.offsetHeight <= box.clientHeight - pad) lo = mid;
      else hi = mid;
    }
    words.style.fontSize = `${lo}px`;
  });

  // ---------- 아래 설명 ----------
  const caption = deck.querySelector('.tape-caption');
  function describe(i) {
    const p = projects[i];
    const live = p.status === 'live';
    caption.replaceChildren(
      make('p', 'cap-meta', [`No.${two(i)}`, ...(p.stage === 'wip' ? ['In progress'] : []), ...(live ? p.tools : ['Coming soon'])].join(' · ')),
      make('h3', 'cap-name', p.name || 'Untitled'),
    );
    if (p.line) caption.append(make('p', 'cap-line', p.line));
    if (live) {
      const links = make('p', 'cap-links');
      const study = make('a', '', 'View project');
      study.href = p.link;
      const git = make('a', '', 'GitHub');
      git.href = p.github;
      git.target = '_blank';
      git.rel = 'noopener';
      links.append(study, git);
      caption.append(links);
    }
  }

  // ---------- 넘기기 ----------
  let turn = 0;                            // 계속 커지거나 작아짐 → 끝에서도 같은 방향으로 이어짐
  const listeners = [];
  const wrap = (n) => ((n % count) + count) % count;
  function show(next, quiet) {
    const by = next - turn;
    if (!by && !quiet) return;
    turn = next;
    const now = wrap(turn);
    ring.style.setProperty('--turn', `${-turn * step}deg`);
    tapes.forEach((el, i) => {
      const off = Math.min(wrap(i - now), wrap(now - i));
      el.classList.toggle('is-current', off === 0);
      el.classList.toggle('is-far', off > 1);
      el.tabIndex = off === 0 && el.href ? 0 : -1;
      el.toggleAttribute('aria-hidden', off !== 0);
      if (off !== 0) el.setAttribute('aria-hidden', 'true');
    });
    describe(now);
    if (!quiet) listeners.forEach((f) => f(by));
  }

  deck.querySelector('.tape-prev').addEventListener('click', () => show(turn - 1));
  deck.querySelector('.tape-next').addEventListener('click', () => show(turn + 1));
  deck.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(turn - 1);
    else if (e.key === 'ArrowRight') show(turn + 1);
    else return;
    e.preventDefault();
  });

  // 손가락·마우스로 옆으로 밀기
  const view = deck.querySelector('.tape-view');
  let from = null;
  let swiped = false;
  view.addEventListener('pointerdown', (e) => { from = e.clientX; swiped = false; });
  window.addEventListener('pointerup', (e) => {
    if (from === null) return;
    const dx = e.clientX - from;
    from = null;
    if (Math.abs(dx) < 40) return;
    swiped = true;
    show(turn + (dx < 0 ? 1 : -1));
  });
  window.addEventListener('pointercancel', () => { from = null; });
  view.addEventListener('dragstart', (e) => e.preventDefault());
  view.addEventListener('click', (e) => {
    if (swiped) { e.preventDefault(); swiped = false; return; }
    const i = tapes.indexOf(e.target.closest('.tape'));
    if (i < 0 || i === wrap(turn)) return;  // 가운데 카세트는 링크 그대로
    e.preventDefault();
    show(turn + (wrap(i - turn) === 1 ? 1 : -1));
  });

  show(0, true);
  fit();
  document.fonts?.ready.then(fit);
  let width = 0;
  new ResizeObserver(() => {
    if (tapes[0].offsetWidth !== width) { width = tapes[0].offsetWidth; fit(); }
  }).observe(deck);

  // js/ball.js가 쓰는 것
  window.tapeDeck = {
    // 가운데 카세트 왼쪽 릴 구멍의 자리. offset 값이라 돌아가는 중이거나 떠오르는 중이어도 최종 자리를 알려 줌
    reel(base) {
      const el = tapes[0].querySelector('.reel');
      let x = el.offsetWidth / 2;
      let y = el.offsetHeight / 2;
      for (let n = el; n && n !== base; n = n.offsetParent) { x += n.offsetLeft + (n === el ? 0 : n.clientLeft); y += n.offsetTop + (n === el ? 0 : n.clientTop); }
      return { x, y, size: el.offsetWidth * 0.7 };
    },
    onTurn: (f) => { listeners.push(f); return () => listeners.splice(listeners.indexOf(f), 1); },
    play: (on) => deck.classList.toggle('is-playing', on),
    show, get turn() { return turn; },
  };
})();
