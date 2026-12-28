# Packs a render and its colour map for the site: the render as WebP with alpha, the map as a grey PNG
# where grey = (index + 1) * 12 and 0 is empty, grown 2 px so the render's soft edges always have a part.
import sys
import numpy as np
from PIL import Image
beauty, ids, out_img, out_ids = sys.argv[1:5]
b = Image.open(beauty).convert("RGBA")
x = np.array(Image.open(ids).convert("RGBA"))
alpha = np.array(b)[..., 3]
idx = np.where(x[..., 3] > 0, np.round(x[..., 0] / 10).astype(int), 0)   # render wrote (index + 1) * 10
for _ in range(3):
    empty = (idx == 0) & (alpha > 0)
    if not empty.any(): break
    pad = np.pad(idx, 1)
    nb = np.max(np.stack([pad[1:-1, :-2], pad[1:-1, 2:], pad[:-2, 1:-1], pad[2:, 1:-1]]), axis=0)
    idx = np.where(empty, nb, idx)
idx[alpha == 0] = 0
Image.fromarray((idx * 12).astype(np.uint8), "L").save(out_ids, optimize=True)
b.save(out_img, "WEBP", quality=84, method=6)
print(out_img, out_ids, "parts", sorted(set(np.unique(idx).tolist())))
