"""흰 배경 JPG에서 히어로에 떠다니는 오브젝트를 투명 WebP로 오려냄.

필요: pip install numpy scipy pillow
사용: python tools/cut_floaters.py <원본 폴더> assets/hero
"""
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.interpolate import splev, splprep

SRC, OUT = sys.argv[1], sys.argv[2]
GLASS, RING = '1440e1a4100476f9902457ff888a1a3d', '1ec078fe622c8562bd2f58a221507c7a'
STAR = '4d3db0897985560bf5cc46c36f56a11d'
YELLOW, SOFT = '1e96e7281bb4dd8a52f3019dfdaa59f7', '553ead0b9d52c87bac7f9b6f69d39bb7'
PHONES, COFFEE = '75e1612b9773d5337adcd5a566846ff4', 'b7d8c6b08a7eadf177c40e16a3235718'
CLIPS, BIG = 'ce28b39ed087902ad74b0d99139e47f9', '9e18c8e1f57b1811bf470e52019cf017'
BLOB, BUBBLE = '9a2a58c9c87da7bec157cff2a039a1a8', '8fbd583f815c661c3f1a89595082ea41'
Z = 2   # 2배로 키워서 가장자리를 매끈하게


def load(name, box):
    im = Image.open(f'{SRC}/{name}.jpg').convert('RGB').crop(box)
    return np.array(im.resize((im.width * Z, im.height * Z), Image.LANCZOS)).astype(float)


def biggest(m):
    lab, n = nd.label(m)
    return lab == 1 + np.argmax(nd.sum(m, lab, range(1, n + 1)))


def disk(r):
    y, x = np.mgrid[-r:r + 1, -r:r + 1]
    return x * x + y * y <= r * r


def silhouette(a, thr, fill=True, round_r=0):
    """배경보다 어두운 가장 큰 덩어리의 윤곽 → 1px 안쪽으로 줄이고 부드럽게."""
    m = biggest(nd.binary_closing(np.pad(a.min(2) < thr, 20), disk(4)))
    if fill:
        m = nd.binary_fill_holes(m)
    if round_r:
        m = nd.binary_opening(m, disk(round_r))
    return soft(m[20:-20, 20:-20])


def soft(m):
    g = nd.gaussian_filter(m.astype(float), 3.5, mode='nearest')
    return np.clip((g - 0.55) / 0.4, 0, 1)


def glass(a, base, k, shine):
    """흰 배경 위의 색을 '투명한 막 + 색'으로 분해. 흰 부분은 비치고, 빛나는 부분만 다시 희게."""
    t = 1 - a.min(2) / 255
    al = np.clip(base + k * t, 0, 0.95)
    col = np.clip(255 - (255 - a) / al[..., None], 0, 255)
    # 주변보다 밝은 부분 = 하이라이트
    lum = a.mean(2)
    hi = np.clip((lum - nd.gaussian_filter(lum, 14)) / 22, 0, 1) * shine
    out = hi + al * (1 - hi)
    col = (255 * hi[..., None] + col * (al * (1 - hi))[..., None]) / out[..., None]
    return col, out


def save(name, col, al):
    ys, xs = np.nonzero(al > 0.01)
    s = np.s_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    im = Image.fromarray(np.dstack([col, al * 255])[s].clip(0, 255).astype('uint8'), 'RGBA')
    im.save(f'{OUT}/float-{name}.webp', quality=86, alpha_quality=92, method=6)
    print(name, *im.size)


a = load(GLASS, (190, 0, 522, 325))
c, al = glass(a, 0.42, 1.3, 0.75)
save('star-blue', c, al * silhouette(a, 246, round_r=26))

a = load(RING, (30, 245, 630, 1020))
save('ring', a, silhouette(a, 243, fill=False, round_r=12))

a = load(STAR, (172, 182, 562, 560))
c, al = glass(a, 0.58, 1.1, 0.85)
save('star-clear', c, al * silhouette(a, 246, round_r=10))

a = load(YELLOW, (380, 390, 820, 810))
save('star-yellow', a, silhouette(a, 248))

# 헤드폰: 머리띠와 이어컵 사이는 뚫고, 머리띠 안쪽 그물망은 반투명하게
a = load(PHONES, (215, 230, 500, 590))
al = silhouette(a, 249, fill=False)
yy, xx = np.mgrid[:a.shape[0], :a.shape[1]] / Z
cup = (yy + 230 > 415) & (xx + 215 > 440)               # 오른쪽 이어컵: 흰 하이라이트로 패인 곳을 메움
m = np.pad(al > 0.5, 60)
closed = nd.binary_closing(m, disk(24))[60:-60, 60:-60]
al = np.where(cup, np.maximum(al, soft(closed)), al)
holes, n = nd.label(nd.binary_fill_holes(al > 0.5) & (al <= 0.5))
for i in range(1, n + 1):
    m = holes == i
    size, cy = m.sum(), nd.center_of_mass(m)[0] / Z + 230
    if size < 40000 and (size > 8000 or cy > 400):       # 그물망은 반투명, 컵 위의 작은 구멍은 불투명
        g = nd.gaussian_filter(nd.binary_dilation(m, disk(5)).astype(float), 1.5)
        al = np.maximum(al, g * (0.5 if size > 8000 else 1))
save('headphones', a, al)

# 커피: 컵은 불투명, 뚜껑의 투명 플라스틱만 비치게
a = load(COFFEE, (210, 105, 525, 630))
c, g = glass(a, 0.30, 1.6, 0.6)
yy = np.mgrid[:a.shape[0], :a.shape[1]][0] / Z + 105
gray = np.clip((45 - (a.max(2) - a.min(2))) / 25, 0, 1)
w = nd.gaussian_filter(gray * np.clip((296 - yy) / 8, 0, 1) * (yy > 226), 2)
sil = silhouette(a, 242, round_r=14)
save('coffee', c * w[..., None] + a * (1 - w[..., None]), (g * w + 1 - w) * sil)

a = load(CLIPS, (255, 330, 855, 770))
save('clips', a, silhouette(a, 236, fill=False))

for i, box in enumerate([(170, 608, 356, 802), (378, 506, 566, 698)], 1):
    a = load(SOFT, box)
    c, al = glass(a, 0.24, 3.6, 0.9)
    save(f'star-soft-{i}', c, al * silhouette(a, 249, round_r=10))

a = load(BIG, (155, 178, 809, 822))
a = np.clip(a * 255 / np.array([246, 246, 244]), 165, 255)      # 배경을 흰색으로 맞추고 검은 얼룩을 눌러 줌
c, al = glass(a, 0.16, 2.2, 0.8)
yy, xx = np.mgrid[:a.shape[0], :a.shape[1]]
d = np.hypot((xx / Z + 155 - 481.5) / 316, (yy / Z + 178 - 500) / 311)
save('bubble-big', c, al * np.clip((1 - d) * 316 * Z / 4, 0, 1))

a = load(BLOB, (240, 375, 563, 685))
save('blob-right', a, silhouette(a, 247, round_r=30))
a = load(BLOB, (25, 610, 152, 742))
save('ball', a, silhouette(a, 247))
# 왼쪽 큰 덩어리는 뒤쪽 덩어리와 붙어 있어 윤곽을 점으로 지정
pts = [(-30, 165), (15, 136), (40, 130), (75, 128), (110, 133), (145, 147), (165, 160), (185, 176), (204, 199), (220, 219),
       (235, 235), (252, 242), (285, 243), (315, 249), (341, 267), (357, 290), (362, 315), (358, 340), (345, 364), (325, 381),
       (300, 390), (277, 397), (266, 406), (262, 425), (260, 448), (255, 472), (244, 500), (225, 530), (200, 554),
       (165, 573), (125, 579), (85, 573), (50, 553), (20, 523), (-1, 490), (-30, 430)]
tck, _ = splprep(np.array(pts, float).T, s=12)
x, y = splev(np.linspace(0, 1, 800), tck)
a = load(BLOB, (0, 110, 380, 600))
m = Image.new('L', (a.shape[1], a.shape[0]))
ImageDraw.Draw(m).polygon([(px * Z, (py - 110) * Z) for px, py in zip(x, y)], fill=1)
save('blob-left', a, soft(np.array(m) > 0))

# 비눗방울 3개: 원으로 오려냄 (중심 x, y, 반지름)
for i, (cx, cy, r) in enumerate([(422, 1085.5, 76), (633, 313, 70.5), (570, 944, 52.5)], 1):
    p = int(r + 6)
    x0, y0 = int(cx) - p, int(cy) - p
    a = load(BUBBLE, (x0, y0, x0 + 2 * p, y0 + 2 * p))
    c, al = glass(a, 0.18, 1.5, 0.5)
    yy, xx = np.mgrid[:a.shape[0], :a.shape[1]]
    d = np.hypot(xx - (cx - x0) * Z, yy - (cy - y0) * Z)
    save(f'bubble-{i}', c, al * np.clip((r * Z - d) / 3, 0, 1))
