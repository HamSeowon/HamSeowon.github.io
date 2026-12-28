"""데이지 사진을 점 그림(js/field.js)용 데이터로 변환.

꽃을 지운 잔디의 어둡기 그림과, 꽃마다의 위치·크기 목록을 js/data/daisies.js에 넣음.
꽃은 목록을 보고 js/field.js가 하나씩 그림 (따로 흔들리게).
(파일을 더블클릭해 열어도 브라우저가 픽셀을 읽을 수 있도록 이미지 파일 대신 데이터로 저장)

필요: pip install numpy scipy pillow
사용: python tools/make_daisies.py <사진.jpg> js/data/daisies.js
"""
import base64
import io
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

W = 480
im = Image.open(sys.argv[1]).convert('RGB')
im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
a = np.array(im).astype(float)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
lum = a @ [0.3, 0.59, 0.11]

petal = (b > 150) & (a.max(2) - a.min(2) < 75)
flower = nd.binary_fill_holes(nd.binary_closing(petal, iterations=2))
flower = nd.binary_opening(flower, iterations=1)
lab, n = nd.label(flower)
size = nd.sum(flower, lab, range(1, n + 1))
flower = np.isin(lab, 1 + np.nonzero(size > 30)[0])
center = nd.binary_dilation(flower & (r > 140) & (r - b > 70) & (g > 100))
center &= flower

# 꽃을 지우고 주변 잔디 색으로 메움 → 꽃이 움직여도 뒤가 비지 않음
hole = nd.binary_dilation(flower, iterations=3)
w = nd.gaussian_filter((~hole).astype(float), 6)
fill = nd.gaussian_filter(np.where(hole, 0, lum), 6) / np.maximum(w, 1e-3)
grass = np.where(hole, fill + (nd.gaussian_filter(np.random.default_rng(3).normal(size=lum.shape), 0.9) * 40), lum)
# 큰 밝기 차이(햇빛)는 줄이고 풀잎 결은 살림
flat = grass - 0.55 * nd.gaussian_filter(grass, 40)
flat = nd.gaussian_filter(flat, 1.8)      # 잔무늬를 눌러 눈이 편하게
rank = flat.ravel().argsort().argsort().reshape(flat.shape) / flat.size
dark = 1 - rank

# 꽃 목록: 노란 꽃술의 가운데와, 거기서 꽃잎이 이어지는 평균 거리
lab, n = nd.label(center)
flowers = []
for i in range(1, n + 1):
    if (lab == i).sum() < 8:
        continue
    cy, cx = nd.center_of_mass(lab == i)
    reach = []
    for t in np.linspace(0, 2 * np.pi, 24, endpoint=False):
        d = 0
        while d < 15:
            y, x = int(cy + np.sin(t) * d), int(cx + np.cos(t) * d)
            if not (0 <= y < flower.shape[0] and 0 <= x < W and flower[y, x]):
                break
            d += 0.5
        reach.append(d)
    radius = float(np.clip(np.percentile(reach, 60), 7.5, 13.5))
    if all((cx - f[0])**2 + (cy - f[1])**2 > 40 for f in flowers):
        flowers.append([round(float(v), 1) for v in (cx, cy, radius)])

buf = io.BytesIO()
Image.fromarray((dark * 255).clip(0, 255).astype('uint8')).save(buf, 'WEBP', quality=60, method=6)
with open(sys.argv[2], 'w') as f:
    f.write('// tools/make_daisies.py로 생성. src: 잔디 어둡기, flowers: [x, y, 반지름]\n')
    f.write(f"window.DAISIES = {{ width: {W}, height: {a.shape[0]}, flowers: {str(flowers).replace(' ', '')}, src: 'data:image/webp;base64,{base64.b64encode(buf.getvalue()).decode()}' }};\n")
print(W, a.shape[0], 'flowers', len(flowers), 'KB', len(buf.getvalue()) // 1024)
