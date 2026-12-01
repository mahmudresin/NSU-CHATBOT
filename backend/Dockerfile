FROM python:3.11-slim

# Create non-root user (required by Hugging Face Spaces, uid=1000)
RUN useradd -m -u 1000 user

ENV HOME=/home/user \
    PATH=/home/user/.local/bin:$PATH \
    HF_HOME=/home/user/.cache/huggingface \
    PYTHONUNBUFFERED=1 \
    PORT=7860

WORKDIR /app

# Install CPU-only PyTorch first to avoid multi-GB CUDA downloads on free CPU Spaces
RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY --chown=user:user . .

RUN mkdir -p /app/data/uploads /app/data/vector_store /home/user/.cache/huggingface && \
    chown -R user:user /app /home/user/.cache

USER user

EXPOSE 7860

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-7860}"]
