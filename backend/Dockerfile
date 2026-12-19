FROM python:3.11-slim AS base
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /srv
RUN mkdir -p /data /run/treeway && chown 10001:10001 /data /run/treeway
COPY contracts/ contracts/

# Only for explicit development builds with --target health.
FROM base AS health
COPY runner/dev_health.py .
USER 10001:10001
CMD ["python", "dev_health.py"]

FROM base AS api
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/app/ app/
USER 10001:10001
CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1", "--no-access-log"]
