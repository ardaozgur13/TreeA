"""FastAPI uygulaması. Çalıştırma: uvicorn app.main:app (backend/ klasöründen).

Güvenlik (API-13): JWT_SECRET yoksa ya da 32 karakterden kısaysa uygulama başlamaz.
/docs ve /openapi.json yalnız TREEWAY_ENV=dev ya da test iken açıktır.
Beklenmeyen hata istemciye ayrıntı vermez.
"""
import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from fastapi.exceptions import RequestValidationError

from app.api import auth, courses, health, me, shop, steps, trace
from app.db import init_db

log = logging.getLogger("treeway")

MAX_BODY = 16 * 1024


def _check_secret() -> None:
    secret = os.environ.get("JWT_SECRET", "")
    if len(secret) < 32:
        raise RuntimeError("JWT_SECRET eksik ya da 32 karakterden kısa. Uygulama başlatılmadı.")


def create_app() -> FastAPI:
    _check_secret()
    dev = os.environ.get("TREEWAY_ENV", "prod") in ("dev", "test")
    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        init_db()
        yield

    app = FastAPI(
        title="TreeWay",
        lifespan=lifespan,
        docs_url="/api/docs" if dev else None,
        redoc_url=None,
        openapi_url="/api/openapi.json" if dev else None,
    )

    @app.middleware("http")
    async def limit_body(request: Request, call_next):
        size = request.headers.get("content-length")
        if size is not None and (not size.isdigit() or int(size) > MAX_BODY):
            return JSONResponse({"detail": "İstek çok büyük."}, status_code=413)
        return await call_next(request)

    @app.exception_handler(RequestValidationError)
    async def invalid(request: Request, exc: RequestValidationError):
        return JSONResponse({"detail": "Geçersiz istek."}, status_code=422)

    @app.exception_handler(Exception)
    async def unexpected(request: Request, exc: Exception):
        log.exception("beklenmeyen hata: %s %s", request.method, request.url.path)
        return JSONResponse({"detail": "Beklenmeyen bir sorun oluştu."}, status_code=500)

    for module in (health, auth, courses, steps, trace, me, shop):
        app.include_router(module.router)
    return app


app = create_app()
