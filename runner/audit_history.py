"""Scan reachable Git blobs locally. Never print matching file contents."""
from pathlib import PurePosixPath
import re
import subprocess


SECRET_FILE = re.compile(
    r"\.env(?:\..+)?|.+\.(?:db|sqlite3?)(?:-\w+)?|.+\.(?:pem|key|p12|pfx)|"
    r"id_(?:rsa|ed25519|ecdsa).*", re.I
)
ASSIGNMENT = re.compile(
    rb"^\s*(?:export\s+)?(?:JWT_SECRET|LLM_API_KEY|(?:ADMIN|STUDENT|JURY|STAGE)_PASSWORD|"
    rb"STAGE_USER_[12])\s*=\s*['\"]?(?!\$|#|\s|['\"]|$)\S+", re.I
)


def git(*args):
    return subprocess.check_output(["git", *args])


def key_pattern():
    # Reuse the repository hook's key formats without storing a second copy.
    hook = git("show", "HEAD:.githooks/pre-commit")
    pattern = re.search(rb"(?m)^kesin='([^']+)'", hook)
    if not pattern:
        raise RuntimeError("Anahtar deseni bulunamadı.")
    return re.compile(pattern[1])


def scan():
    key = key_pattern()
    commits = git("rev-list", "--all").splitlines()
    seen = set()
    findings = 0
    for commit in commits:
        rows = git("ls-tree", "-rz", commit.decode()).split(b"\0")
        for row in filter(None, rows):
            meta, path = row.split(b"\t", 1)
            _, kind, oid = meta.split()
            if kind != b"blob":
                continue
            name = PurePosixPath(path.decode(errors="replace")).name
            if name != ".env.example" and SECRET_FILE.fullmatch(name):
                print(commit[:10].decode(), oid[:10].decode(), "gizli dosya adı")
                findings += 1
            if oid in seen:
                continue
            seen.add(oid)
            data = git("cat-file", "blob", oid.decode())
            for number, line in enumerate(data.splitlines(), 1):
                if key.search(line) or ASSIGNMENT.search(line):
                    print(commit[:10].decode(), oid[:10].decode(), number, "olası gizli bilgi")
                    findings += 1
    print(f"{len(commits)} commit, {len(seen)} benzersiz dosya sürümü, {findings} eşleşme")
    return findings


if __name__ == "__main__":
    raise SystemExit(bool(scan()))
