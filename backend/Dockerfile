FROM python:3.11-slim

# Create non-root user (uid=1000)
RUN useradd -m -u 1000 user

ENV HOME=/home/user \
    PATH=/home/user/.local/bin:$PATH \
    HF_HOME=/home/user/.cache/huggingface \
    PYTHONUNBUFFERED=1 \
    PORT=7860

WORKDIR /app

# Support both repo-root Docker context (Render default) and backend/ Docker context
COPY . /tmp/src
RUN if [ -f /tmp/src/backend/requirements.txt ]; then \
        cp -a /tmp/src/backend/. /app/; \
    else \
        cp -a /tmp/src/. /app/; \
    fi && \
    rm -rf /tmp/src /app/venv /app/.venv /app/.env /app/*.db /app/data && \
    pip install --no-cache-dir -r /app/requirements.txt && \
    mkdir -p /app/data/uploads /app/data/vector_store /home/user/.cache/huggingface && \
    chown -R user:user /app /home/user/.cache

USER user

EXPOSE 7860

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-7860}"]
