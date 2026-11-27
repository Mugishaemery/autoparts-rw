"""
FR4: identify a part from a photo.
Method: image similarity search.
  1. Reference photos of every catalogue part were turned into vectors (build_index.py -> data/index.npz).
  2. A new photo is turned into a vector with the SAME embedder.
  3. The most similar reference parts are returned (Top 3) with a confidence %.
"""
import io
import json
import os
import threading
import warnings

import numpy as np
from PIL import Image, ImageOps

from embedders import EmbedderUnavailable, get_embedder

BASE = os.path.dirname(os.path.abspath(__file__))
ALLOWED_FORMATS = {'JPEG', 'PNG', 'WEBP'}
MAX_PIXELS = 25_000_000  # protects the server from "decompression bomb" images


class ImageError(Exception):
    """The uploaded file is not a usable image."""


class ServiceNotReady(Exception):
    def __init__(self, code, message):
        super().__init__(message)
        self.code = code


def load_image(raw: bytes):
    """Open, check and clean an uploaded image. Returns an RGB PIL image."""
    Image.MAX_IMAGE_PIXELS = MAX_PIXELS
    try:
        with warnings.catch_warnings():
            warnings.simplefilter('error', Image.DecompressionBombWarning)
            probe = Image.open(io.BytesIO(raw))
            probe.verify()                       # checks the file is not corrupt
            img = Image.open(io.BytesIO(raw))    # verify() closes the file, so open again
            if img.format not in ALLOWED_FORMATS:
                raise ImageError('Only JPG, PNG and WEBP are allowed')
            if img.size[0] * img.size[1] > MAX_PIXELS:
                raise ImageError('Image is too large')
            return ImageOps.exif_transpose(img).convert('RGB')  # fix phone rotation
    except ImageError:
        raise
    except Exception as e:  # any Pillow problem = bad image
        raise ImageError('Not a valid image') from e


class ImageService:
    def __init__(self, index_path=None, embedder_name=None):
        self.index_path = index_path or os.path.join(BASE, 'data', 'index.npz')
        self.embedder_name = embedder_name or os.getenv('EMBEDDER', 'mobilenet')
        self.catalog = self._read_json(os.path.join(BASE, 'data', 'catalog.json'))
        self.embedder = None
        self.ready = False
        self.error = None        # (code, message) when loading failed
        self.classes = 0
        self.photos = 0
        self._lock = threading.Lock()

    @staticmethod
    def _read_json(path):
        try:
            with open(path, encoding='utf-8') as f:
                return json.load(f)
        except OSError:
            return {}

    def load(self):
        """Loads the embedder and the index once (called in the background at start-up)."""
        with self._lock:
            if self.ready or self.error:
                return
            try:
                self.embedder = get_embedder(self.embedder_name)
                data = np.load(self.index_path, allow_pickle=False)
                if str(data['embedder']) != self.embedder.name:
                    self.error = ('INDEX_MISMATCH',
                                  f"Index was built with '{data['embedder']}' but the service uses '{self.embedder.name}'. Rebuild the index.")
                    return
                self.emb = data['embeddings'].astype(np.float32)
                self.labels = [str(x) for x in data['labels']]
                self.class_names = sorted(set(self.labels))
                self.class_rows = {c: [i for i, l in enumerate(self.labels) if l == c] for c in self.class_names}
                self.classes, self.photos = len(self.class_names), len(self.labels)
                self.temperature = float(os.getenv('AI_TEMPERATURE', self.embedder.temperature))
                self.min_similarity = float(os.getenv('AI_MIN_SIMILARITY', self.embedder.min_similarity))
                self.ready = True
            except FileNotFoundError:
                self.error = ('NO_INDEX', 'No index found. Add reference photos and run build_index.py')
            except EmbedderUnavailable as e:
                self.error = ('EMBEDDER_UNAVAILABLE', str(e))

    def status(self):
        return {
            'ready': self.ready,
            'embedder': self.embedder_name,
            'classes': self.classes,
            'referencePhotos': self.photos,
            'error': {'code': self.error[0], 'message': self.error[1]} if self.error else None,
        }

    def identify(self, raw: bytes):
        self.load()
        if not self.ready:
            code, msg = self.error or ('NOT_READY', 'Model is still loading')
            raise ServiceNotReady(code, msg)

        img = load_image(raw)
        query = self.embedder.embed(img)
        sims = self.emb @ query  # cosine similarity (vectors have length 1)

        # Best similarity per part (a part has several reference photos)
        class_sims = np.array([sims[self.class_rows[c]].max() for c in self.class_names])

        # Turn similarities into percentages that add up to 100 (softmax).
        # NOTE: this is a RELATIVE confidence between catalogue parts, not a true probability.
        z = class_sims / self.temperature
        z -= z.max()
        p = np.exp(z)
        p /= p.sum()

        order = np.argsort(-class_sims)[:3]
        matches = []
        for rank, i in enumerate(order, start=1):
            oem = self.class_names[i]
            info = self.catalog.get(oem, {})
            matches.append({
                'rank': rank,
                'oem': oem,
                'name': info.get('name'),
                'category': info.get('category'),
                'similarity': round(float(class_sims[i]), 4),
                'confidence': round(float(p[i]) * 100, 1),
            })

        return {
            'method': f'{self.embedder.name} features + cosine similarity',
            'lowConfidence': bool(matches[0]['similarity'] < self.min_similarity),
            'best': matches[0],
            'matches': matches,
        }
