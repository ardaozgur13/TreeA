import json
import shutil
import subprocess
import threading
import unittest
from http.client import HTTPConnection
from http.server import HTTPServer
from pathlib import Path

from runner.dev_health import HealthHandler

ROOT = Path(__file__).resolve().parents[2]


class InfraTests(unittest.TestCase):
    def test_build_context_includes_contracts(self):
        for component in ("backend", "frontend", "runner"):
            with self.subTest(component=component):
                dockerfile = (ROOT / component / "Dockerfile").read_text(encoding="utf-8")
                self.assertIn("COPY contracts/ ", dockerfile)

    def test_development_health_only(self):
        with HTTPServer(("127.0.0.1", 0), HealthHandler) as server:
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                for path, expected in [("/api/health", 200), ("/api/trace", 404)]:
                    client = HTTPConnection(*server.server_address, timeout=2)
                    client.request("GET", path)
                    response = client.getresponse()
                    self.assertEqual(response.status, expected)
                    if expected == 200:
                        self.assertEqual(json.load(response), {
                            "api": "ok", "db": "missing", "runner": "missing"
                        })
                    client.close()
            finally:
                server.shutdown()
                thread.join()

    @unittest.skipUnless(shutil.which("docker"), "Docker CLI yok")
    def test_compose_config(self):
        raw = subprocess.check_output([
            "docker", "compose", "config", "--no-env-resolution", "--format", "json"
        ], cwd=ROOT)
        services = json.loads(raw)["services"]
        self.assertEqual(set(services), {"caddy", "nginx", "api", "runner"})
        for name in ("nginx", "api", "runner"):
            service = services[name]
            self.assertEqual(Path(service["build"]["context"]).resolve(), ROOT)
        self.assertEqual(services["api"]["build"]["target"], "api")
        self.assertEqual([port["published"] for service in services.values()
                          for port in service.get("ports", [])], ["80", "443"])
        self.assertNotIn("ports", services["nginx"])
        for service in services.values():
            self.assertTrue(service["read_only"])
            self.assertIn("ALL", service["cap_drop"])
            self.assertIn("no-new-privileges:true", service["security_opt"])
        runner = services["runner"]
        self.assertEqual(runner["user"], services["api"]["user"])
        self.assertNotIn(runner["user"].split(":")[0], ("0", "root"))
        self.assertEqual(runner["network_mode"], "none")
        self.assertEqual(runner["pids_limit"], 64)
        self.assertEqual(int(runner["mem_limit"]), 512 * 1024 * 1024)
        self.assertEqual(float(runner["cpus"]), 0.5)
        self.assertNotIn("env_file", runner)
        self.assertNotIn("environment", runner)
        mounts = {v["target"]: v for v in services["api"]["volumes"]}
        self.assertEqual(mounts["/data"]["type"], "volume")
        self.assertTrue(mounts["/run/treeway"]["read_only"])
        self.assertEqual(mounts["/run/treeway"]["source"],
                         services["runner"]["volumes"][0]["source"])
