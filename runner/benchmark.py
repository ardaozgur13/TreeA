"""Sunucuda repo kökünden: docker compose exec -T api python - < runner/benchmark.py"""
import asyncio
from pathlib import Path
from statistics import median
from time import perf_counter

from contracts import schemas


async def measure(verify, repeats=5):
    examples = Path(schemas.__file__).parent / "examples"
    draft = schemas.StepDraft.model_validate_json((examples / "draft.json").read_bytes())
    plan = schemas.PlanStep.model_validate(draft.model_dump())
    timings = []
    for _ in range(repeats):
        start = perf_counter()
        result = await verify(plan, draft)
        elapsed = (perf_counter() - start) * 1000
        step = result.step
        if not result.ok or step is None:
            raise RuntimeError("Örnek doğrulanamadı. Ölçüm geçersiz.")
        options = {o.id: o.text for o in step.public.options}
        if (set(options.values()) != {"[1, 2]", "[2]", "None"}
                or options.get(step.secret.correct_option) != "[1, 2]"):
            raise RuntimeError("Örnek doğrulanamadı. Ölçüm geçersiz.")
        timings.append(elapsed)
    return {
        "codes": 2 + len(draft.misconception_variants), "runs": repeats,
        "median_ms": round(median(timings), 1), "max_ms": round(max(timings), 1),
    }


if __name__ == "__main__":
    from app.verifier import verify

    print(asyncio.run(measure(verify)))
