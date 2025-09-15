# syntax=docker/dockerfile:1

FROM python:3.11-slim AS base

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

RUN adduser --disabled-password --gecos '' appuser
WORKDIR /app

# Install system deps if needed later (kept minimal for now)
# RUN apt-get update && apt-get install -y --no-install-recommends \
#     curl \
#  && rm -rf /var/lib/apt/lists/*

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

ENV HOST=0.0.0.0 \
    RELOAD=false \
    LOG_LEVEL=info \
    USE_GRANIAN=true

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD ["python", "-c", "import os,urllib.request,sys; port=os.environ.get('PORT','8000'); url=f'http://127.0.0.1:{port}/health'; sys.exit(0 if urllib.request.urlopen(url, timeout=3).status==200 else 1)"]

USER appuser

CMD ["python", "main.py"]


