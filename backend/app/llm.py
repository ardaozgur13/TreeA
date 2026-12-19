"""Gemini istemcisi (Interactions API). Ayarlar yalnız ortam değişkenlerinden okunur.

Hata mesajları ve loglar anahtar, talimat metni ya da ham yanıt içermez.
"""
import asyncio
import logging
import os
import time
from dataclasses import dataclass, field

import httpx

log = logging.getLogger("treeway.llm")

URL = "https://generativelanguage.googleapis.com/v1beta/interactions"
TIMEOUT_SECONDS = 20
RETRY_WAIT_SECONDS = 3
RETRY_AFTER_MAX_SECONDS = 25  # kota daha uzun bekletiyorsa hazır soruya geçmek daha iyi
RETRY_STATUS = {429, 500, 502, 503, 504}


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
    return {"type": "user_input", "content": text}


def tool_result(call: ToolCall, text: str) -> dict:
    return {"type": "function_result", "name": call.name, "call_id": call.id,
            "result": [{"type": "text", "text": text}]}


def _settings() -> tuple[str, str]:
    provider = os.getenv("LLM_PROVIDER", "").strip().lower()
    model = os.getenv("LLM_MODEL", "").strip()
    key = os.getenv("LLM_API_KEY", "").strip()
    if provider != "gemini":
        raise LLMError("LLM_PROVIDER ayarı 'gemini' olmalı.")
    if not model or not key:
        raise LLMError("LLM_MODEL ya da LLM_API_KEY ayarlanmamış.")
    return model, key


async def _post(body: dict, key: str) -> httpx.Response:
    async with httpx.AsyncClient(timeout=TIMEOUT_SECONDS) as client:
        return await client.post(URL, json=body, headers={"x-goog-api-key": key})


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
    steps = data.get("steps")
    reply.steps = [s for s in steps if isinstance(s, dict)] if isinstance(steps, list) else []
    for step in reply.steps:
        if step.get("type") == "function_call" and isinstance(step.get("arguments"), dict):
            reply.calls.append(ToolCall(str(step.get("id", "")), str(step.get("name", "")), step["arguments"]))
        elif step.get("type") == "model_output":
            parts = step.get("content")
            for part in parts if isinstance(parts, list) else []:
                if isinstance(part, dict) and part.get("type") == "text":
                    reply.text += str(part.get("text", ""))
    usage = data.get("usage")
    total = usage.get("total_tokens") if isinstance(usage, dict) else None
    reply.tokens = total if isinstance(total, int) else 0
    return reply


async def generate(system: str, history: list[dict], *, tools: list[dict] | None = None,
                   force_tool: str | None = None, schema: dict | None = None) -> Reply:
    """Tek model çağrısı. force_tool verilirse model o aracı çağırmak zorundadır."""
    model, key = _settings()
    config: dict = {"thinking_level": "low"}
    body: dict = {"model": model, "store": False, "system_instruction": system,
                  "input": history, "generation_config": config}
    if tools:
        body["tools"] = tools
    if force_tool:
        config["tool_choice"] = {"allowed_tools": {"mode": "any", "tools": [force_tool]}}
    if schema:
        body["response_format"] = {"type": "text", "mime_type": "application/json", "schema": schema}

    started = time.monotonic()
    reply = _parse(await _send(body, key))
    log.info("llm model=%s token=%d sure_ms=%d", model, reply.tokens, (time.monotonic() - started) * 1000)
    return reply
