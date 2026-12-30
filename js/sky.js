// ===== 첫 화면의 점 그림 하늘과 별 =====
// 데이지 들판(js/field.js)과 같은 방식: 이웃한 두 색을 8×8 바이어 무늬로 섞음(디더링).
// 구름은 아주 천천히 흐르고, 오른쪽 아래 별은 조금씩 흔들리며 반짝임.

(() => {
  const canvas = document.querySelector('#skyDots');
  const data = window.CLOUDS;
  const ctx = canvas && canvas.getContext('2d');
  if (!ctx || !data) return;

  const BAYER = Float32Array.from({ length: 64 }, (_, i) => {
    let v = 0;
    for (let bit = 0; bit < 3; bit++) {
      const x = (i >> bit) & 1;
      const y = (i >> (bit + 3)) & 1;
      v = v * 4 + ((x ^ y) * 2 + y);
    }
    return (v + 0.5) / 64;
  });

  const css = getComputedStyle(document.documentElement);
  const rgb = (name) => {
    const n = parseInt(css.getPropertyValue(name).trim().slice(1), 16);
    return 0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16);   // 캔버스 메모리 순서(ABGR)
  };
  // 짙은 하늘 → 구름
  const mix = (a, b) => 0xff000000 | (((a & 0xfefefe) >>> 1) + ((b & 0xfefefe) >>> 1));   // 두 색의 중간
  const [deep, mid, pale, cloud] = ['--sky-deep', '--pal-2', '--sky-pale', '--sky-cloud'].map(rgb);
  const TONES = [deep, mix(deep, mid), mid, pale, cloud];  // 이웃한 색끼리 가까워야 점이 눈에 덜 자극적
  const STAR = cloud;
  const STAR_SHADE = rgb('--sky-pale');
  const STAR_HEART = rgb('--field-center');

  // 별: 736×414 틀을 화면 오른쪽 아래에 맞춤. [가운데 x, y, 크기, 기울기]
  const STARS = [
    [644, 270, 128, 0.1], [435, 317, 76, -0.2], [457, 118, 52, 0.25], [279, 252, 36, 0.3],
    [592, 42, 32, 0.15], [735, 106, 58, -0.15], [280, 412, 50, -0.1],
  ];

  let map = null;
  let cols = 0;
  let rows = 0;
  let cell = 4;
  let out;
  let buf;
  let calm;                                // 글씨 뒤는 구름을 걷어 흰 글씨가 읽히게 (칸마다 0~1)
  let unit = 1;                            // 별 틀 한 칸 = 캔버스 몇 칸

  function resize() {
    const w = canvas.parentNode.offsetWidth;
    const h = canvas.parentNode.offsetHeight;
    cell = w >= 1280 ? 4 : 3;
    cols = Math.ceil(w / cell);
    rows = Math.ceil(h / cell);
    canvas.width = cols;
    canvas.height = rows;
    canvas.style.width = `${cols * cell}px`;
    canvas.style.height = `${rows * cell}px`;
    out = ctx.createImageData(cols, rows);
    buf = new Uint32Array(out.data.buffer);
    // 내비, 타이틀, 소개 줄이 놓인 자리를 재서 그 둘레를 비움
    // (offset 값은 스크롤 장면에서 글씨가 움직이는 중이어도 원래 자리를 알려 줌)
    const hero = canvas.parentNode.parentNode;
    const place = (el) => {
      let left = 0, top = 0;
      for (let e = el; e && e !== hero; e = e.offsetParent) { left += e.offsetLeft; top += e.offsetTop; }
      return { left, top, right: left + el.offsetWidth, bottom: top + el.offsetHeight };
    };
    const spots = [['.hero-nav', 60, 46], ['.hero-title', 90, 70], ['.hero-tagline', 90, 60], ['.scroll-cue span', 70, 40]].map(([sel, mx, my]) => {
      const el = document.querySelector(sel);
      let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
      (el.children.length ? [...el.children] : [el]).forEach((c) => {
        const q = place(c);
        l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom);
      });
      return { x: (l + r) / 2, y: (t + b) / 2, w: (r - l) / 2, h: (b - t) / 2, mx, my };
    });
    calm = new Float32Array(cols * rows);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        let k = 1;
        for (const q of spots) {
          const dx = Math.max(0, Math.abs(x * cell - q.x) - q.w) / q.mx / 1.6;
          const dy = Math.max(0, Math.abs(y * cell - q.y) - q.h) / q.my / 1.6;
          const d = Math.min(1, Math.hypot(dx, dy));
          k *= d * d * (3 - 2 * d);
        }
        calm[y * cols + x] = k;
      }
    }
    unit = (w < 768 ? w * 0.88 : Math.min(w * 0.52, 900)) / 736 / cell;
  }

  function render(time) {
    if (!map) return;
    const { width: SW, height: SH } = data;
    const scale = Math.min(SW * 0.94 / cols, SH / rows);     // 좌우로 흐를 여유를 남기고 화면을 채움
    const ox = (SW - cols * scale) / 2 + Math.sin(time * 0.05) * SW * 0.028;
    const oy = (SH - rows * scale) / 2;
    for (let y = 0; y < rows; y++) {
      const sy = oy + y * scale;
      const line = Math.min(SH - 1, sy | 0) * SW;
      const sway = Math.sin(time * 0.16 + sy * 0.022) * 2.5;  // 구름 결이 층마다 조금 다르게 흐름
      for (let x = 0; x < cols; x++) {
        const u = Math.min(SW - 1, Math.max(0, (ox + x * scale + sway) | 0));
        const c = map[line + u] / 255;
        const k = calm[y * cols + x];
        const v = c * (0.36 + 0.64 * k) * 3.999;
        const low = v | 0;
        buf[y * cols + x] = TONES[v - low > BAYER[(y & 7) * 8 + (x & 7)] ? low + 1 : low];
      }
    }

    STARS.forEach(([px, py, size, tilt], n) => {
      const cx = cols - (736 - px) * unit;
      const cy = rows - (414 - py) * unit + Math.sin(time * 0.6 + n * 1.9) * 0.8;
      const r = size * unit;
      const turn = tilt + Math.sin(time * 0.45 + n * 2.3) * 0.09;
      const glow = 0.5 + 0.5 * Math.sin(time * 0.9 + n * 1.7);
      const reach = r * 1.35;
      for (let y = Math.max(0, Math.floor(cy - reach)); y <= Math.min(rows - 1, cy + reach); y++) {
        for (let x = Math.max(0, Math.floor(cx - reach)); x <= Math.min(cols - 1, cx + reach); x++) {
          const dx = x + 0.5 - cx;
          const dy = y + 0.5 - cy;
          // 다섯 꼭지 별의 가장자리까지 거리 (끝은 살짝 둥글게)
          const slice = (Math.PI * 2) / 5;
          let a = (Math.atan2(dy, dx) + Math.PI / 2 - turn) % slice;
          if (a < 0) a += slice;
          a = Math.min(a, slice - a);
          const inner = 0.5;
          const edge = (inner * Math.sin(slice / 2)) / (Math.sin(slice / 2 - a) * 1 + inner * Math.sin(a));
          const d = Math.hypot(dx, dy) / r / Math.min(0.93, edge);
          const th = BAYER[(y & 7) * 8 + (x & 7)];
          const i = y * cols + x;
          if (d < 0.17) buf[i] = STAR_HEART;
          else if (d < 1) buf[i] = d < 0.84 && th < 0.3 + (1 - glow) * 0.25 - Math.abs(d - 0.5) * 0.3 ? STAR_SHADE : STAR;
          else if (d > 1.08 && th < (1.42 - d) * (0.35 + glow * 0.5)) buf[i] = STAR;     // 둘레의 빛
        }
      }
    });
    ctx.putImageData(out, 0, 0);
  }

  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = data.width;
    c.height = data.height;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0);
    const px = x.getImageData(0, 0, c.width, c.height).data;
    map = Uint8Array.from({ length: c.width * c.height }, (_, i) => px[i * 4]);
    resize();
    render(0);
    // 천천히 움직이므로 초당 15번이면 충분. 하늘이 안 보이면 쉼
    let last = 0;
    const loop = (now) => {
      requestAnimationFrame(loop);
      if (still.matches || now - last < 64 || window.scrollY > window.innerHeight * 3) return;
      if (getComputedStyle(canvas).visibility === 'hidden') return;
      last = now;
      render(now / 1000);
    };
    requestAnimationFrame(loop);
  };
  // 글꼴이 늦게 도착하면 글씨 폭이 바뀌므로 다시 맞춤
  document.fonts.ready.then(() => { if (map) { resize(); render(performance.now() / 1000); } });
  img.src = data.src;
  new ResizeObserver(() => { if (map) { resize(); render(performance.now() / 1000); } }).observe(canvas.parentNode);
})();
