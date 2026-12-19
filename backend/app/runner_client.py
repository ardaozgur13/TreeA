"""Use the private runner socket only. Never execute a batch in the API."""
import asyncio

import httpx
from pydantic import BaseModel, ConfigDict

from contracts.schemas import RunResult

SOCKET = "/run/treeway/runner.sock"


class _BatchResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")
    results: list[RunResult]


async def run_batch(codes: list[str]) -> list[RunResult]:
    if not isinstance(codes, list) or not 1 <= len(codes) <= 6 or any(
        not isinstance(code, str) or not 1 <= len(code) <= 600 for code in codes
    ):
        raise ValueError("Bir istekte 1-6 kod, kod başına en çok 600 karakter gönderin.")
    try:
        async with asyncio.timeout(22), httpx.AsyncClient(
            transport=httpx.AsyncHTTPTransport(uds=SOCKET),
            base_url="http://runner", timeout=21, trust_env=False,
        ) as client:
            response = await client.post("/run", json={"codes": codes})
            response.raise_for_status()
            results = _BatchResponse.model_validate_json(response.content, strict=True).results
            if len(results) != len(codes) or any(
                len(result.stdout.encode()) > 2048
                or (result.ok and (result.timed_out or result.truncated or result.error))
                for result in results
            ):
                raise ValueError
            return results
    except (httpx.HTTPError, TimeoutError, OSError, ValueError):
        return [RunResult(ok=False, error="Kod çalıştırma hizmeti yanıt vermedi.")
                for _ in codes]
