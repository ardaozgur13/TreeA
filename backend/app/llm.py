"""Claude istemcisi (Messages API). Ayarlar yalnız ortam değişkenlerinden okunur.

Hata mesajları ve loglar anahtar, talimat metni ya da ham yanıt içermez.
"""
import asyncio
import logging
import os
import time
from dataclasses import dataclass, field

import httpx

log = logging.getLogger("treeway.llm")

URL = "https://api.anthropic.com/v1/messages"
API_VERSION = "2026-10-21"
EFFORT = "low"
MAX_TOKENS = 8000  # düşünme de bu sınırı kullanır
TIMEOUT_SECONDS = 20
RETRY_WAIT_SECONDS = 3
RETRY_AFTER_MAX_SECONDS = 25  # kota daha uzun bekletiyorsa hazır soruya geçmek daha iyi
RETRY_STATUS = {429, 500, 502, 503, 504, 529}


class LLMError(Exception):
    """Model yanıt veremedi. Metni kullanıcıya gösterilebilir."""


@dataclass
class ToolCall:
    id: str
    name: str
    args: dict


@dataclass
class Reply:
    text: str = ""
    calls: list[ToolCall] = field(default_factory=list)
    steps: list[dict] = field(default_factory=list)  # sonraki istekte aynen geri gönderilir
    tokens: int = 0


def user_message(text: str) -> dict:
    return {"role": "user", "content": text}


def tool_result(call: ToolCall, text: str) -> dict:
    return {"role": "user", "content": [{"type": "tool_result", "tool_use_id": call.id, "content": text}]}


def _settings() -> tuple[str, str]:
    provider = os.getenv("LLM_PROVIDER", "").strip().lower()
    model = os.getenv("LLM_MODEL", "").strip()
    key = os.getenv("LLM_API_KEY", "").strip()
    if provider != "anthropic":
        raise LLMError("LLM_PROVIDER ayarı 'anthropic' olmalı.")
    if not model or not key:
        raise LLMError("LLM_MODEL ya da LLM_API_KEY ayarlanmamış.")
    return model, key


async def _post(body: dict, key: str) -> httpx.Response:
    async with httpx.AsyncClient(timeout=TIMEOUT_SECONDS) as client:
        return await client.post(URL, json=body, headers={"x-api-key": key, "anthropic-version": API_VERSION})


async def _send(body: dict, key: str) -> dict:
    """Bir istek ve en çok bir yeniden deneme. 20 saniye her deneme için toplam süredir."""
    problem, wait = "", RETRY_WAIT_SECONDS
    for attempt in range(2):
        if attempt:
            await asyncio.sleep(wait)
        try:
            async with asyncio.timeout(TIMEOUT_SECONDS):
                response = await _post(body, key)
        except (TimeoutError, httpx.TimeoutException):
            problem = "Model zamanında yanıt vermedi."
            continue
        except httpx.HTTPError:
            problem = "Modele bağlanılamadı."
            continue
        if response.status_code == 200:
            try:
                data = response.json()
            except ValueError:
                data = None
            if isinstance(data, dict):
                return data
            problem = "Modelin yanıtı okunamadı."
            continue
        problem = f"Model hata döndürdü ({response.status_code})."
        if response.status_code not in RETRY_STATUS:
            break
        after = response.headers.get("retry-after", "")
        if after.isdecimal():
            if int(after) > RETRY_AFTER_MAX_SECONDS:
                break
            wait = max(wait, int(after))
    log.warning("llm basarisiz: %s", problem)
    raise LLMError(problem)


def _parse(data: dict) -> Reply:
    reply = Reply()
    content = data.get("content")
    blocks = [b for b in content if isinstance(b, dict)] if isinstance(content, list) else []
    if blocks:  # düşünme blokları dahil hiç değiştirilmeden geri gönderilir
        reply.steps = [{"role": "assistant", "content": blocks}]
    for block in blocks:
        if block.get("type") == "tool_use" and isinstance(block.get("input"), dict):
            reply.calls.append(ToolCall(str(block.get("id", "")), str(block.get("name", "")), block["input"]))
        elif block.get("type") == "text":
            reply.text += str(block.get("text", ""))
    usage = data.get("usage")
    if isinstance(usage, dict):
        reply.tokens = sum(v for k in ("input_tokens", "output_tokens") if isinstance(v := usage.get(k), int))
    return reply


async def generate(system: str, history: list[dict], *, tools: list[dict] | None = None,
                   force_tool: str | None = None, schema: dict | None = None) -> Reply:
    """Tek model çağrısı. force_tool verilirse model yalnız o aracı, bir kez çağırır."""
    model, key = _settings()
    config: dict = {"effort": EFFORT}
    body: dict = {"model": model, "max_tokens": MAX_TOKENS, "system": system, "messages": history,
                  "output_config": config}
    if tools:
        body["tools"] = tools
    if force_tool:
        body["tool_choice"] = {"type": "tool", "name": force_tool, "disable_parallel_tool_use": True}
    if schema:
        config["format"] = {"type": "json_schema", "schema": schema}

    started = time.monotonic()
    data = await _send(body, key)
    if data.get("stop_reason") in ("refusal", "max_tokens"):  # yarım ya da boş yanıt kullanılmaz
        log.warning("llm yaniti kullanilamadi: %s", data["stop_reason"])
        raise LLMError("Model bu istek için uygun bir yanıt vermedi.")
    reply = _parse(data)
    log.info("llm model=%s token=%d sure_ms=%d", model, reply.tokens, (time.monotonic() - started) * 1000)
    return reply
