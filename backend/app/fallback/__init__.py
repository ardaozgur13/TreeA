"""Hazır sorular: canlı üretim yetişmez ya da denetimden geçmezse kullanılır."""
import json
from pathlib import Path

from contracts.schemas import PlanStep, VerifiedStep

_DATA = json.loads((Path(__file__).parent / "steps.json").read_text("utf8"))


def get_fallback(spec: PlanStep) -> VerifiedStep:
    """Kavramın hazır sorusu. Aynı level'daki ardışık adımlar farklı soru alır."""
    pool = [s for s in _DATA["steps"] if s["draft"]["concept"] == spec.concept]
    if spec.target_misconception:
        pool = [s for s in pool if spec.target_misconception in s["step"]["secret"]["option_tags"].values()] or pool
    step = VerifiedStep.model_validate(pool[spec.idx % len(pool)]["step"])
    if spec.needs_intro and spec.target_misconception:
        step.public.intro_card = _DATA["intro_cards"][spec.target_misconception]
    return step


def examples(concept: str) -> list[dict]:
    """Designer'a yöntem örneği: kavramın denetimden geçmiş kodu ve yanılgı kodları."""
    return [{"code": d["code"], "misconception_variants": d["misconception_variants"]}
            for d in (s["draft"] for s in _DATA["steps"]) if d["concept"] == concept]
