# AI service image (Railway builds this automatically)
FROM python:3.11-slim
ENV PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1
WORKDIR /app

COPY requirements.txt .
RUN pip install -r requirements.txt

# Download the MobileNetV2 weights while building, so the first request is not slow
RUN python -c "import tensorflow as tf; tf.keras.applications.MobileNetV2(weights='imagenet', include_top=False, pooling='avg', input_shape=(224,224,3))"

COPY . .

# 1 worker: the model uses a lot of memory. 4 threads handle several requests.
CMD ["sh", "-c", "gunicorn app:app --bind 0.0.0.0:${PORT:-5001} --workers 1 --threads 4 --timeout 120"]
