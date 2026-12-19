"""Run on the deployment host only with TREEWAY_TEST_HOST=1. No network probes."""
import ipaddress
import os
from pathlib import Path
import stat
import subprocess
import unittest

ROOT = Path(__file__).resolve().parents[2]


def unexpected_listeners(report):
    unexpected = set()
    for line in report.splitlines():
        protocol, _, _, _, local, *_ = line.split()
        address, port = local.rsplit(":", 1)
        address = address.strip("[]").split("%")[0]
        if address != "*" and ipaddress.ip_address(address).is_loopback:
            continue
        if protocol != "tcp" or port not in {"22", "80"}:
            unexpected.add((protocol, port))
    return unexpected


class HostChecklist(unittest.TestCase):
    def test_port_policy(self):
        sample = """tcp LISTEN 0 128 *:22 *:*
tcp LISTEN 0 128 [::]:80 [::]:*
tcp LISTEN 0 128 127.0.0.1:8000 *:*
tcp LISTEN 0 128 [::1]:8000 [::]:*
tcp LISTEN 0 128 *:8000 *:*
udp UNCONN 0 0 *:80 *:*"""
        self.assertEqual(unexpected_listeners(sample), {("tcp", "8000"), ("udp", "80")})

    def test_deploy_guards(self):
        script = (ROOT / "deploy.sh").read_text(encoding="utf-8")
        self.assertIn("[ -L .env ]", script)
        self.assertLess(script.index("chmod 600 .env"), script.index("docker compose build"))
        self.assertIn("stat -c %a .env", script)

    @unittest.skipUnless(os.getenv("TREEWAY_TEST_HOST") == "1", "Sunucu testi etkin değil")
    def test_linux_host(self):
        info = (ROOT / ".env").lstat()
        self.assertTrue(stat.S_ISREG(info.st_mode))
        self.assertEqual(stat.S_IMODE(info.st_mode), 0o600)
        listeners = subprocess.check_output(["ss", "-H", "-lntu"], text=True, timeout=10)
        self.assertEqual(unexpected_listeners(listeners), set())
        for name in ("api", "runner", "nginx"):
            uid = subprocess.check_output(["docker", "compose", "exec", "-T", name, "id", "-u"],
                                          cwd=ROOT, text=True, timeout=10)
            self.assertGreater(int(uid), 0)
