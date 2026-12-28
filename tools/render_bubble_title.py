"""히어로 타이틀(SELENE / HAM)을 비눗방울 질감의 투명 WebP로 렌더링.

글꼴: Sniglet ExtraBold (OFL, https://fonts.google.com/specimen/Sniglet)
필요: pip install numpy scipy pillow
사용: python tools/render_bubble_title.py Sniglet-ExtraBold.ttf assets/hero
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve

FONT, OUT = sys.argv[1], sys.argv[2]
SIZE = 900          # 렌더링 글자 크기 (저장할 때 절반으로 줄여 가장자리를 매끈하게)
PAD = 100           # 반짝임이 잘리지 않게 두는 여백
WHITE = np.array([255, 255, 255.])   # --paper
SKY = np.array([168, 185, 207.])     # --pal-2
SLATE = np.array([90, 109, 113.])    # --pal-4


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def inflate(mask):
    """풍선처럼 부푼 높이의 제곱(u): 가장자리가 0인 포아송 방정식을 풂."""
    idx = -np.ones(mask.shape, int)
    ys, xs = np.nonzero(mask)
    n = len(ys)
    idx[ys, xs] = np.arange(n)
    r, c, v = [np.arange(n)], [np.arange(n)], [np.full(n, 4.)]
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        j = idx[ys + dy, xs + dx]
        ok = j >= 0
        r.append(np.nonzero(ok)[0]); c.append(j[ok]); v.append(np.full(ok.sum(), -1.))
    A = coo_matrix((np.concatenate(v), (np.concatenate(r), np.concatenate(c)))).tocsc()
    h = np.zeros(mask.shape)
    h[ys, xs] = spsolve(A, np.ones(n))
    return h


def over(col, a, c2, a2):
    """c2(불투명도 a2)를 col(불투명도 a) 위에 겹침."""
    out = a2 + a * (1 - a2)
    col = (c2 * a2[..., None] + col * (a * (1 - a2))[..., None]) / np.maximum(out, 1e-6)[..., None]
    return col, out


def letter(mask_aa):
    k = 3                                   # 높이는 1/3 크기에서 계산 후 확대
    H, W = mask_aa.shape
    small = np.array(Image.fromarray((mask_aa * 255).astype('uint8')).resize((W // k, H // k), Image.BOX)) > 127
    u = nd.gaussian_filter(inflate(small), 2.0)
    u = np.array(Image.fromarray(u.astype('float32')).resize((W, H), Image.BICUBIC)) * k * k
    # 높이 h = sqrt(2u) 이므로 법선은 (-du, h). u를 미분해야 가장자리가 깨지지 않음
    gy, gx = np.gradient(nd.gaussian_filter(u, 3))
    h = np.sqrt(np.maximum(2 * u, 0))
    n = np.sqrt(gx**2 + gy**2 + h**2) + 1e-6
    nx, ny, nz = -gx / n, -gy / n, h / n    # ny < 0 이면 위를 향함
    rim = 1 - nz

    col = np.broadcast_to(WHITE, (H, W, 3)).copy()
    a = 0.34 + 0.18 * smooth(0.1, 0.6, rim)                    # 얇은 흰 막
    # 가장자리로 갈수록 짙어지는 비눗방울 테두리 (아래쪽이 조금 더 짙음)
    col, a = over(col, a, SKY, 0.55 * smooth(0.30, 0.75, rim))
    col, a = over(col, a, SLATE, (0.74 + 0.22 * ny) * smooth(0.48, 0.88, rim))
    # 안쪽에 비친 흰 띠 (위: 넓은 하늘 반사, 아래: 반대편 막의 반사)
    top = smooth(-0.35, -0.6, ny) * smooth(-0.93, -0.72, ny) * smooth(0.55, 0.1, nx)
    col, a = over(col, a, WHITE, 0.85 * top)
    d = nx * 0.62 + ny * 0.78
    low = smooth(0.60, 0.72, d) * smooth(0.93, 0.82, d)
    col, a = over(col, a, WHITE, 0.85 * low)
    left = smooth(-0.70, -0.78, nx) * smooth(-0.92, -0.85, nx) * smooth(0.5, 0.2, np.abs(ny))
    col, a = over(col, a, WHITE, 0.92 * left)
    # 점광원 하이라이트
    for lx, ly, p, s in ((-0.50, -0.62, 260, 1.0), (0.62, -0.52, 420, .95), (0.45, 0.66, 500, .8)):
        lz = np.sqrt(1 - lx * lx - ly * ly)
        spec = np.clip(nx * lx + ny * ly + nz * lz, 0, 1) ** p
        col, a = over(col, a, WHITE, np.clip(spec * 2.4, 0, 1) * s)
    # 반짝임을 놓을 자리: 오른쪽 위를 보는 면 중 가장 위쪽
    m = (np.hypot(nx - 0.62, ny + 0.52) < 0.07) & (mask_aa > .9)
    ys, xs = np.nonzero(m)
    spot = None
    if len(ys):
        i = np.argmin(ys - 0.6 * xs)
        spot = (xs[i], ys[i])
    return col, a * mask_aa, spot


def glint(shape, x, y, r):
    """네 갈래로 퍼지는 작은 빛."""
    yy, xx = np.mgrid[:shape[0], :shape[1]]
    dx, dy = np.abs(xx - x) / r, np.abs(yy - y) / r
    star = np.exp(-(dx * 3.2 + dy * 42)) + np.exp(-(dy * 3.2 + dx * 42))
    halo = 0.55 * np.exp(-((dx**2 + dy**2) * 14))
    return np.clip(star + halo, 0, 1)


def word(text, glints):
    font = ImageFont.truetype(FONT, SIZE)
    pos, x = [], PAD
    for ch in text:
        l, t, r, b = font.getbbox(ch)
        pos.append(x - l)
        x += (r - l) + -0.05 * SIZE
    asc, desc = font.getbbox(text)[1], font.getbbox(text)[3]
    W, H = int(x + PAD + 0.05 * SIZE), int(desc - asc + 2 * PAD)
    W += W % 2; H += H % 2
    col, a = np.broadcast_to(WHITE, (H, W, 3)).copy(), np.zeros((H, W))
    spots = []
    for ch, px in zip(text, pos):
        im = Image.new('L', (W, H), 0)
        ImageDraw.Draw(im).text((px, PAD - asc), ch, font=font, fill=255)
        m = np.array(im) / 255.
        cols = np.nonzero(m.max(0))[0]
        x0, x1 = max(cols[0] - 12, 0), min(cols[-1] + 13, W)
        c, al, s = letter(m[:, x0:x1])
        col[:, x0:x1], a[:, x0:x1] = over(col[:, x0:x1], a[:, x0:x1], c, al)
        spots.append(s and (s[0] + x0, s[1]))
    for i, r in glints:
        if spots[i]:
            col, a = over(col, a, WHITE, glint(a.shape, *spots[i], r))
    rgba = np.dstack([col, a * 255]).clip(0, 255).astype('uint8')
    # 투명 가장자리에 색이 번지지 않도록 premultiplied 상태로 축소
    im = Image.fromarray(rgba, 'RGBA').convert('RGBa').resize((W // 2, H // 2), Image.LANCZOS).convert('RGBA')
    im.save(f'{OUT}/title-{text.lower()}.webp', quality=88, alpha_quality=95, method=6)
    print(text, im.size)


if __name__ == '__main__':
    from multiprocessing import Pool
    with Pool(2) as pool:                   # 두 단어를 동시에 렌더링
        pool.starmap(word, [('SELENE', [(0, 170), (3, 120), (5, 190)]),
                            ('HAM', [(1, 190), (2, 130)])])
