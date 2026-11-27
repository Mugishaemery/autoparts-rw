"""Starts the AI service on your computer (works on Windows, Mac and Linux).
Uses the small test embedder, so you do NOT need TensorFlow just to try the chatbot:
    python run_local.py
Photo identification needs an index built with the same embedder (see reference_images/README.md).
For the full MobileNetV2 model: pip install -r requirements.txt, then  EMBEDDER=mobilenet python run_local.py
"""
import os

os.environ.setdefault('EMBEDDER', 'histogram')

from app import app  # noqa: E402  (must come after the setting above)

if __name__ == '__main__':
    app.run(host='127.0.0.1', port=int(os.getenv('PORT', '5001')))
