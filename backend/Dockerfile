FROM python:3.12-slim
COPY --from=ghcr.io/astral-sh/uv:0.9 /uv /usr/local/bin/uv
WORKDIR /app
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project
COPY . .
ENV PATH=/app/.venv/bin:$PATH
# A API só é alcançada pelo nginx: confiar no X-Forwarded-For dá o IP real ao limite.
ENV FORWARDED_ALLOW_IPS=*
# SEED_CENARIOS=true cria os cenários da demo só com o banco vazio (--se-vazio).
CMD ["sh", "-c", "alembic upgrade head && if [ \"$SEED_CENARIOS\" = true ]; then python -m app.seed --cenarios --se-vazio; fi && exec fastapi run app/main.py --port 8000"]
