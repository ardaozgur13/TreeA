import unittest

from runner.audit_history import ASSIGNMENT, SECRET_FILE, key_pattern


class HistoryScanTests(unittest.TestCase):
    def test_current_hook_pattern(self):
        pattern = key_pattern()
        self.assertIsNotNone(pattern.search(b"sk-" + b"x" * 20))
        self.assertIsNone(pattern.search(b"sk-"))

    def test_names_and_empty_values(self):
        for name in (".env.local", ".env", "data.db-wal", "cache.sqlite3", "cert.pem"):
            self.assertIsNotNone(SECRET_FILE.fullmatch(name))
        for value in (b"", b"   ", b'""', b" # comment", b"${FROM_ENV}"):
            self.assertIsNone(ASSIGNMENT.search(b"ADMIN_PASSWORD=" + value))
        for field in (b"STUDENT_PASSWORD", b"ADMIN_PASSWORD", b"JWT_SECRET"):
            self.assertIsNotNone(ASSIGNMENT.search(field + b"=" + b"x" * 8))
