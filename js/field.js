// ===== 살랑이는 데이지 들판 (점 그림) =====
// 화면을 작은 칸으로 나누고, 칸마다 8×8 바이어 무늬와 비교해 점을 찍을지 정함(디더링).
// 잔디는 사진을 읽는 위치를 조금씩 밀어서, 꽃은 한 송이씩 따로 움직여서 바람을 표현.

window.createDaisyField = (canvas) => {
  const ctx = canvas.getContext('2d');
  const data = window.DAISIES;
  if (!ctx || !data) return null;

  // 8×8 바이어 행렬 (0~1)
  const BAYER = new Float32Array(64);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      let v = 0;
      for (let bit = 0; bit < 3; bit++) {
        const xb = (x >> bit) & 1;
        const yb = (y >> bit) & 1;
        v = v * 4 + ((xb ^ yb) * 2 + yb);
      }
      BAYER[y * 8 + x] = (v + 0.5) / 64;
    }
  }

  const css = getComputedStyle(document.documentElement);
  const rgb = (name) => {
    const n = parseInt(css.getPropertyValue(name).trim().slice(1), 16);
    return 0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16);   // 캔버스 메모리 순서(ABGR)
  };
  const GRASS = rgb('--field-grass');
  const CENTER = rgb('--field-center');
  const PAPER = rgb('--paper');

  const { width: SW, height: SH, flowers } = data;
  let map = null;                          // 잔디 어둡기
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = SW; c.height = SH;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0);
    const px = x.getImageData(0, 0, SW, SH).data;
    map = new Uint8Array(SW * SH);
    for (let i = 0; i < map.length; i++) map[i] = px[i * 4];
  };
  img.src = data.src;

  let cols = 0;
  let rows = 0;
  let cell = 5;
  let ragged;
  let covers;
  let out;
  let buf;
  function resize(w, h) {
    cell = w >= 1280 ? 4 : 3;
    cols = Math.ceil(w / cell);
    rows = Math.ceil(h / cell);
    canvas.width = cols;
    canvas.height = rows;
    canvas.style.width = `${cols * cell}px`;
    canvas.style.height = `${rows * cell}px`;
    out = ctx.createImageData(cols, rows);
    buf = new Uint32Array(out.data.buffer);
    covers = new Float32Array(cols * rows);
    // 자라나는 가장자리를 들쭉날쭉하게
    ragged = Float32Array.from({ length: cols }, (_, i) => {
      const x = i * cell / 5;
      return 0.06 * Math.sin(x * 0.055 + 1.3) + 0.045 * Math.sin(x * 0.13 + 4) + 0.02 * Math.sin(x * 0.31);
    });
  }

  const smooth = (a, b, x) => {
    const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };

  // 바람: 왼쪽에서 오른쪽으로 지나가는 큰 물결 × 세졌다 약해지는 돌풍
  const gust = (time, x) => 0.65 + 0.35 * Math.sin(time * 0.32 - x * 0.009);
  const wave = (time, x, y) => Math.sin(time * 0.7 - x * 0.02 + y * 0.012);

  // time: 초 / grow: 아래에서 위로 자라남 0~1 / soft: 위쪽 가장자리도 흐리게(폰)
  // clearings: 문장이 놓일 빈자리 [{ x, y, rx, ry, open: 0~1 }] (px) / ball: 공 위치(px). 지나가면 꽃이 비켜남
  function render({ time, grow, clearings, ball, soft }) {
    if (!map || !cols) return;
    buf.fill(0);
    const scale = SW / Math.max(cols, rows * 0.62);          // 한 칸 = 사진 몇 픽셀
    const ox = (SW - cols * scale) / 2;
    const oy = Math.max(0, (SH - rows * scale) * 0.45);

    const opened = Math.max(...clearings.map((c) => c.open));

    // 1) 칸마다 얼마나 덮을지 + 잔디
    const shift = new Float32Array(Math.ceil(cols / 4));
    for (let y = 0; y < rows; y++) {
      const up = 1 - y / rows;                               // 0 = 맨 아래
      // 맨 아랫줄은 점점 성겨져 다음 흰 배경으로 이어짐
      let edge = 1 - opened * (1 - smooth(0, 0.12, up));
      if (soft) edge *= smooth(0, 0.16, 1 - up);
      const sy = oy + y * scale;
      const line = Math.min(SH - 1, sy | 0) * SW;
      if (y % 3 === 0) {                                     // 바람은 천천히 변하므로 몇 칸마다 한 번만 계산
        for (let b = 0; b < shift.length; b++) {
          const x = ox + b * 4 * scale;
          shift[b] = gust(time, x) * wave(time, x, sy) * 2;
        }
      }
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        let cover = smooth(0, 0.42, grow * 1.6 - up - 0.1 + ragged[x]) * edge;
        for (let c = 0; cover > 0 && c < clearings.length; c++) {
          const { x: hx, y: hy, rx, ry, open } = clearings[c];
          if (open <= 0) continue;
          const dx = (x * cell - hx) / rx;
          const dy = (y * cell - hy) / ry;
          cover *= smooth(open * 1.5 - 0.7, open * 1.5, Math.sqrt(dx * dx + dy * dy) + ragged[x] * 0.7);
        }
        covers[i] = cover;
        if (cover <= 0) continue;
        const u = ((ox + x * scale + shift[x >> 2]) | 0) + SW;
        const tone = 0.16 + 0.56 * (map[line + (u % SW)] / 255);
        if (BAYER[(y & 7) * 8 + (x & 7)] < tone * cover) buf[i] = GRASS;
      }
    }

    // 2) 꽃: 한 송이씩. 줄기 끝에서 흔들리듯 위치와 기울기가 함께 움직임
    for (let n = 0; n < flowers.length; n++) {
      const [px, py, pr] = flowers[n];
      const r = (pr / scale) * 1.12;
      const g = gust(time, px);
      const w = wave(time, px, py);
      const own = Math.sin(time * (0.8 + (n % 7) * 0.06) + n * 2.4);
      let cx = (px - ox + g * (w * 2.8 + own * 1.3)) / scale;
      let cy = (py - oy + g * (own * 1.2 - Math.abs(w) * 0.8)) / scale;
      if (ball) {
        const bx = cx * cell - ball.x;
        const by = cy * cell - ball.y;
        const push = Math.exp(-(bx * bx + by * by) / (ball.r * ball.r)) * (ball.r / cell) * 0.7;
        const far = Math.hypot(bx, by) || 1;
        cx += (bx / far) * push;
        cy += (by / far) * push;
      }
      if (cx < -r || cy < -r || cx > cols + r || cy > rows + r) continue;
      const home = Math.min(rows - 1, Math.max(0, cy | 0)) * cols + Math.min(cols - 1, Math.max(0, cx | 0));
      const bloom = smooth(0.25, 0.8, covers[home]);         // 들판이 덮이면 피고, 걷히면 오므라듦
      if (bloom <= 0) continue;

      const size = r * bloom;
      const petals = 9 + (n % 3);
      const turn = n * 1.7 + g * w * 0.12 + own * 0.05;
      const lean = 0.86 + 0.1 * Math.sin(n * 3.1) + g * w * 0.05;   // 살짝 옆을 보는 꽃
      for (let y = Math.max(0, Math.floor(cy - size)); y <= Math.min(rows - 1, cy + size); y++) {
        for (let x = Math.max(0, Math.floor(cx - size)); x <= Math.min(cols - 1, cx + size); x++) {
          const dx = x + 0.5 - cx;
          const dy = (y + 0.5 - cy) / lean;
          const d = Math.sqrt(dx * dx + dy * dy) / size;
          if (d > 1) continue;
          const i = y * cols + x;
          if (d < 0.3) { buf[i] = CENTER; continue; }
          // 꽃잎: 바깥으로 갈수록 사이가 벌어짐
          const petal = Math.abs(Math.cos((Math.atan2(dy, dx) + turn) * petals * 0.5));
          if (petal > (d - 0.42) * 1.05) buf[i] = PAPER;
        }
      }
    }
    ctx.putImageData(out, 0, 0);
  }

  return { resize, render, clear: () => cols && ctx.clearRect(0, 0, cols, rows) };
};
