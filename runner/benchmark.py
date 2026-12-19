"""Sunucuda repo kökünden: docker compose exec -T api python - < runner/benchmark.py"""
import asyncio
from pathlib import Path
from statistics import median
from time import perf_counter

from contracts import schemas


async def measure(verify, repeats=5):
    examples = Path(schemas.__file__).parent / "examples"
    draft = schemas.StepDraft.model_validate_json((examples / "draft.json").read_bytes())
    plan = schemas.PlanStep(idx=0, role="new", concept_key=draft.concept_key)
    timings = []
    for _ in range(repeats):
        start = perf_counter()
        result = await verify(plan, draft)
        elapsed = (perf_counter() - start) * 1000
        if not result.ok or {o.text for o in result.step.options} != {"[1, 2]", "[2]", "None"}:
            raise RuntimeError("Örnek doğrulanamadı. Ölçüm geçersiz.")
        timings.append(elapsed)
    return {
        "codes": 2 + len(draft.variants), "runs": repeats,
        "median_ms": round(median(timings), 1), "max_ms": round(max(timings), 1),
    }


if __name__ == "__main__":
    from app.verifier import verify

    print(asyncio.run(measure(verify)))
