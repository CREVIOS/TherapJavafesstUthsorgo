# syntax=docker/dockerfile:1
FROM python:3.11-slim AS base

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy

# Install uv
COPY --from=ghcr.io/astral-sh/uv:latest /uv /bin/uv

# Create user and set up directories
RUN adduser --disabled-password --gecos '' appuser
WORKDIR /app

# Install system dependencies for pdf2image
RUN apt-get update && apt-get install -y --no-install-recommends \
    poppler-utils \
    && rm -rf /var/lib/apt/lists/*

# Copy uv configuration files
COPY pyproject.toml uv.lock ./

# Change ownership of /app directory to appuser
RUN chown -R appuser:appuser /app

# Switch to appuser before creating venv
USER appuser

# Install dependencies using uv
RUN uv sync --frozen --no-cache --no-dev

# Copy application code as appuser
COPY --chown=appuser:appuser . .

ENV HOST=0.0.0.0 \
    RELOAD=false \
    LOG_LEVEL=info \
    USE_GRANIAN=true

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD ["python", "-c", "import os,urllib.request,sys; port=os.environ.get('PORT','8000'); url=f'http://127.0.0.1:{port}/health'; sys.exit(0 if urllib.request.urlopen(url, timeout=3).status==200 else 1)"]

CMD ["uv", "run", "main.py"]