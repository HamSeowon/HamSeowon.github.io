"""하늘 사진을 점 그림(js/sky.js)용 구름 지도로 변환. 밝을수록 구름.

필요: pip install numpy scipy pillow
사용: python tools/make_sky.py assets/hero/sky.webp js/data/clouds.js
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
# 파랑이 옅고 밝은 곳이 구름
cloud = a @ [0.75, 0.35, -0.1]
cloud = nd.gaussian_filter(cloud, 1.1)
lo, hi = np.percentile(cloud, [3, 99.3])
cloud = ((cloud - lo) / (hi - lo)).clip(0, 1)
buf = io.BytesIO()
Image.fromarray((cloud * 255).astype('uint8')).save(buf, 'WEBP', quality=70, method=6)
with open(sys.argv[2], 'w') as f:
    f.write('// tools/make_sky.py로 생성. 밝을수록 구름\n')
    f.write(f"window.CLOUDS = {{ width: {W}, height: {a.shape[0]}, src: 'data:image/webp;base64,{base64.b64encode(buf.getvalue()).decode()}' }};\n")
print(W, a.shape[0], 'KB', len(buf.getvalue()) // 1024, 'median', np.median(cloud).round(2))
