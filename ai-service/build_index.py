"""
Build the search index from your reference photos.

  Folder layout:   reference_images/<OEM-NUMBER>/photo1.jpg, photo2.jpg ...
  Example:         reference_images/90915-YZZE1/oil_filter_front.jpg

  python build_index.py --init-folders    # creates one empty folder per catalogue part
  python build_index.py                   # builds data/index.npz
Use the SAME embedder here and on the server (EMBEDDER env variable).
"""
import argparse
import json
import os
import sys

import numpy as np

from embedders import get_embedder
from image_service import ImageError, load_image

BASE = os.path.dirname(os.path.abspath(__file__))
EXTS = ('.jpg', '.jpeg', '.png', '.webp')


def list_photos(folder):
    out = []
    for oem in sorted(os.listdir(folder)):
        sub = os.path.join(folder, oem)
        if os.path.isdir(sub):
            out += [(oem, os.path.join(sub, f)) for f in sorted(os.listdir(sub)) if f.lower().endswith(EXTS)]
    return out


def embed_folder(folder, embedder):
    vectors, labels = [], []
    for oem, path in list_photos(folder):
        try:
            with open(path, 'rb') as f:
                vectors.append(embedder.embed(load_image(f.read())))
            labels.append(oem)
        except ImageError:
            print(f'  skipped (bad image): {path}')
    return np.array(vectors, dtype=np.float32), labels


def build(ref_dir, out_path, embedder):
    vectors, labels = embed_folder(ref_dir, embedder)
    if len(labels) == 0:
        raise SystemExit('No photos found. Put photos in reference_images/<OEM>/')
    np.savez_compressed(out_path, embeddings=vectors, labels=np.array(labels, dtype='U64'), embedder=np.array(embedder.name))
    return labels


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--init-folders', action='store_true')
    ap.add_argument('--embedder', default=os.getenv('EMBEDDER', 'mobilenet'))
    ap.add_argument('--refs', default=os.path.join(BASE, 'reference_images'))
    ap.add_argument('--out', default=os.path.join(BASE, 'data', 'index.npz'))
    a = ap.parse_args()

    catalog = json.load(open(os.path.join(BASE, 'data', 'catalog.json'), encoding='utf-8'))

    if a.init_folders:
        for oem in catalog:
            os.makedirs(os.path.join(a.refs, oem), exist_ok=True)
        print(f'Created {len(catalog)} folders in {a.refs}')
        sys.exit(0)

    labels = build(a.refs, a.out, get_embedder(a.embedder))
    counts = {o: labels.count(o) for o in set(labels)}
    print(f'Index built: {len(labels)} photos, {len(counts)} parts -> {a.out}')
    for oem in catalog:
        n = counts.get(oem, 0)
        if n < 5:
            print(f'  WARNING {oem}: {n} photo(s). Aim for 5 to 10 (different angles and light).')
