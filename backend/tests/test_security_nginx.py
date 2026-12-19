"""Set TREEWAY_NGINX to a local nginx executable to exercise the real proxy."""
from http.server import HTTPServer
import os
from pathlib import Path
import socket
import subprocess
import tempfile
import threading
import time
import unittest

import httpx

from runner.dev_health import HealthHandler

CONFIG = (Path(__file__).resolve().parents[2] / "nginx/nginx.conf").read_text()
CSP = ("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
       "img-src 'self' data:; font-src 'self' data:; object-src 'none'; "
       "base-uri 'self'; frame-ancestors 'none'")


class NginxConfigTests(unittest.TestCase):
    def test_directives(self):
        for directive in [
            f'add_header Content-Security-Policy "{CSP}" always;',
            "add_header X-Content-Type-Options nosniff always;",
            "add_header Referrer-Policy no-referrer always;",
            "zone=login:10m rate=10r/m;", "zone=demo:10m rate=30r/m;",
            "client_max_body_size 16k;", "limit_req_status 429;",
            "try_files $uri $uri/ /index.html;",
        ]:
            self.assertIn(directive, CONFIG)

    @unittest.skipUnless(os.getenv("TREEWAY_NGINX"), "Yerel nginx belirtilmedi")
    def test_local_proxy(self):
        binary = os.environ["TREEWAY_NGINX"]
        with tempfile.TemporaryDirectory() as directory, HTTPServer(
            ("127.0.0.1", 0), HealthHandler
        ) as server:
            root = Path(directory).resolve()
            (root / "logs").mkdir()
            (root / "www").mkdir()
            (root / "www/index.html").write_text("TreeWay")
            with socket.socket() as sock:
                sock.bind(("127.0.0.1", 0))
                port = sock.getsockname()[1]
            config = (CONFIG.replace("worker_processes auto;", "worker_processes 1;")
                      .replace("/tmp/", "logs/").replace("/dev/stderr", "logs/error.log")
                      .replace("include /etc/nginx/mime.types;", "types { text/html html; }")
                      .replace("/srv/www", "www").replace("listen 8080;", f"listen 127.0.0.1:{port};")
                      .replace("api:8000", f"127.0.0.1:{server.server_port}"))
            (root / "nginx.conf").write_text(config)
            cmd = [binary, "-p", "./", "-c", "nginx.conf",
                   "-g", "daemon off; master_process off;"]
            subprocess.run([*cmd, "-t"], cwd=root, check=True, timeout=10)
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            proxy = subprocess.Popen(cmd, cwd=root)
            try:
                with httpx.Client(base_url=f"http://127.0.0.1:{port}", trust_env=False) as client:
                    for _ in range(50):
                        try:
                            page = client.get("/profil")
                            break
                        except httpx.ConnectError:
                            time.sleep(0.05)
                    else:
                        self.fail("nginx başlamadı.")
                    self.assertEqual(page.text, "TreeWay")
                    health = client.get("/api/health")
                    self.assertEqual(health.json()["api"], "ok")
                    large = client.post("/api/courses", content=b"x" * 16385)
                    self.assertEqual(large.status_code, 413)
                    for name, limit in [("login", 10), ("demo", 30)]:
                        path = "/api/auth/" + name
                        for _ in range(limit):
                            # The health-only backend does not implement POST.
                            self.assertEqual(client.post(path).status_code, 501)
                        limited = client.post(path + "/?retry=1")
                        self.assertEqual(limited.status_code, 429)
                    for response in (page, health, large, limited):
                        self.assertEqual(response.headers["content-security-policy"], CSP)
                        self.assertEqual(response.headers["x-content-type-options"], "nosniff")
                        self.assertEqual(response.headers["referrer-policy"], "no-referrer")
            finally:
                proxy.terminate()
                proxy.wait(timeout=5)
                server.shutdown()
                thread.join()
