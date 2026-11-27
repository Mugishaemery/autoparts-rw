"""
Measures accuracy for Chapter 4. Prints a Markdown table.

Best way:  put DIFFERENT photos in test_images/<OEM>/ (not used for the index), then
   python evaluate.py --test-dir test_images
Quick way (no test folder): leave-one-out on reference_images (a bit optimistic).
   python evaluate.py
It also shows the average similarity of right vs wrong answers, to help you choose AI_MIN_SIMILARITY.
"""
import argparse
import os

import numpy as np

from build_index import embed_folder
from embedders import get_embedder

BASE = os.path.dirname(os.path.abspath(__file__))


def ranks(sims, labels, skip=None):
    """Return the part labels ordered from most to least similar (best similarity per part)."""
    sims = sims.copy()
    if skip is not None:
        sims[skip] = -9
    best = {}
    for s, l in zip(sims, labels):
        best[l] = max(best.get(l, -9), s)
    ordered = sorted(best.items(), key=lambda kv: -kv[1])
    return [o[0] for o in ordered], [o[1] for o in ordered]


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--embedder', default=os.getenv('EMBEDDER', 'mobilenet'))
    ap.add_argument('--refs', default=os.path.join(BASE, 'reference_images'))
    ap.add_argument('--test-dir', default=None)
    a = ap.parse_args()

    emb = get_embedder(a.embedder)
    E, L = embed_folder(a.refs, emb)
    results = []  # (true label, ordered labels, top similarity)

    if a.test_dir:
        TE, TL = embed_folder(a.test_dir, emb)
        for v, true in zip(TE, TL):
            order, sims = ranks(E @ v, L)
            results.append((true, order, sims[0]))
        mode = f'separate test photos ({len(TL)})'
    else:
        for i, true in enumerate(L):
            order, sims = ranks(E @ E[i], L, skip=i)
            results.append((true, order, sims[0]))
        mode = f'leave-one-out on {len(L)} reference photos'

    n = len(results)
    top1 = sum(r[1][0] == r[0] for r in results)
    top3 = sum(r[0] in r[1][:3] for r in results)
    right = [r[2] for r in results if r[1][0] == r[0]]
    wrong = [r[2] for r in results if r[1][0] != r[0]]

    print(f'\nEvaluation: {mode}, embedder = {emb.name}\n')
    print('| Metric | Result |\n|---|---|')
    print(f'| Photos tested | {n} |')
    print(f'| Top-1 accuracy | {top1 / n * 100:.1f}% ({top1}/{n}) |')
    print(f'| Top-3 accuracy | {top3 / n * 100:.1f}% ({top3}/{n}) |')
    print(f'| Mean similarity when RIGHT | {np.mean(right):.3f} |' if right else '| Mean similarity when RIGHT | n/a |')
    print(f'| Mean similarity when WRONG | {np.mean(wrong):.3f} |' if wrong else '| Mean similarity when WRONG | n/a |')
    print('\nPick AI_MIN_SIMILARITY between the two similarity averages.')
