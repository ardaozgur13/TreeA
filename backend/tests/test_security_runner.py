"""Set TREEWAY_TEST_RUNNER=1 against a running local Compose stack to test isolation."""
import json
import os
from pathlib import Path
import subprocess
import unittest
from unittest.mock import MagicMock, patch

from runner import server

ROOT = Path(__file__).resolve().parents[2]


def compose_batch(codes):
    # No user code is executed on the host or interpolated into a shell command.
    command = """
import asyncio, json, sys
from app.runner_client import run_batch
results = asyncio.run(run_batch(json.load(sys.stdin)))
print(json.dumps([r.model_dump() for r in results]))
"""
    result = subprocess.run(
        ["docker", "compose", "exec", "-T", "api", "python", "-c", command],
        input=json.dumps(codes), capture_output=True, text=True, timeout=30,
        cwd=ROOT, check=True,
    )
    return json.loads(result.stdout)


class SafetyControls(unittest.TestCase):
    def test_timeout_and_output_error_kill_group_and_clean_directory(self):
        for timeout in [True, False]:
            child = MagicMock(pid=123, returncode=None)
            child.__enter__.return_value = child
            with patch.object(server.subprocess, "Popen", return_value=child) as launch, \
                    patch.object(server, "_collect", side_effect=TimeoutError if timeout else None,
                                 return_value={"ok": False}) as collect, \
                    patch.object(server.os, "killpg", create=True) as kill, \
                    patch.object(server.signal, "SIGKILL", 9, create=True):
                result = server._run("print(1)")
            self.assertFalse(result["ok"])
            self.assertEqual(result.get("timed_out", False), timeout)
            self.assertTrue(launch.call_args.kwargs["start_new_session"])
            self.assertIn("-I", launch.call_args.args[0])
            self.assertFalse(Path(launch.call_args.kwargs["cwd"]).exists())
            collect.assert_called_once()
            kill.assert_called_once_with(child.pid, 9)
            child.wait.assert_called_once()

    def test_limits(self):
        self.assertEqual((server.TIMEOUT, server.MAX_OUTPUT), (3, 2048))


@unittest.skipUnless(os.getenv("TREEWAY_TEST_RUNNER") == "1", "Compose runner testi etkin değil")
class ContainerIsolation(unittest.TestCase):
    def test_resource_and_access_limits(self):
        cases = {
            "timeout": "while True: pass",
            "memory": "print(len(bytearray(160 * 1024 * 1024)))",
            "process": "import os\nprint(os.fork())",
            "output": "print('x' * 2049)",
            "network": "import socket\nprint(socket.socket())",
            "file": "print(open('/tmp/runner-write-probe', 'w'))",
        }
        results = compose_batch(list(cases.values()))
        self.assertEqual(len(results), len(cases))
        for name, result in zip(cases, results):
            with self.subTest(name=name):
                self.assertFalse(result["ok"])
                self.assertEqual(result["timed_out"], name == "timeout")
                self.assertFalse(result["stdout"])
                self.assertGreater(result["duration_ms"], 0)
        self.assertIn("2 KB", results[3]["error"])
        self.assertLess(results[0]["duration_ms"], 4500)
        # A missing runner or broken filter must never count as successful isolation.
        clean, exact = compose_batch(["print(7)", "print('x' * 2048, end='')"])
        self.assertTrue(clean["ok"] and exact["ok"])
        self.assertEqual(clean["stdout"], "7\n")
        self.assertEqual(len(exact["stdout"]), 2048)

    def test_network_namespace(self):
        output = subprocess.check_output([
            "docker", "compose", "exec", "-T", "runner", "python", "-c",
            "import socket; print([name for _,name in socket.if_nameindex()])"
        ], cwd=ROOT, timeout=10, text=True)
        self.assertEqual(output.strip(), "['lo']")
