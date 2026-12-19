"""Ortak test ayarı: repo kökü (contracts) ve backend (app) içe aktarılabilir olsun."""
import os
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
ROOT = BACKEND.parent
for p in (str(ROOT), str(BACKEND)):
    if p not in sys.path:
        sys.path.insert(0, p)

# Testte gerçek gizli değer kullanılmaz; her test oturumu rastgele bir JWT anahtarı üretir.
os.environ.setdefault("JWT_SECRET", os.urandom(32).hex())
os.environ.setdefault("TREEWAY_ENV", "test")
os.environ.setdefault("TREEWAY_DB", str(Path(os.environ.get("TEMP", "/tmp")) / f"treeway-test-{os.getpid()}.db"))
