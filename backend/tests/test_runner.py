import asyncio
import time
import unittest
from unittest.mock import patch

import httpx

from backend.app import runner_client
from runner import server


class RunnerTests(unittest.IsolatedAsyncioTestCase):
    async def test_batch_round_trip(self):
        def fake_run(code):
            return {"ok": True, "stdout": code}

        with patch.object(server, "_run", side_effect=fake_run), patch.object(
            httpx, "AsyncHTTPTransport", return_value=httpx.ASGITransport(app=server.app)
        ) as transport:
            results = await runner_client.run_batch(["a", "b"] * 3)
            transport.assert_called_once_with(uds="/run/treeway/runner.sock")
        self.assertEqual([result.stdout for result in results], ["a", "b"] * 3)

    async def test_invalid_batches_never_execute(self):
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=server.app), base_url="http://runner"
        ) as client:
            for payload in [{}, {"codes": []}, {"codes": [1]}, {"codes": ["a"] * 7},
                            {"codes": ["a" * 601]}, {"codes": ["a"], "extra": 1}]:
                self.assertEqual((await client.post("/run", json=payload)).status_code, 422)
            self.assertEqual((await client.post("/run", content=b"x" * 16385)).status_code, 413)
            self.assertEqual((await client.get("/run")).status_code, 404)
        with self.assertRaises(ValueError):
            await runner_client.run_batch(["a"] * 7)

    async def test_invalid_response_fails_closed(self):
        for body in ([], [{"ok": "yes"}], [{"ok": True, "stdout": "x" * 2049}]):
            with patch.object(httpx.AsyncClient, "post", return_value=httpx.Response(
                200, json=body, request=httpx.Request("POST", "http://runner/run")
            )):
                result, = await runner_client.run_batch(["print(1)"])
                self.assertFalse(result.ok)

    async def test_unavailable_runner(self):
        with patch.object(httpx.AsyncClient, "post", side_effect=httpx.ConnectError("offline")):
            results = await runner_client.run_batch(["a", "b"])
        self.assertEqual([r.ok for r in results], [False, False])

    async def test_serial_batches(self):
        calls = []

        def record(code):
            calls.append(code)
            time.sleep(0.01)

        with patch.object(server, "_run", side_effect=record):
            await asyncio.gather(*(asyncio.to_thread(server.run_codes, [x, x]) for x in "ab"))
        self.assertIn("".join(calls), ("aabb", "bbaa"))
