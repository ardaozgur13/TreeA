import asyncio
import logging

import httpx
import pytest

from app import llm

KEY = "gizli-" + "deneme"
OK = {"content": [
    {"type": "thinking", "thinking": "", "signature": "imza"},
    {"type": "text", "text": "merhaba"},
    {"type": "tool_use", "id": "c1", "name": "check_step", "input": {"code": "print(1)"}},
], "stop_reason": "tool_use", "usage": {"input_tokens": 40, "output_tokens": 2}}


@pytest.fixture(autouse=True)
def env(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "anthropic")
    monkeypatch.setenv("LLM_MODEL", "model-x")
    monkeypatch.setenv("LLM_API_KEY", KEY)
    monkeypatch.setattr(llm, "RETRY_WAIT_SECONDS", 0)


def serve(monkeypatch, *answers):
    """Sırayla verilen yanıtları döndüren sahte uç. Giden istekleri kaydeder."""
    sent = []

    async def post(body, key):
        sent.append((body, key))
        answer = answers[min(len(sent), len(answers)) - 1]
        if isinstance(answer, Exception):
            raise answer
        return answer

    monkeypatch.setattr(llm, "_post", post)
    return sent


def call(**kw):
    return asyncio.run(llm.generate("talimat", [llm.user_message("soru")], **kw))


def test_reads_tool_call_text_and_tokens(monkeypatch):
    sent = serve(monkeypatch, httpx.Response(200, json=OK))
    reply = call(tools=[{"name": "check_step"}], force_tool="check_step")
    assert reply.calls == [llm.ToolCall("c1", "check_step", {"code": "print(1)"})]
    assert reply.text == "merhaba" and reply.tokens == 42
    assert reply.steps == [{"role": "assistant", "content": OK["content"]}], "düşünme blokları aynen geri gönderilmeli"
    body, _ = sent[0]
    assert body["tool_choice"] == {"type": "tool", "name": "check_step", "disable_parallel_tool_use": True}
    assert "temperature" not in body and "format" not in body["output_config"]


@pytest.mark.parametrize("reason", ["refusal", "max_tokens"])
def test_unusable_answer_is_an_error(monkeypatch, reason):
    sent = serve(monkeypatch, httpx.Response(200, json={**OK, "stop_reason": reason}))
    with pytest.raises(llm.LLMError):
        call()
    assert len(sent) == 1


@pytest.mark.parametrize("first", [
    httpx.Response(529), httpx.Response(429), httpx.ReadTimeout("x"), httpx.ConnectError("x"),
    httpx.Response(200, text="json degil"),
])
def test_retries_once_then_succeeds(monkeypatch, first):
    sent = serve(monkeypatch, first, httpx.Response(200, json=OK))
    assert call().text == "merhaba"
    assert len(sent) == 2


@pytest.mark.parametrize("after, sent_count, waits", [
    ("16", 2, [16]), ("25", 2, [25]), ("26", 1, []), ("3600", 1, []), ("bozuk", 2, [0]),
])
def test_rate_limit_waits_as_told(monkeypatch, after, sent_count, waits):
    slept = []

    async def sleep(seconds):
        slept.append(seconds)

    monkeypatch.setattr(llm.asyncio, "sleep", sleep)
    sent = serve(monkeypatch, httpx.Response(429, headers={"retry-after": after}), httpx.Response(200, json=OK))
    if sent_count == 2:
        assert call().text == "merhaba"
    else:
        with pytest.raises(llm.LLMError):
            call()
    assert len(sent) == sent_count and slept == waits


def test_gives_up_after_second_failure(monkeypatch):
    sent = serve(monkeypatch, httpx.Response(503))
    with pytest.raises(llm.LLMError):
        call()
    assert len(sent) == 2


def test_bad_key_is_not_retried_and_nothing_leaks(monkeypatch, caplog):
    sent = serve(monkeypatch, httpx.Response(403, text=f"ham yanit {KEY} talimat"))
    with caplog.at_level(logging.DEBUG), pytest.raises(llm.LLMError) as error:
        call()
    assert len(sent) == 1
    for secret in (KEY, "ham yanit", "talimat"):
        assert secret not in str(error.value) and secret not in caplog.text


def test_total_time_is_limited(monkeypatch):
    async def slow(body, key):
        await asyncio.sleep(5)

    monkeypatch.setattr(llm, "_post", slow)
    monkeypatch.setattr(llm, "TIMEOUT_SECONDS", 0.05)
    with pytest.raises(llm.LLMError, match="zamanında"):
        call()


@pytest.mark.parametrize("name", ["LLM_PROVIDER", "LLM_MODEL", "LLM_API_KEY"])
def test_missing_setting_is_explained(monkeypatch, name):
    monkeypatch.delenv(name)
    with pytest.raises(llm.LLMError, match=name):
        call()


@pytest.mark.parametrize("data", [{}, {"content": None}, {"content": ["x", {"type": "text"}]},
                                  {"content": [{"type": "tool_use", "input": "x"}], "usage": []}])
def test_unexpected_shape_gives_empty_reply(monkeypatch, data):
    serve(monkeypatch, httpx.Response(200, json=data))
    reply = call()
    assert reply.calls == [] and reply.text == "" and reply.tokens == 0
