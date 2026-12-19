FROM python:3.11-slim-trixie
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /srv
RUN apt-get update && apt-get install -y --no-install-recommends libseccomp2=2.6.0-2 && rm -rf /var/lib/apt/lists/*
RUN mkdir -p /run/treeway && chown 10001:10001 /run/treeway
COPY runner/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY contracts/ contracts/
COPY runner/server.py runner/exec.py ./
USER 10001:10001
CMD ["python", "-m", "uvicorn", "server:app", "--uds", "/run/treeway/runner.sock", "--workers", "1", "--no-access-log", "--lifespan", "off"]
