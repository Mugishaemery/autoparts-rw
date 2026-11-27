"""
An EMBEDDER turns a photo into a list of numbers (a "feature vector").
Photos of the same part give vectors that point in a similar direction.
We compare vectors with cosine similarity (a dot product, because every vector has length 1).
"""
import numpy as np


class EmbedderUnavailable(Exception):
    """Raised when the chosen embedder cannot start (for example TensorFlow is not installed)."""


class HistogramEmbedder:
    """Very small fallback: colour histogram + tiny grayscale thumbnail. Good for tests, NOT for the defense."""
    name = 'histogram'
    temperature = 0.02      # controls how "sure" the confidence % looks
    min_similarity = 0.85   # below this the answer is marked low-confidence

    def embed(self, img):
        small = img.resize((64, 64))
        hsv = np.asarray(small.convert('HSV'), dtype=np.float32).reshape(-1, 3)
        hist, _ = np.histogramdd(hsv, bins=(8, 4, 4), range=((0, 256), (0, 256), (0, 256)))
        hist = hist.ravel()
        hist /= hist.sum() + 1e-9
        hist /= np.linalg.norm(hist) + 1e-9

        gray = np.asarray(img.convert('L').resize((16, 16)), dtype=np.float32).ravel()
        gray -= gray.mean()
        gray /= np.linalg.norm(gray) + 1e-9

        vec = np.concatenate([hist, gray])
        return vec / (np.linalg.norm(vec) + 1e-9)


class MobileNetEmbedder:
    """MobileNetV2 trained on ImageNet (transfer learning). We use it only as a feature extractor."""
    name = 'mobilenet'
    temperature = 0.05
    min_similarity = 0.55   # starting guess: calibrate with evaluate.py on YOUR photos

    def __init__(self):
        try:
            import tensorflow as tf
        except ImportError as e:
            raise EmbedderUnavailable('TensorFlow is not installed') from e
        self._tf = tf
        # include_top=False + pooling='avg' => one 1280-number vector per photo
        self._model = tf.keras.applications.MobileNetV2(
            weights='imagenet', include_top=False, pooling='avg', input_shape=(224, 224, 3))

    def embed(self, img):
        arr = np.asarray(img.resize((224, 224)), dtype=np.float32)[None]
        arr = self._tf.keras.applications.mobilenet_v2.preprocess_input(arr)
        vec = self._model.predict(arr, verbose=0)[0]
        return vec / (np.linalg.norm(vec) + 1e-9)


def get_embedder(name):
    if name == 'histogram':
        return HistogramEmbedder()
    if name == 'mobilenet':
        return MobileNetEmbedder()
    raise EmbedderUnavailable(f'Unknown embedder "{name}"')
