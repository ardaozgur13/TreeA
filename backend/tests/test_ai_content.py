"""Hazır ve yerleştirme soruları: her kod yeniden çalıştırılır, şıklar gerçek çıktıyla karşılaştırılır."""
import ast
import json
import re
import subprocess
import sys
from pathlib import Path

import pytest

from app import fallback, placement
from contracts.catalog import CONCEPTS, TAGS, forbidden_in
from contracts.schemas import PlanStep, StepDraft, VerifiedStep

ITEMS = fallback._DATA["steps"] + placement._ITEMS
CONCEPT_TAGS = {c[0]: set(c[3]) for c in CONCEPTS}


def run(code):
    done = subprocess.run([sys.executable, "-I", "-X", "utf8", "-c", code], capture_output=True,
                          text=True, encoding="utf8", timeout=10)
    assert done.returncode == 0, done.stderr
    return done.stdout.strip()


def leaks(answer, text):
    """Cevap metinde geçiyor mu? Tek karakterlikse yalnız ayrı sözcük olarak aranır."""
    return bool(re.search(rf"(?<!\w){re.escape(answer)}(?!\w)", text)) if len(answer) == 1 else answer in text


@pytest.mark.parametrize("item", ITEMS, ids=lambda i: i["draft"]["context"])
def test_step_follows_verifier_rules(item):
    draft, step = StepDraft.model_validate(item["draft"]), VerifiedStep.model_validate(item["step"])
    tags = [v.tag for v in draft.misconception_variants]
    assert len(tags) >= 2 and set(tags) <= CONCEPT_TAGS[draft.concept]
    for code in [draft.code, *(v.code for v in draft.misconception_variants)]:
        tree = ast.parse(code)
        assert not any(isinstance(n, (ast.Import, ast.ImportFrom)) for n in ast.walk(tree))
        assert sum(isinstance(n, ast.Name) and n.id == "print" for n in ast.walk(tree)) == 1
        assert len(code.splitlines()) <= 8

    answer = run(draft.code)
    assert 0 < len(answer) <= 60 and "\n" not in answer
    expected = {answer: None, **{run(v.code): v.tag for v in draft.misconception_variants}}
    assert len(expected) == 1 + len(tags), "çıktılar birbirinden farklı olmalı"
    shown = {o.text: step.secret.option_tags[o.id] for o in step.public.options}
    assert shown == expected
    assert step.secret.option_tags[step.secret.correct_option] is None

    assert step.public.code == draft.code and step.secret.hint == draft.hint
    assert not leaks(answer, draft.hint) and not leaks(answer, draft.prompt)
    assert not forbidden_in(" ".join([draft.prompt, draft.code, draft.hint, draft.explanation, *shown]))


def test_two_different_fallbacks_for_every_concept():
    for key, tags in CONCEPT_TAGS.items():
        specs = [PlanStep(idx=i, role="review", concept=key, difficulty=1) for i in (1, 2)]
        first, second = (fallback.get_fallback(s) for s in specs)
        assert first.public.code != second.public.code
        contexts = [s["draft"]["context"] for s in fallback._DATA["steps"] if s["draft"]["concept"] == key]
        assert len(set(contexts)) == 2


def test_fallback_contains_target_and_intro_card():
    for key, tags in CONCEPT_TAGS.items():
        for tag in tags:
            for idx in (1, 2):
                spec = PlanStep(idx=idx, role="misconception", concept=key, difficulty=2,
                                target_misconception=tag, needs_intro=True)
                step = fallback.get_fallback(spec)
                answer = next(o.text for o in step.public.options if o.id == step.secret.correct_option)
                assert tag in step.secret.option_tags.values()
                assert step.public.intro_card and not leaks(answer, step.public.intro_card)
                spec.needs_intro = False
                assert fallback.get_fallback(spec).public.intro_card is None


def test_intro_cards_cover_all_tags_and_are_clean():
    cards = fallback._DATA["intro_cards"]
    assert set(cards) == set(TAGS) and not any(forbidden_in(c) for c in cards.values())


def test_placement_order_matches_stage_recipe():
    assert [c for c, _ in placement.placement_items()] == ["operators", "loops", "functions", "linear_prediction"]


def test_returned_steps_are_copies():
    spec = PlanStep(idx=1, role="review", concept="loops", difficulty=1)
    fallback.get_fallback(spec).public.code = "bozuk"
    placement.placement_items()[0][1].public.code = "bozuk"
    assert fallback.get_fallback(spec).public.code != "bozuk"
    assert placement.placement_items()[0][1].public.code != "bozuk"


def test_every_concept_gives_the_agent_verified_examples():
    from app.fallback import examples
    for key, *_ in CONCEPTS:
        shown = examples(key)
        assert len(shown) == 2 and all(set(e) == {"code", "misconception_variants"} for e in shown)
