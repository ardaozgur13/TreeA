import pytest

from app.evaluator import evaluate
from contracts.schemas import Evaluation, StepSecret


SECRET = StepSecret(correct_option="a", option_tags={"a": None, "b": "aliasing"},
                    hint="", explanation="")


@pytest.mark.parametrize("option,hint,delta,xp,tag", [
    ("a", False, 20, 10, None),
    ("a", True, 10, 5, None),
    ("b", False, -15, 0, "aliasing"),
    ("b", True, -15, 0, "aliasing"),
    (None, True, -10, 0, None),
])
def test_evaluate(option, hint, delta, xp, tag):
    assert evaluate(SECRET, option, hint) == Evaluation(
        correct=option == "a", dont_know=option is None,
        misconception_tag=tag, score_delta=delta, xp=xp,
    )


@pytest.mark.parametrize("option", ["", "unknown", " a"])
def test_unknown_option(option):
    with pytest.raises(ValueError):
        evaluate(SECRET, option, False)
