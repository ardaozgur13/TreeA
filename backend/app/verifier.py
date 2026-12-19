"""Turn a draft into answer choices derived exclusively from runner output."""
import ast
import re
import secrets

from pydantic import ValidationError

from contracts.catalog import CONCEPTS
from contracts.schemas import CheckResult, Option, PlanStep, StepDraft, VerifiedStep

from .runner_client import run_batch


# Keep imports in sync with the modules preloaded before the runner's syscall filter.
_MODULES = {"collections", "decimal", "fractions", "functools", "itertools", "math", "statistics"}
_FORBIDDEN = {
    "os", "sys", "subprocess", "socket", "pathlib", "shutil", "random", "time",
    "datetime", "open", "eval", "exec", "input", "__import__", "compile",
    "globals", "locals", "vars", "getattr", "setattr", "delattr", "breakpoint",
}


def _check_code(code: str) -> str | None:
    if not code.strip() or len(code) > 600 or len(code.splitlines()) > 8:
        return "Kodu 1-8 satır ve en çok 600 karakter olacak şekilde yaz."
    try:
        tree = ast.parse(code)
    except (SyntaxError, ValueError, RecursionError, OverflowError):
        return "Python söz dizimini düzelt."
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            if any(alias.name not in _MODULES for alias in node.names):
                return "İzin verilmeyen modülü kaldır."
        if isinstance(node, ast.ImportFrom):
            if node.level or node.module not in _MODULES:
                return "İzin verilmeyen modülü kaldır."
        names = []
        if isinstance(node, ast.alias):
            names = [node.name, node.asname or ""]
        elif isinstance(node, ast.Name):
            names = [node.id]
        elif isinstance(node, ast.Attribute):
            names = [node.attr]
        private_prefix = "_" if isinstance(node, (ast.Attribute, ast.alias)) else "__"
        if any(name in _FORBIDDEN or name == "*" or name.startswith(private_prefix)
               for name in names):
            return "Yasaklı işlevi veya özel niteliği kaldır."
    return None


def _reject(reason: str) -> CheckResult:
    return CheckResult(ok=False, reasons=[reason])


async def verify(spec: PlanStep, draft: StepDraft) -> CheckResult:
    try:
        spec = PlanStep.model_validate(spec.model_dump(), strict=True)
        draft = StepDraft.model_validate(draft.model_dump(), strict=True)
    except (AttributeError, TypeError, ValidationError):
        return _reject("Taslak ve plan alanlarını şemaya göre düzelt.")

    concept = CONCEPTS.get(spec.concept_key)
    if not concept or draft.concept_key != spec.concept_key:
        return _reject("Taslağı plandaki kavram için hazırla.")
    if draft.context.strip().casefold() in {c.strip().casefold() for c in spec.avoid_contexts}:
        return _reject("Yakın zamanda kullanılan bağlamı değiştir.")
    if not all(s.strip() for s in (draft.context, draft.question, draft.hint, draft.explanation)):
        return _reject("Bağlam, soru, ipucu ve açıklamayı doldur.")
    tags = [variant.tag for variant in draft.variants]
    if len(set(tags)) != len(tags) or not set(tags).issubset(concept.misconception_tags):
        return _reject("Kavramın listesinden birbirinden farklı etiketler seç.")
    target = spec.target_misconception
    if target is not None and target not in tags:
        return _reject("Plandaki hedef etikete ait bir varyant ekle.")

    codes = [draft.code, *(variant.code for variant in draft.variants)]
    for label, code in zip(["Asıl kod", *tags], codes):
        problem = _check_code(code)
        if problem:
            return _reject(f"{label}: {problem}")

    results = await run_batch([draft.code, *codes])
    if len(results) != len(codes) + 1:
        return _reject("Eksik çalıştırma sonucu geldi. Adımı yeniden dene.")
    outputs = []
    for label, result in zip(["Asıl kod", "Tekrar", *tags], results):
        if result.timed_out:
            return _reject(f"{label}: 3 saniyeyi geçti. Döngüleri kısalt.")
        if not result.ok:
            return _reject(f"{label}: Kod çalışmadı. İşlemleri ve değişkenleri denetle.")
        output = result.stdout.strip()
        if not 1 <= len(output) <= 60:
            return _reject(f"{label}: 1-60 karakterlik görünür çıktı üret.")
        outputs.append(output)
    correct = outputs[0]
    if correct != outputs[1]:
        return _reject("Asıl kod iki çalıştırmada farklı sonuç verdi. Sabit veri kullan.")

    choices = {correct: None}
    collisions = []
    for tag, output in zip(tags, outputs[2:]):
        if output in choices:
            previous = choices[output] or "Asıl kod"
            collisions.append(f"{previous} ve {tag} aynı çıktıyı verdi: {output}")
            if tag == target:
                return _reject(collisions[-1] + ". Hedef için farklı sayılar seç.")
        else:
            choices[output] = tag
    if len(choices) < 3:
        return _reject(". ".join(collisions) + ". En az iki farklı yanlış çıktı üret.")

    pattern = re.escape(correct)
    if len(correct) == 1:
        pattern = rf"(?<!\w){pattern}(?!\w)"
    for label, text in [("İpucu", draft.hint), ("Soru", draft.question),
                        ("Açılış kartı", draft.opening_card)]:
        if text and re.search(pattern, text, re.IGNORECASE):
            return _reject(f"{label} doğru çıktıyı içeriyor. Sonucu göstermeden yeniden yaz.")

    values = list(choices)
    secrets.SystemRandom().shuffle(values)
    options = [Option(id=str(i), text=value) for i, value in enumerate(values, 1)]
    step = VerifiedStep(
        **draft.model_dump(exclude={"variants"}),
        options=options, output=correct,
        correct_option=next(o.id for o in options if o.text == correct),
        option_tags={o.id: choices[o.text] for o in options},
    )
    return CheckResult(ok=True, step=step)
