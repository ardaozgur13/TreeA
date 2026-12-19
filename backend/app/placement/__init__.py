"""Yerleştirme soruları. Sıra ve kavramlar sahne tarifine bağlıdır, değiştirilmez (doküman bölüm 13)."""
import json
from pathlib import Path

from contracts.schemas import VerifiedStep

_ITEMS = json.loads((Path(__file__).parent / "items.json").read_text("utf8"))["items"]


def placement_items() -> list[tuple[str, VerifiedStep]]:
    return [(item["draft"]["concept"], VerifiedStep.model_validate(item["step"])) for item in _ITEMS]
