"""히어로의 테니스 라켓과 공을 직접 렌더링 (스톡 이미지를 쓰지 않음).

필요: pip install numpy scipy pillow
사용: python tools/render_tennis.py assets/hero
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

OUT = sys.argv[1]
LIGHT = np.array([-0.45, -0.60, 0.66]); LIGHT /= np.linalg.norm(LIGHT)


def shade(rgb, n, gloss=0.5, power=50, L=LIGHT):
    """부드러운 3D 조명: 확산광 + 아래쪽 반사광 + 하이라이트."""
    diff = np.clip(n @ L, 0, 1)[..., None]
    HALF = (L + [0, 0, 1]) / np.linalg.norm(L + [0, 0, 1])
    bounce = np.clip(n[..., 1], 0, 1)[..., None] * 0.10
    spec = (np.clip(n @ HALF, 0, 1) ** power)[..., None] * gloss
    c = np.asarray(rgb, float) * (0.60 + 0.46 * diff + bounce)
    return c + (255 - c) * spec


def save(name, col, a, crop=True):
    im = Image.fromarray(np.dstack([col, a * 255]).clip(0, 255).astype('uint8'), 'RGBA')
    im = im.convert('RGBa').resize((im.width // 2, im.height // 2), Image.LANCZOS).convert('RGBA')
    if crop:
        im = im.crop(im.getchannel('A').getbbox())
    im.save(f'{OUT}/float-{name}.webp', quality=90, alpha_quality=95, method=6)
    print(name, *im.size)


def ball(S=800):
    R = S / 2 - 4
    y, x = (np.mgrid[:S, :S] - (S - 1) / 2) / R
    rr = x * x + y * y
    n = np.dstack([x, y, np.sqrt(np.clip(1 - rr, 0, 1))])
    # 실제 테니스공 솔기 곡선을 구 위에 그림
    t = np.linspace(0, 2 * np.pi, 500)
    a, b = 0.72, 0.28
    seam = np.stack([a * np.cos(t) + b * np.cos(3 * t), a * np.sin(t) - b * np.sin(3 * t), 2 * np.sqrt(a * b) * np.sin(2 * t)], 1)
    ry, rz = 0.55, 0.5
    M = np.array([[np.cos(rz), -np.sin(rz), 0], [np.sin(rz), np.cos(rz), 0], [0, 0, 1]]) @ \
        np.array([[np.cos(ry), 0, np.sin(ry)], [0, 1, 0], [-np.sin(ry), 0, np.cos(ry)]])
    seam = (seam @ M.T).astype('float32')
    best = np.full(S * S, -1, 'float32')
    flat = n.reshape(-1, 3).astype('float32')
    for i in range(0, 500, 50):
        best = np.maximum(best, (flat @ seam[i:i + 50].T).max(1))
    d = np.arccos(np.clip(best, -1, 1)).reshape(S, S)
    line = np.clip((0.062 - d) / 0.012, 0, 1)[..., None]
    felt = nd.gaussian_filter(np.random.default_rng(7).normal(size=(S, S)), 1.6)[..., None] * 14
    green = np.array([186, 240, 12.]) + felt          # 쨍한 형광 연두
    edge = np.clip((1 - np.sqrt(rr)) * R / 1.5, 0, 1)
    # 굴러갈 때 빛은 그대로 있도록 두 장으로 나눔: 색·솔기(회전) / 명암(고정)
    save('tennis-ball', green * (1 - line) + np.array([255, 255, 250.]) * line, edge, crop=False)
    diff = np.clip(n @ LIGHT, 0, 1)
    H = (LIGHT + [0, 0, 1]) / np.linalg.norm(LIGHT + [0, 0, 1])
    k = np.clip(0.60 + 0.46 * diff + 0.10 * np.clip(n[..., 1], 0, 1), 0, 1)
    s = np.clip(n @ H, 0, 1) ** 18 * 0.28
    a = 1 - k * (1 - s)
    save('tennis-ball-light', np.repeat((255 * s / np.maximum(a, 1e-6))[..., None], 3, 2), a * edge, crop=False)


def racket():
    W, H = 1000, 2200
    ANGLE = 142                 # 손잡이가 오른쪽 위 코너로, 머리가 왼쪽 아래로 향함
    th = np.radians(ANGLE)      # 돌린 뒤에도 빛이 왼쪽 위에서 오도록 빛을 반대로 돌려 둠
    L = np.array([LIGHT[0] * np.cos(th) - LIGHT[1] * np.sin(th), LIGHT[0] * np.sin(th) + LIGHT[1] * np.cos(th), LIGHT[2]])
    col, al, top = np.zeros((H, W, 3)), np.zeros((H, W)), np.full((H, W), -1e9)

    def tube(pts, r, rgb, lift=0, gloss=0.5):
        """중심선을 따라가는 둥근 관. lift가 클수록 앞에 놓임."""
        nonlocal col, al, top
        pts = np.asarray(pts, float)
        seg = np.linalg.norm(np.diff(pts, axis=0), axis=1)
        s = np.r_[0, np.cumsum(seg)]
        q = np.arange(0, s[-1], 0.7)
        px, py = np.interp(q, s, pts[:, 0]), np.interp(q, s, pts[:, 1])
        x0, x1 = max(int(px.min() - r - 3), 0), min(int(px.max() + r + 4), W)
        y0, y1 = max(int(py.min() - r - 3), 0), min(int(py.max() + r + 4), H)
        m = np.ones((y1 - y0, x1 - x0), bool)
        m[np.round(py - y0).astype(int), np.round(px - x0).astype(int)] = False
        d, (iy, ix) = nd.distance_transform_edt(m, return_indices=True)
        yy, xx = np.mgrid[:m.shape[0], :m.shape[1]]
        nx, ny = (nd.gaussian_filter(v.astype(float), 1.0) / r for v in (xx - ix, yy - iy))
        nz = np.sqrt(np.clip(1 - nx**2 - ny**2, 0, 1))
        n = np.dstack([nx, ny, nz]); n /= np.linalg.norm(n, axis=2, keepdims=True) + 1e-9
        cov = np.clip(r - d + 0.5, 0, 1)
        z = np.where(cov > 0, nz * r + lift, -1e9)
        s_ = np.s_[y0:y1, x0:x1]
        w = (cov * (z >= top[s_]))[..., None]
        col[s_] = col[s_] * (1 - w) + shade(rgb, n, gloss, L=L) * w
        al[s_] = np.maximum(al[s_], cov)
        top[s_] = np.maximum(top[s_], z)

    cx, cy, rx, ry = 500, 640, 400, 560
    frame, string, grip, band = [226, 230, 236], [250, 252, 255], [150, 166, 188], [240, 243, 247]
    for i in range(-6, 7):                                  # 세로줄
        x = cx + i * 58
        k = np.sqrt(max(1 - ((x - cx) / rx) ** 2, 0)) * ry
        tube([(x, cy - k), (x, cy + k)], 6, string, -60 + 3 * (i % 2), 0.2)
    for i in range(-8, 9):                                  # 가로줄
        y = cy + i * 62
        k = np.sqrt(max(1 - ((y - cy) / ry) ** 2, 0)) * rx
        tube([(cx - k, y), (cx + k, y)], 6, string, -60 + 3 * ((i + 1) % 2), 0.2)
    u = np.linspace(0, 1, 60)[:, None]
    for sgn in (-1, 1):                                     # 목 부분 두 갈래
        p0, p1, p2, p3 = (np.array(p, float) for p in ((cx + sgn * 262, cy + 424), (cx + sgn * 150, cy + 600),
                                                      (cx + sgn * 34, cy + 700), (cx + sgn * 26, cy + 890)))
        tube((1 - u)**3 * p0 + 3 * (1 - u)**2 * u * p1 + 3 * (1 - u) * u**2 * p2 + u**3 * p3, 34, frame, 0)
    t = np.linspace(0, 2 * np.pi, 400)
    tube(np.stack([cx + rx * np.cos(t), cy + ry * np.sin(t)], 1), 40, frame, 4)
    tube([(cx, cy + 880), (cx, cy + 1440)], 62, grip, 20, 0.25)     # 손잡이
    for i in range(8):                                      # 그립 테이프 감긴 선
        y = cy + 900 + i * 66
        tube([(cx - 52, y + 40), (cx + 52, y)], 5, [128, 144, 168], 78, 0.1)
    tube([(cx - 24, cy + 852), (cx + 24, cy + 852)], 46, band, 50)
    tube([(cx - 28, cy + 1470), (cx + 28, cy + 1470)], 48, band, 50)
    im = Image.fromarray(np.dstack([col, al * 255]).clip(0, 255).astype('uint8'), 'RGBA').convert('RGBa')
    a = np.array(im.rotate(ANGLE, Image.BICUBIC, expand=True).convert('RGBA')).astype(float)
    save('racket', a[..., :3], a[..., 3] / 255)


if __name__ == '__main__':
    from multiprocessing import Process
    ps = [Process(target=f) for f in (ball, racket)]
    [p.start() for p in ps]; [p.join() for p in ps]
    sys.exit(any(p.exitcode for p in ps))
