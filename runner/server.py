"""Single-worker ASGI service, reachable only on the shared Unix socket."""
import asyncio
import json
import os
from pathlib import Path
import selectors
import signal
import subprocess
import sys
import tempfile
import threading
import time

from contracts.schemas import RunResult

CHILD = Path(__file__).with_name("exec.py").resolve()
MAX_OUTPUT = 2048
TIMEOUT = 3
BATCH_LOCK = threading.Lock()


def _collect(process, deadline):
    data = bytearray()
    with selectors.DefaultSelector() as selector:
        selector.register(process.stdout, selectors.EVENT_READ)
        while True:
            remaining = deadline - time.monotonic()
            if remaining <= 0 or not selector.select(remaining):
                raise TimeoutError
            chunk = os.read(process.stdout.fileno(), MAX_OUTPUT + 1 - len(data))
            if not chunk:
                break
            data.extend(chunk)
            if len(data) > MAX_OUTPUT:
                return RunResult(ok=False, truncated=True, error="Çıktı 2 KB sınırını geçti.")
    if process.wait(timeout=max(0, deadline - time.monotonic())):
        return RunResult(ok=False, error="Kod çalıştırılamadı.")
    return RunResult(ok=True, stdout=data.decode("utf-8"))


def _run(code: str) -> RunResult:
    start = time.monotonic()
    try:
        with tempfile.TemporaryDirectory() as directory, subprocess.Popen(
            [sys.executable, "-I", "-S", "-u", str(CHILD)],
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
            cwd=directory, env={"LANG": "C.UTF-8"}, start_new_session=True,
        ) as process:
            try:
                process.stdin.write(code.encode("utf-8"))
                process.stdin.close()
                return _collect(process, start + TIMEOUT)
            finally:
                if process.returncode is None:
                    try:
                        os.killpg(process.pid, signal.SIGKILL)
                    except ProcessLookupError:
                        pass
                    process.wait()
    except (TimeoutError, subprocess.TimeoutExpired):
        return RunResult(ok=False, timed_out=True, error="3 saniye sınırı aşıldı.")
    except (OSError, UnicodeError):
        return RunResult(ok=False, error="Kod çalıştırılamadı.")


def run_codes(codes):
    # A cancelled HTTP request must not release the lock while its child is alive.
    with BATCH_LOCK:
        return [_run(code) for code in codes]


async def _respond(send, status, data):
    await send({"type": "http.response.start", "status": status,
                "headers": [(b"content-type", b"application/json")]})
    await send({"type": "http.response.body", "body": json.dumps(data).encode()})


async def app(scope, receive, send):
    if scope["type"] != "http":
        return
    if scope["method"] != "POST" or scope["path"] != "/run":
        return await _respond(send, 404, {})
    body = bytearray()
    while True:
        event = await receive()
        if event["type"] == "http.disconnect":
            return
        body.extend(event["body"])
        if len(body) > 16384:
            return await _respond(send, 413, {})
        if not event.get("more_body"):
            break
    try:
        payload = json.loads(body.decode("utf-8"))
        if not isinstance(payload, dict) or set(payload) != {"codes"}:
            raise ValueError
        codes = payload["codes"]
        if not isinstance(codes, list) or not 1 <= len(codes) <= 6:
            raise ValueError
        for code in codes:
            if not isinstance(code, str) or not 1 <= len(code) <= 600:
                raise ValueError
            code.encode("utf-8")
    except (ValueError, RecursionError):
        return await _respond(send, 422, {})
    results = await asyncio.to_thread(run_codes, codes)
    await _respond(send, 200, {"results": [result.model_dump() for result in results]})
